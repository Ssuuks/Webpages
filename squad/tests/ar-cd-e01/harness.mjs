// CD-E01 isolated simulation harness. Emulates the external owners (AI movement, spawning) with
// plain commands so the L2 engine runs real fixture battles. Not product code.
import { DT } from '../../assets/kernel/contracts.js';
import { createL2Session } from '../../assets/battle/l2/engine.js';
import { fixtureCatalog, AFFINITY_ID, unitSpec, slot, REPRESENTATIVE } from './fixtures.mjs';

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
