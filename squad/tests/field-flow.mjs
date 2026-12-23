/* node --test squad/tests/field-flow.mjs — 8-U1 화면 흐름(390×844): 게시판 · 연구소 · 새벽 지도 · 정산 알림 · 1회차 · 비상 · 옛 저장(8-T1) */
import test from 'node:test';
import { evidence } from './helpers/browser-evidence.mjs';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults, totalStars, sceneReached } from '../assets/store.js';
import { raidDue, syncRaid } from '../assets/guard.js';
import { joinByProgress } from '../assets/mates.js';
import { heroesEarned, HERO_IDS } from '../assets/roster.js';
import { SCENES } from '../assets/story.js';
import { SIM, RAID, raidL } from './archived-pre-e07/core.js';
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
  save.acquisitions = []; // historical already-owned fixture; BR5 new ownership tested separately
  clearedRaids(save, 2);
  save.seenHeroes = heroesEarned(save.maxL, totalStars(save));
  save.story.seen = SCENES.map((scene) => scene.id);
  save.seenSim = SIM;
  Object.assign(save.tips, { townStory: 1, story: 1, endgame: 1 });
  save.nagged = 1;   // maxL ≥ 10의 백업 권하기 안내가 늦게 떠서 클릭을 가로막지 않게
  syncBond(save, []);
  // Run the actual settlement hook: L5's independently confirmed two-flip request becomes the fifth note and a town alert.
  const result = onFinish(save, {
    mode: 'campaign', won: true, cycle: 2, L: 5, stars: 2, prevStars: 0,
    lead: '', sup: [], paid: true,
    s: { squad: { n: 10, peak: 10 }, stats: { flips: 2 } },
  });
  assert.equal(save.quest[5], 1, 'fixture settlement should complete L5 request');
  assert.ok(result.news.some((news) => news.k === 'quest' && news.L === 5));
  save.town.news = result.news.filter((news) => news.k === 'quest');
  return save;
}

function emergencySave() {
  const save = chapterTwoSave();
  save.town.news = [];
  save.raid = { ...save.raid, c: 2, done: {} };
  syncRaid(save);
  return save;
}

// These facility tests start from a player who has already seen the progress-related
// onboarding. Match town-flow's playedSave instead of leaving defaults().story empty.
function markProgressNoticesSeen(save) {
  joinByProgress(save);
  save.acquisitions = []; // historical already-owned fixture; BR5 new ownership tested separately
  syncRaid(save);
  save.seenHeroes = heroesEarned(save.maxL, totalStars(save));
  save.story.seen = SCENES.filter((sc) => sceneReached(save, sc.when)).map((sc) => sc.id);
  save.seenSim = SIM;
  Object.assign(save.tips, { townStory: 1, story: 1, endgame: 1 });
  return save;
}

function firstCycleSave() {
  const save = defaults();
  save.maxL = 4; save.cur = 4; save.stars = { 1: 2, 2: 2, 3: 2 };
  save.plays = 3;
  return markProgressNoticesSeen(save);
}

function oldSave() {
  const save = defaults();
  save.maxL = 61; save.cur = 1; save.v = 1;
  // Preserve already-read story/notice fields; the older facility fields below
  // remain absent and must still be migrated by the real loader.
  markProgressNoticesSeen(save);
  for (const key of ['cycle', 'endSeen', 'cyc', 'endless', 'town', 'guard', 'raid', 'fort', 'bond', 'quest', 'lab']) delete save[key];
  save.nagged = 1;   // 백업 권하기 안내가 게시판 클릭을 가로막지 않게
  return save;
}

