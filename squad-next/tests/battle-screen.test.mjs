// V0-07 battle screen (DIP-09 §2–§6, §8): loop frame-rate invariance (V09 loop part), render/audio
// isolation (V10 render part), slot table coverage (AS01-c), renderer/HUD/input/audio pure parts.
// The session here is the test-only scripted one (tests/support/scripted-battle.mjs), not the runner:
// the full V09/V10 rows in v0-acceptance stay HOLD until the real runner is wired (V0-06/V0-10).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CellSchema, HazardSchema } from "../src/contracts/catalog.ts";
import { createBattleLoop, FRAME_MS, CHECKPOINT_TICKS } from "../src/app/loop.ts";
import { createBattleRenderer } from "../src/render/battle/renderer.ts";
import { CELL_SLOTS, HAZARD_SLOTS, COMMON_SLOTS, slotFor, spriteIndex, tableKeys } from "../src/render/battle/slots.ts";
import { formation, gateLabel, interpolate, makeCamera, toScreen, toWorldX, movedIds } from "../src/render/battle/view-math.ts";
import { cueEffects, liveEffects, FX_CAP } from "../src/render/battle/fx.ts";
import { hudModel } from "../src/ui/battle-hud/model.ts";
import { axisFrom, dragTarget, startsDrag } from "../src/platform/input.ts";
import { SYNTH, cueSound, unknownSynth } from "../src/platform/audio.ts";
import { createAssetPort } from "../src/platform/assets.ts";
import { makeCatalog, asset } from "./fixtures/catalog-fixture.mjs";

const imageOf = (slotId) => ({ kind: "image", slotId, def: asset(slotId, "battle"), url: `assets/fx/${slotId}.webp`, via: [] });
const absent = (slotId) => ({ kind: "absent", slotId });
const builtin = (slotId) => ({ kind: "builtin", slotId, present: "neutral", via: [] });
import { scriptedSession, fakeClock, scriptedInput, recordingCtx } from "./support/scripted-battle.mjs";

const plan = (n) => ({
  move: n % 240 < 80 ? { kind: "axis", value: -1 } : n % 240 < 160 ? { kind: "target", x: 2.5 } : null,
  skill: n === 200 || n === 450,
});

function runAt(hz, { render = true, audio = 0, frozen = false } = {}) {
  const session = scriptedSession({ maxTicks: 600, frozen });
  const clock = fakeClock();
  const input = scriptedInput(plan);
  const ctx = recordingCtx();
  const renderer = createBattleRenderer(ctx, { resolve: absent, sprites: spriteIndex(makeCatalog()),
    roadHalfWidth: 4.4, backgroundId: null, devLabels: true });
  renderer.resize(390, 844, 2);
  let terminal = null, draws = 0, cueCount = 0, sounds = 0, ckpts = 0;
  const loop = createBattleLoop({
    session, clock, input,
    draw(cur, prev, alpha, now) { draws++; if (render) for (let i = 0; i < (draws % 3) + 1; i++) renderer.draw(cur, prev, alpha, now); },
    onCues(cues, now) { cueCount += cues.length; if (render) renderer.cues(cues, now); for (let i = 0; i < audio; i++) for (const c of cues) if (cueSound(c)) sounds++; },
    onTerminal(r) { terminal = r; },
    onCheckpoint() { ckpts++; },
  });
  loop.start();
  let t = 1000;
  for (let f = 0; f < 100000 && terminal === null; f++) { t += 1000 / hz; clock.frame(t); }
  return { terminal, ticks: loop.ticks, draws, cueCount, sounds, ckpts, calls: ctx.calls.length, state: loop.state, renderer };
}

test("V09 loop part: 30/60/120 Hz frame clocks give the same ticks and finalHash for the same tick inputs", () => {
  const a = runAt(30), b = runAt(60), c = runAt(120);
  for (const r of [a, b, c]) { assert.ok(r.terminal, "terminal reached"); assert.equal(r.state, "ended"); }
  assert.equal(a.terminal.finalHash, b.terminal.finalHash);
  assert.equal(b.terminal.finalHash, c.terminal.finalHash);
  assert.equal(a.ticks, 600); assert.equal(b.ticks, 600); assert.equal(c.ticks, 600);
  assert.ok(a.draws < b.draws && b.draws < c.draws, "frame count differs, result does not");
  assert.equal(b.ckpts, 1, "one checkpoint per CHECKPOINT_TICKS before the end");
  assert.equal(CHECKPOINT_TICKS, 300);
});

