/** U05-kit — character kit effects and the skill timer (DIP-04 §6, tick step 9).
 * Sources (snapshot already resolved per level, battle.ts ResolvedKitEffect): the leader's passive
 * effects, each support's supportPassive, and the leader's active effects while the skill is on.
 * Composition: same kind from several sources multiplies (…-mul) or adds with FRAC_CAP (frac kinds).
 * V0 implements damage-mul and gate-add-mul; other kinds are added by V1-02 / V3-03 and the runner
 * refuses a loadout that needs one (no silent no-op effects).
 * Skill timer ported in meaning from squad/assets/core.js @ 750602fb heroUpdate L5886 / castHero L5898.
 * Pure: inputs never mutated.
 */
import type { LoadoutSnapshot, ResolvedKitEffect } from "../../contracts/battle.ts";
import { DT, EPS, FRAC_CAP } from "./constants.ts";

export type KitKind = ResolvedKitEffect["kind"];
export const SUPPORTED_KIT_KINDS: ReadonlySet<KitKind> = new Set<KitKind>(["damage-mul", "gate-add-mul"]);

/** Every effect the loadout can ever apply (passives + supports + active), in source order. */
function allEffects(l: LoadoutSnapshot): ResolvedKitEffect[] {
  return [...(l.leader?.passive ?? []), ...l.supports.flatMap(s => s.passive), ...(l.leader?.active?.effects ?? [])];
}
/** Kit kinds in this loadout that the engine does not implement yet (sorted, unique). */
export function unsupportedKitKinds(l: LoadoutSnapshot): KitKind[] {
  return [...new Set(allEffects(l).map(e => e.kind).filter(k => !SUPPORTED_KIT_KINDS.has(k)))].sort();
}
/** Effects in force: leader passive, support passives, then leader active effects while the skill is on. */
export function activeEffects(l: LoadoutSnapshot, skillOn: boolean): ResolvedKitEffect[] {
  return [...(l.leader?.passive ?? []), ...l.supports.flatMap(s => s.passive), ...(skillOn ? l.leader?.active?.effects ?? [] : [])];
}
export function composeMul(values: readonly number[]): number {
  return values.reduce((a, v) => a * v, 1);
}
export function composeFrac(values: readonly number[]): number {
  return Math.min(FRAC_CAP, values.reduce((a, v) => a + v, 0));
}
/** damage-mul product. target "bullet" = squad bullet damage; "gate-fire" = fire-gate rise (only effects
 * with includeGateFire). */
export function damageMul(effects: readonly ResolvedKitEffect[], target: "bullet" | "gate-fire"): number {
  const vals: number[] = [];
  for (const e of effects) if (e.kind === "damage-mul" && (target === "bullet" || e.includeGateFire)) vals.push(e.value);
  return composeMul(vals);
}
export function gateAddMul(effects: readonly ResolvedKitEffect[]): number {
  const vals: number[] = [];
  for (const e of effects) if (e.kind === "gate-add-mul") vals.push(e.value);
  return composeMul(vals);
}
/** Gate value after kit modifiers (DIP-04 §6): positive add values × gate-add-mul, rounded up (float-safe);
 * negative add, mul and div are unchanged. */
export function applyGateKit(op: "add" | "mul" | "div", value: number, effects: readonly ResolvedKitEffect[]): number {
  if (op !== "add" || value <= 0) return value;
  const m = gateAddMul(effects);
  return m === 1 ? value : Math.ceil(value * m - EPS);
}

export type SkillState = Readonly<{ charge: number; activeLeft: number; uses: number }>;
export type SkillTiming = Readonly<{ cooldownSec: number; durationSec: number }>;
export type SkillStep = Readonly<{ skill: SkillState; cast: boolean; ended: boolean; ready: boolean }>;
/** Tick step 9: a running effect counts down (ended when it reaches 0); while not running the charge grows
 * by DT/cooldownSec up to 1 (ready when it reaches 1); a press with full charge and no running effect casts:
 * charge 0, activeLeft = durationSec, uses + 1. No active skill → unchanged. */
export function stepSkill(s: SkillState, active: SkillTiming | null, pressed: boolean): SkillStep {
  if (!active) return { skill: s, cast: false, ended: false, ready: false };
  if (!(active.cooldownSec > 0) || !(active.durationSec >= 0)) throw new RangeError("skill timing");
  let { charge, activeLeft, uses } = s;
  let cast = false, ended = false, ready = false;
  if (activeLeft > 0) { activeLeft -= DT; if (activeLeft <= EPS) { activeLeft = 0; ended = true; } }
  if (activeLeft === 0 && charge < 1) {
    charge += DT / active.cooldownSec;
    if (charge >= 1 - EPS) { charge = 1; ready = true; }
  }
  if (pressed && charge >= 1 && activeLeft === 0) { charge = 0; activeLeft = active.durationSec; uses += 1; cast = true; }
  return { skill: { charge, activeLeft, uses }, cast, ended, ready };
}
