import test from "node:test";
import assert from "node:assert/strict";
import { beatsOf, frameAt, waitNeedsChoice } from "../src/contracts/scene.ts";

const steps = [
  {kind:"background", assetId:"bg_one", fallbackId:null},
  {kind:"music", assetId:"m_one"},
  {kind:"sound", assetId:"s_hit"},
  {kind:"say", speakerId:"hero", portraitId:"p_hero", expression:null, text:"one"},
  {kind:"cg", assetId:null, fallbackId:"cg_fallback"},
  {kind:"fx", effect:"shake", ms:200},
  {kind:"narrate", text:"two"},
  {kind:"choice", options:[{id:"a", text:"A", big:false, effects:[]}, {id:"b", text:"B", big:true, effects:[]}]},
  {kind:"cg", assetId:null, fallbackId:null},
  {kind:"fade", to:"black", ms:500},
];

test("VN02/VN04: beats group instant steps before one wait step; trailing instants form a final beat", () => {
  assert.deepEqual(beatsOf(steps), [
    {start:0, end:4, wait:3}, {start:4, end:7, wait:6}, {start:7, end:8, wait:7}, {start:8, end:10, wait:null}]);
  assert.deepEqual(beatsOf([]), []);
});

test("VN03/SV02: frameAt is a pure fold; cues only for the entered beat; restore has no history", () => {
  const f0 = frameAt(steps, 0);
  assert.deepEqual(f0.background, {assetId:"bg_one", fallbackId:null});
  assert.equal(f0.music, "m_one");
  assert.equal(f0.wait.text, "one");
  assert.deepEqual(f0.cues.map(c => c.kind), ["sound"]);
  const f1 = frameAt(steps, 1);
  assert.deepEqual(f1.cg, {assetId:null, fallbackId:"cg_fallback"});
  assert.deepEqual(f1.cues.map(c => c.kind), ["fx"]);
  assert.equal(f1.music, "m_one");   // persistent layers fold from the start
  assert.deepEqual(frameAt(steps, 1), f1);
  assert.equal(waitNeedsChoice(frameAt(steps, 2)), true);
  const f3 = frameAt(steps, 3);
  assert.equal(f3.cg, null); assert.equal(f3.fade, "black"); assert.equal(f3.wait, null); assert.equal(f3.finished, false);
  const done = frameAt(steps, 4);
  assert.equal(done.finished, true); assert.deepEqual(done.cues, []);
  assert.throws(() => frameAt(steps, 5), RangeError);
  assert.throws(() => frameAt(steps, -1), RangeError);
  assert.throws(() => frameAt(steps, 0.5), RangeError);
});
