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
import { SIM } from './archived-pre-e07/core.js';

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
  const {onBoot,newsBand}=await import('../assets/village.js');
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
            await page.waitForFunction(({remaining,text})=>window.__squad.data.town.news.length===remaining&&!document.querySelector('#townNews').hidden&&document.querySelector('#townNewsText').innerText===text,{remaining:16-i,text:newsBand(queue[i])});
            assert.equal(await page.locator('#townNewsText').innerText(),newsBand(queue[i]));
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


// BR5/6: keep the real blur/visibility/guide guards, but schedule contention
// at the settlement lock, not by expecting two foreground fights at once.
const BR_LOCK='squad.v1:settlement';
const brWait=(page,fn,arg,timeout=15000)=>page.waitForFunction(fn,arg,{timeout,polling:100});
const brRaw=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('squad.v1')));
const brDiag=page=>page.evaluate(async()=>({
  mode:window.__squad?.mode,phase:window.__squad?.state?.phase,t:window.__squad?.state?.t,
  tick:window.__squad?.state?.tick,endT:window.__squad?.state?.endT,
  hidden:document.hidden,focus:document.hasFocus(),guide:!document.querySelector('#guide')?.hidden,
  guideText:document.querySelector('#guideText')?.textContent,
  lastRunId:JSON.parse(localStorage.getItem('squad.v1')||'{}').lastRunId,
  locks:await navigator.locks?.query(),events:window.__brTabEvents?.slice(-12)
}));
async function brContext(browser,server,seed){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const origin='http://127.0.0.1:'+server.address().port,url=origin+'/squad/';
  await ctx.addInitScript(d=>{
    if(localStorage.getItem('squad.v1')===null)localStorage.setItem('squad.v1',JSON.stringify(d));
    window.__brTabEvents=[];
    const log=kind=>window.__brTabEvents.push({kind,hidden:document.hidden,focus:document.hasFocus(),mode:window.__squad?.mode,t:window.__squad?.state?.t});
    for(const event of ['blur','focus'])window.addEventListener(event,()=>{log(event);queueMicrotask(()=>log(event+'-after'));});
    document.addEventListener('visibilitychange',()=>{log('visibility');queueMicrotask(()=>log('visibility-after'));});
  },seed);
  // Same-origin blank page is only a scheduling gate. No product state/lock
  // implementation is patched and no terminal combat state is injected.
  await ctx.route(origin+'/__br56_lock',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>BR56 lock gate</title>'}));
  const holder=await ctx.newPage();await holder.goto(origin+'/__br56_lock');
  const newGamePage=async()=>{
    const page=await ctx.newPage();await page.goto(url);
    await brWait(page,()=>window.__squad?.mode==='title');
    return page;
  };
  return {ctx,holder,newGamePage};
}
async function brHold(holder){
  await holder.evaluate(name=>{
    window.__brHeld=false;
    window.__brDone=navigator.locks.request(name,()=>new Promise(release=>{window.__brRelease=release;window.__brHeld=true;}));
  },BR_LOCK);
  await brWait(holder,()=>window.__brHeld);
}
async function brRelease(holder){
  await holder.evaluate(async()=>{window.__brRelease();await window.__brDone;window.__brHeld=false;});
}
const brPending=holder=>holder.evaluate(async name=>(await navigator.locks.query()).pending.filter(x=>x.name===name).length,BR_LOCK);
async function brWaitPending(holder,count){
  await brWait(holder,async ({name,count})=>(await navigator.locks.query()).pending.filter(x=>x.name===name).length===count,{name:BR_LOCK,count});
}
async function brDriveWin(page,holder,count,label){
  await page.bringToFront();
  await page.evaluate(()=>{window.__squad.auto=true;});
  const deadline=Date.now()+65000;
  const samples=[];let lastSample=0;
  while(Date.now()<deadline){
    const state=await brDiag(page);
    if(Date.now()-lastSample>=3000){samples.push(state);lastSample=Date.now();}
    const pending=await brPending(holder);
    if(pending===count){
      assert.equal(state.phase,'won',label+' must reach natural victory before queueing');
      console.log('BR56 natural settlement queued',JSON.stringify({label,state,pending,samples}));
      return;
    }
    assert.ok(pending<count,label+' unexpected extra settlement request');
    if(state.mode==='result')throw Error(label+' bypassed held settlement lock');
    if(state.mode==='pause'){
      await page.bringToFront();
      await page.locator('#pResume').click({timeout:5000});
    }else if(state.mode==='play'&&state.guide){
      // Real first-time guide pauses the simulation; obey its 250ms guard.
      await page.waitForTimeout(300);
      if(await page.locator('#guide').isVisible())await page.locator('#guideOk').click({timeout:5000});
    }
    await page.waitForTimeout(100);
  }
  console.error('BR56 drive timeout',JSON.stringify({label,samples,final:await brDiag(page),pending:await brPending(holder)}));
  throw Error(label+' did not reach natural settlement under held lock');
}
async function brExpectedCoins(page,L,par){
  return page.evaluate(async ({L,par})=>{
    const C=await import('./assets/core.js'),S=await import('./assets/store.js'),V=await import('./assets/village.js');
    const d=S.load(),s=window.__squad.state,lv=C.prepareLevel(L,1);
    const stars=C.starsFor(par,s.squad.n,true,lv);
    const base=C.coinsFor(lv,s,true,stars,10*S.upgLv(d,'coin'))*C.petCoinMul(s)+20*Math.max(0,stars-(d.stars[L]||0));
    return {stars,delta:base+V.bonusCoins(d,base)};
  },{L,par});
}
async function brJoin(page){
  await page.bringToFront();
  const deadline=Date.now()+20000;
  while(Date.now()<deadline){
    if(await page.locator('#scrJoin').isVisible())return;
    if(await page.locator('#scrStory').isVisible())await page.locator('#storySkip').click();
    else await page.waitForTimeout(100);
  }
  throw Error('acquisition modal did not appear: '+JSON.stringify(await brDiag(page)));
}
const brReceipt=(page,id)=>page.evaluate(id=>window.__squad.br.acquisitions().find(x=>x.id===id),id);
const brSavedRun=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('squad.run.v1')||'null'));

