// CD-E04 initial Node performance measurement (HANDOFF §6.3 #30; architecture §6.12-11 sub-circle caps).
// Manual: node squad/tests/ar-cd-e04/perf.mjs [samples] — not part of unit.mjs/CI. Fixture values only.
// Scenario A (field load): squad 3 circles + 4-circle boss-size stand-in + 6 obstacles x 4 circles + 150 normal foes
// (static/walking/ranged) + body/special/enemy projectiles. Arena entry removes previous-segment bodies by design
// (§6.13), so the boss itself cannot share a segment with 150 stage foes in E04; scenario B measures the arena.
// Scenario A1 = A with every obstacle/stand-in as one circle (sub-circle overhead).
import { performance } from 'node:perf_hooks';
import { createBattle } from '../../assets/battle/runtime.js';
import { contentOf, configOf } from './content.mjs';

const SAMPLES = Number(process.argv[2] ?? 3000), WARMUP = 300, SEED = 7;
const b = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e04/perf.mjs', data });
const extra = [
  b('bprop', 'slab', { label: 'slab', defense: 'building', hp: 1e7, halfX: 1.6, halfZ: 0.35, attack: 1 }),
  b('bprop', 'slab1', { label: 'slab1', defense: 'building', hp: 1e7, halfX: 1.6, halfZ: 1.6, attack: 1 }),
  b('bprop', 'colossus', { label: 'colossus', defense: 'large', hp: 1e7, halfX: 1.8, halfZ: 0.8, attack: 1 }),
  b('bprop', 'colossus1', { label: 'colossus1', defense: 'large', hp: 1e7, halfX: 1.8, halfZ: 1.8, attack: 1 }),
];
const C = await contentOf({ battle: extra });
const pct = (xs, p) => xs[Math.min(xs.length - 1, Math.floor(p * xs.length))];

function fieldConfig(single) {
  const foes = [];
  for (let i = 0; i < 150; i++) {
    const kind = i % 15 === 0 ? 'bfoe:volley-h' : i % 3 === 0 ? 'bfoe:tank' : 'bfoe:post';
    foes.push({ z: 6 + (i % 30) * 0.55, x: ((i * 37) % 17) * 0.5 - 4, def: kind });
  }
  foes.sort((a, c) => a.z - c.z);
  const props = [...Array.from({ length: 6 }, (_, i) => ({ z: 8 + i * 1.8, x: i % 2 ? 3 : -3, def: single ? 'bprop:slab1' : 'bprop:slab' })), { z: 17, x: 0, def: single ? 'bprop:colossus1' : 'bprop:colossus' }].sort((a, c) => a.z - c.z);
  return configOf({ seed: SEED, squad: 'bsquad:still', stage: { speed: 0, ahead: 22, back: 4, foes, props }, hero: 'bhero:captain', specials: ['bspecial:medic', 'bspecial:gunner', 'bspecial:rifleman'], facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }], specialCap: 4 });
}
function measure(name, config, setup, keepAlive) {
  const bt = createBattle({ config, content: C });
  setup?.(bt);
  const times = [];
  let maxPending = 0, maxProj = 0, maxEnt = 0, maxCircles = 0;
  for (let i = 0; i < WARMUP + SAMPLES && !bt.result(); i++) {
    keepAlive?.(bt, i);
    const t0 = performance.now();
    bt.step({ dir: (i % 120) < 60 ? 1 : -1, skill: i % 45 === 0 });
    const dt = performance.now() - t0;
    if (i >= WARMUP) times.push(dt);
    if (i % 10 === 0) {
      const l2 = bt.l2view();
      maxPending = Math.max(maxPending, l2.pending().length);
      maxProj = Math.max(maxProj, l2.projectiles().length);
      const ids = l2.ids();
      maxEnt = Math.max(maxEnt, ids.length);
      maxCircles = Math.max(maxCircles, ids.reduce((s, id) => s + (l2.entity(id).circles?.length ?? 0), 0));
    }
  }
  times.sort((a, c) => a - c);
  const r = { name, samples: times.length, warmup: WARMUP, seed: SEED, p50: +pct(times, 0.5).toFixed(3), p95: +pct(times, 0.95).toFixed(3), p99: +pct(times, 0.99).toFixed(3), max: +times.at(-1).toFixed(3),
    mean: +(times.reduce((a, c) => a + c, 0) / times.length).toFixed(3), maxPending, maxProjectiles: maxProj, maxEntities: maxEnt, maxSubCircles: maxCircles, outcome: bt.result()?.outcome ?? 'running', n: bt.facts().n };
  console.log(JSON.stringify(r));
  return r;
}
const refill = (bt, i) => { if (i % 30 === 0 && bt.facts().n < 200) bt.command({ kind: 'grantTroops', n: 60 }); };
const grow = bt => bt.command({ kind: 'grantTroops', n: 90 });
console.log(JSON.stringify({ node: process.version, platform: process.platform + '-' + process.arch, samples: SAMPLES, warmup: WARMUP, budget: { p95: 4, max: 8, unit: 'ms', status: 'provisional' } }));
measure('A field: squad3 + standin4 + 6x obstacle4 + 150 foes', fieldConfig(false), grow, refill);
measure('A1 same, single-circle obstacles/stand-in', fieldConfig(true), grow, refill);
measure('B arena: squad3 + boss4 (phases/patterns) + hero/specials/facility', configOf({ seed: SEED, squad: 'bsquad:still', stage: { speed: 0 }, hero: 'bhero:captain', specials: ['bspecial:medic', 'bspecial:gunner'], facilities: [{ def: 'bfacility:turret', x: 0, z: 0 }] }),
  bt => { bt.command({ kind: 'grantTroops', n: 290 }); bt.command({ kind: 'enterArena', boss: 'bboss:golem', x: 0, dz: 10 }); });
