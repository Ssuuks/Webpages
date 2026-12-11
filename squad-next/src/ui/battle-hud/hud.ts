// Battle HUD DOM (DIP-09 §1, §5): troops and course progress at the top, boss hp under them, the
// skill button in the bottom thumb zone, pause → resume / abort with one confirmation step. Abort only
// emits the intent; the app runs abort-battle (V0-10) or the loop's abort. No rule is computed here.
import type { BattleProjection } from "../../contracts/battle.ts";
import { hudModel, type HudModel } from "./model.ts";

export type HudHandlers = Readonly<{
  onSkill(): void;
  onPause(): void;
  onResume(): void;
  /** called after the player confirmed (2nd step) */
  onAbort(): void;
}>;

export interface BattleHudView {
  update(p: BattleProjection): void;
  /** paused by the page (hidden) or the pause button */
  setPaused(paused: boolean): void;
  readonly model: HudModel | null;
  dispose(): void;
}

export const HUD_CSS = `
.bhud{position:absolute;inset:0;pointer-events:none;font-family:inherit;color:#f2f2f2;user-select:none;-webkit-user-select:none}
.bhud button{pointer-events:auto;font:inherit;border:0;border-radius:12px;cursor:pointer;touch-action:manipulation}
.bhud-top{position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 8px;display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;background:linear-gradient(#000a,#0000)}
.bhud-troops{font-size:26px;font-weight:800;min-width:56px;text-shadow:0 1px 2px #000}
.bhud-troops[data-full="true"]{color:#ffcf5a}
.bhud-prog{height:8px;border-radius:4px;background:#ffffff26;overflow:hidden}
.bhud-prog>i{display:block;height:100%;background:#7ee081;width:0}
.bhud-pause{width:44px;height:44px;background:#ffffff1f;color:#fff;font-size:18px}
.bhud-boss{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 64px);display:none}
.bhud-boss[data-on="true"]{display:block}
.bhud-boss .bar{height:10px;border-radius:5px;background:#ffffff26;overflow:hidden}
.bhud-boss .bar>i{display:block;height:100%;background:#ff6b6b;width:0}
.bhud-boss small{display:block;margin-top:3px;font-size:12px;opacity:.85;text-align:right}
.bhud-skill{position:absolute;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);width:84px;height:84px;border-radius:50%!important;font-size:15px;font-weight:800;background:#2b6f7a;color:#fff;box-shadow:0 4px 14px #0008}
.bhud-skill[data-kind="ready"]{background:#16a6b8}
.bhud-skill[data-kind="active"]{background:#7ff0ff;color:#0b2c33}
.bhud-skill[data-kind="charging"]{opacity:.7}
.bhud-skill[data-kind="hidden"]{display:none}
.bhud-banner{position:absolute;left:0;right:0;top:38%;text-align:center;font-size:40px;font-weight:900;text-shadow:0 2px 8px #000;display:none}
.bhud-banner[data-on="true"]{display:block}
.bhud-sheet{position:absolute;inset:0;background:#000b;display:none;place-items:center;pointer-events:auto}
.bhud-sheet[data-on="true"]{display:grid}
.bhud-sheet .box{background:#262a33;border-radius:16px;padding:20px;width:min(300px,82vw);display:grid;gap:12px;text-align:center}
.bhud-sheet .box p{margin:0 0 4px;font-size:17px;line-height:1.45}
.bhud-sheet .box button{min-height:48px;font-size:16px;background:#3a4050;color:#fff}
.bhud-sheet .box button.primary{background:#16a6b8}
.bhud-sheet .box button.danger{background:#b23b3b}
`;

