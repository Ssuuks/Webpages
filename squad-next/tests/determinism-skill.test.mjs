// V0-11 (C05/C08) L2 skill real effect — engine evidence for acceptance V06 (work-packages V0-11, DIP-04 §6).
// Chain under test: stage-1 first-win grant (actor) → GameState roster → buildLoadoutSnapshot (leader kit resolved at
// its level) → RunnerConfig built as DIP-04 §3 lists it → Runner session. Same seed, same movement; only the skill
// press differs. The skill bot presses only when the projection says ready (what a skill button would do).
// Kit numbers are the DIP-04 §6 "V0 L2 뭉치 (데이터 예)" provisional shape (UD-01) used as TEST DATA here; product data
// comes from the content compiler (V0-03). Synthetic catalog: tests/fixtures (never in a release bundle).
// HOLD (not covered here): the app start-stage launch (V0-08/V0-10), the skill button on screen (V0-07/V0-10 UX),
// and V06 through the real flow (Playwright).
import test from "node:test";
import assert from "node:assert/strict";
import { parseCatalog } from "../src/contracts/catalog.ts";
import { emptyGameState } from "../src/contracts/state.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { applyGrant } from "../src/domain/grants.ts";
import { buildLoadoutSnapshot } from "../src/domain/roster.ts";
import { runnerFactory } from "../src/battle/runner/session.ts";
import { makeCatalog, src, T } from "./fixtures/catalog-fixture.mjs";
import { ammoNone, boss, encounter, walker } from "./fixtures/runner-fixture.mjs";
import * as B from "./bots/bots.mjs";
import { runBot, replay } from "./bots/run-bot.mjs";

const SPEED = 8;
// Course: the add gate row sits where the squad is while the skill runs (charged at 16 s → z 128, on for 5 s).
const GATE_Z = 140, GATE_ADD = 10;
function catalog() {
  const c = makeCatalog();
  c.encounters = [encounter({
    lengthM: 240, arenaZ: 220, speed: SPEED, soldierHp: 10,
    rows: [{ z: GATE_Z, cells: [{ kind: "gate", op: "add", value: GATE_ADD }] }],
    spawns: [{ z: 60, enemyId: "e_walk", count: 4, x: "spread" }, { z: 180, enemyId: "e_walk", count: 4, x: "spread" }],
  })];
  c.enemies = [walker({ hp: 10 })];
  c.bosses = [boss({ hp: 600, walkSpeed: 1.3 })];
  c.ammo = [ammoNone];
  c.guns = [{ id: "g_basic", name: "Basic", damage: 6, intervalSec: 0.25, rangeM: 30, pierce: 0, maxLevel: 5,
    levelCost: { steps: [] }, damagePerLevel: 0.25, unlock: T, reveal: T, spriteId: null, source: src }];
  c.kits = [{ id: "k_hero", maxLevel: 5, passive: [], supportPassive: [], source: src,
    active: { name: "Synthetic horn", cooldownSec: 16, durationSec: 5, effects: [
      { kind: "damage-mul", value: { lerp: [1.12, 1.25] }, includeGateFire: false },
      { kind: "gate-add-mul", value: { lerp: [1.2, 1.4] } },
    ] } }];
  return deepFreeze(parseCatalog(c));
}
const stage = (c, id) => c.stages.find(s => s.id === id);

