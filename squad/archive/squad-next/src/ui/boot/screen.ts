// Boot screen DOM (DIP-09 §7). Renders bootView() and maps buttons to the app's explicit actions.
// The reset only runs from the last confirmation button; a failed action keeps the screen and shows
// a toast (no success effect, V15).
import type { BootState } from "../../contracts/query.ts";
import { bootView, nextStep, type BootAction, type BootStep } from "./model.ts";

export type BootActions = Readonly<{
  boot(): BootState;
  subscribe(listener: () => void): () => void;
  takeOver(): Promise<BootState>;
  newGame(): Promise<BootState>;
  /** re-run boot from storage-error (Application.start); main wires it */
  retry(): Promise<BootState>;
  /** raw stored record for the corrupt-save export (SaveRepository.readRaw) */
  exportRaw(): Promise<string | null>;
  /** hand the raw text to the user (download); main wires it so ui stays storage-free */
  download(name: string, text: string): void;
}>;

export interface BootScreen {
  /** true while the boot screen covers the app (anything but ready-without-notice) */
  readonly blocking: boolean;
  dispose(): void;
}

export const BOOT_CSS = `
.boot{position:absolute;inset:0;display:grid;place-items:center;background:#15171c;color:#f2f2f2;z-index:20}
.boot[data-overlay="true"]{background:#000a}
.boot[hidden]{display:none}
.boot .box{width:min(320px,86vw);display:grid;gap:12px;text-align:center}
.boot h1{font-size:22px;margin:0}
.boot p{margin:0;font-size:16px;line-height:1.5;opacity:.9}
.boot button{min-height:48px;border:0;border-radius:12px;font:inherit;font-size:16px;background:#3a4050;color:#fff}
.boot button.primary{background:#16a6b8}
.boot button.danger{background:#b23b3b}
.boot button:disabled{opacity:.5}
.boot-toast{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);transform:translateX(-50%);background:#2b2f38;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;z-index:30;max-width:86vw}
`;

export function showToast(parent: HTMLElement, text: string, ms = 2600): void {
  const t = parent.ownerDocument.createElement("div");
  t.className = "boot-toast"; t.setAttribute("role", "status"); t.dataset.testid = "toast"; t.textContent = text;
  parent.append(t);
  parent.ownerDocument.defaultView?.setTimeout(() => t.remove(), ms);
}

export function mountBootScreen(parent: HTMLElement, a: BootActions): BootScreen {
  const doc = parent.ownerDocument;
  const root = doc.createElement("div");
  root.className = "boot"; root.dataset.testid = "boot";
  parent.append(root);
  let step: BootStep = "idle";
  let noticeSeen = false;
  let busy = false;
  let lastKind = a.boot().kind;
  let blocking = true;

  const run = async (action: BootAction) => {
    const s = nextStep(step, action);
    if (s !== null) { step = s; render(); return; }
    if (action === "dismiss") { noticeSeen = true; render(); return; }
    busy = true; render();
    try {
      if (action === "export") {
        const raw = await a.exportRaw();
        if (raw === null) showToast(parent, "내보낼 저장이 없습니다.");
        else a.download("squad-save-original.json", raw);
      } else {
        const before = a.boot();
        const after = action === "new-game" ? await a.newGame() : action === "take-over" ? await a.takeOver() : await a.retry();
        if (after.kind === "storage-error" || (after.kind === before.kind && after.kind !== "ready")) {
          showToast(parent, "완료하지 못했습니다. 다시 시도해 주세요.");
        }
        step = "idle";
      }
    } catch {
      showToast(parent, "완료하지 못했습니다. 다시 시도해 주세요.");
    } finally { busy = false; render(); }
  };

  const render = () => {
    const state = a.boot();
    if (state.kind !== lastKind) { step = "idle"; lastKind = state.kind; }
    const v = bootView(state, step, noticeSeen);
    blocking = v !== null;
    root.hidden = v === null;
    root.replaceChildren();
    if (v === null) return;
    root.dataset.view = v.id;
    root.dataset.overlay = String(v.overlay);
    const box = doc.createElement("div"); box.className = "box";
    box.setAttribute("role", v.overlay ? "alertdialog" : "dialog");
    const h = doc.createElement("h1"); h.textContent = v.title; box.append(h);
    if (v.body !== null) { const p = doc.createElement("p"); p.textContent = v.body; box.append(p); }
    for (const b of v.buttons) {
      const el = doc.createElement("button");
      el.className = b.tone; el.textContent = b.label; el.dataset.action = b.action; el.disabled = busy;
      el.onclick = () => { if (!busy) void run(b.action); };
      box.append(el);
    }
    root.append(box);
  };

  const off = a.subscribe(render);
  render();
  return {
    get blocking() { return blocking; },
    dispose() { off(); root.remove(); },
  };
}
