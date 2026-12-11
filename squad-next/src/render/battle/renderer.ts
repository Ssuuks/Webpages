// Canvas 2D battle renderer (DIP-09 §2, §4). Consumes BattleProjection (prev/cur + alpha) and VisualCue
// only; it never steps a session, never reads GameState/RNG, and never mutates its inputs (V10). Every
// element resolves its slot through the AssetPort `resolve` function: image → sprite scaled to the
// projection collision size; builtin neutral/silhouette, absent and image-not-ready → vector shapes with
// number labels; omit → nothing drawn (collision and HUD unchanged).
import type { BattleProjection, EntityProjection, VisualCue } from "../../contracts/battle.ts";
import type { ResolvedAsset } from "../../contracts/ports.ts";
import { createImageCache, type ImageCache } from "../atlas/images.ts";
import { COLOR, cueEffects, liveEffects, type Fx } from "./fx.ts";
import { slotFor, type SpriteIndex } from "./slots.ts";
import { formation, gateLabel, interpolate, makeCamera, movedIds, toScreen, visibleZ, type Camera } from "./view-math.ts";

export type Resolve = (slotId: string | null) => ResolvedAsset;
export type BattleRendererOptions = Readonly<{
  resolve: Resolve;
  sprites: SpriteIndex;
  /** encounter road half width (world units); camera and drag mapping use it */
  roadHalfWidth: number;
  /** encounter/stage background slot (catalog backgroundId); null → neutral road */
  backgroundId: string | null;
  /** dev catalog: label absent slots "ASSET MISSING <slotId>" (DIP-09 §4 absent row) */
  devLabels: boolean;
  images?: ImageCache;
}>;

export interface BattleRenderer {
  /** css size and device pixel ratio (capped at 2 by the caller's canvas view) */
  resize(cssWidth: number, cssHeight: number, dpr: number): void;
  draw(cur: BattleProjection, prev: BattleProjection | null, alpha: number, nowMs: number): void;
  cues(cues: readonly VisualCue[], nowMs: number): void;
  /** camera of the last drawn frame (input maps screen x → world x with it) */
  camera(): Camera | null;
  /** slot ids that resolved absent in the drawn frames (dev evidence) */
  missing(): readonly string[];
}

type Ctx = CanvasRenderingContext2D;
const ROAD = "#2a2d36", ROAD_EDGE = "#4a4f5c", LANE = "rgba(255,255,255,0.06)";
const FONT = "system-ui, -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";

