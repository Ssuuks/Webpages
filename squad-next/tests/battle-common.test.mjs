// V0-05 (C05) battle/common — DIP-04 §2 constants, §4 tick-step units, §5 boss, §6 kit, DIP-02 §4.3 stars.
// Cases below are DIP-04 constant-table values and synthetic fixtures. The legacy input/output cases of issue #267
// ("BR-C V0 레거시 증거") are reproduced separately in tests/battle-legacy.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { DT } from "../src/contracts/battle.ts";
import { radius } from "../src/battle/common/math.ts";
import * as K from "../src/battle/common/constants.ts";
import { hitHalf, touches, moveTime, moveTimeFrom, fairWarn, slamFairWarn, stepMove, squadBody, pickCell, cellSpan, slamZone } from "../src/battle/common/move.ts";
import { squadDps, stepFire, volleyLayout, pickBulletTarget } from "../src/battle/common/fire.ts";
import { SUPPORTED_BEHAVIORS, stepEnemy, createFoe, foeTouches, contactLoss, damageFoe } from "../src/battle/common/enemy.ts";
import { SUPPORTED_BOSS_PATTERNS, unsupportedBossPatterns, initBoss, stepBoss, damageBoss, bossPhaseIndex, bossView, bossReach, spitRange, bossNoExit } from "../src/battle/common/boss.ts";
import { SUPPORTED_KIT_KINDS, unsupportedKitKinds, activeEffects, damageMul, gateAddMul, applyGateKit, composeMul, composeFrac, stepSkill } from "../src/battle/common/kit.ts";
import { starThresholds, starsFor } from "../src/battle/common/stars.ts";
import { makeCatalog, src } from "./fixtures/catalog-fixture.mjs";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const frozen = (o) => structuredClone(o);
const deepFreeze = (o) => { if (o && typeof o === "object") { Object.values(o).forEach(deepFreeze); Object.freeze(o); } return o; };

/* ---------------- constants (DIP-04 §2) ---------------- */
test("U05-constants: DIP-04 §2 table values and ENGINE_RULES golden for version 1", () => {
  // Golden: any value change is a rules change → ENGINE_RULES_VERSION + 1 (new catalogId), never a silent edit.
  assert.equal(K.ENGINE_RULES_VERSION, 1);
  assert.deepEqual({ ...K.ENGINE_RULES }, {
    TICK_HZ: 60, ACCEL: 80, VMAX: 11, DECEL: 100, TURN: 140,
    CONTACT_GRACE: 0.12, SQUAD_DEPTH: 0.55, SOLO_HALF: 0.34, TROOP_EXPONENT: 0.8,
    SLAM_EDGE: 0.4, WARN_MIN: 0.7, REACT_FAR: 0.45, SPAWN_AHEAD: 45, SLAM_OTHER: 0.1, FRAC_CAP: 0.95,
    DRUM_R: 2.5, DRUM_DMG_SEC: 1.5, DRUM_NEAR_FRAC: 0.03,
    DOOR_GUN_MUL: 0.5, DOOR_PIERCE_MUL: 1, DOOR_BLAST_MUL: 1.5,
    LUCKY_TRAP_FRAC: 0.3, LUCKY_SMALL_COINS: 10, LUCKY_SMALL_FRAC: 0.1, LUCKY_MID_FRAC: 0.3,
    LUCKY_BIG_FRAC_GROUP: 0.6, LUCKY_BIG_FRAC_SOLO: 0.4, SPIT_WARN: 1.0,
    // legacy geometry used by the ported units, not yet in the DIP-04 §2 table (returned to the design lead)
    FOE_HX: 0.8, BULLET_SPEED: 48, BULLET_HALF: 0.12, MUZZLE_FRAC: 0.4, RADIUS_CAP: 2.4, RECENT_SEC: 5,
    // boss walk / clash / charge (2026-12-11 사용자 확인, PR #261; core.js @ 750602fb L100, L5765~5794, roster.js L602)
    BOSS_TRACK: 0.6, BOSS_X_MAX: 2.5, BOSS_REACH_FRAC: 0.6, CLASH_FIRST: 0.3, CLASH_EVERY: 0.5, CLASH_FRAC: 0.12, CLASH_ADD: 1,
    CHARGE_MIN_DIST: 4, CHARGE_NEAR: 0.8, CHARGE_MISS_STUN: 0.4,
  });
  assert.ok(Object.isFrozen(K.ENGINE_RULES));
  assert.equal(K.TURN, K.ACCEL + 60);
  assert.equal(K.DT, DT);
  assert.equal(K.RECENT_TICKS, 300);
});

/* ---------------- U05-move ---------------- */
test("U05-move: hitHalf/touches/slamZone/squadBody geometry", () => {
  close(hitHalf(0.53), 0.34);                       // single soldier: drawn half width
  close(hitHalf(2.4), 2.4 - K.CONTACT_GRACE);       // big squad: grace inside the drawn radius
  assert.equal(touches(0, 0, 1, 1, 0.5, 0.5), true);
  assert.equal(touches(1.49, 0, 1, 1, 0.5, 0.5), true);
  assert.equal(touches(1.5, 0, 1, 1, 0.5, 0.5), false); // strict: ellipse boundary does not touch
  assert.equal(touches(1 + 0.6 * 0.5, 1 + 0.6 * 0.5, 1, 1, 0.5, 0.5), true);   // rounded corner 0.36+0.36 < 1
  assert.equal(touches(1 + 0.8 * 0.5, -(1 + 0.8 * 0.5), 1, 1, 0.5, 0.5), false);
  assert.deepEqual(slamZone(-1, 1, 2), [-1 - 0.8, 1 + 0.8]);
  const b = squadBody(25);
  close(b.R, radius(25, K.RADIUS_CAP)); close(b.hx, hitHalf(b.R)); close(b.hz, K.SQUAD_DEPTH * b.R);
  assert.equal(squadBody(100000).R, K.RADIUS_CAP);
});

test("U05-move: moveTime/moveTimeFrom/fairWarn closed forms", () => {
  const d1 = (K.VMAX * K.VMAX) / (2 * K.ACCEL);
  assert.equal(moveTime(0), 0);
  close(moveTime(d1), K.VMAX / K.ACCEL);
  close(moveTime(-d1), K.VMAX / K.ACCEL);
  close(moveTime(5), K.VMAX / K.ACCEL + (5 - d1) / K.VMAX);
  close(moveTimeFrom(3, 4), moveTime(3));           // already moving that way: no faster than from rest (conservative)
  close(moveTimeFrom(3, -4), 4 / K.TURN + moveTime(3 + 16 / (2 * K.TURN)));
  assert.equal(fairWarn(0, 3), 0);
  assert.equal(fairWarn(2, 3), K.WARN_MIN);          // within one lane
  close(fairWarn(5, 3), Math.max(K.WARN_MIN, moveTime(5) + K.REACT_FAR));
});

