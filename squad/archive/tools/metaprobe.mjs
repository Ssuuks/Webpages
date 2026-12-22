/* 진행 단계별 측정(ENDGAME.md 66절): 강화 · 영웅 · 펫 · 최종 강화가 판을 얼마나 늘리나 — 잡은 보스 · 판 길이(분) · 5 · 10 · 20분을 넘긴 판 ·
   구간마다 보스를 잡은 때 · 구간 길이(보스전 포함). 판을 고치지 않는다.
   node squad/archive/tools/metaprobe.mjs [squadRoot=squad] [conf=c30p] [bot=sloppy0.1] [seeds=32] [maxSeg=50]
   conf: c10(강화 10 · 뭉치 Lv5 — 1회차 끝) · c20(강화 20 · Lv7 — 2회차) · c30h5 · c30(강화 30 · Lv9) · c30b(보리 Lv9) · c30p(펫 셋 Lv10) · c30pf10 · c30pf20(최종 강화 화력 · 방호 +N).
   카드 think · 다 연 판(3단계 + 화염병) · 탄 일곱 · 시드 77 + 13i(bldprobe · arcprobe와 같은 판) · 판 40분까지.
   SET='ENDLESS.fire=20,BUILD.earlyK=0'처럼 roster.js 표(BUILD · COMBOS …)나 core.js 표(ENDLESS · DENSE …) 값을 바꿔 본다. TAG는 줄 앞에 붙는 이름 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const self = fileURLToPath(import.meta.url);
const PETS3 = [{ id: 'fox', lv: 10 }, { id: 'cat', lv: 10 }, { id: 'sprite', lv: 10 }];
const CONF = {
  c10: { fire: 10, start: 20, hero: { id: 'mungchi', lv: 5 } },
  c20: { fire: 20, start: 40, hero: { id: 'mungchi', lv: 7 } },
  c20p: { fire: 20, start: 40, hero: { id: 'mungchi', lv: 7 }, pets: [{ id: 'fox', lv: 5 }] },   // 70.6 2회차(펫 하나)
  c30h5: { fire: 30, start: 60, hero: { id: 'mungchi', lv: 5 } },
  c30: { fire: 30, start: 60, hero: { id: 'mungchi', lv: 9 } },
  c30b: { fire: 30, start: 60, hero: { id: 'bori', lv: 9 } },
  c30p: { fire: 30, start: 60, hero: { id: 'mungchi', lv: 9 }, pets: PETS3 },
  c30pf10: { fire: 30, start: 60, hero: { id: 'mungchi', lv: 9 }, pets: PETS3, fin: { fire: 10, def: 10 } },
  c30pf20: { fire: 30, start: 60, hero: { id: 'mungchi', lv: 9 }, pets: PETS3, fin: { fire: 20, def: 20 } },
};
if (isMainThread) {
  const root = path.resolve(process.argv[2] || path.join(path.dirname(self), '../..'));
  const conf = process.argv[3] || 'c30p', bot = process.argv[4] || 'sloppy0.1';
  const seeds = +(process.argv[5] || 32), maxSeg = +(process.argv[6] || 50);
  if (!CONF[conf]) { console.error(`conf: ${Object.keys(CONF).join(' | ')}`); process.exit(1); }
  const N = Math.min(4, os.cpus().length);
  const jobs = Array.from({ length: seeds }, (_, i) => i);
  const res = [];
  await Promise.all(Array.from({ length: N }, async () => {
    while (jobs.length) {
      const i = jobs.shift();
      res.push(await new Promise((ok, no) => { const w = new Worker(self, { workerData: { root, i, maxSeg, conf, bot } }); w.on('message', ok); w.on('error', no); }));
    }
  }));
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(p * (b.length - 1) + 0.5))] : NaN; };
  const bs = res.map((r) => r.bosses), mins = res.map((r) => r.mins);
  const reach = (m) => res.filter((r) => r.mins >= m).length;
  const segAt = (k) => { const v = res.map((r) => r.kill[k - 1]).filter((x) => x != null); return v.length ? `${q(v, 0.5).toFixed(1)}분(${v.length})` : '-'; };
  const segLen = (a, b) => { const v = []; for (const r of res) for (let k = a; k <= b; k++) { const t1 = r.kill[k - 1], t0 = k === 1 ? 0 : r.kill[k - 2]; if (t1 != null && t0 != null) v.push((t1 - t0) * 60); } return v.length ? mean(v).toFixed(0) + '초' : '-'; };
  const causes = {};
  for (const r of res) causes[r.cause] = (causes[r.cause] || 0) + 1;
  console.log(`${process.env.TAG ? process.env.TAG + ' ' : ''}${conf} ${bot} n=${res.length}: 보스 평균 ${mean(bs).toFixed(1)} · 중앙 ${q(bs, 0.5)} · 25~75% ${q(bs, 0.25)}~${q(bs, 0.75)} · ${Math.min(...bs)}~${Math.max(...bs)} | 판 길이 평균 ${mean(mins).toFixed(1)}분 · 중앙 ${q(mins, 0.5).toFixed(1)} | 5분 넘김 ${reach(5)} · 10분 ${reach(10)} · 20분 ${reach(20)} / ${res.length}`);
  // 74절: 보스전 결과(bossClear가 있는 판만) — 구간대마다 보스전 수 · 완벽(한 명도 안 잃음) · 아슬아슬 · 보스전 초(중앙) · 보스전에 잃은 몫(들어선 병력 대비, 중앙)
  const clears = res.flatMap((r) => r.clears || []);
  const band = (a, b) => { const v = clears.filter((c) => c[0] >= a && c[0] <= b); if (!v.length) return `${a}~${b < 99 ? b : ''} -`; const pc = (f) => Math.round((100 * v.filter(f).length) / v.length); return `${a}~${b < 99 ? b : ''} ${v.length}번 완벽 ${pc((c) => c[1])}% · 아슬 ${pc((c) => c[2])}%(붙음 ${pc((c) => c[5])} · 1/3 아래 ${pc((c) => c[4] > 2 / 3)}) · ${q(v.map((c) => c[3]), 0.5).toFixed(1)}초 · 잃음 중앙 ${Math.round(100 * q(v.map((c) => c[4]), 0.5))} · 위 10% ${Math.round(100 * q(v.map((c) => c[4]), 0.9))}%`; };
  const clearLine = clears.length ? `\n   보스전 결과: ${[[1, 6], [7, 12], [13, 18], [19, 24], [25, 99]].map(([a, b]) => band(a, b)).join(' | ')}` : '';
  console.log(`   보스를 잡은 때(중앙): 3구간 ${segAt(3)} · 6 ${segAt(6)} · 12 ${segAt(12)} · 18 ${segAt(18)} · 24 ${segAt(24)} · 30 ${segAt(30)} | 구간 길이 1~6 ${segLen(1, 6)} · 7~12 ${segLen(7, 12)} · 13~18 ${segLen(13, 18)} · 19~24 ${segLen(19, 24)} · 25~ ${segLen(25, 50)} | 끝(보스전 · 달리기 · 50구간/40분) ${JSON.stringify(causes)}${clearLine}`);
} else {
  const { root, i, maxSeg, conf, bot } = workerData;
  const C = await import(pathToFileURL(path.join(root, 'assets/core.js')).href);
  const R = await import(pathToFileURL(path.join(root, 'assets/roster.js')).href);
  const T = await import(pathToFileURL(path.join(root, 'tools/endless.mjs')).href);
  const { makeBot } = await import(pathToFileURL(path.join(root, 'tests/bots.mjs')).href);
  for (const kv of (process.env.SET || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); const ps = k.split('.'); let o = R[ps[0]] !== undefined ? R : C; for (const x of ps.slice(0, -1)) o = o[x]; o[ps[ps.length - 1]] = Number(v); }
  const K = CONF[conf];
  const s = C.newEndless({ seed: 77 + i * 13, start: C.START_N + K.start, fire: K.fire, hero: K.hero, pets: K.pets, fin: K.fin, unl: 3, ammoOpen: R.AMMO_IDS2, relicsOpen: R.RELIC_IDS.slice(), flame: true, build: 2 });
  const pol = makeBot(bot, 1000 + i, { skill: true });
  const pick = T.makePicker('think', 2000 + i);
  const kill = [], clears = [];
  let ticks = 0, b0 = 0;
  while (s.phase !== 'lost' && s.endless.bosses < maxSeg && ticks < 60 * 60 * 40) {
    const of = C.offerOf(s);
    if (of) { const j = pick(s, of, pol); if (!C.pickCard(s, j)) break; continue; }
    C.step(s, pol(s)); ticks++;
    if (s.endless.bosses > b0) { b0 = s.endless.bosses; kill[b0 - 1] = s.t / 60; }
    for (const e of s.ev) if (e.t === 'bossClear') clears.push([e.seg, e.perfect ? 1 : 0, e.close ? 1 : 0, e.secs, e.n0 > 0 ? e.lost / e.n0 : 0, e.touch ? 1 : 0]);
  }
  parentPort.postMessage({ bosses: s.endless.bosses, mins: s.t / 60, kill, clears, cause: s.phase === 'lost' ? (s.boss ? 'boss' : 'run') : 'max' });
}
