// Shared scene cover: hold/lazy/overlap/cap contracts, art discovery, and the renderer's per-region sheet readiness.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSceneCover, screenImages, COVER_HINT} from '../../assets/scene-cover.js';
import {fetchAhead, warmImage, warmImages} from '../../assets/vn-player.js';
import vm from 'node:vm';
import {boot} from '../ar-a01/fixtures.mjs';
import {scenesAhead, sceneUpcoming, sceneNow} from '../../assets/app/commands.js';

function fixture(t, opt = {}) {
  t.mock.timers.enable({apis: ['setTimeout']});
  const classes = new Set(), note = {textContent: ''}, frames = [], fades = [];
  const el = {hidden: true, querySelector: () => note,
    classList: {add: (...k) => k.forEach(x => classes.add(x)), remove: (...k) => k.forEach(x => classes.delete(x)), contains: k => classes.has(k)},
    animate() { const f = {cancel() { this.cancelled = true; }}; fades.push(f); return f; }};
  const cover = createSceneCover(el, {frame: fn => frames.push(fn), ...opt});
  const paint = () => { for (const fn of frames.splice(0)) fn(); };
  const finish = () => fades.splice(0).forEach(f => f.onfinish?.());
  return {el, classes, note, cover, paint, finish, tick: ms => t.mock.timers.tick(ms)};
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

test('hold covers at once, tells why only when it lasts, and lifts after the next screen has painted', t => {
  const x = fixture(t), release = x.cover.hold({label: '마을로 이동 중…'});
  assert.equal(x.el.hidden, false); assert.equal(x.classes.has('waiting'), false);
  x.tick(COVER_HINT); assert.equal(x.classes.has('waiting'), true); assert.equal(x.note.textContent, '마을로 이동 중…');
  release(); assert.equal(x.el.hidden, false, 'still covering until frames pass');
  x.paint(); assert.equal(x.classes.has('leaving'), true); x.finish(); assert.equal(x.el.hidden, true);
  release(); x.paint(); assert.equal(x.el.hidden, true, 'releasing twice is harmless');
});

test('back-to-back holds never open a gap, even a lazy one taken right after release', t => {
  const x = fixture(t), first = x.cover.hold();
  first(); const next = x.cover.hold({after: 180});
  x.paint(); assert.equal(x.el.hidden, false); assert.equal(x.classes.has('leaving'), false);
  const third = x.cover.hold(); next(); x.paint(); assert.equal(x.cover.open, true, 'the last holder decides');
  third(); x.paint(); const again = x.cover.hold();
  assert.equal(x.classes.has('leaving'), false, 'a new hold during the fade covers again'); x.finish();
  assert.equal(x.el.hidden, false); again(); x.paint(); x.finish(); assert.equal(x.el.hidden, true);
});

test('a lazy hold that finishes in time never appears', async t => {
  const x = fixture(t);
  const done = x.cover.during(Promise.resolve(), {after: 180}); await flush();
  assert.equal(await done, true); x.tick(500); assert.equal(x.el.hidden, true);
  x.cover.hold({after: 180}); x.tick(180); assert.equal(x.el.hidden, false);
});

test('missing or endless art cannot trap the player', async t => {
  const x = fixture(t, {still: () => true});
  assert.equal(await x.cover.during(Promise.reject(new Error('offline'))), false);
  x.paint(); assert.equal(x.el.hidden, true, 'no fade when motion is reduced');
  const never = x.cover.during(new Promise(() => {}), {cap: 3000}); x.tick(3000); await flush();
  assert.equal(await never, false); x.paint(); assert.equal(x.el.hidden, true);
  x.cover.hold({cap: 1000}); x.tick(1000); x.paint(); assert.equal(x.el.hidden, true, 'a forgotten hold expires');
});

test('screen art comes from what is really drawn: visible backgrounds, borders, pseudo elements and images', t => {
  const none = {backgroundImage: 'none', borderImageSource: 'none', maskImage: 'none', content: 'none'};
  const node = (styles, extra = {}) => ({styles, getClientRects: () => extra.hiddenBox ? [] : [1], ...extra});
  const kids = [
    node({'': {backgroundImage: 'linear-gradient(red,blue), url("https://x/a.webp")'}, '::before': {content: '""', backgroundImage: 'url(https://x/b.webp)'}}),
    node({'': {borderImageSource: 'url("https://x/c.png")', backgroundImage: 'url("data:image/png;base64,AA")'}, '::after': {backgroundImage: 'url(https://x/unused.webp)'}}),
    node({'': {backgroundImage: 'url(https://x/hidden.webp)'}}, {hiddenBox: true}),
    node({}, {tagName: 'IMG', src: 'https://x/d.webp'}),
  ];
  const root = {...node({}), querySelectorAll: () => kids};
  globalThis.getComputedStyle = (el, pseudo) => ({...none, ...(el.styles[pseudo ?? ''] ?? {})});
  t.after(() => { delete globalThis.getComputedStyle; });
  assert.deepEqual(screenImages(root).sort(), ['https://x/a.webp', 'https://x/b.webp', 'https://x/c.png', 'https://x/d.webp']);
  assert.ok(screenImages(root, {all: true}).includes('https://x/hidden.webp'), 'a screen can be warmed before it is shown');
});

test('sortie waits for the region art before the launch is committed, and a left screen spends nothing', () => {
  const main = readFileSync(new URL('../../assets/main.js', import.meta.url), 'utf8');
  const body = main.slice(main.indexOf('async function beginOwned('), main.indexOf('function rejectLaunch('));
  const wait = body.indexOf('renderer.prepareEntryArt(screen)'), left = body.indexOf('mode!==from)return'), launch = body.indexOf("type:'run.launch'");
  assert.ok(wait > 0 && wait < left && left < launch);
});

test('fetchAhead: each picture once, a few at a time, and a failed one is asked for again', async t => {
  const real = globalThis.fetch, open = []; let calls = [], peak = 0, busy = 0;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = (src, opt) => { calls.push(src); assert.equal(opt.priority, 'low'); peak = Math.max(peak, ++busy);
    return new Promise(done => open.push(() => { busy--; done({ok: src !== 'bad', blob: async () => ({})}); })); };
  const drain = async () => { while (open.length) { open.shift()(); await new Promise(setImmediate); } };
  const all = fetchAhead(['a', 'b', 'c', 'd', 'bad', 'a', null]), again = fetchAhead(['d']);
  await drain();
  assert.deepEqual(await all, [true, true, true, true, false]); assert.deepEqual(await again, [true]);
  assert.deepEqual(calls, ['a', 'b', 'c', 'd', 'bad']); assert.equal(peak, 3);
  calls = []; const retry = fetchAhead(['a', 'bad']); await drain(); await retry;
  assert.deepEqual(calls, ['bad']);
});

test('scenesAhead names the scene that really opens and changes nothing', async () => {
  const app = await boot(), g = app.game(), before = JSON.stringify(g), first = {kind: 'first'};
  const ids = scenesAhead(app.catalog, g, first);
  assert.ok(ids.length > 0); assert.equal(sceneUpcoming(app.catalog, g, first), true);
  assert.deepEqual(scenesAhead(app.catalog, g, {kind: 'ending', cycle: 1}), []);
  assert.equal(JSON.stringify(app.game()), before);
  assert.equal((await app.dispatch({type: 'scene.enqueue', where: first})).ok, true);
  assert.equal(sceneNow(app.catalog, app.game()).nextId, ids[0]);
});

test('a picture the screen is waiting for is asked for with high priority, set before its address', async t => {
  const prior = globalThis.Image, asked = [];
  t.after(() => { globalThis.Image = prior; });
  globalThis.Image = class { set src(v) { asked.push([v, this.fetchPriority ?? 'auto']); } decode() { return Promise.resolve(); } };
  assert.deepEqual(await warmImages(['p1', 'p2', 'p1']), [true, true]);   // array index must not read as urgent
  assert.deepEqual(await warmImages(['p3', 'p1'], true), [true, true]);
  await warmImage('p4', true);
  assert.deepEqual(asked, [['p1', 'auto'], ['p2', 'auto'], ['p3', 'high'], ['p4', 'high']]);
});

test('a scene asks for the picture it opens on first; the rest waits for it, but never longer than the cap', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const source = readFileSync(new URL('../../assets/storyview.js', import.meta.url), 'utf8');
  const from = source.indexOf('  const wait = ms =>'), body = source.slice(from, source.indexOf('  /* 장면을 열기 직전', from));
  assert.ok(from > 0 && body.includes('function loadScene'));
  const run = (lead, signal = new AbortController().signal) => {
    const calls = [];
    const load = vm.runInNewContext('(function(){const FIRST_ART_WAIT=3000,DECODE_AHEAD=2;' + body + ';return loadScene})()', {Promise, setTimeout,
      warmImages: (list, urgent = false) => { calls.push([...list, urgent ? 'urgent' : 'warm'].join()); return urgent ? lead : Promise.resolve([]); },
      fetchAhead: list => { calls.push([...list, 'ahead'].join()); return Promise.resolve([]); }});
    load({lead: ['a'], stills: ['a', 'b', 'c'], motions: ['m']}, signal);
    return calls;
  };
  let arrive; const calls = run(new Promise(done => { arrive = done; }));
  await flush(); assert.deepEqual(calls, ['a,urgent']);
  arrive([true]); await flush(); assert.deepEqual(calls, ['a,urgent', 'a,b,warm', 'c,ahead', 'm,ahead']);
  const stuck = run(new Promise(() => {}));
  t.mock.timers.tick(2999); await flush(); assert.equal(stuck.length, 1);
  t.mock.timers.tick(1); await flush(); assert.equal(stuck.length, 4);
  // The screen that asked was left (a sortie) while the first picture was late: nothing else starts, on arrival or at the cap.
  const gone = new AbortController(); let late; const left = run(new Promise(done => { late = done; }), gone.signal), capped = run(new Promise(() => {}), gone.signal);
  gone.abort(); late([true]); await flush(); assert.deepEqual(left, ['a,urgent']);
  t.mock.timers.tick(3000); await flush(); assert.deepEqual(capped, ['a,urgent']);
});

