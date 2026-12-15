// BT-A playthrough probe: boots the real squad/assets/main.js on the A01 DOM stub (NOT a browser:
// no layout/paint/real input) and plays campaign stages back to back with the built-in auto bot,
// pressing the result screen's primary button the way a player would.
// Usage: node squad/tests/bt/playthrough.mjs [stages=20]
import { install } from '../ar-a01/dom-stub.mjs';
install();
const errors = [];
process.on('unhandledRejection', (e) => errors.push(e));
process.on('uncaughtException', (e) => { errors.push(e); process.stdout.write('UNCAUGHT ' + (e?.stack || e) + '\n'); });
const origError = console.error;
console.error = (...a) => errors.push(a);
console.warn = () => {};
let T = 1000;
Object.defineProperty(globalThis.performance, 'now', { value: () => T, configurable: true, writable: true });
await import(new URL('../../assets/main.js', import.meta.url));
const sq = globalThis.__squad;
const el = (id) => document.getElementById(id);
const click = (id) => el(id).__fire('click');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function pump(frames, until) {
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
const shown = [];
async function clearOverlays() {
  for (let i = 0; i < 40; i++) {
    if (el('scrStory').hidden === false) { shown.push('story:' + (sq.app.game().app.sceneSession?.occurrenceId ?? '?')); el('scrStory').__fire('click', { target: { closest: (q) => (q === '#storySkip' ? {} : null) } }); }
    else if (el('scrJoin').hidden === false) { shown.push('join'); click('joinConfirm'); }
    else return true;
    await settle(120);
  }
  return false;
}
const N = +(process.argv[2] || 20);
for (let i = 0; i < 40 && sq.mode !== 'play'; i++) { await pump(5); await wait(50); await clearOverlays(); }
const out = [];
for (let n = 0; n < N; n++) {
  for (let i = 0; i < 300 && sq.mode !== 'play'; i++) {
    await clearOverlays();
    // 마을(타이틀)로 돌아왔으면 플레이어처럼 '출격'을 누른다 — 무엇이 보였는지 적어 둔다
    if (sq.mode === 'title' && i % 40 === 5) {
      // 플레이어처럼 마을에서 강화를 산다(출격·화력 번갈아, 살 수 있는 만큼) — 정착 전에는 도메인이 막는다(AT_CAP)
      const bought = [];
      for (let k = 0; k < 12; k++) {
        const id = k % 2 ? 'fire' : 'start';
        const before = sq.data.coins;
        await sq.upgrade('raise-upgrade', id);   // 화면 버튼과 같은 경로(buyUpgrade)
        if (sq.data.coins >= before) { bought.push(id + ':no'); break; }
        bought.push(id);
      }
      out.push({ n, buy: bought.join(',') }); out.push({ n, town: true, presettle: el('scrTown').dataset?.presettle ?? null, raid: el('raidBand')?.hidden === false, playL: el('tPlayL').textContent }); click('btnPlay'); }
    await pump(5); await wait(30);
  }
  if (sq.mode !== 'play') { out.push({ n, stuck: sq.mode }); break; }
  const L = sq.state?.L ?? sq.state?.level;
  sq.auto = true;
  const t0 = T;
  const ok = await pump(60 * 900, () => sq.mode === 'result');
  sq.auto = false;
  await settle(300);
  shown.length = 0;
  const phase = sq.state?.phase;
  const row = { n, L, ok, phase, secs: Math.round((T - t0) / 1000), maxL: sq.data.maxL, coins: sq.data.coins | 0, primary: el('resPrimary').textContent, menu: el('resMenu').hidden ? 'hidden' : 'shown', upg: el('resUpg').hidden ? 'hidden' : 'shown' };
  click('resPrimary');
  await settle(300);
  await clearOverlays();
  row.after = sq.mode; row.overlays = shown.slice();
  out.push(row);
  console.log(JSON.stringify(row));
}
console.log('extra', JSON.stringify(out.filter((r) => r.town || r.stuck || r.buy)));
console.log('errors', errors.length, errors.slice(0, 3).map((e) => String(e?.stack ?? e).slice(0, 300)));
process.exit(0);
