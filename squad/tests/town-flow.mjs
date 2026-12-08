/* node --test squad/tests/town-flow.mjs — 390×844 화면 흐름과 브라우저 오류 확인(작업판 X-T2)
   - 새 저장: 마을을 거치지 않고 바로 레벨 1 전투가 열린다(6a-E1 첫 출격)
   - 첫 승리 뒤 저장 · 수비대 저장: 마을 드래그 → 전체 보기 → 시설에서 건물 열기/닫기
   저장은 '이미 본 것'(지난 장면 · 합류 안내 · 난이도 · 한 번 안내)을 채워 둔다. 늦게 뜨는 창이 클릭을 가로채면 결과가 그때그때 달라지기 때문이다.
   그 뒤에도 창이 뜨면 시험이 실패한다(마을을 덮는 창이 새로 생겼다는 뜻). */
import test from 'node:test';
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
        try {
          const errors = [];
          const page = await context.newPage();
          page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
          page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
          page.on('response', (response) => { if (response.status() === 404) errors.push(`404: ${response.url()}`); });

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
            assert.deepEqual(errors, [], `${scenario.name}에서 브라우저 오류`);
            return;
          }

          const town = page.locator('#scrTown');
          await town.waitFor({ state: 'visible' });
          await page.waitForTimeout(SETTLE);
          for (const sel of OVERLAYS) assert.equal(await page.locator(sel).isVisible(), false, `${scenario.name}: ${sel} 창이 마을을 덮었다`);

          const world = page.locator('#townWorld');
          await world.dragTo(world, { sourcePosition: { x: 310, y: 620 }, targetPosition: { x: 85, y: 470 }, steps: 8 });
          const overview = page.locator('#townOverview');
          await overview.click();
          assert.equal(await overview.getAttribute('aria-pressed'), 'true');
          await page.getByRole('button', { name: '시설', exact: true }).click();
          const facilities = page.locator('#townFacilities');
          await facilities.waitFor({ state: 'visible' });
          await page.locator('#townFacilityList').getByRole('button', { name: /본부/ }).first().click();
          await facilities.waitFor({ state: 'hidden' });
          const opened = page.locator('section.screen:not([hidden])').filter({ has: page.getByRole('button', { name: '닫기' }) }).last();
          await opened.getByRole('button', { name: '닫기' }).first().click();
          await town.waitFor({ state: 'visible' });
          assert.deepEqual(errors, [], `${scenario.name}에서 브라우저 오류`);
        } finally {
          await context.close();
        }
      });
    }
  } finally {
    await browser.close();
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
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
        await page.goto(`http://127.0.0.1:${server.address().port}/squad/?fixedRaid=1`);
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
        await page.locator('#scrRaidRes').waitFor({state:'visible',timeout:120000});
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
