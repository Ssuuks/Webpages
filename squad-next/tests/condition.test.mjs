import test from "node:test";
import assert from "node:assert/strict";
import { parseCondition, eligible, evaluate, factsOf, metricsOf, usesContext, MAX_CONDITION_DEPTH } from "../src/contracts/condition.ts";

const stage = id => ({kind:"fact", fact:{kind:"stage-cleared", id}});
const stars = n => ({kind:"compare", metric:{kind:"total-stars", setId:null}, op:"gte", value:n});

test("EV02/Q05: unknown cannot be inverted by NOT or hidden by OR/AND", () => {
  const not = parseCondition({kind:"not", child:stage("a")});
  assert.equal(eligible(not, () => undefined), false);
  assert.equal(eligible(not, () => false), true);
  const any = parseCondition({kind:"any", children:[{kind:"always"}, stage("a")]});
  assert.equal(evaluate(any, () => undefined), undefined);
  assert.equal(eligible(any, () => false), true);
  const all = parseCondition({kind:"all", children:[stage("a"), stage("b")]});
  assert.equal(evaluate(all, f => f.id === "a" ? false : undefined), undefined);
});

test("EV02/ST04: metric comparisons; missing metric reader is unknown", () => {
  const c = parseCondition(stars(50));
  assert.equal(eligible(c, () => true, () => 50), true);
  assert.equal(eligible(c, () => true, () => 49), false);
  assert.equal(evaluate(c, () => true), undefined);
  assert.equal(evaluate(c, () => true, () => undefined), undefined);
  const eq = parseCondition({kind:"compare", metric:{kind:"day"}, op:"eq", value:3});
  assert.equal(eligible(eq, () => true, () => 3), true);
  const lte = parseCondition({kind:"compare", metric:{kind:"bond-level", id:"hero"}, op:"lte", value:2});
  assert.equal(eligible(lte, () => true, () => 3), false);
});

test("EV02/DT01: schema rejects empty groups, unknown kinds, extra fields, deep nesting", () => {
  assert.throws(() => parseCondition({kind:"all", children:[]}), /condition:/);
  assert.throws(() => parseCondition({kind:"fact", fact:{kind:"typo", id:"a"}}), /condition:/);
  assert.throws(() => parseCondition({kind:"fact", fact:{kind:"stage-cleared", id:"a", extra:1}}), /condition:/);
  assert.throws(() => parseCondition({kind:"compare", metric:{kind:"day"}, op:"gt", value:1}), /condition:/);
  assert.throws(() => parseCondition("stage a cleared"), /condition:/); // no natural-language conditions
  let deep = {kind:"always"};
  for (let i = 0; i < MAX_CONDITION_DEPTH + 1; i++) deep = {kind:"not", child:deep};
  assert.throws(() => parseCondition(deep), /condition:/);
});

test("EV02: fact/metric enumeration and context detection", () => {
  const c = parseCondition({kind:"all", children:[stage("a"), stars(3),
    {kind:"fact", fact:{kind:"context-outcome", value:"win"}}]});
  assert.deepEqual(factsOf(c).map(f => f.kind), ["stage-cleared", "context-outcome"]);
  assert.deepEqual(metricsOf(c).map(m => m.kind), ["total-stars"]);
  assert.equal(usesContext(c), true);
  assert.equal(usesContext(parseCondition(stage("a"))), false);
});
