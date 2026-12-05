/* 대장 세기 측정(STORY.md 4.2 · PLAN.md 단계 4): 1성 · 기대 레벨(그 회차 EXPECT의 영웅 레벨)에서 대장마다 1 · 2회차 L1~60 첫 시도 승률(sloppy 봇, 스킬 씀).
   같은 레벨 · 같은 시드로 대장만 바꿔 돈다(짝 비교). 목표 [초안]: 뭉치와 ±5%p 안.
   node squad/tools/herobench.mjs [--cycles 1,2] [--levels 1-60] [--seeds 8] [--bot sloppy0.1] [--heroes fox,penguin] [--star 0] [--workers 4] [--json out.json]
   --star 3|5: 성 특성까지 단 대장(3성 첫 나팔 · 5성 손발)의 승률 — 1성과의 차를 잰다 */
import os from 'node:os';
import fs from 'node:fs';
import { C, R, makePool, cliArgs, parseLevels, play, seedOf, makeBot, tagClass } from './benchlib.mjs';

/* 워커 일감: 회차 c의 레벨 L에서 대장마다 n판 → { id: [이긴 판, 판 수] } */
export function heroLevel(L, c, heroes, n, bot = 'sloppy0.1', star = 0) {
  const lv = C.prepareLevel(L, c);
  const co = C.expectLoadout(L, c);
  const out = {};
  for (const id of heroes) {
    const hero = co.hero ? { id, lv: co.hero.lv, ...(star ? { star } : {}) } : null;
    let w = 0;
    for (let k = 0; k < n; k++) w += play(lv, makeBot(bot, seedOf(bot, L, k)), { ...co, hero }).won ? 1 : 0;
    out[id] = [w, n];
  }
  return { L, c, tag: tagClass(L), out };
}

const BANDS = [[1, 20], [21, 40], [41, 60]];
export async function heroBench({ cycles = [1, 2], levels, seeds = 8, bot = 'sloppy0.1', heroes = R.LEAD_IDS, star = 0, pool }) {
  const jobs = [];
  for (const c of cycles) for (const L of levels) jobs.push(pool.run({ kind: 'call', module: import.meta.url, fn: 'heroLevel', args: [L, c, heroes, seeds, bot, star] }));
  return Promise.all(jobs);
}
/* 결과 → { c: { id: { all: 승률, bands: [..], n } } } */
export function heroTable(rows, heroes) {
  const t = {};
  for (const r of rows) {
    const T = (t[r.c] = t[r.c] || {});
    for (const id of heroes) {
      const o = (T[id] = T[id] || { w: 0, n: 0, bw: [0, 0, 0], bn: [0, 0, 0] });
      const [w, n] = r.out[id];
      o.w += w; o.n += n;
      const b = BANDS.findIndex(([a, z]) => r.L >= a && r.L <= z);
      if (b >= 0) { o.bw[b] += w; o.bn[b] += n; }
    }
  }
  for (const c in t) for (const id in t[c]) { const o = t[c][id]; o.all = (100 * o.w) / o.n; o.bands = o.bw.map((w, i) => (o.bn[i] ? (100 * w) / o.bn[i] : NaN)); }
  return t;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const o = cliArgs(process.argv.slice(2), { levels: '1-60', seeds: 8, cycles: '1,2', bot: 'sloppy0.1', heroes: R.LEAD_IDS.join(','), star: 0, workers: Math.min(4, os.availableParallelism ? os.availableParallelism() : os.cpus().length) });
  const heroes = String(o.heroes).split(',');
  if (!heroes.includes('mungchi')) heroes.unshift('mungchi');
  const cycles = String(o.cycles).split(',').map(Number);
  const pool = makePool(+o.workers);
  const t0 = performance.now();
  try {
    const rows = await heroBench({ cycles, levels: parseLevels(String(o.levels)), seeds: +o.seeds, bot: String(o.bot), heroes, star: +o.star || 0, pool });
    const t = heroTable(rows, heroes);
    console.log(`대장 승률 — ${o.bot} 첫 시도, 기대 강화 · 기대 영웅 레벨${+o.star ? ` · ${o.star}성` : ' · 1성'}, L${o.levels}, 레벨마다 ${o.seeds}판(같은 시드)`);
    for (const c of cycles) {
      const base = t[c].mungchi.all;
      console.log(`\n${c}회차            전체   (뭉치와)   L1-20  L21-40  L41-60`);
      for (const id of heroes) {
        const x = t[c][id], d = x.all - base;
        console.log(`  ${(R.MATES[id].name + ' ' + id).padEnd(14)} ${x.all.toFixed(1).padStart(5)}%  ${(d >= 0 ? '+' : '') + d.toFixed(1)}%p${Math.abs(d) <= 5 ? '' : ' ✗'}`.padEnd(34) + x.bands.map((v) => v.toFixed(1).padStart(7)).join(''));
      }
    }
    console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)}초`);
    if (o.json) fs.writeFileSync(String(o.json), JSON.stringify({ opt: o, table: t, rows }, null, 1));
  } finally { pool.close(); }
}
