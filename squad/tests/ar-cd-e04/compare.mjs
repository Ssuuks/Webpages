// CD-E04 comparison fixture (architecture §13 E04: "구 엔진 대비 대표 1구간 병력·처치 추세 기록, 동일성 요구 없음").
// Manual: node squad/tests/ar-cd-e04/compare.mjs [L ...]. Test-only, not product, not balance; legacy files untouched.
// The legacy campaign run segment (start -> arenaZ) is translated to a StageSpec: gate rows (static values; the legacy
// "rise when shot" dynamics are not modelled), grunts/brutes/runners (fixed contact cost = legacy ceil(hp/10) at full
// hp), walls (contact cost ceil(hp/10)). Both sides use the same greedy gate policy (steer to the best cell of the
// next row). The new body uses the old volleySize table and a nondecreasing per-shot curve enveloping the legacy
// 6·n^0.8 / (10·volleySize) split (v4.3: per-shot never decreases with N).
import * as L from '../../assets/core.js';
import { createBattle } from '../../assets/battle/runtime.js';
import { applyGateOperation } from '../../assets/battle/gate.js';
import { contentOf, configOf, SHOT_TABLE } from './content.mjs';
import { ability } from '../ar-cd-e01/fixtures.mjs';

const S = v => ({ value: v, unit: 'Sec' }), M = v => ({ value: v, unit: 'M' }), MPS = v => ({ value: v, unit: 'MPerSec' });
const b = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e04/compare.mjs', data });
const levels = process.argv.slice(2).map(Number).filter(Boolean);
const LEVELS = levels.length ? levels : [3, 8, 15];
const vs = n => Math.min(12, 2 + Math.floor(Math.sqrt(Math.max(1, n))));
const pts = [1, 3, 8, 15, 24, 35, 48, 63, 80, 99, 200, 400];
let hi = 0;
const curve = pts.map(n => ({ n, value: +(hi = Math.max(hi, 6 * Math.pow(n, 0.8) / (10 * vs(n)))).toFixed(4) }));

function contentFor(lvs) {
  const l2 = [ability('cmp-rifle', { attackType: 'rifle', period: S(0.1), range: M(30), volley: { count: 1, spreadDeg: 0, lane: { from: 'body', pad: 0.42, jitter: 0.8 } }, delivery: { kind: 'projectile', speed: MPS(48), radius: M(0.1), maxDistance: M(30), pierce: { maxTargets: 1, retain: 1 } }, effects: ['l2effect:direct'] })];
  const battle = [
    b('bweapon', 'cmp', { template: 'l2ability:cmp-rifle', role: 'gun', shotTable: SHOT_TABLE, shotAttack: curve }),
    b('bsquad', 'cmp', { start: L.START_N, nMax: L.MAX_N, cap: 1.4, weapon: 'bweapon:cmp', label: 'cmp', death: { minLoss: 3, frac: 0.2, chance: 1 }, escortMin: 0 }),
  ];
  const seen = new Set();
  for (const lv of lvs) {
    for (const f of lv.foes) {
      const id = 'bfoe:cmp-' + f.kind + '-' + f.hp;
      if (seen.has(id) || !['grunt', 'runner', 'brute'].includes(f.kind)) continue;
      seen.add(id);
      battle.push(b('bfoe', id.slice(5), { label: f.kind, defense: 'human', hp: f.hp, r: f.r, speed: f.spd, attack: Math.max(1, Math.ceil(f.hp / 10)), contact: { ability: 'l2ability:cmp-bite', reach: 1.2 } }));
    }
    for (const p of lv.props) {
      const id = 'bprop:cmp-' + p.kind + '-' + p.hp + '-' + (p.x1 - p.x0).toFixed(2);
      if (seen.has(id) || p.kind !== 'wall') continue;
      seen.add(id);
      battle.push(b('bprop', id.slice(6), { label: p.kind, defense: 'building', hp: p.hp, halfX: (p.x1 - p.x0) / 2, halfZ: 0.35, attack: Math.max(1, Math.ceil(p.hp / 10)), contact: { ability: 'l2ability:rt-crash', reach: 1 } }));
    }
  }
  l2.push(ability('cmp-bite', { attackType: 'light', range: M(1.5), targeting: { mode: 'target', select: 'nearest' }, delivery: { kind: 'instant' }, effects: ['l2effect:direct'] }));
  return contentOf({ l2, battle });
}
/** Same greedy policy for both engines: steer to the best cell of the next row ahead. */
function bestTx(rows, z, n) {
  const row = rows.find(r => r.z > z);
  if (!row) return 0;
  let best = null, bv = -Infinity;
  for (const c of row.cells) { const v = applyGateOperation(n, c.op === 'unit' ? 'add' : c.op, c.v ?? c.value, L.MAX_N); if (v > bv) { bv = v; best = c; } }
  return (best.x0 + best.x1) / 2;
}
const marks = arenaZ => [0.25, 0.5, 0.75, 1].map(f => f * arenaZ);

