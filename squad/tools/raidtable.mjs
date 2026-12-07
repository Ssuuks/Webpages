/* 방어전 표 만들기(PLAN.md 3.5 · STORY.md 7.7 · 7.9) — node squad/tools/raidtable.mjs [--n 200] [--cycles 3] [--workers 4] [--dry] [--only 3:8,2:4]
   --only: 그 칸만 지금 표의 mul 둘레에서 다시 찾고 나머지 칸은 그대로 둔다(띠 밖으로 나온 칸 고치기)
   회차 c · 행렬 k마다 기본 수비대(guard.baseGuards — 그때까지의 직접 방어 보상을 수비대에 다 쓴 경우)로 판을 만들고,
   sloppy0.1 봇(대장 뭉치 Lv3 · 스킬 씀)의 승률이 목표(TARGET, 70~85%의 가운데)가 되는 위협 배수 mul을 로그 이분법으로 찾는다.
   결과는 assets/raidtable.js(손으로 고치지 않는다)와 화면 표(PR 설명용). 판은 같은 (c, k, 표)면 늘 같고, 봇의 시드만 바뀐다 */
import fs from 'node:fs';
import * as C from '../assets/core.js';
import { baseGuards } from '../assets/guard.js';
import { RAID_TABLE } from '../assets/raidtable.js';
import { play, makePool, median } from './benchlib.mjs';
import { makeBot } from '../tests/bots.mjs';

export const TARGET = 0.78, BAND = [0.7, 0.85];
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

/* 워커 일감: 표 t로 행렬 (c, k)를 seeds[0]부터 count판 — { won, t[], bossT[], fin[] } */
export function raidRuns(t, c, k, seed0, count, bot = 'sloppy0.1', fixedFront = false) {
  C.useRaid(t);
  const lv = C.buildRaid(k, c);
  const row = C.raidRow(c, k);
  const out = { won: 0, n: 0, t: [], bossT: [], left: [], arr: [] };
  for (let i = 0; i < count; i++) {
    const s = C.newRaid({ k, c, n: row.n, gun: row.gun, armor: row.armor, units: row.units, lead: { id: 'mungchi' }, fixedFront });
    const r = play(lv, makeBot(bot, seed0 + i), {}, { state: s, max: Math.ceil((lv.arenaZ / lv.speed + 60) / C.DT) });
    out.n++;
    if (r.won) { out.won++; out.t.push(r.t); out.bossT.push(r.bossT); out.left.push(r.fin / row.n); }
    if (r.arr >= 0) out.arr.push(r.arr / row.n);
  }
  return out;
}

async function measure(pool, W, t, c, k, n, seed0) {
  const per = Math.ceil(n / W);
  const parts = await Promise.all(Array.from({ length: W }, (_, i) => pool.run({ kind: 'call', module: import.meta.url, fn: 'raidRuns', args: [t, c, k, seed0 + i * per, Math.min(per, n - i * per)] })));
  const o = { won: 0, n: 0, t: [], bossT: [], left: [], arr: [] };
  for (const p of parts) { o.won += p.won; o.n += p.n; for (const key of ['t', 'bossT', 'left', 'arr']) o[key].push(...p[key]); }
  o.win = o.won / o.n;
  return o;
}

