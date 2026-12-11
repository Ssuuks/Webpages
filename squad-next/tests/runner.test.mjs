// V0-06 (C05) Runner session — DIP-04 §4 tick order, §5 boss, §8 result/projection, BT02-a/b, BT03-a,
// BT04-a, BT06-a, V06 (skill has a real effect). Synthetic encounter fixtures only (tests/fixtures/runner-fixture.mjs);
// real V0 stage data is HOLD (PR #261); legacy evidence cases are in battle-legacy.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { runnerFactory, UnsupportedBattleError } from "../src/battle/runner/session.ts";
import { contactCost } from "../src/battle/common/math.ts";
import * as F from "./fixtures/runner-fixture.mjs";
import * as B from "./bots/bots.mjs";
import { runBot } from "./bots/run-bot.mjs";

const make = (catalog, over = {}) => runnerFactory.create(F.config(over), F.deepFreeze(catalog));
const stepN = (s, n, input = () => ({ move: null, skill: false })) => {
  for (let i = 0; i < n && s.result() === null; i++) s.step({ tick: s.project().tick + 1, ...input(i) });
};
/** Ticks until the squad centre reaches z (speed m/s), rounded up. */
const ticksTo = (z, speed = 8) => Math.ceil((z / speed) * 60);
// zero-damage gun: still has to reach the boss (factory check below), so its range covers lengthM − arenaZ.
const noFire = F.loadout({ gun: { gunId: "g", level: 1, damage: 0, intervalSec: 10, rangeM: 30, pierce: 0 } });

test("V0-06: the fixture catalog is a valid contract catalog (parseCatalog)", async () => {
  const { parseCatalog } = await import("../src/contracts/catalog.ts");
  assert.doesNotThrow(() => parseCatalog(F.fullCatalog()));
  assert.doesNotThrow(() => parseCatalog(F.runnerCatalog()));
});

test("V0-06 PR #261 P1-4 (사용자 확인 2026-12-11): a boss that stands still (walkSpeed 0) must be in gun range; a walking boss need not", () => {
  // walkSpeed 0: the squad stops at arenaZ and the boss stands at lengthM, so a bullet fired at arenaZ
  // (muzzle offset ≥ 0) travelling rangeM must get to the boss front lengthM − radius.
  const still = F.runnerCatalog({ bossDef: F.boss({ walkSpeed: 0 }) });   // arenaZ 100, lengthM 120, boss radius 1.5 → 18.5
  const gun = (rangeM) => F.loadout({ gun: { ...F.loadout().gun, rangeM } });
  assert.throws(() => runnerFactory.create(F.config({ loadout: gun(18) }), still), (e) => e instanceof RangeError && /reach the boss/.test(e.message));
  assert.doesNotThrow(() => runnerFactory.create(F.config({ loadout: gun(18.5) }), still));
  const ok = runnerFactory.create(F.config({ loadout: gun(18.5) }), still);
  const cp = ok.snapshot();
  // a checkpoint whose config was swapped for a range-18 one is refused (the state carries its config hash)
  assert.throws(() => runnerFactory.restore({ ...cp, config: { ...cp.config, loadout: gun(18) } }, still), /config/);
  // the walking boss (legacy bossUpdate L5766~5797) comes into range by itself: a short gun is accepted
  assert.doesNotThrow(() => runnerFactory.create(F.config({ loadout: gun(5) }), F.runnerCatalog()));
});