test("U05-move: axis input accelerates, clamps at VMAX, turns with TURN, stops with DECEL (DIP-04 §4-1)", () => {
  let s = { x: 0, vx: 0 };
  s = stepMove(s, { kind: "axis", value: 1 }, 4.4);
  close(s.vx, K.ACCEL * DT); close(s.x, K.ACCEL * DT * DT);
  for (let i = 0; i < 20; i++) s = stepMove(s, { kind: "axis", value: 1 }, 100);
  assert.equal(s.vx, K.VMAX);
  const turned = stepMove({ x: 0, vx: K.VMAX }, { kind: "axis", value: -1 }, 100);
  close(turned.vx, K.VMAX - K.TURN * DT);
  const half = stepMove({ x: 0, vx: K.VMAX }, { kind: "axis", value: 0.5 }, 100);   // slower target, same direction → DECEL
  close(half.vx, K.VMAX - K.DECEL * DT);
  let a = { x: 0, vx: 0 };
  for (let i = 0; i < 60; i++) a = stepMove(a, { kind: "axis", value: 0.5 }, 100);
  close(a.vx, 0.5 * K.VMAX);                        // analog axis: target speed a·VMAX
  let st = { x: 0, vx: 3 };
  st = stepMove(st, null, 100); close(st.vx, 3 - K.DECEL * DT);
  for (let i = 0; i < 5; i++) st = stepMove(st, { kind: "axis", value: 0 }, 100);
  assert.equal(st.vx, 0);                           // DECEL to exactly 0, never flips sign
  const over = stepMove({ x: 0, vx: 0 }, { kind: "axis", value: 7 }, 100);
  close(over.vx, K.ACCEL * DT);                     // axis clamped to ±1
  const bad = stepMove({ x: 1, vx: 0 }, { kind: "axis", value: Number.NaN }, 100);
  assert.deepEqual(bad, { x: 1, vx: 0 });           // non-finite input = no input
});

test("U05-move/BT02-b: x stops at ±edge; acceleration curve matches moveTime within ±1 tick", () => {
  let s = { x: 0, vx: 0 };
  for (let i = 0; i < 120; i++) s = stepMove(s, { kind: "axis", value: 1 }, 4.4);
  assert.deepEqual(s, { x: 4.4, vx: 0 });
  for (let i = 0; i < 120; i++) s = stepMove(s, { kind: "axis", value: -1 }, 4.4);
  assert.deepEqual(s, { x: -4.4, vx: 0 });
  for (const d of [0.3, 0.75625, 1, 3, 6, 8.8]) {
    let m = { x: 0, vx: 0 }, n = 0;
    while (m.x < d) { m = stepMove(m, { kind: "axis", value: 1 }, 100); n++; }
    const want = moveTime(d) * 60;
    assert.ok(Math.abs(n - want) <= 1, `d=${d}: ${n} ticks vs moveTime ${want.toFixed(2)}`);
  }
});

test("U05-move: target input approaches without overshoot and clamps the target to the edge", () => {
  for (const [x0, tx] of [[0, 2], [0, -3.3], [1, 1.05], [-4, 4]]) {
    let s = { x: x0, vx: 0 }, crossed = false;
    for (let i = 0; i < 240; i++) {
      s = stepMove(s, { kind: "target", x: tx }, 4.4);
      if ((tx - x0) * (s.x - tx) > 1e-12) crossed = true;
    }
    assert.equal(crossed, false, `overshoot ${x0}→${tx}`);
    assert.deepEqual(s, { x: tx, vx: 0 });
  }
  let e = { x: 0, vx: 0 };
  for (let i = 0; i < 240; i++) e = stepMove(e, { kind: "target", x: 99 }, 4.4);
  assert.deepEqual(e, { x: 4.4, vx: 0 });
  // moving away from the target: turns first (TURN), then approaches
  const t = stepMove({ x: 0, vx: -K.VMAX }, { kind: "target", x: 3 }, 4.4);
  close(t.vx, -K.VMAX + K.TURN * DT);
  const input = deepFreeze({ kind: "target", x: 1 }), state = deepFreeze({ x: 0, vx: 0 });
  stepMove(state, input, 4.4);                      // frozen inputs: pure (would throw on mutation)
});

test("U05-move: pickCell boundary goes to the left cell; cellSpan splits ±half evenly", () => {
  const w = (2 * 4.4) / 3, b1 = -4.4 + w;
  assert.equal(pickCell(0, 3, 4.4), 1);
  assert.equal(pickCell(b1, 3, 4.4), 0);
  assert.equal(pickCell(b1 + 1e-9, 3, 4.4), 1);
  assert.equal(pickCell(-99, 3, 4.4), 0);
  assert.equal(pickCell(99, 3, 4.4), 2);
  assert.equal(pickCell(0, 2, 4.4), 0);             // start position x=0 on a 2-cell boundary → left
  assert.equal(pickCell(0.001, 2, 4.4), 1);
  assert.equal(pickCell(3, 1, 4.4), 0);
  const [x0, x1] = cellSpan(1, 3, 4.4); close(x0, b1); close(x1, b1 + w);
  assert.deepEqual(cellSpan(0, 1, 4.4), [-4.4, 4.4]);
  assert.throws(() => pickCell(0, 4, 4.4));         // rows hold 1..3 cells (catalog RowSchema)
});

/* ---------------- U05-fire ---------------- */
test("U05-fire: squadDps = gun.damage · n^0.8 · fireMul · damageMul (DIP-04 §4)", () => {
  assert.equal(squadDps(0, 6, 1, 1), 0);
  close(squadDps(1, 6, 1, 1), 6);
  close(squadDps(32, 6, 1, 1), 96);                 // 32^0.8 = 16
  close(squadDps(32, 6, 1.5, 1.25), 180);
  assert.throws(() => squadDps(-1, 6, 1, 1));
  assert.throws(() => squadDps(1.5, 6, 1, 1));
});

