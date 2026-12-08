/* Targeted independent old-mark and real repair browser evidence. */
import test from 'node:test';
import { evidence } from './helpers/browser-evidence.mjs';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, totalStars } from '../assets/store.js';
import { raidDue, syncRaid } from '../assets/guard.js';
import { joinByProgress } from '../assets/mates.js';
import { heroesEarned, HERO_IDS } from '../assets/roster.js';
import { SCENES } from '../assets/story.js';
import { SIM, RAID, raidL } from '../assets/core.js';
import { syncBond } from '../assets/bond.js';
import { onFinish } from '../assets/village.js';
import { questInfo } from '../assets/quest.js';

let chromium;
try { ({ chromium } = await import('playwright')); }
catch (error) { if (process.env.CI || error.code !== 'ERR_MODULE_NOT_FOUND') throw error; }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };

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

function clearedRaids(save, cycle = 2) {
  save.raid = { ...save.raid, c: cycle, done: Object.fromEntries(Array.from({ length: RAID.n }, (_, i) => [raidL(i + 1), 'pass'])) };
  syncRaid(save);
  // syncRaid forms a guard when the old save has crossed its first alert; make it known so boot shows no join notice.
  return save;
}

function chapterTwoSave() {
  const save = defaults();
  save.maxL = 61; save.cur = 61; save.cycle = 2; save.endSeen = 1;
  save.cyc[2] = { maxL: 31, cur: 31, stars: {}, best: {}, fails: {} };
  save.quest = { 1: 1, 2: 1, 3: 1, 4: 1 };
  save.lab = ['', '', '', '', '', ''];
  joinByProgress(save);
  clearedRaids(save, 2);
  save.seenHeroes = heroesEarned(save.maxL, totalStars(save));
  save.story.seen = SCENES.map((scene) => scene.id);
  save.seenSim = SIM;
  Object.assign(save.tips, { townStory: 1, story: 1, endgame: 1 });
  save.nagged = 1;   // maxL ≥ 10의 백업 권하기 안내가 늦게 떠서 클릭을 가로막지 않게
  syncBond(save, []);
  // Run the actual settlement hook: L5's keep-half request becomes the fifth note and a town alert.
  const result = onFinish(save, {
    mode: 'campaign', won: true, cycle: 2, L: 5, stars: 2, prevStars: 0,
    lead: '', sup: [], paid: true,
    s: { squad: { n: 10, peak: 10 }, stats: {} },
  });
  assert.equal(save.quest[5], 1, 'fixture settlement should complete L5 request');
  assert.ok(result.news.some((news) => news.k === 'quest' && news.L === 5));
  save.town.news = result.news.filter((news) => news.k === 'quest');
  return save;
}


async function openPage(browser, port, save, scenario) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  page.on('response', (response) => { if (response.status() === 404) errors.push(`404: ${response.url()}`); });
  const record = await evidence(context, page, 'independent-scar', scenario, errors);
  try {
  await context.addInitScript({ content: `localStorage.setItem('squad.v1', ${JSON.stringify(JSON.stringify(save))});` });
  await page.goto(`http://127.0.0.1:${port}/squad/`);
  await page.locator('#scrTown').waitFor({ state: 'visible', timeout: 10000 });
  assert.deepEqual(page.viewportSize(), { width: 390, height: 844 });
  await record.capture('town');
  return { context, page, errors, record };
  } catch (error) {
    try { await record.finish(); } finally { await context.close(); }
    throw error;
  }
}


import { repairCost } from '../assets/defense.js';
import { lifeInfo } from '../assets/deco.js';

test('111 legacy marks / actual paid and free repair, 390×844', async t => {
  assert.ok(chromium, 'Playwright required');
  const server = await serve(), browser = await chromium.launch({headless:true});
  try {
    for (const kind of ['mark-only','paid','free-zero-funds']) await t.test(kind, async () => {
      const save=chapterTwoSave();
      save.town.news=[]; save.raid.news=[]; save.raid.pend=[];
      save.coins=kind==='free-zero-funds'?0:100000;
      save.parts=kind==='free-zero-funds'?0:1000;
      save.guard.n=80; save.guard.gun=10; save.guard.armor=10;
      save.fort.fac.lamp=1; save.fort.gift=1;
      save.fort.mark=['shop','quests','diner'];
      save.fort.scar=kind==='mark-only'?[]:['lamp'];
      save.fort.sleep=kind==='mark-only'?0:2;
      const {context,page,errors,record}=await openPage(browser,server.address().port,save,kind);
      const snapshot=()=>page.evaluate(()=>structuredClone(window.__squad.data));
      try {
        await page.waitForTimeout(2500);
        await page.locator('#btnFacilities').tap();
        await page.locator('#townFacilityList').getByRole('button',{name:/방어 시설/}).tap();
        await page.locator('#scrFort').waitFor({state:'visible'});
        const before=await snapshot();
        assert.deepEqual(before.fort.mark,save.fort.mark);
        assert.deepEqual(before.fort.scar,save.fort.scar);
        const paid=page.locator('#ftBody').getByRole('button',{name:/재화로 복구/});
        const free=page.locator('#ftBody').getByRole('button',{name:/복구 의뢰 · 무료/});
        await record.capture('fort-before');
        if(kind==='mark-only'){
          assert.equal(await paid.count(),0); assert.equal(await free.count(),0);
          await page.locator('#ftBack').tap();
          await page.locator('#btnTownMenu').tap();
          await page.locator('#btnTownDecor').tap();
          await page.locator('#scrDeco').waitFor({state:'visible'});
          const diner=lifeInfo(before).find(x=>x.id==='diner');
          assert.ok(diner.lv>0);
          assert.match(await page.locator('#decoLife').innerText(), /휴게소 식당/);
          await page.locator('#decoShopTab').tap();
          assert.equal(await page.locator('#decoShopWhy').isVisible(),false);
          await page.locator('.deco-shop-item').filter({hasText:'나무 벤치'}).getByRole('button',{name:'사기'}).tap();
          const after=await snapshot();
          assert.equal(after.coins,before.coins-800);
          assert.equal(after.town.buy.shop_bench,1);
          assert.deepEqual(after.fort.mark,before.fort.mark);
          await record.capture('legacy-shop-life');
        } else {
          if(kind==='paid'){
            const cost=repairCost(before);
            assert.equal(await paid.isEnabled(),true);
            await paid.tap();
            const after=await snapshot();
            assert.equal(after.coins,before.coins-cost.coin);
            assert.equal(after.parts,before.parts-cost.parts);
          } else {
            assert.equal(await paid.isDisabled(),true);
            assert.equal(await free.isEnabled(),true);
            await free.tap();
            await page.evaluate(()=>{window.__squad.auto=true});
            await page.locator('#scrRaidRes').waitFor({state:'visible',timeout:120000});
            assert.equal(await page.evaluate(()=>window.__squad.state.phase),'won','natural bot repair must win; no forced terminal state');
            const after=await snapshot();
            assert.equal(after.coins,before.coins);
            assert.equal(after.parts,before.parts);
          }
          const after=await snapshot();
          assert.deepEqual(after.fort.scar,[]);
          assert.equal(after.fort.sleep,0);
          assert.equal(after.fort.fixed.lamp,1);
          assert.deepEqual(after.fort.mark,before.fort.mark);
          await record.capture('repair-after');
        }
        assert.deepEqual(errors,[]);
      } finally { try { await record.finish(); } finally {await context.close();} }
    });
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
});
