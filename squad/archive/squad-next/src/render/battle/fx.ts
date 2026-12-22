// Cue-driven presentation effects (DIP-09 §2): particles, floating numbers, flashes and banners. Fed
// by VisualCue (drained once per frame by the loop); never read back by the simulation, so how many
// effects run (or none) cannot change a result (V10). Randomness here is render-only Math.random.
import type { VisualCue } from "../../contracts/battle.ts";
import { gateLabel } from "./view-math.ts";

export type Fx =
  | Readonly<{ kind: "spark"; x: number; z: number; vx: number; vz: number; born: number; life: number; color: string }>
  | Readonly<{ kind: "text"; x: number; z: number; text: string; born: number; life: number; color: string }>
  | Readonly<{ kind: "ring"; x: number; z: number; born: number; life: number; color: string; maxR: number }>
  | Readonly<{ kind: "flash"; born: number; life: number; color: string }>
  | Readonly<{ kind: "banner"; text: string; born: number; life: number; color: string }>;

export const FX_CAP = 220;
export const COLOR = {
  good: "#7ee081", bad: "#ff6b6b", mul: "#7fb8ff", div: "#c59bff", warn: "#ffcf5a", hit: "#fff3c4",
  kill: "#ffa94d", skill: "#7ff0ff", text: "#f2f2f2",
} as const;

export type FxRandom = () => number;

/** Turn cues into effects. `now` is the presentation time of this frame (ms). */
export function cueEffects(cues: readonly VisualCue[], now: number, rnd: FxRandom = Math.random): Fx[] {
  const out: Fx[] = [];
  const burst = (x: number, z: number, n: number, speed: number, color: string, life: number) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, s = speed * (0.4 + rnd() * 0.6);
      out.push({ kind: "spark", x, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, born: now, life, color });
    }
  };
  for (const c of cues) {
    switch (c.kind) {
      case "shot": break; // muzzle flashes are drawn from projectiles themselves; sound only
      case "hit": burst(c.x, c.z, 3, 3, COLOR.hit, 220); break;
      case "kill": burst(c.x, c.z, 8, 5, COLOR.kill, 420); break;
      case "rescue": out.push({ kind: "text", x: c.x, z: c.z, text: "+", born: now, life: 700, color: COLOR.good }); break;
      case "heal": out.push({ kind: "ring", x: c.x, z: c.z, born: now, life: 500, color: COLOR.good, maxR: 2 }); break;
      case "loss": out.push({ kind: "flash", born: now, life: 180, color: "rgba(255,80,80,0.22)" }); burst(c.x, c.z, 4, 3, COLOR.bad, 300); break;
      case "breach": out.push({ kind: "flash", born: now, life: 260, color: "rgba(255,80,80,0.3)" }); break;
      case "gate": {
        const gain = c.after - c.before;
        const color = c.op === "div" ? COLOR.div : c.op === "mul" ? COLOR.mul : gain >= 0 ? COLOR.good : COLOR.bad;
        out.push({ kind: "text", x: c.x, z: c.z, text: `${gateLabel(c.op, c.value)}  ${c.before}→${c.after}`, born: now, life: 900, color });
        break;
      }
      case "skill-cast": out.push({ kind: "ring", x: c.x, z: c.z, born: now, life: 600, color: COLOR.skill, maxR: 6 }); break;
      case "skill-end": case "skill-ready": break; // HUD shows these states
      case "boss-warn": out.push({ kind: "banner", text: "⚠ 경고", born: now, life: 900, color: COLOR.warn }); break;
      case "boss-phase": out.push({ kind: "banner", text: "보스 격노", born: now, life: 1100, color: COLOR.bad }); break;
      case "boss-defeat": burst(c.x, c.z, 24, 8, COLOR.kill, 900); out.push({ kind: "flash", born: now, life: 300, color: "rgba(255,255,255,0.35)" }); break;
      case "crown-break": burst(c.x, c.z, 16, 6, COLOR.warn, 700); break;
      case "offer": case "segment": break;
    }
  }
  return out;
}

/** Drop finished effects and keep at most FX_CAP (oldest first out). */
export function liveEffects(list: readonly Fx[], now: number): Fx[] {
  const alive = list.filter(f => now - f.born < f.life);
  return alive.length > FX_CAP ? alive.slice(alive.length - FX_CAP) : alive;
}