test("U05-fire: cooldown volleys; fireRateMul divides the interval; one second of bullets sums to dps", () => {
  const count = (interval, mul, ticks) => {
    let cd = interval / mul, n = 0;   // steady state: one full period before the first volley
    for (let i = 0; i < ticks; i++) { const r = stepFire(cd, 10, interval, mul); cd = r.cooldown; n += r.volleys; }
    return n;
  };
  assert.equal(count(0.1, 1, 60), 10);
  assert.equal(count(0.1, 2, 60), 20);
  assert.equal(count(0.25, 1, 60), 4);
  // PR #261 P1-1 (user direction 2026-12-11: keep the legacy feel, guarantee termination): at most one volley
  // per tick. Legacy guns never fire faster than a tick (rifle ≤ 18 Hz, core.js @ 750602fb L817), so a
  // period shorter than a tick fires every tick and the leftover is dropped, not carried.
  assert.equal(count(0.01, 1, 60), 60);
  assert.equal(count(1 / 60, 1, 600), 600);
  const tiny = stepFire(0, 10, 1e-20, 1);           // no loop to spin: one volley, no debt
  assert.equal(tiny.volleys, 1); assert.ok(tiny.cooldown >= 0);
  assert.deepEqual(stepFire(tiny.cooldown, 10, 1e-20, 1).volleys, 1);
  assert.deepEqual(stepFire(0.05, 0, 0.1, 1), { cooldown: 0.05, volleys: 0 });   // no squad, no fire, no drift
  assert.throws(() => stepFire(0, 10, 0, 1));
  assert.throws(() => stepFire(0, 10, 0.1, 0));
  const v = volleyLayout(9, 0.5, 20, 1.2, 96, 0.1);
  assert.equal(v.xs.length, 5);                     // volleySize(9) = 2 + 3
  close(v.xs.reduce((a, b) => a + b, 0) / v.xs.length, 0.5);
  assert.ok(v.xs.every(x => x > 0.5 - 1.2 && x < 0.5 + 1.2));
  close(v.xs[1] - v.xs[0], (2 * 1.2) / 5);
  close(v.z, 20 + K.MUZZLE_FRAC * 1.2);
  close(v.dmg * v.xs.length * 10, 96);              // 10 volleys/s × volley damage = dps
});

test("U05-fire: pickBulletTarget picks the nearest overlapping target, first on ties, skipping already-hit ids", () => {
  const t = (id, lo, hi, zNear, zFar, key = zNear) => ({ id, lo, hi, zNear, zFar, key });
  const targets = [t(1, -1, 1, 10.5, 11.5), t(2, -1, 1, 10.2, 11.2), t(3, 2, 3, 10, 10), t(4, -1, 1, 10.2, 11)];
  assert.equal(pickBulletTarget(0, 10, 10.8, targets, []), 1);       // id 2 (index 1) nearest; tie with id 4 → first
  assert.equal(pickBulletTarget(0, 10, 10.8, targets, [2]), 3);      // pierce: id 2 already hit
  assert.equal(pickBulletTarget(2.5, 9.2, 10, targets, []), 2);      // thin target at z1 boundary is hit
  assert.equal(pickBulletTarget(2.5, 10, 10.8, targets, []), -1);    // z0 boundary excluded (already passed)
  assert.equal(pickBulletTarget(5, 0, 50, targets, []), -1);
  assert.equal(pickBulletTarget(0, 0, 1, [], []), -1);
});

/* ---------------- U05-enemy ---------------- */
const enemyCatalog = (behavior, params, extra = {}) => {
  const c = makeCatalog();
  c.enemies = [{ id: "e_x", tier: "basic", behavior, hp: 20, speed: 2, radius: 0.5, armor: 0, params, spriteId: null, source: src, ...extra }];
  c.encounters[0].spawns = [{ z: 40, enemyId: "e_x", count: 1, x: 0 }];
  return parseCatalog(c).enemies[0];
};

test("U05-enemy: V0 behaviors are walker/runner/brute only; their params are exactly ENEMY_PARAM_KEYS", () => {
  assert.deepEqual([...SUPPORTED_BEHAVIORS].sort(), ["brute", "runner", "walker"]);
  for (const b of SUPPORTED_BEHAVIORS) assert.equal(typeof stepEnemy[b], "function");
  for (const b of ["shield", "spitter", "bomber", "cart", "burner"]) assert.equal(stepEnemy[b], undefined);
  assert.throws(() => enemyCatalog("walker", { home: 1 }), /enemy params/);
});

test("U05-enemy: walker advances by speed·DT; homing only inside homeDist, never overshooting the squad x", () => {
  for (const behavior of ["walker", "runner", "brute"]) {
    const def = enemyCatalog(behavior, { home: 1.2, homeDist: 24 });
    const far = deepFreeze(createFoe(7, def, 3, 40));
    assert.deepEqual(far, { id: 7, enemyId: "e_x", x: 3, z: 40, hp: 20, maxHp: 20 });
    const a = stepEnemy[behavior](far, def, { squadX: 0, squadZ: 10 });
    close(a.foe.z, 40 - 2 * DT); assert.equal(a.foe.x, 3);           // dz 30 ≥ homeDist: straight
    assert.equal(a.squadLoss, 0); assert.deepEqual(a.spawned, []); assert.deepEqual(a.projectiles, []);
    const near = createFoe(8, def, 3, 30);
    const b = stepEnemy[behavior](near, def, { squadX: 0, squadZ: 10 });   // dz 20 < 24
    close(b.foe.x, 3 - 1.2 * DT);
    const almost = createFoe(9, def, 0.001, 30);
    assert.equal(stepEnemy[behavior](almost, def, { squadX: 0, squadZ: 10 }).foe.x, 0);
  }
});

test("U05-enemy: contact uses the FOE_HX ellipse vs squad body; cost = contactCost(hp); armor reduces damage", () => {
  const def = enemyCatalog("walker", { home: 0, homeDist: 0 }, { armor: 0.25 });
  const body = squadBody(9);
  const foe = createFoe(1, def, 0, 10 + body.hz + 0.49);   // foe ellipse: a = radius·FOE_HX = 0.4, b = radius = 0.5
  assert.equal(foeTouches(foe, def, 0, 10, body), true);
  assert.equal(foeTouches({ ...foe, z: 10 + body.hz + 0.51 }, def, 0, 10, body), false);
  assert.equal(foeTouches({ ...foe, x: body.hx + 0.39, z: 10 }, def, 0, 10, body), true);
  assert.equal(foeTouches({ ...foe, x: -(body.hx + 0.41), z: 10 }, def, 0, 10, body), false);
  assert.equal(contactLoss({ ...foe, hp: 20 }, 10), 2);
  assert.equal(contactLoss({ ...foe, hp: 21 }, 10), 3);
  assert.equal(contactLoss({ ...foe, hp: 0.5 }, 10), 1);
  const h = damageFoe(deepFreeze(foe), def, 10);
  close(h.dealt, 7.5); close(h.foe.hp, 12.5); assert.equal(h.killed, false);
  const k = damageFoe(h.foe, def, 100);
  assert.equal(k.killed, true); close(k.dealt, 12.5); assert.equal(k.foe.hp, 0);
});