test('fetchAhead: leaving drops what is only queued, unless another screen wants it too', async t => {
  const real = globalThis.fetch, open = [], calls = [];
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = src => { calls.push(src); return new Promise(done => open.push(() => done({ok: true, blob: async () => ({})}))); };
  const drain = async () => { while (open.length) { open.shift()(); await new Promise(setImmediate); } };
  const leaving = new AbortController(), staying = new AbortController();
  const gone = fetchAhead(['q1', 'q2', 'q3', 'q4', 'q5'], leaving.signal), kept = fetchAhead(['q5'], staying.signal);
  assert.deepEqual(calls, ['q1', 'q2', 'q3']);
  leaving.abort(); await drain();
  assert.deepEqual(calls, ['q1', 'q2', 'q3', 'q5']);
  assert.deepEqual(await gone, [true, true, true, false, true]); assert.deepEqual(await kept, [true]);
  assert.deepEqual(await fetchAhead(['q6'], leaving.signal), []);
  const again = fetchAhead(['q4']); await drain(); await again;   // a dropped one can be asked for later
  assert.deepEqual(calls, ['q1', 'q2', 'q3', 'q5', 'q4']);
});

test('fetchAhead: in-flight and completed entries retain no screen cancellation signals', async () => {
  const source = readFileSync(new URL('../../assets/vn-player.js', import.meta.url), 'utf8');
  const prefix = source.slice(0, source.indexOf('/* 기다려도 ms')).replaceAll('export ', '');
  const requests = []; let complete;
  const ctx = vm.createContext({Promise, AbortController, fetch: src => {
    requests.push(src); return new Promise(done => { complete = done; });
  }});
  vm.runInContext(prefix + ';this.prefetch=fetchAhead;this.cache=ahead;', ctx);
  const first = new AbortController(), loaded = ctx.prefetch(['same'], first.signal);
  assert.equal(ctx.cache.get('same').signals, null);
  const next = new AbortController(), alsoLoaded = ctx.prefetch(['same'], next.signal);
  first.abort(); next.abort();
  assert.equal(ctx.cache.get('same').signals, null);
  complete({ok: true, blob: async () => ({})});
  assert.deepEqual(Array.from(await loaded), [true]);
  assert.deepEqual(Array.from(await alsoLoaded), [true]);
  for (let i=0; i<300; i++) {
    const screen = new AbortController();
    assert.deepEqual(Array.from(await ctx.prefetch(['same'], screen.signal)), [true]);
    screen.abort();
  }
  assert.equal(ctx.cache.get('same').signals, null);
  assert.deepEqual(requests, ['same']);
});