test("V09 loop part: a long stall folds into at most MAX_TICKS_PER_FRAME ticks; result still input-defined", () => {
  const session = scriptedSession({ maxTicks: 120 });
  const clock = fakeClock();
  let ended = null;
  const loop = createBattleLoop({ session, clock, input: scriptedInput(plan), draw() {}, onCues() {}, onTerminal(r) { ended = r; } });
  loop.start();
  clock.frame(0);
  clock.frame(5000);                                    // 5 s stall
  assert.equal(loop.ticks, 5, "capped at 5 ticks per frame");
  let t = 5000;
  while (ended === null) { t += FRAME_MS; clock.frame(t); }
  assert.equal(ended.ticks, 120);
});

test("V10 render part: more/less render and audio calls do not change the result hash; frozen projections are never mutated", () => {
  const base = runAt(60, { render: false, audio: 0 });
  const heavy = runAt(60, { render: true, audio: 3, frozen: true });   // frozen: any write by the renderer throws
  assert.equal(heavy.terminal.finalHash, base.terminal.finalHash);
  assert.ok(heavy.calls > 1000, "renderer actually drew");
  assert.ok(heavy.sounds > 0);
});

test("loop: pause stops ticks; resume restarts without a time jump; abort ends with an aborted result once", () => {
  const session = scriptedSession({ maxTicks: 6000 });
  const clock = fakeClock();
  const ends = [];
  const loop = createBattleLoop({ session, clock, input: scriptedInput(plan), draw() {}, onCues() {}, onTerminal(r) { ends.push(r); } });
  loop.start();
  let t = 0;
  for (let i = 0; i < 30; i++) { t += FRAME_MS; clock.frame(t); }
  const before = loop.ticks;
  loop.pause();
  assert.equal(clock.pending, false);
  loop.resume();
  clock.frame(t + 60_000);                              // first frame after resume only sets the clock
  assert.equal(loop.ticks, before);
  clock.frame(t + 60_000 + FRAME_MS + 0.01);
  assert.equal(loop.ticks, before + 1);
  loop.abort(); loop.abort();
  assert.equal(ends.length, 1);
  assert.equal(ends[0].outcome, "aborted");
  assert.equal(loop.state, "ended");
});

test("AS01-c: fixed slot table covers every CellSchema/HazardSchema kind; its asset keys are art-delivery demands", () => {
  const optionsOf = (schema) => schema.options.map(o => o.shape.kind.value ?? o.shape.kind._def.value);
  const cellKinds = (CellSchema.options ? optionsOf(CellSchema) : CellSchema._def.options.map(o => o.shape.kind.value)).sort();
  const hazardKinds = HazardSchema.options
    ? HazardSchema.options.flatMap(o => o.shape.kind._def.values ?? [o.shape.kind.value]).sort()
    : HazardSchema.shape.kind.options.slice().sort();
  assert.deepEqual(Object.keys(CELL_SLOTS).sort(), [...new Set(cellKinds)].sort());
  assert.deepEqual(Object.keys(HAZARD_SLOTS).sort(), [...new Set(hazardKinds)].sort());
  const delivery = JSON.parse(readFileSync(new URL("../../squad/art-concepts/ART-DELIVERY.json", import.meta.url), "utf8"));
  const demandKeys = new Set(delivery.demands.map(d => d.assetKey));
  const keys = tableKeys();
  assert.ok(keys.length >= 10);
  for (const k of keys) assert.ok(demandKeys.has(k), `table key ${k} must be an art-delivery demand`);
  assert.ok(Object.values(COMMON_SLOTS).every(r => demandKeys.has(r.key)));
});

test("slotFor: catalog sprite id wins for enemies/bosses, fixed table for cells and hazards, null for unknown", () => {
  const cat = makeCatalog();
  const sprites = spriteIndex(cat);
  assert.equal(slotFor({ id: 1, kind: "gate", op: "add", value: 3, width: 3, x: 0, z: 0 }, sprites).key, CELL_SLOTS.gate.addPositive.key);
  assert.equal(slotFor({ id: 1, kind: "gate", op: "add", value: -3, width: 3, x: 0, z: 0 }, sprites).key, CELL_SLOTS.gate.addNegative.key);
  assert.equal(slotFor({ id: 1, kind: "gate", op: "mul", value: 2, width: 3, x: 0, z: 0 }, sprites).key, CELL_SLOTS.gate.mul.key);
  assert.equal(slotFor({ id: 1, kind: "gate", op: "div", value: 2, width: 3, x: 0, z: 0 }, sprites).key, null, "div has no art demand → neutral");
  assert.equal(slotFor({ id: 2, kind: "enemy", enemyId: "e_walk", hp: 1, maxHp: 1, radius: 1, state: "move", x: 0, z: 0 }, sprites).key, null);
  assert.equal(slotFor({ id: 3, kind: "hazard", hazard: "drum", x: 0, z: 0, x1: 0, z1: 0 }, sprites, true).key, HAZARD_SLOTS.drum.rolling.key);
  assert.equal(slotFor({ id: 3, kind: "hazard", hazard: "drum", x: 0, z: 0, x1: 0, z1: 0 }, sprites, false).key, HAZARD_SLOTS.drum.still.key);
  assert.equal(slotFor({ id: 4, kind: "hazard", hazard: "not-a-kind", x: 0, z: 0, x1: 0, z1: 0 }, sprites).key, null);
});

