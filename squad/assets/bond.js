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
import { BOND_NAMES, BOND_LINES, BOND_MEET, PLAZA_LINES, PLAZA_SPOTS, CAMP_LINES, PAIR_LINES, WIN_LINES, SHOUT_LINES } from './story.js';

export const BOND = {
  need: [0, 40, 120, 240, 400],   // 많이 쓰고 많이 대화해야 오른다(2026-12-23 사용자 결정 — 앞서 0/10/30/60/100)
  lead: 2, sup: 1,
  plaza: 2,
  plazaFrom: 2,
  plazaTwo: 4,
  lodge: { plaza: 2, lead: 4 },   // 동료 숙소 꾸미기가 이만큼 이상이면 광장 누르기 +1 · 함께 출격 대장 +1(7-E1) [초안]
  spotW: 2,   // 광장 방문 자리: 놓은 꾸미기 하나마다 무게 +2(기본 1 — 7-E1) [초안]
  campFrom: 10,        // 모닥불: 1회차 1장(L10)을 깬 뒤(maxL > 10) — 1회차를 끝냈으면 늘 열림
  campEvery: 5,        // 출격 5번마다 한 번(답하기 전까지 남아 있다 — 출격을 막지 않는다)
  camp: [4, 8],        // 답: [작게, 크게] 오르는 점수
  raid: 2,             // 방어전을 대장으로 막았다
};