/* ---------------- U05-boss ---------------- */
const bossDef = (phases, extra = {}) => {
  const c = makeCatalog();
  c.bosses = [{ id: "b_one", name: "Synthetic boss", hp: 100, radius: 1.5, hitHalfWidth: 1.2, walkSpeed: 1.3, phases, crownBreak: false, spriteId: null, source: src, ...extra }];
  return parseCatalog(c).bosses[0];
};
const seq = (...vals) => { let i = 0; const calls = { n: 0 }; return { calls, random: () => { calls.n++; return vals[i++ % vals.length]; } }; };
const run = (b, def, ctx, ticks, squadXAt = () => ctx.squadX) => {
  const events = [];
  for (let i = 0; i < ticks; i++) { const r = stepBoss(b, def, { vx: 0, squadZ: 0, count: 10, ...ctx, squadX: squadXAt(i) }); b = r.boss; events.push(...r.events.map(e => ({ ...e, tick: i + 1 }))); }
  return { boss: b, events };
};

test("U05-boss: init, phase selection by belowHpFrac and supported pattern set", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.8, width: 2, cost: 5, everySec: 2 }] },
    { belowHpFrac: 0.5, patterns: [{ kind: "summon", enemyId: "e_walk", count: 2, everySec: 3 }] }]);
  const b = initBoss(def, 0, 120);
  assert.deepEqual(b, { bossId: "b_one", x: 0, z: 120, hp: 100, maxHp: 100, phase: 0, timers: [2], attack: null, spits: [], clash: false, clashCd: 0, stunLeft: 0, shieldLeft: 0, shieldFrac: 0, crownBroken: false });
  assert.equal(bossPhaseIndex(def, 100, 100), 0);
  assert.equal(bossPhaseIndex(def, 51, 100), 0);
  assert.equal(bossPhaseIndex(def, 50, 100), 1);
  assert.equal(bossPhaseIndex(def, 1, 100), 1);
  const { boss, events } = run({ ...b, hp: 50 }, def, { squadX: 0, R: 1, edge: 4.4, random: () => 0.5 }, 1);
  assert.equal(boss.phase, 1); assert.deepEqual(boss.timers, [3 - DT]); assert.equal(boss.attack, null);
  assert.deepEqual(events.map(e => e.kind), ["phase"]);
  assert.deepEqual([...SUPPORTED_BOSS_PATTERNS].sort(), ["barrage", "charge", "shield", "slam", "summon"]);
  assert.deepEqual(unsupportedBossPatterns(bossDef([{ belowHpFrac: 1, patterns: [{ kind: "barrage", shots: 3, gapSec: 0.5, radius: 1.2, cost: 2, warnSec: 1, everySec: 3 }] }])), []);
});

test("U05-boss/BT04-a: slam warns after everySec, judges after warnSec; dodging the zone → no loss", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.8, width: 2, cost: 5, everySec: 2 }] }]);
  const r = seq(0.5);
  const ctx = { squadX: 0.3, R: 1, edge: 4.4, random: r.random };
  const stay = run(initBoss(def, 0, 120), def, ctx, 200);
  const warn = stay.events.filter(e => e.kind === "warn"), strike = stay.events.filter(e => e.kind === "strike");
  assert.deepEqual(warn.map(e => [e.tick, e.pattern]), [[120, "slam"]]);
  close(warn[0].x, 0.3);                            // targets the squad's x
  assert.equal(strike.length, 1); assert.equal(strike[0].tick, 168);   // 0.8 s = 48 ticks after the warn
  assert.equal(strike[0].hit, true); assert.equal(strike[0].loss, 5);
  close(strike[0].x0, 0.3 - 1); close(strike[0].x1, 0.3 + 1);
  assert.equal(r.calls.n, 1);                       // exactly one RNG call per slam warn
  const dodge = run(initBoss(def, 0, 120), def, { ...ctx, random: () => 0.5 }, 200, i => (i < 130 ? 0.3 : 0.3 + 1 + 0.4 + 0.01));
  const s2 = dodge.events.find(e => e.kind === "strike");
  assert.equal(s2.hit, false); assert.equal(s2.loss, 0);
  // timer restarts at everySec after the judgment
  const again = run(initBoss(def, 0, 120), def, { ...ctx, random: () => 0.5 }, 168 + 120);
  assert.equal(again.events.filter(e => e.kind === "warn").at(-1).tick, 168 + 120);
});

test("U05-boss: SLAM_OTHER roll aims away from the squad; charge uses hitHalfWidth; shield absorbs; summon spawns", () => {
  const slam = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.7, width: 2, cost: 5, everySec: 1 }] }]);
  const other = run(initBoss(slam, 0, 100), slam, { squadX: 1, R: 1, edge: 4.4, random: () => K.SLAM_OTHER - 0.01 }, 120);
  const w = other.events.find(e => e.kind === "warn"), s = other.events.find(e => e.kind === "strike");
  close(w.x, 1 - (2 + K.SLAM_EDGE * 1));            // offset width + SLAM_EDGE·R toward the centre side
  assert.equal(s.hit, false);
  const charge = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 1 }] }]);
  const c = run(initBoss(charge, 0, 100), charge, { squadX: -2, squadZ: 90, R: 1, edge: 4.4, random: () => 0 }, 140);
  const cs = c.events.find(e => e.kind === "strike");
  close(cs.x0, -2 - 1.2); close(cs.x1, -2 + 1.2); assert.equal(cs.hit, true); assert.equal(cs.loss, 4);
  const shield = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "shield", absorbFrac: 0.75, durationSec: 1, everySec: 2 }] }]);
  const sh = run(initBoss(shield, 0, 100), shield, { squadX: 0, R: 1, edge: 4.4, random: () => 0 }, 120);
  assert.deepEqual(sh.events.map(e => [e.kind, e.tick]), [["shield", 120]]);   // no warnSec: starts when the timer fires
  close(damageBoss(sh.boss, 40).dealt, 10);
  const mid = run(sh.boss, shield, { squadX: 0, R: 1, edge: 4.4, random: () => 0 }, 59).boss;
  close(damageBoss(mid, 40).dealt, 10);             // still shielded on the 59th tick after the start
  const after = run(mid, shield, { squadX: 0, R: 1, edge: 4.4, random: () => 0 }, 1).boss;   // 60 ticks = durationSec
  assert.equal(after.shieldLeft, 0);
  close(damageBoss(after, 40).dealt, 40);
  const summon = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "summon", enemyId: "e_walk", count: 3, everySec: 0.5 }] }], { walkSpeed: 0 });
  const r = seq(0, 0.5, 0.999);
  const sm = run(initBoss(summon, 0, 100), summon, { squadX: 0, R: 1, edge: 4.4, random: r.random }, 30);
  const ev = sm.events.filter(e => e.kind === "summon");
  assert.equal(ev.length, 1); assert.equal(ev[0].enemyId, "e_walk"); close(ev[0].z, 100 - 1.5);
  close(ev[0].xs[0], -4.4); close(ev[0].xs[1], 0); close(ev[0].xs[2], -4.4 + 8.8 * 0.999);
  assert.equal(r.calls.n, 3);
});

