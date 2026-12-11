// Scene player DOM (DIP-09 §3). Draws sceneModel() and maps input to the app:
//   tap → finish the typing line first, then sceneAdvance(occurrenceId, beat)
//   skip → confirm → execute scene-skip;  choice → execute scene-choose
//   a rejected command (stale / storage-error / other) keeps the current frame and offers a retry.
// One-shot cues (sound, fx) play only when this player itself moved to a new beat (live entry), never
// on the first frame it shows (restore) — DIP-09 §3. Music is frame state and follows every frame.
import type { CommandResult, UiCommand } from "../../contracts/commands.ts";
import type { AudioPort } from "../../contracts/ports.ts";
import type { SceneView } from "../../contracts/query.ts";
import type { CueStep } from "../../contracts/scene.ts";
import { layoutImage, mapNormRect } from "./layout.ts";
import {
  countdownSeq, sceneModel, speakerAfter, typed,
  type LayerView, type PortraitView, type PrevSpeaker, type Resolve, type SceneModel, type SpeakerLookup,
} from "./model.ts";

/** What the player needs from the app (GameApplication satisfies it). */
export type SceneDriver = Readonly<{
  scene(): SceneView | null;
  subscribe(listener: () => void): () => void;
  sceneAdvance(occurrenceId: string, beat: number): void;
  execute(command: UiCommand): Promise<CommandResult>;
  /** revision the frame was rendered from (scene commands are checked by identity, the field is echoed) */
  revision(): number;
}>;

export type ScenePlayerDeps = Readonly<{
  driver: SceneDriver;
  speakers: SpeakerLookup;
  resolve: Resolve;
  audio: Pick<AudioPort, "playSound" | "setMusic"> | null;
  /** dev catalog: show "ASSET MISSING <slotId>" for absent slots (DIP-09 §4 absent row) */
  devLabels: boolean;
  /** one id per user intent; a retry reuses it so a commit whose reply was lost is replayed, not repeated */
  newCommandId(): string;
}>;

export interface ScenePlayer {
  readonly model: SceneModel | null;
  dispose(): void;
}

/** typing speed (characters per second); UX constant */
export const TYPE_CPS = 40;
/** dialogue lines shown before the box scrolls (DIP-09 §3: 390×844 max 6 lines) */
export const MAX_LINES = 6;

