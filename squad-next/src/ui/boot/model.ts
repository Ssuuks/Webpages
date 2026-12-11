// Boot screen view model (DIP-09 §7). Pure: BootState + the screen's own confirmation step → what
// to show and which buttons exist. The DOM layer (screen.ts) only renders this and maps button ids to
// the app's explicit actions. Nothing here deletes or starts anything by itself.
import type { BootState } from "../../contracts/query.ts";
import type { CommandResult } from "../../contracts/commands.ts";

export type BootAction =
  | "new-game"          // start immediately (no-save) or the last confirmation step
  | "ask-reset"         // first confirmation for other-version / corrupt
  | "ask-reset-again"   // second confirmation (corrupt only)
  | "cancel"
  | "take-over"
  | "export"
  | "retry"
  | "dismiss";
export type BootButton = Readonly<{ action: BootAction; label: string; tone: "primary" | "danger" | "plain" }>;
export type BootStep = "idle" | "confirm-1" | "confirm-2";
export type BootView = Readonly<{
  /** stable id for tests and analytics; never shown */
  id: string;
  title: string;
  body: string | null;
  buttons: readonly BootButton[];
  /** ready with a discarded activity: a one-time notice over the hub, not a full screen */
  overlay: boolean;
}>;

const ACTIVITY: Readonly<Record<"battle" | "settlement" | "scene", string>> = {
  battle: "전투", settlement: "정산", scene: "장면",
};

/** null: nothing to show (ready with no notice, or the notice was already dismissed). */
export function bootView(state: BootState, step: BootStep, noticeSeen: boolean): BootView | null {
  switch (state.kind) {
    case "loading":
      return { id: "loading", title: "불러오는 중", body: null, buttons: [], overlay: false };
    case "ready": {
      if (state.discarded === null || noticeSeen) return null;
      const what = ACTIVITY[state.discarded];
      return {
        id: `discarded-${state.discarded}`, overlay: true, title: "알림",
        body: `버전이 바뀌어 진행 중이던 ${what}을(를) 종료했습니다(보상 없음).`,
        buttons: [{ action: "dismiss", label: "확인", tone: "primary" }],
      };
    }
    case "new-game-required":
      if (state.reason === "no-save") {
        return { id: "no-save", overlay: false, title: "새 게임", body: null,
          buttons: [{ action: "new-game", label: "새 게임 시작", tone: "primary" }] };
      }
      if (step === "idle") {
        return { id: "other-version", overlay: false, title: "이전 버전 저장",
          body: "이전 버전 저장은 이어갈 수 없습니다.",
          buttons: [{ action: "ask-reset", label: "새 게임", tone: "primary" }] };
      }
      return { id: "other-version-confirm", overlay: false, title: "새 게임을 시작할까요?",
        body: "새 게임을 시작하면 이전 버전 저장이 지워지고 되돌릴 수 없습니다.",
        buttons: [
          { action: "new-game", label: "지우고 새 게임", tone: "danger" },
          { action: "cancel", label: "취소", tone: "plain" },
        ] };
    case "taken-over":
      return { id: "taken-over", overlay: false, title: "다른 탭에서 진행 중",
        body: "이 게임은 다른 탭에서 진행 중입니다.",
        buttons: [{ action: "take-over", label: "이 탭에서 계속", tone: "primary" }] };
    case "corrupt":
      if (step === "idle") {
        return { id: "corrupt", overlay: false, title: "저장을 읽을 수 없음",
          body: "저장 데이터가 손상되었습니다. 원본을 내보내 두거나 새 게임을 시작할 수 있습니다.",
          buttons: [
            { action: "export", label: "원본 내보내기", tone: "plain" },
            { action: "ask-reset", label: "새 게임", tone: "primary" },
          ] };
      }
      if (step === "confirm-1") {
        return { id: "corrupt-confirm-1", overlay: false, title: "저장을 지울까요?",
          body: "새 게임을 시작하려면 손상된 저장을 지워야 합니다. 먼저 원본을 내보내 두는 것을 권합니다.",
          buttons: [
            { action: "ask-reset-again", label: "계속", tone: "danger" },
            { action: "export", label: "원본 내보내기", tone: "plain" },
            { action: "cancel", label: "취소", tone: "plain" },
          ] };
      }
      return { id: "corrupt-confirm-2", overlay: false, title: "정말 지울까요?",
        body: "지운 저장은 되돌릴 수 없습니다.",
        buttons: [
          { action: "new-game", label: "지우고 새 게임", tone: "danger" },
          { action: "cancel", label: "취소", tone: "plain" },
        ] };
    case "storage-error":
      return { id: "storage-error", overlay: false, title: "저장소에 접근하지 못함",
        body: "잠시 후 다시 시도해 주세요.",
        buttons: [{ action: "retry", label: "다시 시도", tone: "primary" }] };
  }
}

/** Next confirmation step for a button press; null when the press leaves the step machine. */
export function nextStep(step: BootStep, action: BootAction): BootStep | null {
  if (action === "ask-reset") return "confirm-1";
  if (action === "ask-reset-again") return step === "confirm-1" ? "confirm-2" : step;
  if (action === "cancel") return "idle";
  return null;
}

/** Toast text for a rejected command that must keep the current screen (DIP-09 §7, V15).
 *  null: not a storage problem (the caller shows its own reason, or nothing). */
export function commandToast(r: CommandResult): string | null {
  if (r.ok) return null;
  if (r.reason === "storage-error") return "저장하지 못했습니다. 다시 시도해 주세요.";
  if (r.reason === "stale") return "다른 곳에서 진행 상태가 바뀌었습니다. 다시 시도해 주세요.";
  return null;
}
