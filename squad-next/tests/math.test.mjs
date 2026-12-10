import test from "node:test";
import assert from "node:assert/strict";
import { createRng, nextRandom, radius, volleySize, applyGate, contactCost } from "../src/battle/common/math.ts";

test("A01/Q01: deterministic RNG, independent interleaving and restore", () => {
  const seq = seed => { const s = createRng(seed); return Array.from({length: 20}, () => nextRandom(s)); };
  const a = createRng(123), b = createRng(456);
  const aa = [], bb = [];
  for (let i = 0; i < 20; i++) { aa.push(nextRandom(a)); bb.push(nextRandom(b)); }
  assert.deepEqual(aa, seq(123)); assert.deepEqual(bb, seq(456));
  // Fixed source vectors from core.js L255 recurrence; not a legacy stateHash obligation.
  assert.deepEqual(aa.slice(0,5).map(v => v * 4294967296), [3381219976,766838775,2127363934,993692063,1614012641]);
  const restored = createRng(a.rs);
  assert.equal(nextRandom(a), nextRandom(restored));
  assert.ok(aa.every(v => v >= 0 && v < 1));
  assert.throws(() => createRng(-1));
});
test("A01/BT02: gate arithmetic, cap, ceil and terminal zero", () => {
  const gate = (n, kind, value, cap = 100) => applyGate(n, {kind, value}, cap);
  assert.equal(gate(5, "add", 3), 8);
  assert.equal(gate(5, "add", -9), 0);
  assert.equal(gate(0, "add", 5), 0);
  assert.equal(gate(5, "mul", 3), 15);
  assert.equal(gate(5, "div", 2), 3);
  assert.equal(gate(80, "mul", 2), 100);
  assert.throws(() => gate(5, "div", 0));
  assert.throws(() => gate(5, "oops", 2));
  assert.throws(() => gate(0, "div", 0));
  assert.throws(() => gate(0, "oops", 2));
  assert.throws(() => gate(-1, "add", 2));
});
test("A01: no global radius cap; volley and contact formulas", () => {
  assert.equal(radius(10000, 2.4), 2.4);
  assert.equal(radius(10000, 1.2), 1.2);
  assert.equal(radius(10000, 2.4), 2.4);
  assert.equal(volleySize(1), 3); assert.equal(volleySize(10000), 12);
  assert.equal(contactCost(11, 10), 2);
  assert.throws(() => radius(3, 0));
});
