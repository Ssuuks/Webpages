// CD-E05-B/C Node performance measurement (manual, not part of unit.mjs/CI): node squad/tests/ar-cd-e05bc/perf.mjs [samples]
// Reuses the E04 perf method (warm-up, per-step wall time, p50/p95/p99/max) on mixed E05 scenarios. Provisional budget
// p95 <= 4 ms, worst <= 8 ms per step. Fixture values only.
//  M1 field: every enemy family (walk/ranged/charge/leap/burrow/evade/split/nest) x 10 + hazards (saw/boulder/mine/
//     crate/fire zone) + gate rows + 8 facilities + hero + 3 specials, squad kept at 60-200.
//  M2 arena: mixer boss (weighted patterns, repeat, line/cone/circle telegraphs) + 8 facilities + hero/specials.
//  M3 arena: caller-style summons kept alive (12 walkers at a time) + phaser phase change + 8 facilities.
import { performance } from 'node:perf_hooks';
import { createBattle } from '../../assets/battle/runtime.js';
import { contentOf, configOf } from './content.mjs';

const SAMPLES = Number(process.argv[2] ?? 3000), WARMUP = 300, SEED = 7;
const C = await contentOf({ battle: [
  { namespace: 'bboss', id: 'bboss:pcaller', source: 'perf', data: { label: 'pcaller', defense: 'large', hp: 1e7, halfX: 1, depth: 0.6, attack: 1,
    slots: [{ ability: 'l2ability:rt-slam', role: 'call', auto: false }, { ability: 'l2ability:bc-line', role: 'line', auto: false }], phases: [],
    patterns: [{ role: 'call', every: 1.5, warn: 0.5, kind: 'summon', foe: 'bfoe:walker', count: 3, spread: 1.5 }, { role: 'line', every: 2, warn: 1 }] } },
] });
const pct = (xs, p) => xs[Math.min(xs.length - 1, Math.floor(p * xs.length))];
const FAC = [{ def: 'bfacility:barricade', x: 0, z: 1 }, { def: 'bfacility:tower', x: -3, z: 2 }, { def: 'bfacility:mg', x: 3, z: 2 }, { def: 'bfacility:mortar', x: 0, z: 0 },
  { def: 'bfacility:lamp', x: 0, z: 4 }, { def: 'bfacility:magazine', x: -1, z: 0 }, { def: 'bfacility:bell', x: 1, z: 0 }, { def: 'bfacility:infirmary', x: 2, z: 0 }];
const KINDS = ['walker', 'archer', 'rammer', 'leaper', 'digger', 'dodger', 'splitter', 'nest', 'walker', 'archer'];
const loadout = { squad: 'bsquad:raid', hero: 'bhero:captain', specials: ['bspecial:medic', 'bspecial:gunner', 'bspecial:rifleman'], facilities: FAC };

function fieldConfig() {
  const foes = [];
  for (let i = 0; i < 100; i++) foes.push({ z: 8 + i * 0.6, x: ((i * 37) % 17) * 0.5 - 4, def: 'bfoe:' + KINDS[i % KINDS.length] });
  const props = [];
  for (let i = 0; i < 12; i++) props.push({ z: 10 + i * 4, x: i % 2 ? 3 : -3, def: 'bprop:' + ['saw', 'boulder', 'mine', 'crate'][i % 4] });
  const rows = Array.from({ length: 4 }, (_, i) => ({ z: 12 + i * 15, cells: [{ op: 'add', value: 10, x0: -5, x1: 0 }, { op: 'mul', value: 2, x0: 0, x1: 5 }] }));
  const zones = [{ z0: 20, z1: 24, x0: -1, x1: 1, def: 'bzone:fire' }, { z0: 44, z1: 48, x0: 1, x1: 3, def: 'bzone:fire' }];
  return configOf({ seed: SEED, ...loadout, stage: { speed: 1.5, ahead: 70, back: 4, foes, props, rows, zones } });
}
function measure(name, config, setup, keepAlive) {
  const bt = createBattle({ config, content: C });
  setup?.(bt);
  const times = [];
  let maxEnt = 0, maxProj = 0, maxPending = 0, events = 0;
  for (let i = 0; i < WARMUP + SAMPLES && !bt.result(); i++) {
    keepAlive?.(bt, i);
    const t0 = performance.now();
    bt.step({ tx: Math.sin(i / 40) * 3, skill: i % 45 === 0 });
    const dt = performance.now() - t0;
    if (i >= WARMUP) times.push(dt);
    events += bt.cues().filter(c => c.kind === 'event').length;
    if (i % 10 === 0) { const l2 = bt.l2view(); maxEnt = Math.max(maxEnt, l2.ids().length); maxProj = Math.max(maxProj, l2.projectiles().length); maxPending = Math.max(maxPending, l2.pending().length); }
  }
  times.sort((a, c) => a - c);
  const r = { name, samples: times.length, warmup: WARMUP, seed: SEED, p50: +pct(times, 0.5).toFixed(3), p95: +pct(times, 0.95).toFixed(3), p99: +pct(times, 0.99).toFixed(3), max: +times.at(-1).toFixed(3),
    mean: +(times.reduce((a, c) => a + c, 0) / times.length).toFixed(3), maxEntities: maxEnt, maxProjectiles: maxProj, maxPending, events, outcome: bt.result()?.outcome ?? 'running', n: bt.facts().n,
    withinBudget: pct(times, 0.95) <= 4 && times.at(-1) <= 8 };
  console.log(JSON.stringify(r));
  return r;
}
const refill = (bt, i) => { if (i % 30 === 0 && bt.facts().n < 60) bt.command({ kind: 'grantTroops', n: 60 }); };
const grow = bt => bt.command({ kind: 'grantTroops', n: 120 });
const arena = boss => bt => { grow(bt); bt.command({ kind: 'enterArena', boss, x: 0, dz: 12 }); };
console.log(JSON.stringify({ node: process.version, platform: process.platform + '-' + process.arch, samples: SAMPLES, warmup: WARMUP, budget: { p95: 4, max: 8, unit: 'ms', status: 'provisional' } }));
measure('M1 field: 100 foes of 8 families + 12 hazards + 2 fire zones + 4 gate rows + 8 facilities + hero/3 specials', fieldConfig(), grow, refill);
measure('M2 arena: mixer boss (weighted, repeat, line/cone/circle) + 8 facilities + hero/3 specials', configOf({ seed: SEED, ...loadout, stage: { speed: 0, ahead: 70 } }), arena('bboss:mixer'), refill);
measure('M3 arena: summoning boss (walkers kept coming) + line + 8 facilities + hero/3 specials', configOf({ seed: SEED, ...loadout, stage: { speed: 0, ahead: 70 } }), arena('bboss:pcaller'), refill);