// PR #261 (user direction 2026-12-11: keep the legacy feel, fair hit judgment)
test("U05-boss PR #261: one attack at a time (legacy busy, core.js @ 750602fb L5815); summon/shield are not held", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [
    { kind: "slam", warnSec: 0.7, width: 2, cost: 5, everySec: 1 },
    { kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 1 },
    { kind: "summon", enemyId: "e_walk", count: 1, everySec: 1.2 }] }], { walkSpeed: 0 });
  const { events } = run(initBoss(def, 0, 120), def, { squadX: 0, squadZ: 100, R: 1, edge: 4.4, random: () => 0.5 }, 210);
  const at = (k) => events.filter(e => e.kind === k).map(e => [e.tick, e.pattern ?? e.enemyId]);
  assert.deepEqual(at("warn"), [[60, "slam"], [103, "charge"]]);     // charge waits while the slam is shown, starts the tick after
  // charge: warning ends at 145, the dash runs 18.55 m at 20 m/s from the next tick and is judged on arrival
  assert.deepEqual(at("strike"), [[102, "slam"], [201, "charge"]]);
  assert.deepEqual(at("summon"), [[72, "e_walk"], [144, "e_walk"]]);   // not held by an attack (legacy summonCd runs on its own)
  assert.deepEqual(at("clash").map(e => e[0]), [202]);                // the hit charge leaves the boss at the squad
});

test("U05-boss PR #261: warning time is at least slamFairWarn (legacy L166, L5842~5844); a squad that reacts at once escapes", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.1, width: 2, cost: 5, everySec: 1 }] }]);
  // standing at x −3.5 next to the left edge (−4.4): the left exit is closed, the right exit is 1.41 m away
  const first = (ctx) => {
    let b = initBoss(def, 0, 100), warnTick = 0;
    for (let i = 1; i <= 200; i++) {
      const r = stepBoss(b, def, ctx); b = r.boss;
      for (const e of r.events) { if (e.kind === "warn") warnTick = i; if (e.kind === "strike") return { warnTick, strikeTick: i, e }; }
    }
    throw new Error("no strike");
  };
  const still = first({ squadX: -3.5, vx: 0, squadZ: 0, count: 10, R: 1, edge: 4.4, random: () => 0.5 });
  const wantStill = Math.max(0.1, slamFairWarn(-3.5, 0, 1, -4.5, -2.5, 2, 4.4));
  close(wantStill, K.WARN_MIN);                     // neighbour dodge: WARN_MIN, not the data's 0.1 s
  assert.equal(still.strikeTick - still.warnTick, Math.ceil(wantStill / DT - 1e-9));
  const away = first({ squadX: -3.5, vx: -K.VMAX, squadZ: 0, count: 10, R: 1, edge: 4.4, random: () => 0.5 });
  const wantAway = slamFairWarn(-3.5, -K.VMAX, 1, -4.5, -2.5, 2, 4.4);
  close(wantAway, K.WARN_MIN + K.VMAX / K.TURN);    // moving the wrong way adds the turn-around time
  assert.equal(away.strikeTick - away.warnTick, Math.ceil(wantAway / DT - 1e-9));
  assert.ok(wantAway > wantStill);
  // end to end: start dodging right on the warn tick from full speed the wrong way → not hit
  let b = initBoss(def, 0, 100), m = { x: -3.5, vx: -K.VMAX }, hit = null, warned = false;
  for (let i = 1; i <= 200 && hit === null; i++) {
    if (warned) m = stepMove(m, { kind: "axis", value: 1 }, 4.4);
    const r = stepBoss(b, def, { squadX: m.x, vx: m.vx, squadZ: 0, count: 10, R: 1, edge: 4.4, random: () => 0.5 }); b = r.boss;
    for (const e of r.events) { if (e.kind === "warn") warned = true; if (e.kind === "strike") hit = e.hit; }
  }
  assert.equal(hit, false);
  // both exits closed (zone covers the road): WARN_MIN, the hit stands
  close(slamFairWarn(0, 0, 1, -5, 5, 10, 4.4), K.WARN_MIN);
});

test("U05-boss PR #261: a warning already shown survives a phase change and is judged as shown (legacy enrage keeps b.slam)", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.8, width: 2, cost: 5, everySec: 1 }] },
    { belowHpFrac: 0.5, patterns: [{ kind: "summon", enemyId: "e_walk", count: 1, everySec: 3 }] }]);
  const ctx = { squadX: 0.3, vx: 0, R: 1, edge: 4.4, random: () => 0.5 };
  let b = run(initBoss(def, 0, 100), def, ctx, 60).boss;
  assert.equal(b.attack?.kind, "slam");
  const after = run({ ...b, hp: 50 }, def, ctx, 60);
  assert.equal(after.events[0].kind, "phase");
  const s = after.events.find(e => e.kind === "strike");
  assert.ok(s); assert.equal(s.tick, 48); assert.equal(s.pattern, "slam");
  assert.equal(s.hit, true); assert.equal(s.loss, 5); close(s.x0, 0.3 - 1); close(s.x1, 0.3 + 1);
  assert.deepEqual(after.boss.timers.length, 1);   // the new phase's own timers
});

