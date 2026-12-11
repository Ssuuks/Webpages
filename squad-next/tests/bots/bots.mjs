// DIP-10 §2 bots. Test-only. A bot sees only the projection (what the renderer sees) and returns one input.
export const idle = () => (p, tick) => ({ tick, move: null, skill: false });

/** Always hold right (V22 "오른쪽 고정 봇"). */
export const right = () => (p, tick) => ({ tick, move: { kind: "axis", value: 1 }, skill: false });

/** Sweep left/right, turning every `periodTicks`. */
export const sweep = (periodTicks = 90) => (p, tick) =>
  ({ tick, move: { kind: "axis", value: Math.floor(tick / periodTicks) % 2 === 0 ? 1 : -1 }, skill: false });

/** Press the skill whenever it is ready; otherwise idle. */
export const skill = () => (p, tick) => ({ tick, move: null, skill: !!p.hud.skill?.ready });

const gateGain = (e, n) => (e.kind === "fire-gate" ? n + e.value : e.op === "add" ? n + e.value : e.op === "mul" ? n * e.value : Math.ceil(n / e.value));

/** Greedy: steer to the best gate cell of the nearest row ahead; dodge to the far side while the boss warns. */
export const greedy = ({ useSkill = true } = {}) => (p, tick) => {
  const sq = p.squad;
  let target = null;
  const boss = p.entities.find(e => e.kind === "boss");
  if (boss && boss.warn) target = sq.x > 0 ? -4 : 4;
  else {
    const ahead = p.entities.filter(e => (e.kind === "gate" || e.kind === "fire-gate" || e.kind === "wall") && e.z > sq.z);
    if (ahead.length) {
      const z = Math.min(...ahead.map(e => e.z));
      const row = ahead.filter(e => e.z === z);
      const gates = row.filter(e => e.kind !== "wall").sort((a, b) => gateGain(b, sq.count) - gateGain(a, sq.count) || a.x - b.x);
      if (gates.length) target = gates[0].x;
    }
  }
  return { tick, move: target === null ? null : { kind: "target", x: target }, skill: useSkill && !!p.hud.skill?.ready };
};
