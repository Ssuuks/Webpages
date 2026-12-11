/** DT01/EV01/AS01: immutable, approved runtime catalog for the WHOLE product (V0–V3).
 * Produced only by the content compiler (tools/content) from owner sources; the browser never
 * reads markdown. Every section exists from V0; a section that has no approved data yet is empty,
 * and code paths that need it fail closed (locked feature / unknown condition / HOLD build).
 *
 * Ownership of values: narrative/cast owners → scenes/speakers/ambient/hints; growth policy owner →
 * conditions/grants/caps; balance owner → numeric tables (status "provisional" only in dev profile);
 * art director → asset registry (compiled from the art delivery manifest: approved bindings only).
 * Engine code never hardcodes any of these values.
 * See squad/work/base-remaster/br-c-design/01-data-contract.md for field semantics and ranges.
 */
import { z } from "zod";
import { ConditionSchema, factsOf, metricsOf, usesContext } from "./condition.ts";
import type { Condition } from "./condition.ts";
import {
  defId, ref, registerDef, withCollector, deepFreeze, firstIssue, Id, Text, Int, Nat, Pos, Real, Frac,
  RelPath, Sha256Hex,
} from "./schema.ts";
import type { DeepReadonly, RefKind } from "./schema.ts";

/* ---------------- shared value shapes ---------------- */
export const SourceRefSchema = z.object({
  path: RelPath, anchor: Text, approvalRef: Text,
  /** provisional: legacy-derived or unapproved value usable only in a dev-profile catalog. */
  status: z.enum(["approved", "provisional"]),
}).strict();
export type SourceRef = z.infer<typeof SourceRefSchema>;

/** Level-scaled scalar. lerp: linear from level 1 to maxLevel of the owning def; table: index level-1 (last value repeats). */
export const ScalarSchema = z.union([
  Real,
  z.object({ lerp: z.tuple([Real, Real]) }).strict(),
  z.object({ table: z.array(Real).min(1) }).strict(),
]);
export type Scalar = z.infer<typeof ScalarSchema>;

export const PriceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("currency"), id: ref("currency"), amount: Pos }).strict(),
  z.object({ kind: z.literal("item"), id: ref("item"), amount: Pos }).strict(),
  /** the target actor's own shards; valid only in growth.heroRank costs (checked by parseCatalog) */
  z.object({ kind: z.literal("shards"), amount: Pos }).strict(),
]);
export const CostSchema = z.array(PriceSchema).max(4); // all prices required together; [] = free
export type Cost = z.infer<typeof CostSchema>;
/** steps[k] = cost to go from level k+1 to k+2. Max reachable level = steps.length + 1 (caps may lower it). */
export const CostTableSchema = z.object({ steps: z.array(CostSchema) }).strict();
/** Effective value = max(value) over rules whose `when` is true; 0 when none is true. */
export const CapRuleSchema = z.object({ when: ConditionSchema, value: Nat }).strict();

export const NpcStage = z.enum(["discovered", "accompanying", "settled"]);
export const GrantSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("actor"), actorId: ref("actor") }).strict(),          // combat ownership
  z.object({ kind: z.literal("npc-stage"), actorId: ref("actor"), stage: NpcStage }).strict(),
  z.object({ kind: z.literal("currency"), id: ref("currency"), amount: Pos }).strict(),
  z.object({ kind: z.literal("item"), id: ref("item"), amount: Pos }).strict(),
]);
export type Grant = z.infer<typeof GrantSchema>;

const cond = ConditionSchema;

/* ---------------- features / progress ---------------- */
/** Closed set of feature ids the engine knows. A feature absent from the catalog is locked. */
export const FEATURE_IDS = [
  "town", "upgrades", "hero-growth", "leader-select", "loadout-gun", "loadout-ammo",
  "guard", "defense-direct", "defense-auto", "defense-delegate", "facilities",
  "call", "dispatch", "research", "development", "shop", "decor",
  "camp", "plaza", "bond", "codex", "replay", "patrol", "endless", "relics",
] as const;
export const FeatureDefSchema = z.object({
  id: z.enum(FEATURE_IDS).transform(v => { registerDef("feature", v); return v; }),
  unlock: cond, source: SourceRefSchema,
}).strict();
export const MilestoneDefSchema = z.object({ id: defId("milestone"), source: SourceRefSchema }).strict();
export const WorldDefSchema = z.object({
  id: defId("world"), cycle: Int.refine(v => v >= 1 && v <= 3), order: Nat, name: Text, source: SourceRefSchema,
}).strict();
export const StarRuleSchema = z.object({ id: defId("star-rule"), twoFrac: Frac, threeFrac: Frac }).strict()
  .refine(r => r.twoFrac <= r.threeFrac, "twoFrac <= threeFrac");
export const StageDefSchema = z.object({
  id: defId("stage"), worldId: ref("world"), cycle: Int.refine(v => v >= 1 && v <= 3), localIndex: Pos,
  mode: z.enum(["campaign", "patrol"]), encounterId: ref("encounter"), unlock: cond,
  par: Pos, starRuleId: ref("star-rule"), maxTicks: Pos, troopCap: Pos,
  winMilestones: z.array(ref("milestone")), firstWinGrants: z.array(GrantSchema),
  rewardTableId: ref("reward-table"), hintIds: z.array(ref("hint")), source: SourceRefSchema,
}).strict();
/** complete=true only when the owner approved the final member list (e.g. all C1 stages). */
export const StageSetSchema = z.object({
  id: defId("stage-set"), stageIds: z.array(ref("stage")).min(1), complete: z.boolean(), source: SourceRefSchema,
}).strict();
export const HintSchema = z.object({ id: defId("hint"), text: Text, source: SourceRefSchema }).strict();

/* ---------------- battle content ---------------- */
export const CellSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("empty") }).strict(),
  z.object({ kind: z.literal("gate"), op: z.enum(["add", "mul", "div"]), value: Int }).strict(),
  /** sniping gate: value rises by perHit per bullet hit up to max (before the squad crosses).
   * The gate absorbs the bullet even at max; crossing uses floor(current value), including negative values. */
  z.object({ kind: z.literal("fire-gate"), value: Int, perHit: Pos, max: Int }).strict(),
  z.object({ kind: z.literal("wall"), hp: Pos }).strict(),
  /** On destruction, Runner adds floor(troops × resolved supplyMul), capped at troopCap. */
  z.object({ kind: z.literal("crate"), hp: Pos, troops: Nat }).strict(),
  z.object({ kind: z.literal("cage"), hp: Pos, specialId: ref("special") }).strict(),
  /** lucky box (legacy crate reward 'lucky', core.js L5392~5408): size fixed by data/generator, never
   * rolled on break. 0 = trap (troop loss), 1 = small (+coins, troops), 2 = medium, 3 = big (DIP-04 §4.2).
   * Boxes sharing `group` are a pick-one set: breaking one seals the others in that group. */
  z.object({ kind: z.literal("lucky"), hp: Pos, size: Int.refine(v => v >= 0 && v <= 3, "size 0..3"), group: Id.nullable() }).strict(),
]);
export const RowSchema = z.object({ z: Real.refine(v => v >= 0), cells: z.array(CellSchema).min(1).max(3) }).strict();
export const HazardSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("saw"), z0: Real, z1: Real, x: Real, width: Real, cost: Pos }).strict(),
  z.object({ kind: z.literal("drum"), z: Real, x: Real, speed: Real, hp: Pos, explode: z.boolean() }).strict(),
  z.object({ kind: z.literal("pool"), z0: Real, z1: Real, x: Real, width: Real, lossPerSec: Real }).strict(),
  z.object({ kind: z.literal("fog"), z0: Real, z1: Real }).strict(),
  z.object({ kind: z.literal("mine"), z: Real, x: Real, cost: Pos }).strict(),
  z.object({ kind: z.literal("fire"), z0: Real, z1: Real, x: Real, width: Real, lossPerSec: Real }).strict(),
  z.object({ kind: z.literal("rock"), z: Real, x: Real, warnSec: Real, cost: Pos }).strict(),
  z.object({ kind: z.literal("pad"), z0: Real, z1: Real, x: Real, width: Real, mul: Real }).strict(),
  z.object({ kind: z.literal("wind"), z0: Real, z1: Real, push: Real }).strict(),
  z.object({ kind: z.literal("fork"), z0: Real, z1: Real, riskySide: z.enum(["left", "right"]) }).strict(),
  z.object({ kind: z.literal("lanes"), z0: Real, z1: Real, openings: z.array(Real) }).strict(),
  z.object({ kind: z.literal("door"), z: Real, hp: Pos }).strict(),
  /** shutter (legacy TRAP3.shutter, shutOpen L6370): an armored door over one lane that is open for
   * openSec in every periodSec (phase 0..1 offsets the cycle). Open: squad and bullets pass. Closed:
   * blocks like a door and can be shot down (hp). */
  z.object({ kind: z.literal("shutter"), z: Real, x: Real, width: Real, hp: Pos, periodSec: Real.refine(v => v > 0, "positive"),
    openSec: Real.refine(v => v > 0, "positive"), phase: Frac }).strict(),
]);
/** Runner: numeric x is shared by all count enemies; spread draws one uniform x per enemy. */
export const SpawnSchema = z.object({
  z: Real, enemyId: ref("enemy"), count: Pos, x: z.union([Real, z.literal("spread")]),
}).strict();
/** Authored Runner: 0 < arenaZ < lengthM; rows have z ≤ arenaZ (parseCatalog).
 * Squad stops at arenaZ; boss starts at (0, lengthM). Rows at arenaZ are processed on entry. */
