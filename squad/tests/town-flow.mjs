/* node --test squad/tests/town-flow.mjs — 390×844 화면 흐름과 브라우저 오류 확인(작업판 X-T2)
   - 새 저장: 마을을 거치지 않고 바로 레벨 1 전투가 열린다(6a-E1 첫 출격)
   - 첫 승리 뒤 저장 · 수비대 저장: 마을 드래그 → 전체 보기 → 시설에서 건물 열기/닫기
   저장은 '이미 본 것'(지난 장면 · 합류 안내 · 난이도 · 한 번 안내)을 채워 둔다. 늦게 뜨는 창이 클릭을 가로채면 결과가 그때그때 달라지기 때문이다.
   그 뒤에도 창이 뜨면 시험이 실패한다(마을을 덮는 창이 새로 생겼다는 뜻). */
import test from 'node:test';
import { evidence, touchPan } from './helpers/browser-evidence.mjs';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, sceneReached, totalStars } from '../assets/store.js';
import { syncRaid } from '../assets/guard.js';
import { joinByProgress } from '../assets/mates.js';
import { heroesEarned } from '../assets/roster.js';
import { SCENES } from '../assets/story.js';
import { SIM } from '../assets/core.js';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (error) { if (process.env.CI || error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const OVERLAYS = ['#scrStory', '#scrJoin', '#scrNotice'];
const SETTLE = 2500;   // 늦게 뜨는 창(이야기 · 합류 · 안내)은 몇백 ms 뒤에 뜬다 — 그보다 넉넉히 기다린다

function serve() {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { res.writeHead(400).end(); return; }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(err.code === 'ENOENT' ? 404 : 500).end(); return; }
      res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' }).end(body);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/* 진행한 저장: 그 진행까지 생길 것(동료 합류 · 수비대)을 만들고, 그때까지의 창은 본 것으로 */
function playedSave({ maxL, plays, stars }) {
  const save = defaults();
  save.maxL = maxL; save.cur = maxL; save.plays = plays; save.stars = stars;
  joinByProgress(save);
  save.acquisitions = []; // historical already-owned fixture; BR5 new ownership tested separately
  syncRaid(save);
  save.seenHeroes = heroesEarned(save.maxL, totalStars(save));
  save.story.seen = SCENES.filter((sc) => sceneReached(save, sc.when)).map((sc) => sc.id);
  save.seenSim = SIM;
  Object.assign(save.tips, { townStory: 1, story: 1, endgame: 1 });
  return save;
}

const SCENARIOS = [
  { name: '새 저장', save: null, town: false },
  { name: '첫 승리 뒤 저장', save: () => playedSave({ maxL: 2, plays: 1, stars: { 1: 2 } }), town: true },
  { name: '수비대 저장', save: () => playedSave({ maxL: 5, plays: 4, stars: { 1: 2, 2: 2, 3: 2, 4: 2 } }), town: true, guard: true },
];

test('390×844: 새 저장은 바로 L1, 진행한 저장은 마을 드래그 → 전체 보기 → 시설에서 건물 열기/닫기', async (t) => {
  if (!chromium) { t.skip('로컬 Playwright가 없습니다. CI에서는 Playwright가 필수입니다.'); return; }
  const server = await serve();
  const { port } = server.address();
  const browser = await chromium.launch({ headless: true });
  try {
    for (const scenario of SCENARIOS) {
      await t.test(scenario.name, async () => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
        let record;
        try {
          const errors = [];
          const page = await context.newPage();
          page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
          page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
          page.on('response', (response) => { if (response.status() === 404) errors.push(`404: ${response.url()}`); });

          record = await evidence(context, page, 'town-flow', scenario.name, errors);
          if (scenario.save) {
            const save = scenario.save();
            if (scenario.guard) assert.ok(save.guard && save.guard.n > 0, '수비대 저장인데 수비대가 결성되지 않았다');
            await context.addInitScript({ content: `localStorage.setItem('squad.v1', ${JSON.stringify(JSON.stringify(save))});` });
          }
          await page.goto(`http://127.0.0.1:${port}/squad/`);

          if (!scenario.town) {
            await page.locator('#hud').waitFor({ state: 'visible' });
            assert.equal(await page.evaluate(() => window.__squad.state && window.__squad.state.L), 1, '새 저장은 레벨 1로 바로 출격');
            assert.equal(await page.locator('#scrTown').isVisible(), false, '새 저장은 마을을 거치지 않는다');
            await record.capture('first-battle');
            assert.deepEqual(errors, [], `${scenario.name}에서 브라우저 오류`);
            return;
          }

          const town = page.locator('#scrTown');
          await town.waitFor({ state: 'visible' });
          await page.waitForTimeout(SETTLE);
          for (const sel of OVERLAYS) assert.equal(await page.locator(sel).isVisible(), false, `${scenario.name}: ${sel} 창이 마을을 덮었다`);

          await record.capture('town-before-pan');
          const world = page.locator('#townWorld');
          await world.dragTo(world, { sourcePosition: { x: 310, y: 620 }, targetPosition: { x: 85, y: 470 }, steps: 8 });
          await touchPan(page, world);
          await record.capture('town-after-touch');
          const overview = page.locator('#townOverview');
          await overview.tap();
          assert.equal(await overview.getAttribute('aria-pressed'), 'true');
          await record.capture('overview');
          await page.getByRole('button', { name: '시설', exact: true }).tap();
          const facilities = page.locator('#townFacilities');
          await facilities.waitFor({ state: 'visible' });
          await record.capture('facilities');
          await page.locator('#townFacilityList').getByRole('button', { name: /본부/ }).first().tap();
          await facilities.waitFor({ state: 'hidden' });
          const opened = page.locator('section.screen:not([hidden])').filter({ has: page.getByRole('button', { name: '닫기' }) }).last();
          await record.capture('building');
          await opened.getByRole('button', { name: '닫기' }).first().tap();
          await town.waitFor({ state: 'visible' });
          assert.deepEqual(errors, [], `${scenario.name}에서 브라우저 오류`);
        } finally {
          try { await record?.finish(); } finally { await context.close(); }
        }
      });
    }
  } finally {
    await browser.close();
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
});


// #109: natural engine ticks feed the production renderer. No boss or support
// events are fabricated. Accelerated fixed-tick replay is not a device benchmark.
test('109: 자연 보스 전이와 지원 0/1/3, 외부 글꼴 차단', {timeout: 180000}, async t => {
  if (!chromium) { t.skip('로컬 Playwright가 없습니다. CI에서는 Playwright가 필수입니다.'); return; }
  const server = await serve();
  const browser = await chromium.launch({headless:true});
  const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page = await context.newPage(), errors=[];
  page.on('pageerror', error=>errors.push(error.message));
  let blocked=0;
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, route=>{blocked++;return route.abort();});
  const record=await evidence(context,page,'ux109','natural-and-font-fallback',errors);
  try {
    await page.goto('http://127.0.0.1:'+server.address().port+'/squad/');
    await page.locator('#hud').waitFor({state:'visible'});
    const font=await page.evaluate(async()=>{
      const faces=await document.fonts.load('28px "Gogae Jua"','레벨 우락이');
      const el=document.querySelector('#hudLbl'), rect=el.getBoundingClientRect();
      return {local:faces.some(f=>f.status==='loaded'),family:getComputedStyle(el).fontFamily,w:rect.width,h:rect.height,text:el.textContent};
    });
    assert.ok(blocked>0,'Google Fonts request was blocked');
    assert.ok(font.local && font.w>0 && font.h>0 && font.text.includes('레벨'),JSON.stringify(font));
    assert.match(font.family,/Gogae Jua/);
    await record.capture('blocked-google-fonts-hud');
    const result=await page.evaluate(async()=>{
      const C=await import('./assets/core.js');
      const {createRenderer}=await import('./assets/render.js');
      const {HERO_ART}=await import('./assets/pix/art.js');
      const {PETS,biomeOf}=await import('./assets/roster.js');
      const canvas=document.createElement('canvas');
      canvas.style.cssText='position:fixed;inset:0;z-index:99999;image-rendering:pixelated;';
      document.body.append(canvas);
      const render=createRenderer(canvas);
      await render.ready;
      render.resize(390,844,1); render.setShake(false);
      const ctx=canvas.getContext('2d'), raw=ctx.fillRect.bind(ctx);
      const report=[];
      const shots={};
      let faces=new Set();
      const colorToId=new Map(['fox','penguin','cat'].map(id=>[HERO_ART[id].color.toLowerCase(),id]));
      ctx.fillRect=function(x,y,w,h){
        if(x===5 && w===16 && h===16 && colorToId.has(String(this.fillStyle).toLowerCase())) faces.add(colorToId.get(String(this.fillStyle).toLowerCase()));
        return raw(x,y,w,h);
      };
      for(const [L,cycle,ids] of [[5,1,[]],[5,1,['fox']],[10,3,['fox','penguin','cat']],[30,2,['fox','penguin','cat']]]){
        await render.prepBiome(biomeOf(L).id);
        if(cycle>=2) await render.prepBoss(biomeOf(L).id,{L,cyc:cycle,mode:'campaign'});
        render.reset();
        const lv=C.buildLevel(L,0,false,cycle);
        const s=C.newGame(lv,{start:Math.round(lv.params.P||12),fire:lv.fireE||0,hero:{id:'mungchi',lv:5},pets:ids.map(id=>({id,lv:10}))});
        const events={}, proc={}, drawn=new Set(), phases=new Set(), seen=new Set();
        let king=false, maxFaces=0, elapsed=0;
        for(let i=0;i<7200 && !['won','lost'].includes(s.phase);i++){
          const prevZ=s.squad.z;
          C.step(s,C.botInput(s));
          if(s.boss){king ||= !!s.boss.king;if(s.boss.ph!=null) phases.add(s.boss.ph);}
          const ev=s.ev;
          for(const e of ev){events[e.t]=(events[e.t]||0)+1;if(e.t==='pet')proc[e.fx]=(proc[e.fx]||0)+1;}
          render.events(s,ev);
          elapsed+=C.DT;
          if(i%3===0 || ev.some(e=>['boss','enrage','slamWarn','bossPhase','bossDead'].includes(e.t))){
            faces=new Set();
            render.draw(s,0,elapsed,prevZ);elapsed=0;
            for(const id of faces)drawn.add(id);
            maxFaces=Math.max(maxFaces,faces.size);
            const key=ev.find(e=>['boss','enrage','slamWarn','bossPhase'].includes(e.t))?.t;
            if(key&&!seen.has(key)){seen.add(key);shots['c'+cycle+'-L'+L+'-'+ids.length+'-'+key]=canvas.toDataURL('image/png');}
            if(faces.size===ids.length && ids.length && !seen.has('support')){seen.add('support');shots['c'+cycle+'-L'+L+'-'+ids.length+'-support']=canvas.toDataURL('image/png');}
          }
        }
        report.push({L,cycle,ids,phase:s.phase,events,proc,drawn:[...drawn],maxFaces,king,phases:[...phases],info:render.info});
      }
      canvas.remove();
      return {report,shots};
    });
    const dir=process.env.SQUAD_BROWSER_ARTIFACTS;
    if(dir){
      const dst=path.join(dir,'ux109','natural');
      fs.mkdirSync(dst,{recursive:true});
      for(const [name,url] of Object.entries(result.shots))fs.writeFileSync(path.join(dst,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
      fs.writeFileSync(path.join(dst,'natural.json'),JSON.stringify({font,report:result.report,blocked,environment:'accelerated browser ticks, not physical-device performance'},null,2));
    }
    for(const row of result.report){
      assert.equal(row.phase,'won',JSON.stringify(row));
      assert.ok(row.events.boss && row.events.enrage && row.events.bossDead,JSON.stringify(row));
      assert.deepEqual(Object.keys(row.proc).sort(),row.ids.map(id=>({fox:'crit',penguin:'far',cat:'wide'}[id])).sort());
      assert.deepEqual(row.drawn.sort(),row.ids.slice().sort(),JSON.stringify(row));
      assert.equal(row.maxFaces,row.ids.length,JSON.stringify(row));
      assert.equal(row.info.lateBakes,0);
      if(row.cycle===1 || row.L===30) assert.ok(row.events.slamWarn&&row.events.slam,JSON.stringify(row));
      if(row.cycle>=2){assert.ok(row.king);assert.deepEqual(row.phases,[0,1,2,3]);}
    }
    // Exercise actual saved-deck normalization and the app's prepareRun path,
    // separately from the deterministic renderer replay above.
    for(const ids of [[],['fox'],['fox','penguin','cat']]){
      const fixture=playedSave({maxL:61,plays:60,stars:Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]))});
      fixture.endSeen=1; fixture.cycle=2; fixture.nagged=1;
      fixture.pets.slots=3;
      fixture.mates.mungchi={lv:5,star:5,sig:0,res:0};
      for(const id of ['fox','penguin','cat'])fixture.mates[id]={lv:5,star:5,sig:0,res:0};
      fixture.deck={lead:'mungchi',sup:ids};
      await page.evaluate(save=>localStorage.setItem('squad.v1',JSON.stringify(save)),fixture);
      await page.reload();
      await page.waitForFunction(()=>!!window.__squad);
      const deck=await page.evaluate(async()=>{
        const {petsOf}=await import('./assets/core.js');
        window.__squad.startLevel(5,{quick:true,cycle:1});
        return {saved:window.__squad.data.deck.sup,active:petsOf(window.__squad.state).map(p=>({id:p.id,lv:p.lv}))};
      });
      assert.deepEqual(deck.saved,ids);
      assert.deepEqual(deck.active,ids.map(id=>({id,lv:10})));
      await record.capture('saved-deck-'+ids.length);
    }
    assert.deepEqual(errors,[]);
  } finally {await record.finish();await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
});


// #114: actual saved progression, canvas fallback, locked legacy placement,
// real touch pan and the full 16-item FIFO. Fixtures are not performance claims.
test('114: 모바일 성장·원화 실패·잠긴 장식·알림 16개 FIFO', {timeout:180000}, async t=>{
  if (!chromium) { t.skip('로컬 Playwright가 없습니다. CI에서는 Playwright가 필수입니다.'); return; }
  const {onBoot,newsText}=await import('../assets/village.js');
  const {townStageInfo,townPopInfo}=await import('../assets/town.js');
  const {lifeInfo}=await import('../assets/deco.js');
  const server=await serve(), browser=await chromium.launch({headless:true});
  const stars=n=>Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,n]));
  try {
    for(const [name,ended,all3] of [['camp',0,false],['village',1,false],['town',1,true],['castle',2,true]]){
      const fixture=playedSave({maxL:ended?61:2,plays:ended?60:1,stars:ended?stars(all3?3:2):{1:2}});
      fixture.cycle=ended+1; fixture.endSeen=ended; fixture.nagged=1;
      if(ended===2) fixture.cyc[2]={maxL:61,cur:61,stars:stars(2),best:{},fails:{}};
      fixture.story.seen=SCENES.map(sc=>sc.id);
      joinByProgress(fixture); fixture.acquisitions = []; syncRaid(fixture);
      fixture.seenHeroes=heroesEarned(fixture.maxL,totalStars(fixture));
      fixture.town.place={hq:['shop_bench'],radio:['shop_flower']};
      fixture.town.buy={shop_bench:1,shop_flower:1};
      onBoot(fixture);
      const queue=Array.from({length:16},(_,i)=>({k:'mig',n:i+1}));
      fixture.town.news=name==='camp'?queue:[];
      const expected=townStageInfo(fixture);
      assert.equal(expected.tier,({camp:'tent',village:'wood',town:'stone',castle:'steel'})[name]);
      const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      let failed=0;
      // Force failure only for town scene plates; the facility atlas stays available.
      if(name==='camp') await context.route(/\/assets\/town\/scene-[^/]+\.webp(?:\?.*)?$/,route=>{failed++;return route.abort();});
      const record=await evidence(context,page,'ux114',name,errors);
      try {
        await context.addInitScript({content:`localStorage.setItem('squad.v1', ${JSON.stringify(JSON.stringify(fixture))});`});
        await page.goto('http://127.0.0.1:'+server.address().port+'/squad/');
        await page.locator('#scrTown').waitFor({state:'visible'});
        await page.waitForFunction(()=>!!window.__townWorld);
        const stage=await page.evaluate(()=>({tier:document.querySelector('#scrTown').dataset.tier,stage:document.querySelector('#townStage').textContent,pop:document.querySelector('#townPop').textContent,decor:window.__townWorld.decorations}));
        assert.equal(stage.tier,expected.tier);assert.equal(stage.stage,expected.name);
        assert.equal(Number(stage.pop.replace(/\D/g,'')),townPopInfo(fixture).total);
        assert.ok(stage.decor.items.some(x=>x.kind==='deco'&&x.id==='shop_bench'&&x.building==='hq'));
        assert.equal(stage.decor.items.some(x=>x.kind==='deco'&&x.building==='radio'),ended>0);
        assert.deepEqual(await page.evaluate(()=>window.__squad.data.town.place.radio),['shop_flower']);
        assert.deepEqual(stage.decor.items.filter(x=>x.kind==='life').map(x=>[x.id,x.lv]).sort(),lifeInfo(fixture).filter(x=>x.lv>0).map(x=>[x.id,x.lv]).sort());
        if(name==='camp'){
          await page.locator('#townNews').waitFor({state:'visible'});
          for(let i=0;i<queue.length;i++){
            await page.waitForFunction(({remaining,text})=>window.__squad.data.town.news.length===remaining&&!document.querySelector('#townNews').hidden&&document.querySelector('#townNewsText').innerText===text,{remaining:16-i,text:newsText(queue[i])});
            assert.equal(await page.locator('#townNewsText').innerText(),newsText(queue[i]));
            assert.equal(await page.evaluate(()=>window.__squad.data.town.news.length),16-i);
            await page.locator('#townNewsClose').tap();
          }
          await page.locator('#townNews').waitFor({state:'hidden'});
          await page.waitForFunction(()=>window.__squad.data.town.news.length===0);
          assert.equal(await page.evaluate(()=>window.__squad.data.town.news.length),0);
          assert.ok(failed>0,'scene request really failed');
          assert.equal(await page.evaluate(()=>window.__townWorld.sceneReady),false);
          const drawn=await page.locator('.tw-canvas').evaluate(cv=>{
            const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
            const colors=new Set();for(let i=0;i<data.length;i+=4*97)colors.add(data[i]*65536+data[i+1]*256+data[i+2]);
            return colors.size;
          });
          assert.ok(drawn>8,'fallback canvas has actual drawn content');
          await touchPan(page,page.locator('#townWorld'));
          await record.capture('failed-plate-touch-fallback');
        }else{
          await page.waitForFunction(()=>window.__townWorld.sceneReady,{},{timeout:15000});
          await record.capture('actual-scene');
        }
        await page.locator('#btnFacilities').tap();
        await page.locator('#townFacilities').waitFor({state:'visible'});
        assert.equal(await page.locator('.town-growth [aria-current="step"]').innerText(),expected.name);
        assert.match(await page.locator('.town-growth-decor').innerText(),new RegExp('배치 장식 '+(ended?2:1)+'개'));
        await record.capture('growth-facilities');
        assert.deepEqual(errors,[]);
      } finally{try{await record.finish();}finally{await context.close();}}
    }
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});


