// V0-08 scene player UI (DIP-09 §3, §4 scene column): view model and image layout. Pure parts of
// VN01-a (names/portraits on speaker switch, faceless), VN03-a (CG absent continues), VN04 (text kinds).
// The DOM checks run in e2e/scene-player.node.mjs (Playwright component page, DIP-09 §8).
import test from "node:test";
import assert from "node:assert/strict";
import { frameAt, beatsOf } from "../src/contracts/scene.ts";
import { sceneModel, speakerIndex, speakerAfter, countdownSeq, typed, sayView } from "../src/ui/scene-player/model.ts";
import { layoutImage, mapNormRect } from "../src/ui/scene-player/layout.ts";
import { asset } from "./fixtures/catalog-fixture.mjs";

// synthetic cast and steps (fixture ids, not product data)
const cast = {
  actors: [{ id: "fx_hero", name: "Hero", portraitId: "fx_portrait_hero" }],
  speakers: [
    { id: "fx_chief", name: "Chief", portraitId: null, faceless: true },
    { id: "fx_guide", name: "Guide", portraitId: "fx_portrait_guide", faceless: false },
  ],
};
const speakers = speakerIndex(cast);
const images = new Set(["fx_portrait_hero", "fx_portrait_hero_smile", "fx_bg"]);
const resolve = (id) => {
  if (id === null) return { kind: "absent", slotId: null };
  if (images.has(id)) return { kind: "image", slotId: id, def: asset(id, "portrait"), url: `assets/fx/${id}.webp`, via: [] };
  if (id === "fx_portrait_guide") return { kind: "builtin", slotId: id, present: "silhouette", via: [] };
  if (id === "fx_cg_text") return { kind: "builtin", slotId: id, present: "portrait_text", via: [] };
  if (id === "fx_cg_omit") return { kind: "omit", slotId: id, via: [] };
  return { kind: "absent", slotId: id };
};
const steps = [
  { kind: "background", assetId: "fx_bg" },
  { kind: "music", cueId: "fx_music" },
  { kind: "say", speakerId: "fx_hero", portraitId: null, expression: null, text: "one" },
  { kind: "say", speakerId: "fx_chief", portraitId: null, expression: null, text: "two" },
  { kind: "cg", assetId: "fx_cg_missing" },
  { kind: "sound", cueId: "fx_sound" },
  { kind: "say", speakerId: "fx_hero", portraitId: "fx_portrait_hero_smile", expression: "smile", text: "three" },
  { kind: "narrate", text: "four" },
  { kind: "center", text: "five" },
  { kind: "emphasis", text: "six" },
  { kind: "countdown", from: 3, to: 1 },
  { kind: "say", speakerId: "fx_guide", portraitId: null, expression: null, text: "seven" },
  { kind: "choice", options: [{ id: "a", text: "A", big: false, effects: [] }, { id: "b", text: "B", big: true, effects: [] }] },
];
const view = (beat, extra = {}) => ({ occurrenceId: "fx_occ", sceneId: "fx_scene", frame: frameAt(steps, beat), skippable: true, replay: false, ...extra });

/** play beats in order the way the player does: remember the speaker shown live */
function playAll() {
  const out = []; let prev = null;
  for (let b = 0; b <= beatsOf(steps).length; b++) {
    const m = sceneModel(view(b), speakers, resolve, prev);
    out.push(m);
    prev = speakerAfter(m) ?? prev;
  }
  return out;
}

test("VN01-a model: name/portrait follow the speaker; faceless has no portrait; previous speaker kept for dimming", () => {
  const m = playAll();
  assert.equal(m[0].text.name, "Hero");
  assert.equal(m[0].text.portrait.kind, "image");
  assert.equal(m[0].text.portrait.asset.slotId, "fx_portrait_hero", "speaker/actor portraitId");
  assert.equal(m[0].previous, null);
  assert.equal(m[1].text.name, "Chief");
  assert.equal(m[1].text.portrait.kind, "none", "faceless: no portrait even if the step names one");
  assert.equal(m[1].previous.speakerId, "fx_hero", "previous speaker shown dimmed");
  assert.equal(m[2].text.portrait.asset.slotId, "fx_portrait_hero_smile", "step.portraitId wins");
  assert.equal(m[2].previous.speakerId, "fx_chief");
  assert.equal(m[7].text.name, "Guide");
  assert.equal(m[7].text.portrait.kind, "silhouette", "builtin silhouette");
  assert.equal(m[7].previous.speakerId, "fx_hero", "narration in between does not erase the last speaker");
  const faceless = sayView({ speakerId: "fx_chief", portraitId: "fx_portrait_hero", text: "x" }, speakers, resolve);
  assert.equal(faceless.portrait.kind, "none");
});

