// A01 product-path run: boots the real squad/assets/main.js (not the app layer alone) on a DOM stub
// and drives the shipped screens: first sortie, settle, next stage, save-and-quit, resume, restart,
// backup make/check/restore, and village/economy commands through window.__squad.
//
// This is NOT a browser test. dom-stub.mjs has no layout or paint, and node has no IndexedDB, so the
// app runs on its in-memory store. Reload/reconnect, real touch input, quota and multi-tab behaviour
// are covered by the app-layer tests (unit.mjs, ar-p01) and reload.mjs, and stay browser-unverified here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { install } from '../ar-a01/dom-stub.mjs';
import { createApp } from '../../assets/app/app.js';
import { createCommands, sceneUpcoming } from '../../assets/app/commands.js';
import { appCatalog } from '../../assets/app/catalog.js';
import { createMemoryAdapter } from '../../assets/app/memory.js';
import { encodeBackupCode } from '../../assets/app/backup.js';
import { FACS } from '../../assets/defense.js';
import { heroLvOf } from '../../assets/store.js';
import { raidDue, guardLead } from '../../assets/guard.js';

const { listeners } = install();
globalThis.innerWidth = 200; globalThis.innerHeight = 400;   // nothing is looked at here: a small canvas keeps the run short
const errors = [];
const onErr = (e) => errors.push(e);
process.on('unhandledRejection', onErr);
process.on('uncaughtException', onErr);
const origError = console.error;
console.error = (...a) => { errors.push(a); };
const origWarn = console.warn;
const warns = [];
console.warn = (...a) => { warns.push(a.map(String).join(' ')); };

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
async function waitMode(m, tries = 80) {
  for (let i = 0; i < tries && sq.mode !== m; i++) { T += 100; await pump(3); await wait(40); }
  return sq.mode === m;
}
async function playToResult() {
  sq.auto = true;
  const ok = await pump(60 * 900, () => sq.mode === 'result');
  await settle(400);
  // A win tells its story and joins first; the result and its buttons open only after them.
  storyFirst = el('scrStory').hidden === false || el('scrJoin').hidden === false;
  assert.equal(el('scrResult').hidden, storyFirst, 'the result never sits under or before the story');
  assert.ok(await clearOverlays(), 'the story after a win can be finished');
  for (let i = 0; i < 40 && el('scrResult').hidden; i++) await settle(120);
  assert.equal(el('scrResult').hidden, false, 'the result opens after the story');
  return ok;
}
let storyFirst = false;
// What a player does between screens: skip a story scene (N01 skip-scene) or acknowledge a join card without changing the deck.
async function clearOverlays() {
  for (let i = 0; i < 40; i++) {
    if (el('scrStory').hidden === false) el('scrStory').__fire('click', { target: { closest: (q) => (q === '#storySkip' ? {} : null) } });
    else if (el('scrJoin').hidden === false) click('joinConfirm');
    else return true;
    await settle(120);
  }
  return false;
}
// goTitle schedules its join/story/notice work after 600ms. Returning from
// several screens can leave that work in flight; only count owner revisions
// once the hub has been quiet longer than the longest scheduled callback.
/* A finished battle is followed by its own later commit; on a busy machine it can land after a fixed settle(). */
async function writesQuiet() { for (let i = 0, quiet = 0, last = rev(); i < 80 && quiet < 3; i++) { await settle(120); quiet = rev() === last ? quiet + 1 : 0; last = rev(); } }
async function settleTownWrites() {
  let previous = rev(), quiet = 0;
  for (let i = 0; i < 80; i++) {
    await settle(200);
    assert.ok(await clearOverlays(), 'pending town stories and join cards can be closed');
    const current = rev(), appState = sq.app.game().app;
    quiet = current === previous && !appState.sceneSession && !appState.sceneRoute ? quiet + 1 : 0;
    if (quiet >= 4) return;
    previous = current;
  }
  assert.fail('town writes did not settle before the next action');
}
// Before the first settlement a won result only offers the next level, so there is no town to return to.
async function toTown() { if (el('resMenu').hidden) return; click('resMenu'); await settle(); assert.ok(await clearOverlays(), 'overlays closed: '+JSON.stringify({mode:sq.mode,scene:sq.app.game().app.sceneSession?.occurrenceId,route:sq.app.game().app.sceneRoute,storyNext:el('storyNext').textContent})); }
// Start a level and go through whatever stands before it: a scene, a join card, the level card. The stub has no
// classes, so it cannot show that the go button is off while the card prepares; give the card that time.
async function launch(go) {
  go();
  for (let i = 0; i < 60 && sq.mode !== 'play'; i++) { await clearOverlays(); if (i % 10 === 9 && el('scrCard').hidden === false) click('cardGo'); T += 100; await pump(3); await wait(40); }
  return sq.mode === 'play';
}
// The pause menu's restart: the old run ends and a fresh one is launched.
async function restart() {
  const first = sq.app.active()?.runId;
  click('pRestart');
  for (let i = 0; i < 60 && (sq.app.active()?.runId ?? first) === first; i++) { await pump(5); await wait(30); }
  return !!sq.app.active() && sq.app.active().runId !== first && await waitMode('play');
}
const nextLevel = () => launch(() => click('resPrimary'));
const view = () => sq.data;
const rev = () => sq.app.revision;
function oneRecordedRun(kind,runId){
  const rows=JSON.parse(localStorage.getItem('squad-telemetry.v1')).runs
    .filter(x=>runId ? x.runId===runId : x.kind===kind);
  assert.equal(rows.length,1,kind+' recorded exactly once');
  assert.equal(rows[0].kind,kind);
  assert.ok(rows[0].kills && !rows[0].missing.includes('killsByDef'),kind+' has actual BR kill categories');
}


