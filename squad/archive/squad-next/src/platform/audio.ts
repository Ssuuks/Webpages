// AudioPort (DIP-09 §6, ports.ts). Web Audio synth for battle cues (UX-owned cue → sound table) and
// catalog audio cues (`synth` symbol in SYNTH or an approved audio slot). Unlock on the first user
// gesture; if the browser blocks audio, everything stays silent and the flow continues. Hidden pauses
// music. Cue playback can never affect the simulation (cues are drained copies, V10).
// Legacy audio.js L123 sfx / music.js port (A16) waits for the prep model's line evidence; until then
// SYNTH holds UX-made sounds and synth music symbols are not played (reported once, never faked).
import type { VisualCue } from "../contracts/battle.ts";
import type { AudioPort } from "../contracts/ports.ts";

export type Tone = Readonly<{ wave: OscillatorType; from: number; to: number; ms: number; gain: number; noise?: boolean }>;
/** Synth symbol table (VN04: every catalog synth symbol must be a key here). */
export const SYNTH: Readonly<Record<string, readonly Tone[]>> = Object.freeze({
  click: [{ wave: "square", from: 660, to: 660, ms: 40, gain: 0.08 }],
  shot: [{ wave: "square", from: 900, to: 420, ms: 45, gain: 0.035 }],
  hit: [{ wave: "triangle", from: 300, to: 160, ms: 60, gain: 0.06 }],
  kill: [{ wave: "sawtooth", from: 220, to: 60, ms: 140, gain: 0.07, noise: true }],
  "gate-up": [{ wave: "sine", from: 520, to: 880, ms: 140, gain: 0.1 }, { wave: "sine", from: 880, to: 1180, ms: 90, gain: 0.07 }],
  "gate-down": [{ wave: "sine", from: 420, to: 180, ms: 220, gain: 0.1 }],
  loss: [{ wave: "sawtooth", from: 180, to: 90, ms: 120, gain: 0.07 }],
  rescue: [{ wave: "sine", from: 660, to: 990, ms: 120, gain: 0.08 }],
  skill: [{ wave: "triangle", from: 300, to: 1200, ms: 260, gain: 0.12 }],
  "skill-ready": [{ wave: "sine", from: 1040, to: 1040, ms: 70, gain: 0.07 }, { wave: "sine", from: 1390, to: 1390, ms: 90, gain: 0.07 }],
  warn: [{ wave: "square", from: 440, to: 440, ms: 120, gain: 0.08 }, { wave: "square", from: 330, to: 330, ms: 160, gain: 0.08 }],
  boom: [{ wave: "sawtooth", from: 120, to: 40, ms: 420, gain: 0.14, noise: true }],
  win: [{ wave: "triangle", from: 523, to: 523, ms: 120, gain: 0.1 }, { wave: "triangle", from: 659, to: 659, ms: 120, gain: 0.1 }, { wave: "triangle", from: 784, to: 784, ms: 220, gain: 0.1 }],
});

/** Battle cue → synth symbol (UX mapping). null = silent cue. */
export function cueSound(cue: VisualCue): string | null {
  switch (cue.kind) {
    case "shot": return "shot";
    case "hit": return "hit";
    case "kill": return "kill";
    case "rescue": return "rescue";
    case "heal": return "rescue";
    case "loss": return "loss";
    case "breach": return "warn";
    case "gate": return cue.after >= cue.before ? "gate-up" : "gate-down";
    case "skill-cast": return "skill";
    case "skill-ready": return "skill-ready";
    case "skill-end": return null;
    case "boss-warn": return "warn";
    case "boss-phase": return "warn";
    case "boss-defeat": return "boom";
    case "crown-break": return "boom";
    case "offer": case "segment": return "click";
  }
}

/** Catalog synth symbols that the table does not know (VN04 coverage check). */
export function unknownSynth(cues: readonly Readonly<{ synth: string | null }>[]): readonly string[] {
  return [...new Set(cues.map(c => c.synth).filter((s): s is string => s !== null && !Object.hasOwn(SYNTH, s)))].sort();
}

