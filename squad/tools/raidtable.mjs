/* 방어전 표 만들기(PLAN.md 3.5 · STORY.md 7.7 · 7.9) — node squad/tools/raidtable.mjs [--n 200] [--cycles 3] [--workers 4] [--dry] [--only 3:8,2:4]
   --only: 그 칸만 지금 표의 mul 둘레에서 다시 찾고 나머지 칸은 그대로 둔다(띠 밖으로 나온 칸 고치기)
   회차 c · 행렬 k마다 기본 수비대(guard.baseGuards — 그때까지의 직접 방어 보상을 수비대에 다 쓴 경우)로 판을 만들고,
   sloppy0.1 봇(대장 뭉치 Lv3 · 스킬 씀)의 승률이 목표(TARGET, 70~85%의 가운데)가 되는 위협 배수 mul을 로그 이분법으로 찾는다.
   결과는 assets/raidtable.js(손으로 고치지 않는다)와 화면 표(PR 설명용). 판은 같은 (c, k, 표)면 늘 같고, 봇의 시드만 바뀐다 */
import fs from 'node:fs';
import * as C from '../tests/archived-pre-e07/core.js';
import { baseGuards } from '../assets/guard.js';
import { RAID_TABLE } from '../assets/raidtable.js';
import { play, makePool, median } from './benchlib.mjs';
import { makeBot } from '../tests/bots.mjs';

export const TARGET = 0.78, BAND = [0.7, 0.85];
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

/* 워커 일감: 표 t로 행렬 (c, k)를 seeds[0]부터 count판 — { won, t[], bossT[], fin[] } */
export function raidRuns(t, c, k, seed0, count, bot = 'sloppy0.1', fixedFront = false, raw = false) {
  C.useRaid(t);
  const lv = C.buildRaid(k, c);
  const row = C.raidRow(c, k);
  const out = { won: 0, n: 0, t: [], bossT: [], left: [], arr: [], ...(raw ? { raw: [] } : {}) };
  for (let i = 0; i < count; i++) {
    const s = C.newRaid({ k, c, n: row.n, gun: row.gun, armor: row.armor, units: row.units, lead: { id: 'mungchi' }, fixedFront });
    const r = play(lv, makeBot(bot, seed0 + i), {}, { state: s, max: Math.ceil((lv.arenaZ / lv.speed + 60) / C.DT) });
    out.n++;
    if (r.won) { out.won++; out.t.push(r.t); out.bossT.push(r.bossT); out.left.push(r.fin / row.n); }
    if (r.arr >= 0) out.arr.push(r.arr / row.n);
    if (raw) out.raw.push({ seed: seed0 + i, won: r.won, t: r.t, bossT: r.bossT, arr: r.arr, fin: r.fin, cause: r.cause });
  }
  return out;
}

// Deterministic contiguous seed partitions, with no empty/negative jobs.
export function raidSeedChunks(seed0, n, workers) {
  if (!Number.isSafeInteger(seed0) || !Number.isSafeInteger(n) || n < 1 ||
      !Number.isSafeInteger(workers) || workers < 1 || !Number.isSafeInteger(seed0 + n - 1)) throw new Error('invalid seed/count/workers');
  const W = Math.min(n, workers), q = Math.floor(n / W), r = n % W;
  let seed = seed0;
  return Array.from({ length: W }, (_, i) => {
    const count = q + (i < r ? 1 : 0), part = { seed0: seed, count };
    seed += count; return part;
  });
}
export async function measure(pool, W, t, c, k, n, seed0, fixedFront = false, raw = false) {
  const parts = await Promise.all(raidSeedChunks(seed0, n, W).map(p =>
    pool.run({ kind: 'call', module: import.meta.url, fn: 'raidRuns', args: [t, c, k, p.seed0, p.count, 'sloppy0.1', fixedFront, raw] })));
  const o = { won: 0, n: 0, t: [], bossT: [], left: [], arr: [], ...(raw ? { raw: [] } : {}) };
  for (const p of parts) { o.won += p.won; o.n += p.n; for (const key of ['t', 'bossT', 'left', 'arr', ...(raw ? ['raw'] : [])]) o[key].push(...p[key]); }
  if (o.n !== n || (raw && (o.raw.length !== n || o.raw.some((r, i) => r.seed !== seed0 + i)))) throw new Error('incomplete/duplicate seed partition');
  o.win = o.won / o.n;
  return o;
}