export const EncounterDefSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("authored"), id: defId("encounter"), lengthM: Real, speed: Real, edge: Real,
    soldierHp: Real, rows: z.array(RowSchema), hazards: z.array(HazardSchema), spawns: z.array(SpawnSchema),
    arenaZ: Real, bossId: ref("boss"), backgroundId: ref("asset:background").nullable(), source: SourceRefSchema,
  }).strict(),
  z.object({
    kind: z.literal("generated"), id: defId("encounter"), generator: z.enum(["campaign-v1", "segment-v1"]),
    params: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]*$/), Real), bossId: ref("boss"),
    enemyPool: z.array(ref("enemy")).min(1), backgroundId: ref("asset:background").nullable(), source: SourceRefSchema,
  }).strict(),
]);
export const EnemyBehavior = z.enum([
  "walker", "runner", "brute", "shield", "ice", "bomber", "leaper", "spitter",
  "thief", "healer", "digger", "cannon", "poison", "splitter",
  /** cart: carries a drum; on death or squad contact the drum explodes (legacy elite 'cart', cartBlast L5177).
   * burner: fire zombie, immune to fire and slow/freeze, drops a fire patch periodically near the squad
   * (legacy elite 'firez', L6415). Semantics and constants: DIP-04 §4.1, §2. */
  "cart", "burner",
]);
/** Exact `params` key set per behavior (DIP-04 §4.1 gives meaning, units and legacy source of each key).
 * parseCatalog rejects missing or extra keys so behavior code never guesses a default. */
const HOMING = ["home", "homeDist"] as const;
export const ENEMY_PARAM_KEYS: Readonly<Record<z.infer<typeof EnemyBehavior>, readonly string[]>> = {
  walker: [...HOMING], runner: [...HOMING], brute: [...HOMING],
  shield: [...HOMING, "frontGunMul"],
  ice: [...HOMING, "gunMul", "blastMul", "slowRadius", "slowSec"],
  bomber: [...HOMING, "touchLossFrac", "blastRadius", "blastDmgSec", "nearLossFrac"],
  leaper: [...HOMING, "triggerM", "crouchSec", "leapM", "leapSec"],
  spitter: ["rangeM", "everySec", "flightSec"],
  thief: ["nearM", "drainPerSec"],
  healer: [...HOMING, "healRadius", "healFracPerSec"],
  digger: [...HOMING, "riseM", "warnSec", "riseRadius", "lossFrac"],
  cannon: ["aheadM", "everySec", "flightSec", "blastRadius", "lossFrac"],
  poison: [...HOMING, "warnSec", "poolRadius", "lifeSec", "lossFrac"],
  splitter: [...HOMING, "kids", "kidHpFrac"],
  cart: [...HOMING],
  burner: [...HOMING, "nearM", "everySec", "patchWidth", "patchLength", "patchSec", "patchLossPerSec"],
};
export const EnemyDefSchema = z.object({
  id: defId("enemy"), tier: z.enum(["basic", "advanced", "elite", "king"]), behavior: EnemyBehavior,
  hp: Real, speed: Real, radius: Real, armor: Frac, params: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]*$/), Real),
  spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();
/* Boss patterns — meaning in DIP-04 §5. 2026-12-11 사용자 확인 (PR #261, legacy core.js @ 750602fb):
 *  charge.speed = dash m/s from the boss toward the squad front after the warning, judged on arrival (legacy dash L5593~5611);
 *  barrage = `shots` spits thrown at the squad x every gapSec, each landing max(warnSec, fair warning) later with
 *  half-width `radius` (legacy volley L5560~5572, spitsUpdate L4581).
 * Widths are not bounded here: the runner refuses a course whose slam/charge/barrage hit width at the troopCap
 * squad leaves no exit inside ±edge (DIP-04 §5 회피 가능성, PR #268 ⑦ P1-5). */
const BossPos = Real.refine(v => v > 0, "positive");
export const BossPatternSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("slam"), warnSec: Real, width: Real, cost: Pos, everySec: Real }).strict(),
  z.object({ kind: z.literal("charge"), warnSec: Real, speed: BossPos, cost: Pos, everySec: Real }).strict(),
  z.object({ kind: z.literal("summon"), enemyId: ref("enemy"), count: Pos, everySec: Real }).strict(),
  z.object({ kind: z.literal("barrage"), shots: Pos, gapSec: BossPos, radius: BossPos, cost: Pos, warnSec: Real, everySec: Real }).strict(),
  z.object({ kind: z.literal("shield"), absorbFrac: Frac, durationSec: Real, everySec: Real }).strict(),
]);
/** walkSpeed (m/s, ≥ 0): the boss walks toward the squad until it reaches it, then clashes (DIP-04 §5;
 * legacy bossUpdate L5766~5797, default walk 1.3 L4211). 2026-12-11 사용자 확인 (PR #261). */
