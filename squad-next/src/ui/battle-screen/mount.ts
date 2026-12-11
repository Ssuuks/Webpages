// Battle screen composition: canvas + renderer + HUD on one surface (DIP-09 §1–§5). ui may not import
// platform/ or app/, so the input device and the loop are injected by main (V0-10) or a test harness;
// this module only wires their screen-side ends (camera → world x for drag input, draw, cues, HUD).
import type { BattleProjection, VisualCue } from "../../contracts/battle.ts";
import type { InputPort } from "../../contracts/ports.ts";
import { mountCanvas } from "../../render/battle/canvas.ts";
import { createBattleRenderer, type BattleRendererOptions } from "../../render/battle/renderer.ts";
import { toWorldX } from "../../render/battle/view-math.ts";
import { HUD_CSS, mountHud, type HudHandlers } from "../battle-hud/hud.ts";

export type InputFactory = (
  surface: HTMLElement,
  mapping: Readonly<{ toWorldX(clientX: number): number | null; squadX(): number; isPaused?(): boolean }>,
) => InputPort & Readonly<{ pressSkill(): void; dispose(): void }>;

export type BattleScreenDeps = Readonly<{
  renderer: BattleRendererOptions;
  makeInput: InputFactory;
  hud: Omit<HudHandlers, "onSkill">;
}>;

export interface BattleScreen {
  readonly input: InputPort;
  /** loop draw callback */
  draw(cur: BattleProjection, prev: BattleProjection | null, alpha: number, nowMs: number): void;
  /** loop cue callback (render effects only; audio is wired separately by main) */
  cues(cues: readonly VisualCue[], nowMs: number): void;
  setPaused(paused: boolean): void;
  /** slot ids that resolved absent (dev evidence) */
  missing(): readonly string[];
  dispose(): void;
}

let cssInjected = false;

export function mountBattleScreen(parent: HTMLElement, deps: BattleScreenDeps): BattleScreen {
  const doc = parent.ownerDocument;
  if (!cssInjected) {
    const style = doc.createElement("style");
    style.textContent = HUD_CSS;
    doc.head.append(style);
    cssInjected = true;
  }
  const surface = doc.createElement("div");
  surface.className = "battle-screen";
  surface.dataset.testid = "battle-screen";
  surface.style.cssText = "position:relative;width:100%;height:100%;overflow:hidden;background:#1b1d23;touch-action:none;";
  parent.append(surface);
  const view = mountCanvas(surface);
  const renderer = createBattleRenderer(view.ctx, deps.renderer);
  view.attach(renderer);
  let squadX = 0;
  let paused = false;
  const input = deps.makeInput(surface, {
    toWorldX(clientX) {
      const cam = renderer.camera();
      if (cam === null) return null;
      const rect = view.canvas.getBoundingClientRect();
      return toWorldX(cam, clientX - rect.left);
    },
    squadX: () => squadX,
    isPaused: () => paused,
  });
  const changePaused = (value: boolean) => { paused = value; input.consumeSkill(); };
  const hud = mountHud(surface, {
    onPause: () => { changePaused(true); deps.hud.onPause(); },
    onResume: () => { changePaused(false); deps.hud.onResume(); },
    onAbort: () => { changePaused(true); deps.hud.onAbort(); },
    onSkill: () => input.pressSkill(),
  });
  return {
    input,
    draw(cur, prev, alpha, nowMs) {
      squadX = cur.squad.x;
      renderer.draw(cur, prev, alpha, nowMs);
      hud.update(cur);
      surface.dataset.tick = String(cur.tick);
      surface.dataset.squadX = cur.squad.x.toFixed(3);
    },
    cues: (c, now) => renderer.cues(c, now),
    setPaused: (p) => { if (p !== paused) changePaused(p); hud.setPaused(p); },
    missing: () => renderer.missing(),
    dispose() { input.dispose(); hud.dispose(); view.dispose(); surface.remove(); },
  };
}