test("V0-06 PR #261/#268 ⑦ P1-5 (DIP-04 §5 회피 가능성): a course whose boss attack leaves no exit at the troopCap squad is refused", () => {
  // edge 4.4 → road 8.8 m. troopCap 999 → R = RADIUS_CAP 2.4, hitHalf 2.28. The ⑦ example: barrage radius 3 → 2·(3 + 2.28) = 10.56 m.
  const withPat = (p) => F.runnerCatalog({ bossDef: F.boss({ phases: [{ belowHpFrac: 1, patterns: [p] }] }) });
  const barrage = (radius) => ({ kind: "barrage", shots: 3, gapSec: 0.7, radius, cost: 2, warnSec: 1.2, everySec: 4 });
  const noExit = (e) => e instanceof RangeError && /no exit/.test(e.message);
  assert.throws(() => make(withPat(barrage(3))), noExit);
  // a small troopCap keeps the squad small (R 0.919, hitHalf 0.799 at 10): 2·3.799 + 0.02 ≤ 8.8 → accepted
  assert.doesNotThrow(() => make(withPat(barrage(3)), { troopCap: 10 }));
  assert.doesNotThrow(() => make(withPat(barrage(1.2))));                  // legacy SPIT_R 1.2: 6.96 m
  // slam: width + 2·SLAM_EDGE·R = 7 + 1.92 > 8.78; 6.8 + 1.92 = 8.72 fits
  assert.throws(() => make(withPat(F.slam({ width: 7 }))), noExit);
  assert.doesNotThrow(() => make(withPat(F.slam({ width: 6.8 }))));
  // charge: 2·hitHalfWidth + 2·SLAM_EDGE·R
  const charge = { kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 3 };
  assert.throws(() => make(F.runnerCatalog({ bossDef: F.boss({ hitHalfWidth: 3.5, phases: [{ belowHpFrac: 1, patterns: [charge] }] }) })), noExit);
  assert.doesNotThrow(() => make(F.runnerCatalog({ bossDef: F.boss({ hitHalfWidth: 3.4, phases: [{ belowHpFrac: 1, patterns: [charge] }] }) })));
  // a later phase counts too; hitHalfWidth without a charge pattern does not
  assert.throws(() => make(F.runnerCatalog({ bossDef: F.boss({ phases: [{ belowHpFrac: 1, patterns: [] }, { belowHpFrac: 0.5, patterns: [barrage(3)] }] }) })), noExit);
  assert.doesNotThrow(() => make(F.runnerCatalog({ bossDef: F.boss({ hitHalfWidth: 9 }) })));
  // restore runs the same check against the catalog it is given
  const cp = make(withPat(barrage(1.2))).snapshot();
  assert.throws(() => runnerFactory.restore(cp, F.deepFreeze(withPat(barrage(3)))), noExit);
});

test("V0-06 PR #261 (사용자 확인 2026-12-11): the walking boss reaches the squad and stomps [boss]; a squad that cannot hurt it still loses before maxTicks", () => {
  const s = make(F.runnerCatalog({ bossDef: F.boss({ hp: 1e9 }) }), { loadout: noFire, maxTicks: 100000 });
  stepN(s, 100000);
  const r = s.result();
  assert.equal(r.outcome, "loss"); assert.equal(r.remainingTroops, 0);
  assert.ok(r.ticks < 3000, `ended at ${r.ticks}`);
  assert.deepEqual(Object.keys(r.lossByCause), ["boss"]);
  // stomp sizes: ceil(0.12·n) + 1 every 0.5 s → 10 → 7 → 5 → 3 → 1 → 0
  const t = make(F.runnerCatalog({ bossDef: F.boss({ hp: 1e9 }) }), { loadout: noFire, maxTicks: 100000 });
  const seen = [];
  for (let i = 0; i < 3000 && t.result() === null; i++) {
    const before = t.project().squad.count;
    t.step({ tick: t.project().tick + 1, move: null, skill: false });
    const after = t.result() ? t.result().remainingTroops : t.project().squad.count;
    if (after !== before) seen.push(before - after);
  }
  assert.deepEqual(seen, [3, 2, 2, 2, 1]);
});

test("V0-06 PR #261 P1-1: a fire period shorter than a tick fires once per tick and the run still ends (no endless loop)", () => {
  // user direction 2026-12-11: keep the legacy feel (guns ≤ 18 Hz, core.js @ 750602fb L817) and guarantee termination
  const cat = F.runnerCatalog();
  const gun = (intervalSec) => F.loadout({ gun: { ...F.loadout().gun, damage: 0, intervalSec, rangeM: 30 } });
  const t0 = Date.now();
  const s = runnerFactory.create(F.config({ loadout: gun(1e-20), maxTicks: 120 }), cat);
  let shots = 0;
  for (let i = 0; i < 120 && s.result() === null; i++) {
    s.step({ tick: s.project().tick + 1, move: null, skill: false });
    shots += s.drainCues().filter(c => c.kind === "shot").length;
  }
  assert.ok(s.result() !== null);
  assert.equal(shots, 120);                                    // one volley per tick
  assert.ok(Date.now() - t0 < 2000);
});