test('fresh boot waits on the title; start opens the prologue, then skip launches L1 once', async () => {
  for(let i=0;i<40 && el('landingPlay').disabled!==false;i++){await pump(2);await wait(25);}
  assert.equal(sq.app.active(),null,'no battle and no story before the player starts');
  assert.equal(sq.app.game().app.sceneSession,null);
  click('landingPlay');
  for(let i=0;i<40 && el('scrStory').hidden;i++){await pump(5);await wait(50);}
  assert.equal(sq.app.game().app.sceneSession?.occurrenceId,'prologue');
  assert.equal(sq.app.active(),null,'no battle before the intro');
  el('scrStory').__fire('click',{target:{closest:q=>q==='#storySkip'?{}:null}});
  for (let i = 0; i < 40 && sq.mode !== 'play'; i++) { await pump(5); await wait(50); }
  assert.ok(['ready', 'memory'].includes(sq.app.status) || sq.app.status, 'app booted');
  assert.equal(sq.mode, 'play');
  const a = sq.app.active();
  assert.equal(a?.kind, 'battle', 'first sortie is the canonical active battle');
  assert.equal(view().town.day, 1, 'sortie day advanced inside the launch transaction');
});

test('first sortie settles once: rewards and progress commit together, active cleared', async () => {
  const before = view().coins | 0;
  const runId=sq.app.active().runId;
  assert.ok(await playToResult(), 'reached result');
  assert.equal(sq.state.phase, 'won');
  assert.equal(sq.app.active(), null);
  assert.ok(view().coins > before, 'coins credited');
  assert.equal(view().maxL, 2);
  assert.ok(view().mates.mungchi,'first win grants Mungchi before the narrative');
  assert.equal(storyFirst,true,'the first win opens on the story, not on the result');
  assert.ok(view().story.seen.includes('join_mungchi'),'the join is told before the player picks what to do next');
  assert.equal(sceneUpcoming(appCatalog,sq.app.game(),{kind:'after'}),false,'nothing is left to interrupt the next choice');
  oneRecordedRun('campaign',runId);
});

let midRun = null;
test('save and quit mid-battle keeps one checkpointed active run; resume finishes it once', async () => {
  assert.equal(el('resPrimary').textContent,'다음 레벨');
  assert.equal(el('resMenu').hidden,true,'no village to return to before the first settlement');
  assert.ok(await nextLevel(), 'the next level starts from the result');
  assert.equal(sq.app.active()?.level ?? sq.state?.L, 2);
  const runId = sq.app.active()?.runId;
  assert.ok(runId);
  sq.auto = true;
  await pump(60 * 8);
  sq.auto = false;
  el('pauseBtn')?.__fire?.('click');
  click('pSaveQuit');
  await settle(500);
  const a = sq.app.active();
  assert.equal(a?.kind, 'battle');
  assert.equal(a.runId, runId, 'same run still active after save-and-quit');
  midRun = { runId, rev: rev(), coins: view().coins, day: view().town.day };

  click('resumeGo');
  assert.ok(await waitMode('pause'), 'resume restores into pause');
  assert.equal(sq.app.active()?.runId, runId);
  click('pResume');
  assert.ok(await playToResult(), 'resumed run reaches result');
  assert.equal(sq.app.active(), null);
  assert.equal(view().maxL, 3);
  assert.equal(view().town.day, midRun.day, 'resume does not spend a second sortie day');
  assert.ok(view().coins > midRun.coins);
});

