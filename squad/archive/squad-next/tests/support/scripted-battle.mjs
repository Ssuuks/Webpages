// Test-only scripted BattleSession (contract shape only; NOT the runner, not product rules).
// Deterministic: state is a plain JSON value, every tick depends only on (state, input), and the
// terminal finalHash is stateHash(state). Used to check the app loop and the renderer against the
// BattleSession/BattleProjection contract without the engine (V09/V10 loop and render parts).
import { stateHash } from "../../src/contracts/determinism.ts";

const deepFreeze = (v) => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); }
  return v;
};

/** @param {{ maxTicks?: number, frozen?: boolean, strictTick?: boolean }} [o] */
export function scriptedSession(o = {}) {
  const maxTicks = o.maxTicks ?? 600;
  const config = { mode: "campaign", runId: "fx_run", catalogId: "fx_catalog", seed: 7, stageId: "s_one", encounterId: "enc_one",
    par: 30, starTwoFrac: 0.5, starThreeFrac: 0.8, maxTicks, troopCap: 99,
    loadout: { leaderId: null, supportIds: [], gunId: "g", ammo: { ammoId: "a", effectMul: 1 }, startTroops: 5, fireMul: 1, supplyMul: 1, coinGainPct: 0, specials: [] } };
  const s = { tick: 0, x: 0, z: 0, count: 5, kills: 0, skill: 0, skillUses: 0, inputs: 0, shots: 0, gateTaken: false, ended: null };
  let cues = [];
  const edge = 4;
  const push = (c) => cues.push(c);

  const finish = (outcome) => {
    s.ended = outcome;
    const finalHash = stateHash(s);
    result = deepFreeze({
      runId: config.runId, catalogId: config.catalogId, leaderId: null, supportIds: [], coinGainPct: 0,
      ticks: s.tick, kills: s.kills, collectedCoins: 0, skillUses: s.skillUses, lossByCause: {}, finalHash,
      mode: "campaign", stageId: "s_one", remainingTroops: s.count, specialsAlive: 0, bossDefeated: false,
      ...(outcome === "win" ? { outcome: "win", stars: 1 } : { outcome, stars: 0 }),
    });
  };
  let result = null;

  return {
    config,
    step(input) {
      if (result !== null) return;
      if (o.strictTick !== false && input.tick !== s.tick + 1) throw new Error(`tick ${input.tick} != ${s.tick + 1}`);
      s.tick = input.tick;
      const m = input.move;
      if (m !== null) {
        s.inputs++;
        if (m.kind === "axis") s.x += 0.08 * Math.max(-1, Math.min(1, m.value));
        else s.x += Math.max(-0.2, Math.min(0.2, m.x - s.x));
      }
      s.x = Math.round(Math.max(-edge, Math.min(edge, s.x)) * 1e6) / 1e6;
      s.z = Math.round(s.tick * 0.12 * 1e6) / 1e6;
      if (input.skill && s.skill === 0) { s.skill = 120; s.skillUses++; push({ kind: "skill-cast", actorId: "hero", tick: s.tick, x: s.x, z: s.z }); }
      if (s.skill > 0) { s.skill--; if (s.skill === 0) push({ kind: "skill-end", actorId: "hero", tick: s.tick, x: s.x, z: s.z }); }
      if (s.tick % 6 === 0) { s.shots++; push({ kind: "shot", tick: s.tick, x: s.x, z: s.z }); }
      if (!s.gateTaken && s.z >= 20) {
        s.gateTaken = true;
        const before = s.count;
        s.count = s.x < 0 ? s.count + 5 : Math.max(1, Math.floor(s.count / 2));
        push({ kind: "gate", op: s.x < 0 ? "add" : "div", value: s.x < 0 ? 5 : 2, before, after: s.count, tick: s.tick, x: s.x, z: s.z });
      }
      if (s.tick % 50 === 0) { s.kills++; push({ kind: "kill", tick: s.tick, x: s.x, z: s.z + 6 }); }
      if (s.tick >= maxTicks) finish("win");
    },
    project() {
      const p = {
        tick: s.tick, mode: "campaign", phase: result === null ? "run" : result.outcome === "win" ? "won" : "lost",
        squad: { x: s.x, z: s.z, radius: 1.2, count: s.count, specials: [] },
        entities: [
          { id: 1, kind: "gate", op: "add", value: 5, width: 3.6, x: -2, z: 20 },
          { id: 2, kind: "gate", op: "div", value: 2, width: 3.6, x: 2, z: 20 },
          { id: 3, kind: "enemy", enemyId: "e_walk", hp: 6, maxHp: 10, radius: 0.5, state: "move", x: 1, z: 30 - s.tick * 0.01 },
          { id: 4, kind: "projectile", owner: "squad", x: s.x, z: s.z + 2 + (s.tick % 6) * 0.5 },
          { id: 5, kind: "hazard", hazard: "saw", x: -1, z: 36, x1: 1, z1: 36 },
          { id: 6, kind: "wall", hp: 8, maxHp: 10, width: 2, specialId: null, x: 0, z: 44 },
          { id: 7, kind: "boss", bossId: "b_one", hp: 80, maxHp: 100, radius: 1, phase: 0, warn: null, x: 0, z: 70 },
        ],
        hud: { troops: s.count, troopCap: 99, progress: Math.min(1, s.tick / maxTicks),
          skill: { ready: s.skill === 0, charge: s.skill === 0 ? 1 : 0, active: s.skill > 0, remainingSec: s.skill / 60 },
          boss: { hp: 80, maxHp: 100 } },
        offer: null,
      };
      return o.frozen ? deepFreeze(p) : p;
    },
    drainCues() { const c = cues; cues = []; return o.frozen ? deepFreeze(c) : c; },
    snapshot() { return { config, tick: s.tick, rngState: 0, state: structuredClone(s), hash: stateHash(s) }; },
    result() { return result; },
    abort() { if (result === null) finish("aborted"); return result; },
  };
}

/** Node FrameClockPort driven by the test: call frame(ms) to deliver one frame at that time. */
export function fakeClock() {
  let cb = null;
  return {
    request(f) { cb = f; return () => { if (cb === f) cb = null; }; },
    get pending() { return cb !== null; },
    frame(ms) { const f = cb; cb = null; if (f) f(ms); return f !== null; },
  };
}

/** Scripted input by tick (what InputPort.sample returns the n-th time it is sampled). */
export function scriptedInput(plan) {
  let n = 0;
  let pendingSkill = false;
  return {
    sample() {
      n++;
      const p = plan(n);
      if (p.skill) pendingSkill = true;
      return { move: p.move ?? null, skill: pendingSkill };
    },
    consumeSkill() { pendingSkill = false; },
  };
}

/** Canvas 2D stand-in that records every call and property set. */
export function recordingCtx() {
  const calls = [];
  const target = {};
  const ctx = new Proxy(target, {
    get(_t, k) {
      if (k === "calls") return calls;
      if (k in target) return target[k];
      return (...args) => { calls.push([k, ...args]); if (k === "measureText") return { width: 8 * String(args[0]).length }; return undefined; };
    },
    set(_t, k, v) { target[k] = v; calls.push(["=" + String(k), v]); return true; },
  });
  return ctx;
}
