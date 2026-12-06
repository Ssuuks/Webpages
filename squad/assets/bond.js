/* 인연(STORY.md 10.2 · lore/CHARACTERS.md 9절 — 6a-E2) — DOM 없는 셈.
   - 점수는 합류한 순간부터 쌓인다(함께 출격 · 광장 방문 — 7-E2에서 모닥불 · 방어전 대장 · 8-E1에서 현장 의뢰).
   - 단계가 오르면 그 단계의 한 줄을 마을 알림으로 낸다. 과거를 드러내는 줄(need)은 그 장면을 본 뒤에 — 점수는 막지 않는다.
   - 광장 방문: 1회차 L2를 깬 뒤, 출격 하루마다 동료 1~2명이 마을 어딘가에 온다(날짜 시드 — 같은 날이면 늘 같다). 누르면 한 줄 + 점수.
   - 저장: bond { id: { p, s, t, q } }(store.fixBond). 판 규칙은 건드리지 않는다. */
import { VERSION, hash } from './core.js';
import { endedCycles, placedN } from './store.js';
import { townDay } from './town.js';
import { isSeen } from './chronicle.js';
import { joined } from './mates.js';
import { MATES, MATE_IDS } from './roster.js';
import { BOND_NAMES, BOND_LINES, PLAZA_LINES, PLAZA_SPOTS } from './story.js';

export const BOND = {
  need: [0, 10, 30, 60, 100],
  lead: 2, sup: 1,
  plaza: 1,
  plazaFrom: 2,
  plazaTwo: 4,
  lodge: { plaza: 2, lead: 4 },   // 동료 숙소 꾸미기가 이만큼 이상이면 광장 누르기 +1 · 함께 출격 대장 +1(7-E1) [초안]
  spotW: 2,   // 광장 방문 자리: 놓은 꾸미기 하나마다 무게 +2(기본 1 — 7-E1) [초안]
};

const emptyBond = () => ({ p: 0, s: 0, t: -1, q: 0 });
export function bondOf(d, id) {
  if (!joined(d, id)) return null;
  if (!d.bond || typeof d.bond !== 'object' || Array.isArray(d.bond)) d.bond = {};
  if (!d.bond[id] || typeof d.bond[id] !== 'object' || Array.isArray(d.bond[id])) d.bond[id] = emptyBond();
  return d.bond[id];
}
export function bondLv(d, id) {
  const m = bondOf(d, id);
  if (!m) return 0;
  return BOND.need.filter((need) => m.p >= need).length;
}
export function addBond(d, id, n) {
  const m = bondOf(d, id);
  if (!m) return null;
  const from = bondLv(d, id);
  const amount = Number.isFinite(+n) ? Math.floor(+n) : 0;
  if (amount > 0) m.p = Math.max(0, Math.floor(Number(m.p) || 0)) + amount;
  return { from, to: bondLv(d, id) };
}
export function lineOpen(d, ln) {
  if (!ln) return false;
  if (ln.need && !isSeen(d, ln.need)) return false;
  if (ln.mate && !joined(d, ln.mate)) return false;
  return true;
}
/* 이미 가진 점수로 아직 내지 못한 단계 한 줄씩 — 닫힌 줄 앞에서 그 동료만 멈춘다 */
export function syncBond(d, news = []) {
  let changed = false;
  for (const id of MATE_IDS) {
    const m = bondOf(d, id);
    if (!m) continue;
    const lv = bondLv(d, id);
    for (let next = Math.max(0, m.s | 0) + 1; next <= lv; next++) {
      const ln = BOND_LINES[id] && BOND_LINES[id][next - 1];
      if (!lineOpen(d, ln)) break;
      news.push({ k: 'bond', id, lv: next });
      m.s = next;
      changed = true;
    }
  }
  return changed;
}
export function sortieBond(d, lead, sup = []) {
  if (lead) addBond(d, lead, BOND.lead + (placedN(d, 'lodge') >= BOND.lodge.lead ? 1 : 0));
  const seen = new Set(lead ? [lead] : []);
  for (const id of Array.isArray(sup) ? sup : []) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    addBond(d, id, BOND.sup);
  }
}
export function plazaOpen(d) {
  return (d.maxL | 0) > BOND.plazaFrom || endedCycles(d) >= 1;
}
/* 7-E1 can later bias this stable place choice toward placed decorations. */
function spotOf(d, day, id) {
  const r = (hash(VERSION, 'spot', day, id) >>> 0) / 4294967296;
  const weights = PLAZA_SPOTS.map((s) => 1 + BOND.spotW * placedN(d, s));
  let pick = r * weights.reduce((a, n) => a + n, 0);
  for (let i = 0; i < PLAZA_SPOTS.length; i++) { if (pick < weights[i]) return PLAZA_SPOTS[i]; pick -= weights[i]; }
  return PLAZA_SPOTS[PLAZA_SPOTS.length - 1];
}
export function plazaInfo(d) {
  const day = townDay(d);
  const open = plazaOpen(d);
  if (!open) return { open, day, who: [] };
  const pool = MATE_IDS.filter((id) => joined(d, id));
  const count = Math.min(pool.length, pool.length >= BOND.plazaTwo ? 2 : 1);
  const who = [];
  for (let i = 0; i < count; i++) {
    const r = (hash(VERSION, 'plaza', day, i) >>> 0) / 4294967296;
    const index = Math.min(pool.length - 1, Math.floor(r * pool.length));
    const id = pool.splice(index, 1)[0];
    const lines = (PLAZA_LINES[id] || []).filter((ln) => lineOpen(d, ln));
    const line = lines.length ? lines[(hash(VERSION, 'pline', day, id) >>> 0) % lines.length].text : '';
    const m = bondOf(d, id);
    who.push({ id, spot: spotOf(d, day, id), line, tapped: m.t === day });
  }
  return { open, day, who };
}
export function tapPlaza(d, id) {
  const visitor = plazaInfo(d).who.find((x) => x.id === id);
  if (!visitor) return { ok: false, why: '오늘은 광장에 없어요' };
  const m = bondOf(d, id);
  if (visitor.tapped || m.t === townDay(d)) return { ok: false, why: '오늘은 벌써 이야기했어요' };
  const points = addBond(d, id, BOND.plaza + (placedN(d, 'lodge') >= BOND.lodge.plaza ? 1 : 0));
  m.t = townDay(d);
  return { ok: true, from: points.from, to: points.to, line: visitor.line };
}
export function bondInfo(d, id) {
  const m = bondOf(d, id);
  if (!m) return null;
  const lv = bondLv(d, id);
  return {
    id, lv, name: BOND_NAMES[lv], p: m.p,
    next: lv >= BOND.need.length ? null : BOND.need[lv],
    lines: (BOND_LINES[id] || []).slice(0, lv).filter((ln) => lineOpen(d, ln)).map((ln) => ln.text),
  };
}
export function newsText(n) {
  if (!n || n.k !== 'bond' || !MATES[n.id] || !BOND_NAMES[n.lv] || !BOND_LINES[n.id] || !BOND_LINES[n.id][n.lv - 1]) return '';
  return MATES[n.id].name + ' — ' + BOND_NAMES[n.lv] + ': ' + BOND_LINES[n.id][n.lv - 1].text;
}
