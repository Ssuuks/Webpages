// Manual measurement (not a CI gate). Run: node squad/tests/ar-cd-e01/perf.mjs
// Records wall time per fixed step on THIS machine; it is not a mobile performance claim.
import os from 'node:os';
import { createL2Session, restoreL2Session } from '../../assets/battle/l2/engine.js';
import { fixtureCatalog, AFFINITY_ID, unitSpec, slot, ability } from './fixtures.mjs';
import { walkEnemies } from './harness.mjs';

const MPS = v => ({ value: v, unit: 'MPerSec' }), M = v => ({ value: v, unit: 'M' }), S = v => ({ value: v, unit: 'Sec' });
const extra = [ability('swarm', { attackType: 'light', coefficient: 1, period: S(0.05), range: M(45), volley: { count: 8, spreadDeg: 40 },
  delivery: { kind: 'projectile', speed: MPS(20), radius: M(0.1), maxDistance: M(45), pierce: { maxTargets: 1, retain: 1 } }, effects: ['l2effect:direct'] }),
  // guided swarm: every projectile turns toward its (moving) target each step
  ability('hswarm', { attackType: 'heavy', coefficient: 1, period: S(0.05), range: M(45), targeting: { mode: 'target', select: 'nearest' }, volley: { count: 8, spreadDeg: 40 },
    delivery: { kind: 'projectile', speed: MPS(20), radius: M(0.1), maxDistance: M(45), pierce: { maxTargets: 1, retain: 1 }, homing: { turnRateDeg: 360, onLost: 'straight' } }, effects: ['l2effect:direct'] }),
  // maximal chain: 16 jumps every 3 steps per source over a dense field
  ability('arc16', { attackType: 'light', coefficient: 1, period: S(0.05), range: M(45), targeting: { mode: 'target', select: 'nearest' }, delivery: { kind: 'instant' },
    chain: { jumps: 16, range: M(3), falloff: 0.9 }, effects: ['l2effect:direct'] }),
  // aggregate squad: fixed 5 logical bullets carrying D(N)
  ability('agg5', { attackType: 'light', coefficient: 0.2, period: S(0.05), range: M(45), volley: { count: 5, spreadDeg: 20 },
    delivery: { kind: 'projectile', speed: MPS(30), radius: M(0.3), maxDistance: M(45), pierce: { maxTargets: 1, retain: 1 } }, effects: ['l2effect:direct'] }),
  // E02-V3-01 worst admitted floods (volley 64 x burst 4 = per-activation cap; sustained work within the per-ability cap):
  // 'live' re-activates every step with short pulsing areas; 'long' pulses every step for 10 s after a 5 s delay.
  ...[['flood-live', 1 / 60, 0, 4], ['flood-long', 3, 5, 600]].map(([k, period, delay, pulses]) => ability(k, { attackType: 'heavy', coefficient: 0.001, period: S(period), range: M(45),
    targeting: { mode: 'point', select: 'nearest' }, volley: { count: 64, spreadDeg: 0 }, burst: { count: 4, interval: S(1 / 60) },
    delivery: { kind: 'area', delay: S(delay), pulses, interval: S(1 / 60), anchor: 'fixed' }, shape: { kind: 'circle', radius: M(1), maxTargets: 4 }, effects: ['l2effect:direct'] }))];
const catalog = fixtureCatalog(extra);
const pct = (xs, p) => xs[Math.min(xs.length - 1, Math.floor(p * xs.length))];

function measure(name, s, ticks, { ai = false, drive = null } = {}) {
  const times = [];
  let peakProj = 0, events = 0, hits = 0, kills = 0, peakPending = 0;
  for (let i = 0; i < 60; i++) { if (ai) walkEnemies(s); if (drive) drive(s); s.step(); s.drainEvents(); } // warm-up (JIT), excluded
  const heap0 = process.memoryUsage().heapUsed;
  for (let i = 0; i < ticks; i++) {
    if (ai) walkEnemies(s);
    if (drive) drive(s); // owner movement (outside the timed step, like walkEnemies)
    const t0 = process.hrtime.bigint();
    s.step();
    const ev = s.drainEvents();
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    events += ev.length;
    for (const e of ev) { if (e.type === 'hit') hits++; else if (e.type === 'kill') kills++; }
    peakProj = Math.max(peakProj, s.projectiles().length);
    peakPending = Math.max(peakPending, s.load());
  }
  const sorted = [...times].sort((a, b) => a - b), mean = times.reduce((a, b) => a + b, 0) / times.length;
  return { scenario: name, ticks, entities: s.ids().length, peakProjectiles: peakProj, peakPending, eventsPerTick: +(events / ticks).toFixed(1), hits, kills,
    meanMs: +mean.toFixed(3), p50Ms: +pct(sorted, 0.5).toFixed(3), p95Ms: +pct(sorted, 0.95).toFixed(3), maxMs: +sorted.at(-1).toFixed(3),
    heapDeltaMB: +((process.memoryUsage().heapUsed - heap0) / 2 ** 20).toFixed(1) };
}