test('a picture already on its way is asked for urgently once when a screen starts waiting for it', async t => {
  const prior = globalThis.Image, asked = [], arrive = [];
  t.after(() => { globalThis.Image = prior; });
  globalThis.Image = class { set src(v) { asked.push([v, this.fetchPriority ?? 'auto']); } decode() { return new Promise(done => arrive.push(done)); } };
  const slow = warmImage('u1'); void warmImage('u1');
  void warmImage('u1', true); void warmImage('u1', true);
  assert.deepEqual(asked, [['u1', 'auto'], ['u1', 'high']]);
  arrive[0](); assert.equal(await slow, true);
  await warmImage('u1', true); assert.equal(asked.length, 2);
});

test('every screen that is not a story-ahead screen stops the preload', () => {
  const source = readFileSync(new URL('../../assets/main.js', import.meta.url), 'utf8');
  const from = source.indexOf('const STORY_AHEAD ='), body = source.slice(from, source.indexOf('\n}\n', from) + 3), calls = [];
  const ctx = vm.createContext({Set, app: {status: 'ready'}, navigator: {}, data: {cycle: 1}, mode: 'title', firstSortie: () => true,
    story: {stopPreparing() { calls.push('stop'); }, prepare() { calls.push('prepare'); return Promise.resolve(); }}});
  vm.runInContext(body, ctx);
  for (const id of ['scrLanding', 'scrTown', 'scrLevels', 'scrResult', 'scrCard', 'scrHero', null]) ctx.prepareStories(id);
  assert.deepEqual(calls, ['prepare', 'prepare', 'prepare', 'prepare', 'stop', 'stop', 'stop']);
});

