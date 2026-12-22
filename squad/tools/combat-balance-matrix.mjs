/** CD-BAL campaign balance matrix: reproducible evidence for the V3 campaign tables (CD-BAL-DESIGN §3.7).
 *
 *  Run (writes JSON lines, one per trial, sorted; same input → byte-identical output):
 *    node squad/tools/combat-balance-matrix.mjs run [--rules v3,legacy] [--policy greedy,sloppy] [--stages 2-35]
 *         [--heroes bori,cat,...] [--profiles favorable,average] [--jobs 4] > matrix.jsonl
 *  Summarize (markdown tables used in §3.7):
 *    node squad/tools/combat-balance-matrix.mjs summary matrix.jsonl
 *
 *  Defaults are the "realistic play" basis (user decision 2026-12-20): a captain is required and upgrades progress —
 *  the standard favorable (max affordable) and average (expected) formations of tools/combat-stage-recipes.mjs, with
 *  each hero placed as captain at that formation's level, save weapon `rifle` (= bweapon:smg, 기관단총), both bots. Rules: `v3` = the product V3 campaign sortie
 *  (approved routes, campaign growth pace, capped reference), `legacy` = the same stage without V3.
 *  Headless product battle sessions only (tools/combat-growth-sim.mjs runTrial); no save, unlock or story writes. */
