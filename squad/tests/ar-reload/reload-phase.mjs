// One page load of the real main.js for reload.mjs. Run as: node reload-phase.mjs <storage-file> <phase>
// The storage file stands in for the browser's IndexedDB/localStorage across the "reload" (a new process).
// Prints one JSON line with what the page showed, then exits without any unload handler (a hard reload).
import { install } from '../ar-a01/dom-stub.mjs';
import { installPersistentStorage } from '../ar-a01/idb-stub.mjs';

const [file, phase] = process.argv.slice(2);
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
async function settle(ms = 300) { for (let i = 0; i < 6; i++) { await pump(5); await wait(ms / 6); } }
const storyOpen = () => el('scrStory').hidden === false;
const tapStory = (skip) => el('scrStory').__fire('click', { target: { closest: (q) => (skip && q === '#storySkip' ? {} : null) } });
const session = () => { const a = sq.app.game().app.sceneSession; return a ? { id: a.occurrenceId, cursor: a.cursor } : null; };
const snap = () => ({ mode: sq.mode, storyOpen: storyOpen(), tag: el('storyTag').textContent ?? '', session: session(), revision: sq.app.revision, maxL: sq.data.maxL });

const out = { phase };
await settle(400);
click('landingPlay');   // every page load waits on the title
if (phase === 'first') {
  // A fresh game shows the approved scene before a battle is admitted.
  for (let i = 0; i < 40 && !storyOpen(); i++) await settle(120);
  out.opened = snap();
  tapStory(false);   // read one line into the scene
  await settle(200);
  out.before = snap();
} else {
  // Reload: what the title's play button leads to.
  for (let i = 0; i < 20 && !storyOpen(); i++) await settle(120);
  out.after = snap();
  // Finish the scene the way a player does (skip), then the session must be closed in the save.
  for (let i = 0; i < 40 && storyOpen(); i++) { tapStory(true); await settle(150); }
  // The saved session closes before the asynchronous first sortie finishes loading.
  for (let i = 0; i < 40 && sq.mode !== 'play'; i++) await settle(120);
  out.closed = snap();
}
out.errors = errors;
process.stdout.write('\n@@' + JSON.stringify(out) + '\n');
process.exit(0);
