/* 회차 표 만들기: node squad/tools/cyctable.mjs [--cycles 2,3,4] [--max 60] [--workers 4]
   2회차부터의 L1~max를 그 회차의 기대 강화(core.expectAt(L, c) = 1회차 EXPECT + 10·(c−1)단계, 영웅 +2·(c−1)레벨 — 최종 상한 30단계 · Lv9에서 멈춘다)로
   보정해 assets/cyctable.js에 적는다. 4회차 표는 4회차부터 모든 회차가 쓴다(core.CYC_TOP — 기대 강화 · 배치 · 대왕 패턴 순서가 회차마다 같다).
   배치는 2 · 3회차는 1회차 표(caltable.js)의 것, 4회차는 3회차 표의 것을 먼저 본다(core.cycKeep — 같은 회에 3회차도 만들면 새 3회차의 것).
   1회차 표(caltable.js)나 규칙(SIM)을 바꾸면 다시 돌린다 — tests/endgame.mjs가 표와 실제 보정이 같은지 표본으로 확인한다. 4코어에서 회차마다 8~9분
   (72절부터 회차 표에도 벽 검사 · 사람 기준 병력 — core.calibrate). --cycles에 없는 회차는 지금 표의 것을 그대로 둔다(같은 SIM일 때) */
import fs from 'node:fs';
import os from 'node:os';
import { C, makePool, cliArgs } from './benchlib.mjs';
import { CYC as OLD } from '../assets/cyctable.js';

/* 워커 일감: 회차 c의 레벨 L을 표 없이 보정 */
export function calCycle(L, c, keep = C.cycKeep(L, c)) {
  const lv = C.calibrateLevel(L, C.CAL_TRIES, keep, c, false);
  const out = { failed: !!lv.failed };
  for (const f of C.CAL_FIELDS) out[f] = lv[f];
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const o = cliArgs(process.argv.slice(2), { cycles: '2,3,4', max: 60, workers: Math.min(4, os.availableParallelism ? os.availableParallelism() : os.cpus().length) });
  const cycles = String(o.cycles).split(',').map(Number).filter((c) => c >= 2);
  const MAX = +o.max;
  const pool = makePool(+o.workers);
  const T0 = performance.now();
  try {
    const out = {};
    for (const c of cycles) {
      const t = performance.now();
      const levels = {};
      const keep = (L) => (c > 3 && out[3] ? out[3][L].attempt : C.cycKeep(L, c));
      await Promise.all(Array.from({ length: MAX }, (_, i) => MAX - i).map((L) => pool.run({ kind: 'call', module: import.meta.url, fn: 'calCycle', args: [L, c, keep(L)] }).then((r) => { levels[L] = r; })));
      const failed = Object.keys(levels).filter((L) => levels[L].failed);
      const moved = Object.keys(levels).filter((L) => levels[L].attempt !== keep(+L));
      console.log(`${c}회차: L1~${MAX} — 보정 실패 ${failed.length ? failed.join(',') : '없음'}, ${c > 3 ? '3' : '1'}회차와 다른 배치 ${moved.length ? moved.map((L) => 'L' + L).join(',') : '없음'}, 배치 검사 못 넘음 ${Object.keys(levels).filter((L) => levels[L].qa === false).map((L) => 'L' + L).join(',') || '없음'} (${((performance.now() - t) / 1000).toFixed(0)}초)`);
      out[c] = levels;
    }
    // --cycles에 없는 회차는 지금 표의 것을 그대로 둔다(같은 SIM일 때 — 한 회차만 다시 만들 때)
    const all = [...new Set([...cycles, ...(OLD && OLD.sim === C.SIM ? Object.keys(OLD.cycles).map(Number) : [])])].sort((a, b) => a - b);
    for (const c of all) if (!out[c]) out[c] = OLD.cycles[c].levels;
    const body = all.map((c) => `    ${c}: { levels: {\n${Object.keys(out[c]).map(Number).sort((a, b) => a - b).map((L) => `      ${L}: ${JSON.stringify(Object.fromEntries(C.CAL_FIELDS.map((f) => [f, out[c][L][f]])))},`).join('\n')}\n    } },`).join('\n');
    fs.writeFileSync(new URL('../assets/cyctable.js', import.meta.url), `/* 회차 표 — node squad/tools/cyctable.mjs 로 만든다(손으로 고치지 않는다).
   cycles[c].levels = 회차 c의 L1~${MAX} 보정 결과(1회차 표 caltable.js와 같은 칸) — 4회차 표는 4회차부터 모든 회차가 쓴다(core.CYC_TOP).
   SIM이 다르면 쓰지 않고 그 자리에서 보정한다. */
export const CYC = {
  sim: ${C.SIM},
  cycles: {
${body}
  },
};
`);
    console.log(`회차 ${cycles.join('·')}${all.length > cycles.length ? `(그대로: ${all.filter((c) => !cycles.includes(c)).join('·')})` : ''} → assets/cyctable.js (${((performance.now() - T0) / 1000).toFixed(0)}초)`);
  } finally { pool.close(); }
}