/** hitHalfWidth is the boss bullet hit half-width and the base charge attack half-width (DIP-04 §5). */
export const BossDefSchema = z.object({
  id: defId("boss"), name: Text, hp: Real, radius: Real, hitHalfWidth: Real, walkSpeed: Real.refine(v => v >= 0, "≥ 0"),
  phases: z.array(z.object({ belowHpFrac: Frac, patterns: z.array(BossPatternSchema) }).strict()).min(1),
  crownBreak: z.boolean(), spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();
/** pierce: number of additional ordinary enemy hits per bullet in V0; a row cell or boss absorbs it.
 * V3 gun/ammo-specific overflow, wall penetration, etc. require their own approved rules (DIP-04 §7). */
export const GunDefSchema = z.object({
  id: defId("gun"), name: Text, damage: Real, intervalSec: Real, rangeM: Real, pierce: Nat,
  maxLevel: Pos, levelCost: CostTableSchema, damagePerLevel: Real, unlock: cond, reveal: cond,
  spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();
export const AmmoEffectSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }).strict(),
  z.object({ kind: z.literal("pierce"), count: Pos }).strict(),
  z.object({ kind: z.literal("explode"), radius: Real, frac: Frac }).strict(),
  z.object({ kind: z.literal("freeze"), slowFrac: Frac, durationSec: Real }).strict(),
  z.object({ kind: z.literal("shock"), chain: Pos, frac: Frac }).strict(),
  z.object({ kind: z.literal("corrode"), dps: Real, durationSec: Real, stacks: Pos }).strict(),
  z.object({ kind: z.literal("rapid"), intervalMul: Real, damageMul: Real }).strict(),
  z.object({ kind: z.literal("heal"), convertFrac: Frac }).strict(),
]);
export const AmmoDefSchema = z.object({
  id: defId("ammo"), name: Text, effect: AmmoEffectSchema,
  acquire: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("default") }).strict(),
    z.object({ kind: z.literal("condition"), unlock: cond }).strict(),
    z.object({ kind: z.literal("development"), developmentId: ref("development") }).strict(),
  ]),
  reveal: cond, iconId: ref("asset:icon").nullable(), source: SourceRefSchema,
}).strict();
export const SpecialDefSchema = z.object({
  id: defId("special"), name: Text, role: z.enum(["medic", "sniper", "rocket", "flame"]),
  unlock: cond, maxLevel: Pos, params: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]*$/), ScalarSchema),
  spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();

/* ---------------- actors / kits ---------------- */
export const LossCause = z.enum([
  "gate", "foe", "boss", "wall", "crate", "saw", "drum", "spit", "pool", "fog", "fire", "rock", "mine", "mole", "breach",
]);
export const KitEffectSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("damage-mul"), value: ScalarSchema, includeGateFire: z.boolean() }).strict(),
  z.object({ kind: z.literal("gate-add-mul"), value: ScalarSchema }).strict(),
  z.object({ kind: z.literal("loss-reduction"), causes: z.array(LossCause).min(1), frac: ScalarSchema }).strict(),
  z.object({ kind: z.literal("heal-recent"), frac: ScalarSchema }).strict(),
  z.object({ kind: z.literal("share-heal"), frac: ScalarSchema }).strict(),
  z.object({ kind: z.literal("knockback"), reach: ScalarSchema, side: Real, push: Real, stunSec: Real, bossStunSec: Real }).strict(),
  z.object({ kind: z.literal("snipe"), shots: Pos, intervalSec: Real, damageFrac: ScalarSchema }).strict(),
  z.object({ kind: z.literal("artillery"), delaySec: Real, shells: Pos, radius: Real, damageFrac: ScalarSchema }).strict(),
  z.object({ kind: z.literal("gate-boost"), rows: Pos }).strict(),
  z.object({ kind: z.literal("spawn-supply"), aheadM: Real, troopFrac: ScalarSchema }).strict(),
  z.object({ kind: z.literal("special-fire-mul"), value: ScalarSchema }).strict(),
  z.object({ kind: z.literal("fire-rate-mul"), value: ScalarSchema }).strict(),
  z.object({ kind: z.literal("range-mul"), value: ScalarSchema }).strict(),
  z.object({ kind: z.literal("boss-bonus-cap"), value: ScalarSchema }).strict(),
  z.object({ kind: z.literal("ammo-effect-mul"), value: ScalarSchema }).strict(),
]);
export type KitEffect = z.infer<typeof KitEffectSchema>;
export const KitDefSchema = z.object({
  id: defId("kit"), maxLevel: Pos, passive: z.array(KitEffectSchema),
  active: z.object({ name: Text, cooldownSec: ScalarSchema, durationSec: ScalarSchema,
    effects: z.array(KitEffectSchema).min(1) }).strict().nullable(),
  supportPassive: z.array(KitEffectSchema), // applies when equipped as support (not leader)
  source: SourceRefSchema,
}).strict();
export const ActorDefSchema = z.object({
  id: defId("actor", "speaker"), name: Text, kitId: ref("kit").nullable(),
  npc: z.object({ homeLocationId: ref("location"), serviceIds: z.array(ref("service")) }).strict().nullable(),
  portraitId: ref("asset:portrait").nullable(),
  /** art-manifest alias (e.g. actor fox ↔ art "moru"). Mapping only; never used to infer grants. */
  artAlias: Id.nullable(), castPath: RelPath, source: SourceRefSchema,
}).strict();
/** Non-actor speakers: commander (faceless), narrator-like named roles, bosses, crowd. */
export const SpeakerDefSchema = z.object({
  id: defId("speaker"), name: Text, portraitId: ref("asset:portrait").nullable(), faceless: z.boolean(),
  source: SourceRefSchema,
}).strict();

/* ---------------- growth / economy ---------------- */
export const UpgradeTrackSchema = z.object({
  id: defId("upgrade-track"), stat: z.enum(["start-troops", "fire", "supply"]), perLevel: Real,
  cost: CostTableSchema, caps: z.array(CapRuleSchema).min(1), source: SourceRefSchema,
}).strict();
/** Required whenever stages exist (baseTroops). heroLevel/heroRank null => those commands are locked;
 * supportSlots [] => 0 support slots. Hero rank has no direct battle effect: it raises the hero level
 * cap through heroLevel.rankCap (rank thresholds are HL01 data). */
export const GrowthRulesSchema = z.object({
  baseTroops: Pos,
  heroLevel: z.object({ cost: CostTableSchema, caps: z.array(CapRuleSchema).min(1),
    /** max hero level at rank r = rankCap[min(r, length) - 1] */
    rankCap: z.array(Pos).min(1) }).strict().nullable(),
  heroRank: z.object({ cost: CostTableSchema, caps: z.array(CapRuleSchema).min(1) }).strict().nullable(),
  supportSlots: z.array(CapRuleSchema),
  upgradeTracks: z.array(UpgradeTrackSchema),
  source: SourceRefSchema,
}).strict();
export const CurrencyDefSchema = z.object({ id: defId("currency"), name: Text, iconId: ref("asset:icon").nullable(), source: SourceRefSchema }).strict();
export const ItemDefSchema = z.object({
  id: defId("item"), name: Text, kind: z.enum(["blueprint", "note", "material", "consumable"]),
  reveal: cond, iconId: ref("asset:icon").nullable(), source: SourceRefSchema,
}).strict();
/** Per row (legacy core.js coinsFor L7452 shape): amount = Math.round((base + perStar*stars
 * + perKills*floor(kills/killDiv)) * (100+coinGainPct)/100) + (addCollected ? collectedCoins : 0)
 * + perSpecial*specialsAlive. Loss rows have no stars/special terms. First-win grants live on StageDef. */