test("V0-06 PR #261 N1/N2: restore refuses a config that is not the one the state was made with; config is not shared", () => {
  const cat = F.runnerCatalog();
  const cfg = F.config();
  const s = runnerFactory.create(cfg, cat);
  stepN(s, 30);
  const cp = s.snapshot();
  assert.doesNotThrow(() => runnerFactory.restore(cp, cat));
  for (const over of [{ seed: cfg.seed + 1 }, { maxTicks: cfg.maxTicks + 1 }, { troopCap: 5 }, { par: 1 }])
    assert.throws(() => runnerFactory.restore({ ...cp, config: { ...cp.config, ...over } }, cat), /config/);
  // the caller's object and the checkpoint's copy are not the session's own config
  cfg.maxTicks = 1;
  assert.equal(s.config.maxTicks, 7200);
  cp.config.maxTicks = 2;
  assert.equal(s.config.maxTicks, 7200);
  assert.notEqual(s.snapshot().config, s.config);
  const r = runnerFactory.restore(s.snapshot(), cat);
  const before = r.config.maxTicks;
  const cp2 = r.snapshot(); cp2.config.maxTicks = 3;
  assert.equal(r.config.maxTicks, before);
});

test("V0-06: factory refuses features this version does not implement (no silent no-op) and broken refs", () => {
  const refuse = (cat, cfg, want) => assert.throws(() => runnerFactory.create(F.config(cfg), cat),
    (e) => e instanceof UnsupportedBattleError && assert.deepEqual(e.unsupported, want) === undefined);
  refuse(F.runnerCatalog({ enc: { kind: "generated", id: "enc_one", generator: "campaign-v1", params: {}, bossId: "b_one", enemyPool: ["e_walk"], backgroundId: null, source: F.encounter().source } }),
    {}, ["encounter-generator:campaign-v1"]);
  refuse(F.runnerCatalog({ enc: F.encounter({ hazards: [{ kind: "fog", z0: 1, z1: 2 }],
    rows: [{ z: 5, cells: [{ kind: "lucky", hp: 1, size: 1, group: null }, { kind: "cage", hp: 1, specialId: "sp" }] }],
    spawns: [{ z: 9, enemyId: "e_spit", count: 1, x: 0 }] }),
    enemies: [F.walker({ id: "e_spit", behavior: "spitter", params: { rangeM: 32, everySec: 2.4, flightSec: 1 } })],
    ammo: [{ ...F.ammoNone, effect: { kind: "pierce", count: 1 } }] }),
    { loadout: F.loadout({ leader: F.leader({ passive: [{ kind: "loss-reduction", causes: ["foe"], frac: 0.1 }] }) }) },
    ["ammo-effect:pierce", "cell:cage", "cell:lucky", "enemy-behavior:spitter", "hazard:fog", "kit:loss-reduction"]);
  assert.throws(() => runnerFactory.create(F.config({ catalogId: "other" }), F.runnerCatalog()), TypeError);
  assert.throws(() => runnerFactory.create(F.config({ encounterId: "nope" }), F.runnerCatalog()), TypeError);
  assert.throws(() => runnerFactory.create(F.config({ loadout: F.loadout({ ammo: { ammoId: "nope", effectMul: 1 } }) }), F.runnerCatalog()), TypeError);
  assert.throws(() => runnerFactory.create(F.config(), F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 101, cells: [{ kind: "empty" }] }] }) })), TypeError);
});

test("V0-06: initial projection, step needs the next tick number, catalog/config never mutated", () => {
  const cat = F.fullCatalog(), before = JSON.stringify(cat);
  const s = make(cat, { loadout: F.loadout({ leader: F.leader() }) });
  const p = s.project();
  assert.equal(p.tick, 0); assert.equal(p.phase, "run"); assert.equal(p.mode, "campaign");
  assert.deepEqual(p.hud, { troops: 10, troopCap: 999, progress: 0, skill: { ready: false, charge: 0, active: false, remainingSec: 0 }, boss: null });
  assert.equal(p.entities.filter(e => e.kind === "gate").length, 3);
  assert.throws(() => s.step({ tick: 2, move: null, skill: false }), RangeError);
  s.step({ tick: 1, move: null, skill: false });
  assert.equal(s.project().tick, 1);
  assert.equal(JSON.stringify(cat), before);
  assert.equal(s.result(), null);
});

test("BT02-a: add +5 row → count + 5 with a gate cue; add −count → 0 → lost (cause gate)", () => {
  const cat = F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 10, cells: [{ kind: "gate", op: "add", value: 5 }] }, { z: 20, cells: [{ kind: "gate", op: "add", value: -15 }] }] }) });
  const s = make(cat, { loadout: noFire });
  stepN(s, ticksTo(10));
  assert.equal(s.project().squad.count, 15);
  const gate = s.drainCues().find(c => c.kind === "gate");
  assert.deepEqual({ op: gate.op, value: gate.value, before: gate.before, after: gate.after }, { op: "add", value: 5, before: 10, after: 15 });
  stepN(s, ticksTo(20) - ticksTo(10));
  const r = s.result();
  assert.equal(r.outcome, "loss"); assert.equal(r.stars, 0); assert.equal(r.remainingTroops, 0);
  assert.deepEqual(r.lossByCause, { gate: 15 });
  assert.equal(s.project().phase, "lost");
});

