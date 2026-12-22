// Pure presentation math for the battle renderer (DIP-09 §2). No DOM, no RNG, no mutation: the input
// projections are read-only and the outputs are new objects. Collision sizes are projection values
// (squad/enemy radius, gate width); this file only maps world units to screen pixels.
import type { BattleProjection, EntityProjection } from "../../contracts/battle.ts";

/** Orthographic top-down camera that follows the squad. World x is lateral (road centre 0), z is the
 * course distance; screen y grows downward, so larger z is drawn higher. */
export type Camera = Readonly<{
  width: number; height: number;
  /** css px per world unit across the road (sizes are drawn with this) */
  scale: number;
  /** css px per world unit along the course (foreshortened so the road ahead is readable) */
  zScale: number;
  /** screen x of world x = 0 */
  cx: number;
  /** screen y of the squad (world z = focusZ) */
  focusY: number;
  focusZ: number;
}>;

/** Fraction of the canvas height where the squad sits (thumb zone below it stays free for drag). */
export const SQUAD_Y_FRAC = 0.74;
/** Road half width is padded so the edge lines stay visible at the screen sides. */
export const ROAD_PAD = 1.12;
/** Course-direction foreshortening (a tilted camera without perspective). 0.5 on a 390×844 portrait
 * screen shows about 30 world units ahead of the squad. Presentation only; collision is unaffected.
 * HOLD: to be matched against the legacy look-ahead once the legacy render evidence is provided. */
export const Z_COMPRESS = 0.5;

export function makeCamera(width: number, height: number, roadHalfWidth: number, focusZ: number): Camera {
  const half = Math.max(roadHalfWidth, 0.5) * ROAD_PAD;
  const scale = width / (2 * half);
  return { width, height, scale, zScale: scale * Z_COMPRESS, cx: width / 2, focusY: height * SQUAD_Y_FRAC, focusZ };
}
export function toScreen(cam: Camera, x: number, z: number): Readonly<{ sx: number; sy: number }> {
  return { sx: cam.cx + x * cam.scale, sy: cam.focusY - (z - cam.focusZ) * cam.zScale };
}
export function toWorldX(cam: Camera, sx: number): number { return (sx - cam.cx) / cam.scale; }
/** world z range visible on screen (for culling) */
export function visibleZ(cam: Camera): Readonly<{ near: number; far: number }> {
  return { near: cam.focusZ - (cam.height - cam.focusY) / cam.zScale, far: cam.focusZ + cam.focusY / cam.zScale };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Interpolated positions between two consecutive projections (alpha 0 = prev, 1 = cur). Entities are
 * matched by id; an entity new in `cur` is drawn at its current place. Only x/z (and hazard x1/z1)
 * are interpolated; every other field is the current tick's value. */
export function interpolate(prev: BattleProjection | null, cur: BattleProjection, alpha: number): BattleProjection {
  if (prev === null || prev.tick === cur.tick) return cur;
  const t = clamp01(alpha);
  const before = new Map(prev.entities.map(e => [e.id, e]));
  const entities = cur.entities.map((e): EntityProjection => {
    const p = before.get(e.id);
    if (!p || p.kind !== e.kind) return e;
    const moved = { ...e, x: lerp(p.x, e.x, t), z: lerp(p.z, e.z, t) };
    if (e.kind === "hazard" && p.kind === "hazard") return { ...moved, kind: "hazard", x1: lerp(p.x1, e.x1, t), z1: lerp(p.z1, e.z1, t) } as EntityProjection;
    return moved as EntityProjection;
  });
  return { ...cur, squad: { ...cur.squad, x: lerp(prev.squad.x, cur.squad.x, t), z: lerp(prev.squad.z, cur.squad.z, t) }, entities };
}

/** True when an entity changed position between two projections (display-only picture choice). */
export function movedIds(prev: BattleProjection | null, cur: BattleProjection): ReadonlySet<number> {
  const out = new Set<number>();
  if (prev === null) return out;
  const before = new Map(prev.entities.map(e => [e.id, e]));
  for (const e of cur.entities) { const p = before.get(e.id); if (p && (p.x !== e.x || p.z !== e.z)) out.add(e.id); }
  return out;
}

/** Display-only troop arrangement inside the squad radius (sunflower spiral). The squad collides as
 * one circle of `radius`; dots never leave it. `cap` limits drawn dots; the count label shows the
 * real number. Returns offsets in world units. */
export function formation(count: number, radius: number, cap = 48): readonly Readonly<{ dx: number; dz: number }>[] {
  const n = Math.max(0, Math.min(Math.floor(count), cap));
  if (n === 0) return [];
  if (n === 1) return [{ dx: 0, dz: 0 }];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const r = Math.max(radius, 0) * 0.85;
  const out: { dx: number; dz: number }[] = [];
  for (let i = 0; i < n; i++) {
    const d = r * Math.sqrt((i + 0.5) / n);
    const a = i * golden;
    out.push({ dx: d * Math.cos(a), dz: d * Math.sin(a) });
  }
  return out;
}

/** Gate/cell label text. `−` is the minus sign so negative add gates read clearly. */
export function gateLabel(op: "add" | "mul" | "div", value: number): string {
  if (op === "add") return value >= 0 ? `+${value}` : `−${Math.abs(value)}`;
  return op === "mul" ? `×${value}` : `÷${value}`;
}
