import test from "node:test";
import assert from "node:assert/strict";
import { parseCondition, eligible } from "../src/contracts/condition.ts";
import { parseCatalog } from "../src/contracts/catalog.ts";

// Synthetic only. Never generated into a release bundle.
const src = {path:"fixtures/example.md", anchor:"fixture", approvalRef:"fixture-only", status:"approved"};
const fact = id => ({kind:"fact", fact:{kind:"stage-cleared", id}});
const makeCatalog = () => ({
  catalogId:"fixture-catalog", rulesId:"fixture-rules", sourceDigest:"fixture-digest",
  milestoneIds:["won"],
  actors:[{id:"hero", name:"Synthetic hero", portraitId:"portrait", kitId:"kit", source:src}],
  assets:[{id:"portrait", kind:"portrait", path:"images/face.webp", source:src}],
  stages:[{id:"stage", cycle:1, world:"fixture", localIndex:1, encounterId:"encounter",
    unlock:{kind:"always"}, allowedGates:["add"], winMilestones:["won"], winActorGrants:["hero"], source:src}],
  scenes:[{id:"scene", source:src, system:"scenario", trigger:{kind:"after-win",stageId:"stage"},
    condition:fact("stage"), required:true, repeat:"once", latePolicy:"defer", priority:0,
    steps:[{kind:"say",actorId:"hero",text:"Synthetic line"}]}]
});
test("EV02/Q05: unknown cannot be inverted by NOT or hidden by OR", () => {
  const not = parseCondition({kind:"not",child:fact("stage")});
  assert.equal(eligible(not, () => undefined), false);
  assert.equal(eligible(not, () => false), true);
  const any = parseCondition({kind:"any",children:[{kind:"always"}, fact("stage")]});
  assert.equal(eligible(any, () => undefined), false);
  assert.equal(eligible(any, () => false), true);
  assert.throws(() => parseCondition({kind:"all",children:[]}));
  assert.throws(() => parseCondition({kind:"fact",fact:{kind:"typo",id:"a"}}));
});
test("DT01: catalog is parsed and deeply immutable", () => {
  const input = makeCatalog(), c = parseCatalog(input);
  assert.equal(c.stages[0].winActorGrants[0], "hero");
  assert.ok(Object.isFrozen(c.stages[0].winActorGrants));
  assert.throws(() => { c.scenes[0].steps[0].text = "changed"; });
  input.scenes[0].steps[0].text = "other";
  assert.equal(c.scenes[0].steps[0].text, "Synthetic line");
});
test("EV01/DT01: duplicates, unapproved source and unknown fields rejected", () => {
  let c = makeCatalog(); c.scenes.push(c.scenes[0]); assert.throws(() => parseCatalog(c), /duplicate/);
  c = makeCatalog(); c.scenes[0].source = {...src,status:"draft"}; assert.throws(() => parseCatalog(c));
  c = makeCatalog(); c.scenes[0].source = {...src,status:"reference_only"}; assert.throws(() => parseCatalog(c));
  c = makeCatalog(); c.scenes[0].steps[0].reward = 100; assert.throws(() => parseCatalog(c));
});
test("VN01/AS01/DT01: references and traversal rejected", () => {
  let c = makeCatalog(); c.actors[0].portraitId = "missing"; assert.throws(() => parseCatalog(c));
  c = makeCatalog(); c.scenes[0].condition = fact("missing"); assert.throws(() => parseCatalog(c));
  c = makeCatalog(); c.stages[0].winActorGrants = ["missing"]; assert.throws(() => parseCatalog(c));
  c = makeCatalog(); c.assets[0].path = "../other.webp"; assert.throws(() => parseCatalog(c));
  c = makeCatalog(); c.scenes[0].steps = [{kind:"cg",assetId:"portrait"}]; assert.throws(() => parseCatalog(c));
});
