// One page load of the real main.js for result.mjs. Run as: node result-phase.mjs <storage-file> <phase> [stop]
// Same stand-in storage as reload-phase.mjs. Phases:
//   win    start a fresh game, win level 1 and leave while the story after the win is open (stop: story | join)
//   reopen load the page again, press start, finish whatever is left and report the screen it ends on
import { install } from '../ar-a01/dom-stub.mjs';
import { installPersistentStorage } from '../ar-a01/idb-stub.mjs';

const [file, phase, stop = 'story'] = process.argv.slice(2);
install();
installPersistentStorage(file);
const errors = [];
process.on('unhandledRejection', (e) => errors.push(String(e?.stack || e)));
console.error = (...a) => errors.push(a.map(String).join(' '));
console.warn = () => {};
let T = 1000;
Object.defineProperty(globalThis.performance, 'now', { value: () => T, configurable: true, writable: true });

await import(new URL('../../assets/main.js', import.meta.url));
const sq = globalThis.__squad;
const el = (id) => document.getElementById(id);
const click = (id) => el(id).__fire('click');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function pump(frames, until) {
  for (let i = 0; i < frames; i++) {
    const q = globalThis.__raf.splice(0);
    T += 16.7;
    for (const f of q) f(T);
    if (el('guide').hidden === false && i % 30 === 29) click('guide');
    if (i % 60 === 0) await wait(0);
    if (until && until()) return true;
  }
  return false;
}
async function settle(ms = 200) { for (let i = 0; i < 6; i++) { await pump(5); await wait(ms / 6); } }
const open = (id) => el(id).hidden === false;
const skipStory = () => el('scrStory').__fire('click', { target: { closest: (q) => (q === '#storySkip' ? {} : null) } });
async function finishOverlays() {
  for (let i = 0; i < 60; i++) {
    if (open('scrStory')) skipStory(); else if (open('scrJoin')) click('joinConfirm'); else if (open('scrResult') || i > 25) return;
    await settle(120);
  }
}
const snap = () => ({ mode: sq.mode, story: open('scrStory'), join: open('scrJoin'), result: open('scrResult'), title: el('resTitle').textContent, stage: el('resStage').textContent,
  primary: el('resPrimary').textContent, coins: sq.data.coins | 0, maxL: sq.data.maxL, wins: sq.data.stats.wins, pending: sq.app.game().app.result?.runId ?? null, active: sq.app.active()?.kind ?? null });

const out = { phase };
await settle(400);
click('landingPlay');
if (phase === 'win') {
  for (let i = 0; i < 60 && sq.mode !== 'play'; i++) { if (open('scrStory')) skipStory(); await settle(120); }
  sq.auto = true;
  await pump(60 * 900, () => sq.mode === 'result');
  for (let i = 0; i < 40 && !open('scrStory'); i++) await settle(120);
  if (stop === 'join') for (let i = 0; i < 40 && !open('scrJoin'); i++) { if (open('scrStory')) skipStory(); await settle(120); }
  if (stop === 'result') { await finishOverlays(); await settle(300); }
  out.left = snap();
} else {
  await settle(600);
  await finishOverlays();
  await settle(300);
  out.ended = snap();
  if (out.ended.result) {
    click('resPrimary');
    for (let i = 0; i < 60 && sq.mode !== 'play'; i++) { if (i % 10 === 9 && open('scrCard')) click('cardGo'); await settle(120); }
    out.next = { mode: sq.mode, level: sq.state?.L ?? null };
  }
}
out.errors = errors;
process.stdout.write('\n@@' + JSON.stringify(out) + '\n');
process.exit(0);
