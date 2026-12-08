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
