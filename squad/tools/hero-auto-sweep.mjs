/** HERO-AUTO offline evidence: product captain opt-in timing vs. the old immediate press (headless product sessions only).
 *
 *  Run (one JSON line per trial; hero groups can run in parallel processes):
 *    node squad/tools/hero-auto-sweep.mjs [--heroes mungchi,fox] [--stages 2-35] [--profiles unfavorable]
 *         [--timings immediate,contextual] [--squad base|attack1|attack3] > sweep.jsonl
 *  Squads: base = no pre-equipped specials (stage rows may still add one); attack1 = sniper; attack3 = sniper, rocket, flame.
 *  Summarize (win flips and star deltas per captain, immediate = baseline):
 *    node squad/tools/hero-auto-sweep.mjs summary sweep.jsonl
 *
 *  immediate = the pre-HERO-AUTO ON behaviour (`skill:true` whenever the gauge is ready); contextual = the new opt-in
 *  input (`autoSkill:true`). Both use the same standard formations as combat-balance-matrix.mjs. Offline only: no save,
 *  unlock or story write. A trial is a bot result, not a player result. */
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {runTrial} from './combat-growth-sim.mjs';
import {standardFormations} from './combat-stage-recipes.mjs';
import {createProductBattleContent} from '../assets/battle/product.js';

export const HEROES = Object.freeze(['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum','click']);
const TIMINGS = ['immediate','contextual','off'];
// Squad conditions. base = the standard formations (no pre-equipped special; stage rows may still add one).
// attack3 = three attack specials at roster level 1 (the squad cap is 3), needed to measure newt's special-only buff.
const SQUADS = Object.freeze({ base: null, attack1: Object.freeze([{id:'sniper',lv:1}]), attack3: Object.freeze([{id:'sniper',lv:1},{id:'rocket',lv:1},{id:'flame',lv:1}]) });
const POLICIES = ['greedy','sloppy'];

function list(value, allowed, name) {
  const items = value.split(',');
  for (const x of items) if (!allowed.includes(x)) throw new RangeError(`${name}: unknown ${x}`);
  return items;
}
function range(value) {
  const m = /^(\d+)-(\d+)$/.exec(value);
  if (!m || Number(m[1]) > Number(m[2])) throw new RangeError('--stages: a-b required');
  return [Number(m[1]), Number(m[2])];
}

export function parseArgs(args) {
  // Default condition (2026-12-20): three attack specials + the unfavorable profile. Without specials, newt's buff is
  // inert; with attack3 on average/favorable every captain wins 136/136 with auto off (no headroom to measure).
  const o = {heroes: HEROES, stages: [2, 35], profiles: ['unfavorable'], timings: ['off','immediate','contextual'], squad: 'attack3'};
  for (let i = 0; i < args.length; i++) {
    const key = args[i], value = args[i + 1];
    if (key === '--heroes') o.heroes = list(value, HEROES, '--heroes');
    else if (key === '--stages') o.stages = range(value);
    else if (key === '--profiles') o.profiles = list(value, ['favorable','average','unfavorable'], '--profiles');
    else if (key === '--timings') o.timings = list(value, TIMINGS, '--timings');
    else if (key === '--squad') o.squad = list(value, Object.keys(SQUADS), '--squad')[0];
    else throw new RangeError(`unknown option ${key}`);
    i++;
  }
  return o;
}

export async function runSweep(o, content = undefined) {
  content ??= await createProductBattleContent();
  const rows = [];
  for (const hero of o.heroes) for (let L = o.stages[0]; L <= o.stages[1]; L++) for (const f of standardFormations(L)) {
    if (!o.profiles.includes(f.profile)) continue;
    for (const policy of POLICIES) for (const skillTiming of o.timings) {
      const loadout = {...f.loadout, weapon: 'rifle', experimental: true, hero: {...f.loadout.hero, id: hero},
        ...(SQUADS[o.squad] ? {specials: SQUADS[o.squad]} : {})};
      const t = await runTrial({stageId: L, policy, growthV3: true, traceFoes: false, restoreTick: 0, loadout}, content, undefined, {skillTiming,spitLead:o.spitLead});
      rows.push({squad: o.squad, hero, L, profile: f.profile, policy, skillTiming, won: t.outcome === 'won', stars: t.stars, troops: t.current,
        lowest: t.lowestTroops, act: t.heroActivations, wasted: t.heroWasted, idleS: t.heroIdleS});
    }
  }
  return rows;
}

export function summarize(rows) {
  const key = r => [r.hero, r.L, r.profile, r.policy].join('|');
  const cells = new Map();
  for (const r of rows) (cells.get(key(r)) ?? cells.set(key(r), {}).get(key(r)))[r.skillTiming] = r;
  const byHero = {};
  for (const r of rows) {
    const h = byHero[r.hero] ??= {};
    const t = h[r.skillTiming] ??= {trials: 0, won: 0, stars: 0, act: 0, wasted: 0, idleS: 0, flipsWonToLost: 0, flipsLostToWon: 0};
    t.trials++; t.won += r.won; t.stars += r.stars ?? 0; t.act += r.act ?? 0; t.wasted += r.wasted ?? 0; t.idleS += r.idleS ?? 0;
  }
  for (const [k, v] of cells) {
    const [hero] = k.split('|'), off = v.off;
    for (const timing of ['immediate', 'contextual']) {
      const r = v[timing];
      if (!off || !r) continue;
      if (off.won && !r.won) byHero[hero][timing].flipsWonToLost++;
      if (!off.won && r.won) byHero[hero][timing].flipsLostToWon++;
    }
  }
  return byHero;
}

async function main(args) {
  if (args[0] === 'summary') {
    const rows = (await readFile(args[1], 'utf8')).trim().split('\n').map(JSON.parse).filter(r => !r.error);
    for (const [hero, timings] of Object.entries(summarize(rows))) console.log(JSON.stringify({hero, ...timings}));
    return;
  }
  const o = parseArgs(args);
  for (const row of await runSweep(o)) console.log(JSON.stringify(row));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