test('BR5/6 real L2 same saved run, cross L3 settlement/old receipt ack, offline and UI deferral',{timeout:240000},async t=>{
  if(!chromium){t.skip('Playwright required in CI');return;}
  const server=await serve(),browser=await chromium.launch({headless:true});
  let env,p,q;
  try{
    const seed=playedSave({maxL:2,plays:1,stars:{1:3}});
    seed.upg={start:10,fire:10,coin:0};
    env=await brContext(browser,server,seed);
    const {holder,newGamePage}=env;
    p=await newGamePage();await p.bringToFront();
    await p.evaluate(()=>{window.__squad.auto=true;window.__squad.startLevel(2,{quick:true});});
    await brWait(p,()=>window.__squad.mode==='play');
    await p.locator('#btnPause').click();await brWait(p,()=>window.__squad.mode==='pause');
    const original=await brSavedRun(p);assert.ok(original?.id);assert.equal(original.L,2);
    q=await newGamePage();await q.bringToFront();
    await q.locator('#resumeGo').click();await brWait(q,()=>window.__squad.mode==='pause');
    assert.equal((await brSavedRun(q)).id,original.id);
    await brHold(holder);
    // Instrument the old simultaneous-play assumption before correcting it.
    await p.bringToFront();await p.locator('#pResume').click();
    await p.waitForTimeout(350);
    const foreground=await brDiag(p);
    await q.bringToFront();await q.locator('#pResume').click();
    await q.waitForTimeout(750);
    console.log('BR56 original foreground assumption',JSON.stringify({foreground,p:await brDiag(p),q:await brDiag(q),pending:await brPending(holder)}));
    // Two actual settlements queue in a known order, each after a foreground
    // natural victory. Losing focus never forces a fake victory or a save.
    await brDriveWin(p,holder,1,'L2 first tab');
    await brDriveWin(q,holder,2,'L2 peer');
    const before=await brRaw(holder),expected=await brExpectedCoins(p,2,original.par);
    assert.notEqual(before.lastRunId,original.id);
    assert.equal(before.maxL,2);assert.equal(before.acquisitions.length,0);
    assert.equal(before.stats.wins,seed.stats.wins);
    await brRelease(holder);
    await Promise.all([p,q].map(page=>brWait(page,()=>window.__squad.mode==='result')));
    const saved=await brRaw(holder);
    assert.equal(saved.lastRunId,original.id);assert.equal(saved.maxL,3);
    assert.equal(saved.stats.wins,before.stats.wins+1);
    assert.equal(saved.coins,before.coins+expected.delta);
    assert.equal(saved.stars[2],expected.stars);
    assert.equal(saved.acquisitions.length,1);assert.equal(saved.acquisitions[0].id,'mungchi');
    assert.equal(saved.acquisitions[0].runId,original.id);
    assert.equal(saved.acquisitions[0].acknowledged,false);assert.ok(saved.mates.mungchi);
    const token=saved.acquisitions[0].token;
    console.log('BR56 L2 same-run result',JSON.stringify({runId:original.id,before:{coins:before.coins,wins:before.stats.wins},after:{coins:saved.coins,wins:saved.stats.wins,maxL:saved.maxL},expected,token}));
    // Actual story skip and back gesture while the original run's history is armed.
    await p.bringToFront();await p.locator('#resMenu').click();await brJoin(p);
    assert.equal((await brReceipt(p,'mungchi')).token,token);
    await p.evaluate(()=>history.back());
    await brWait(p,()=>document.querySelector('#scrJoin').hidden);
    assert.equal((await brReceipt(p,'mungchi')).token,token);
    // Replay is read-only; use the actual existing HQ/past-story screen.
    await p.locator('#btnFacilities').click();
    await p.locator('#townFacilityList').getByRole('button',{name:/본부/}).first().click();
    await p.locator('#btnPast').click();
    const replayBefore=await brRaw(holder);
    await p.locator('#pastList .past-row').filter({hasText:'뭉치 합류'}).click();
    await p.locator('#storySkip').click();await brWait(p,()=>document.querySelector('#scrStory').hidden);
    const replayAfter=await brRaw(holder);
    assert.deepEqual(replayAfter.acquisitions,replayBefore.acquisitions);
    assert.deepEqual(replayAfter.story,replayBefore.story);
    assert.deepEqual(replayAfter.mates,replayBefore.mates);
    // Existing SW, genuine offline navigation and pending receipt recovery.
    await p.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;});
    await p.reload();await brWait(p,()=>!!navigator.serviceWorker.controller);
    await env.ctx.setOffline(true);await p.reload();
    await brWait(p,t=>window.__squad?.br.acquisitions().some(x=>x.token===t),token);
    await brJoin(p);await p.locator('#joinLater').click();
    await brWait(p,()=>document.querySelector('#scrJoin').hidden);
    assert.equal((await brReceipt(p,'mungchi')).token,token);
    assert.equal((await brRaw(holder)).acquisitions[0].acknowledged,false);
    await env.ctx.setOffline(false);
    // L3 new ownership and an older L2 receipt ack cross the SAME writer lock.
    // q stays on its real result screen; no new run/receipt or reward is seeded.
    await p.bringToFront();
    await p.evaluate(()=>{window.__squad.auto=true;window.__squad.startLevel(3,{quick:true});});
    await brWait(p,()=>window.__squad.mode==='play');
    await p.locator('#btnPause').click();await brWait(p,()=>window.__squad.mode==='pause');
    const next=await brSavedRun(p);assert.equal(next.L,3);assert.notEqual(next.id,original.id);
    await brHold(holder);
    await brDriveWin(p,holder,1,'L3 new acquisition');
    await q.evaluate(t=>{window.__brAck=window.__squad.br.confirmAcquisition(t);},token);
    await brWaitPending(holder,2);
    // A duplicate confirmation queues behind the first without changing deck.
    await q.evaluate(t=>{window.__brAck2=window.__squad.br.confirmAcquisition(t);},token);
    await brWaitPending(holder,3);
    const crossBefore=await brRaw(holder),crossExpected=await brExpectedCoins(p,3,next.par);
    assert.equal(crossBefore.acquisitions[0].acknowledged,false);
    await brRelease(holder);
    await brWait(p,()=>window.__squad.mode==='result');
    const ack=await q.evaluate(()=>Promise.all([window.__brAck,window.__brAck2]));
    assert.equal(ack.filter(x=>x.changed).length,1);assert.ok(ack.every(x=>x.ok));
    const final=await brRaw(holder);
    assert.equal(final.lastRunId,next.id);assert.equal(final.maxL,4);
    assert.equal(final.stats.wins,crossBefore.stats.wins+1);
    assert.equal(final.coins,crossBefore.coins+crossExpected.delta);
    assert.equal(final.stars[3],crossExpected.stars);
    assert.equal(final.acquisitions.length,2);
    assert.equal(final.acquisitions[0].token,token);assert.equal(final.acquisitions[0].acknowledged,true);
    assert.equal(final.acquisitions[1].id,'fox');assert.equal(final.acquisitions[1].runId,next.id);
    assert.equal(final.acquisitions[1].acknowledged,false);assert.ok(final.mates.fox);
    assert.deepEqual(final.deck,crossBefore.deck);
    console.log('BR56 crossed settlement/ack',JSON.stringify({runId:next.id,ack,expected:crossExpected,receipts:final.acquisitions}));
  }catch(error){
    console.error('BR56 tab diagnostic',JSON.stringify(await Promise.all([p,q].filter(Boolean).map(brDiag))));
    throw error;
  }finally{
    if(env)await env.ctx.close();
    await browser.close();await new Promise(resolve=>server.close(resolve));
  }
});

