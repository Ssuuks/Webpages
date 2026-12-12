// CD-E01 isolated simulation harness. Emulates the external owners (AI movement, spawning) with
// plain commands so the L2 engine runs real fixture battles. Not product code.
import { DT } from '../../assets/kernel/contracts.js';
import { createL2Session } from '../../assets/battle/l2/engine.js';
import { fixtureCatalog, AFFINITY_ID, INITIAL_AFFINITY_ID, unitSpec, slot, ability, REPRESENTATIVE } from './fixtures.mjs';

/** Minimal external "AI": hostile walkers advance toward z=stopZ at their effective (L2-modified) move speed. */
export function walkEnemies(session, stopZ = 1) {
  for (const id of session.ids()) {
    const e = session.entity(id);
    if (e.team !== 'enemy' || e.moveSpeed <= 0 || e.z <= stopZ) continue;
    session.move(id, e.x, Math.max(stopZ, e.z - e.moveSpeed * DT)); // continuous movement (swept)
  }
}
export function run(session, ticks, { ai = true, onTick } = {}) {
  const events = [];
  for (let i = 0; i < ticks; i++) {
    if (ai) walkEnemies(session);
    session.step();
    for (const ev of session.drainEvents()) events.push(ev);
    if (onTick) onTick(session, i);
  }
  return events;
}
const DEFENSES = ['human', 'shield', 'large', 'building'];
export function enemyPack(session, { rows = 2, cols = 3, z0 = 8, hp = 100, spacing = 1.5 } = {}) {
  const ids = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    ids.push(session.spawn(unitSpec({ label: 'dummy', defense: DEFENSES[(r * cols + c) % 4], x: (c - (cols - 1) / 2) * spacing, z: z0 + r * spacing * 2, hp, maxHp: hp })));
  return ids;
}
/** One representative scenario per fixture ability: a single ally source plus generic targets. */
export function scenario(key, { seed = 7, seconds = 6, catalog = fixtureCatalog() } = {}) {
  const s = createL2Session({ catalog, affinity: AFFINITY_ID, seed });
  const support = key === 'healgun' || key === 'healzone' || key === 'warcry';
  const src = s.spawn(unitSpec({ label: 'source', team: 'ally', x: 0, z: 0, hp: support ? 50 : 100, attack: 20, moveSpeed: 0, abilities: [slot(key)] }));
  const allies = support ? [0, 1, 2].map(i => s.spawn(unitSpec({ label: 'ally', team: 'ally', x: -2 + i * 2, z: 2, hp: 30, attack: 10, moveSpeed: 0 }))) : [];
  if (support) allies.push(s.spawn(unitSpec({ label: 'aggregate', team: 'ally', vitals: 'port', x: 0, z: -3, r: 1, attack: 0, moveSpeed: 0 })));
  const foes = enemyPack(s, { z0: key === 'impact' || key === 'flamer' ? 3 : 8, hp: key === 'executioner' ? 30 : 100 });
  const events = run(s, Math.round(seconds / DT), { ai: !support });
  return { session: s, src, allies, foes, events, ledger: s.ledger() };
}
export function summarize(key, r) {
  const l = r.ledger[r.src], count = t => r.events.filter(e => e.type === t).length;
  return { ability: key, activations: l.activations, shots: l.shots, hits: l.hits, damage: +l.damage.toFixed(2), healing: +l.healing.toFixed(2), kills: l.kills,
    statusEvents: count('status'), displace: count('displace'), portHeal: r.events.filter(e => e.type === 'port' && e.mode === 'heal').length, digest: r.session.digest() };
}
export function allScenarios(opts) { return REPRESENTATIVE.map(k => summarize(k, scenario(k, opts))); }

// ---- User initial weapon candidates (2026-12-12) for comparison only: rate/speed/range/guidance from the decision,
// coefficient 1 per shot/pellet and shotgun 6 pellets x 20 deg are placeholders (per-shot coefficients undecided).
const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const cproj = (speed, range, extra = {}) => ({ kind: 'projectile', speed: MPS(speed), radius: M(0.1), maxDistance: M(range), pierce: { maxTargets: 1, retain: 1 }, ...extra });
const near = { mode: 'target', select: 'nearest' };
export const CANDIDATE_WEAPONS = [
  ability('cand-smg', { attackType: 'light', period: S(1 / 10), range: M(32), delivery: cproj(48, 32), effects: ['l2effect:direct'] }),
  ability('cand-rifle', { attackType: 'rifle', period: S(1 / 5), range: M(40), delivery: cproj(80, 40), effects: ['l2effect:direct'] }),
  ability('cand-shotgun', { attackType: 'shotgun', period: S(1 / 3), range: M(20), volley: { count: 6, spreadDeg: 20 }, delivery: cproj(35, 20), effects: ['l2effect:direct'] }),
  ability('cand-heavy', { attackType: 'heavy', period: S(1 / 0.5), range: M(45), targeting: near, delivery: cproj(25, 45, { radius: M(0.2), homing: { turnRateDeg: 90, onLost: 'straight' } }),
    shape: { kind: 'circle', radius: M(2), maxTargets: 4 }, effects: ['l2effect:direct'] }),
  ability('cand-sniper', { attackType: 'sniper', period: S(1), range: M(60), targeting: near, delivery: cproj(150, 60, { radius: M(0.05), homing: { turnRateDeg: 1e5, onLost: 'straight' } }), effects: ['l2effect:direct'] }),
];
/** Damage in `seconds` by one source (attack 1) against one target per defense class at `dist` m, stationary or strafing. */
export function candidateMatrix({ seconds = 10, dist = 15, strafe = 0, seed = 3 } = {}) {
  const catalog = fixtureCatalog(CANDIDATE_WEAPONS);
  return CANDIDATE_WEAPONS.map(w => {
    const key = w.id.slice('l2ability:'.length), row = { weapon: key.slice(5) };
    for (const def of DEFENSES) {
      const s = createL2Session({ catalog, affinity: INITIAL_AFFINITY_ID, seed });
      s.spawn(unitSpec({ label: 'source', team: 'ally', x: 0, z: 0, attack: 1, moveSpeed: 0, abilities: [slot(key)] }));
      const t = s.spawn(unitSpec({ label: 'target', defense: def, x: 0, z: dist, hp: 1e9, maxHp: 1e9, moveSpeed: 0 }));
      let x = 0, dir = 1;
      run(s, Math.round(seconds / DT), { ai: false, onTick: () => {
        if (!strafe) return;
        x += dir * strafe * DT; if (Math.abs(x) >= 4) dir = -dir;
        s.move(t, x, dist);
      } });
      row[def] = +(1e9 - s.entity(t).hp).toFixed(2);
    }
    return row;
  });
}