/** Game before stage 1 is won: gun owned, leader slot pointing at the not-yet-owned hero. */
function freshGame() {
  const g = emptyGameState(7);
  g.gunLevels = { g_basic: 1 };
  g.loadout = { leader: "hero", supports: [], gunId: "g_basic", ammoId: "a_none" };
  return g;
}
/** Stage-1 first-win grants through the single grant path (identity key actor:<id>). */
function afterStageOneWin(c, g) {
  for (const grant of stage(c, "s_one").firstWinGrants)
    g = applyGrant(g, grant, `actor:${grant.actorId}`, { source: "run", ref: "run-1" }, c).game;
  return g;
}
/** RunnerConfig exactly as DIP-04 §3 start-stage lists it (test helper; the app handler is V0-10). */
function configFor(c, game, stageId, runSeq = 2, seed = 424242) {
  const st = stage(c, stageId), star = c.starRules.find(r => r.id === st.starRuleId);
  return deepFreeze({ mode: st.mode, runId: `run-${runSeq}`, catalogId: c.catalogId, seed,
    loadout: buildLoadoutSnapshot(game, c), stageId, encounterId: st.encounterId,
    par: st.par, starTwoFrac: star.twoFrac, starThreeFrac: star.threeFrac, maxTicks: st.maxTicks, troopCap: st.troopCap });
}
const closeTo = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} ≉ ${b}`);
const castTicks = (r) => r.inputs.filter(i => i.skill).map(i => i.tick);
/** Troop count just after the squad crosses the gate row, read from the projection. */
function troopsAfterGate(c, cfg, bot) {
  const s = runnerFactory.create(cfg, c);
  const z0 = Math.ceil((GATE_Z / SPEED) * 60) + 2;
  for (let t = 1; t <= z0; t++) { const p = s.project(); s.step(bot(p, t)); }
  return s.project().squad.count;
}

test("V0-11: before the hero joins, the L2 snapshot has no leader → no skill on the HUD, presses do nothing", () => {
  const c = catalog(), g = freshGame();
  const cfg = configFor(c, g, "s_two");
  assert.equal(cfg.loadout.leader, null);
  const s = runnerFactory.create(cfg, c);
  assert.equal(s.project().hud.skill, null);
  const pressed = runBot(runnerFactory, cfg, c, (p, tick) => ({ tick, move: null, skill: true })).result;
  const idle = runBot(runnerFactory, cfg, c, B.idle()).result;
  assert.equal(pressed.skillUses, 0);
  assert.deepEqual(pressed, idle);                      // no hidden effect without a leader kit
});

test("V0-11: after the stage-1 first-win grant the L2 snapshot carries the leader kit resolved at level 1", () => {
  const c = catalog();
  const g = afterStageOneWin(c, freshGame());
  assert.deepEqual(g.roster.hero, { level: 1, rank: 1, shards: 0 });
  const L = configFor(c, g, "s_two").loadout;
  assert.equal(L.leader.actorId, "hero"); assert.equal(L.leader.level, 1);
  assert.equal(L.leader.active.cooldownSec, 16); assert.equal(L.leader.active.durationSec, 5);
  const [dmg, gate] = L.leader.active.effects;
  assert.equal(dmg.kind, "damage-mul"); closeTo(dmg.value, 1.12);
  assert.equal(gate.kind, "gate-add-mul"); closeTo(gate.value, 1.2);
  // level 5 (maxLevel) resolves to the other end of the lerp
  const g5 = { ...g, roster: { ...g.roster, hero: { level: 5, rank: 1, shards: 0 } } };
  const [d5, g5e] = configFor(c, g5, "s_two").loadout.leader.active.effects;
  closeTo(d5.value, 1.25); closeTo(g5e.value, 1.4);
});

test("V06: same seed and movement — using the skill changes the result (uses ≥ 1)", () => {
  const c = catalog();
  const cfg = configFor(c, afterStageOneWin(c, freshGame()), "s_two");
  const withSkill = runBot(runnerFactory, cfg, c, B.skill());
  const without = runBot(runnerFactory, cfg, c, B.idle());
  const a = withSkill.result, b = without.result;
  assert.equal(a.outcome, "win"); assert.equal(b.outcome, "win");
  assert.ok(a.skillUses >= 1, `uses ${a.skillUses}`);
  assert.equal(b.skillUses, 0);
  // first press on the input right after the charge is full (16 s = tick 960), not earlier
  assert.equal(castTicks(withSkill)[0], 16 * 60 + 1);
  // "결과 차이 > 0": the boss falls sooner and more troops remain; the run hashes differ
  assert.ok(a.ticks < b.ticks, `ticks ${a.ticks} < ${b.ticks}`);
  assert.ok(a.remainingTroops > b.remainingTroops, `troops ${a.remainingTroops} > ${b.remainingTroops}`);
  assert.notEqual(a.finalHash, b.finalHash);
  // determinism: the recorded skill run replays to the same result
  assert.deepEqual(replay(runnerFactory, cfg, c, withSkill.inputs).result(), a);
});

test("V06: gate-add-mul while the skill runs — the positive add gate gives ceil(value × 1.2) instead of value", () => {
  const c = catalog();
  const cfg = configFor(c, afterStageOneWin(c, freshGame()), "s_two");
  const withSkill = troopsAfterGate(c, cfg, B.skill());
  const without = troopsAfterGate(c, cfg, B.idle());
  assert.equal(withSkill - without, Math.ceil(GATE_ADD * 1.2) - GATE_ADD);
});

test("V06: the skill cast is visible to the screen — skill-ready then skill-cast / skill-end cues for the leader", () => {
  const c = catalog();
  const cfg = configFor(c, afterStageOneWin(c, freshGame()), "s_two");
  const s = runnerFactory.create(cfg, c);
  const cues = [];
  const bot = B.skill();
  for (let t = 1; t <= 16 * 60 + 5 * 60 + 2 && s.result() === null; t++) {
    s.step(bot(s.project(), t));
    cues.push(...s.drainCues().filter(q => q.kind.startsWith("skill-")));
  }
  assert.deepEqual(cues.map(q => [q.kind, q.actorId]), [["skill-ready", "hero"], ["skill-cast", "hero"], ["skill-end", "hero"]]);
  assert.equal(cues[1].tick, cues[0].tick + 1);        // ready shows in the projection, the next input presses
  assert.equal(cues[2].tick - cues[1].tick, 5 * 60);    // durationSec 5
});