test("U05-boss PR #261 (사용자 확인 2026-12-11): the boss walks to the squad, tracks its x, then clashes (legacy L5763~5794)", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [] }]);           // walkSpeed 1.3, radius 1.5
  const ctx = { squadX: 2, squadZ: 100, R: 1, count: 10, edge: 4.4, random: () => 0 };
  const reach = 100 + K.SQUAD_DEPTH * 1 + K.BOSS_REACH_FRAC * 1.5;   // 101.45
  const a = run(initBoss(def, 0, 120), def, ctx, 60).boss;
  close(a.z, 120 - 1.3); close(a.x, K.BOSS_TRACK);                    // 1 s: walked 1.3 m, moved 0.6 m toward the squad x
  const far = run(initBoss(def, 0, 120), def, { ...ctx, squadX: 4 }, 900);
  assert.equal(far.boss.x, K.BOSS_X_MAX);                             // tracking stops at ±2.5
  const clash = far.events.filter(e => e.kind === "clash");
  // walks onto reach, clashes the next tick (legacy: the walk branch and the clash branch are exclusive)
  assert.equal(clash.length, 1); assert.equal(clash[0].tick, Math.ceil((120 - reach) / (1.3 * DT)) + 1);
  close(far.boss.z, reach); assert.equal(far.boss.clash, true);
  const stomps = far.events.filter(e => e.kind === "stomp");
  assert.deepEqual(stomps.map(e => e.tick), [clash[0].tick + 17]);   // first stomp CLASH_FIRST 0.3 s after the clash starts
  assert.equal(stomps[0].loss, Math.ceil(K.CLASH_FRAC * 10) + K.CLASH_ADD);
  const more = run(far.boss, def, ctx, 60).events.filter(e => e.kind === "stomp").map(e => e.tick);
  const next = stomps[0].tick + 30 - 900;
  assert.deepEqual(more, [next, next + 30]);                          // then every CLASH_EVERY 0.5 s
  // clashed: patterns are frozen
  const sm = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "summon", enemyId: "e_walk", count: 1, everySec: 1 }] }]);
  const near = run(initBoss(sm, 0, 102), sm, ctx, 200);
  assert.equal(near.events.find(e => e.kind === "clash").tick, 27);
  assert.equal(near.events.filter(e => e.kind === "summon").length, 0);
  // walkSpeed 0: stays where it is
  const still = bossDef([{ belowHpFrac: 1, patterns: [] }], { walkSpeed: 0 });
  const st = run(initBoss(still, 0, 120), still, ctx, 1000);
  assert.equal(st.boss.z, 120); assert.equal(st.events.filter(e => e.kind === "clash").length, 0);
});

test("U05-boss PR #261 (사용자 확인 2026-12-11): charge dashes at speed after the warning and is judged on arrival (legacy L5593~5611)", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 1 }] }], { walkSpeed: 0 });
  const ctx = { squadX: 0, squadZ: 100, R: 1, count: 10, edge: 4.4, random: () => 0 };
  const reach = 100 + K.SQUAD_DEPTH + K.BOSS_REACH_FRAC * 1.5;
  const hit = run(initBoss(def, 0, 110), def, ctx, 140);
  const ev = (r, k) => r.events.filter(e => e.kind === k);
  assert.deepEqual(ev(hit, "warn").map(e => e.tick), [60]);
  const s1 = ev(hit, "strike");
  assert.equal(s1.length, 1); assert.equal(s1[0].tick, 102 + Math.ceil((110 - reach) / (20 * DT)));
  assert.equal(s1[0].hit, true); assert.equal(s1[0].loss, 4);
  assert.equal(ev(hit, "clash")[0].tick, s1[0].tick + 1);             // hit: the boss stays at the squad and clashes
  // dodged after the warning: miss → the boss stops CHARGE_NEAR in front and is stunned CHARGE_MISS_STUN
  const miss = run(initBoss(def, 0, 110), def, ctx, 200, i => (i < 102 ? 0 : 3.5));
  const s2 = ev(miss, "strike")[0];
  assert.equal(s2.hit, false); assert.equal(s2.loss, 0);
  let b = run(initBoss(def, 0, 110), def, ctx, s2.tick, i => (i < 102 ? 0 : 3.5)).boss;
  close(b.z, reach + K.CHARGE_NEAR); close(b.stunLeft, K.CHARGE_MISS_STUN);
  const during = run(b, def, { ...ctx, squadX: 3.5 }, 23);
  assert.equal(during.events.length, 0); close(during.boss.z, reach + K.CHARGE_NEAR);
  // too close to charge (≤ CHARGE_MIN_DIST): never starts
  const close4 = run(initBoss(def, 0, reach + 4), def, ctx, 200);
  assert.equal(ev(close4, "warn").length, 0);
  // walking boss after a miss: walks again once the stun ends and clashes
  const walker = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 1 }] }]);
  const w = run(initBoss(walker, 0, 110), walker, ctx, 900, i => (i < 102 ? 0 : 3.5));
  const ws = ev(w, "strike")[0], wc = ev(w, "clash")[0];
  assert.equal(ws.hit, false); assert.ok(wc.tick > ws.tick + 24);
});

test("U05-boss PR #261 ⑦ P1-3 (DIP-04 §5·§8): the charge warning zone counts down to the judging tick through warning and dash, with no jump", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 1 }] }], { walkSpeed: 0 });
  const ctx = { squadX: 0, vx: 0, squadZ: 100, R: 1, count: 10, edge: 4.4, random: () => 0 };
  let b = initBoss(def, 0, 110);
  const left = [];                                   // [tick, leftSec] after each tick while the charge is shown
  let strike = -1;
  for (let t = 1; t <= 200 && strike < 0; t++) {
    const r = stepBoss(b, def, ctx); b = r.boss;
    if (r.events.some(e => e.kind === "strike")) strike = t;
    else if (b.attack?.kind === "charge") left.push([t, bossView(b, def, 100, 1, 4.4).warnZones[0].leftSec]);
  }
  assert.equal(left[0][0], 60); assert.ok(strike > 102);                  // warning from 60, warning ends 102, dash after
  const stage = (t) => (t < 102 ? "warn" : "dash");
  for (const [t, sec] of left) {
    // seconds to the judging tick, within the one-tick rounding of the last dash step
    assert.ok(sec <= (strike - t) * DT + 1e-9 && sec > (strike - t - 1) * DT - 1e-9, `${stage(t)} tick ${t}: ${sec} vs ${(strike - t) * DT}`);
  }
  for (let i = 1; i < left.length; i++) close(left[i - 1][1] - left[i][1], DT);   // steady 1/60 s per tick across warn → dash
});

