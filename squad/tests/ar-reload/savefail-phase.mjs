// One page load of the real main.js for savefail.mjs. Run as: node savefail-phase.mjs <storage-file> <case>
//   stage  : the disk is full when the finished run's result is staged (nothing of the result is stored)
//   settle : the result is staged, then the disk is full when it is settled
//   reload : a fresh page load on the same storage (what the player sees after closing the window)
// The first two print the failure notice, the stored active slot and the coins, then exit without
// any unload handler (the window is closed). Prints one JSON line prefixed with @@.
import { install } from '../ar-a01/dom-stub.mjs';
import { installPersistentStorage } from '../ar-a01/idb-stub.mjs';

const [file, kase] = process.argv.slice(2);
let armed = false, staged = 0;
const fault = (key, value) => {
  if (!armed || key !== 'current') return null;
  const pending = value?.active?.kind === 'pending-settlement';
  if (kase === 'stage') return pending ? 'QuotaExceededError' : null;
  if (kase === 'settle') { if (pending && !staged) { staged++; return null; } return staged ? 'QuotaExceededError' : null; }
  return null;
};
install();
globalThis.innerWidth = 200; globalThis.innerHeight = 400;   // nothing is looked at here: a small canvas keeps the run short
installPersistentStorage(file, { fault });
const errors = [];
process.on('unhandledRejection', (e) => errors.push(String(e?.stack || e)));
console.error = (...a) => errors.push(a.map(String).join(' '));
console.warn = () => {};
let T = 1000;
Object.defineProperty(globalThis.performance, 'now', { value: () => T, configurable: true, writable: true });

await import(new URL('../../assets/main.js', import.meta.url));
const sq = globalThis.__squad;
const el = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function pump(frames, until) {
  for (let i = 0; i < frames; i++) {
    const q = globalThis.__raf.splice(0);
    T += 16.7;
    for (const f of q) f(T);
    if (el('guide').hidden === false && i % 30 === 29) el('guide').__fire('click');
    if (i % 60 === 0) await wait(0);
    if (until && until()) return true;
  }
  return false;
}
async function settle(ms = 300) { for (let i = 0; i < 6; i++) { await pump(5); await wait(ms / 6); } }
const snap = () => ({ mode: sq.mode, noticeOpen: el('scrNotice').hidden === false, notice: (el('noticeText').textContent ?? '').replace(/\u2060/g, '').replace(/\u00a0/g, ' '),   // as read: without the line-break controls
  active: sq.app.active()?.kind ?? null, coins: sq.data.coins, maxL: sq.data.maxL });

// dom-stub keeps no child list: remember the notice's buttons as main.js appends them
const kids = [];
el('noticeBtns').appendChild = (c) => { kids.push(c); return c; };
const out = { kase };
await settle(400);
el('landingPlay').__fire('click');   // every page load waits on the title
if (kase === 'stage' || kase === 'settle') {
  // The product opens the prologue before the first sortie.
  for (let i = 0; i < 40 && el('scrStory').hidden !== false; i++) await settle(120);
  el('scrStory').__fire('click', {target:{closest:q => q === '#storySkip' ? {} : null}});
  for (let i = 0; i < 40 && sq.mode !== 'play'; i++) { await pump(5); await wait(50); }
  sq.auto = true;   // the first sortie starts by itself; arm the full disk once the run has ended
  await pump(60 * 900, () => { if (!armed && ['won', 'lost'].includes(sq.state?.phase)) armed = true; return el('scrNotice').hidden === false || sq.mode === 'result'; });
  sq.auto = false;
  await settle(400);
  out.failed = snap();
  if (process.argv[4] === 'retry') {   // the disk has room again: the notice's own retry button
    armed = false;
    const before = sq.app.commandIds().length;
    const btn = kids.filter((b) => String(b.className).includes('primary')).at(-1);
    btn.__fire('click');
    for (let i = 0; i < 20 && sq.app.active()?.kind !== undefined && sq.app.active() !== null; i++) await settle(120);
    await settle(300);
    out.retried = { ...snap(), newCommands: sq.app.commandIds().length - before };
  }
} else {
  for (let i = 0; i < 20 && el('scrNotice').hidden; i++) await settle(120);
  out.reloaded = snap();
}
out.errors = errors.length;
process.stdout.write('@@' + JSON.stringify(out) + '\n');
process.exit(0);