export const RewardTableSchema = z.object({
  id: defId("reward-table"),
  win: z.array(z.object({ currencyId: ref("currency"), base: Nat, perStar: Nat, perKills: Nat, killDiv: Pos, addCollected: z.boolean(), perSpecial: Nat }).strict()),
  loss: z.array(z.object({ currencyId: ref("currency"), base: Nat, perKills: Nat, killDiv: Pos, addCollected: z.boolean() }).strict()),
  source: SourceRefSchema,
}).strict();
/** Rule-based one-time grants evaluated by reconcile() after every mutation (e.g. bori stars, click all-3). */
export const GrantRuleSchema = z.object({
  id: defId("grant-rule"), when: cond, grants: z.array(GrantSchema).min(1), source: SourceRefSchema,
}).strict();
export const ShopDefSchema = z.object({
  id: defId("shop"), serviceId: ref("service"),
  offers: z.array(z.object({
    id: Id, grant: GrantSchema, price: CostSchema, unlock: cond,
    limit: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("none") }).strict(),
      z.object({ kind: z.literal("total"), n: Pos }).strict(),
      z.object({ kind: z.literal("per-day"), n: Pos }).strict(),
    ]),
  }).strict()),
  source: SourceRefSchema,
}).strict();
/** Calls never grant ownership: they roll among OWNED actors (filtered at roll time) and give shards. */
export const CallPoolSchema = z.object({
  id: defId("call-pool"), cost: CostSchema, shardsPerHit: Pos, pityEvery: Pos, pityShards: Pos,
  weights: z.array(z.object({ actorId: ref("actor"), weight: Pos }).strict()).min(1), source: SourceRefSchema,
}).strict();
export const ModifierSchema = z.object({
  stat: z.enum(["start-troops", "fire", "coin-gain", "dispatch-reward", "defense-power", "special-level", "camp-points"]),
  perLevel: Real,
}).strict();
export const ResearchNodeSchema = z.object({
  id: defId("research"), name: Text, maxLevel: Pos, cost: CostTableSchema, effects: z.array(ModifierSchema).min(1),
  unlock: cond, reveal: cond, source: SourceRefSchema,
}).strict();
/** Guaranteed progression development (e.g. C2 ammo). Provider = NPC (settled), not combat ownership. */
export const DevelopmentSchema = z.object({
  id: defId("development"), ammoId: ref("ammo"), providerActorId: ref("actor"), unlock: cond, reveal: cond,
  cost: CostSchema, source: SourceRefSchema,
}).strict();
export const DispatchRulesSchema = z.object({
  slots: z.array(CapRuleSchema).min(1), durationDays: Pos, shards: Pos, source: SourceRefSchema,
}).strict();
export const DestinationSchema = z.object({
  id: defId("destination"), name: Text, unlock: cond,
  rewards: z.array(z.object({ grant: GrantSchema, chance: Frac }).strict()).min(1), source: SourceRefSchema,
}).strict();

/* ---------------- village ---------------- */
export const LocationSchema = z.object({
  id: defId("location"), name: Text, kind: z.enum(["plaza", "building", "home", "outskirts", "camp"]),
  x: Real, y: Real, source: SourceRefSchema,
}).strict();
/** Current tier = highest `order` whose `when` is true. Visual only; never a cap or economy rule. */
export const VisualTierSchema = z.object({
  id: defId("visual-tier"), order: Nat, when: cond, backgroundId: ref("asset:background").nullable(), source: SourceRefSchema,
}).strict();
export const BuildingSchema = z.object({
  id: defId("building"), name: Text, locationId: ref("location"), unlock: cond,
  spriteByTier: z.array(z.object({ tierId: ref("visual-tier"), spriteId: ref("asset:sprite") }).strict()),
  source: SourceRefSchema,
}).strict();
export const SERVICE_KINDS = [
  "medical", "shop", "upgrade", "hero", "loadout", "guard", "facility", "research", "development",
  "dispatch", "call", "notice", "broadcast", "decor", "codex", "replay", "camp",
] as const;
export const ServiceSchema = z.object({
  id: defId("service"), kind: z.enum(SERVICE_KINDS), providerActorId: ref("actor").nullable(),
  buildingId: ref("building").nullable(), available: cond, requiresPresence: z.boolean(),
  actions: z.array(z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("heal-injuries"), cost: CostSchema }).strict(),
    z.object({ kind: z.literal("open-panel") }).strict(),
  ])),
  source: SourceRefSchema,
}).strict();
export const DecorSchema = z.object({
  id: defId("decor"), name: Text, price: CostSchema, unlock: cond, spots: z.array(ref("location")).min(1),
  spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();
export const TownRulesSchema = z.object({
  maxHighlights: Nat, dailyPerVisit: Nat, source: SourceRefSchema,
}).strict();

/* ---------------- guard / defense ---------------- */
export const GuardClassSchema = z.object({
  id: defId("guard-class"), name: Text, unlock: cond, maxLevel: Pos, levelCost: CostTableSchema,
  power: z.array(Real).min(1), injuryDays: Nat, spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();
export const FacilityEffectSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("barrier"), hp: ScalarSchema }).strict(),                                  // barricade
  z.object({ kind: z.literal("turret"), damage: ScalarSchema, intervalSec: ScalarSchema, rangeM: ScalarSchema, splash: Real }).strict(), // tower/mg/mortar
  z.object({ kind: z.literal("light"), revealM: ScalarSchema, accuracyMul: ScalarSchema }).strict(),    // lamp
  z.object({ kind: z.literal("alarm-bell"), slowFrac: ScalarSchema, durationSec: Real }).strict(),       // bell
  z.object({ kind: z.literal("supply"), fireMul: ScalarSchema }).strict(),                               // magazine
  z.object({ kind: z.literal("heal"), perSec: ScalarSchema }).strict(),                                  // infirmary
]);
export const FacilitySchema = z.object({
  id: defId("facility"), name: Text, unlock: cond, maxLevel: Pos, buyCost: CostSchema, upgradeCost: CostTableSchema,
  slotKind: z.enum(["front", "tower", "rear", "special"]), hp: ScalarSchema, effects: z.array(FacilityEffectSchema).min(1),
  spriteId: ref("asset:sprite").nullable(), source: SourceRefSchema,
}).strict();
export const SlotSchema = z.object({
  id: defId("slot"), kind: z.enum(["front", "tower", "rear", "special"]), x: Real, z: Real, unlock: cond, source: SourceRefSchema,
}).strict();
export const EquipmentSchema = z.object({
  id: defId("equipment"), name: Text, maxLevel: Pos, cost: CostTableSchema, effects: z.array(ModifierSchema), unlock: cond,
  source: SourceRefSchema,
}).strict();
export const FailureEffectSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("injure"), count: Pos, days: Pos }).strict(),
  z.object({ kind: z.literal("lose-currency"), currencyId: ref("currency"), frac: Frac, max: Nat }).strict(),
]);
export const AlarmDefSchema = z.object({
  id: defId("alarm"),
  trigger: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("milestone"), milestoneId: ref("milestone") }).strict(),
    z.object({ kind: z.literal("rhythm"), everyDays: Pos, after: cond, until: cond.nullable() }).strict(),
  ]),
  encounterId: ref("defense-encounter"), blocking: z.boolean(), expireAfterDays: Pos.nullable(),
  /** mandatory (UD-02, e.g. the first defense): must be played directly. Requires blocking, no expiry and
   * retryAfterFailure; auto-defend / delegate-defense are rejected for it (DIP-06 §3). */
  mandatory: z.boolean(),
  /** pass: closes as resolved without grants; fail: failure effects; auto: resolve like auto defense at no cost */
  onExpire: z.enum(["pass", "fail", "auto"]),
  /** true: a failed direct/auto attempt keeps the alarm open (penalty applied once); false: failure closes it */
  retryAfterFailure: z.boolean(), threat: Pos,
  successGrants: z.array(GrantSchema), successMilestones: z.array(ref("milestone")),
  failureEffects: z.array(FailureEffectSchema), source: SourceRefSchema,
}).strict();
/** edge: squad lateral clamp; spawnZ: wave spawn distance; soldierHp: breach/contact loss divisor
 * (common contactCost); maxTicks: hard stop (loss). */
export const DefenseEncounterSchema = z.object({
  id: defId("defense-encounter"), lineZ: Real, spawnZ: Real, edge: Real, soldierHp: Real,
  timeLimitSec: Real, maxTicks: Pos, breachLimit: Pos, startTroops: Pos,
  waves: z.array(z.object({ atSec: Real, spawns: z.array(z.object({
    enemyId: ref("enemy"), count: Pos, x: z.union([Real, z.literal("spread")]) }).strict()).min(1) }).strict()).min(1),
  bossId: ref("boss").nullable(), bossAtSec: Real.nullable(),
  slotIds: z.array(ref("slot")), backgroundId: ref("asset:background").nullable(), source: SourceRefSchema,
}).strict();
/** R = (guardPower + facilityPower) / threat. odds(R): piecewise linear over oddsCurve points
 * (r ascending); below the first point p scales linearly to 0 at R=0; above the last point = last p.
 * Delegation always succeeds. Currency grants are scaled by rewardMul[route] (floor). Values are balance data. */