test("U05-boss PR #268 ⑦ P1-5 (DIP-04 §5 회피 가능성): bossNoExit lists slam/charge/barrage whose hit width leaves no exit inside ±edge", () => {
  const def = bossDef([
    { belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.8, width: 7, cost: 5, everySec: 2 }, { kind: "shield", absorbFrac: 0.5, durationSec: 2, everySec: 4 }] },
    { belowHpFrac: 0.5, patterns: [{ kind: "barrage", shots: 3, gapSec: 0.7, radius: 3, cost: 2, warnSec: 1.2, everySec: 4 },
      { kind: "charge", warnSec: 0.7, speed: 20, cost: 4, everySec: 3 }] }], { hitHalfWidth: 1.5 });
  const R = K.RADIUS_CAP, H = hitHalf(R);
  assert.deepEqual(bossNoExit(def, 4.4, R).map(p => [p.phase, p.index, p.kind]), [[0, 0, "slam"], [1, 0, "barrage"]]);
  const w = Object.fromEntries(bossNoExit(def, 4.4, R).map(p => [p.kind, p.width]));
  close(w.slam, 7 + 2 * K.SLAM_EDGE * R); close(w.barrage, 2 * (3 + H));
  // boundary: W + 2·0.01 ≤ 2·edge passes (slam W = 8.78 at edge 4.4)
  const edgeW = bossDef([{ belowHpFrac: 1, patterns: [{ kind: "slam", warnSec: 0.8, width: 8.78 - 2 * K.SLAM_EDGE * R, cost: 5, everySec: 2 }] }]);
  assert.deepEqual(bossNoExit(edgeW, 4.4, R), []);
  assert.equal(bossNoExit(edgeW, 4.39, R).length, 1);
  // every width that passes keeps one exit for any target x on the road: rangeFairWarn never returns the closed-exits fallback
  for (let ax = -4.4; ax <= 4.4 + 1e-9; ax += 0.1) {
    const half = (8.78 - 2 * K.SLAM_EDGE * R) / 2, [a, bb] = slamZone(ax - half, ax + half, R);
    assert.ok((a - 0.01 >= -4.4 - 1e-9) || (bb + 0.01 <= 4.4 + 1e-9), `x ${ax}`);
  }
});

test("U05-boss PR #261 (사용자 확인 2026-12-11): barrage throws shots at the squad x every gapSec, each lands warnSec later (legacy L5560~5572, L4581)", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [
    { kind: "barrage", shots: 3, gapSec: 0.5, radius: 1.2, cost: 2, warnSec: 1.2, everySec: 1 },
    { kind: "slam", warnSec: 0.7, width: 2, cost: 5, everySec: 1.5 }] }], { walkSpeed: 0 });
  const ctx = { squadX: 0, squadZ: 100, R: 1, count: 10, edge: 4.4, random: () => 0.5 };
  const stay = run(initBoss({ ...def }, 0, 120), def, ctx, 200);
  const ev = (r, k) => r.events.filter(e => e.kind === k);
  assert.deepEqual(ev(stay, "warn").filter(e => e.pattern === "barrage").map(e => e.tick), [61, 91, 121]);
  const st = ev(stay, "strike").filter(e => e.pattern === "barrage");
  assert.deepEqual(st.map(e => [e.tick, e.hit, e.loss]), [[133, true, 2], [163, true, 2], [193, true, 2]]);
  // the slam (due at 90) waits until the volley is done and every shot has landed (193), then starts the tick after
  assert.deepEqual(ev(stay, "warn").filter(e => e.pattern === "slam").map(e => e.tick), [194]);
  // each shot aims where the squad is when thrown: leaving after the first throw dodges only the first
  const moved = run(initBoss(def, 0, 120), def, ctx, 200, i => (i < 61 ? 0 : 4));
  assert.deepEqual(ev(moved, "strike").filter(e => e.pattern === "barrage").map(e => e.hit), [false, true, true]);
  // hit range: squad body (±hitHalf) overlaps the shot (±radius)
  const H = hitHalf(1);
  const edgeIn = run(initBoss(def, 0, 120), def, ctx, 134, i => (i < 61 ? 0 : 1.2 + H - 0.01));
  assert.equal(ev(edgeIn, "strike")[0].hit, true);
  const edgeOut = run(initBoss(def, 0, 120), def, ctx, 134, i => (i < 61 ? 0 : 1.2 + H + 0.01));
  assert.equal(ev(edgeOut, "strike")[0].hit, false);
});

test("U05-boss PR #261 (사용자 확인 2026-12-11): screen view — warning zones clipped to the road, shield, action", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [
    { kind: "barrage", shots: 2, gapSec: 0.5, radius: 1.2, cost: 2, warnSec: 1.2, everySec: 1 },
    { kind: "shield", absorbFrac: 0.5, durationSec: 2, everySec: 1 }] }]);
  const ctx = { squadX: 4, squadZ: 100, R: 1, count: 10, edge: 4.4, random: () => 0.5 };
  const b = run(initBoss(def, 0, 120), def, ctx, 91).boss;          // shots thrown at 61 and 91
  const v = bossView(b, def, 100, 1, 4.4);
  const [lo, hi] = spitRange(4, 1.2, 1);
  assert.deepEqual(v.warnZones.map(z => [z.x0, z.x1]), [[lo, 4.4], [lo, 4.4]]);   // clipped to +edge
  close(v.warnZones[0].leftSec, 1.2 - 30 * DT); close(v.warnZones[1].leftSec, 1.2);
  assert.ok(hi > 4.4);
  assert.deepEqual(v.shield, { leftSec: b.shieldLeft, absorbFrac: 0.5 }); assert.ok(b.shieldLeft > 0);
  assert.equal(v.action, "walk");
  assert.equal(bossView({ ...b, stunLeft: 0.2 }, def, 100, 1, 4.4).action, "stun");
  assert.equal(bossView({ ...b, clash: true }, def, 100, 1, 4.4).action, "clash");
  assert.equal(bossView({ ...b, z: bossReach(def, 100, 1) }, def, 100, 1, 4.4).action, "hold");
});

test("U05-boss: damage never goes below 0; crown break fires once at ≤ 50 %; stepBoss is pure", () => {
  const def = bossDef([{ belowHpFrac: 1, patterns: [] }], { crownBreak: true });
  const b0 = deepFreeze(initBoss(def, 0, 100));
  const d = damageBoss(b0, 49);
  assert.equal(d.boss.hp, 51); assert.equal(d.dealt, 49);
  assert.equal(run(d.boss, def, { squadX: 0, R: 1, edge: 4.4, random: () => 0 }, 3).events.length, 0);
  const h = damageBoss(d.boss, 1).boss;
  const e = run(h, def, { squadX: 0, R: 1, edge: 4.4, random: () => 0 }, 3);
  assert.deepEqual(e.events.map(x => x.kind), ["crown-break"]);
  const k = damageBoss(h, 500);
  assert.equal(k.boss.hp, 0); assert.equal(k.dealt, 50);
  const noCrown = bossDef([{ belowHpFrac: 1, patterns: [] }]);
  assert.equal(run({ ...initBoss(noCrown, 0, 100), hp: 10 }, noCrown, { squadX: 0, R: 1, edge: 4.4, random: () => 0 }, 2).events.length, 0);
});

