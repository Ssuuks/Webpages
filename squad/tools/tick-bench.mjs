// Battle tick A/B bench (OPT-01). Times session.step + syncCampaignView per tick for fixed campaign/raid/endless
// scenarios with the product content. Each measurement runs in a fresh Node process and base/candidate processes
// alternate order every round, so JIT state and machine drift do not favour one side. No hashing in the timed loop;
// use squad/tests/ar-cd-e08/perf-parity.mjs for result identity.
//
//   node squad/tools/tick-bench.mjs                       # this checkout, 3 rounds
//   node squad/tools/tick-bench.mjs --base ../main-wt     # A/B against another checkout (worktree of main)
//   node squad/tools/tick-bench.mjs --rounds 6 --only camp
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const self = fileURLToPath(import.meta.url);
const here = path.resolve(path.dirname(self), '../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

if (args[0] === '--child') await child(args[1], args[2] || '');
else parent();

function parent() {
  const cand = path.resolve(opt('--cand', here)), base = opt('--base') && path.resolve(opt('--base'));
  const rounds = +opt('--rounds', 3), only = opt('--only', '');
  const sides = base ? [['base', base], ['cand', cand]] : [['cand', cand]];
  const runs = Object.fromEntries(sides.map(([k]) => [k, {}]));
  for (let r = 0; r < rounds; r++) {
    for (const [k, root] of r % 2 ? [...sides].reverse() : sides) {
      const p = spawnSync(process.execPath, [self, '--child', root, only], {encoding: 'utf8', maxBuffer: 1 << 24});
      if (p.status !== 0) { process.stderr.write(p.stderr); process.exit(1); }
      for (const [name, v] of Object.entries(JSON.parse(p.stdout))) (runs[k][name] ??= []).push(v);
    }
  }
  const med = xs => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
  const out = {};
  for (const name of Object.keys(runs.cand)) {
    const c = runs.cand[name], row = {ticks: c[0].steps, candUs: +med(c.map(x => x.us)).toFixed(1)};
    if (base) {
      const b = runs.base[name];
      if (b[0].steps !== c[0].steps) row.tickMismatch = b[0].steps; // different simulation: not comparable
      row.baseUs = +med(b.map(x => x.us)).toFixed(1);
      row.deltaPct = +(100 * (row.candUs / row.baseUs - 1)).toFixed(1);
    }
    out[name] = row;
  }
  console.log(JSON.stringify({node: process.version, rounds, unit: 'median us per tick (step + syncCampaignView)', base: base ?? null, cand, out}, null, 1));
}

async function child(root, only) {
  const get = p => import(pathToFileURL(path.join(root, 'squad/assets', p + '.js')).href);
  const [core, {biomeOf}, {createProductBattleContent}, {createCampaignSession}, {newCampaignDisplay, syncCampaignView, campaignBotInput}, {createRaidSession}, {makeEndlessProduct}] =
    await Promise.all(['core', 'roster', 'battle/product', 'battle/campaign-session', 'battle/campaign-view', 'battle/raid-session', 'battle/endless-product'].map(get));
  const content = await createProductBattleContent();
  const out = {};
  const time = (name, mk, max) => {
    if (only && !name.startsWith(only)) return;
    const xs = []; let n = 0;
    for (let r = 0; r < 5; r++) {
      const x = mk(); let i = 0; const t0 = performance.now();
      for (; i < max && !x.done(); i++) x.step();
      xs.push((performance.now() - t0) * 1000 / i); n = i;
    }
    xs.sort((a, b) => a - b);
    out[name] = {steps: n, us: xs[2]};
  };
  const camp = (L, c, start, fire = 20) => () => {
    const level = core.prepareLevel(L, c);
    const b = createCampaignSession({content, level, runId: 'bench', kind: ['campaign', 'learning', 'patrol'][c - 1], biome: biomeOf(L).id, bossGap: core.BOSS_GAP, start, fire,
      hero: {id: 'bori', lv: 8, charge: 100}, supports: [{id: 'fox', lv: 9}, {id: 'puppy', lv: 9}, {id: 'nabi', lv: 9}], ammo: [{id: 'pierce'}]});
    const screen = newCampaignDisplay(level);
    return {done: () => b.result(), step: () => { syncCampaignView(screen, b); b.step(campaignBotInput(screen)); }};
  };
  for (const [L, c, start] of [[9, 1, 300], [60, 2, 72], [20, 3, 300], [115, 1, 300]]) time(`camp:${L}:${c}`, camp(L, c, start), 11000);
  for (const start of [300, 1500]) time(`dense:${start}`, camp(30, 1, start, 40), 11000);
  for (const fix of [false, true]) time(`raid:${fix}`, () => {
    const level = core.buildRaid(1, 1, {fix});
    const screen = core.newRaid({k: 1, c: 1, n: 120, gun: 3, armor: 3, fix, fixedFront: !fix,
      facilities: ['barricade', 'tower', 'lamp', 'bell', 'magazine', 'infirmary', 'mg_tower', 'mortar'].map((id, i) => ({id, level: 2, active: i !== 7}))});
    const b = createRaidSession({content, level, screen, runId: 'bench', biome: biomeOf(level.L).id, bossGap: core.BOSS_GAP, armorPerLevel: core.RAID.armor});
    return {done: () => b.result(), step: () => b.step({dir: 0, skill: true})};
  }, 4300);
  time('endless', () => {
    const p = makeEndlessProduct({content, screen: core.newEndless({seed: 531, start: 300, fire: 20, build: 2, unl: 3, gun: 'rifle', ammoOpen: ['pierce', 'rapid', 'frost']}), runId: 'bench'});
    return {done: () => p.session.result() || p.facts().phase === 'offer', step: () => p.step(campaignBotInput(p.screen))};
  }, 15000);
  process.stdout.write(JSON.stringify(out));
}
