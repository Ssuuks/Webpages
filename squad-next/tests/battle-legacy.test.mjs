// V0-05 legacy case reproduction (PR #261 [테스트] 재판정 5595e46 지시).
// Source: issue #267 "BR-C V0 레거시 증거" — input/output values the prep session obtained by calling a copy of
// squad/assets/core.js @ 750602fb outside the repo. They are comparison evidence (issue §6-4: not the new
// product's acceptance criteria): where the new contract deliberately differs, the case states the new value
// and the reason. Legacy globals become explicit arguments (RCAP → cap, NCAP → cap, WEAPON[tier]·6 → gun.damage,
// 1+0.05·fireLv → fireMul, SOLDIER_HP → soldierHp). Data values (WEAPON, starGoals fractions, soldier hp) below are
// test inputs taken from the issue, not product data.
import test from "node:test";
import assert from "node:assert/strict";
import { radius, applyGate, contactCost } from "../src/battle/common/math.ts";
import { hitHalf, touches, moveTime, moveTimeFrom, fairWarn } from "../src/battle/common/move.ts";
import { squadDps } from "../src/battle/common/fire.ts";
import { starThresholds, starsFor } from "../src/battle/common/stars.ts";
import * as K from "../src/battle/common/constants.ts";

// same formula, possibly a different multiplication order → allow a few ulps, not a tolerance band
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);

const LEGACY_CAP = 2.4;      // issue #267 §2.2 R_MAX (RCAP outside narrow boards)
const LEGACY_NCAP = 9999;    // issue #267 §1 MAX_N
const LEGACY_HP = 10;        // issue #267 §1 SOLDIER_HP
const WEAPON = [1, 1.35, 1.7, 2.1, 2.5, 2.8, 3.1, 3.4, 3.7, 4]; // issue #267 §1 (test input only)

test("#267 §2.1 dps(n, tier, fireLv) = squadDps(n, 6·WEAPON[tier], 1+0.05·fireLv, 1)", () => {
  const cases = [
    [1, 0, 0, 6],
    [4, 0, 0, 18.18859879812478],
    [12, 0, 0, 43.80223261631082],
    [12, 0, 1, 45.99234424712636],
    [100, 0, 0, 238.86430233209842],
    [100, 3, 5, 627.0187936217584],
  ];
  for (const [n, tier, fireLv, out] of cases) close(squadDps(n, 6 * WEAPON[tier], 1 + 0.05 * fireLv, 1), out);
  assert.equal(squadDps(0, 6, 1, 1), 0);                    // legacy n ≤ 0 → 0
  assert.throws(() => squadDps(-3, 6, 1, 1), RangeError);   // new: a negative troop count is a caller bug (legacy 0)
  // legacy clamps tier 99 → WEAPON[9]; the new loadout carries the resolved gun.damage, so no clamp exists here
  close(squadDps(12, 6 * WEAPON[9], 1, 1), 175.20893046524327); // issue prints 175.2089… (= 4 × the n=12 case)
});

test("#267 §2.2 radius(n) with the legacy cap and hitHalf(R)", () => {
  const cases = [
    [1, 0.53, 0.34],
    [3, 0.6617691453623978, 0.5376537180435967],
    [12, 0.9735382907247957, 0.8535382907247957],
    [100, 2.15, 2.03],
    [9999, 2.4, 2.28],
  ];
  for (const [n, R, hx] of cases) {
    close(radius(n, LEGACY_CAP), R);
    close(hitHalf(radius(n, LEGACY_CAP)), hx);
  }
  assert.equal(K.RADIUS_CAP, LEGACY_CAP);
});

test("#267 §2.3 touches(dx, dz, hx, hz, a, b)", () => {
  const cases = [
    [0, 0, 1, 1, 0.4, 0.4, true],
    [1.39, 0, 1, 1, 0.4, 0.4, true],
    [1.4, 0, 1, 1, 0.4, 0.4, true],   // float: (1.4 − 1)/0.4 < 1 — same expression as legacy, same result
    [2, 0, 1, 1, 0.4, 0.4, false],
    [1, 1.5, 1, 1, 0.4, 0.4, false],
    [1.2, 1.2, 1, 1, 0.4, 0.4, true], // rounded corner
  ];
  for (const [dx, dz, hx, hz, a, b, out] of cases) assert.equal(touches(dx, dz, hx, hz, a, b), out, `${dx},${dz}`);
});

test("#267 §2.4 moveTime(d), fairWarn(d, 3.3), moveTimeFrom(d, vx)", () => {
  const cases = [
    [0, 0, 0],
    [0.5, 0.11180339887498948, 0.7],
    [1, 0.15965909090909092, 0.7],
    [3.3, 0.36875, 0.7],
    [6.6, 0.66875, 1.11875],
    [10, 0.977840909090909, 1.427840909090909],
  ];
  for (const [d, mt, fw] of cases) { close(moveTime(d), mt); close(fairWarn(d, 3.3), fw); }
  close(moveTimeFrom(3, -5), 0.3853084415584416);
  close(moveTimeFrom(3, 5), 0.34147727272727274);
  close(moveTimeFrom(3, 0), 0.34147727272727274);
  close(moveTimeFrom(-3, 5), 0.3853084415584416);
});

test("#267 §2.5 applyOp(n, op, v, NCAP) = applyGate(n, gate, cap); contactCost(hp)", () => {
  const g = (kind, value) => ({ kind, value });
  assert.equal(applyGate(12, g("add", 5), LEGACY_NCAP), 17);
  assert.equal(applyGate(12, g("mul", 2), LEGACY_NCAP), 24);
  assert.equal(applyGate(12, g("div", 5), LEGACY_NCAP), 3);     // ceil (설계 총괄 승인 2026-12-11, 제안 B)
  assert.equal(applyGate(1, g("div", 3), LEGACY_NCAP), 1);
  assert.equal(applyGate(9990, g("mul", 2), LEGACY_NCAP), 9999);
  // legacy returns −8 and leaves the wipe-out to the caller; the new gate floors at 0 (terminal squad), same outcome
  assert.equal(applyGate(12, g("add", -20), LEGACY_NCAP), 0);
  for (const [hp, out] of [[0.5, 1], [1, 1], [10, 1], [11, 2], [95, 10]]) assert.equal(contactCost(hp, LEGACY_HP), out);
});

test("#267 §2.6 starGoals / starsFor (two 0.55, three 0.9; cycle 2 three 0.95)", () => {
  assert.deepEqual(starThresholds(114, 0.55, 0.9), { two: 63, three: 103 });
  assert.deepEqual(starThresholds(164, 0.55, 0.9), { two: 90, three: 148 });
  assert.deepEqual(starThresholds(10, 0.55, 0.9), { two: 6, three: 9 });
  assert.deepEqual(starThresholds(1, 0.55, 0.9), { two: 2, three: 3 });
  assert.deepEqual(starThresholds(114, 0.55, 0.95), { two: 63, three: 108 });
  const cases = [
    [114, 114, "win", 0.9, 3], [114, 103, "win", 0.9, 3], [114, 102, "win", 0.9, 2], [114, 63, "win", 0.9, 2],
    [114, 62, "win", 0.9, 1], [114, 200, "loss", 0.9, 0], [164, 148, "win", 0.9, 3], [164, 90, "win", 0.9, 2],
    [10, 5, "win", 0.9, 1], [1, 1, "win", 0.9, 1], [114, 109, "win", 0.95, 3],
  ];
  for (const [par, n, outcome, three, out] of cases) assert.equal(starsFor(outcome, n, par, 0.55, three), out, `${par}/${n}`);
});