test('8-T1 저장 꾸러미: 실제 의뢰 정산·비상·옛 저장 상태', () => {
  const settled = chapterTwoSave();
  assert.equal(settled.quest[5], 1);
  assert.deepEqual(settled.town.news, [{ k: 'quest', L: 5 }]);
  assert.equal(raidDue(settled), null);

  const emergency = emergencySave();
  assert.ok(raidDue(emergency));
  assert.equal(questInfo(emergency, 2, 1).shut, true);

  const first = firstCycleSave();
  assert.equal(first.cycle, 1);
  assert.ok(first.story.seen.includes('prologue'));
  assert.ok(SCENES.filter((sc) => sceneReached(first, sc.when)).every((sc) => first.story.seen.includes(sc.id)));

  const old = oldSave();
  assert.equal(old.v, 1);
  assert.ok(old.story.seen.includes('prologue'));
  assert.equal(old.quest, undefined);
  assert.equal(old.lab, undefined);
  assert.equal(old.cyc, undefined);
});

async function openPage(browser, port, save, scenario) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  page.on('response', (response) => { if (response.status() === 404) errors.push(`404: ${response.url()}`); });
  const record = await evidence(context, page, 'field-flow', scenario, errors);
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

async function assertFitsPhone(page, selector) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box, `${selector} should be visible`);
  assert.ok(box.x >= -0.5 && box.y >= -0.5 && box.x + box.width <= 390.5 && box.y + box.height <= 844.5,
    `${selector} should fit 390×844, got ${JSON.stringify(box)}`);
}