export const DefenseRulesSchema = z.object({
  autoCost: CostSchema, delegateCost: CostSchema,
  oddsCurve: z.array(z.object({ r: Real.refine(v => v > 0), p: Frac }).strict()).min(1)
    .refine(a => a.every((x, i) => i === 0 || x.r > (a[i - 1] as { r: number }).r), "oddsCurve r strictly ascending"),
  facilityPowerPerLevel: Real,
  rewardMul: z.object({ direct: Frac, auto: Frac, delegate: Frac }).strict(),
  source: SourceRefSchema,
}).strict();

/* ---------------- endless ---------------- */
export const CardEffectSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("troops"), add: Int }).strict(),
  z.object({ kind: z.literal("stat"), stat: z.enum(["fire", "fire-rate", "range", "special-fire", "loss-reduction"]), mul: Real }).strict(),
  z.object({ kind: z.literal("special"), specialId: ref("special"), levels: Pos }).strict(),
  z.object({ kind: z.literal("ammo"), ammoId: ref("ammo") }).strict(),
  z.object({ kind: z.literal("gun-level"), levels: Pos }).strict(),
  z.object({ kind: z.literal("relic"), relicId: ref("relic") }).strict(),
]);
export const CardSchema = z.object({
  id: defId("card"), rarity: z.enum(["common", "rare", "epic", "legend"]), effect: CardEffectSchema,
  maxStacks: Pos, weight: Pos, unlock: cond, iconId: ref("asset:icon").nullable(), source: SourceRefSchema,
}).strict();
export const RelicSchema = z.object({
  id: defId("relic"), name: Text, effects: z.array(CardEffectSchema).min(1), weight: Pos, unlock: cond, reveal: cond,
  iconId: ref("asset:icon").nullable(), source: SourceRefSchema,
}).strict();
export const SynergySchema = z.object({
  id: defId("synergy"), requires: z.array(ref("card")).min(2), effects: z.array(CardEffectSchema).min(1), source: SourceRefSchema,
}).strict();
export const MutatorSchema = z.object({
  id: defId("mutator"), fromSegment: Pos, enemyHpMul: Real, enemySpeedMul: Real, extraBehavior: EnemyBehavior.nullable(),
  source: SourceRefSchema,
}).strict();
/** troopCap/maxTicks: run limits (maxTicks counts run ticks only, not offer pauses).
 * bossSupplyFrac: troops added after a segment boss = floor(count * bossSupplyFrac), capped. */
export const EndlessRulesSchema = z.object({
  encounterId: ref("encounter"), segmentLengthM: Real, bossEvery: Pos, offerSize: Int.refine(v => v >= 2 && v <= 4),
  troopCap: Pos, maxTicks: Pos, bossSupplyFrac: Frac,
  rerollsPerOffer: Nat, budgetBase: Real, budgetPerSegment: Real, maxEntities: Pos,
  rewardPerSegment: z.array(z.object({ currencyId: ref("currency"), amount: Nat }).strict()),
  source: SourceRefSchema,
}).strict();

/* ---------------- relationship / ambient ---------------- */
export const RelationshipRulesSchema = z.object({
  /** cumulative points for bond level 1..n (n=5 in base game; HL02 allows up to 7). thresholds[0] = 0, strictly
   * ascending: bond-level = count of thresholds t with t <= points, so an owned actor is at least level 1. */
  thresholds: z.array(Nat).min(1).max(7)
    .refine(a => a[0] === 0 && a.every((x, i) => i === 0 || x > (a[i - 1] as number)), "thresholds start at 0 and ascend"),
  sortieLead: Nat, sortieSupport: Nat, plazaTap: Nat, defenseLead: Nat, campSmall: Nat, campBig: Nat,
  campEveryDays: Pos, plazaPerDay: z.array(CapRuleSchema).min(1),
  source: SourceRefSchema,
}).strict();
export const AmbientLineSchema = z.object({
  id: defId("ambient"), actorId: ref("actor"), kind: z.enum(["plaza", "win", "shout"]), text: Text, when: cond,
  source: SourceRefSchema,
}).strict();

/* ---------------- scenes ---------------- */
const assetRef = (k: "cg" | "background" | "portrait") => ref(`asset:${k}` as RefKind);
/** Audio cue: the platform synth plays code-generated sound (`synth`: symbol in the AudioPort cue
 * table, ported from the legacy audio/music modules) or an approved audio slot (`assetKey`). Exactly
 * one is set. The art delivery manifest does not own synth cues (ART-HANDOFF-CONTRACT §4). */
export const AudioCueSchema = z.object({
  id: defId("audio-cue"), kind: z.enum(["sound", "music"]),
  synth: Id.nullable(), assetKey: ref("asset:audio").nullable(), source: SourceRefSchema,
}).strict().refine(c => (c.synth === null) !== (c.assetKey === null), "audio cue needs exactly one of synth/assetKey");
export const SceneStepSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("say"), speakerId: ref("speaker"), portraitId: assetRef("portrait").nullable(),
    expression: Id.nullable(), text: Text }).strict(),
  z.object({ kind: z.literal("narrate"), text: Text }).strict(),
  z.object({ kind: z.literal("center"), text: Text }).strict(),
  z.object({ kind: z.literal("emphasis"), text: Text }).strict(),
  z.object({ kind: z.literal("countdown"), from: Nat, to: Nat }).strict(),
  /** assetId = registry entry id = art delivery assetKey (logical slot). null = no image. Fallbacks
   * live in the registry entry (art binding), not in the step. A slot whose binding is HOLD compiles
   * to null in dev and fails the release check (DIP-01 §4). */
  z.object({ kind: z.literal("background"), assetId: assetRef("background").nullable() }).strict(),
  z.object({ kind: z.literal("cg"), assetId: assetRef("cg").nullable() }).strict(),
  z.object({ kind: z.literal("sound"), cueId: ref("audio-cue") }).strict(),
  z.object({ kind: z.literal("music"), cueId: ref("audio-cue").nullable() }).strict(),
  z.object({ kind: z.literal("fade"), to: z.enum(["black", "white", "clear"]), ms: Nat }).strict(),
  z.object({ kind: z.literal("fx"), effect: z.enum(["shake", "flash"]), ms: Nat }).strict(),
  z.object({ kind: z.literal("choice"), options: z.array(z.object({
    id: Id, text: Text, big: z.boolean(),
    effects: z.array(z.object({ kind: z.literal("bond-points"), actorId: ref("actor"), points: Nat }).strict()),
  }).strict()).min(2).max(4) }).strict(),
]);
export type SceneStep = z.infer<typeof SceneStepSchema>;
export const SceneTriggerSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("before-stage"), stageId: ref("stage") }).strict(),
  z.object({ kind: z.literal("after-win"), stageId: ref("stage") }).strict(),
  z.object({ kind: z.literal("milestone"), milestoneId: ref("milestone") }).strict(),
  z.object({ kind: z.literal("grant"), actorId: ref("actor") }).strict(),
  z.object({ kind: z.literal("npc-stage"), actorId: ref("actor"), stage: NpcStage }).strict(),
  z.object({ kind: z.literal("alarm"), alarmId: ref("alarm"), on: z.enum(["created", "resolved", "failed"]) }).strict(),
  z.object({ kind: z.literal("bond-stage"), actorId: ref("actor"), stage: Pos }).strict(),
  z.object({ kind: z.literal("camp"), actorId: ref("actor"), index: Nat }).strict(),
  z.object({ kind: z.literal("town-pool") }).strict(),
  /** fires once when reconcile latches the feature (grant key feature:<id>), so a major unlock can be
   * explained by an ordinary scene (DIP-03 §3). Trigger key = "feature:<id>". */
  z.object({ kind: z.literal("feature-unlocked"), featureId: ref("feature") }).strict(),
]);
export const SceneDefSchema = z.object({
  id: defId("scene"), source: SourceRefSchema,
  system: z.enum(["scenario", "daily", "camp", "bond"]),
  tag: z.enum(["main", "lifecycle", "reaction", "daily", "pair", "bond", "camp", "progress", "clue", "service", "other"]),
  trigger: SceneTriggerSchema, condition: cond, startGuard: cond, required: z.boolean(),
  repeat: z.enum(["once", "repeat"]), latePolicy: z.enum(["defer", "recall", "omit"]), stale: cond.nullable(),
  priority: Int, skipPolicy: z.enum(["finish", "dismiss", "forbid"]), allowFormalReread: z.boolean(),
  castActorIds: z.array(ref("actor")),
  variants: z.array(z.object({ id: Id, when: cond, steps: z.array(SceneStepSchema).min(1) }).strict()).min(1),
  recallVariantId: Id.nullable(),
  unlocksCgIds: z.array(assetRef("cg")), estimatedSeconds: Nat,
}).strict();
export type SceneDef = DeepReadonly<z.infer<typeof SceneDefSchema>>;

