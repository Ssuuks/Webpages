// Canvas mount (DIP-09 §2): internal resolution = css size × min(DPR, 2); on resize only the canvas is
// reset (the renderer keeps its state). Browser-only; the renderer itself is DOM-free for Node tests.
import type { BattleRenderer } from "./renderer.ts";

export const DPR_CAP = 2;

export interface CanvasView {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /** css size of the canvas */
  size(): Readonly<{ width: number; height: number; dpr: number }>;
  /** call once the renderer exists; resizes are forwarded to it */
  attach(renderer: BattleRenderer): void;
  dispose(): void;
}

export function mountCanvas(parent: HTMLElement): CanvasView {
  const doc = parent.ownerDocument;
  const win = doc.defaultView;
  const canvas = doc.createElement("canvas");
  canvas.className = "battle-canvas";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;";
  parent.append(canvas);
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("canvas 2d unavailable");
  let renderer: BattleRenderer | null = null;
  let cur = { width: 0, height: 0, dpr: 1 };
  const apply = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(Math.max(win?.devicePixelRatio ?? 1, 1), DPR_CAP);
    const width = Math.max(1, Math.round(rect.width)), height = Math.max(1, Math.round(rect.height));
    if (width === cur.width && height === cur.height && dpr === cur.dpr) return;
    cur = { width, height, dpr };
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    renderer?.resize(width, height, dpr);
  };
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(apply) : null;
  ro?.observe(canvas);
  win?.addEventListener("resize", apply);
  apply();
  return {
    canvas, ctx,
    size: () => cur,
    attach(r) { renderer = r; r.resize(cur.width, cur.height, cur.dpr); },
    dispose() { ro?.disconnect(); win?.removeEventListener("resize", apply); canvas.remove(); renderer = null; },
  };
}