export function createBattleRenderer(ctx: Ctx, opts: BattleRendererOptions): BattleRenderer {
  const images = opts.images ?? createImageCache(null);
  let cssW = 390, cssH = 844, dpr = 1;
  let cam: Camera | null = null;
  let fx: Fx[] = [];
  const missing = new Set<string>();

  /** usable image for a slot, or null when the shape fallback must be drawn */
  function imageOf(slotId: string | null): Readonly<{ r: ResolvedAsset; img: ReturnType<ImageCache["get"]> | null }> {
    const r = opts.resolve(slotId);
    if (r.kind === "absent" && r.slotId !== null) missing.add(r.slotId);
    return { r, img: r.kind === "image" ? images.get(r.url) : null };
  }

  /** draw an approved image so its collision area matches `size` world units across; true if drawn */
  function drawImage(r: ResolvedAsset, img: ReturnType<ImageCache["get"]> | null, x: number, z: number, size: number): boolean {
    if (r.kind !== "image" || img === null || img.kind !== "ready" || cam === null) return false;
    const render = r.def.use.kind === "asset" ? r.def.use.render : null;
    const anim = r.def.use.kind === "asset" ? r.def.use.animation : null;
    const frame = anim?.frames[0] ?? null;
    const [sx, sy, sw, sh] = frame?.rect ?? render?.cropRect ?? [0, 0, img.image.width, img.image.height];
    const anchor = frame?.anchor ?? render?.anchor ?? [0.5, 0.5];
    let wWorld: number, hWorld: number;
    if (render?.hitArea) {
      const k = size / Math.max(render.hitArea[2], 1e-6);       // hitArea width == collision width
      wWorld = k; hWorld = k * (sh / sw);
    } else if (render?.worldSize && render.worldSize.unit === "world-m") {
      wWorld = render.worldSize.width; hWorld = render.worldSize.height;
    } else { wWorld = size; hWorld = size * (sh / sw); }
    const p = toScreen(cam, x, z);
    const w = wWorld * cam.scale, h = hWorld * cam.scale;
    ctx.imageSmoothingEnabled = render?.filter !== "nearest";
    ctx.drawImage(img.image.source, sx, sy, sw, sh, p.sx - anchor[0] * w, p.sy - anchor[1] * h, w, h);
    return true;
  }

  function label(text: string, sx: number, sy: number, px: number, color: string = COLOR.text): void {
    ctx.font = `700 ${px}px ${FONT}`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(2, px / 5); ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.strokeText(text, sx, sy);
    ctx.fillStyle = color; ctx.fillText(text, sx, sy);
  }
  function bar(sx: number, sy: number, w: number, frac: number, color: string): void {
    const f = Math.max(0, Math.min(1, frac));
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(sx - w / 2, sy, w, 4);
    ctx.fillStyle = color; ctx.fillRect(sx - w / 2, sy, w * f, 4);
  }

  function drawBackground(): void {
    if (cam === null) return;
    const bg = imageOf(opts.backgroundId);
    ctx.fillStyle = "#1b1d24"; ctx.fillRect(0, 0, cssW, cssH);
    if (bg.r.kind === "omit") return;
    if (bg.r.kind === "image" && bg.img?.kind === "ready") {
      // tile vertically, scrolling with the course
      const iw = cssW, ih = iw * (bg.img.image.height / bg.img.image.width);
      const off = ((cam.focusZ * cam.zScale) % ih + ih) % ih;
      for (let y = -ih + off; y < cssH; y += ih) ctx.drawImage(bg.img.image.source, 0, y, iw, ih);
      return;
    }
    const left = toScreen(cam, -opts.roadHalfWidth, cam.focusZ).sx, right = toScreen(cam, opts.roadHalfWidth, cam.focusZ).sx;
    ctx.fillStyle = ROAD; ctx.fillRect(left, 0, right - left, cssH);
    ctx.fillStyle = ROAD_EDGE; ctx.fillRect(left - 2, 0, 2, cssH); ctx.fillRect(right, 0, 2, cssH);
    // distance stripes every 10 world units scroll with z (motion cue)
    const { near, far } = visibleZ(cam);
    ctx.fillStyle = LANE;
    for (let z = Math.floor(near / 10) * 10; z <= far; z += 10) ctx.fillRect(left, toScreen(cam, 0, z).sy, right - left, 1.5);
  }

  function drawEntity(e: EntityProjection, moving: boolean): void {
    if (cam === null) return;
    const s = cam.scale;
    const { key } = slotFor(e, opts.sprites, moving);
    const { r, img } = imageOf(key);
    if (r.kind === "omit") return;
    const p = toScreen(cam, e.x, e.z);
    switch (e.kind) {
      case "gate": {
        if (drawImage(r, img, e.x, e.z, e.width)) { label(gateLabel(e.op, e.value), p.sx, p.sy - 0.6 * s, 16); return; }
        const w = e.width * s, h = Math.max(1.1 * s, 18);
        const color = e.op === "div" ? COLOR.div : e.op === "mul" ? COLOR.mul : e.value >= 0 ? COLOR.good : COLOR.bad;
        ctx.globalAlpha = 0.28; ctx.fillStyle = color; ctx.fillRect(p.sx - w / 2, p.sy - h / 2, w, h); ctx.globalAlpha = 1;
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(p.sx - w / 2, p.sy - h / 2, w, h);
        label(gateLabel(e.op, e.value), p.sx, p.sy, Math.max(14, Math.min(24, h * 0.8)), color);
        return;
      }
      case "fire-gate": {
        if (!drawImage(r, img, e.x, e.z, e.width)) {
          const w = e.width * s, h = Math.max(1.1 * s, 18);
          ctx.globalAlpha = 0.25; ctx.fillStyle = COLOR.warn; ctx.fillRect(p.sx - w / 2, p.sy - h / 2, w, h); ctx.globalAlpha = 1;
          ctx.strokeStyle = COLOR.warn; ctx.lineWidth = 2; ctx.strokeRect(p.sx - w / 2, p.sy - h / 2, w, h);
        }
        label(`+${e.value}/${e.max}`, p.sx, p.sy, 15, COLOR.warn);
        return;
      }
      case "wall": case "crate": case "cage": case "door": {
        if (!drawImage(r, img, e.x, e.z, e.width)) {
          const w = e.width * s, h = Math.max(0.9 * s, 14);
          ctx.fillStyle = e.kind === "crate" ? "#8a6a3d" : e.kind === "cage" ? "#5d6b7a" : "#6b6f7a";
          ctx.fillRect(p.sx - w / 2, p.sy - h / 2, w, h);
          ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(p.sx - w / 2, p.sy - h / 2, w, h);
        }
        label(String(Math.ceil(e.hp)), p.sx, p.sy, 13);
        bar(p.sx, p.sy + Math.max(0.9 * s, 14) / 2 + 2, e.width * s * 0.8, e.hp / e.maxHp, COLOR.warn);
        return;
      }
      case "hazard": {
        const q = toScreen(cam, e.x1, e.z1);
        if (drawImage(r, img, (e.x + e.x1) / 2, (e.z + e.z1) / 2, Math.max(Math.abs(e.x1 - e.x), 1))) return;
        ctx.fillStyle = "rgba(255,120,60,0.25)"; ctx.strokeStyle = "rgba(255,140,80,0.8)"; ctx.lineWidth = 2;
        const x0 = Math.min(p.sx, q.sx), y0 = Math.min(p.sy, q.sy), w = Math.max(Math.abs(q.sx - p.sx), 6), h = Math.max(Math.abs(q.sy - p.sy), 6);
        ctx.fillRect(x0, y0, w, h); ctx.strokeRect(x0, y0, w, h);
        label(e.hazard, x0 + w / 2, y0 + h / 2, 11, COLOR.warn);
        return;
      }
      case "projectile": {
        if (drawImage(r, img, e.x, e.z, 0.3)) return;
        ctx.strokeStyle = e.owner === "enemy" ? COLOR.bad : "#ffe27a"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(p.sx, p.sy + Math.max(0.6 * s, 6)); ctx.stroke();
        return;
      }
      case "enemy": {
        const rad = e.radius * s;
        ctx.globalAlpha = e.state === "dying" ? 0.4 : 1;
        if (!drawImage(r, img, e.x, e.z, e.radius * 2)) {
          ctx.fillStyle = e.state === "stun" ? "#9aa3b5" : "#d9534f";
          ctx.beginPath(); ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (e.hp < e.maxHp) bar(p.sx, p.sy - rad - 7, Math.max(rad * 2, 14), e.hp / e.maxHp, COLOR.bad);
        return;
      }
      case "boss": {
        const rad = e.radius * s;
        if (!drawImage(r, img, e.x, e.z, e.radius * 2)) {
          ctx.fillStyle = "#a83232"; ctx.beginPath(); ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = COLOR.warn; ctx.lineWidth = 3; ctx.stroke();
          label(`P${e.phase + 1}`, p.sx, p.sy, Math.max(12, rad * 0.6));
        }
        if (e.warn !== null) label(`⚠ ${e.warn}`, p.sx, p.sy - rad - 14, 15, COLOR.warn);
        return;
      }
      case "facility": {
        ctx.fillStyle = e.broken ? "#444" : "#5b7c99";
        ctx.fillRect(p.sx - 0.8 * s, p.sy - 0.8 * s, 1.6 * s, 1.6 * s);
        bar(p.sx, p.sy + 0.8 * s + 2, 1.6 * s, e.hp / e.maxHp, COLOR.good);
        return;
      }
    }
  }

  function drawSquad(sq: BattleProjection["squad"]): void {
    if (cam === null) return;
    const s = cam.scale, c = toScreen(cam, sq.x, sq.z);
    ctx.strokeStyle = "rgba(126,224,129,0.45)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(c.sx, c.sy, sq.radius * s, sq.radius * cam.zScale, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#7ee081";
    const dot = Math.max(2.2, Math.min(5, sq.radius * s / 6));
    for (const d of formation(sq.count, sq.radius)) {
      const p = toScreen(cam, sq.x + d.dx, sq.z + d.dz);
      ctx.beginPath(); ctx.arc(p.sx, p.sy, dot, 0, Math.PI * 2); ctx.fill();
    }
    label(String(sq.count), c.sx, c.sy - sq.radius * s - 14, 20, "#ffffff");
  }

  function drawFx(now: number): void {
    if (cam === null) return;
    fx = liveEffects(fx, now);
    for (const f of fx) {
      const t = (now - f.born) / f.life;
      ctx.globalAlpha = Math.max(0, 1 - t);
      switch (f.kind) {
        case "spark": { const p = toScreen(cam, f.x + f.vx * t * 0.4, f.z + f.vz * t * 0.4); ctx.fillStyle = f.color; ctx.fillRect(p.sx - 1.5, p.sy - 1.5, 3, 3); break; }
        case "text": { const p = toScreen(cam, f.x, f.z + t * 3); label(f.text, p.sx, p.sy, 16, f.color); break; }
        case "ring": { const p = toScreen(cam, f.x, f.z); ctx.strokeStyle = f.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.sx, p.sy, f.maxR * cam.scale * t, 0, Math.PI * 2); ctx.stroke(); break; }
        case "flash": ctx.fillStyle = f.color; ctx.fillRect(0, 0, cssW, cssH); break;
        case "banner": label(f.text, cssW / 2, cssH * 0.3, 26, f.color); break;
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawMissing(): void {
    if (!opts.devLabels || missing.size === 0) return;
    ctx.font = `600 10px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillStyle = "rgba(255,207,90,0.85)";
    [...missing].sort().slice(0, 8).forEach((id, i) => ctx.fillText(`ASSET MISSING ${id}`, 6, cssH - 6 - i * 12));
  }

  return {
    resize(w, h, ratio) {
      cssW = w; cssH = h; dpr = Math.min(Math.max(ratio, 1), 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    draw(cur, prev, alpha, nowMs) {
      const p = interpolate(prev, cur, alpha);
      cam = makeCamera(cssW, cssH, opts.roadHalfWidth, p.squad.z);
      const moving = movedIds(prev, cur);
      const { near, far } = visibleZ(cam);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBackground();
      const order = (e: EntityProjection) => (e.kind === "hazard" ? 0 : e.kind === "projectile" ? 3 : e.kind === "enemy" || e.kind === "boss" ? 2 : 1);
      const visible = p.entities.filter(e => {
        const zMax = e.kind === "hazard" ? Math.max(e.z, e.z1) : e.z, zMin = e.kind === "hazard" ? Math.min(e.z, e.z1) : e.z;
        return zMax >= near - 4 && zMin <= far + 4;
      });
      [...visible].sort((a, b) => order(a) - order(b) || b.z - a.z).forEach(e => drawEntity(e, moving.has(e.id)));
      drawSquad(p.squad);
      drawFx(nowMs);
      drawMissing();
    },
    cues(cues, nowMs) { if (cues.length > 0) fx = liveEffects([...fx, ...cueEffects(cues, nowMs)], nowMs); },
    camera: () => cam,
    missing: () => [...missing].sort(),
  };
}