export const SCENE_CSS = `
.scn{position:absolute;inset:0;overflow:hidden;background:#101218;color:#f4f4f4;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.scn canvas.layer{position:absolute;inset:0;width:100%;height:100%}
.scn .solid{position:absolute;inset:0;background:linear-gradient(#2a2f3a,#15171c)}
.scn .fade{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s}
.scn .fade[data-to="black"]{background:#000;opacity:1}.scn .fade[data-to="white"]{background:#fff;opacity:1}
.scn .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.scn .flash.on{animation:scnflash .25s}
@keyframes scnflash{from{opacity:.8}to{opacity:0}}
.scn.shake{animation:scnshake .3s}
@keyframes scnshake{0%,100%{transform:none}25%{transform:translate(-6px,2px)}50%{transform:translate(5px,-3px)}75%{transform:translate(-3px,3px)}}
.scn .portraits{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 196px);height:46%;pointer-events:none}
.scn .pt{position:absolute;bottom:0;width:58%;height:100%}
.scn .pt canvas{width:100%;height:100%}
.scn .pt.cur{right:2%}
.scn .pt.prev{left:2%;opacity:.45;filter:grayscale(.6)}
.scn .pt .sil{position:absolute;left:18%;right:18%;bottom:0;top:12%;border-radius:45% 45% 8% 8%;background:#3b4150}
.scn .box{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);background:#000000c4;border-radius:14px;padding:12px 14px 14px;min-height:96px}
.scn .box[data-place="top"]{bottom:auto;top:calc(env(safe-area-inset-top,0px) + 64px)}
.scn .name{display:inline-block;font-weight:800;font-size:15px;padding:3px 10px;border-radius:8px;background:#16a6b8;margin-bottom:6px}
.scn .line{font-size:17px;line-height:1.55;max-height:calc(1.55em * ${MAX_LINES});overflow-y:auto;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}
.scn .box[data-kind="narrate"] .line{font-style:italic;opacity:.92}
.scn .center{position:absolute;left:8%;right:8%;top:40%;transform:translateY(-50%);text-align:center;font-size:20px;line-height:1.6;white-space:pre-wrap;word-break:keep-all}
.scn .center[data-kind="emphasis"]{font-size:28px;font-weight:900;text-shadow:0 2px 10px #000}
.scn .center[data-kind="countdown"]{font-size:88px;font-weight:900}
.scn .choices{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);display:grid;gap:10px}
.scn .choices button{min-height:52px;border:0;border-radius:12px;font:inherit;font-size:16px;background:#2b3040;color:#fff;padding:10px 14px;text-align:left}
.scn .choices button:disabled{opacity:.5}
.scn .skip{position:absolute;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);min-width:72px;min-height:44px;border:0;border-radius:10px;background:#ffffff26;color:#fff;font:inherit;font-size:14px}
.scn .next{position:absolute;right:22px;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);font-size:13px;opacity:.7;pointer-events:none}
.scn .sheet{position:absolute;inset:0;background:#000b;display:grid;place-items:center}
.scn .sheet .card{background:#262a33;border-radius:16px;padding:20px;width:min(300px,82vw);display:grid;gap:12px;text-align:center}
.scn .sheet p{margin:0;font-size:16px;line-height:1.5}
.scn .sheet button{min-height:48px;border:0;border-radius:12px;font:inherit;font-size:16px;background:#3a4050;color:#fff}
.scn .sheet button.primary{background:#16a6b8}
.scn .notice{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 64px);background:#3a2626;border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;font-size:14px}
.scn .notice button{margin-left:auto;min-height:40px;border:0;border-radius:10px;background:#b23b3b;color:#fff;font:inherit;padding:0 12px}
.scn .missing{position:absolute;left:6px;bottom:6px;font:11px monospace;color:#ff8a8a;pointer-events:none;text-align:left;white-space:pre}
`;

const REJECT_TEXT: Readonly<Record<string, string>> = {
  "storage-error": "저장하지 못했습니다.",
  stale: "다른 곳에서 진행 상태가 바뀌었습니다.",
};

