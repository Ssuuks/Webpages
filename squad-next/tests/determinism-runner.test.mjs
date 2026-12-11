// V0-06 determinism harness (DIP-10 §2) on the Runner: V07/Q01 replay + interleave, V09 framing,
// V10 projection/cue isolation, SV02-b snapshot/restore, V22 bot termination. Synthetic fixtures only.
// The browser FrameClock / renderer part of V09/V10 is UX (V0-07) and stays HOLD in v0-acceptance.
import test from "node:test";
import assert from "node:assert/strict";
import { runnerFactory } from "../src/battle/runner/session.ts";
import { stateHash } from "../src/contracts/determinism.ts";
import * as F from "./fixtures/runner-fixture.mjs";
import * as B from "./bots/bots.mjs";
import { runBot, drive, replay, replayFramed, HASH_EVERY } from "./bots/run-bot.mjs";

const CAT = F.deepFreeze(F.fullCatalog({ bossHp: 600 }));
const L = F.loadout({ leader: F.leader() });
const cfg = (over = {}) => F.config({ loadout: L, ...over });
const BOTS = { idle: B.idle, right: B.right, sweep: B.sweep, skill: B.skill, greedy: B.greedy };
const SEEDS = [1, 2, 3, 12345, 0xffffffff];

test("V07/Q01: same config + input list → same result and finalHash (every bot); seed changes the run", () => {
  for (const [name, mk] of Object.entries(BOTS)) {
    const a = runBot(runnerFactory, cfg(), CAT, mk());
    assert.ok(a.result, name);
    const b = replay(runnerFactory, cfg(), CAT, a.inputs);
    assert.deepEqual(b.result(), a.result, name);
    assert.equal(b.snapshot().hash, a.session.snapshot().hash, name);
    assert.equal(a.result.finalHash, stateHash(a.session.snapshot().state), name);
  }
  const hashes = new Set(SEEDS.map(seed => runBot(runnerFactory, cfg({ seed }), CAT, B.idle()).result.finalHash));
  assert.ok(hashes.size > 1, "spread spawns depend on the seed");
});

test("V07: A/B sessions advanced tick-interleaved = each run alone", () => {
  const soloA = runBot(runnerFactory, cfg({ seed: 7 }), CAT, B.sweep());
  const soloB = runBot(runnerFactory, cfg({ seed: 8, runId: "run-2" }), CAT, B.greedy());
  const a = runnerFactory.create(cfg({ seed: 7 }), CAT), b = runnerFactory.create(cfg({ seed: 8, runId: "run-2" }), CAT);
  const n = Math.max(soloA.inputs.length, soloB.inputs.length);
  for (let i = 0; i < n; i++) {
    if (i < soloA.inputs.length) a.step(soloA.inputs[i]);
    if (i < soloB.inputs.length) b.step(soloB.inputs[i]);
  }
  assert.deepEqual(a.result(), soloA.result);
  assert.deepEqual(b.result(), soloB.result);
});

test("V09: the same tick inputs fed 1/2/5 ticks per frame → identical result", () => {
  const base = runBot(runnerFactory, cfg(), CAT, B.greedy());
  for (const per of [1, 2, 5]) {
    const s = replayFramed(runnerFactory, cfg(), CAT, base.inputs, per);
    assert.deepEqual(s.result(), base.result, `per frame ${per}`);
  }
});

test("V10: project()/drainCues() called 100× change nothing (snapshot hash, RNG cursor, result)", () => {
  const s = runnerFactory.create(cfg(), CAT);
  for (let t = 1; t <= 800; t++) s.step({ tick: t, move: { kind: "axis", value: Math.sin(t / 40) }, skill: t % 200 === 0 });
  const before = s.snapshot();
  for (let i = 0; i < 100; i++) { s.project(); s.drainCues(); s.result(); }
  const after = s.snapshot();
  assert.equal(after.hash, before.hash);
  assert.equal(after.rngState, before.rngState);
  // isolation over a whole run: extra reads between every tick do not change the outcome
  const plain = runBot(runnerFactory, cfg(), CAT, B.sweep());
  const noisy = runBot(runnerFactory, cfg(), CAT, B.sweep(), { hooks: { after: (ss) => { for (let i = 0; i < 3; i++) { ss.project(); ss.drainCues(); ss.snapshot(); } } } });
  assert.deepEqual(noisy.result, plain.result);
  assert.deepEqual(noisy.hashes, plain.hashes);
});

test("SV02-b: snapshot → restore → continue at any tick = uninterrupted run; restore refuses other catalog / corrupted checkpoints", () => {
  const full = runBot(runnerFactory, cfg(), CAT, B.skill());
  assert.ok(full.inputs.length > 600);
  for (const cut of [1, 2, 150, 299, 300, 751, full.inputs.length - 1]) {
    const s = runnerFactory.create(cfg(), CAT);
    for (const i of full.inputs.slice(0, cut)) s.step(i);
    const cp = JSON.parse(JSON.stringify(s.snapshot()));          // through JSON, like the save store
    const r = runnerFactory.restore(cp, CAT);
    assert.equal(r.snapshot().hash, cp.hash, `cut ${cut}`);
    for (const i of full.inputs.slice(cut)) r.step(i);
    assert.deepEqual(r.result(), full.result, `cut ${cut}`);
  }
  const s = runnerFactory.create(cfg(), CAT);
  for (const i of full.inputs.slice(0, 200)) s.step(i);
  const cp = s.snapshot();
  assert.throws(() => runnerFactory.restore(cp, { ...CAT, catalogId: "fx_other" }), TypeError);
  assert.throws(() => runnerFactory.restore({ ...cp, config: { ...cp.config, catalogId: "fx_other" } }, CAT), TypeError);
  assert.throws(() => runnerFactory.restore({ ...cp, state: { ...cp.state, count: cp.state.count + 1 } }, CAT), TypeError);
  assert.throws(() => runnerFactory.restore({ ...cp, rngState: (cp.rngState + 1) >>> 0 }, CAT), TypeError);
  // the restored session owns its own copy: stepping it does not move the checkpoint
  const r = runnerFactory.restore(cp, CAT);
  r.step(full.inputs[200]);
  assert.equal(stateHash(cp.state), cp.hash);
});

test(`V22: every bot ends within maxTicks on every seed (hash recorded every ${HASH_EVERY} ticks)`, () => {
  for (const seed of SEEDS) for (const [name, mk] of Object.entries(BOTS)) for (const loadout of [F.loadout(), L]) {
    const run = runBot(runnerFactory, cfg({ seed, loadout }), CAT, mk());
    assert.ok(run.result, `${name} seed ${seed}`);
    assert.ok(run.result.ticks <= cfg().maxTicks, `${name} seed ${seed}`);
    assert.equal(run.hashes.length, Math.floor(run.result.ticks / HASH_EVERY));
  }
  // an unwinnable boss still terminates by the time limit
  const wall = runBot(runnerFactory, cfg({ maxTicks: 1500 }), F.deepFreeze(F.fullCatalog({ bossHp: 1e12 })), B.idle());
  assert.equal(wall.result.ticks <= 1500, true);
  const cont = drive(wall.session, B.idle());
  assert.equal(cont.inputs.length, 0);
});