test('leaving while the battle pictures load cancels the sortie before anything is committed', async () => {
  const source = readFileSync(new URL('../../assets/main.js', import.meta.url), 'utf8');
  const from = source.indexOf('let launching=false;\nasync function beginOwned'), to = source.indexOf('  acc = 0;\n', from);
  assert.ok(from > 0 && to > from);
  for (const leave of [null, "mode='levels'", 'run={id:"other"}', 's={}']) {
    const sent = []; let ready;
    const ctx = vm.createContext({isRaid: () => false, isEndless: () => false, BATTLE_WAIT: 1, COVER_AFTER: 1, cover: {during: p => p},
      renderer: {prepareEntryArt: () => new Promise(done => { ready = done; })}, runRecord: () => ({state: {}}), firstSortie: () => false, data: {town: {day: 3}},
      runSource: () => 'campaign', rngOf: () => null, hasTags: () => false, rejectLaunch() { sent.push('reject'); }, act: async c => { sent.push(c.type); return {ok: true}; }});
    vm.runInContext("var mode='card',run={id:'r1',mode:'campaign'},s={},ownedRunId='';" + source.slice(from, to) + '}', ctx);
    const first = ctx.beginOwned(18, {}), second = ctx.beginOwned(18, {});   // a second tap while waiting is ignored
    if (leave) vm.runInContext(leave, ctx);
    ready(); await Promise.all([first, second]);
    assert.deepEqual(sent, leave ? [] : ['run.launch'], String(leave));
  }
});


test('town and upgrade entries warm the registered icons after mounting and retry without a new cover', async()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  const art=readFileSync(new URL('../../assets/settlementart.js',import.meta.url),'utf8');
  const registry=readFileSync(new URL('../../assets/product-image-art.generated.js',import.meta.url),'utf8');
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  const ids=[...art.slice(art.indexOf('export const VILLAGE_UI_ART'),art.indexOf('// Background keys')).matchAll(/'((?:icon-)[^']+)'/g)].map(m=>m[1]);
  assert.equal(ids.length,7);assert.equal(new Set(ids).size,7);
  for(const id of ids){assert.ok(registry.includes('product.assets.ui.icons.'+id),id);assert.ok(sw.includes('./assets/ui/icons/'+id+'.png'),id);}
  const begin=main.indexOf('const ENTRY_LABEL ='),end=main.indexOf('/* 다음 이야기',begin);
  const calls=[], warm=new Set(), VILLAGE_UI_ART=ids.map(id=>'./assets/ui/icons/'+id+'.png');
  const env={URL,document:{baseURI:'https://example.test/squad/'},VILLAGE_UI_ART,townSceneVisible:true,
    $:()=>({dataset:{tier:'1'}}),screenImages:()=>['https://example.test/squad/town.webp'],
    imagesWarm:xs=>xs.every(x=>warm.has(x)),warmImages:async(xs,urgent)=>{calls.push(['warm',xs,urgent]);for(const x of xs)warm.add(x);},
    cover:{during:(_task,opts)=>calls.push(['cover',opts])},ENTRY_WAIT:3000,COVER_AFTER:180};
  const entry=vm.runInNewContext(main.slice(begin,end)+'\ncoverEntry',env);
  entry('scrTown');assert.equal(calls[0][1].length,8);assert.ok(calls[0][1].every(x=>x.startsWith('https://example.test/')));assert.equal(calls[1][0],'cover');
  entry('scrTown');assert.equal(calls.length,2,'warm revisit does not show a cover');
  warm.delete(calls[0][1].at(-1));entry('scrHero');assert.equal(calls.length,3,'retry missing icon on the next group screen');
  entry('scrUpg');assert.equal(calls.length,3,'same already warm icons stay ready');
  const show=main.slice(main.indexOf('function show(id) {'),main.indexOf('// Legacy internal'));
  assert.ok(show.indexOf('renderVillageTabs(id, townSceneVisible)')<show.indexOf('coverEntry(id)'));
  assert.ok(show.indexOf('topbar.mount')<show.indexOf('coverEntry(id)'));
});

