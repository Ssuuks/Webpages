// Scene player on a scripted driver (GameApplication's scene surface): frames come from the real
// frameAt() over synthetic steps; commands are recorded and answered as the query string says.
// ?start=<beat> opens at a beat (restore); ?reject=storage-error|stale makes the next command fail once.
import { SCENE_CSS, mountScenePlayer } from "/src/ui/scene-player/player.ts";
import { speakerIndex } from "/src/ui/scene-player/model.ts";
import { frameAt, beatsOf } from "/src/contracts/scene.ts";

const long = Array.from({ length: 14 }, (_, i) => `긴 원고 ${i + 1}번째 줄입니다. 줄바꿈과 스크롤을 확인합니다.`).join("\n");
const steps = [
  { kind: "background", assetId: "fx_bg_absent" },
  { kind: "say", speakerId: "fx_hero", portraitId: null, expression: null, text: "첫 번째 대사." },
  { kind: "say", speakerId: "fx_chief", portraitId: "fx_portrait_hero", expression: null, text: "지휘관 대사(얼굴 없음)." },
  { kind: "cg", assetId: "fx_cg_absent" },
  { kind: "sound", cueId: "fx_sound" },
  { kind: "fx", effect: "flash", ms: 200 },
  { kind: "say", speakerId: "fx_guide", portraitId: null, expression: null, text: long },
  { kind: "narrate", text: "지문입니다." },
  { kind: "center", text: "중앙 문구" },
  { kind: "emphasis", text: "강조!" },
  { kind: "countdown", from: 3, to: 1 },
  { kind: "choice", options: [{ id: "opt_a", text: "첫째 선택", big: false, effects: [] }, { id: "opt_b", text: "둘째 선택", big: true, effects: [] }] },
  { kind: "say", speakerId: "fx_hero", portraitId: null, expression: null, text: "끝." },
];
const params = new URLSearchParams(location.search);
const cast = speakerIndex({
  actors: [{ id: "fx_hero", name: "주인공", portraitId: "fx_portrait_hero" }],
  speakers: [{ id: "fx_chief", name: "지휘관", portraitId: null, faceless: true }, { id: "fx_guide", name: "안내자", portraitId: "fx_portrait_guide", faceless: false }],
});
const resolve = (id) => id === "fx_portrait_hero" ? { kind: "builtin", slotId: id, present: "silhouette", via: [] }
  : id === null ? { kind: "absent", slotId: null } : { kind: "absent", slotId: id };
let beat = Number(params.get("start") ?? 0);
let reject = params.get("reject");
const total = beatsOf(steps).length;
const listeners = new Set();
const log = { advances: [], commands: [], sounds: [], music: [] };
const notify = () => { for (const l of listeners) l(); };
const style = document.createElement("style"); style.textContent = SCENE_CSS; document.head.append(style);
let n = 0;
mountScenePlayer(document.getElementById("app"), {
  driver: {
    scene: () => beat > total ? null : { occurrenceId: "fx_occ", sceneId: "fx_scene", frame: frameAt(steps, Math.min(beat, total)), skippable: true, replay: false },
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
    sceneAdvance(occ, b) { log.advances.push(b); if (b !== beat) return; if (frameAt(steps, beat).wait?.kind === "choice") return; beat++; notify(); },
    async execute(cmd) {
      log.commands.push(cmd);
      await new Promise(r => setTimeout(r, 50));
      if (reject) { const reason = reject; reject = null; return { ok: false, reason, detail: null }; }
      if (cmd.kind === "scene-choose") { beat++; notify(); }
      if (cmd.kind === "scene-skip") { beat = total + 1; notify(); }
      return { ok: true, receipt: { commandId: cmd.commandId }, replayed: false };
    },
    revision: () => 7,
  },
  speakers: cast, resolve, devLabels: true,
  audio: { playSound: (id) => log.sounds.push(id), setMusic: (id) => log.music.push(id) },
  newCommandId: () => `fx-cmd-${++n}`,
});
window.__scene = { get beat() { return beat; }, total, log };
window.__ready = true;