test('BR5/6 actual browser callbacks, guaranteed duplicate FIFO, fresh fallback and separate alarm',{timeout:90000},async t=>{
  if(!chromium){t.skip('Playwright required in CI');return;}
  const server=await serve(),browser=await chromium.launch({headless:true});
  let env,p,q;
  try{
    const S=await import('../assets/store.js'),V=await import('../assets/village.js'),B=await import('../assets/brstate.js');
    let seed=playedSave({maxL:61,plays:60,stars:Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]))});
    seed.cyc={2:{maxL:32,cur:32,stars:{},best:{},fails:{}}};seed.cycle=2;seed.endSeen=1;
    seed.raid={...seed.raid,c:2,done:Object.fromEntries([5,10,15,20,25,30].map(L=>[L,'direct']))};
    seed.quest={1:1};seed=S.normalize(seed);
    seed.story.seen=SCENES.filter(sc=>sceneReached(seed,sc.when)).map(sc=>sc.id);
    V.onBoot(seed);V.townNews(seed,16);B.appendNews(seed.town,[{k:'quest',L:1},{k:'quest',L:1}]);
    env=await brContext(browser,server,seed);
    const {holder,newGamePage}=env;
    p=await newGamePage();q=await newGamePage();await p.bringToFront();
    const read=page=>page.evaluate(()=>window.__squad.br.news());
    const first=await read(p);assert.ok(first);assert.equal(first.destination,'quests');assert.equal(first.targetId,1);
    const before=await brRaw(holder);
    assert.equal(before.town.news.length,2);assert.deepEqual(before.town.news[0],before.town.news[1]);
    const bad=await p.evaluate(async token=>{
      const br=window.__squad.br,seen=[];
      const f=await br.moveNews(token,d=>{seen.push(d);return false;});
      const e=await br.moveNews(token,d=>{seen.push(d);throw Error('intentional test opener failure');});
      return {f,e,seen};
    },first.token);
    assert.equal(bad.seen.length,2);assert.ok(!bad.f.ok&&!bad.e.ok);
    assert.equal((await read(p)).token,first.token);
    assert.deepEqual((await brRaw(holder)).town.news,before.town.news);
    // Test-only external state transition, NOT a reward or a result injection.
    // The queued click must re-resolve against a valid, persisted L30 alarm.
    // A fabricated quests scar would be removed by store.fixFort().
    const normalizedState=page=>page.evaluate(async()=>{
      const S=await import('./assets/store.js'),G=await import('./assets/guard.js');
      const d=S.load(),town=document.querySelector('#scrTown'),guard=document.querySelector('#scrGuard');
      return {raid:d.raid,fort:d.fort,cycle:d.cycle,due:G.raidDue(d),guardOn:G.guardOn(d),
        news:window.__squad?.br.news(),alarm:window.__squad?.br.alarm(),
        screen:{mode:window.__squad?.mode,townHidden:town?.hidden,townInert:town?.inert,guardHidden:guard?.hidden}};
    });
    await brHold(holder);
    await p.evaluate(token=>{
      window.__brMove=window.__squad.br.moveNews(token,d=>{
        window.__brMoved=d;
        return d.destination==='town'&&!document.querySelector('#scrTown').hidden&&!document.querySelector('#scrTown').inert;
      });
    },first.token);
    await brWaitPending(holder,1);
    let activated;
    try{
      await holder.evaluate(()=>{
        const d=JSON.parse(localStorage.getItem('squad.v1'));
        if(d.raid.c!==2||d.raid.done[30]!=='direct')throw Error('expected resolved cycle 2 L30 alarm');
        delete d.raid.done[30];
        localStorage.setItem('squad.v1',JSON.stringify(d));
      });
      activated=await normalizedState(p);
      assert.deepEqual(activated.due,{c:2,k:6,L:30},JSON.stringify(activated));
      assert.equal(activated.guardOn,true,JSON.stringify(activated));
    }finally{
      await brRelease(holder);
    }
    const moved=await p.evaluate(async()=>({result:await window.__brMove,desc:window.__brMoved}));
    console.log('BR56 fresh alarm fallback',JSON.stringify({first,activated,moved,normalized:await normalizedState(p)}));
    assert.equal(moved.result.changed,true);
    assert.equal(moved.desc.destination,'town');
    assert.equal(moved.desc.reason,'alarm');
    const second=await read(p);assert.ok(second);assert.notEqual(second.token,first.token);
    assert.equal((await p.evaluate(t=>window.__squad.br.confirmNews(t),first.token)).ok,false);
    assert.equal((await read(p)).token,second.token);
    // The same active alarm does not consume the other FIFO item. Actual
    // existing barracks opener (not an invented CTA or a simulated battle).
    await brWait(p,()=>!!window.__squad.br.alarm());
    const alarm=await p.evaluate(()=>window.__squad.br.alarm());assert.equal(alarm.destination,'guard');
    assert.equal(alarm.token,'alarm:2:6');
    const alarmMove=await p.evaluate(t=>window.__squad.br.moveAlarm(t,d=>{
      if(d.destination!=='guard')return false;
      document.querySelector('#btnTownGuard').click();
      return window.__squad.mode==='guard'&&!document.querySelector('#scrGuard').hidden;
    }),alarm.token);
    assert.equal(alarmMove.ok,true);assert.equal((await read(p)).token,second.token);
    await holder.evaluate(()=>{const d=JSON.parse(localStorage.getItem('squad.v1'));d.raid.done[30]='direct';localStorage.setItem('squad.v1',JSON.stringify(d));});
    const stale=await p.evaluate(async t=>{
      let called=false;const result=await window.__squad.br.moveAlarm(t,()=>{called=true;return true;});return {result,called};
    },alarm.token);
    assert.equal(stale.result.ok,false);assert.equal(stale.called,false);assert.equal((await read(p)).token,second.token);
    const confirms=await Promise.all([p,q].map(page=>page.evaluate(t=>window.__squad.br.confirmNews(t),second.token)));
    assert.equal(confirms.filter(x=>x.changed).length,1);
    const final=await brRaw(holder);
    assert.deepEqual(final.town.news,[]);
    for(const key of ['coins','parts','mates','deck','bond','quest','lab','acquisitions'])assert.deepEqual(final[key],before[key],key+' changed on news ack');
    console.log('BR56 exact FIFO/route result',JSON.stringify({first,second,bad,moved,alarm,alarmMove,stale,confirms}));
  }catch(error){
    console.error('BR56 news diagnostic',JSON.stringify(await Promise.all([p,q].filter(Boolean).map(async page=>{
      try{return {tab:await brDiag(page),normalized:await page.evaluate(async()=>{
        const S=await import('./assets/store.js'),G=await import('./assets/guard.js'),d=S.load();
        return {raid:d.raid,fort:d.fort,cycle:d.cycle,due:G.raidDue(d),guardOn:G.guardOn(d),
          moved:window.__brMoved,news:window.__squad?.br.news(),alarm:window.__squad?.br.alarm(),
          townHidden:document.querySelector('#scrTown')?.hidden,townInert:document.querySelector('#scrTown')?.inert,
          guardHidden:document.querySelector('#scrGuard')?.hidden};
      })};}catch(e){return {diagnosticError:String(e)};}
    }))));
    throw error;
  }finally{
    if(env)await env.ctx.close();
    await browser.close();await new Promise(resolve=>server.close(resolve));
  }
});
