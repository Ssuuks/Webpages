// Boot screen on a scripted boot state machine: records which app actions the screen invoked.
import { BOOT_CSS, mountBootScreen } from "/src/ui/boot/screen.ts";

const style = document.createElement("style"); style.textContent = BOOT_CSS; document.head.append(style);
const params = new URLSearchParams(location.search);
let state = JSON.parse(params.get("state") ?? '{"kind":"loading"}');
const after = JSON.parse(params.get("after") ?? '{"kind":"ready","revision":1,"discarded":null}');
const calls = [];
const listeners = new Set();
const set = (s) => { state = s; for (const l of listeners) l(); return s; };
const act = (name) => async () => { calls.push(name); return set(after); };
mountBootScreen(document.getElementById("app"), {
  boot: () => state,
  subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  takeOver: act("takeOver"), newGame: act("newGame"), retry: act("retry"),
  exportRaw: async () => { calls.push("exportRaw"); return '{"raw":true}'; },
  download: (name) => { calls.push(`download:${name}`); },
});
window.__boot = { get calls() { return [...calls]; }, set };
window.__ready = true;