import {pathToFileURL, fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {GROWTH_V3_CAMPAIGN_END, P01_END} from '../assets/c1.js';

export const HEROES = Object.freeze(['bori','cat','fox','mungchi','nabi','newt','penguin','puppy','sprite']);
export const HERO_NAMES = Object.freeze({bori:'보리 (방어)',cat:'쪽지 (운영)',fox:'모루 (공격)',mungchi:'뭉치 (운영)',
  nabi:'나비 (공격)',newt:'영차 (방어)',penguin:'방울 (공격)',puppy:'짤랑 (운영)',sprite:'이슬 (방어)'});
const RULES = ['v3','legacy'], POLICIES = ['greedy','sloppy'], PROFILES = ['favorable','average','unfavorable'];
const FIELDS = ['rules','policy','hero','L','profile','start','fire','heroLv','outcome','stars','current','lowest','kills','distM','role','step','bonusPct','fail'];

function list(value, allowed, name) {
  const out = value.split(',').filter(Boolean);
  if (!out.length || out.some(x => !allowed.includes(x))) throw new RangeError(`--${name}: one or more of ${allowed.join(',')}`);
  return out;
}
export function parseArgs(args) {
  const o = {rules:['v3','legacy'], policy:['greedy','sloppy'], stages:[2,GROWTH_V3_CAMPAIGN_END], heroes:[...HEROES], profiles:['favorable','average'], jobs:1};
  for (let i = 0; i < args.length; i += 2) {
    const k = args[i], v = args[i+1];
    if (v === undefined) throw new RangeError(k+': value required');
    if (k === '--rules') o.rules = list(v, RULES, 'rules');
    else if (k === '--policy') o.policy = list(v, POLICIES, 'policy');
    else if (k === '--heroes') o.heroes = list(v, HEROES, 'heroes');
    else if (k === '--profiles') o.profiles = list(v, PROFILES, 'profiles');
    else if (k === '--stages') {
      const [a, b = a] = v.split('-').map(Number);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 2 || b > GROWTH_V3_CAMPAIGN_END || a > b) throw new RangeError('--stages: 2–'+GROWTH_V3_CAMPAIGN_END);
      o.stages = [a, b];
    } else if (k === '--jobs') {
      o.jobs = Number(v);
      if (!Number.isInteger(o.jobs) || o.jobs < 1 || o.jobs > 16) throw new RangeError('--jobs: 1–16');
    } else throw new RangeError('unknown option '+k);
  }
  return o;
}
const order = r => [RULES.indexOf(r.rules), POLICIES.indexOf(r.policy), HEROES.indexOf(r.hero), r.L, PROFILES.indexOf(r.profile)];
export const byTrial = (a, b) => { const x = order(a), y = order(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
export const line = r => JSON.stringify(Object.fromEntries(FIELDS.map(k => [k, r[k] ?? null])));

/** One trial row per rules × policy × hero × stage × profile (in-process). */
export async function runMatrix(o, content) {
  const {runTrial} = await import('./combat-growth-sim.mjs');
  const {standardFormations} = await import('./combat-stage-recipes.mjs');
  const {createProductBattleContent} = await import('../assets/battle/product.js');
  content ??= await createProductBattleContent();
  const rows = [];
  for (const rules of o.rules) for (const policy of o.policy) for (const hero of o.heroes)
    for (let L = o.stages[0]; L <= o.stages[1]; L++) for (const f of standardFormations(L)) {
      if (!o.profiles.includes(f.profile)) continue;
      const loadout = {...f.loadout, weapon:'rifle', experimental:true, hero:{...f.loadout.hero, id:hero}};
      const t = await runTrial({stageId:L, policy, growthV3:rules==='v3', traceFoes:false, restoreTick:0, loadout}, content, undefined, {spitLead:o.spitLead});
      rows.push({rules, policy, hero, L, profile:f.profile, start:loadout.start, fire:loadout.fire, heroLv:loadout.hero.lv,
        outcome:t.outcome, stars:t.stars, current:t.current, lowest:t.lowestTroops, kills:t.eligibleKills,
        distM:Math.round(t.distanceMm/1000), role:t.heroGrowth.role, step:t.heroGrowth.step, bonusPct:t.heroGrowth.bonusPct,
        fail:t.failure ? t.failure.cause+'@'+Math.round(t.failure.positionM)+(t.failure.boss?'B':'') : null});
    }
  return rows.sort(byTrial);
}

/** Split by hero across child processes (deterministic: each trial is seeded by the product stage). */
async function runJobs(o) {
  const self = fileURLToPath(import.meta.url), groups = Array.from({length:Math.min(o.jobs,o.heroes.length)}, () => []);
  o.heroes.forEach((h, i) => groups[i % groups.length].push(h));
  const outs = await Promise.all(groups.map(heroes => new Promise((resolve, reject) => {
    const args = [self,'run','--rules',o.rules.join(','),'--policy',o.policy.join(','),'--stages',o.stages.join('-'),
      '--heroes',heroes.join(','),'--profiles',o.profiles.join(',')];
    const p = spawn(process.execPath, args, {stdio:['ignore','pipe','inherit']}); let out = '';
    p.stdout.on('data', d => out += d); p.on('close', c => c === 0 ? resolve(out) : reject(new Error('worker exit '+c)));
  })));
  return outs.join('').trim().split('\n').filter(Boolean).map(x => JSON.parse(x)).sort(byTrial);
}

const won = r => r.outcome === 'won';
const sum = (a, f) => a.reduce((n, r) => n + f(r), 0);
const quant = (v, p) => v[Math.floor(p * (v.length - 1))];
export const RANGES = Object.freeze([['P01', 2, P01_END], ['P02', P01_END + 1, GROWTH_V3_CAMPAIGN_END]]);
const inRange = (r, [, lo, hi]) => r.L >= lo && r.L <= hi;
const cell = rs => { const loss = rs.filter(r => !won(r)).length; return sum(rs, r => won(r) ? r.stars : 0) + (loss ? '·' + loss + '패' : ''); };

/** Markdown tables of §3.7 from matrix rows (pure; no simulation). */
export function summarize(rows) {
  const out = [], profiles = PROFILES.filter(p => rows.some(r => r.profile === p));
  const rules = RULES.filter(x => rows.some(r => r.rules === x)), policies = POLICIES.filter(x => rows.some(r => r.policy === x));
  out.push('| 범위 | 봇 | ' + rules.map(x => x + ' 승리 · 별 · 지는 판').join(' | ') + ' |', '| --- | --- |' + rules.map(() => ' --- |').join(''));
  for (const range of RANGES) for (const policy of policies) {
    const cells = rules.map(x => { const rs = rows.filter(r => r.rules === x && r.policy === policy && inRange(r, range));
      return rs.length ? `${rs.filter(won).length}/${rs.length} · ${sum(rs, r => won(r) ? r.stars : 0)} · ${[...new Set(rs.filter(r => !won(r)).map(r => r.L))].sort((a, b) => a - b).join(',') || '없음'}` : '—'; });
    if (cells.some(c => c !== '—')) out.push(`| ${range[0]} L${range[1]}~${range[2]} | ${policy} | ${cells.join(' | ')} |`);
  }
  for (const range of RANGES) for (const policy of policies) {
    if (!rows.some(r => r.policy === policy && inRange(r, range))) continue;
    out.push('', `${range[0]} L${range[1]}~${range[2]} · ${policy} — 별 합계 (${profiles.join(' / ')}, ·N패 = 패배 판 수):`, '',
      '| 대장 | ' + rules.join(' | ') + ' |', '| --- |' + rules.map(() => ' --- |').join(''));
    for (const hero of HEROES) {
      if (!rows.some(r => r.hero === hero)) continue;
      out.push(`| ${HERO_NAMES[hero]} | ` + rules.map(x => profiles.map(p => cell(rows.filter(r => r.rules === x && r.policy === policy && r.hero === hero && r.profile === p && inRange(r, range)))).join(' / ')).join(' | ') + ' |');
    }
  }
  const v3 = rows.filter(r => r.rules === 'v3');
  if (v3.length) {
    out.push('', 'V3 성장 보너스(판 종료 시, %) p10 / 중앙 / p90 · 최대 · 상한(+100%) 도달:', '', '| 범위 | 봇 | 공격형 | 방어형 |', '| --- | --- | --- | --- |');
    for (const range of RANGES) for (const policy of policies) {
      const pick = role => { const rs = v3.filter(r => r.policy === policy && r.role === role && inRange(r, range)); if (!rs.length) return '—';
        const v = rs.map(r => r.bonusPct).sort((a, b) => a - b);
        const cap = rs.filter(r => r.bonusPct >= 100).map(r => r.hero + ' L' + r.L + r.profile[0]);
        return `${quant(v, .1)} / ${quant(v, .5)} / ${quant(v, .9)} · ${v.at(-1)} · ${cap.join(', ') || '없음'}`; };
      if (v3.some(r => r.policy === policy && inRange(r, range))) out.push(`| ${range[0]} | ${policy} | ${pick('attack')} | ${pick('defense')} |`);
    }
    if (rules.includes('legacy')) {
      out.push('', 'V3에서만 지는 판(같은 봇·영웅·판·편성에서 legacy 승리):', '');
      for (const policy of policies) {
        const only = v3.filter(r => r.policy === policy && !won(r) && rows.some(l => l.rules === 'legacy' && l.policy === policy && l.hero === r.hero && l.L === r.L && l.profile === r.profile && won(l)));
        out.push(`- ${policy}: ${only.map(r => `${HERO_NAMES[r.hero].split(' ')[0]} L${r.L} ${r.profile}`).join(', ') || '없음'}`);
      }
    }
  }
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === 'run') {
    const o = parseArgs(rest);
    const rows = o.jobs > 1 ? await runJobs(o) : await runMatrix(o);
    process.stdout.write(rows.map(line).join('\n') + '\n');
  } else if (cmd === 'summary' && rest.length === 1) {
    const rows = (await readFile(rest[0], 'utf8')).trim().split('\n').map(x => JSON.parse(x));
    console.log(summarize(rows));
  } else throw new RangeError('usage: node squad/tools/combat-balance-matrix.mjs run [options] > matrix.jsonl | summary matrix.jsonl');
}