export function mountScenePlayer(parent: HTMLElement, deps: ScenePlayerDeps): ScenePlayer {
  const doc = parent.ownerDocument;
  const win = doc.defaultView;
  const reduced = win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text?: string): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e;
  };
  const root = mk("div", "scn"); root.dataset.testid = "scene";
  const bgHost = mk("div"), cgHost = mk("div"), ptHost = mk("div", "portraits"), textHost = mk("div");
  const fade = mk("div", "fade"), flash = mk("div", "flash"), overlay = mk("div"), dev = mk("div", "missing");
  root.append(bgHost, cgHost, ptHost, textHost, fade, flash, overlay, dev);
  parent.append(root);

  let model: SceneModel | null = null;
  let shownKey: string | null = null;      // occurrenceId:beat of the frame on screen
  let previous: PrevSpeaker | null = null;   // last speaker shown live
  let framePrev: PrevSpeaker | null = null;  // the previous speaker used for the frame on screen
  let redraw = false;                        // resize: draw the same frame again (no cues, same previous)
  let typingStart = 0, typingText = "", typingDone = true, lineEl: HTMLElement | null = null;
  let raf = 0;
  let busy = false;
  let notice: Readonly<{ text: string; retry: () => void }> | null = null;
  let confirmSkip = false;
  let size = { w: 0, h: 0 };

  const images = new Map<string, Promise<HTMLImageElement | null>>();
  const loadImage = (url: string) => {
    let p = images.get(url);
    if (!p) {
      p = new Promise(res => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = new URL(url, doc.baseURI).href; });
      images.set(url, p);
    }
    return p;
  };

  /** draw a layer; returns the screen layout of a drawn image (for textSafeArea) */
  const drawLayer = (host: HTMLElement, v: LayerView, onLayout?: (l: ReturnType<typeof layoutImage> | null) => void) => {
    host.replaceChildren();
    if (v.kind === "empty") { onLayout?.(null); return; }
    if (v.kind === "solid") { host.append(mk("div", "solid")); onLayout?.(null); return; }
    const canvas = mk("canvas", "layer"); host.append(canvas);
    const solid = mk("div", "solid"); host.prepend(solid);         // until the image is decoded
    const def = v.asset.def;
    const render = def.use.kind === "asset" ? def.use.render : null;
    void loadImage(v.asset.url).then(img => {
      if (img === null || !canvas.isConnected) { onLayout?.(null); return; }
      const dpr = Math.min(win?.devicePixelRatio ?? 1, 2);
      canvas.width = Math.round(size.w * dpr); canvas.height = Math.round(size.h * dpr);
      const ctx = canvas.getContext("2d"); if (!ctx) return;
      const l = layoutImage(img.naturalWidth, img.naturalHeight, size.w, size.h, render?.fit ?? null, render?.cropRect ?? null, render?.focalPoint ?? null);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = render?.filter !== "nearest";
      ctx.drawImage(img, l.src.x, l.src.y, l.src.w, l.src.h, l.dst.x, l.dst.y, l.dst.w, l.dst.h);
      solid.remove();
      onLayout?.(l);
    });
  };
  const drawPortrait = (p: PortraitView, cls: string, testid: string) => {
    if (p.kind === "none") return;
    const box = mk("div", `pt ${cls}`); box.dataset.testid = testid; box.dataset.portrait = p.kind;
    if (p.kind === "silhouette") box.append(mk("div", "sil"));
    else {
      box.dataset.slot = p.asset.slotId;
      const c = mk("canvas"); box.append(c);
      const render = p.asset.def.use.kind === "asset" ? p.asset.def.use.render : null;
      void loadImage(p.asset.url).then(img => {
        if (img === null || !c.isConnected) return;
        const r = box.getBoundingClientRect(); const dpr = Math.min(win?.devicePixelRatio ?? 1, 2);
        c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
        const ctx = c.getContext("2d"); if (!ctx) return;
        const l = layoutImage(img.naturalWidth, img.naturalHeight, r.width, r.height, render?.fit ?? "contain", render?.cropRect ?? null, render?.focalPoint ?? [0.5, 1]);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.drawImage(img, l.src.x, l.src.y, l.src.w, l.src.h, l.dst.x, l.dst.y, l.dst.w, l.dst.h);
      });
    }
    ptHost.append(box);
  };

  const tickTyping = () => {
    raf = 0;
    if (typingDone || lineEl === null) return;
    const t = typed(typingText, (win?.performance.now() ?? 0) - typingStart, TYPE_CPS);
    lineEl.textContent = t.shown;
    lineEl.scrollTop = lineEl.scrollHeight;
    typingDone = t.done;
    root.dataset.typing = String(!t.done);
    if (!t.done) raf = win?.requestAnimationFrame(tickTyping) ?? 0;
  };
  const finishTyping = () => {
    if (lineEl) { lineEl.textContent = typingText; lineEl.scrollTop = lineEl.scrollHeight; }
    typingDone = true; root.dataset.typing = "false";
    if (raf) win?.cancelAnimationFrame(raf); raf = 0;
  };
  const startTyping = (el: HTMLElement, text: string) => {
    lineEl = el; typingText = text;
    if (reduced) { finishTyping(); return; }
    typingStart = win?.performance.now() ?? 0; typingDone = false; root.dataset.typing = "true";
    el.textContent = "";
    tickTyping();
  };

  const playCues = (cues: readonly CueStep[]) => {
    for (const c of cues) {
      if (c.kind === "sound") deps.audio?.playSound(c.cueId);
      else if (c.effect === "shake") { root.classList.remove("shake"); void root.offsetWidth; root.classList.add("shake"); }
      else { flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); }
    }
  };

  const meta = () => ({ commandId: deps.newCommandId(), expectedRevision: deps.driver.revision() });
  const run = async (cmd: UiCommand) => {
    if (busy) return;
    busy = true; notice = null; render();
    let r: CommandResult;
    try { r = await deps.driver.execute(cmd); }
    catch { r = { ok: false, reason: "storage-error", detail: null }; }
    busy = false;
    if (!r.ok) notice = { text: `${REJECT_TEXT[r.reason] ?? "진행하지 못했습니다."} 다시 시도해 주세요.`, retry: () => void run(cmd) };
    render();
  };

  const drawText = (m: SceneModel) => {
    textHost.replaceChildren(); ptHost.replaceChildren();
    const t = m.text;
    if (t.kind === "say") {
      if (m.previous) drawPortrait(m.previous.portrait, "prev", "portrait-prev");
      drawPortrait(t.portrait, "cur", "portrait");
      const box = mk("div", "box"); box.dataset.kind = "say"; box.dataset.testid = "dialogue";
      const name = mk("div", "name", t.name); name.dataset.testid = "nameplate";
      const line = mk("div", "line"); line.dataset.testid = "line";
      box.append(name, line); textHost.append(box);
      return { box, line, text: t.text };
    }
    if (t.kind === "narrate") {
      const box = mk("div", "box"); box.dataset.kind = "narrate"; box.dataset.testid = "dialogue";
      const line = mk("div", "line"); line.dataset.testid = "line"; box.append(line); textHost.append(box);
      return { box, line, text: t.text };
    }
    if (t.kind === "center" || t.kind === "emphasis") {
      const c = mk("div", "center"); c.dataset.kind = t.kind; c.dataset.testid = "line"; textHost.append(c);
      return { box: null, line: c, text: t.text };
    }
    if (t.kind === "countdown") {
      const c = mk("div", "center", String(t.from)); c.dataset.kind = "countdown"; c.dataset.testid = "countdown"; textHost.append(c);
      const seq = countdownSeq(t.from, t.to);
      seq.slice(1).forEach((v, i) => win?.setTimeout(() => { if (c.isConnected) c.textContent = String(v); }, (i + 1) * 1000));
      return null;
    }
    if (t.kind === "choice") {
      const list = mk("div", "choices"); list.dataset.testid = "choices";
      for (const o of t.options) {
        const b = mk("button", "", o.text); b.dataset.option = o.id; b.disabled = busy || m.replay;
        b.onclick = (e) => { e.stopPropagation(); void run({ kind: "scene-choose", occurrenceId: m.occurrenceId, beat: m.beat, optionId: o.id, ...meta() }); };
        list.append(b);
      }
      textHost.append(list);
    }
    return null;
  };

  const drawOverlay = (m: SceneModel) => {
    overlay.replaceChildren();
    if (m.skippable && !m.replay && !m.finished) {
      const skip = mk("button", "skip", "건너뛰기"); skip.dataset.testid = "scene-skip"; skip.disabled = busy;
      skip.onclick = (e) => { e.stopPropagation(); confirmSkip = true; render(); };
      overlay.append(skip);
    }
    if (m.tapAdvances && m.text.kind !== "none") { const n = mk("div", "next", "▼"); overlay.append(n); }
    if (notice) {
      const n = mk("div", "notice"); n.dataset.testid = "scene-notice"; n.setAttribute("role", "alert");
      const retry = mk("button", "", "다시 시도"); const again = notice.retry;
      retry.onclick = (e) => { e.stopPropagation(); again(); };
      n.append(mk("span", "", notice.text), retry); overlay.append(n);
    }
    if (confirmSkip) {
      const sheet = mk("div", "sheet"); sheet.dataset.testid = "skip-confirm";
      const card = mk("div", "card");
      const yes = mk("button", "primary", "건너뛰기"); yes.dataset.testid = "skip-yes";
      const no = mk("button", "", "계속 보기"); no.dataset.testid = "skip-no";
      yes.onclick = (e) => { e.stopPropagation(); confirmSkip = false; void run({ kind: "scene-skip", occurrenceId: m.occurrenceId, beat: m.beat, ...meta() }); };
      no.onclick = (e) => { e.stopPropagation(); confirmSkip = false; render(); };
      card.append(mk("p", "", "이 장면을 건너뛸까요?"), yes, no);
      sheet.append(card); overlay.append(sheet);
    }
  };

  function render(): void {
    const view = deps.driver.scene();
    if (view === null) { model = null; root.hidden = true; return; }
    root.hidden = false;
    const key = `${view.occurrenceId}:${view.frame.beat}`;
    const isNew = key !== shownKey;
    const live = isNew && shownKey !== null && shownKey.startsWith(`${view.occurrenceId}:`);
    if (isNew && shownKey !== null && !shownKey.startsWith(`${view.occurrenceId}:`)) previous = null;   // another scene
    if (isNew) framePrev = previous;
    const m = sceneModel(view, deps.speakers, deps.resolve, framePrev);
    model = m;
    root.dataset.beat = String(m.beat); root.dataset.finished = String(m.finished); root.dataset.occurrence = m.occurrenceId;
    deps.audio?.setMusic(view.frame.music);
    fade.dataset.to = m.fade;
    if (isNew || redraw) {
      shownKey = key;
      if (isNew) { notice = null; confirmSkip = false; }
      redraw = false;
      drawLayer(bgHost, m.background);
      const placed = drawText(m);
      drawLayer(cgHost, m.cg, (l) => {
        // textSafeArea: keep the dialogue box off the marked area of the CG (DIP-09 §4)
        const area = m.cg.kind === "image" && m.cg.asset.def.use.kind === "asset" ? m.cg.asset.def.use.render.textSafeArea : null;
        if (l === null || area === null || placed?.box == null) return;
        const r = mapNormRect(l, area);
        placed.box.dataset.place = r.y + r.h > size.h * 0.6 ? "top" : "bottom";
      });
      if (placed) { if (isNew) startTyping(placed.line, placed.text); else { lineEl = placed.line; finishTyping(); } } else finishTyping();
      if (live) playCues(m.cues);
      const after = speakerAfter(m);
      if (after && isNew) previous = after;
      dev.textContent = deps.devLabels ? m.missing.map(id => `ASSET MISSING ${id}`).join("\n") : "";
    } else {
      // same frame (a command finished or was rejected): keep text and layers, refresh controls
      for (const b of textHost.querySelectorAll("button")) (b as HTMLButtonElement).disabled = busy || m.replay;
    }
    drawOverlay(m);
  }

  const onTap = (e: Event) => {
    if ((e.target as HTMLElement | null)?.closest("button")) return;
    const m = model;
    if (m === null || confirmSkip || busy) return;
    if (!typingDone) { finishTyping(); return; }                // first tap completes the line
    if (m.tapAdvances) deps.driver.sceneAdvance(m.occurrenceId, m.beat);
  };
  const onKey = (e: KeyboardEvent) => {
    if (model === null || e.defaultPrevented || (e.key !== "Enter" && e.key !== " ")) return;
    // Native controls own their keyboard activation (choice, skip, confirm, retry).
    // Do not cancel their default click or treat it as a dialogue advance.
    const target = e.target as Element | null;
    if (target?.closest?.("button, a, input, select, textarea, [role=button], [contenteditable=true]")) return;
    e.preventDefault();
    onTap(e);
  };
  root.addEventListener("click", onTap);
  doc.addEventListener("keydown", onKey);
  const measure = (): boolean => {
    const r = root.getBoundingClientRect();
    const next = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
    const changed = next.w !== size.w || next.h !== size.h;
    size = next;
    return changed;
  };
  measure();
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (measure() && model !== null) { redraw = true; render(); } }) : null;
  ro?.observe(root);
  const off = deps.driver.subscribe(render);
  render();
  return {
    get model() { return model; },
    dispose() { off(); ro?.disconnect(); doc.removeEventListener("keydown", onKey); if (raf) win?.cancelAnimationFrame(raf); root.remove(); },
  };
}
