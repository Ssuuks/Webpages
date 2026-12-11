// DIP-09 §4 · DD34 — battle fixed slot table (UX-owned constant). Battle elements that the catalog does
// not reference by `spriteId` (cells, hazards, projectiles, shared vfx, HUD) pick their registry slot
// here. Keys are contract kinds (catalog.ts CellSchema / HazardSchema); values are art-delivery
// assetKeys. No slot name outside this table is invented. "no-demand" rows draw the builtin neutral
// shape (resolve → absent until the art director registers a demand). AS01-c checks coverage.
import type { Catalog } from "../../contracts/catalog.ts";
import type { EntityProjection } from "../../contracts/battle.ts";

type Authored = Extract<Catalog["encounters"][number], { kind: "authored" }>;
export type CellKind = Authored["rows"][number]["cells"][number]["kind"];
export type HazardKind = Authored["hazards"][number]["kind"];
export type Scope = "V0" | "V1" | "V2" | "V3";

/** none = never drawn (explicit row); slot = registry slot; no-demand = neutral until art registers one */
export type SlotRule =
  | Readonly<{ kind: "none" }>
  | Readonly<{ kind: "slot"; key: string; scope: Scope }>
  | Readonly<{ kind: "no-demand"; request: Scope }>;

const slot = (key: string, scope: Scope): SlotRule => ({ kind: "slot", key, scope });
const noDemand = (request: Scope): SlotRule => ({ kind: "no-demand", request });

/** Cell kinds. `gate` has variants by op/sign, so it maps to a sub-table. */
export const CELL_SLOTS: Readonly<{
  [K in CellKind]: K extends "gate"
    ? Readonly<{ addPositive: SlotRule; addNegative: SlotRule; mul: SlotRule; div: SlotRule }>
    : SlotRule
}> = Object.freeze({
  empty: { kind: "none" },
  gate: Object.freeze({
    addPositive: slot("battle.gate.add.positive", "V0"),
    addNegative: slot("battle.gate.add.negative", "V0"),
    mul: slot("battle.gate.mul", "V0"),
    div: noDemand("V2"),
  }),
  "fire-gate": slot("battle.obstacle.shot-gate", "V1"),
  wall: slot("battle.obstacle.wall", "V1"),
  crate: slot("battle.obstacle.crate", "V1"),
  cage: slot("battle.obstacle.cage", "V1"),
  lucky: noDemand("V3"),
});

/** Hazard kinds. `drum` has two pictures for one contract kind (still / rolling). */
export const HAZARD_SLOTS: Readonly<{
  [K in HazardKind]: K extends "drum" ? Readonly<{ still: SlotRule; rolling: SlotRule }> : SlotRule
}> = Object.freeze({
  saw: slot("battle.obstacle.saw", "V3"),
  drum: Object.freeze({ still: slot("battle.obstacle.drum", "V3"), rolling: slot("battle.obstacle.drum-roll", "V3") }),
  pool: slot("battle.hazard.poison-pool", "V3"),
  fog: noDemand("V3"),
  mine: noDemand("V3"),
  fire: slot("battle.hazard.fire", "V3"),
  rock: slot("battle.obstacle.boulder", "V3"),
  pad: noDemand("V3"),
  wind: noDemand("V3"),
  fork: noDemand("V2"),
  lanes: noDemand("V3"),
  door: slot("battle.obstacle.armored-door", "V2"),
  shutter: slot("battle.obstacle.shutter", "V3"),
});

/** Shared battle slots (projectile, vfx, HUD). */
export const COMMON_SLOTS = Object.freeze({
  projectile: slot("battle.projectile.normal", "V0"),
  hit: slot("vfx.battle.hit", "V0"),
  bossWarning: slot("vfx.boss.warning", "V0"),
  crownBreak: slot("vfx.crown.break", "V1"),
  hud: slot("ui.battle.hud", "V0"),
  result: slot("ui.battle.result", "V0"),
  controls: slot("ui.common.controls", "V0"),
} satisfies Record<string, SlotRule>);

const HAZARD_KIND_SET: ReadonlySet<string> = new Set(Object.keys(HAZARD_SLOTS));
const isHazardKind = (k: string): k is HazardKind => HAZARD_KIND_SET.has(k);

/** sprite lookups for catalog-referenced elements (enemy/boss spriteId); built once per catalog */
export type SpriteIndex = Readonly<{ enemy: ReadonlyMap<string, string | null>; boss: ReadonlyMap<string, string | null> }>;
export function spriteIndex(catalog: Catalog): SpriteIndex {
  return {
    enemy: new Map(catalog.enemies.map(e => [e.id, e.spriteId])),
    boss: new Map(catalog.bosses.map(b => [b.id, b.spriteId])),
  };
}

/** Slot to resolve for an entity. null = draw nothing (explicit none) — never for collidable kinds.
 * `moving` distinguishes the rolling drum picture (display only). Unknown hazard strings and entities
 * without a slot resolve to `absent` (dev label + neutral shape). */
export function slotFor(e: EntityProjection, sprites: SpriteIndex, moving = false): Readonly<{ rule: SlotRule; key: string | null }> {
  const ruleKey = (rule: SlotRule) => ({ rule, key: rule.kind === "slot" ? rule.key : null });
  switch (e.kind) {
    case "gate": {
      const g = CELL_SLOTS.gate;
      return ruleKey(e.op === "add" ? (e.value >= 0 ? g.addPositive : g.addNegative) : e.op === "mul" ? g.mul : g.div);
    }
    case "fire-gate": return ruleKey(CELL_SLOTS["fire-gate"]);
    case "wall": return ruleKey(CELL_SLOTS.wall);
    case "crate": return ruleKey(CELL_SLOTS.crate);
    case "cage": return ruleKey(CELL_SLOTS.cage);
    case "door": return ruleKey(HAZARD_SLOTS.door);
    case "hazard": {
      if (!isHazardKind(e.hazard)) return { rule: noDemand("V3"), key: null };
      if (e.hazard === "drum") return ruleKey(moving ? HAZARD_SLOTS.drum.rolling : HAZARD_SLOTS.drum.still);
      return ruleKey(HAZARD_SLOTS[e.hazard]);
    }
    case "projectile": return ruleKey(COMMON_SLOTS.projectile);
    case "enemy": { const k = sprites.enemy.get(e.enemyId) ?? null; return { rule: k ? slot(k, "V0") : noDemand("V0"), key: k }; }
    case "boss": { const k = sprites.boss.get(e.bossId) ?? null; return { rule: k ? slot(k, "V0") : noDemand("V0"), key: k }; }
    case "facility": return { rule: noDemand("V2"), key: null };
  }
}

/** Every assetKey named by the table (AS01-c compares these with the delivery demands). */
export function tableKeys(): readonly string[] {
  const out: string[] = [];
  const add = (r: SlotRule) => { if (r.kind === "slot") out.push(r.key); };
  for (const [k, v] of Object.entries(CELL_SLOTS)) {
    if (k === "gate") Object.values(v as Record<string, SlotRule>).forEach(add); else add(v as SlotRule);
  }
  for (const [k, v] of Object.entries(HAZARD_SLOTS)) {
    if (k === "drum") Object.values(v as Record<string, SlotRule>).forEach(add); else add(v as SlotRule);
  }
  Object.values(COMMON_SLOTS).forEach(add);
  return out;
}