test('restart from pause abandons the old run and launches a fresh one (no double active)', async () => {
  assert.ok(await nextLevel());
  const first = sq.app.active()?.runId;
  sq.auto = true;
  await pump(60 * 6);
  sq.auto = false;
  assert.ok(await restart(), 'a new run is active');
  assert.notEqual(sq.app.active().runId, first);
  assert.ok(await playToResult());
  assert.equal(sq.app.active(), null);
});

test('backup: make a code, an older same-progress code is refused, the latest restores', async () => {
  await toTown();
  click('bkMake');
  for (let i = 0; i < 40 && !/^SQD/.test(el('bkCode').value); i++) await wait(25);
  const older = el('bkCode').value;
  assert.match(older, /^SQD/);

  // progress so the older code is now behind the device's receipts
  assert.ok(await launch(() => sq.startLevel(view().maxL)));
  assert.ok(await playToResult());
  await toTown();

  click('bkEnter');
  el('bkInput').value = older;
  click('bkCheck');
  for (let i = 0; i < 40 && el('bkCompare').hidden !== false && !el('bkErr').textContent; i++) await wait(25);
  assert.equal(el('bkCompare').hidden, false, 'older code decodes and previews');
  const r0 = rev();
  click('bkApply');
  for (let i = 0; i < 40 && !el('bkErr').textContent; i++) await wait(25);
  assert.match(el('bkErr').textContent, /오래된/, 'older same-lineage backup is refused (receipt regression)');
  assert.equal(rev(), r0, 'refused restore changed nothing');

  click('bkMake');
  el('bkCode').value = '';
  for (let i = 0; i < 40 && !/^SQD/.test(el('bkCode').value); i++) await wait(25);
  const latest = el('bkCode').value;
  click('bkEnter');
  el('bkInput').value = latest;
  click('bkCheck');
  for (let i = 0; i < 40 && el('bkCompare').hidden !== false; i++) await wait(25);
  const coins = view().coins, maxL = view().maxL;
  click('bkApply');
  for (let i = 0; i < 60 && sq.mode === 'backup'; i++) { await pump(2); await wait(25); }
  assert.equal(el('bkErr').textContent, '');
  assert.equal(view().coins, coins);
  assert.equal(view().maxL, maxL);  await settle(300);   // let the restore's boot reconciliation commit before the next test counts revisions
});

test('village and economy commands go through owners: success commits, rejection changes nothing', async () => {
  const r0 = rev();
  const shop = sq.deco.info()?.shop;
  const item = shop?.items?.find((x) => x.can !== false) ?? shop?.items?.[0];
  if (item) {
    const coins = view().coins;
    const res = await sq.deco.buy(item.id);
    if (res.ok) { assert.ok(rev() > r0); assert.ok(view().coins <= coins); }
    else { assert.equal(typeof res.code, 'string'); assert.equal(rev(), r0); }
  }
  const r1 = rev();
  const bad = await sq.village.dispatch('nobody-at-all', 'nowhere');
  assert.equal(bad.ok, false, 'unknown mate dispatch is rejected');
  assert.equal(rev(), r1, 'rejected command commits nothing');
  const tapStale = await sq.village.tapPlaza('nobody-at-all');
  assert.equal(tapStale.ok, false);
  assert.equal(rev(), r1);
});

// Another device's progress (after the first ending, 50 000 coins, mates joined; the guard is NOT formed there —
// the product's boot reconciliation after the restore must form it), made through the same app layer
// with one test-only handler, then moved in through the product's backup screen.
async function otherDeviceCode(more = () => {}) {
  const { handlers, settlers } = createCommands({ catalog: appCatalog });
  const seed = (tx) => {
    tx.editProgress((p) => { p.maxL = 116; p.cur = 115; p.endSeen = 1; for (let L = 1; L <= 115; L++) p.stars[L] = 1; });
    tx.run('M04', { type: 'wallet.change', changes: [{ id: 'currency:coins', delta: 50000 }] }, { internal: true });
    tx.run('M02', { type: 'join-progress', origin: { runId: 'seed', cycle: 1, L: 60 }, autoLead: true }, { internal: true });
    tx.run('M04', { type: 'wallet.change', changes: [{ id: 'currency:coins', delta: 50000 - (tx.game.wallet.balances['currency:coins'] | 0) }] }, { internal: true });
    more(tx);
    return { commit: 'update' };
  };
  const other = await createApp({ adapter: createMemoryAdapter(), lock: { held: true, acquire: async () => true, steal: async () => true, release() {}, onLost() {} },
    channel: null, telemetry: null, writerId: 'other-device', handlers: { ...handlers, 'test.seed': seed }, settlers, log: null });
  const r = await other.dispatch({ type: 'test.seed' });
  assert.equal(r.ok, true, 'seed committed on the other device ' + JSON.stringify(r));
  const b = await other.exportBackup();
  assert.equal(b.ok, true);
  return encodeBackupCode(b.backup);
}