/** 인연을 쌓을 수 있는 동료인지 본다(합류했거나, 합류 전이라도 마을에 정착한 동료). */
export const bonding = (d, id) => joined(d, id) || !!(Object.hasOwn(BOND_MEET, id) && isSeen(d, BOND_MEET[id]));
const emptyBond = () => ({ p: 0, s: 0, t: -1, q: 0 });
export function bondOf(d, id) {
  if (!bonding(d, id)) return null;
  if (!d.bond || typeof d.bond !== 'object' || Array.isArray(d.bond)) d.bond = {};
  if (!d.bond[id] || typeof d.bond[id] !== 'object' || Array.isArray(d.bond[id])) d.bond[id] = emptyBond();
  return d.bond[id];
}
/* 읽기 전용: 저장을 바꾸지 않는다(없으면 빈 값). 아직 인연을 쌓을 수 없는 동료는 null */
export function peekBond(d, id) {
  if (!bonding(d, id)) return null;
  const bonds = d.bond && typeof d.bond === 'object' && !Array.isArray(d.bond) ? d.bond : null;
  const m = bonds && bonds[id];
  return m && typeof m === 'object' && !Array.isArray(m) ? m : emptyBond();
}
/** 동료의 인연 단계(점수로 셈). 한 번 알린 단계보다 낮아지지 않는다. */
export function bondLv(d, id) {
  const m = peekBond(d, id);
  if (!m) return 0;
  // 이미 열린 단계(s)는 문턱이 올라도 닫히지 않는다
  return Math.max(m.s | 0, BOND.need.filter((need) => m.p >= need).length);
}
/** 인연 점수를 더하고 더하기 전후 단계를 돌려준다. */
export function addBond(d, id, n) {
  const m = bondOf(d, id);
  if (!m) return null;
  const from = bondLv(d, id);
  const amount = Number.isFinite(+n) ? Math.floor(+n) : 0;
  if (amount > 0) m.p = Math.max(0, Math.floor(Number(m.p) || 0)) + amount;
  return { from, to: bondLv(d, id) };
}
/** 이야기 줄의 조건(본 장면 · 합류한 동료)을 채웠는지 본다. */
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
/** 출격한 대장과 지원 동료에게 인연 점수를 준다. */
export function sortieBond(d, lead, sup = []) {
  if (lead) addBond(d, lead, bondGains(d).lead);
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
/** 오늘 모닥불 앞에 나온 동료와 이미 이야기했는지를 셈한다. */
export function plazaInfo(d) {
  const day = townDay(d);
  const open = plazaOpen(d);
  if (!open) return { open, day, who: [] };
  const pool = MATE_IDS.filter((id) => bonding(d, id));
  const count = Math.min(pool.length, pool.length >= BOND.plazaTwo ? 2 : 1);
  const who = [];
  for (let i = 0; i < count; i++) {
    const r = (hash(VERSION, 'plaza', day, i) >>> 0) / 4294967296;
    const index = Math.min(pool.length - 1, Math.floor(r * pool.length));
    const id = pool.splice(index, 1)[0];
    const lines = (PLAZA_LINES[id] || []).filter((ln) => lineOpen(d, ln));
    const line = lines.length ? lines[(hash(VERSION, 'pline', day, id) >>> 0) % lines.length].text : '';
    const m = peekBond(d, id);
    who.push({ id, spot: spotOf(d, day, id), line, tapped: m.t === day });
  }
  return { open, day, who };
}
export function campOpen(d) { return (d.maxL | 0) > BOND.campFrom || endedCycles(d) >= 1; }
/* 첫 모닥불은 해금 시점에서 5회 출격 뒤. 이후에는 answerCamp이 저장한 마지막 답 날짜를 쓴다.
   이미 열린 옛 저장은 부팅 때 현재 날짜부터 새 주기를 시작한다. */
export function initCamp(d) {
  if (!campOpen(d)) return false;
  if (!d.town || typeof d.town !== 'object' || Array.isArray(d.town)) d.town = { day: 0 };
  const last = Number(d.town.camp);
  if (Number.isFinite(last) && last >= 0) return false;
  d.town.camp = townDay(d);
  return true;
}
export function campWho(d) {
  const pool = MATE_IDS.filter((id) => {
    if (!joined(d, id)) return false;
    const m = peekBond(d, id), line = CAMP_LINES[id] && CAMP_LINES[id][m.q | 0];
    return !!line && lineOpen(d, line);
  });
  if (!pool.length) return '';
  const q = Math.min(...pool.map((id) => peekBond(d, id).q | 0));
  const first = pool.filter((id) => (peekBond(d, id).q | 0) === q);
  return first[(hash(VERSION, 'camp', townDay(d)) >>> 0) % first.length] || '';
}
/** 모닥불 특별 대화의 차례 · 남은 날 · 질문을 셈한다. */
export function campInfo(d) {
  const open = campOpen(d), day = townDay(d);
  const raw = Number((d.town || {}).camp);
  const last = Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : day;
  const left = open ? Math.max(0, BOND.campEvery - (day - last)) : 0;
  const id = open && left === 0 ? campWho(d) : '';
  const line = id && CAMP_LINES[id] && CAMP_LINES[id][peekBond(d, id).q | 0];
  const due = !!(open && left === 0 && id && line);
  return { open, due, id: due ? id : '', q: due ? line.q : '', a: due ? line.a.map((x) => x[0]) : [], left };
}
/** 모닥불 질문의 답을 받아 인연 점수를 주고 다음 차례로 넘긴다. */
export function answerCamp(d, i) {
  const info = campInfo(d);
  if (!info.due) return { ok: false, why: '아직 모닥불을 피울 때가 아니에요' };
  if (i !== 0 && i !== 1) return { ok: false, why: '' };
  const id = info.id, m = bondOf(d, id), line = CAMP_LINES[id][m.q | 0];
  const big = i === line.big;
  const gain = BOND.camp[big ? 1 : 0];
  const points = addBond(d, id, gain);
  m.q = (m.q | 0) + 1;
  if (!d.town || typeof d.town !== 'object' || Array.isArray(d.town)) d.town = { day: 0 };
  d.town.camp = townDay(d);
  return { ok: true, id, reply: line.a[i][1], big, from: points.from, to: points.to, gain };
}
/** 함께 있는 두 동료가 나눌 대사를 고른다(둘 다 인연 3단계부터). */
export function pairLine(d, ids) {
  const roster = Array.isArray(ids) ? ids : [];
  for (const pair of PAIR_LINES) if (pair.ids.every((id) => roster.includes(id) && peekBond(d, id)?.s >= 3)) return pair;
  return null;
}
/** 이긴 판의 결과 화면에 나올 대장의 한 줄(인연 4단계부터). */
export function winLine(d, id) { return (peekBond(d, id)?.s | 0) >= 4 ? WIN_LINES[id] || '' : ''; }
/** 스킬을 쓸 때 대장이 외치는 말(인연 5단계부터). */
export function shoutOf(d, id) { return (peekBond(d, id)?.s | 0) >= 5 ? SHOUT_LINES[id] || '' : ''; }
/** 방어전을 이끈 대장에게 인연 점수를 준다. */
export function raidBond(d, lead) { if (lead) return addBond(d, lead, BOND.raid); return null; }
/** 모닥불에 나온 동료와 이야기해 하루 한 번 인연 점수를 준다. */
export function tapPlaza(d, id) {
  const visitor = plazaInfo(d).who.find((x) => x.id === id);
  if (!visitor) return { ok: false, why: '오늘은 광장에 없어요' };
  const m = bondOf(d, id);
  if (visitor.tapped || m.t === townDay(d)) return { ok: false, why: '오늘은 벌써 이야기했어요' };
  const gain = bondGains(d).talk;
  const points = addBond(d, id, gain);
  m.t = townDay(d);
  return { ok: true, from: points.from, to: points.to, line: visitor.line, gain };
}
/* 지금 인연을 올리는 길과 점수. 아직 안 열린 길은 0(지원) · null(모닥불) */
export function bondGains(d) {
  return {
    lead: BOND.lead + (placedN(d, 'lodge') >= BOND.lodge.lead ? 1 : 0),
    sup: endedCycles(d) >= 1 ? BOND.sup : 0,
    talk: BOND.plaza + (placedN(d, 'lodge') >= BOND.lodge.plaza ? 1 : 0),
    camp: campOpen(d) ? BOND.camp : null,
  };
}
/** 동료 화면에 보일 인연 단계 · 다음 점수 · 막힌 이유를 모은다. */
export function bondInfo(d, id) {
  const m = peekBond(d, id);
  if (!m) return null;
  const lv = Math.max(0, m.s | 0), score = bondLv(d, id);
  const wait = score > lv ? (BOND_LINES[id] && BOND_LINES[id][lv] && BOND_LINES[id][lv].need) || '' : '';
  return {
    id, lv, name: BOND_NAMES[lv], p: m.p,
    next: lv >= BOND.need.length ? null : BOND.need[lv],
    ready: score > lv,
    wait,
    gains: joined(d, id) ? bondGains(d) : { ...bondGains(d), lead: 0, sup: 0, camp: null },   // 합류 전에는 대화로만 쌓는다
    perks: { deco: score >= 2 ? `mate_${id}` : '', pair: lv >= 3, win: lv >= 4, shout: lv >= 5 },
    lines: (BOND_LINES[id] || []).slice(0, lv).map((ln) => ln.text),
  };
}
/** 인연 알림 한 줄의 글. */
export function newsText(n) {
  if (!n || n.k !== 'bond' || !MATES[n.id] || !BOND_NAMES[n.lv]) return '';
  return MATES[n.id].name + ' · 인연 ' + n.lv + '단계 이야기 열림';
}