/* ---------------- assets (runtime registry compiled from the art delivery manifest) ----------------
 * Source: squad/art-concepts/ART-DELIVERY.json (art director owns it; ART-HANDOFF-CONTRACT/SCHEMA).
 * One entry per logical slot (`assetKey`) whose binding is APPROVED_ASSET / APPROVED_FALLBACK /
 * OMIT_APPROVED. HOLD slots and unapproved renditions never enter the registry. File facts come from
 * the asset audit tool (bytes/sha256/dimensions); no model reads image content.
 * Collision is decided by battle rules (enemy/boss/kit radius in the projection), never by art. Art may
 * supply `render.hitArea` only to ALIGN the drawn body with that collision size. */
export const ASSET_KINDS = ["portrait", "fullbody", "cutin", "cg", "background", "sprite", "atlas",
  "icon", "vfx", "ui", "font", "audio"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];
const PosReal = Real.refine(v => v > 0, "positive");
/** art-side label (not a catalog reference): delivery values are copied verbatim, e.g. "C1-P01" */
const Tag = z.string().min(1).max(96).refine(v => v.trim() === v, "untrimmed label");
/** integer px rect [x, y, w, h] in the source image, origin top-left */
export const PxRect = z.tuple([Nat, Nat, Pos, Pos]);
/** normalized point [x, y] in 0..1 (anchor: 0,0 top-left; 0.5,1 = feet) */
export const NormPoint = z.tuple([Frac, Frac]);
/** normalized rect [x, y, w, h] in 0..1 of the displayed image */
export const NormRect = z.tuple([Frac, Frac, Frac, Frac]);
export const AssetFileSchema = z.object({
  /** deployed relative URI under public/ (copied + hashed by the asset tool) */
  uri: RelPath,
  mime: z.enum(["image/webp", "image/png", "image/jpeg", "audio/ogg", "audio/mpeg", "audio/wav", "font/woff2", "application/json"]),
  bytes: Pos, sha256: Sha256Hex, width: Pos.nullable(), height: Pos.nullable(),
}).strict();
export const AssetRenderSchema = z.object({
  fit: z.enum(["contain", "cover", "stretch", "native"]).nullable(),
  cropRect: PxRect.nullable(), anchor: NormPoint.nullable(), focalPoint: NormPoint.nullable(),
  textSafeArea: NormRect.nullable(),
  /** display size only. world-m = battle/town world units (same as projection x/z); css-px = UI */
  worldSize: z.object({ width: PosReal, height: PosReal, unit: z.enum(["world-m", "css-px"]) }).strict().nullable(),
  /** collision-alignment area inside the displayed image/frame (normalized). The renderer scales the
   * sprite so this area matches the projection radius/width; null → anchor + worldSize. Not used by sims. */
  hitArea: NormRect.nullable(),
  layer: Tag.nullable(), alpha: z.enum(["opaque", "transparent"]).nullable(), filter: z.enum(["nearest", "linear"]).nullable(),
}).strict();
/** Frame rects + named clips. Clip timing is display only; fire/hit/attack timing is battle rules. */
export const AssetAnimationSchema = z.object({
  frames: z.array(z.object({ id: Tag, rect: PxRect, anchor: NormPoint, durationMs: PosReal }).strict()).min(1),
  clips: z.array(z.object({ id: Tag, sequence: z.array(Tag).min(1), loop: z.boolean(),
    facing: Tag.nullable(), pose: Tag.nullable() }).strict()).min(1),
}).strict();
export const AssetSemanticSchema = z.object({
  /** actorId must be the catalog (cast) actor id; art aliases (e.g. moru) are mapped in the delivery */
  subjectId: Tag, actorId: ref("actor").nullable(), sceneId: Tag.nullable(), regionId: Tag.nullable(),
  variant: Tag.nullable(), expression: Tag.nullable(), outfit: Tag.nullable(), pose: Tag.nullable(),
  facing: Tag.nullable(), tier: Tag.nullable(), state: Tag.nullable(), level: Nat.nullable(),
}).strict();
/** How a slot is presented. asset = approved rendition; alias = approved fallback to another slot;
 * portrait_text / silhouette / neutral = renderer built-in presentations (no image); omit = approved
 * absence. Meaning of the three built-ins is confirmed with the art director (DIP-09 §4). */
export const AssetUseSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("asset"), /** = delivery assetId (rendition; new file → new id) */ renditionId: Text, file: AssetFileSchema, render: AssetRenderSchema,
    animation: AssetAnimationSchema.nullable(), semantic: AssetSemanticSchema }).strict(),
  z.object({ kind: z.literal("alias"), key: Id }).strict(),
  z.object({ kind: z.enum(["portrait_text", "silhouette", "neutral", "omit"]) }).strict(),
]);
export type AssetUse = z.infer<typeof AssetUseSchema>;
/** alias targets: same kind, or these display-compatible kinds */
export const ASSET_ALIAS_COMPAT: Readonly<Record<AssetKind, readonly AssetKind[]>> = {
  portrait: [], fullbody: ["portrait"], cutin: ["fullbody", "portrait"], cg: ["background"], background: [],
  sprite: ["atlas"], atlas: ["sprite"], icon: ["ui"], vfx: [], ui: ["icon"], font: [], audio: [],
};
export const AssetDefSchema = z.object({
  /** = delivery assetKey (logical slot, e.g. portrait.mungchi.default.neutral). Every *Id / assetId
   * asset reference in the catalog names this slot id, never a file name or a rendition id. */
  id: Id, kind: z.enum(ASSET_KINDS),
  demand: z.object({ demandId: Text, scope: z.enum(["V0", "V1", "V2", "V3"]), priority: z.enum(["P0", "P1", "P2"]),
    required: z.boolean() }).strict(),
  use: AssetUseSchema,
  /** codex/gallery visibility compiled from binding.visibilityRef ("public" → always). Scenes may
   * show the slot while played; galleries require reveal true (VN05). */
  reveal: cond,
  /** path = delivery manifest, anchor = demandId, approvalRef = binding approval, status approved */
  source: SourceRefSchema,
}).strict();
export type AssetDef = z.infer<typeof AssetDefSchema>;