test('device move through the backup screen, direct and automatic defense and shop purchase go through owners', async (t) => {
  const code = await otherDeviceCode();
  click('bkEnter');
  el('bkInput').value = code;
  click('bkCheck');
  for (let i = 0; i < 40 && el('bkCompare').hidden !== false && !el('bkErr').textContent; i++) await wait(25);
  assert.equal(el('bkErr').textContent, '', 'other device code previews');
  click('bkApply');
  for (let i = 0; i < 60 && sq.mode === 'backup'; i++) { await pump(2); await wait(25); }
  assert.equal(el('bkErr').textContent, '');
  await settle(300);   // the restore is followed by the boot reconciliation commit (sync-defense, boot-village, scenes)
  assert.equal(view().maxL, 116, 'moved progress is now the canonical state');
  assert.equal(view().coins, 50000);
  await clearOverlays();

  // The first ending leaves a night horde due, so the shop is closed: the owner refuses with a reason and commits nothing.
  const r0 = rev();
  const closed = await sq.deco.buy('shop_flower');
  assert.equal(closed.ok, false);
  assert.equal(closed.code, 'BLOCKED');
  assert.ok(closed.why);
  assert.equal(rev(), r0);
  assert.equal(view().coins, 50000);

  // Real raid screen: open the band (the raid_form scene plays first and is skipped).
  click('raidBand');
  await settle();
  await clearOverlays();
  assert.equal(el('scrRaid').hidden, false, 'raid sheet open');

  // Direct defense: launched as a raid battle, played by the bot, settled through the raid outbox v2 + defense.terminal.
  const d0 = rev();
  click('rdGo');
  assert.ok(await waitMode('play'), 'direct defense started');
  assert.equal(sq.state.mode, 'raid');
  const leader = guardLead(sq.data);
  assert.ok(leader);
  assert.equal(sq.state.hero.id, leader);
  assert.equal(sq.state.hero.lv, heroLvOf(sq.data, leader));
  // Starting over from the pause goes through the preparation, where the captain and the squads can change; nothing is written.
  const paused = rev();
  click('btnPause');
  await settle();
  click('pRestart');
  await settle();
  assert.equal(el('scrRaid').hidden, false, 'pause restart opens the preparation');
  assert.equal(rev(), paused);
  assert.ok(raidDue(sq.data), 'the alarm is still there');
  click('rdGo');
  assert.ok(await waitMode('play'), 'direct defense started again');
  sq.auto = true;
  for (let i = 0; i < 400 && el('scrRaidRes').hidden !== false && sq.mode !== 'title'; i++) await pump(60);
  sq.auto = false;
  await settle(300);
  assert.equal(el('scrRaidRes').hidden, false, 'raid result shown after commit');
  assert.equal(localStorage.getItem('squad.raid.result.v2'), null, 'outbox cleared after the receipt commit');
  assert.ok(rev() > d0, 'terminal committed');
  assert.equal(sq.app.receipts().filter(x=>x.source==='defense').length,1);
  oneRecordedRun('defense');
  t.diagnostic('direct defense: ' + sq.state.phase);
  const directWon = sq.state.phase === 'won';
  if (directWon) click('rrTown');
  await settle();
  await clearOverlays();
  // The lost raid stays at the gate: retry opens the preparation, and the guard goes alone until it holds (each try pays its price once).
  for (let tries = 0; !directWon && raidDue(sq.data) && tries < 40; tries++) {
    assert.equal(el('rrAgain').hidden, false, 'a lost night offers the retry');
    await writesQuiet();
    const asked = rev();
    click('rrAgain');
    await settle();
    await clearOverlays();
    assert.equal(rev(), asked, 'going back to the preparation writes nothing');
    const before = { rev: rev(), coins: view().coins };
    el('scrRaidRes').hidden = true;
    click('rdAuto');
    for (let n = 0; n < 60 && el('scrRaidRes').hidden !== false; n++) { await pump(2); await wait(25); }
    assert.equal(el('scrRaidRes').hidden, false, 'automatic result shown after commit');
    assert.equal(rev(), before.rev + 1, 'settled in one transaction');
    assert.notEqual(view().coins, before.coins, 'price and reward applied');
    if (!raidDue(sq.data)) click('rrTown');
    await settle();
    await clearOverlays();
  }

  const coins = view().coins;
  const r1 = rev();
  const bought = await sq.deco.buy('shop_flower');
  assert.equal(bought.ok, true, 'shop opens once the horde is held: ' + JSON.stringify(bought));
  assert.equal(view().coins, coins - 600, 'price paid once in the same transaction');
  assert.equal(rev(), r1 + 1, 'one revision for the whole purchase');
  assert.equal(view().town.buy.shop_flower, 1, 'owned item projected from M04 stock');
});

