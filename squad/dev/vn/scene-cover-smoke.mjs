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
async function run(name, {delay = 500, fail = false, reducedMotion = 'no-preference', resume = false, ahead = false, width = 390, height = 844, reread = false} = {}) {
  const context = await browser.newContext({viewport: {width, height}, hasTouch: true, isMobile: true, reducedMotion, serviceWorkers: 'block'});
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  let held = null;   // story pictures wait for this when set
  await page.route('**/*.{webp,png}', async r => { if (held && /\/story-[^/]*$/.test(r.request().url())) await held; if (fail) return r.abort(); await new Promise(f => setTimeout(f, delay)); return r.continue(); });
  await page.addInitScript(sampler);
  const enter = async () => {
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction("window.__squad?.mode==='landing'");
    await page.locator('#landingPlay').tap({timeout: 15000});
  };
  const uncovered = () => page.waitForFunction("document.getElementById('sceneCover').hidden", null, {timeout: 9000});
  if (ahead) {
    // Resting on the title is enough: the whole first story is fetched there, so reading it asks the network for nothing new.
    const asked = [];
    page.on('request', r => { if (r.resourceType() === 'image' || r.resourceType() === 'fetch') asked.push(r.url()); });
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction("window.__squad?.mode==='landing'");
    await page.waitForTimeout(delay * 6);
    const before = new Set(asked);
    await page.locator('#landingPlay').tap();
    const late = [];
    for (let i = 0; i < 60 && await page.evaluate("!document.getElementById('storyVN').hidden || __squad.mode==='landing'"); i++) {
      late.push(...await page.evaluate(() => [...document.querySelectorAll('.vn-stage img')].map(x => x.src)));
      // The story may close between the check and the tap (the battle is being prepared): nothing to press then.
      await page.evaluate("document.querySelector('#storyVN [data-vn=next]')?.click()"); await page.waitForTimeout(80);
    }
    assert.ok(late.length > 0, 'the story showed pictures');
    assert.deepEqual([...new Set(late)].filter(u => !before.has(u)), [], 'story picture not fetched on the title');
    assert.deepEqual(errors, []);
    await context.close();
    console.log('PASS ' + name);
    return;
  }
  if (reread) {
    // Reload in the middle of a story, then come back: the same beat must come back with its picture, never an empty stage.
    const ready = () => page.waitForFunction("!document.getElementById('storyVN').hidden && document.querySelector('.vn-stage img')?.complete", null, {timeout: 20000});
    const beat = () => page.evaluate("(({occurrenceId:id,sessionId,cursor}) => ({id,sessionId,cursor}))(__squad.app.game().app.sceneSession)");
    await enter();
    await page.waitForFunction("!document.getElementById('storyVN').hidden", null, {timeout: 15000});
    // The first beats are black or a centred sound by design: read on to a spoken line over a picture.
    for (let i = 0; i < 20 && !(await page.evaluate("!!document.querySelector('.vn-stage img') && !document.getElementById('storyVN').classList.contains('vn-centered')")); i++) {
      await page.locator('#storyVN [data-vn=next]').evaluate(b => b.click()); await page.waitForTimeout(200);
    }
    await ready();
    const saved = await beat(); assert.ok(saved.cursor > 0, 'reload happens mid-story');
    // The title now fetches this picture early, so keep it back until the player has already tapped.
    let arrive; held = new Promise(done => { arrive = done; });
    await enter(); await page.waitForTimeout(600);
    assert.equal(await page.evaluate("document.getElementById('sceneCover').hidden"), false, 'covered while the picture is on its way');
    arrive(); await ready();
    const frames = await page.evaluate('frames_');
    assert.ok(frames.some(f => f.story), 'the story came back');
    assert.deepEqual(frames.filter(f => f.bare), [], 'resumed on an empty stage');
    assert.deepEqual(await beat(), saved, 'same scene, session and beat');
    await uncovered(); assert.deepEqual(errors, []);
    await context.close(); console.log('PASS ' + name);
    return;
  }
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
  await Promise.all([run('slow pictures, then resume', {resume: true}), run('reduced motion', {reducedMotion: 'reduce'}), run('pictures unavailable', {fail: true}), run('first story ready on the title', {ahead: true}),
    run('reload mid-story, 320px', {reread: true, delay: 1200, width: 320, height: 568})]);
} finally { await browser.close(); }