/* ---------------- U05-kit ---------------- */
const loadout = (over = {}) => ({
  leader: { actorId: "hero", kitId: "k_hero", level: 1, rank: 1,
    passive: [{ kind: "damage-mul", value: 1.1, includeGateFire: false }],
    active: { cooldownSec: 2, durationSec: 1, effects: [{ kind: "damage-mul", value: 1.5, includeGateFire: true }, { kind: "gate-add-mul", value: 1.2 }] } },
  supports: [{ actorId: "ally", kitId: "k_ally", level: 1, rank: 1, passive: [{ kind: "gate-add-mul", value: 1.25 }] }],
  gun: { gunId: "g", level: 1, damage: 6, intervalSec: 0.1, rangeM: 30, pierce: 0 },
  ammo: { ammoId: "a", effectMul: 1 }, startTroops: 10, fireMul: 1, supplyMul: 1, coinGainPct: 0, specials: [], ...over,
});

test("U05-kit: effect sources (leader passive + support passives + active while on) and mul composition", () => {
  const l = loadout();
  assert.deepEqual(activeEffects(l, false).map(e => e.kind), ["damage-mul", "gate-add-mul"]);
  assert.deepEqual(activeEffects(l, true).map(e => e.kind), ["damage-mul", "gate-add-mul", "damage-mul", "gate-add-mul"]);
  close(damageMul(activeEffects(l, false), "bullet"), 1.1);
  close(damageMul(activeEffects(l, true), "bullet"), 1.65);
  close(damageMul(activeEffects(l, true), "gate-fire"), 1.5);   // includeGateFire only
  close(damageMul([], "bullet"), 1);
  close(gateAddMul(activeEffects(l, true)), 1.5);
  assert.deepEqual(activeEffects(loadout({ leader: null }), true).map(e => e.kind), ["gate-add-mul"]);
  close(composeMul([1.2, 1.5]), 1.8); assert.equal(composeMul([]), 1);
  close(composeFrac([0.3, 0.4]), 0.7); assert.equal(composeFrac([0.6, 0.6]), K.FRAC_CAP); assert.equal(composeFrac([]), 0);
});

test("U05-kit: gate-add-mul multiplies positive add values (ceil, float-safe) and nothing else", () => {
  const fx = (v) => [{ kind: "gate-add-mul", value: v }];
  assert.equal(applyGateKit("add", 5, fx(1.2)), 6);              // 5×1.2 = 6.000000000000001 must stay 6
  assert.equal(applyGateKit("add", 5, fx(1.25)), 7);             // 6.25 → 7
  assert.equal(applyGateKit("add", 10, fx(1.4)), 14);
  assert.equal(applyGateKit("add", 0, fx(2)), 0);
  assert.equal(applyGateKit("add", -5, fx(2)), -5);
  assert.equal(applyGateKit("mul", 2, fx(2)), 2);
  assert.equal(applyGateKit("div", 2, fx(2)), 2);
  assert.equal(applyGateKit("add", 5, []), 5);
  assert.deepEqual([...SUPPORTED_KIT_KINDS].sort(), ["damage-mul", "gate-add-mul"]);
  assert.deepEqual(unsupportedKitKinds(loadout()), []);
  const heal = loadout({ supports: [{ actorId: "ally", kitId: "k", level: 1, rank: 1, passive: [{ kind: "heal-recent", frac: 0.3 }] }] });
  assert.deepEqual(unsupportedKitKinds(heal), ["heal-recent"]);
});

test("U05-kit/BT03-a: skill charges over cooldownSec, ignores early presses, casts once, runs durationSec", () => {
  const active = { cooldownSec: 2, durationSec: 1 };
  let s = deepFreeze({ charge: 0, activeLeft: 0, uses: 0 }), casts = [], ready = [], ended = [];
  for (let t = 1; t <= 299; t++) {
    const r = stepSkill(s, active, true);
    s = r.skill;
    if (r.cast) casts.push(t); if (r.ready) ready.push(t); if (r.ended) ended.push(t);
  }
  // 2 s charge; the effect ends on tick 180 and recharging starts in that same tick (DIP-04 §4-9 order)
  assert.deepEqual(ready, [120, 299]);
  assert.deepEqual(casts, [120, 299]);
  assert.deepEqual(ended, [180]);
  assert.equal(s.uses, 2); assert.equal(s.charge, 0); assert.equal(s.activeLeft, 1);
  let idle = { charge: 0, activeLeft: 0, uses: 0 };
  for (let t = 1; t <= 200; t++) idle = stepSkill(idle, active, false).skill;
  assert.deepEqual(idle, { charge: 1, activeLeft: 0, uses: 0 });   // full charge waits for input
  const none = stepSkill(idle, null, true);
  assert.deepEqual(none, { skill: idle, cast: false, ended: false, ready: false });
  assert.throws(() => stepSkill(idle, { cooldownSec: 0, durationSec: 1 }, true));
});

/* ---------------- U05-stars ---------------- */
test("U05-stars: thresholds max(2|3, round(par·frac)); win 1..3 by remaining; loss/aborted 0 (DIP-02 §4.3)", () => {
  assert.deepEqual(starThresholds(30, 0.55, 0.9), { two: 17, three: 27 });
  assert.deepEqual(starThresholds(2, 0.5, 0.9), { two: 2, three: 3 });
  assert.deepEqual(starThresholds(10, 0.25, 0.25), { two: 3, three: 3 });   // round(2.5) = 3 (half up)
  const s = (outcome, n) => starsFor(outcome, n, 30, 0.55, 0.9);
  assert.equal(s("win", 999), 3); assert.equal(s("win", 27), 3); assert.equal(s("win", 26), 2);
  assert.equal(s("win", 17), 2); assert.equal(s("win", 16), 1); assert.equal(s("win", 1), 1);
  assert.equal(s("loss", 999), 0); assert.equal(s("aborted", 999), 0);
  assert.throws(() => s("win", -1));
  assert.throws(() => starThresholds(0, 0.5, 0.9));
  assert.throws(() => starThresholds(30, 0.9, 0.5));
});
