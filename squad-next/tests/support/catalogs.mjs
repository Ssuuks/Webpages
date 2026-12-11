// Synthetic catalog variants for V0-04 tests (test-only; built on the contract fixture).
import { makeCatalog, src, T, say } from "../fixtures/catalog-fixture.mjs";

const gun = (id) => ({ id, name: id, damage: 1, intervalSec: 1, rangeM: 10, pierce: 0, maxLevel: 3,
  levelCost: { steps: [] }, damagePerLevel: 0, unlock: T, reveal: T, spriteId: null, source: src });
const ammo = (id, acquire) => ({ id, name: id, effect: { kind: "none" }, acquire, reveal: T, iconId: null, source: src });

/** guns g0,g1 and ammo a_cond (condition) then a_def, a_def2 (default) */
export function catalogWithArms(catalogId = "fx_catalog") {
  const c = makeCatalog();
  return { ...c, catalogId, guns: [gun("g0"), gun("g1")],
    ammo: [ammo("a_cond", { kind: "condition", unlock: T }), ammo("a_def", { kind: "default" }), ammo("a_def2", { kind: "default" })] };
}

/** adds a camp scene for actor "hero" (index 0) and relationship rules with campEveryDays 3 */
export function catalogWithCamp(catalogId = "fx_catalog") {
  const c = makeCatalog();
  const camp = { id: "sc_camp", source: src, system: "camp", tag: "camp", trigger: { kind: "camp", actorId: "hero", index: 0 },
    condition: T, startGuard: T, required: false, repeat: "repeat", latePolicy: "defer", stale: null, priority: 0,
    skipPolicy: "finish", allowFormalReread: false, castActorIds: ["hero"],
    variants: [{ id: "main", when: T, steps: [say("hero", "Synthetic camp line"),
      { kind: "choice", options: [{ id: "o1", text: "Synthetic a", big: false, effects: [] }, { id: "o2", text: "Synthetic b", big: true, effects: [] }] }] }],
    recallVariantId: null, unlocksCgIds: [], estimatedSeconds: 10 };
  const relationship = { thresholds: [0, 10], sortieLead: 1, sortieSupport: 1, plazaTap: 1, defenseLead: 1, campSmall: 1, campBig: 2,
    campEveryDays: 3, plazaPerDay: [{ when: T, value: 1 }], source: src };
  return { ...c, catalogId, scenes: [...c.scenes, camp], relationship };
}
