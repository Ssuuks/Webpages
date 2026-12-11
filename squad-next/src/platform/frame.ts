// FrameClockPort and LifecyclePort browser adapters (ports.ts). Presentation time only: the app loop
// turns rAF timestamps into fixed ticks; nothing here is written to GameState or used by rules.
import type { FrameClockPort, LifecyclePort, VisibilityState } from "../contracts/ports.ts";

export function rafClock(win: Window): FrameClockPort {
  return {
    request(cb) {
      const id = win.requestAnimationFrame(cb);
      return () => win.cancelAnimationFrame(id);
    },
  };
}

export function pageLifecycle(doc: Document): LifecyclePort {
  return {
    onVisibility(cb: (s: VisibilityState) => void) {
      const win = doc.defaultView;
      const vis = () => cb(doc.visibilityState === "hidden" ? "hidden" : "visible");
      const hide = () => cb("hidden");
      const show = () => cb("visible");
      doc.addEventListener("visibilitychange", vis);
      win?.addEventListener("pagehide", hide);
      win?.addEventListener("pageshow", show);
      return () => {
        doc.removeEventListener("visibilitychange", vis);
        win?.removeEventListener("pagehide", hide);
        win?.removeEventListener("pageshow", show);
      };
    },
  };
}