test('every town screen opens on the moved progress; upgrade and facility purchases commit once or refuse cleanly', async (t) => {
  for (const opens of ['levels', 'hero', 'pet', 'guard', 'quests', 'lab', 'deco', 'upg']) {
    const before = errors.length;
    sq.screen(opens);
    await settle(150);
    await clearOverlays();
    assert.equal(errors.length, before, 'screen ' + opens + ' rendered without errors: ' + String(errors.slice(before)));
    sq.title();
    await settle(100);
  }
  await settleTownWrites();
  for (const [label, run] of [['upgrade start', () => sq.upgrade('raise-upgrade', 'start')], ...FACS.slice(0, 3).map((f) => ['facility ' + f.id, () => sq.fort.build(f.id)])]) {
    const r0 = rev(), c0 = view().coins;
    const r = await run();
    const committed = rev() === r0 + 1;
    t.diagnostic(label + ': ' + (committed ? 'committed' : 'refused ' + (r?.why ?? r?.code ?? '')));
    if (committed) assert.ok(view().coins < c0, label + ' paid');
    else { assert.equal(rev(), r0, label + ' refused without a commit'); assert.equal(view().coins, c0); }
    if (r && typeof r === 'object') assert.equal(r.ok ?? committed, committed, label + ' result matches the commit');
  }
});

test('plaza talk and campfire go through N02 with the bond change and its notice in one commit', async (t) => {
  await settleTownWrites();
  const plaza = sq.village.plaza();
  t.diagnostic('plaza ' + JSON.stringify({ open: plaza.open, who: plaza.who.map((w) => w.id) }));
  assert.ok(plaza.open && plaza.who.length, 'mates visit the plaza after the first ending');
  const id = plaza.who[0].id;
  const b0 = JSON.stringify(sq.village.bond(id)), r0 = rev();
  const talk = await sq.village.tap(id);
  assert.equal(talk.ok, true, JSON.stringify(talk));
  assert.equal(rev(), r0 + 1, 'one commit for talk, bond and notice');
  assert.notEqual(JSON.stringify(sq.village.bond(id)), b0, 'bond changed');
  // Talking commits N02 first; a new daily scene then enqueues/starts asynchronously
  // under N01. Loading its newly assigned art can outlast a fixed settle().
  // Finish that separate player-visible scene before measuring a second N02 action.
  if (talk.skipSpeak) {
    for (let i = 0; i < 80 && el('scrStory').hidden; i++) await settle(100);
    assert.equal(el('scrStory').hidden, false, 'the first talk opens its daily scene or replay');
    assert.ok(await clearOverlays(), 'the first daily scene can be closed');
    for (let i = 0; i < 80 && (sq.app.game().app.sceneSession || !el('scrStory').hidden); i++) await settle(100);
    assert.equal(sq.app.game().app.sceneSession, null, 'the first scene has finished saving');
    assert.equal(el('scrStory').hidden, true, 'the player has returned from the first scene');
  }
  await settle();   // the talk marks its own bond news as read
  const r1st = rev(), b1st = JSON.stringify(sq.village.bond(id)), again = await sq.village.tapPlaza(id);
  t.diagnostic('second tap same day: ' + JSON.stringify(again));
  await settle();
  assert.equal(again.ok, false);
  assert.equal(again.code, 'BLOCKED');
  assert.equal(JSON.stringify(sq.village.bond(id)), b1st, 'second tap does not grant bond again');
  assert.equal(rev(), r1st, 'second tap same day commits nothing');
  await clearOverlays();

  const camp = sq.village.camp();
  t.diagnostic('camp ' + JSON.stringify({ open: camp.open, due: camp.due, left: camp.left }));
  // Each sortie is one day (M05 inside the launch transaction): restart until the campfire is due, then finish that run.
  assert.ok(camp.open);
  const day0 = view().town.day;
  assert.ok(await launch(() => sq.startLevel(1)), 'replay started');
  for (let n = 2; n <= camp.left; n++) assert.ok(await restart(), 'restart ' + n);
  assert.equal(view().town.day, day0 + camp.left);
  assert.ok(await playToResult());
  await toTown();
  t.diagnostic('camp after sorties ' + JSON.stringify({ ...sq.village.camp(), day: view().town.day, camp: view().town.camp }));
  assert.equal(sq.village.camp().due, true, 'campfire due after the sorties');
  {
    const r1 = rev();
    await sq.village.answer(0);
    for (let i = 0; i < 20 && rev() === r1; i++) await wait(25);
    assert.equal(rev(), r1 + 1, 'campfire answer is one commit');
    assert.equal(sq.village.camp().due, false, 'campfire not offered twice');
  }
});