/* ---------------- catalog ---------------- */
export const CatalogSchema = z.object({
  schemaVersion: z.literal(1),
  /** content+engine version: hash of the catalog and ENGINE_RULES_VERSION (DIP-01 §4). A save written
   * under another catalogId never resumes its active battle/scene (00 §5.5, UD-03). */
  catalogId: Id, sourceDigest: z.string().min(1), profile: z.enum(["release", "dev"]),
  features: z.array(FeatureDefSchema).default([]),
  milestones: z.array(MilestoneDefSchema).default([]),
  worlds: z.array(WorldDefSchema).default([]),
  stages: z.array(StageDefSchema).default([]),
  stageSets: z.array(StageSetSchema).default([]),
  hints: z.array(HintSchema).default([]),
  encounters: z.array(EncounterDefSchema).default([]),
  enemies: z.array(EnemyDefSchema).default([]),
  bosses: z.array(BossDefSchema).default([]),
  guns: z.array(GunDefSchema).default([]),
  ammo: z.array(AmmoDefSchema).default([]),
  specials: z.array(SpecialDefSchema).default([]),
  kits: z.array(KitDefSchema).default([]),
  actors: z.array(ActorDefSchema).default([]),
  speakers: z.array(SpeakerDefSchema).default([]),
  growth: GrowthRulesSchema.nullable().default(null),
  starRules: z.array(StarRuleSchema).default([]),
  currencies: z.array(CurrencyDefSchema).default([]),
  items: z.array(ItemDefSchema).default([]),
  rewardTables: z.array(RewardTableSchema).default([]),
  grantRules: z.array(GrantRuleSchema).default([]),
  shops: z.array(ShopDefSchema).default([]),
  callPools: z.array(CallPoolSchema).default([]),
  research: z.array(ResearchNodeSchema).default([]),
  developments: z.array(DevelopmentSchema).default([]),
  dispatch: DispatchRulesSchema.nullable().default(null),
  destinations: z.array(DestinationSchema).default([]),
  locations: z.array(LocationSchema).default([]),
  visualTiers: z.array(VisualTierSchema).default([]),
  buildings: z.array(BuildingSchema).default([]),
  services: z.array(ServiceSchema).default([]),
  decor: z.array(DecorSchema).default([]),
  townRules: TownRulesSchema.nullable().default(null),
  guardClasses: z.array(GuardClassSchema).default([]),
  facilities: z.array(FacilitySchema).default([]),
  slots: z.array(SlotSchema).default([]),
  equipment: z.array(EquipmentSchema).default([]),
  alarms: z.array(AlarmDefSchema).default([]),
  defenseEncounters: z.array(DefenseEncounterSchema).default([]),
  defenseRules: DefenseRulesSchema.nullable().default(null),
  endless: EndlessRulesSchema.nullable().default(null),
  cards: z.array(CardSchema).default([]),
  relics: z.array(RelicSchema).default([]),
  synergies: z.array(SynergySchema).default([]),
  mutators: z.array(MutatorSchema).default([]),
  relationship: RelationshipRulesSchema.nullable().default(null),
  ambient: z.array(AmbientLineSchema).default([]),
  scenes: z.array(SceneDefSchema).default([]),
  audioCues: z.array(AudioCueSchema).default([]),
  assets: z.array(AssetDefSchema).default([]),
}).strict();
export type Catalog = DeepReadonly<z.infer<typeof CatalogSchema>>;

/* ---------------- semantic validation ---------------- */
function fail(msg: string): never { throw new TypeError(msg); }
function walkSources(v: unknown, visit: (s: SourceRef) => void): void {
  if (!v || typeof v !== "object") return;
  if (Array.isArray(v)) { v.forEach(x => walkSources(x, visit)); return; }
  const o = v as Record<string, unknown>;
  if ("approvalRef" in o && "status" in o && "anchor" in o) { visit(o as unknown as SourceRef); return; }
  for (const x of Object.values(o)) walkSources(x, visit);
}
function conditionsOf(v: unknown, out: Condition[] = []): Condition[] {
  if (!v || typeof v !== "object") return out;
  if (Array.isArray(v)) { v.forEach(x => conditionsOf(x, out)); return out; }
  const o = v as Record<string, unknown>;
  if (typeof o.kind === "string" && ["always", "fact", "compare", "not", "all", "any"].includes(o.kind)
      && ("fact" in o || "metric" in o || "child" in o || "children" in o || Object.keys(o).length === 1)) {
    out.push(o as unknown as Condition); return out;
  }
  for (const x of Object.values(o)) conditionsOf(x, out);
  return out;
}

/** Parses, cross-references and deep-freezes a catalog. Throws TypeError with the first problem.
 * Does NOT prove owner approval or file existence by itself: the compiler derives SourceRef from
 * owner sources and the asset audit verifies files; this validates structure and references. */