export const FRONT_VERIFY_N = 400, FRONT_VERIFY_SEED = 777777, FRONT_EXPLORE_SEED = 889000;
export function frontSummary(m) {
  const len = m.t.length ? median(m.t) : null;
  return { n: m.n, won: m.won, win: m.win, medianSeconds: len,
    medianBossSeconds: m.bossT.length ? median(m.bossT) : null,
    medianArrival: m.arr.length ? median(m.arr) : null,
    medianSurvival: m.left.length ? median(m.left) : null,
    inBand: m.win >= BAND[0] && m.win <= BAND[1] && len !== null && len >= 30 && len <= 45 };
}
function frontCandidateTable(c, k, wave, boss) {
  const row = RAID_TABLE.rows[c]?.[k];
  if (!row) throw new Error('missing legacy comparison row ' + c + ':' + k);
  return { ...RAID_TABLE, rows: { ...RAID_TABLE.rows, [c]: { ...RAID_TABLE.rows[c], [k]: { ...row, front: { wave, boss } } } } };
}
// Read-only exploration; it never writes the runtime candidate or legacy table.
// Health rounding and boss interactions are not strictly monotone: bracket first,
// then check boss multipliers at nearby wave budgets. Only independent seeds can pass.
export async function calibrateFront(pool, W, c, k, n = 200) {
  let lo = 0.5, hi = 2.8;
  const trials = [], seen = new Set();
  const round = x => Math.round(x * 1000) / 1000;
  async function sample(wave, boss) {
    wave = round(wave); boss = round(boss);
    const key = wave + ':' + boss;
    if (seen.has(key)) return trials.find(x => x.wave === wave && x.boss === boss);
    seen.add(key);
    const m = await measure(pool, W, frontCandidateTable(c, k, wave, boss), c, k, n, FRONT_EXPLORE_SEED, true);
    const trial = { wave, boss, ...frontSummary(m) }; trials.push(trial); return trial;
  }
  const score = x => Math.abs(x.win - TARGET) + (x.medianSeconds === null ? 1 : Math.max(0, x.medianSeconds - 45, 30 - x.medianSeconds) / 10);
  const best = () => trials.slice().sort((a,b) => Number(b.inBand)-Number(a.inBand) || score(a)-score(b))[0];
  await sample(1, 1);
  for (let it = 0; it < 9; it++) {
    const m = await sample((lo + hi) / 2, 1);
    if (m.win > TARGET) lo = m.wave; else hi = m.wave;
    if (m.inBand && Math.abs(m.win - TARGET) <= .02) break;
  }
  if (!best().inBand || Math.abs(best().win - TARGET) > .02) {
    const ordered = trials.slice().sort((a,b) => score(a)-score(b));
    const above = ordered.find(x => x.win >= TARGET), below = ordered.find(x => x.win < TARGET);
    for (const x of [above, below].filter(Boolean)) {
      const b = x.medianSeconds > 45 && x.medianBossSeconds > 0 ?
        Math.max(.4, (x.medianBossSeconds - (x.medianSeconds - 43)) / x.medianBossSeconds) : 1;
      for (const m of [b * .8, b * .9, b, b * 1.1, b * 1.2, b * 1.35]) await sample(x.wave, m);
    }
  }
  return { c, k, kind: 'exploratory', seed0: FRONT_EXPLORE_SEED, n, candidate: best(), trials };
}
// An exploration report is evidence for a candidate, not a runtime balance table.
export function frontVerificationTable(report, cells, base = RAID_TABLE) {
  if (!report || report.kind !== 'exploratory' || !Number.isSafeInteger(report.seed0) ||
      !Number.isSafeInteger(report.n) || report.n < 1 || !Number.isSafeInteger(report.seed0 + report.n - 1) ||
      !(report.seed0 + report.n <= FRONT_VERIFY_SEED || report.seed0 >= FRONT_VERIFY_SEED + FRONT_VERIFY_N) ||
      !Array.isArray(report.rows)) throw new Error('invalid exploration report (seed range must be disjoint from verification)');
  const byCell = new Map();
  for (const row of report.rows) {
    const key = row.c + ':' + row.k;
    const x = row.candidate;
    if (byCell.has(key) || row.kind !== 'exploratory' || row.seed0 !== report.seed0 ||
        row.n !== report.n || !x || x.n !== report.n ||
        !Number.isFinite(x.wave) || x.wave <= 0 || !Number.isFinite(x.boss) || x.boss <= 0)
      throw new Error('invalid/duplicate exploration row ' + key);
    byCell.set(key, x);
  }
  const rows = { ...base.rows };
  for (const {c,k} of cells) {
    const key = c + ':' + k, x = byCell.get(key);
    if (!x || !base.rows[c]?.[k]) throw new Error('missing exploration row ' + key);
    // Recompute eligibility rather than trusting the report's inBand flag.
    if (!Number.isInteger(x.won) || x.won < 0 || x.won > x.n || x.win !== x.won / x.n ||
        x.win < BAND[0] || x.win > BAND[1] || !Number.isFinite(x.medianSeconds) ||
        x.medianSeconds < 30 || x.medianSeconds > 45) throw new Error('exploration outside target ' + key);
    rows[c] = { ...rows[c], [k]: { ...rows[c][k], front: { wave: x.wave, boss: x.boss } } };
  }
  return { ...base, rows };
}
// An explicit later report may replace a cell using a larger, disjoint exploration sample.
export function frontVerificationReports(reports, cells, base = RAID_TABLE) {
  if (!reports.length) throw new Error('missing exploration reports');
  const byCell = new Map();
  for (const report of reports) {
    frontVerificationTable(report, [], base); // validate each report's own seed/count contract
    for (const row of report.rows) byCell.set(row.c + ':' + row.k, report);
  }
  let table = base;
  for (const cell of cells) {
    const report = byCell.get(cell.c + ':' + cell.k);
    if (!report) throw new Error('missing exploration row ' + cell.c + ':' + cell.k);
    table = frontVerificationTable(report, [cell], table);
  }
  return table;
}
export function frontReport(rows, cells, n, calibrate, candidateFiles = []) {
  const fixed = rows.filter(x => x.fixedFront === true);
  const completed = cells.filter(({c,k}) => calibrate
    ? rows.some(x => x.c === c && x.k === k)
    : [false,true].every(f => rows.some(x => x.c === c && x.k === k && x.fixedFront === f))).length;
  const complete = completed === cells.length && rows.length === cells.length * (calibrate ? 1 : 2);
  return { kind: calibrate ? 'exploratory' : n === FRONT_VERIFY_N ? 'independent-seed-comparison' : 'partial-comparison',
    cells: cells.length, completedCells: completed, complete, n,
    seed0: calibrate ? FRONT_EXPLORE_SEED : FRONT_VERIFY_SEED,
    full: !calibrate && complete && cells.length === 36 && n === FRONT_VERIFY_N,
    candidateSource: candidateFiles.length ? 'exploration-report (offline only)' : 'runtime',
    ...(candidateFiles.length ? { candidateFiles } : {}),
    passedCells: calibrate ? null : fixed.filter(x => x.inBand).length,
    allSelectedPass: !calibrate && complete && n === FRONT_VERIFY_N && fixed.length === cells.length && fixed.every(x => x.inBand),
    rows };
}
function frontCells(cycles, only) {
  if (!Number.isInteger(cycles) || cycles < 1 || cycles > 3) throw new Error('front cycles must be 1..3');
  const cells = [];
  for (let c=1;c<=cycles;c++) for (let k=1;k<=C.RAID.n;k++) if (!only.size || only.has(c+':'+k)) cells.push({c,k});
  if (!cells.length || (only.size && only.size !== cells.length)) throw new Error('invalid --only front cell');
  return cells;
}
async function main() {
  if (process.argv.includes('--fixed-front') || process.argv.includes('--calibrate-front')) {
    const calibrate = process.argv.includes('--calibrate-front'), strict = process.argv.includes('--strict');
    const n = +arg('n', calibrate ? 200 : 20), cycles = +arg('cycles', 3), W = +arg('workers', 4);
    raidSeedChunks(FRONT_VERIFY_SEED, n, W);
    if (strict && (calibrate || n !== FRONT_VERIFY_N)) throw new Error('--strict requires independent --fixed-front --n 400');
    const only = new Set(String(arg('only', '')).split(',').filter(Boolean));
    const cells = frontCells(cycles, only);
    const candidatesPath = arg('front-candidates', '');
    if (process.argv.includes('--front-candidates') && (!candidatesPath || calibrate)) throw new Error('--front-candidates requires --fixed-front and an exploration JSON path');
    const candidateFiles = candidatesPath ? candidatesPath.split(',').filter(Boolean) : [];
    if (candidatesPath && !candidateFiles.length) throw new Error('empty candidate report list');
    const verificationTable = candidateFiles.length
      ? frontVerificationReports(candidateFiles.map(p => JSON.parse(fs.readFileSync(p, 'utf8'))), cells) : RAID_TABLE;
    const pool = makePool(Math.min(W, n)), report = [];
    const out = arg('out', '');
    const checkpoint = () => {
      const result = frontReport(report, cells, n, calibrate, candidateFiles);
      if (out) { fs.writeFileSync(out + '.tmp', JSON.stringify(result, null, 2)); fs.renameSync(out + '.tmp', out); }
      return result;
    };
    try {
      for (const {c,k} of cells) {
        if (calibrate) {
          const row = await calibrateFront(pool, W, c, k, n);
          report.push(row); checkpoint(); console.log(JSON.stringify(row)); continue;
        }
        for (const fixed of [false, true]) {
          const table = fixed ? verificationTable : RAID_TABLE;
          const m = await measure(pool, W, table, c, k, n, FRONT_VERIFY_SEED, fixed, true);
          C.useRaid(table);
          const row = { c, k, fixedFront: fixed, seed0: FRONT_VERIFY_SEED,
            ...(fixed ? { tuning: C.raidFrontTuning(c, k) } : {}), ...frontSummary(m) };
          report.push({ ...row, raw: m.raw });
          checkpoint();
          console.log(JSON.stringify(row));
        }
      }
    } finally { pool.close(); }
    const result = checkpoint();
    console.log(JSON.stringify({ ...result, rows: undefined }));
    if (strict && !result.allSelectedPass) process.exitCode = 1;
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