function legacy(lv) {
  const s = L.newGame(lv, { start: L.START_N });
  const out = [], ms = marks(lv.arenaZ);
  let k = 0;
  for (let i = 0; i < 30000 && s.phase === 'run'; i++) {
    L.step(s, { dir: 0, tx: bestTx(lv.rows, s.squad.z, s.squad.n) });
    while (k < ms.length && s.squad.z >= ms[k]) { out.push({ z: Math.round(ms[k]), n: s.squad.n, kills: s.stats.kills }); k++; }
  }
  return { end: s.phase, n: s.squad.n, peak: s.squad.peak, kills: s.stats.kills, lost: s.stats.lost, gained: s.stats.gained, lostBy: s.stats.lostBy, marks: out };
}
function fresh(lv, C) {
  const foes = lv.foes.filter(f => ['grunt', 'runner', 'brute'].includes(f.kind)).map(f => ({ z: f.z, x: f.x, def: 'bfoe:cmp-' + f.kind + '-' + f.hp })).sort((a, c) => a.z - c.z);
  const props = lv.props.filter(p => p.kind === 'wall').map(p => ({ z: p.z, x: (p.x0 + p.x1) / 2, def: 'bprop:cmp-' + p.kind + '-' + p.hp + '-' + (p.x1 - p.x0).toFixed(2) })).sort((a, c) => a.z - c.z);
  const rows = lv.rows.map(r => ({ z: r.z, cells: r.cells.map(c => ({ op: c.op, value: c.v, x0: c.x0, x1: c.x1 })) }));
  const skipped = { foes: lv.foes.length - foes.length, props: lv.props.length - props.length, saws: lv.saws.length };
  const bt = createBattle({ config: configOf({ seed: lv.seed >>> 0, squad: 'bsquad:cmp', stage: { speed: lv.speed, rows, foes, props, ahead: 45, back: 4, arenaZ: lv.arenaZ } }), content: C });
  const out = [], ms = marks(lv.arenaZ), kills = () => Object.values(bt.state().stats.kills).reduce((a, m) => a + Object.values(m).reduce((x, y) => x + y, 0), 0);
  let k = 0, st;
  for (let i = 0; i < 30000 && !bt.result(); i++) {
    st = bt.state();
    if (st.mode.reached) break;
    bt.step({ tx: bestTx(lv.rows, st.squad.z, st.squad.n) });
    const z = bt.state().squad.z;
    while (k < ms.length && z >= ms[k]) { out.push({ z: Math.round(ms[k]), n: bt.facts().n, kills: kills() }); k++; }
  }
  st = bt.state();
  return { end: bt.result()?.outcome ?? 'arena', n: st.squad.n, peak: st.squad.peak, kills: kills(), lost: st.squad.ledger.lost, gained: st.squad.ledger.gained, lostBy: Object.fromEntries(Object.entries(st.squad.ledger.byCause).map(([c, v]) => [c, v.lost])), skipped, marks: out };
}

const lvs = LEVELS.map(n => L.prepareLevel(n));
const C = await contentFor(lvs);
for (const lv of lvs) {
  const a = legacy(lv), c = fresh(lv, C);
  console.log(JSON.stringify({ level: lv.L, arenaZ: lv.arenaZ, foes: lv.foes.length, props: lv.props.length, rows: lv.rows.length, legacy: a, runtime: c }));
}
