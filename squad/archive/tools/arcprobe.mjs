/* 빌드 흐름 측정(ENDGAME.md 65절): 한 판 안에서 빌드가 언제 서는가 — 고른 카드 · 처음 Lv3 · Lv5(진화) · Lv6 · Lv10(2차 진화)에 닿은 구간 ·
   시너지가 처음 켜진 구간 · 끝의 시너지 · 1초 창의 처치 수(10마리 넘게 · 30마리 넘게 — 구간대별) · 피해 출처 몫 · 판 길이(분).
   node squad/archive/tools/arcprobe.mjs [squadRoot=squad] [seeds=32] [maxSeg=50] [picker=think] [bot=sloppy0.1]
   조건은 bldprobe와 같다: 강화 30 · 뭉치 Lv5 · 다 연 판(3단계 + 화염병) · 탄 일곱 · 시드 77 + 13i. SET='BUILD.evo=3'처럼 roster.js 표 값을 바꿔 본다.
   레벨은 총 Lv · 탄 효과 · 특수병(떠난 특수병 포함) 가운데 가장 높은 것 — 진화 문턱을 옮기는 안(65.4)을 같은 판으로 어림할 때 Lv3 · Lv6 줄을 본다 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const self = fileURLToPath(import.meta.url);
if (isMainThread) {
  const root = path.resolve(process.argv[2] || path.join(path.dirname(self), '../..'));
  const seeds = +(process.argv[3] || 32), maxSeg = +(process.argv[4] || 50), picker = process.argv[5] || 'think', bot = process.argv[6] || 'sloppy0.1';
  const N = Math.min(4, os.cpus().length);
  const jobs = Array.from({ length: seeds }, (_, i) => i);
  const res = [];
  await Promise.all(Array.from({ length: N }, async () => {
    while (jobs.length) {
      const i = jobs.shift();
      res.push(await new Promise((ok, no) => { const w = new Worker(self, { workerData: { root, i, maxSeg, picker, bot } }); w.on('message', ok); w.on('error', no); }));
    }
  }));
  res.sort((a, b) => a.i - b.i);
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[(b.length - 1) >> 1] : NaN; };
  const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '-');
  const at = (k) => { const v = res.map((r) => r.first[k]).filter((x) => x != null); return `${v.length}/${res.length} 판 · 구간 중앙 ${med(v)}`; };
  const bs = res.map((r) => r.bosses);
  console.log(`${picker} · ${bot} n=${res.length}: 잡은 보스 평균 ${f1(mean(bs))} · 중앙 ${med(bs)} · ${Math.min(...bs)}~${Math.max(...bs)} · 판 길이 평균 ${f1(mean(res.map((r) => r.mins)))}분`);
  const kinds = res.reduce((a, r) => { for (const [k, v] of Object.entries(r.kinds)) a[k] = (a[k] || 0) + v; return a; }, {});
  console.log(`  고른 카드 판마다 ${f1(mean(res.map((r) => r.picks)))}장 · 유물 ${f1(mean(res.map((r) => r.relics)))} · 종류(합) ${JSON.stringify(kinds)} · 희귀 ${res.reduce((a, r) => a + r.rare, 0)} · 전설 ${res.reduce((a, r) => a + r.legend, 0)}(전설을 고른 판 ${res.filter((r) => r.legend > 0).length})`);
  console.log(`  처음 닿은 레벨: Lv3 ${at(3)} · Lv5(진화) ${at(5)} · Lv6 ${at(6)} · Lv10(2차 진화) ${at(10)}`);
  console.log(`  끝날 때 레벨 넘은 것(판마다): Lv3+ ${f1(mean(res.map((r) => r.end[3])))} · Lv5+ ${f1(mean(res.map((r) => r.end[5])))} · Lv6+ ${f1(mean(res.map((r) => r.end[6])))} · Lv10+ ${f1(mean(res.map((r) => r.end[10])))}`);
  const cb = res.map((r) => r.firstCombo).filter((x) => x != null);
  const ids = res.reduce((a, r) => { for (const id of r.comboIds) a[id] = (a[id] || 0) + 1; return a; }, {});
  console.log(`  시너지: 켜진 판 ${cb.length}/${res.length} · 처음 켜진 구간 중앙 ${med(cb)} · 끝날 때 판마다 ${f1(mean(res.map((r) => r.combosEnd)))} · ${JSON.stringify(ids)}`);
  const bands = {};
  for (const r of res) for (const [b, v] of Object.entries(r.burst)) { const B = bands[b] || (bands[b] = { k10: 0, k30: 0, max: 0, runs: 0 }); B.k10 += v.k10; B.k30 += v.k30; B.max = Math.max(B.max, v.max); B.runs++; }
  console.log('  1초 처치(구간대: 든 판 · 10마리 넘은 초/판 · 30마리 넘은 초/판 · 가장 큰 1초):');
  for (const [b, B] of Object.entries(bands)) console.log(`    ${b}: ${B.runs} · ${(B.k10 / B.runs).toFixed(1)} · ${(B.k30 / B.runs).toFixed(1)} · ${B.max}`);
  const dm = res.reduce((a, r) => { for (const [k, v] of Object.entries(r.dmg)) a[k] = (a[k] || 0) + v; return a; }, {});
  const tot = Object.values(dm).reduce((a, b) => a + b, 0) || 1;
  console.log('  피해 몫:', Object.entries(dm).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${(100 * v / tot).toFixed(1)}%`).join(' · '));
  const dd = {};
  for (const r of res) { const b = r.bosses < 3 ? '0~2' : r.bosses < 6 ? '3~5' : r.bosses < 12 ? '6~11' : r.bosses < 18 ? '12~17' : '18~'; dd[b] = (dd[b] || 0) + 1; }
  console.log('  끝난 곳(잡은 보스):', JSON.stringify(dd));
} else {
  const { root, i, maxSeg, picker, bot } = workerData;
  const C = await import(pathToFileURL(path.join(root, 'assets/core.js')).href);
  const R = await import(pathToFileURL(path.join(root, 'assets/roster.js')).href);
  const T = await import(pathToFileURL(path.join(root, 'tools/endless.mjs')).href);
  const { makeBot } = await import(pathToFileURL(path.join(root, 'tests/bots.mjs')).href);
  for (const kv of (process.env.SET || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); const ps = k.split('.'); let o = R; for (const x of ps.slice(0, -1)) o = o[x]; o[ps[ps.length - 1]] = Number(v); }
  const s = C.newEndless({ seed: 77 + i * 13, start: C.START_N + 60, fire: 30, hero: { id: 'mungchi', lv: 5 }, unl: 3, ammoOpen: R.AMMO_IDS2, relicsOpen: R.RELIC_IDS.slice(), flame: true, build: 2 });
  const pol = makeBot(bot, 1000 + i, { skill: true });
  const pick = T.makePicker(picker, 2000 + i);
  const LV = [3, 5, 6, 10];
  const out = { i, picks: 0, relics: 0, kinds: {}, rare: 0, legend: 0, first: {}, end: {}, firstCombo: null, combosEnd: 0, comboIds: [], burst: {}, dmg: {}, mins: 0, bosses: 0 };
  const lvs = () => {
    const a = Object.values(s.endless.fx || {}).map((v) => v | 0);
    for (const m of s.squad.sp) a.push(m.lv || 1);
    for (const m of (s.endless.bld && s.endless.bld.down) || []) a.push(m.lv || 1);
    const G = C.gunOf(s);
    if (G) a.push(G.lv);
    return a;
  };
  const look = () => {
    const mx = Math.max(0, ...lvs());
    for (const l of LV) if (out.first[l] == null && mx >= l) out.first[l] = s.endless.seg;
    if (out.firstCombo == null && C.combosOn(s).length) out.firstCombo = s.endless.seg;   // pickCard가 낸 'combo' 이벤트는 다음 step이 지우므로 상태로 본다
  };
  const band = () => { const k = s.endless.seg; return k <= 3 ? '1~3' : k <= 6 ? '4~6' : k <= 12 ? '7~12' : k <= 18 ? '13~18' : '19~'; };
  let ticks = 0, win = 0, winT = 0;
  while (s.phase !== 'lost' && s.endless.bosses < maxSeg && ticks < 60 * 60 * 40) {
    const of = C.offerOf(s);
    if (of) {
      const j = pick(s, of, pol);
      const c = of[j];
      if (c) {
        out.kinds[c.k] = (out.kinds[c.k] || 0) + 1;
        if (c.k === 'relic') out.relics++; else out.picks++;
        if (c.n === 2 && c.k !== 'gun') out.rare++;
        if (c.n === 3 && c.k !== 'gun') out.legend++;
      }
      if (!C.pickCard(s, j)) break;
      look();
      continue;
    }
    C.step(s, pol(s)); ticks++;
    for (const e of s.ev) if (e.t === 'kill') win++;
    if (++winT >= 60) {
      const b = out.burst[band()] || (out.burst[band()] = { k10: 0, k30: 0, max: 0 });
      if (win >= 10) b.k10++;
      if (win >= 30) b.k30++;
      b.max = Math.max(b.max, win);
      win = 0; winT = 0;
      look();   // 철창 · 탄종 상자로 오른 레벨 · 켜진 시너지
    }
  }
  out.bosses = s.endless.bosses;
  out.mins = s.t / 60;
  const on = C.combosOn(s);
  out.combosEnd = on.length; out.comboIds = on;
  const L = lvs();
  for (const l of LV) out.end[l] = L.filter((x) => x >= l).length;
  out.dmg = { ...(s.stats.dmg || {}) };
  parentPort.postMessage(out);
}
