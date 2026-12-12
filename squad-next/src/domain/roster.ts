import { scalarAt } from "../contracts/catalog.ts";
import type { Catalog, KitEffect, Scalar } from "../contracts/catalog.ts";
import type { DeepReadonly } from "../contracts/schema.ts";
import { eligible } from "../contracts/condition.ts";
import type { LoadoutSnapshot, ResolvedHero, ResolvedKitEffect, ResolvedSupport } from "../contracts/battle.ts";
import type { GameState } from "../contracts/state.ts";
import { buildFactReader } from "./facts.ts";

const own = <T>(record: Readonly<Record<string, T>>, id: string): T | undefined =>
  Object.hasOwn(record, id) ? record[id] : undefined;

// Catalog's DeepReadonly widens tuples to readonly arrays; copy the validated
// scalar into the scalarAt contract without modifying catalog values.
function resolveScalar(s: DeepReadonly<Scalar>, level: number, maxLevel: number): number {
  if (typeof s === "number") return scalarAt(s, level, maxLevel);
  if ("lerp" in s) {
    const [lo, hi] = s.lerp;
    if (lo === undefined || hi === undefined) throw new TypeError("loadout: invalid scalar");
    return scalarAt({ lerp: [lo, hi] }, level, maxLevel);
  }
  return scalarAt({ table: [...s.table] }, level, maxLevel);
}

function resolveEffect(e: DeepReadonly<KitEffect>, level: number, maxLevel: number): ResolvedKitEffect {
  const at = (s: DeepReadonly<Scalar>) => resolveScalar(s, level, maxLevel);
  switch (e.kind) {
    case "damage-mul":
    case "gate-add-mul":
    case "special-fire-mul":
    case "fire-rate-mul":
    case "range-mul":
    case "boss-bonus-cap":
    case "ammo-effect-mul": return { ...e, value: at(e.value) };
    case "loss-reduction": return { ...e, causes: [...e.causes], frac: at(e.frac) };
    case "heal-recent":
    case "share-heal": return { ...e, frac: at(e.frac) };
    case "knockback": return { ...e, reach: at(e.reach) };
    case "snipe":
    case "artillery": return { ...e, damageFrac: at(e.damageFrac) };
    case "spawn-supply": return { ...e, troopFrac: at(e.troopFrac) };
    case "gate-boost": return { ...e };
  }
}

/** DIP-08 §3: snapshot at sortie start; no state edits or later reads by the session. */
export function buildLoadoutSnapshot(game: GameState, catalog: Catalog): LoadoutSnapshot {
  const growth = catalog.growth;
  if (!growth) throw new TypeError("loadout: missing growth rules");
  const { readFact, readMetric } = buildFactReader(game, catalog);
  const away = new Set(game.dispatch.map(d => d.actorId));
  function actor(id: string | null) {
    if (id === null || away.has(id)) return null;
    const owned = own(game.roster, id);
    const def = catalog.actors.find(a => a.id === id);
    const kit = catalog.kits.find(k => k.id === def?.kitId);
    if (!owned || !kit) return null;
    const { level, rank } = owned;
    return { kit, base: { actorId: id, kitId: kit.id, level, rank },
      effects: (effects: readonly DeepReadonly<KitEffect>[]) =>
        effects.map(e => resolveEffect(e, level, kit.maxLevel)),
      at: (s: DeepReadonly<Scalar>) => resolveScalar(s, level, kit.maxLevel) };
  }
  const l = actor(game.loadout.leader);
  const leader: ResolvedHero | null = l === null ? null : {
    ...l.base, passive: l.effects(l.kit.passive),
    active: l.kit.active === null ? null : {
      cooldownSec: l.at(l.kit.active.cooldownSec),
      durationSec: l.at(l.kit.active.durationSec),
      effects: l.effects(l.kit.active.effects),
    },
  };
  const cap = growth.supportSlots.reduce((n, rule) =>
    eligible(rule.when, readFact, readMetric) ? Math.max(n, rule.value) : n, 0);
  const supports: ResolvedSupport[] = [];
  const seen = new Set<string>();
  if (leader) seen.add(leader.actorId);
  for (const id of game.loadout.supports) {
    if (supports.length >= cap) break;
    if (seen.has(id)) continue;
    const s = actor(id);
    if (!s) continue;
    seen.add(id);
    supports.push({ ...s.base, passive: s.effects(s.kit.supportPassive) });
  }

  // A stale selection never grants ownership. Prefer the selected owned gun,
  // otherwise use the first owned gun in catalog order (new-game ordering).
  const ownedGun = (g: Catalog["guns"][number]) => {
    const level = own(game.gunLevels, g.id);
    return level !== undefined && level >= 1 && level <= g.maxLevel;
  };
  const gun = catalog.guns.find(g => g.id === game.loadout.gunId && ownedGun(g))
    ?? catalog.guns.find(ownedGun);
  const level = gun && own(game.gunLevels, gun.id);
  if (!gun || level === undefined) throw new TypeError("loadout: no owned gun");
  const availableAmmo = (a: Catalog["ammo"][number]) =>
    readFact({ kind: "ammo-unlocked", id: a.id }) === true && eligible(a.reveal, readFact, readMetric);
  const ammo = catalog.ammo.find(a => a.id === game.loadout.ammoId && availableAmmo(a))
    ?? catalog.ammo.find(a => a.acquire.kind === "default" && availableAmmo(a));
  if (!ammo) throw new TypeError("loadout: no available ammo");
  const effectMul = [...(leader?.passive ?? []), ...supports.flatMap(s => s.passive)]
    .reduce((mul, effect) => effect.kind === "ammo-effect-mul" ? mul * effect.value : mul, 1);

  const trackSum = (stat: NonNullable<Catalog["growth"]>["upgradeTracks"][number]["stat"]): number =>
    growth.upgradeTracks.reduce((sum, t) =>
      t.stat === stat ? sum + t.perLevel * (own(game.upgrades, t.id) ?? 0) : sum, 0);
  const researchSum = (stat: Catalog["research"][number]["effects"][number]["stat"]): number =>
    catalog.research.reduce((sum, r) => sum + r.effects.reduce((n, effect) =>
      effect.stat === stat ? n + effect.perLevel * (own(game.research, r.id) ?? 0) : n, 0), 0);

  return {
    leader, supports,
    gun: { gunId: gun.id, level, damage: gun.damage * (1 + gun.damagePerLevel * (level - 1)),
      intervalSec: gun.intervalSec, rangeM: gun.rangeM, pierce: gun.pierce },
    ammo: { ammoId: ammo.id, effectMul },
    startTroops: growth.baseTroops + trackSum("start-troops") + researchSum("start-troops"),
    fireMul: (1 + trackSum("fire")) * (1 + researchSum("fire")),
    supplyMul: 1 + trackSum("supply"),
    coinGainPct: researchSum("coin-gain"),
    specials: catalog.specials.filter(s => eligible(s.unlock, readFact, readMetric))
      .map(s => ({ specialId: s.id, maxLevel: s.maxLevel + researchSum("special-level") })),
  };
}