test("renderer: absent → vector fallback + dev label; omit → nothing for that slot; image not loaded → vector", () => {
  const p = scriptedSession({ frozen: true }).project();
  const draw = (resolve, devLabels) => {
    const ctx = recordingCtx();
    const r = createBattleRenderer(ctx, { resolve, sprites: spriteIndex(makeCatalog()), roadHalfWidth: 4.4, backgroundId: null, devLabels });
    r.resize(390, 844, 2); r.draw(p, null, 1, 0);
    return { ctx, r, texts: ctx.calls.filter(c => c[0] === "fillText").map(c => String(c[1])) };
  };
  const abs = draw(absent, true);
  assert.ok(abs.texts.includes("+5") && abs.texts.includes("÷2"), "gate labels drawn as text");
  assert.ok(abs.texts.some(t => t.startsWith("ASSET MISSING ")), "dev label for absent slot");
  assert.ok(abs.r.missing().includes(CELL_SLOTS.gate.addPositive.key));
  const release = draw(absent, false);
  assert.ok(!release.texts.some(t => t.startsWith("ASSET MISSING")), "no dev label without devLabels");
  const omitGate = draw((id) => id === CELL_SLOTS.gate.addPositive.key ? { kind: "omit", slotId: id, via: [] } : builtin(id), false);
  assert.ok(!omitGate.texts.includes("+5"), "omit draws nothing for that element");
  assert.ok(omitGate.texts.includes("÷2"));
  const image = draw((id) => id === null ? absent(null) : imageOf(id), false);
  assert.ok(image.texts.includes("+5"), "image not ready yet → vector fallback this frame");
  assert.equal(image.ctx.calls.filter(c => c[0] === "drawImage").length, 0);
});

test("renderer: images that finished loading are drawn sized by the projection, not by the image", () => {
  const p = scriptedSession({ frozen: true }).project();
  const images = { get: () => ({ kind: "ready", image: { source: {}, width: 512, height: 512 } }), load() {} };
  const ctx = recordingCtx();
  const r = createBattleRenderer(ctx, { resolve: (id) => id === null ? absent(null) : imageOf(id),
    sprites: spriteIndex(makeCatalog()), roadHalfWidth: 4.4, backgroundId: null, devLabels: false, images });
  r.resize(390, 844, 1); r.draw(p, null, 1, 0);
  const drawn = ctx.calls.filter(c => c[0] === "drawImage");
  assert.ok(drawn.length > 0);
  for (const c of drawn) { const w = c.at(-2), h = c.at(-1); assert.ok(w < 512 && h < 512, "sized to the world size, not the file"); }
});

test("view math: camera maps road width to screen, toWorldX inverts toScreen, interpolation keeps ids", () => {
  const cam = makeCamera(390, 844, 4.4, 10);
  const { sx } = toScreen(cam, 2, 10);
  assert.ok(Math.abs(toWorldX(cam, sx) - 2) < 1e-9);
  assert.ok(toScreen(cam, -4.4, 10).sx > 0 && toScreen(cam, 4.4, 10).sx < 390, "road fits the width");
  const a = scriptedSession().project();
  const s = scriptedSession(); for (let i = 1; i <= 10; i++) s.step({ tick: i, move: { kind: "axis", value: 1 }, skill: false });
  const b = s.project();
  const mid = interpolate(a, b, 0.5);
  assert.equal(mid.entities.length, b.entities.length);
  assert.ok(mid.squad.x > a.squad.x && mid.squad.x < b.squad.x);
  assert.ok(movedIds(a, b).has(4));
  assert.equal(formation(500, 1.2).length, 48, "visual dots capped; the number label shows the real count");
  for (const d of formation(30, 1.2)) assert.ok(Math.hypot(d.dx, d.dz) <= 1.2);
  assert.deepEqual([gateLabel("add", 5), gateLabel("add", -3), gateLabel("mul", 2), gateLabel("div", 2)], ["+5", "−3", "×2", "÷2"]);
});

