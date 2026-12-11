import test from "node:test";
import assert from "node:assert/strict";
import { hash32, deriveSeed, unitRoll, pickWeighted, canonicalJson, stateHash, utf8Bytes } from "../src/contracts/determinism.ts";
import { createRng, nextRandom } from "../src/battle/common/math.ts";

// Golden values: changing any of these is a rules change (new ENGINE_RULES_VERSION, hence a new catalogId), never a silent refactor.
test("SV02/Q01: keyed hash golden values are stable", () => {
  assert.equal(hash32([]), 2872998923);
  assert.equal(hash32(["a"]), 1653849569);
  assert.equal(hash32([1]), 98436590);
  assert.equal(hash32(["run", 1]), 2872016645);
  assert.equal(deriveSeed(42, "run", 1), 4026934694);
  assert.equal(stateHash({b:1, a:[1, "가"]}), "a8faf693");
});

test("SV02: number and string parts are distinct; part boundaries matter", () => {
  assert.notEqual(hash32([1]), hash32(["1"]));
  assert.notEqual(hash32(["ab", "c"]), hash32(["a", "bc"]));
  assert.notEqual(deriveSeed(42, "run", 1), deriveSeed(42, "call", 1));
  assert.notEqual(deriveSeed(42, "run", 1), deriveSeed(43, "run", 1));
  assert.throws(() => hash32([1.5]), RangeError);
  assert.throws(() => deriveSeed(-1, "run"), RangeError);
  assert.throws(() => deriveSeed(2 ** 32, "run"), RangeError);
});

test("SV02: UTF-8 encoding matches the platform encoder", () => {
  for (const s of ["", "abc", "가나다", "😀", "a\ud800b", "\udc00", "é́"])
    assert.deepEqual(utf8Bytes(s), [...new TextEncoder().encode(s)], s);
});

test("GR04/DF04: unit rolls are uniform-range and order-independent; weighted pick", () => {
  for (let i = 0; i < 1000; i++) { const u = unitRoll(7, "call", i); assert.ok(u >= 0 && u < 1); }
  const a = unitRoll(7, "alarm", "a_one", 3); unitRoll(7, "other", 1);
  assert.equal(unitRoll(7, "alarm", "a_one", 3), a); // no hidden cursor
  const items = [{id:"x", w:1}, {id:"y", w:0}, {id:"z", w:3}];
  assert.equal(pickWeighted(items, t => t.w, 0)?.id, "x");
  assert.equal(pickWeighted(items, t => t.w, 0.24)?.id, "x");
  assert.equal(pickWeighted(items, t => t.w, 0.25)?.id, "z");
  assert.equal(pickWeighted(items, t => t.w, 0.999999)?.id, "z");
  assert.equal(pickWeighted([{w:0}], t => t.w, 0.5), null);
  assert.throws(() => pickWeighted(items, t => t.w, 1), RangeError);
});

test("SV02: canonical JSON sorts keys and rejects non-JSON values", () => {
  assert.equal(canonicalJson({b:1, a:{d:[1, -0], c:null}}), '{"a":{"c":null,"d":[1,0]},"b":1}');
  assert.equal(stateHash({x:1, y:2}), stateHash({y:2, x:1}));
  for (const bad of [NaN, Infinity, {a:undefined}, [undefined], () => 1, 1n, new Map(), new Date(0)])
    assert.throws(() => canonicalJson(bad), TypeError);
});

test("BT01/Q01: battle RNG stream is a pure function of its seed", () => {
  const seq = s => { const r = createRng(s); return Array.from({length:5}, () => nextRandom(r)); };
  assert.deepEqual(seq(deriveSeed(1, "run", 1)), seq(deriveSeed(1, "run", 1)));
  assert.notDeepEqual(seq(deriveSeed(1, "run", 1)), seq(deriveSeed(1, "run", 2)));
});