test("BT02-a: the crossed cell is pickCell(x) (boundary → left cell); gate-add-mul only changes positive add", () => {
  const cat = F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 10, cells: [{ kind: "gate", op: "add", value: 5 }, { kind: "gate", op: "mul", value: 3 }] }] }) });
  const a = make(cat, { loadout: noFire });               // x = 0 is the boundary → left cell (add 5)
  stepN(a, ticksTo(10));
  assert.equal(a.project().squad.count, 15);
  const b = make(cat, { loadout: noFire });
  stepN(b, ticksTo(10), () => ({ move: { kind: "target", x: 2 }, skill: false }));
  assert.equal(b.project().squad.count, 30);
  const kitL = F.loadout({ ...noFire, leader: F.leader({ passive: [{ kind: "gate-add-mul", value: 1.3 }] }) });
  const c = make(cat, { loadout: kitL });
  assert.equal(c.project().entities.find(e => e.kind === "gate" && e.op === "add").value, 7);   // ceil(5·1.3) shown to the renderer
  stepN(c, ticksTo(10));
  assert.equal(c.project().squad.count, 17);
});

test("BT02-b: axis 1 held → x stops at +edge; the squad never leaves ±edge", () => {
  const s = make(F.runnerCatalog(), { loadout: noFire });
  stepN(s, 120, () => ({ move: { kind: "axis", value: 1 }, skill: false }));
  assert.equal(s.project().squad.x, 4.4);
  stepN(s, 120, () => ({ move: { kind: "axis", value: -1 }, skill: false }));
  assert.equal(s.project().squad.x, -4.4);
});

test("V0-06 rows: wall costs contactCost(hp, soldierHp) [wall] unless shot down; crate opens for troops; fire-gate rises per hit", () => {
  const wallCat = F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 20, cells: [{ kind: "wall", hp: 4 }] }] }) });
  const w = make(wallCat, { loadout: noFire });
  stepN(w, ticksTo(20));
  assert.equal(w.project().squad.count, 10 - contactCost(4, 1));
  const shot = make(wallCat);                             // the default gun shoots the wall down first
  stepN(shot, ticksTo(20));
  assert.equal(shot.project().squad.count, 10);
  assert.equal(shot.project().entities.filter(e => e.kind === "wall").length, 0);

  const crate = make(F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 25, cells: [{ kind: "crate", hp: 6, troops: 4 }] }] }) }));
  stepN(crate, ticksTo(25));
  assert.equal(crate.project().squad.count, 14);
  const crateNoFire = make(F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 25, cells: [{ kind: "crate", hp: 6, troops: 4 }] }] }) }), { loadout: noFire });
  stepN(crateNoFire, ticksTo(25));
  assert.equal(crateNoFire.project().squad.count, 10);    // passing a closed crate does nothing

  const fg = make(F.runnerCatalog({ enc: F.encounter({ rows: [{ z: 30, cells: [{ kind: "fire-gate", value: 1, perHit: 1, max: 6 }] }] }) }));
  stepN(fg, ticksTo(25));
  const v = fg.project().entities.find(e => e.kind === "fire-gate");
  assert.equal(v.value, 6); assert.equal(v.max, 6);       // capped at max
  stepN(fg, ticksTo(30) - ticksTo(25));
  assert.equal(fg.project().squad.count, 16);
});

test("V0-06 foes: spread spawn within ±edge, contact costs contactCost(foe.hp) [foe]; shooting kills and counts", () => {
  const cat = F.runnerCatalog({ enc: F.encounter({ spawns: [{ z: 30, enemyId: "e_walk", count: 1, x: 0 }] }) });
  const touch = make(cat, { loadout: noFire });
  stepN(touch, ticksTo(30));
  assert.equal(touch.project().squad.count, 10 - contactCost(10, 1));
  assert.deepEqual(touch.project().entities.filter(e => e.kind === "enemy"), []);
  const r1 = touch.result();
  assert.equal(r1.outcome, "loss"); assert.deepEqual(r1.lossByCause, { foe: 10 });

  const kill = make(cat);
  stepN(kill, ticksTo(30));
  assert.equal(kill.project().squad.count, 10);
  stepN(kill, 1);
  assert.equal(kill.abort().kills, 1);

  const spread = make(F.runnerCatalog({ enc: F.encounter({ spawns: [{ z: 60, enemyId: "e_walk", count: 6, x: "spread" }] }) }), { loadout: noFire });
  stepN(spread, ticksTo(15));
  const xs = spread.project().entities.filter(e => e.kind === "enemy").map(e => e.x);
  assert.equal(xs.length, 6);
  assert.ok(xs.every(x => x >= -4.4 && x <= 4.4));
  assert.ok(new Set(xs).size > 1);
});