export function parseCatalog(input: unknown): Catalog {
  let parsed: ReturnType<typeof withCollector<z.infer<typeof CatalogSchema>>>;
  try {
    parsed = withCollector(() => CatalogSchema.parse(input));
  } catch (e) {
    throw new TypeError(firstIssue(e));
  }
  const { value: c, defs, refs } = parsed;
  // asset ids register by kind (assets are not defId'd to allow kind namespacing)
  for (const a of c.assets) {
    for (const k of ["asset", `asset:${a.kind}`] as RefKind[]) {
      let m = defs.get(k); if (!m) defs.set(k, (m = new Map()));
      m.set(a.id, (m.get(a.id) ?? 0) + 1);
    }
  }
  // actors register as "actor" and "speaker": actor and speaker ids share one namespace
  for (const [kind, m] of defs) for (const [id, n] of m) if (n > 1) fail(`duplicate ${kind}: ${id}`);
  for (const r of refs) if (!defs.get(r.kind)?.has(r.id)) fail(`${r.kind} reference: ${r.id}`);

  // profile: provisional data never enters a release catalog
  walkSources(c, s => { if (c.profile === "release" && s.status !== "approved") fail("provisional source in release catalog: " + s.path); });

  // context facts only inside scene trigger-time conditions
  const contextOk = new Set<unknown>();
  for (const s of c.scenes) { contextOk.add(s.condition); for (const v of s.variants) contextOk.add(v.when); }
  for (const cnd of conditionsOf(c)) {
    if (!contextOk.has(cnd) && usesContext(cnd)) fail("context fact outside scene trigger condition");
    void metricsOf(cnd); void factsOf(cnd);
  }

  // stages: unique (cycle, world, localIndex); grants of actors need a kit; cycle matches world
  const worlds = new Map(c.worlds.map(w => [w.id, w]));
  const seenPos = new Set<string>();
  const actors = new Map(c.actors.map(a => [a.id, a]));
  const grantOk = (g: Grant) => {
    if (g.kind === "actor" && !actors.get(g.actorId)?.kitId) fail("grant reference: " + g.actorId);
    if (g.kind === "npc-stage" && !actors.get(g.actorId)?.npc) fail("npc grant without npc def: " + g.actorId);
  };
  for (const s of c.stages) {
    const key = JSON.stringify([s.cycle, s.worldId, s.localIndex]);
    if (seenPos.has(key)) fail("duplicate stage position: " + key);
    seenPos.add(key);
    if (worlds.get(s.worldId)?.cycle !== s.cycle) fail("stage cycle/world mismatch: " + s.id);
    s.firstWinGrants.forEach(grantOk);
  }
  if (c.stages.length > 0 && c.growth === null) fail("stages require growth rules (baseTroops)");
  // Authored Runner rows must be reachable before the squad stops at arenaZ (DIP-04 §4).
  for (const enc of c.encounters) if (enc.kind === "authored") {
    if (!(enc.arenaZ > 0 && enc.arenaZ < enc.lengthM)) fail("encounter requires 0 < arenaZ < lengthM: " + enc.id);
    if (enc.rows.some(row => row.z > enc.arenaZ)) fail("row beyond arenaZ: " + enc.id);
  }
  for (const e of c.enemies) {
    const want = [...ENEMY_PARAM_KEYS[e.behavior]].sort(), got = Object.keys(e.params).sort();
    if (want.join() !== got.join()) fail(`enemy params for ${e.behavior} must be exactly [${want.join(",")}]: ${e.id}`);
  }
  for (const a of c.alarms) if (a.mandatory && (!a.blocking || a.expireAfterDays !== null || !a.retryAfterFailure))
    fail("mandatory alarm must be blocking, never expire and allow retry: " + a.id);
  c.grantRules.forEach(r => r.grants.forEach(grantOk));

  // scenes: variant ids unique per scene, last variant must be unconditional, recall variant exists,
  // bond/camp triggers belong to their system, required scenes are once and finishable
  for (const s of c.scenes) {
    const ids = new Set<string>();
    for (const v of s.variants) { if (ids.has(v.id)) fail(`duplicate variant ${s.id}/${v.id}`); ids.add(v.id); }
    const last = s.variants[s.variants.length - 1];
    if (!last || last.when.kind !== "always") fail("scene default variant must be last and always: " + s.id);
    if (s.recallVariantId !== null && !ids.has(s.recallVariantId)) fail("recall variant reference: " + s.id);
    if (s.latePolicy === "recall" && s.recallVariantId === null) fail("recall policy without recall variant: " + s.id);
    if (s.trigger.kind === "bond-stage" && s.system !== "bond") fail("bond trigger outside bond system: " + s.id);
    if (s.trigger.kind === "camp" && s.system !== "camp") fail("camp trigger outside camp system: " + s.id);
    if (s.required && (s.repeat !== "once" || s.skipPolicy === "dismiss")) fail("required scene must be once and finishable: " + s.id);
    if (s.trigger.kind === "town-pool" && s.required) fail("town-pool scene cannot be required: " + s.id);
    // repeat occurrences need a per-event trigger key (runId / alarmId / camp index / day)
    if (s.repeat === "repeat" && !["after-win", "alarm", "camp", "town-pool"].includes(s.trigger.kind))
      fail("repeat scene needs a per-event trigger: " + s.id);
    for (const v of s.variants) for (const st of v.steps) {
      if (st.kind === "choice") {
        const o = new Set(st.options.map(x => x.id));
        if (o.size !== st.options.length) fail("duplicate choice option: " + s.id);
      }
    }
  }
  // assets: alias targets exist with a compatible kind and never cycle; renditions are self-consistent
  const assets = new Map(c.assets.map(a => [a.id, a]));
  for (const a of c.assets) {
    const seen = new Set<string>([a.id]);
    let cur: AssetDef = a;
    while (cur.use.kind === "alias") {
      const f = assets.get(cur.use.key);
      if (!f || (f.kind !== a.kind && !ASSET_ALIAS_COMPAT[a.kind].includes(f.kind))) fail("asset alias reference: " + a.id);
      if (seen.has(f.id)) fail("asset alias cycle: " + a.id);
      seen.add(f.id); cur = f;
    }
    const u = a.use;
    if (u.kind !== "asset") continue;
    const isImage = u.file.mime.startsWith("image/");
    if (isImage !== (u.file.width !== null && u.file.height !== null)) fail("image dimensions: " + a.id);
    const inside = (r: readonly number[]) => !isImage || (r[0]! + r[2]! <= u.file.width! && r[1]! + r[3]! <= u.file.height!);
    if (u.render.cropRect && !inside(u.render.cropRect)) fail("crop outside image: " + a.id);
    if (u.animation) {
      const frames = new Set<string>();
      for (const f of u.animation.frames) {
        if (frames.has(f.id)) fail("duplicate frame: " + a.id + "/" + f.id);
        frames.add(f.id);
        if (!inside(f.rect)) fail("frame outside image: " + a.id + "/" + f.id);
      }
      const clips = new Set<string>();
      for (const cl of u.animation.clips) {
        if (clips.has(cl.id)) fail("duplicate clip: " + a.id + "/" + cl.id);
        clips.add(cl.id);
        for (const fid of cl.sequence) if (!frames.has(fid)) fail("clip frame reference: " + a.id + "/" + cl.id);
      }
    }
  }
  // feature conditions may not reference features cyclically
  const featureCond = new Map(c.features.map(f => [f.id, f.unlock]));
  const visiting = new Set<string>(), done = new Set<string>();
  const visit = (id: string): void => {
    if (done.has(id)) return;
    if (visiting.has(id)) fail("feature cycle: " + id);
    visiting.add(id);
    const cnd = featureCond.get(id as (typeof FEATURE_IDS)[number]);
    if (cnd) for (const f of factsOf(cnd)) if (f.kind === "feature") visit(f.id);
    visiting.delete(id); done.add(id);
  };
  for (const f of c.features) visit(f.id);
  for (const sh of c.shops) {
    if (new Set(sh.offers.map(o => o.id)).size !== sh.offers.length) fail("duplicate shop offer: " + sh.id);
    // shops never grant combat ownership or NPC stages (no hidden-condition bypass, GR04)
    for (const o of sh.offers) if (o.grant.kind === "actor" || o.grant.kind === "npc-stage") fail("shop grants ownership: " + sh.id + "/" + o.id);
  }
  // shard prices only in hero rank costs
  const rankCosts = new Set<unknown>(c.growth?.heroRank ? c.growth.heroRank.cost.steps : []);
  const scanCosts = (v: unknown): void => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) {
      if (v.some(p => p && typeof p === "object" && (p as { kind?: unknown }).kind === "shards") && !rankCosts.has(v)) fail("shards price outside hero rank cost");
      v.forEach(scanCosts); return;
    }
    Object.values(v).forEach(scanCosts);
  };
  scanCosts(c);
  // guaranteed development is never gated by notes (GR03)
  const noteItems = new Set(c.items.filter(i => i.kind === "note").map(i => i.id));
  for (const d of c.developments) {
    if (d.cost.some(p => p.kind === "item" && noteItems.has(p.id))) fail("development costs a note: " + d.id);
    // no bond/ownership/loadout barrier on the guaranteed development path
    for (const cnd of [d.unlock, d.reveal]) {
      if (factsOf(cnd).some(f => f.kind === "actor-owned") || metricsOf(cnd).some(m => m.kind === "bond-level"))
        fail("development gated by ownership or bond: " + d.id);
    }
  }
  // stage sets: members unique
  for (const s of c.stageSets) if (new Set(s.stageIds).size !== s.stageIds.length) fail("duplicate stage in set: " + s.id);
  return deepFreeze(c);
}

/** Auto-defense odds for ratio R (see DefenseRulesSchema). Pure; shared by query (preview) and domain. */
export function oddsAt(curve: readonly { readonly r: number; readonly p: number }[], R: number): number {
  const first = curve[0];
  if (!first || !(R > 0)) return 0;
  if (R < first.r) return (first.p * R) / first.r;
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1]!, b = curve[i]!;
    if (R <= b.r) return a.p + ((b.p - a.p) * (R - a.r)) / (b.r - a.r);
  }
  return curve[curve.length - 1]!.p;
}

/** Resolve a level-scaled scalar (level clamped to 1..maxLevel). */
export function scalarAt(s: Scalar, level: number, maxLevel: number): number {
  const lv = Math.min(Math.max(1, Math.floor(level)), Math.max(1, maxLevel));
  if (typeof s === "number") return s;
  if ("lerp" in s) return maxLevel <= 1 ? s.lerp[0] : s.lerp[0] + (s.lerp[1] - s.lerp[0]) * (lv - 1) / (maxLevel - 1);
  return s.table[Math.min(lv, s.table.length) - 1] as number;
}
