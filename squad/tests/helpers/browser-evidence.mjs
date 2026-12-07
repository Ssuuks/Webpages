// Test-only browser evidence. No production state or acceptance thresholds are changed.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

export async function evidence(context, page, suite, scenario, errors) {
  const root = process.env.SQUAD_BROWSER_ARTIFACTS;
  if (!root) return { capture: async () => {}, finish: async () => {} };
  const dir = path.join(root, suite, scenario);
  await fs.mkdir(dir, { recursive: true });
  const metrics = [];
  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
  return {
    async capture(name) {
      await page.screenshot({ path: path.join(dir, name + '.png'), timeout: 10000 });
      // Headless Chromium frame pacing, not a physical-device benchmark.
      const sample = await page.evaluate(() => new Promise(resolve => {
        const times = [];
        let previous;
        const timer = setTimeout(() => resolve({ status: 'timeout', samples: times.length }), 3000);
        function tick(now) {
          if (previous !== undefined) times.push(now - previous);
          previous = now;
          if (times.length < 30) requestAnimationFrame(tick);
          else {
            clearTimeout(timer);
            times.sort((a,b) => a-b);
            resolve({ status: 'observed', samples: times.length, medianMs: times[14], p95Ms: times[28] });
          }
        }
        requestAnimationFrame(tick);
      }));
      metrics.push({ name, ...sample });
    },
    async finish() {
      // Preserve failure-state evidence too; do not replace the original test result with a screenshot error.
      try { await page.screenshot({ path: path.join(dir, 'final.png'), timeout: 5000 }); }
      catch (error) { metrics.push({ name: 'final', status: 'capture-error', message: String(error) }); }
      try { await context.tracing.stop({ path: path.join(dir, 'trace.zip') }); }
      finally {
        await fs.writeFile(path.join(dir, 'diagnostics.json'), JSON.stringify({ url: page.url(), viewport: page.viewportSize(), errors, metrics, environment: 'headless Chromium; not real-device performance' }, null, 2));
      }
    }
  };
}

export async function touchPan(page, locator) {
  const box = await locator.boundingBox();
  assert.ok(box, 'town world is visible');
  const before = await locator.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop, maxX: el.scrollWidth - el.clientWidth, maxY: el.scrollHeight - el.clientHeight }));
  const horizontal = before.maxX > 20;
  assert.ok(horizontal || before.maxY > 20, 'town world has room to pan');
  const position = horizontal ? before.x : before.y;
  const max = horizontal ? before.maxX : before.maxY;
  const delta = (max - position >= position ? -1 : 1) * Math.min(120, (horizontal ? box.width : box.height) / 4);
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  const session = await page.context().newCDPSession(page);
  let down = false;
  try {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] });
    down = true;
    for (let i = 1; i <= 8; i++) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(x + (horizontal ? delta*i/8 : 0)), y: Math.round(y + (horizontal ? 0 : delta*i/8)), id: 0 }] });
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    down = false;
    const after = await locator.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop }));
    assert.ok(Math.abs(after.x-before.x) > 6 || Math.abs(after.y-before.y) > 6, 'touch drag actually changes town camera scroll');
  } finally {
    try { if (down) await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); }
    finally { await session.detach(); }
  }
}