test("BT04-a: reaching arenaZ spawns the boss at lengthM; slam: standing in the zone costs `cost` [boss], dodging costs 0", () => {
  const cat = F.runnerCatalog({ bossDef: F.boss({ hp: 1e9, phases: [{ belowHpFrac: 1, patterns: [F.slam({ everySec: 1, warnSec: 0.8, width: 2, cost: 3 })] }] }) });
  // the warn cue carries the aimed x (squad x, or SLAM_OTHER's other spot); the judgment follows it
  const stay = make(cat, { loadout: noFire });
  stepN(stay, ticksTo(100));
  let p = stay.project();
  assert.equal(p.phase, "arena"); assert.equal(p.squad.z, 100);
  const b = p.entities.find(e => e.kind === "boss");
  assert.deepEqual({ x: b.x, hp: b.hp }, { x: 0, hp: 1e9 });
  assert.ok(Math.abs(b.z - (120 - 1.3 / 60)) < 1e-9);    // the boss walks from the arena tick (walkSpeed 1.3, 사용자 확인 2026-12-11)
  assert.deepEqual(b.warnZones, []); assert.equal(b.shield, null); assert.equal(b.action, "walk");
  stay.drainCues();
  stepN(stay, 59);                                        // boss steps from the arena tick: everySec 1 → warn on the 60th
  const warn = stay.drainCues().find(c => c.kind === "boss-warn");
  assert.ok(warn); assert.equal(stay.project().entities.find(e => e.kind === "boss").warn, "slam");
  const zones = stay.project().entities.find(e => e.kind === "boss").warnZones;   // squad-centre hit range, for the screen
  assert.equal(zones.length, 1); assert.ok(Math.abs(zones[0].leftSec - 0.8) < 1e-9);
  assert.ok(zones[0].x0 < warn.x - 1 && zones[0].x1 > warn.x + 1);
  assert.equal(warn.x, 0);                                // this seed's roll aims at the squad (x 0)
  stepN(stay, 47);
  assert.equal(stay.project().squad.count, 10);           // still warning
  stepN(stay, 1);                                         // warnSec 0.8 = 48 ticks → judgment
  assert.equal(stay.project().squad.count, 7);
  assert.deepEqual(stay.abort().lossByCause, { boss: 3 });

  const dodge = make(cat, { loadout: noFire });
  stepN(dodge, ticksTo(100) + 59);
  const w2 = dodge.drainCues().find(c => c.kind === "boss-warn");
  stepN(dodge, 48, () => ({ move: { kind: "target", x: w2.x > 0 ? -4.4 : 4.4 }, skill: false }));
  assert.equal(dodge.project().squad.count, 10);
});

test("BT04-a/BT06-a: boss hp 0 → win with stars from par/star rule; crown break; loss → stars 0", () => {
  const cat = F.deepFreeze(F.runnerCatalog({ bossDef: F.boss({ hp: 30, crownBreak: true }) }));
  const cfg = F.config({ par: 12, starTwoFrac: 0.5, starThreeFrac: 0.9 });
  const run = runBot(runnerFactory, cfg, cat, B.idle());
  const r = run.result;
  assert.equal(r.outcome, "win"); assert.equal(r.bossDefeated, true); assert.equal(r.remainingTroops, 10);
  assert.equal(r.stars, 2);                               // two = max(2, round(6)) = 6 ≤ 10 < three = max(3, round(10.8)) = 11
  assert.equal(run.session.project().phase, "won");
  const three = runBot(runnerFactory, F.config({ par: 10, starTwoFrac: 0.5, starThreeFrac: 0.9 }), cat, B.idle()).result;
  assert.equal(three.stars, 3);                           // three = 9 ≤ 10
  const lost = runBot(runnerFactory, F.config({ loadout: F.loadout({ startTroops: 0 }) }), cat, B.idle()).result;
  assert.deepEqual([lost.outcome, lost.stars, lost.ticks], ["loss", 0, 1]);
});