test("fx: cue effects are capped and expire; randomness is injected (render-only)", () => {
  const cues = Array.from({ length: 400 }, (_, i) => ({ kind: "hit", tick: i, x: 0, z: 0 }));
  const fx = cueEffects(cues, 0, () => 0.5);
  assert.ok(fx.length > FX_CAP);
  assert.equal(liveEffects(fx, 1).length, FX_CAP, "kept at most FX_CAP, newest last");
  assert.equal(liveEffects(fx, 60_000).length, 0, "all expired");
});

test("HUD model: troops, progress, boss bar and skill button states come from the projection only", () => {
  const s = scriptedSession();
  const m0 = hudModel(s.project());
  assert.equal(m0.troops, "5"); assert.equal(m0.progressPct, 0); assert.equal(m0.skill.kind, "ready"); assert.equal(m0.banner, null);
  assert.equal(m0.boss.pct, 80);
  s.step({ tick: 1, move: null, skill: true });
  assert.equal(hudModel(s.project()).skill.kind, "active");
  const none = hudModel({ ...s.project(), hud: { ...s.project().hud, skill: null, boss: null } });
  assert.equal(none.skill.kind, "hidden"); assert.equal(none.boss, null);
  const charging = hudModel({ ...s.project(), hud: { ...s.project().hud, skill: { ready: false, charge: 0.42, active: false, remainingSec: 0 } } });
  assert.equal(charging.skill.kind, "charging"); assert.equal(charging.skill.label, "42%");
  assert.equal(hudModel({ ...s.project(), phase: "won" }).banner, "won");
});

test("input: keyboard axis and relative drag target", () => {
  assert.equal(axisFrom(new Set()), 0);
  assert.equal(axisFrom(new Set(["ArrowLeft"])), -1);
  assert.equal(axisFrom(new Set(["d"])), 1);
  assert.equal(axisFrom(new Set(["a", "ArrowRight"])), 0, "both held = 0");
  assert.equal(dragTarget(1, 0.5, 1.5), 2, "follows finger movement, not absolute place");
});

test("input: a press that starts on a HUD control or the pause sheet never starts a drag (its click must land)", () => {
  const at = (hit) => ({ closest: (sel) => (sel.split(", ").includes(hit) ? {} : null) });
  assert.equal(startsDrag(at("button")), false, "pause / skill / sheet buttons");
  assert.equal(startsDrag(at("[data-no-drag]")), false, "pause sheet backdrop");
  assert.equal(startsDrag(at("none")), true, "battle field");
  assert.equal(startsDrag(null), true);
  assert.equal(startsDrag({}), true, "non-element target");
});

test("audio: every cue kind maps to a known synth symbol or nothing; unknown catalog symbols are reported", () => {
  const kinds = ["shot", "hit", "kill", "rescue", "loss", "heal", "crown-break", "breach", "gate", "skill-cast", "skill-end", "skill-ready", "boss-warn", "boss-phase", "boss-defeat", "offer", "segment"];
  for (const kind of kinds) {
    const s = cueSound({ kind, tick: 0, x: 0, z: 0, op: "add", value: 1, before: 1, after: 2, actorId: "a", pattern: "p", phase: 1 });
    assert.ok(s === null || s in SYNTH, `${kind} → ${s}`);
  }
  assert.equal(cueSound({ kind: "gate", op: "div", value: 2, before: 4, after: 2, tick: 0, x: 0, z: 0 }), "gate-down");
  assert.deepEqual(unknownSynth([{ synth: "shot" }, { synth: null }, { synth: "no-such-tone" }]), ["no-such-tone"]);
});

test("asset port: builtin/omit preload ok, absent not ok, decode failure not ok (silent fallback, never throws)", async () => {
  const table = { a: builtin("a"), b: { kind: "omit", slotId: "b", via: [] }, c: absent("c"), d: imageOf("d") };
  const port = createAssetPort((id) => table[id] ?? absent(id), async () => { throw new Error("decode"); });
  const r = await port.preload(["a", "b", "c", "d"]);
  assert.deepEqual(r.map(x => [x.id, x.ok]), [["a", true], ["b", true], ["c", false], ["d", false]]);
  const ok = createAssetPort((id) => table[id] ?? absent(id), async () => undefined);
  assert.deepEqual((await ok.preload(["d"]))[0], { id: "d", ok: true });
});
