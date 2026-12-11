import test from "node:test";
import assert from "node:assert/strict";
import { abandonedResult } from "../src/contracts/battle.ts";

const loadout = { leader: { actorId: "hero", kitId: "k", level: 1, rank: 1, passive: [], active: null },
  supports: [{ actorId: "ally", kitId: "k2", level: 1, rank: 1, passive: [] }],
  gun: { gunId: "g", level: 1, damage: 6, intervalSec: 0.1, rangeM: 30, pierce: 0 },
  ammo: { ammoId: "a", effectMul: 1 }, startTroops: 10, fireMul: 1, supplyMul: 1, coinGainPct: 5, specials: [] };
const base = { runId: "run-3", rulesId: "r1", catalogId: "c1", seed: 1, loadout };

test("Q07/SV02: catalog-mismatch abandon yields a zero-stat aborted result per mode without a session", () => {
  const runner = abandonedResult({ config: { ...base, mode: "campaign", stageId: "s", encounterId: "e", par: 30,
    starTwoFrac: 0.55, starThreeFrac: 0.9, maxTicks: 100, troopCap: 99 }, tick: 42, rngState: 7, state: {}, hash: "h" });
  assert.deepEqual([runner.outcome, runner.stars, runner.stageId, runner.ticks, runner.finalHash, runner.leaderId, runner.coinGainPct],
    ["aborted", 0, "s", 42, "h", "hero", 5]);
  assert.deepEqual(runner.supportIds, ["ally"]);
  const endless = abandonedResult({ config: { ...base, mode: "endless", encounterId: "e", troopCap: 99, maxTicks: 9,
    cardIds: [], relicIds: [] }, tick: 1, rngState: 1, state: null, hash: "h" });
  assert.deepEqual([endless.outcome, endless.segmentsCleared, endless.relicsCollected], ["aborted", 0, []]);
  const defense = abandonedResult({ config: { ...base, mode: "defense", alarmId: "raid@1", encounterId: "d",
    guard: { classes: [], facilities: [] }, maxTicks: 9 }, tick: 1, rngState: 1, state: null, hash: "h" });
  assert.deepEqual([defense.outcome, defense.alarmId, defense.facilities], ["aborted", "raid@1", []]);
});