test("BT06-a: abort → aborted (stars 0, no boss), step after a terminal result is a no-op, result fields come from the loadout", () => {
  const L = F.loadout({ leader: F.leader(), supports: [{ actorId: "s1", kitId: "k", level: 1, rank: 1, passive: [] }], coinGainPct: 7 });
  const s = make(F.fullCatalog(), { loadout: L, runId: "run-9", stageId: "s_two", mode: "patrol" });
  stepN(s, 30);
  const a = s.abort();
  assert.equal(a.outcome, "aborted"); assert.equal(a.stars, 0); assert.equal(a.bossDefeated, false);
  assert.deepEqual({ runId: a.runId, stageId: a.stageId, mode: a.mode, leaderId: a.leaderId, supportIds: a.supportIds, coinGainPct: a.coinGainPct, ticks: a.ticks },
    { runId: "run-9", stageId: "s_two", mode: "patrol", leaderId: "hero", supportIds: ["s1"], coinGainPct: 7, ticks: 30 });
  assert.deepEqual(s.abort(), a);
  const h = s.snapshot().hash;
  s.step({ tick: 31, move: null, skill: false });
  assert.equal(s.snapshot().hash, h);
  assert.equal(a.finalHash, h);
});

test("V0-06: time out at maxTicks → loss", () => {
  const s = make(F.runnerCatalog({ bossDef: F.boss({ hp: 1e9 }) }), { maxTicks: 900, loadout: noFire });
  stepN(s, 2000);
  const r = s.result();
  assert.equal(r.outcome, "loss"); assert.equal(r.ticks, 900); assert.equal(r.remainingTroops, 10);
});

test("BT03-a/V06: skill ignores early presses, casts at full charge, multiplies bullet damage for durationSec; result differs from no skill", () => {
  const cat = F.runnerCatalog({ bossDef: F.boss({ hp: 300 }) });
  const L = F.loadout({ leader: F.leader() });           // cooldown 2 s, duration 1 s, damage-mul 1.5
  const s = make(cat, { loadout: L });
  stepN(s, 60, () => ({ move: null, skill: true }));
  assert.equal(s.project().hud.skill.ready, false);
  assert.equal(s.drainCues().filter(c => c.kind === "skill-cast").length, 0);
  stepN(s, 60, () => ({ move: null, skill: false }));
  assert.equal(s.project().hud.skill.ready, true);
  stepN(s, 1, () => ({ move: null, skill: true }));
  const hud = s.project().hud.skill;
  assert.equal(hud.active, true); assert.ok(Math.abs(hud.remainingSec - 1) < 1e-9);
  assert.equal(s.drainCues().filter(c => c.kind === "skill-cast" && c.actorId === "hero").length, 1);
  stepN(s, 60);
  assert.equal(s.project().hud.skill.active, false);
  assert.equal(s.abort().skillUses, 1);

  const withSkill = runBot(runnerFactory, F.config({ loadout: L }), F.deepFreeze(cat), B.skill()).result;
  const without = runBot(runnerFactory, F.config({ loadout: L }), F.deepFreeze(cat), B.idle()).result;
  assert.equal(withSkill.outcome, "win"); assert.equal(without.outcome, "win");
  assert.ok(withSkill.skillUses > 0); assert.equal(without.skillUses, 0);
  assert.ok(withSkill.ticks < without.ticks, `${withSkill.ticks} < ${without.ticks}`);
});

test("V0-06 boss phases: ≤ belowHpFrac switches phase (cue), summon adds foes, crown break once", () => {
  const cat = F.fullCatalog({ bossHp: 4000 });
  const s = make(cat, { loadout: F.loadout({ startTroops: 200 }) });
  const seen = new Set();
  let summoned = false;
  for (let i = 0; i < 7200 && s.result() === null; i++) {
    s.step({ tick: s.project().tick + 1, move: null, skill: false });
    for (const c of s.drainCues()) seen.add(c.kind === "boss-phase" ? `phase${c.phase}` : c.kind);
    const p = s.project();
    if (p.phase === "arena" && p.entities.some(e => e.kind === "enemy")) summoned = true;
  }
  assert.equal(s.result().outcome, "win");
  for (const k of ["phase1", "crown-break", "boss-defeat", "boss-warn", "shot", "hit", "kill", "gate"]) assert.ok(seen.has(k), k);
  assert.ok(summoned);
});