function wave(enemies) {
  const s = createL2Session({ catalog, affinity: AFFINITY_ID, seed: 2026 });
  const defs = ['human', 'shield', 'large', 'building'];
  for (let i = 0; i < enemies; i++) {
    const ranged = i % 10 === 0;
    s.spawn(unitSpec({ label: 'foe', defense: defs[i % 4], x: -6 + (i % 13), z: 12 + Math.floor(i / 13) * 1.2, r: 0.4, hp: 400, maxHp: 400, attack: 2, moveSpeed: 1.5,
      abilities: ranged ? [slot('spit')] : [], reactions: [{ on: 'contact', ability: 'l2ability:bite' }] }));
  }
  const ally = (label, x, keys, o = {}) => s.spawn(unitSpec({ label, team: 'ally', x, z: 0, r: 0.6, hp: 1e6, maxHp: 1e6, attack: 30, moveSpeed: 0, abilities: keys.map(k => slot(k)), ...o }));
  ally('aggregate', 0, ['machinegun', 'rifle'], { vitals: 'port', r: 1.5, hp: undefined, maxHp: undefined });
  ally('special', -3, ['shotgun', 'rocket']); ally('special', 3, ['mortar', 'gas']);
  ally('hero', -1.5, ['flamer', 'sniper']); ally('hero', 1.5, ['shock', 'frost', 'impact']);
  ally('facility', 5, ['laser'], { defense: 'building' });
  ally('support', -5, ['healgun', 'healzone', 'warcry']);
  return s;
}
// Sparse far targets: most projectiles fly their full 45 m (~2.25 s), maximizing simultaneous projectiles.
function stress(sources, targets, cols = 25) {
  const s = createL2Session({ catalog, affinity: AFFINITY_ID, seed: 7 });
  for (let i = 0; i < targets; i++) s.spawn(unitSpec({ label: 't', x: (-cols / 2 + (i % cols)) * 2.4, z: 25 + Math.floor(i / cols) * 1.5, r: 0.3, hp: 1e9, maxHp: 1e9, moveSpeed: 0 }));
  for (let i = 0; i < sources; i++) s.spawn(unitSpec({ label: 's', team: 'ally', x: -9 + i * 2, z: 0, attack: 1, moveSpeed: 0, abilities: [slot('swarm')] }));
  return s;
}

function field(key, sources, targets, { move = false, N = 0 } = {}) {
  const s = createL2Session({ catalog, affinity: AFFINITY_ID, seed: 11 });
  for (let i = 0; i < targets; i++) s.spawn(unitSpec({ label: 't', x: (-20 + (i % 40)) * 1.2, z: 15 + Math.floor(i / 40) * 1.2, r: 0.3, hp: 1e15, maxHp: 1e15, moveSpeed: move ? 1.5 : 0 }));
  for (let i = 0; i < sources; i++) s.spawn(unitSpec({ label: 's', team: 'ally', vitals: N ? 'port' : 'hp', x: -9 + i * 2, z: 0, attack: N ? N * 0.1 : 1, moveSpeed: 0, abilities: [slot(key)] }));
  return s;
}
function lateral(s) { for (const id of s.ids()) { const e = s.entity(id); if (e.team === 'enemy' && e.moveSpeed > 0) s.move(id, e.x + Math.sin(s.time + id) * e.moveSpeed / 60, e.z); } }

const env = { node: process.version, platform: `${os.platform()} ${os.arch()}`, cpu: os.cpus()[0]?.model, cores: os.cpus().length };
const rows = [measure('wave-150', wave(150), 1200, { ai: true }), measure('wave-300', wave(300), 1200, { ai: true }), measure('stress-10src-400t', stress(10, 400), 600), measure('stress-10src-1000t', stress(10, 1000, 40), 600),
  measure('homing-10src-1000t-moving', field('hswarm', 10, 1000, { move: true }), 600, { drive: lateral }),
  measure('chain16-10src-1000t', field('arc16', 10, 1000), 600),
  ...[1e2, 1e8].map(N => measure('aggregate-N' + N.toExponential(0) + '-1000t', field('agg5', 1, 1000, { N }), 600)),
  measure('flood-live-10src-1000t', field('flood-live', 10, 1000), 600), measure('flood-long-10src-1000t', field('flood-long', 10, 1000), 600)];
// checkpoint cost mid-battle
const s = wave(300); for (let i = 0; i < 300; i++) { walkEnemies(s); s.step(); s.drainEvents(); }
let t0 = process.hrtime.bigint(); const snap = s.snapshot(); const snapMs = Number(process.hrtime.bigint() - t0) / 1e6;
const bytes = JSON.stringify(snap).length;
t0 = process.hrtime.bigint(); restoreL2Session({ catalog, snapshot: snap }); const restoreMs = Number(process.hrtime.bigint() - t0) / 1e6;
console.log(JSON.stringify({ env, rows, checkpoint: { entities: snap.entities.length, projectiles: snap.projectiles.length, bytes, snapshotMs: +snapMs.toFixed(2), restoreMs: +restoreMs.toFixed(2) } }, null, 1));