async function main() {
  if (process.argv.includes('--fixed-front')) {
    // Read-only comparison on independent seeds. Never overwrite the legacy table.
    const n = +arg('n', 20), cycles = +arg('cycles', 3);
    const only = new Set(String(arg('only', '')).split(',').filter(Boolean));
    for (let c = 1; c <= cycles; c++) for (let k = 1; k <= C.RAID.n; k++) {
      if (only.size && !only.has(`${c}:${k}`)) continue;
      for (const fixed of [false, true]) {
        const m = raidRuns(RAID_TABLE, c, k, 777777, n, 'sloppy0.1', fixed);
        console.log(JSON.stringify({ c, k, fixedFront: fixed, n: m.n, win: m.won / m.n, medianSeconds: m.t.length ? median(m.t) : null, medianSurvival: m.left.length ? median(m.left) : null }));
      }
    }
    return;
  }
  const N = +arg('n', 200), CY = +arg('cycles', 3), W = +arg('workers', 4);
  const base = baseGuards(CY);
  const pool = makePool(W);
  const only = new Set(String(arg('only', '')).split(',').filter(Boolean));
  const keep = only.size && RAID_TABLE.sim === C.SIM;
  const rows = keep ? JSON.parse(JSON.stringify(RAID_TABLE.rows)) : {};
  let report = [];
  if (keep) try { report = JSON.parse(fs.readFileSync(new URL('./raidtable-report.json', import.meta.url), 'utf8')); } catch { report = []; }
  const t0 = Date.now();
  for (let c = 1; c <= CY; c++) {
    if (!rows[c]) rows[c] = {};
    let guess = 1;
    for (let k = 1; k <= C.RAID.n; k++) {
      if (only.size && !only.has(`${c}:${k}`)) { if (rows[c][k]) guess = rows[c][k].mul; continue; }
      if (keep && rows[c][k]) guess = rows[c][k].mul;
      const g = base[c][k];
      let boss = keep && rows[c][k] && rows[c][k].boss ? rows[c][k].boss : 0;   // 우두머리 체력 배수(45초를 넘는 칸만)
      const tab = (mul) => ({ sim: C.SIM, rows: { [c]: { [k]: { ...g, mul, ...(boss ? { boss } : {}) } } } });
      for (let pass = 0; ; pass++) {
      // 로그 이분법: 승률이 TARGET이 되는 mul(승률은 mul에 대해 줄어든다)
      const span = keep ? 1.5 : 4;
      let lo = Math.log(guess / span), hi = Math.log(guess * span), best = null;
      for (let it = 0; it < 9; it++) {
        const mid = (lo + hi) / 2;
        const m = await measure(pool, W, tab(Math.exp(mid)), c, k, N, 1000 * it + 17 + (keep ? 50000 : 0));
        if (!best || Math.abs(m.win - TARGET) < Math.abs(best.m.win - TARGET)) best = { mul: Math.exp(mid), m };
        if (m.win > TARGET) lo = mid; else hi = mid;
        if (Math.abs(m.win - TARGET) < 0.02) break;
      }
      const mul = Math.round(best.mul * 1000) / 1000;
      const fin = await measure(pool, W, tab(mul), c, k, 2 * N, 777777);   // 다른 시드로 다시 잰다(표에 적는 값)
      guess = mul;
      // 45초를 넘으면 우두머리 체력을 넘친 만큼 줄이고 다시 잰다(PLAN.md 3.6 ⑤ — mul^0.6 다음 칸마다)
      const len = median(fin.t), bt = median(fin.bossT);
      if (len > 45 && pass < 2) {
        const f = Math.max(0.4, (bt - (len - 43)) / Math.max(1, bt));
        boss = Math.round(1000 * (boss || 1) * f) / 1000;
        console.log(`  c${c} k${k}: ${len.toFixed(1)}초 — 우두머리 체력 × ${boss}로 다시`);
        continue;
      }
      rows[c][k] = { n: g.n, gun: g.gun, armor: g.armor, units: g.units, mul, ...(boss ? { boss } : {}), win: Math.round(fin.win * 1000) / 1000 };
      const lv = (C.useRaid(tab(mul)), C.buildRaid(k, c));
      const line = { c, k, L: C.raidL(k), kind: C.RAID.kinds[k - 1], ...(boss ? { bossMul: boss } : {}), n: g.n, gun: g.gun, armor: g.armor, units: g.units.map((u) => u.cls).join('·') || '-', mul, win: +(100 * fin.win).toFixed(1), len: +median(fin.t).toFixed(1), boss: +median(fin.bossT).toFixed(1), left: +median(fin.left).toFixed(2), run: +(lv.arenaZ / lv.speed).toFixed(1) };
      report = report.filter((x) => !(x.c === c && x.k === k));
      report.push(line);
      report.sort((a, b) => a.c - b.c || a.k - b.k);
      console.log(`c${c} k${k} L${line.L} ${line.kind}  수비대 ${g.n}명 총${g.gun} 방탄${g.armor} 조 ${line.units}  mul ${mul}${boss ? ` 우두머리×${boss}` : ''}  승률 ${line.win}%  판 ${line.len}초(우두머리 ${line.boss}초)  남은 ${line.left}  (${Math.round((Date.now() - t0) / 1000)}s)`);
      break;
      }
    }
  }
  pool.close();
  if (process.argv.includes('--dry')) return;
  const body = Object.entries(rows).map(([c, ks]) => `    ${c}: {\n${Object.entries(ks).map(([k, r]) => `      ${k}: ${JSON.stringify(r)},`).join('\n')}\n    },`).join('\n');
  fs.writeFileSync(new URL('../assets/raidtable.js', import.meta.url), `/* 방어전 표 — node squad/tools/raidtable.mjs 로 만든다(손으로 고치지 않는다).
   rows[회차][행렬 k] = 기본 수비대(n 병력 · gun 총 · armor 방탄 · units 병과 조 — guard.baseGuards)와 보정 배수 mul(적 · 벽 · 우두머리 체력), boss(45초를 넘던 칸만 — 우두머리 체력 배수),
   win = 그 값으로 sloppy0.1 봇(대장 뭉치 Lv3)이 이긴 몫(목표 ${TARGET} — ${BAND[0]}~${BAND[1]}). SIM이 다르면 쓰지 않고 초안 식(core.raidRow)으로 만든다. */
export const RAID_TABLE = {
  sim: ${C.SIM},
  rows: {
${body}
  },
};
`);
  fs.writeFileSync(new URL('./raidtable-report.json', import.meta.url), JSON.stringify(report, null, 1));
  console.log('raidtable.js · raidtable-report.json 을 썼다');
}
if (import.meta.url === `file://${process.argv[1]}`) main();