test('campfire uses only selected joined hero motion and preserves the existing still on failure or reduced motion', async t => {
  const {campfireActor,campfireStillPolicy}=await import('../../assets/settlementart.js');
  const {PRODUCT_IMAGE_ROLES}=await import('../../assets/product-image-art.generated.js');
  const {LEAD_IDS}=await import('../../assets/roster.js');
  const requests=[],objects=[];
  const prev=globalThis.Image;
  t.after(()=>{globalThis.Image=prev;});
  globalThis.Image=class {
    constructor(){this.isConnected=true;objects.push(this);}
    set src(v){this._src=v;requests.push(v);}
    get src(){return this._src;}
    replaceWith(im){this.replaced=im;this.isConnected=false;}
  };
  const still='./still.webp';
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  const shell=sw.slice(sw.indexOf('const SHELL ='),sw.indexOf('const TOWN_PLATES'));
  const lazy=sw.slice(sw.indexOf('const CAMP_MOTIONS ='),sw.indexOf('const DEV_VN'));
  assert.equal(LEAD_IDS.length,11);
  for(const id of LEAD_IDS){
    const path=PRODUCT_IMAGE_ROLES['product.campfire.motion.'+id];
    assert.ok(/-transparent-v0[34]-camp-display\.webp$/.test(path??''),id);
    assert.ok(lazy.includes("'"+path+"'"),id);
    assert.ok(!shell.includes("'"+path+"'"),'no eager preload');
    const start=requests.length, actor=campfireActor(id,still);
    assert.deepEqual(requests.slice(start),[still,path]);
    assert.equal(actor.src,still);
    const motion=objects.at(-1); assert.equal(actor.replaced,undefined);
    motion.onload();assert.equal(actor.replaced,motion);
  }
  let start=requests.length;const reduced=campfireActor('bori',still,()=>true);
  assert.deepEqual(requests.slice(start),[still]);assert.equal(reduced.replaced,undefined);
  const override=campfireActor('bori',still,()=>campfireStillPolicy({reduce:true,override:true}));
  const overrideMotion=objects.at(-1);assert.equal(override.src,still);overrideMotion.onload();assert.equal(override.replaced,overrideMotion);
  start=requests.length;const low=campfireActor('bori',still,()=>campfireStillPolicy({low:true,reduce:true,override:true}));
  assert.deepEqual(requests.slice(start),[still]);assert.equal(low.replaced,undefined);
  const failed=campfireActor('bori',still);assert.equal(failed.src,still);assert.equal(failed.replaced,undefined);
  const gone=campfireActor('bori',still);gone.isConnected=false;objects.at(-1).onload();assert.equal(gone.replaced,undefined);
  let stillNow=false;const toggled=campfireActor('bori',still,()=>stillNow);stillNow=true;objects.at(-1).onload();assert.equal(toggled.replaced,undefined);
  start=requests.length;campfireActor('unregistered',still);assert.deepEqual(requests.slice(start),[still]);
});


// The device's accessibility preference still controls all other screens;
// this opt-in changes only the selected campfire character and never low mode.
test('campfire motion override respects explicit or automatic low quality', async()=>{
  const {campfireStillPolicy}=await import('../../assets/settlementart.js');
  for(const low of [false,true]) for(const autoLow of [false,true])
    for(const reduce of [false,true]) for(const override of [false,true]){
      const still=campfireStillPolicy({low,autoLow,reduce,override});
      assert.equal(still,low||autoLow||(reduce&&!override));
    }
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  assert.match(main,/campfireActor\(id,pose,stillCampfire\)/);
  assert.match(main,/createSceneCover\(\$\('sceneCover'\), \{ still: stillScreen \}\)/);
  assert.match(main,/id: 'campfireMotion', name: '모닥불 모션 항상 재생'/);
});