test('endless: launch, save and quit, then end the run from the title settles once with the collected coins', async (t) => {
  await clearOverlays();
  const runs0 = view().endless.runs | 0, coins0 = view().coins, day0 = view().town.day;
  sq.startEndless();
  // 새로 열린 것이 있으면 저절로 출발하지 않는다. 소개와 안내를 닫고 출격을 눌러야 시작한다(2026-12-29 사용자 결정: 침식 수색 첫 출발에 알린다).
  await settle(600);
  assert.equal(sq.mode, 'card', 'the first search waits for its notices');
  await clearOverlays();
  assert.equal(el('scrNotice').hidden, false, 'what opened is told before the first search');
  for (const [type, fn] of listeners) if (type === 'popstate') fn({});   // 휴대폰의 뒤로 가기로 닫는다(이 가짜 화면은 안내의 단추를 그리지 않는다)
  assert.equal(el('scrNotice').hidden, true);
  assert.equal(sq.mode, 'card', 'closing the notice stays on the sortie card');
  click('cardGo');
  assert.ok(await waitMode('play') || sq.mode === 'pick', 'endless started');
  const runId = sq.app.active()?.runId;
  assert.equal(sq.app.active()?.source, 'endless');
  assert.equal(view().town.day, day0 + 1, 'endless sortie spends a day');
  sq.auto = true;
  await pump(60 * 25);
  sq.auto = false;
  t.diagnostic('endless mode ' + sq.mode + ' seg ' + sq.state?.endless?.seg);
  if (sq.mode === 'result') {
    // 전멸하면 화면 상태가 먼저 result가 되고 정산 저장은 그 뒤에 끝난다. 정산이 끝나야 결과 메뉴가 열리므로 그때까지 기다린다
    for (let i = 0; i < 40 && el('resMenu').hidden; i++) await settle(120);
    assert.equal(el('resMenu').hidden, false, 'the endless result opens once its settlement is saved');
    await toTown();
  }
  else {
    click('pSaveQuit');
    await settle(400);
    assert.equal(sq.app.active()?.runId, runId, 'endless run still active after save-and-quit');
    const r0 = rev();
    click('resumeDrop');
    click('resumeDropYes');
    for (let i = 0; i < 40 && sq.app.active(); i++) await wait(25);
    assert.equal(sq.app.active(), null, 'ending the run clears the active endless run');
    assert.equal(rev(), r0 + 2, 'P01 two-step settlement: stage the terminal facts, then one settle commit');
    await settle(600);   // the return home commits its own story check
    const r1 = rev(), c1 = view().coins;
    click('resumeDropYes');
    await settle(200);
    assert.equal(rev(), r1, 'a second end request has nothing to settle');
    assert.equal(view().coins, c1);
  }
  assert.equal(view().endless.runs, runs0 + 1, 'counted once');
  oneRecordedRun('endless',runId);
  assert.ok(view().coins >= coins0, 'collected coins paid, nothing taken');
});

test('no stray errors and no rejected launch on the product path', () => {
  console.error = origError;
  console.warn = origWarn;
  assert.deepEqual(errors.map(String), []);
  assert.deepEqual(warns.filter((w) => /run\.launch rejected|Run restore rejected/.test(w)), []);
});
