// Real product, slow pictures: nothing behind a story may show between screens, and no scene opens without its picture.
// Usage: VN_PRODUCT_URL=http://127.0.0.1:8098/squad/ node squad/dev/vn/scene-cover-smoke.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright');
const base = process.env.VN_PRODUCT_URL || 'http://127.0.0.1:8098/squad/';

function sampler() {
  window.frames_ = []; window.veils_ = [];
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...a) { if (this.id === 'vnBattleVeil') window.veils_.push(window.__squad.mode); return animate.apply(this, a); };
  const vis = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none', $ = id => document.getElementById(id);
  let last = '';
  const tick = () => {
    if (window.__squad && $('scrStory')) {
      const stage = document.querySelector('.vn-stage'), story = vis($('scrStory'));
      const row = {mode: window.__squad.mode, story, cover: vis($('sceneCover')),
        bare: story && !!stage && !stage.querySelector('img') && !stage.classList.contains('vn-black')};
      const key = JSON.stringify(row);
      if (key !== last) { last = key; window.frames_.push(row); }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const browser = await chromium.launch({args: ['--no-sandbox']});
async function run(name, {delay = 500, fail = false, reducedMotion = 'no-preference', resume = false} = {}) {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion, serviceWorkers: 'block'});
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*.{webp,png}', async r => { if (fail) return r.abort(); await new Promise(f => setTimeout(f, delay)); return r.continue(); });
  await page.addInitScript(sampler);
  const enter = async () => {
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction("window.__squad?.mode==='landing'");
    await page.locator('#landingPlay').tap({timeout: 15000});
  };
  const uncovered = () => page.waitForFunction("document.getElementById('sceneCover').hidden", null, {timeout: 9000});
  await enter();
  await page.locator('#storyVN [data-vn=skip]').evaluate(b => { b.click(); b.click(); });
  await page.waitForFunction("__squad.mode==='play'", null, {timeout: 20000});
  await uncovered();
  const frames = await page.evaluate('frames_'), seen = frames.slice(frames.findIndex(f => f.story));
  assert.deepEqual(seen.filter(f => !f.story && !f.cover && f.mode !== 'play'), [], 'uncovered frame between story and battle');
  if (!fail) assert.deepEqual(seen.filter(f => f.bare), [], 'scene opened without its picture');
  assert.deepEqual(await page.evaluate('veils_'), reducedMotion === 'reduce' ? [] : ['play']);
  if (resume) {
    const id = await page.evaluate('__squad.app.active().runId');
    await enter();
    await page.locator('#resumeGo').tap({timeout: 15000});
    await page.waitForFunction("__squad.mode==='pause'");
    await uncovered();
    assert.equal(await page.evaluate('__squad.app.active().runId'), id);
    assert.equal(await page.evaluate("getComputedStyle(document.getElementById('cv')).visibility"), 'visible');
    await page.locator('#scrPause button').first().tap({timeout: 5000});
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS ' + name);
}
try {
  await Promise.all([run('slow pictures, then resume', {resume: true}), run('reduced motion', {reducedMotion: 'reduce'}), run('pictures unavailable', {fail: true})]);
} finally { await browser.close(); }