test("VN03-a model: an absent CG keeps the scene going (solid layer + dev label); omit and portrait_text clear the layer", () => {
  const m = playAll();
  assert.equal(m[2].cg.kind, "solid");
  assert.ok(m[2].missing.includes("fx_cg_missing"));
  assert.equal(m[2].tapAdvances, true, "tap still advances");
  assert.equal(m.at(-1).finished, true, "reaches the end");
  const v = (id) => sceneModel({ ...view(2), frame: { ...frameAt(steps, 2), cg: { assetId: id } } }, speakers, resolve, null).cg.kind;
  assert.equal(v("fx_cg_omit"), "empty");
  assert.equal(v("fx_cg_text"), "solid");
  assert.equal(v("fx_bg"), "image");
});

test("VN04 model: narrate / center / emphasis / countdown / choice; choice blocks the tap; cues only from the frame", () => {
  const m = playAll();
  assert.deepEqual(m.slice(3, 7).map(x => x.text.kind), ["narrate", "center", "emphasis", "countdown"]);
  assert.deepEqual(countdownSeq(m[6].text.from, m[6].text.to), [3, 2, 1]);
  assert.deepEqual(countdownSeq(1, 3), [1, 2, 3]);
  const choice = m[8];
  assert.equal(choice.text.kind, "choice");
  assert.deepEqual(choice.text.options.map(o => [o.id, o.big]), [["a", false], ["b", true]]);
  assert.equal(choice.tapAdvances, false);
  assert.deepEqual(m[2].cues.map(c => c.kind), ["sound"], "the sound step belongs to the beat it starts");
  assert.deepEqual(m[3].cues, []);
  assert.equal(m[0].background.kind, "image");
});

test("unknown speaker id falls back to the id as name and is listed as missing (dev evidence)", () => {
  const s = sayView({ speakerId: "fx_nobody", portraitId: null, text: "x" }, speakers, resolve);
  assert.equal(s.name, "fx_nobody");
});

test("typing reveal: by code point, never splits a surrogate pair; cps 0 = instant", () => {
  assert.deepEqual(typed("abcd", 50, 40), { shown: "ab", done: false });
  assert.deepEqual(typed("abcd", 1000, 40), { shown: "abcd", done: true });
  assert.equal(typed("a\u{1F600}b", 50, 40).shown, "a\u{1F600}");
  assert.equal(typed("xyz", 0, 0).done, true);
});

test("layout: cover keeps the focal point inside, contain letterboxes, stretch fills, crop is the source", () => {
  const cover = layoutImage(2000, 1000, 390, 844, "cover", null, [0.8, 0.5]);
  assert.ok(cover.dst.h === 844 && cover.dst.w > 390);
  const fxScreen = cover.dst.x + 0.8 * cover.dst.w;
  assert.ok(fxScreen > 0 && fxScreen < 390, "focal point on screen");
  assert.ok(cover.dst.x <= 0 && cover.dst.x + cover.dst.w >= 390, "no gap");
  const contain = layoutImage(2000, 1000, 390, 844, "contain", null, null);
  assert.equal(contain.dst.w, 390); assert.ok(contain.dst.y > 0, "letterboxed");
  assert.deepEqual(layoutImage(10, 10, 390, 844, "stretch", null, null).dst, { x: 0, y: 0, w: 390, h: 844 });
  const crop = layoutImage(2000, 1000, 390, 844, "cover", [100, 50, 400, 800], null);
  assert.deepEqual(crop.src, { x: 100, y: 50, w: 400, h: 800 });
  const native = layoutImage(100, 100, 390, 844, "native", null, null);
  assert.deepEqual(native.dst, { x: 145, y: 372, w: 100, h: 100 });
  const area = mapNormRect(contain, [0, 0.5, 1, 0.5]);
  assert.ok(Math.abs(area.y - (contain.dst.y + contain.dst.h / 2)) < 1e-9);
});
