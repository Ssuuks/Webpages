/** V0-06 Runner course (DIP-04 §1 course.ts): authored encounter → rows/spawn state, and the explicit
 * "what this engine version can run" check.
 * V0 runs authored encounters with rows of empty/gate/fire-gate/wall/crate cells, walker/runner/brute
 * spawns and a boss whose patterns are slam/charge/summon/shield. Everything else (generated encounters
 * — DIP-04 §9 HOLD, hazards, cage/lucky cells, other behaviors/patterns/kit kinds/ammo effects) is added by
 * later cards. The factory REFUSES a config that needs one (`unsupported`), so no feature is ever a silent
 * no-op (squad-next/AGENTS.md: no blanket stubs).
 * Pure: no RNG/clock; catalog and config are never mutated.
 */
import type { Catalog } from "../../contracts/catalog.ts";
import type { RunnerConfig } from "../../contracts/battle.ts";
import { SUPPORTED_BEHAVIORS } from "../common/enemy.ts";
import { unsupportedBossPatterns, type BossDef } from "../common/boss.ts";
import { unsupportedKitKinds } from "../common/kit.ts";
import type { EnemyDef } from "../common/enemy.ts";
import type { CellState, RowState } from "./state.ts";

export type EncounterDef = Catalog["encounters"][number];
export type AuthoredEncounter = Extract<EncounterDef, { kind: "authored" }>;

const SUPPORTED_CELLS: ReadonlySet<string> = new Set(["empty", "gate", "fire-gate", "wall", "crate"]);

/** Thrown when a config needs a feature this engine version does not implement yet. */
export class UnsupportedBattleError extends Error {
  readonly unsupported: readonly string[];
  constructor(unsupported: readonly string[]) {
    super(`unsupported: ${unsupported.join(", ")}`);
    this.name = "UnsupportedBattleError";
    this.unsupported = unsupported;
  }
}

/** Resolved, validated lookups the session needs. */
export type Course = Readonly<{
  encounter: AuthoredEncounter;
  boss: BossDef;
  enemies: ReadonlyMap<string, EnemyDef>;
}>;

function byId<T extends { readonly id: string }>(list: readonly T[], id: string, what: string): T {
  const v = list.find(e => e.id === id);
  if (!v) throw new TypeError(`runner: unknown ${what} ${id}`);
  return v;
}

/** Validate config × catalog and resolve the course. Throws TypeError for broken references and
 * UnsupportedBattleError (sorted, unique list) for features not implemented in this version. */
export function resolveCourse(config: RunnerConfig, catalog: Catalog): Course {
  if (config.catalogId !== catalog.catalogId) throw new TypeError("runner: config.catalogId ≠ catalog.catalogId");
  const enc = byId(catalog.encounters, config.encounterId, "encounter");
  const out = new Set<string>();
  if (enc.kind !== "authored") {
    out.add(`encounter-generator:${enc.generator}`);
    throw new UnsupportedBattleError([...out]);
  }
  if (!(enc.lengthM > enc.arenaZ) || !(enc.arenaZ > 0)) throw new TypeError(`runner: encounter ${enc.id} needs 0 < arenaZ < lengthM`);
  if (!(enc.speed > 0) || !(enc.edge > 0) || !(enc.soldierHp > 0)) throw new TypeError(`runner: encounter ${enc.id} speed/edge/soldierHp`);
  for (const h of enc.hazards) out.add(`hazard:${h.kind}`);
  for (const r of enc.rows) for (const c of r.cells) if (!SUPPORTED_CELLS.has(c.kind)) out.add(`cell:${c.kind}`);
  const boss = byId(catalog.bosses, enc.bossId, "boss");
  for (const k of unsupportedBossPatterns(boss)) out.add(`boss-pattern:${k}`);
  const enemyIds = new Set<string>(enc.spawns.map(s => s.enemyId));
  for (const ph of boss.phases) for (const p of ph.patterns) if (p.kind === "summon") enemyIds.add(p.enemyId);
  const enemies = new Map<string, EnemyDef>();
  for (const id of [...enemyIds].sort()) {
    const def = byId(catalog.enemies, id, "enemy");
    enemies.set(id, def);
    if (!SUPPORTED_BEHAVIORS.has(def.behavior)) out.add(`enemy-behavior:${def.behavior}`);
  }
  for (const k of unsupportedKitKinds(config.loadout)) out.add(`kit:${k}`);
  const ammo = byId(catalog.ammo, config.loadout.ammo.ammoId, "ammo");
  if (ammo.effect.kind !== "none") out.add(`ammo-effect:${ammo.effect.kind}`);   // other AmmoEffect kinds: V3-03
  if (out.size > 0) throw new UnsupportedBattleError([...out].sort());
  return { encounter: enc, boss, enemies };
}

/** Row state in course order (stable sort by z; equal z keeps data order). Ids are assigned from nextId. */
export function buildRows(enc: AuthoredEncounter, nextId: number): { rows: RowState[]; nextId: number } {
  const order = enc.rows.map((r, i) => ({ r, i })).sort((a, b) => a.r.z - b.r.z || a.i - b.i);
  let id = nextId;
  const rows: RowState[] = order.map(({ r }) => ({
    z: r.z, done: false,
    cells: r.cells.map((c): CellState => {
      const base: CellState = { id: id++, kind: "empty", op: null, value: 0, max: 0, perHit: 0, hp: null, maxHp: null, troops: 0 };
      switch (c.kind) {
        case "empty": return base;
        case "gate": return { ...base, kind: "gate", op: c.op, value: c.value };
        case "fire-gate": return { ...base, kind: "fire-gate", op: "add", value: c.value, max: c.max, perHit: c.perHit };
        case "wall": return { ...base, kind: "wall", hp: c.hp, maxHp: c.hp };
        case "crate": return { ...base, kind: "crate", hp: c.hp, maxHp: c.hp, troops: c.troops };
        default: throw new TypeError(`runner: cell ${c.kind} not supported`);   // resolveCourse refused it already
      }
    }),
  }));
  return { rows, nextId: id };
}