export type AudioCueRow = Readonly<{ id: string; kind: "sound" | "music"; synth: string | null; assetKey: string | null }>;
export type AudioDeps = Readonly<{
  /** catalog.audioCues */
  cues: readonly AudioCueRow[];
  /** approved audio slot → url (AssetPort image/audio resolution); null when not deliverable */
  urlOf(assetKey: string): string | null;
  log?: (message: string) => void;
}>;

/** minimum gap between two identical cue sounds (dense volleys would otherwise clip) */
export const SAME_SOUND_GAP_MS = 55;

export interface BrowserAudio extends AudioPort { setHidden(hidden: boolean): void }

/** the window members audio needs; typed here because lib.dom's Window omits the constructors */
export type AudioWindow = Readonly<{
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
  Audio: typeof Audio;
}>;

export function createAudio(win: AudioWindow, deps: AudioDeps): BrowserAudio {
  const byId = new Map(deps.cues.map(c => [c.id, c]));
  let ctx: AudioContext | null = null;
  let muted = false, hidden = false;
  let music: { id: string; el: HTMLAudioElement } | null = null;
  const lastAt = new Map<string, number>();
  const reported = new Set<string>();
  const report = (m: string) => { if (!reported.has(m)) { reported.add(m); deps.log?.(m); } };

  const play = (symbol: string) => {
    if (ctx === null || muted || hidden || ctx.state !== "running") return;
    const tones = SYNTH[symbol];
    if (!tones) { report(`audio: unknown synth ${symbol}`); return; }
    const now = ctx.currentTime * 1000;
    const prev = lastAt.get(symbol) ?? -Infinity;
    if (now - prev < SAME_SOUND_GAP_MS) return;
    lastAt.set(symbol, now);
    let t = ctx.currentTime;
    for (const tone of tones) {
      const end = t + tone.ms / 1000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(tone.gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      g.connect(ctx.destination);
      const o = ctx.createOscillator();
      o.type = tone.wave;
      o.frequency.setValueAtTime(tone.from, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(tone.to, 1), end);
      o.connect(g); o.start(t); o.stop(end + 0.02);
      if (tone.noise) {
        const len = Math.max(1, Math.floor(ctx.sampleRate * tone.ms / 1000));
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource(); src.buffer = buf;
        const ng = ctx.createGain(); ng.gain.value = tone.gain * 0.6;
        src.connect(ng); ng.connect(ctx.destination); src.start(t);
      }
      t = end;
    }
  };
  const syncMusic = () => {
    if (music === null) return;
    if (muted || hidden) music.el.pause(); else void music.el.play().catch(() => undefined);
  };

  return {
    async unlock() {
      try {
        const Ctor = win.AudioContext ?? win.webkitAudioContext;
        if (!Ctor) return;
        const c = ctx ?? new Ctor();
        ctx = c;
        if (c.state === "suspended") await c.resume();
      } catch { ctx = null; }                                    // blocked: stay silent, never block the flow
      syncMusic();
    },
    playCue(cue) { const s = cueSound(cue); if (s !== null) play(s); },
    playSound(cueId) {
      const c = byId.get(cueId);
      if (!c) { report(`audio: unknown cue ${cueId}`); return; }
      if (c.synth !== null) { play(c.synth); return; }
      if (c.assetKey === null || ctx === null || muted || hidden) return;
      const url = deps.urlOf(c.assetKey);
      if (url === null) { report(`audio: no file for ${c.assetKey}`); return; }
      const el = new win.Audio(url); void el.play().catch(() => undefined);
    },
    setMusic(cueId) {
      if (music?.id === cueId) return;
      music?.el.pause(); music = null;
      if (cueId === null) return;
      const c = byId.get(cueId);
      if (!c) { report(`audio: unknown music ${cueId}`); return; }
      if (c.synth !== null) { report(`audio: synth music ${c.synth} not available yet (old-game music evidence pending)`); return; }
      const url = c.assetKey === null ? null : deps.urlOf(c.assetKey);
      if (url === null) { report(`audio: no file for ${c.assetKey}`); return; }
      const el = new win.Audio(url); el.loop = true; music = { id: cueId, el };
      syncMusic();
    },
    setMuted(m) { muted = m; syncMusic(); },
    setHidden(h) { hidden = h; syncMusic(); },
  };
}
