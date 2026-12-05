/* node --test squad/tests/town-flow.mjs — 390×844 마을 UI 흐름과 브라우저 오류 확인 */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaults } from '../assets/store.js';
import { syncRaid } from '../assets/guard.js';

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

test('390×844 마을: 드래그 → 전체 보기 → 시설에서 건물 열기/닫기 (빈 저장·수비대 저장)', async (t) => {
  if (!chromium) { t.skip('로컬 Playwright가 없습니다. CI에서는 Playwright가 필수입니다.'); return; }
  const server = await serve();
  const { port } = server.address();
  const browser = await chromium.launch({ headless: true });
  try {
    for (const scenario of ['empty', 'guard']) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      const errors = [];
      const page = await context.newPage();
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
      page.on('response', (response) => { if (response.status() === 404) errors.push(`404: ${response.url()}`); });

      if (scenario === 'guard') {
        const save = defaults();
        save.maxL = 5; save.cur = 5;
        syncRaid(save);
        await context.addInitScript({ content: `localStorage.setItem('squad.v1', ${JSON.stringify(JSON.stringify(save))});` });
      }

      await page.goto(`http://127.0.0.1:${port}/squad/`);
      const town = page.locator('#scrTown');
      await town.waitFor({ state: 'visible' });
      const world = page.locator('#townWorld');
      await world.dragTo(world, { sourcePosition: { x: 310, y: 620 }, targetPosition: { x: 85, y: 470 }, steps: 8 });
      const overview = page.locator('#townOverview');
      await overview.click();
      await assert.equal(await overview.getAttribute('aria-pressed'), 'true');
      await page.getByRole('button', { name: '시설', exact: true }).click();
      await page.locator('#townFacilities').waitFor({ state: 'visible' });
      await page.locator('#townFacilityList').getByRole('button', { name: /훈련소|대장간|보급창|무기고|본부/ }).first().click();
      await page.getByRole('button', { name: '닫기' }).click();
      await town.waitFor({ state: 'visible' });
      assert.deepEqual(errors, [], `${scenario} 저장에서 브라우저 오류`);
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
});
