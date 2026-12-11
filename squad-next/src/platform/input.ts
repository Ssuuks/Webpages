// InputPort (DIP-09 §5, ports.ts): touch drag → `target x` (relative: offset from the squad x at the
// start of the drag), keyboard ←/→/A/D → `axis`, skill button / Space → latched edge consumed by one
// tick. Only the first pointer moves; a second pointer is ignored (never a skill). While the page is
// hidden every input is dropped. The app loop samples once per tick (00 §5.4).
import type { InputPort, InputSample } from "../contracts/ports.ts";

export type InputMapping = Readonly<{
  /** screen clientX → world x (renderer camera); null when no frame has been drawn yet */
  toWorldX(clientX: number): number | null;
  /** current squad x (last projection) for relative drags */
  squadX(): number;
  /** A paused battle must not accumulate input for its next running tick. */
  isPaused?(): boolean;
}>;

const LEFT = new Set(["ArrowLeft", "a", "A"]);
const RIGHT = new Set(["ArrowRight", "d", "D"]);

/** −1, 0 or +1 from the held keys (both directions held = 0). */
export function axisFrom(held: ReadonlySet<string>): -1 | 0 | 1 {
  let l = false, r = false;
  for (const k of held) { if (LEFT.has(k)) l = true; if (RIGHT.has(k)) r = true; }
  return l === r ? 0 : l ? -1 : 1;
}
/** Controls that own their own press (HUD buttons, the pause sheet, anything marked
 *  data-no-drag) never start a drag: capturing their pointer would steal the click. */
const NO_DRAG = "button, a, input, select, textarea, [role=button], [data-no-drag]";
export function startsDrag(target: EventTarget | null): boolean {
  const t = target as { closest?: (sel: string) => unknown } | null;
  return !(t !== null && typeof t.closest === "function" && t.closest(NO_DRAG) !== null);
}
/** Relative drag: the squad follows the finger's movement, not its absolute place. */
export function dragTarget(startSquadX: number, startWorldX: number, nowWorldX: number): number {
  return startSquadX + (nowWorldX - startWorldX);
}

export interface BrowserInput extends InputPort {
  /** HUD skill button press (same latch as Space) */
  pressSkill(): void;
  setHidden(hidden: boolean): void;
}

export function createInput(surface: HTMLElement, mapping: InputMapping): BrowserInput {
  const doc = surface.ownerDocument;
  const held = new Set<string>();
  let skill = false;
  let hidden = false;
  let drag: { pointerId: number; startSquadX: number; startWorldX: number; target: number } | null = null;

  const onDown = (e: PointerEvent) => {
    if (hidden || mapping.isPaused?.() || drag !== null) return;                    // second pointer: ignored (no skill, no move)
    if (!startsDrag(e.target)) return;                      // HUD control: let its click through
    const w = mapping.toWorldX(e.clientX);
    if (w === null) return;
    drag = { pointerId: e.pointerId, startSquadX: mapping.squadX(), startWorldX: w, target: mapping.squadX() };
    surface.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  };
  const onMove = (e: PointerEvent) => {
    if (drag === null || e.pointerId !== drag.pointerId || hidden) return;
    const w = mapping.toWorldX(e.clientX);
    if (w !== null) drag.target = dragTarget(drag.startSquadX, drag.startWorldX, w);
    e.preventDefault();
  };
  const onUp = (e: PointerEvent) => { if (drag !== null && e.pointerId === drag.pointerId) drag = null; };
  const onKeyDown = (e: KeyboardEvent) => {
    if (hidden || mapping.isPaused?.() || e.defaultPrevented || !startsDrag(e.target)) return;
    if (e.key === " " || e.code === "Space") { if (!e.repeat) skill = true; e.preventDefault(); return; }
    if (LEFT.has(e.key) || RIGHT.has(e.key)) { held.add(e.key); e.preventDefault(); }
  };
  const onKeyUp = (e: KeyboardEvent) => { held.delete(e.key); };
  const onBlur = () => { held.clear(); drag = null; };

  surface.addEventListener("pointerdown", onDown);
  surface.addEventListener("pointermove", onMove);
  surface.addEventListener("pointerup", onUp);
  surface.addEventListener("pointercancel", onUp);
  doc.addEventListener("keydown", onKeyDown);
  doc.addEventListener("keyup", onKeyUp);
  doc.defaultView?.addEventListener("blur", onBlur);

  return {
    sample(): InputSample {
      if (hidden || mapping.isPaused?.()) return { move: null, skill: false };
      if (drag !== null) return { move: { kind: "target", x: drag.target }, skill };
      const a = axisFrom(held);
      return { move: a === 0 ? null : { kind: "axis", value: a }, skill };
    },
    consumeSkill() { skill = false; },
    pressSkill() { if (!hidden && !mapping.isPaused?.()) skill = true; },
    setHidden(h) { hidden = h; if (h) { held.clear(); drag = null; skill = false; } },
    dispose() {
      surface.removeEventListener("pointerdown", onDown);
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerup", onUp);
      surface.removeEventListener("pointercancel", onUp);
      doc.removeEventListener("keydown", onKeyDown);
      doc.removeEventListener("keyup", onKeyUp);
      doc.defaultView?.removeEventListener("blur", onBlur);
    },
  };
}
