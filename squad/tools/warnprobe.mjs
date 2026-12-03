/* 예고 공정성 셈(ENDGAME.md 67.2 · 71.16 · 85절 — 판을 갈라 보는 fairprobe.mjs와 따로, 셈만): 예고가 있는 길의 것마다 '예고를 본 뒤 비킬 수 있나'를 셈으로 본다 — 판을 고치지 않는다.
   P14(core.js moveTime 위): 예고 시간 ≥ moveTime(비킬 거리) + REACT_FAR, 옆 칸만 비키면 되는 것도 WARN_MIN 이상.
   비킬 거리 = 맞는 폭(그 규칙의 식 그대로) − 지금 어긋난 거리. 가장 나쁜 자리(한가운데 · 길 끝)에서, 병력 n마다(몸 반폭 hitHalf).
   비킬 자리가 길(±EDGE) 안에 없으면 '자리 없음'.
   node squad/tools/warnprobe.mjs [squadRoot=squad] */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const self = fileURLToPath(import.meta.url);
const root = path.resolve(process.argv[2] || path.join(path.dirname(self), '..'));
const C = await import(pathToFileURL(path.join(root, 'assets/core.js')).href);
const T = C.TRAP3;
C.buildSegment(1, 1, 100, 0, 0, { bk: true });   // 개편 판의 몸 상한(BUILD.narrow — RCAP)으로
/* 예고: warn초 · 맞는 폭(분대 중심이 이보다 가까우면 맞는다) — 그 규칙 함수의 식 */
export const HAZ = {
  rock: { name: '낙석', warn: () => T.rock.warn, w: (H) => T.rock.r + H },
  shell: { name: '대포 포탄', warn: () => T.cannon.T, w: (H) => T.cannon.r + H },
  spit: { name: '독침', warn: () => C.SPIT_T, w: (H) => C.SPIT_R + H },
  bossFire: { name: '보스 불 뿌리기', warn: () => T.bossFire.warn, w: (H) => T.bossFire.w / 2 + 0.6 * H },
  mole: { name: '땅굴 좀비 튀어나옴(들썩임만 보고)', warn: () => T.mole.warn, w: (H) => H + T.mole.r },
};
/* 한 예고: 분대 중심 x0, 예고 자리 hx에서 — 비킬 자리(길 안)까지 걸리는 초, 남는 초 */
export function fair(k, n, x0, hx) {
  const h = HAZ[k], R = C.radius(n), H = C.hitHalf(R), w = h.w(H);
  if (Math.abs(x0 - hx) >= w) return { ok: true, need: 0, t: 0, slack: h.warn() };
  const cands = [hx - w, hx + w].filter((x) => Math.abs(x) <= C.EDGE);
  if (!cands.length) return { ok: false, none: true, need: Infinity, t: Infinity, slack: -Infinity };
  const need = Math.min(...cands.map((x) => Math.abs(x - x0)));
  const t = C.moveTime(need) + C.REACT_FAR;
  const slack = h.warn() - Math.max(t, C.WARN_MIN);
  return { ok: slack >= 0, need, t, slack };
}
if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  const NS = [10, 100, 1000, 10000, 1e5, 1e6];
  for (const k of Object.keys(HAZ)) {
    const row = NS.map((n) => {
      const a = fair(k, n, 0, 0), b = fair(k, n, C.EDGE, C.EDGE), worst = a.slack < b.slack ? a : b;
      return `n ${n}: ${worst.none ? '자리 없음' : `${worst.need.toFixed(2)}m ${worst.t.toFixed(2)}초 남음 ${worst.slack >= 0 ? '+' : ''}${worst.slack.toFixed(2)}`}`;
    });
    console.log(`${HAZ[k].name}(예고 ${HAZ[k].warn()}초) — ${row.join(' · ')}`);
  }
}
