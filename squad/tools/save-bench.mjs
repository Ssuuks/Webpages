// Save-path A/B bench (OPT-04). Plays a campaign battle to a mid-run state, then times what main.js saveRunNow does
// every 3 s of game time: battle checkpoint, app structuredClone, repository.checkpoint (canonical + SHA-256 seal,
// verify) on the in-memory adapter. Each side runs in its own Node process, order alternating every round.
//
//   node squad/tools/save-bench.mjs --base ../main-wt --rounds 3
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';

const self = fileURLToPath(import.meta.url);
const here = path.resolve(path.dirname(self), '../..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const med = xs => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };

if (args[0] === '--child') await child(args[1]);
else parent();

function parent() {
  const cand = path.resolve(opt('--cand', here)), base = opt('--base') && path.resolve(opt('--base'));
  const rounds = +opt('--rounds', 3);
  const sides = base ? [['base', base], ['cand', cand]] : [['cand', cand]];
  const runs = Object.fromEntries(sides.map(([k]) => [k, {}]));
  for (let r = 0; r < rounds; r++) for (const [k, root] of r % 2 ? [...sides].reverse() : sides) {
    const p = spawnSync(process.execPath, [self, '--child', root], {encoding: 'utf8', maxBuffer: 1 << 24});
    if (p.status !== 0) { process.stderr.write(p.stderr); process.exit(1); }
    for (const [name, v] of Object.entries(JSON.parse(p.stdout))) (runs[k][name] ??= []).push(v);
  }
  const out = {};
  for (const name of Object.keys(runs.cand)) {
    const pick = (side, f) => +med(runs[side][name].map(x => x[f])).toFixed(2);
    const row = {checkpointKB: runs.cand[name][0].kb};
    for (const f of ['repoCheckpointMs', 'perSaveMs']) {
      row[f] = {cand: pick('cand', f)};
      if (base) { row[f].base = pick('base', f); row[f].deltaPct = +(100 * (row[f].cand / row[f].base - 1)).toFixed(1); }
    }
    out[name] = row;
  }
  console.log(JSON.stringify({node: process.version, rounds, base: base ?? null, cand, out}, null, 1));
}

async function child(root) {
  const get = p => import(pathToFileURL(path.join(root, 'squad/assets', p + '.js')).href);
  const [core, {biomeOf}, {createProductBattleContent}, {createCampaignSession}, {newCampaignDisplay, syncCampaignView, campaignBotInput}, {createRepository}, {createMemoryAdapter}] =
    await Promise.all(['core', 'roster', 'battle/product', 'battle/campaign-session', 'battle/campaign-view', 'persistence/repository', 'app/memory'].map(get));
  const content = await createProductBattleContent();
  const now = () => Number(process.hrtime.bigint()) / 1e6;
  const out = {};
  for (const [L, c, start, ticks] of [[60, 2, 72, 3000], [30, 1, 1500, 1200], [115, 1, 300, 2500]]) {
    const level = core.prepareLevel(L, c);
    const b = createCampaignSession({content, level, runId: 'camp:' + L, kind: ['campaign', 'learning', 'patrol'][c - 1], biome: biomeOf(L).id, bossGap: core.BOSS_GAP, start, fire: 20,
      hero: {id: 'bori', lv: 8, charge: 100}, supports: [{id: 'fox', lv: 9}, {id: 'puppy', lv: 9}, {id: 'nabi', lv: 9}], ammo: [{id: 'pierce'}]});
    const screen = newCampaignDisplay(level);
    for (let i = 0; i < ticks && !b.result(); i++) { syncCampaignView(screen, b); b.step(campaignBotInput(screen)); }
    // Same envelope shape as main.js runRecord(); identity values are fixed fixtures (only their format is checked).
    const cp = b.checkpoint();
    const active = {kind: 'battle', runId: 'camp:' + L, source: 'campaign', rng: {ai: {rs: 1}, field: {rs: 2}, squad: {rs: 3}},
      payload: {v: 2, sim: 11, id: 'camp:' + L, at: 1, L, cycle: c, attempt: 1, bare: false, support: 0, par: 50, worst: null, arenaN: 0, state: cp}};
    const repo = createRepository({adapter: createMemoryAdapter(), identity: {rulesVersion: 1, catalogHash: '0123abcd', catalogDigest: 'a'.repeat(64)}, writerId: 'bench', newLineage: () => 'bench'});
    let r = await repo.create({seed: 1, coins: 1000, progress: {maxL: L, stars: Object.fromEntries(Array.from({length: 115}, (_, i) => ['L' + i, 3]))}});
    r = r.ok && await repo.start(r.token, active, {});
    if (!r.ok) throw new Error('setup ' + JSON.stringify(r));
    let token = r.token;
    const repoMs = [], perSave = [];
    for (let i = 0; i < 15; i++) {
      const t0 = now(); const snap = b.checkpoint(); const a = structuredClone({...active, payload: {...active.payload, state: snap}});
      const t1 = now(); r = await repo.checkpoint(token, a); const t2 = now();
      if (!r.ok) throw new Error('checkpoint ' + JSON.stringify(r));
      token = r.token; repoMs.push(t2 - t1); perSave.push(t2 - t0);
    }
    out[`camp:${L}:start${start}`] = {kb: +(JSON.stringify(cp).length / 1024).toFixed(1), repoCheckpointMs: med(repoMs), perSaveMs: med(perSave)};
  }
  process.stdout.write(JSON.stringify(out));
}