export function mountHud(parent: HTMLElement, h: HudHandlers): BattleHudView {
  const doc = parent.ownerDocument;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string) => {
    const e = doc.createElement(tag); e.className = cls; if (text !== undefined) e.textContent = text; return e;
  };
  const root = el("div", "bhud");
  root.dataset.testid = "battle-hud";
  const top = el("div", "bhud-top");
  const troops = el("div", "bhud-troops", "0");
  troops.dataset.testid = "hud-troops";
  const prog = el("div", "bhud-prog"); const progFill = doc.createElement("i"); prog.append(progFill);
  prog.dataset.testid = "hud-progress";
  const pause = el("button", "bhud-pause", "⏸");
  pause.setAttribute("aria-label", "일시정지");
  pause.dataset.testid = "hud-pause";
  top.append(troops, prog, pause);
  const boss = el("div", "bhud-boss"); const bossBar = el("div", "bar"); const bossFill = doc.createElement("i"); bossBar.append(bossFill);
  const bossText = doc.createElement("small"); boss.append(bossBar, bossText);
  boss.dataset.testid = "hud-boss";
  const skill = el("button", "bhud-skill", "스킬");
  skill.dataset.testid = "hud-skill";
  const banner = el("div", "bhud-banner");
  banner.dataset.testid = "hud-banner";
  // pause sheet: step 1 resume/abort, step 2 abort confirmation
  const sheet = el("div", "bhud-sheet"); sheet.dataset.testid = "hud-sheet"; sheet.dataset.noDrag = "";
  const box = el("div", "box");
  sheet.append(box);
  root.append(top, boss, skill, banner, sheet);
  parent.append(root);

  let model: HudModel | null = null;
  let paused = false;

  const showSheet = (step: "pause" | "confirm" | null) => {
    box.replaceChildren();
    sheet.dataset.on = String(step !== null);
    if (step === "pause") {
      const p = el("p", "", "일시정지");
      const go = el("button", "primary", "계속하기"); go.dataset.testid = "hud-resume";
      const quit = el("button", "danger", "포기하기"); quit.dataset.testid = "hud-abort";
      go.onclick = () => { showSheet(null); paused = false; h.onResume(); };
      quit.onclick = () => showSheet("confirm");
      box.append(p, go, quit);
    } else if (step === "confirm") {
      const p = el("p", "", "지금 포기하면 이번 전투는 보상 없이 끝납니다.");
      const yes = el("button", "danger", "포기"); yes.dataset.testid = "hud-abort-confirm";
      const no = el("button", "", "돌아가기"); no.dataset.testid = "hud-abort-cancel";
      yes.onclick = () => { showSheet(null); h.onAbort(); };
      no.onclick = () => showSheet("pause");
      box.append(p, yes, no);
    }
  };
  pause.onclick = () => { if (paused || model?.banner) return; paused = true; h.onPause(); showSheet("pause"); };
  // pointerdown (not click) so a thumb press reaches the next tick without the click delay
  skill.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); if (!paused && model?.skill.kind === "ready") h.onSkill(); });

  // Keyboard/assistive activation produces a click with detail 0; pointer presses already cast above.
  skill.addEventListener("click", (e) => { if (e.detail === 0 && !paused && model?.skill.kind === "ready") h.onSkill(); });

  return {
    update(p) {
      const m = hudModel(p);
      model = m;
      troops.textContent = m.troops;
      troops.dataset.full = String(m.troopsFull);
      progFill.style.width = `${m.progressPct}%`;
      prog.dataset.value = String(m.progressPct);
      boss.dataset.on = String(m.boss !== null);
      if (m.boss) { bossFill.style.width = `${m.boss.pct}%`; bossText.textContent = m.boss.text; }
      skill.dataset.kind = m.skill.kind;
      if (m.skill.kind !== "hidden") skill.textContent = m.skill.label;
      skill.disabled = m.skill.kind !== "ready";
      banner.dataset.on = String(m.banner !== null);
      banner.textContent = m.banner === "won" ? "승리" : m.banner === "lost" ? "패배" : "";
      if (m.banner !== null) pause.disabled = true;
    },
    setPaused(v) {
      if (v === paused) return;
      paused = v;
      if (v) showSheet("pause"); else showSheet(null);
    },
    get model() { return model; },
    dispose() { root.remove(); },
  };
}