test('10-U6 fixedRaid: actual touch, owned facilities, stationary camera and natural settlement', {timeout:240000}, async t => {
  if (!chromium) {t.skip('로컬 Playwright 없음');return;}
  const server=await serve(), browser=await chromium.launch({headless:true});
  try {
    for(const win of [true,false]) await t.test(win?'owned facilities / win':'engineer wall without owned facility / loss',async()=>{
      const save=playedSave({maxL:5,plays:4,stars:{1:2,2:2,3:2,4:2}});
      save.guard.n=win?80:1;save.guard.gun=win?10:0;save.guard.armor=win?10:0;
      save.guard.units=win?[]:[{id:'u1',cls:'engineer',grade:1,lv:1,xp:0,kit:'',hurt:0}];
      if(!win){save.guard.open.push('engineer');save.guard.uid=1;}
      save.fort.fac=win?{barricade:1,lamp:1,tower:1,magazine:1}:{};
      const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
      try {
        await context.addInitScript({content:`localStorage.setItem('squad.v1', ${JSON.stringify(JSON.stringify(save))});`});
        const page=await context.newPage(), errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(`http://127.0.0.1:${server.address().port}/squad/`);
        await page.locator('#raidBand').waitFor({state:'visible'});
        await page.waitForTimeout(SETTLE);
        await page.locator('#raidBand').tap();
        const before=await page.evaluate(()=>{const d=window.__squad.data;return {coins:d.coins,parts:d.parts,bp:Object.keys(d.guard.bp),done:{...d.raid.done}}});
        await page.locator('#rdGo').tap();
        await page.waitForFunction(()=>window.__squad.state?.raid?.front&&window.__squad.mode==='play');
        const owned=win?['barricade','lamp','magazine','tower']:[];
        await page.waitForFunction(owned=>owned.every(id=>window.__squad.info.raidFacilities.drawn.includes(id)),owned,{timeout:15000});
        const start=await page.evaluate(()=>({camera:window.__squad.info.camera,x:window.__squad.state.squad.x,fac:window.__squad.info.raidFacilities,wall:window.__squad.state.raid.wall}));
        assert.deepEqual(Object.keys(start.fac.active).sort(),owned);
        assert.deepEqual([...start.fac.drawn].sort(),owned);
        if(!win) assert.ok(start.wall>0,'engineer wall exists independently of ownership');
        const cv=await page.locator('#cv').boundingBox(); assert.ok(cv);
        const client=await context.newCDPSession(page);
        const x=cv.x+cv.width*.16,y=cv.y+cv.height*.65;
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await page.waitForTimeout(650);
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        const moved=await page.evaluate(()=>({camera:window.__squad.info.camera,x:window.__squad.state.squad.x}));
        assert.ok(Math.abs(moved.x-start.x)>.1,'real mobile touch changes squad x');
        assert.deepEqual(moved.camera,start.camera,'stationary camera while squad moves');
        if(win)await page.evaluate(()=>{window.__squad.auto=true;});
        // Sample the camera continuously, including the boss transition, without mutating combat state.
        await page.evaluate(()=>{window.__raidCameraTrace=[];const sample=()=>{const a=window.__squad;if(a.mode!=='play')return;window.__raidCameraTrace.push({camera:a.info.camera,boss:!!a.state.boss});requestAnimationFrame(sample)};sample()});
        // Real first-time guides pause the simulation. Acknowledge them through the actual UI.
        // Keep the same 120s overall deadline and all natural result assertions.
        const deadline=Date.now()+120000, guides=[];
        const snapshot=()=>page.evaluate(()=>{const a=window.__squad;return {mode:a.mode,phase:a.state?.phase,tick:a.state?.tick,t:a.state?.t,endT:a.state?.endT,head:document.querySelector('#guideHead')?.textContent,text:document.querySelector('#guideText')?.textContent,visible:!document.querySelector('#guide').hidden};});
        try {
          while(Date.now()<deadline && !(await page.locator('#scrRaidRes').isVisible())){
            if(await page.locator('#guide').isVisible()){
              const beforeGuide=await snapshot();
              await page.waitForTimeout(350);
              const paused=await snapshot();
              guides.push({before:beforeGuide,paused});
              assert.equal(paused.t,beforeGuide.t,'visible guide pauses natural combat');
              await page.locator('#guideOk').tap({timeout:Math.max(1,deadline-Date.now())});
              await page.locator('#guide').waitFor({state:'hidden',timeout:Math.max(1,deadline-Date.now())});
              console.log('D8 guide acknowledged',JSON.stringify(guides.at(-1)));
            }else await page.waitForTimeout(100);
          }
          assert.ok(await page.locator('#scrRaidRes').isVisible(),'natural settlement within 120s');
        }catch(error){console.error('D8 settlement diagnostic',JSON.stringify({state:await snapshot(),guides,errors}));throw error;}
        const result=await page.evaluate(()=>{const a=window.__squad,d=a.data;return {phase:a.state.phase,coins:d.coins,parts:d.parts,bp:Object.keys(d.guard.bp),done:{...d.raid.done},trace:window.__raidCameraTrace}});
        assert.equal(result.phase,win?'won':'lost');
        assert.ok(result.trace.length>0);
        for(const row of result.trace)assert.deepEqual(row.camera,start.camera);
        if(win){assert.ok(result.trace.some(row=>row.boss));assert.ok(result.coins>before.coins);assert.ok(result.parts>before.parts);assert.ok(result.bp.length>before.bp.length);assert.ok(Object.values(result.done).includes('direct'));}
        else {assert.equal(result.coins,before.coins);assert.equal(result.parts,before.parts);assert.deepEqual(result.bp,before.bp);assert.deepEqual(result.done,before.done);assert.ok(await page.locator('#rrAgain').isVisible());}
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
});


// BR5/6 current-version writer lock: real campaign settlement of the same
// saved run in two tabs. No fabricated result, receipt, coin or progression.
test('BR5/6 same saved L2 run two tabs; pending receipt reload/offline and stale news ack',{timeout:180000},async t=>{
  if(!chromium){t.skip('Playwright required in CI');return;}
  const server=await serve(),browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const url='http://127.0.0.1:'+server.address().port+'/squad/';
  try{
    const p=await ctx.newPage(),seed=playedSave({maxL:2,plays:1,stars:{1:3}});
    seed.upg={start:10,fire:10,coin:0};
    // Seed only once, so peer/reload uses the same actual storage.
    await ctx.addInitScript(d=>{if(localStorage.getItem('squad.v1')===null)localStorage.setItem('squad.v1',JSON.stringify(d));},seed);
    await p.goto(url);await p.waitForFunction(()=>window.__squad?.mode==='title');
    await p.evaluate(()=>{window.__squad.auto=true;window.__squad.startLevel(2,{quick:true});});
    await p.waitForFunction(()=>window.__squad.mode==='play');
    await p.locator('#btnPause').click();await p.waitForFunction(()=>window.__squad.mode==='pause');
    const runId=await p.evaluate(()=>JSON.parse(localStorage.getItem('squad.run.v1')).id);
    const q=await ctx.newPage();await q.goto(url);
    await q.waitForFunction(()=>window.__squad?.mode==='title');
    await q.locator('#resumeGo').click();await q.waitForFunction(()=>window.__squad.mode==='pause');
    assert.equal(await q.evaluate(()=>JSON.parse(localStorage.getItem('squad.run.v1')).id),runId);
    await q.evaluate(()=>{window.__squad.auto=true;});
    // Pause/resume is real UI; the shared run id is untouched.
    await Promise.all([p.locator('#pResume').click(),q.locator('#pResume').click()]);
    await Promise.all([p.waitForFunction(()=>window.__squad.mode==='result',null,{timeout:90000}),q.waitForFunction(()=>window.__squad.mode==='result',null,{timeout:90000})]);
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('squad.v1')));
    assert.equal(saved.lastRunId,runId);assert.equal(saved.maxL,3);
    assert.equal(saved.stats.wins,seed.stats.wins+1);
    assert.equal(saved.acquisitions.length,1);assert.equal(saved.acquisitions[0].id,'mungchi');
    assert.equal(saved.acquisitions[0].runId,runId);
    const token=saved.acquisitions[0].token;
    // Before explicit confirmation both tabs read the same pending right.
    await p.reload();await p.waitForFunction(tok=>window.__squad?.br.acquisitions().some(x=>x.token===tok),token);
    await q.reload();await q.waitForFunction(tok=>window.__squad?.br.acquisitions().some(x=>x.token===tok),token);
    // Localhost is a secure context; explicitly install the production SW for offline test.
    await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
    await p.reload();await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await ctx.setOffline(true);await p.reload();
    await p.waitForFunction(tok=>window.__squad?.br.acquisitions().some(x=>x.token===tok),token);
    await ctx.setOffline(false);
    const result=await Promise.all([p.evaluate(t=>window.__squad.br.confirmAcquisition(t),token),q.evaluate(t=>window.__squad.br.confirmAcquisition(t),token)]);
    assert.equal(result.filter(x=>x.changed).length,1);
    const final=await p.evaluate(()=>JSON.parse(localStorage.getItem('squad.v1')));
    assert.equal(final.acquisitions.length,1);assert.equal(final.acquisitions[0].acknowledged,true);
    assert.deepEqual(final.mates,saved.mates);
    assert.equal(final.coins,saved.coins);
    const news=await p.evaluate(()=>window.__squad.br.news());
    if(news){
      const results=await Promise.all([p.evaluate(t=>window.__squad.br.confirmNews(t),news.token),q.evaluate(t=>window.__squad.br.confirmNews(t),news.token)]);
      assert.equal(results.filter(x=>x.changed).length,1);
    }
  }finally{await ctx.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
});
