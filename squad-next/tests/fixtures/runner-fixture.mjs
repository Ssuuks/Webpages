// Synthetic runner fixtures (V0-06). Test-only: never copied into a release bundle. Ids, numbers and shapes
// are NOT product data or balance (UD-01 provisional data comes from the content compiler, not from here).
import { makeCatalog, src, T } from "./catalog-fixture.mjs";

export const CATALOG_ID = "fx_catalog";

export const walker = (over = {}) => ({ id: "e_walk", tier: "basic", behavior: "walker", hp: 10, speed: 1, radius: 0.5, armor: 0,
  params: { home: 0.9, homeDist: 24 }, spriteId: null, source: src, ...over });

/** Encounter: straight course, no rows/spawns unless given; boss at lengthM, arena at arenaZ. */
export const encounter = (over = {}) => ({ kind: "authored", id: "enc_one", lengthM: 120, speed: 8, edge: 4.4, soldierHp: 1,
  rows: [], hazards: [], spawns: [], arenaZ: 100, bossId: "b_one", backgroundId: null, source: src, ...over });

export const slam = (over = {}) => ({ kind: "slam", warnSec: 0.8, width: 2, cost: 3, everySec: 3, ...over });
export const boss = (over = {}) => ({ id: "b_one", name: "Synthetic boss", hp: 200, radius: 1.5, hitHalfWidth: 1.5, walkSpeed: 1.3,
  phases: [{ belowHpFrac: 1, patterns: [] }], crownBreak: false, spriteId: null, source: src, ...over });

export const ammoNone = { id: "a_none", name: "Plain", effect: { kind: "none" }, acquire: { kind: "default" }, reveal: T, iconId: null, source: src };

/** Full catalog (valid for parseCatalog) with the runner parts replaced. */
export function runnerCatalog({ enc = encounter(), enemies = [walker()], bossDef = boss(), ammo = [ammoNone] } = {}) {
  return { ...makeCatalog(), catalogId: CATALOG_ID, encounters: [enc], enemies, bosses: [bossDef], ammo };
}

export const leader = (over = {}) => ({ actorId: "hero", kitId: "k_hero", level: 1, rank: 1, passive: [],
  active: { cooldownSec: 2, durationSec: 1, effects: [{ kind: "damage-mul", value: 1.5, includeGateFire: false }] }, ...over });

export const loadout = (over = {}) => ({
  leader: null, supports: [],
  gun: { gunId: "g_basic", level: 1, damage: 6, intervalSec: 0.25, rangeM: 30, pierce: 0 },
  ammo: { ammoId: "a_none", effectMul: 1 },
  startTroops: 10, fireMul: 1, supplyMul: 1, coinGainPct: 0, specials: [], ...over,
});

export const config = (over = {}) => ({
  mode: "campaign", runId: "run-1", catalogId: CATALOG_ID, seed: 12345, loadout: loadout(),
  stageId: "s_one", encounterId: "enc_one", par: 30, starTwoFrac: 0.55, starThreeFrac: 0.9,
  maxTicks: 7200, troopCap: 999, ...over,
});

/** A course meant to end in a boss fight: a + gate row, a wall row, a crate row, two spread walker waves,
 * a boss with slam (phase 0) and slam + summon (phase 1, ≤ 50 %). */
export function fullCatalog({ bossHp = 200 } = {}) {
  return runnerCatalog({
    enc: encounter({
      rows: [
        { z: 15, cells: [{ kind: "gate", op: "add", value: 8 }, { kind: "gate", op: "div", value: 2 }] },
        { z: 35, cells: [{ kind: "fire-gate", value: 1, perHit: 1, max: 10 }, { kind: "wall", hp: 4 }, { kind: "empty" }] },
        { z: 55, cells: [{ kind: "crate", hp: 12, troops: 5 }, { kind: "gate", op: "mul", value: 2 }] },
      ],
      spawns: [
        { z: 40, enemyId: "e_walk", count: 4, x: "spread" },
        { z: 70, enemyId: "e_walk", count: 3, x: "spread" },
        { z: 85, enemyId: "e_walk", count: 1, x: 0 },
      ],
    }),
    bossDef: boss({
      hp: bossHp, crownBreak: true,
      phases: [
        { belowHpFrac: 1, patterns: [slam()] },
        { belowHpFrac: 0.5, patterns: [slam({ everySec: 2 }), { kind: "summon", enemyId: "e_walk", count: 2, everySec: 2.5 }] },
      ],
    }),
  });
}

export const deepFreeze = (o) => { if (o && typeof o === "object") { Object.values(o).forEach(deepFreeze); Object.freeze(o); } return o; };
export const idle = (tick) => ({ tick, move: null, skill: false });
