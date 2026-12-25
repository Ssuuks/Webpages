// Composes the real V0-07 pieces (render + HUD + platform input + app loop) the way main will in V0-10,
// on the test-only scripted session. Exposes read-only evidence on window.__battle for e2e specs.
import { mountBattleScreen } from "/src/ui/battle-screen/mount.ts";
import { createInput } from "/src/platform/input.ts";
import { rafClock } from "/src/platform/frame.ts";
import { createBattleLoop } from "/src/app/loop.ts";
import { spriteIndex } from "/src/render/battle/slots.ts";
import { makeCatalog } from "/tests/fixtures/catalog-fixture.mjs";
import { scriptedSession } from "/tests/support/scripted-battle.mjs";

const params = new URLSearchParams(location.search);
const session = scriptedSession({ maxTicks: Number(params.get("ticks") ?? 3600), strictTick: true });
const cueLog = [];
let loop = null;
let terminal = null;
const screen = mountBattleScreen(document.getElementById("app"), {
  renderer: { resolve: (id) => ({ kind: "absent", slotId: id }), sprites: spriteIndex(makeCatalog()), roadHalfWidth: 4.4, backgroundId: null, devLabels: true },
  makeInput: (surface, mapping) => createInput(surface, mapping),
  hud: {
    onPause: () => loop?.pause(),
    onResume: () => loop?.resume(),
    onAbort: () => loop?.abort(),
  },
});
loop = createBattleLoop({
  session, clock: rafClock(window), input: screen.input,
  draw: screen.draw,
  onCues(cues, now) { for (const c of cues) cueLog.push(c.kind); screen.cues(cues, now); },
  onTerminal(r) { terminal = r; },
});
loop.start();
window.__battle = {
  get ticks() { return loop.ticks; },
  get state() { return loop.state; },
  get squadX() { return session.project().squad.x; },
  get skillUses() { return session.snapshot().state.skillUses; },
  get count() { return session.project().squad.count; },
  get cues() { return [...cueLog]; },
  get terminal() { return terminal; },
  missing: () => screen.missing(),
};
window.__ready = true;