test('390×844: 8-U1 게시판·연구소·새벽 지도와 정산 알림, 1회차·비상·옛 저장', async (t) => {
  if (!chromium) { t.skip('로컬 Playwright가 없습니다. CI에서는 Playwright가 필수입니다.'); return; }
  const server = await serve();
  const { port } = server.address();
  const browser = await chromium.launch({ headless: true });
  try {
    await t.test('2회차 정산 알림 → 의뢰 카드 → 연구 선택 → 새벽 지도', async () => {
      const { context, page, errors, record } = await openPage(browser, port, chapterTwoSave(), 'chapter-two');
      try {
        const news = page.locator('#townNews');
        await news.waitFor({ state: 'visible', timeout: 10000 });
        assert.match(await page.locator('#townNewsText').innerText(), /현장 의뢰 완료 — 레벨 5/);
        await record.capture('settlement-news');
        await page.getByRole('button', { name: '마을 소식 닫기' }).click();

        await page.locator('#btnFacilities').click();
        await page.locator('#townFacilityList').getByRole('button', { name: /의뢰 게시판/ }).click();
        await page.locator('#scrQuests').waitFor({ state: 'visible' });
        await assertFitsPhone(page, '#scrQuests');
        await record.capture('quests');
        assert.equal(await page.locator('#fieldQuestRegions .field-region-button').count(), 5);
        assert.equal(await page.locator('#fieldQuestCount').innerText(), '현장 노트 5 / 60');

        // The current chapter is preselected. Level 31 is open and its request summary is visible on the card.
        await page.locator('#fieldQuestList .field-quest').first().click();
        await page.locator('#scrCard').waitFor({ state: 'visible' });
        const requestCard = page.locator('#cardQuest');
        await requestCard.waitFor({ state: 'visible' });
        assert.match(await requestCard.innerText(), /의뢰 —/);
        assert.equal(await page.locator('#cardQuestBack').isVisible(), true);
        await page.locator('#cardQuestBack').click();
        await page.locator('#scrQuests').waitFor({ state: 'visible' });

        await page.locator('#fieldQuestLab').click();
        await page.locator('#scrLab').waitFor({ state: 'visible' });
        await assertFitsPhone(page, '#scrLab');
        await record.capture('research');
        assert.equal(await page.locator('#fieldLabNotes').innerText(), '현장 노트 5개');
        const research = page.getByRole('button', { name: /넓은 탁자/ });
        await research.click();
        assert.equal(await research.getAttribute('aria-pressed'), 'true');
        assert.equal(await page.evaluate(() => window.__squad.data.lab[0]), 'card4');
        await page.locator('#fieldLabBack').click();
        await page.locator('#scrQuests').waitFor({ state: 'visible' });
        await page.getByRole('button', { name: '닫기', exact: true }).first().click();
        await page.locator('#scrTown').waitFor({ state: 'visible' });

        await page.locator('#btnTownMenu').click();
        await page.locator('#btnEndless').click();
        await page.locator('#scrDawn').waitFor({ state: 'visible' });
        await assertFitsPhone(page, '#scrDawn');
        await record.capture('dawn');
        assert.equal(await page.locator('#fieldDawnBest').innerText(), '0');
        assert.equal(await page.locator('#fieldDawnKings').innerText(), '0');
        assert.equal(await page.locator('#fieldDawnLands .field-land').count(), 6);
        await page.locator('#fieldDawnStart').click();
        await page.locator('#scrCard').waitFor({ state: 'visible' });
        assert.deepEqual(errors, [], '2회차 화면 흐름에서 브라우저 오류');
      } finally { try { await record.finish(); } finally { await context.close(); } }
    });

    await t.test('1회차에는 게시판과 연구소가 잠겨 있다', async () => {
      const { context, page, errors, record } = await openPage(browser, port, firstCycleSave(), 'first-cycle');
      try {
        await page.locator('#btnFacilities').click();
        assert.equal(await page.locator('#townFacilityList').getByRole('button', { name: /의뢰 게시판/ }).isDisabled(), true);
        assert.equal(await page.locator('#townFacilityList').getByRole('button', { name: /연구소/ }).isDisabled(), true);
        assert.deepEqual(errors, [], '1회차 저장에서 브라우저 오류');
      } finally { try { await record.finish(); } finally { await context.close(); } }
    });

    await t.test('비상 중 게시판은 멈추고 의뢰를 고를 수 없다', async () => {
      const { context, page, errors, record } = await openPage(browser, port, emergencySave(), 'emergency');
      try {
        await page.locator('#btnFacilities').click();
        const board = page.locator('#townFacilityList').getByRole('button', { name: /의뢰 게시판/ });
        await board.click();
        await page.locator('#scrQuests').waitFor({ state: 'visible' });
        assert.equal(await page.locator('#fieldQuestAlert').isVisible(), true);
        assert.equal(await page.locator('#fieldQuestList .field-quest').first().isDisabled(), true);
        assert.equal(await page.locator('#fieldQuestList .field-quest').first().getAttribute('data-state'), 'paused');
        assert.deepEqual(errors, [], '비상 저장에서 브라우저 오류');
      } finally { try { await record.finish(); } finally { await context.close(); } }
    });

    await t.test('옛 저장에 의뢰·연구 필드가 없어도 게시판이 열린다', async () => {
      const save = oldSave();
      const { context, page, errors, record } = await openPage(browser, port, save, 'old-save');
      try {
        // Missing endSeen on a cleared legacy save intentionally opens the ending
        // at boot (main.pendingEnding). Use the real return-to-town control.
        await page.locator('#scrEnding').waitFor({ state: 'visible' });
        await record.capture('legacy-pending-ending');
        assert.equal(await page.evaluate(() => window.__squad.data.endSeen), 1);
        await page.locator('#endMenu').click();
        await page.locator('#scrTown').waitFor({ state: 'visible' });
        await page.locator('#btnFacilities').click();
        await page.locator('#townFacilityList').getByRole('button', { name: /의뢰 게시판/ }).click();
        await page.locator('#scrQuests').waitFor({ state: 'visible' });
        assert.equal(await page.locator('#fieldQuestCount').innerText(), '현장 노트 0 / 60');
        assert.equal(await page.locator('#fieldQuestLab').isDisabled(), true);
        // 게시판은 2장 지역별로 보여 준다 — 의뢰가 있는 다섯 지역 탭 · 모래 고개 의뢰 15개
        assert.equal(await page.locator('#fieldQuestRegions .field-region-button').count(), 5);
        assert.equal(await page.locator('#fieldQuestList .field-quest').count(), 15);
        assert.deepEqual(errors, [], '옛 저장에서 브라우저 오류');
      } finally { try { await record.finish(); } finally { await context.close(); } }
    });
  } finally {
    await browser.close();
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
});
