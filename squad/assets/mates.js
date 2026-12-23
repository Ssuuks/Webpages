import {c02RegionAt} from './c02.js';
import {progressOnlyJoin} from './catalog/roster-legacy-data.js';
/* 동료 · 덱 · 성 · 신호 · 공명 · 무전탑 호출(STORY.md 4 · 5 · 8.3 — PLAN.md 단계 3). DOM 없는 셈만 — 화면은 matesview.js.
   저장 칸: d.mates[id] = { lv, star, sig, res } · d.deck = { lead, sup } · d.parts · d.call = { pity, pick, packDay, packN } (store.js가 채운다).
   뽑기 난수는 판 밖(rnd 함수를 받는다) — 판의 결정성과 상관없다. 확률은 화면에 그대로 적는다 */
import { MATES, MATE_IDS, HEROES, PETS, STAR_MAX, STAR_SIG, STAR_TRAIT, starPetLv, resCost, RES, CALL, matesEarned } from './roster.js';
import { heroLvOf, totalStars, placedN, endedCycles } from './store.js';

import { partsEvent } from './playlog.js';
import { recordAcquisition } from './brstate.js';

/* 현재 캠페인 보상 계약(B11). 측정을 위한 추출이며 지급 조건/수치 변경 없음. */
export const campaignParts = ({ paid, won, cycle, L, prevStars }) =>
  paid && won && cycle >= 2 && (cycle===2?c02RegionAt(L)?.end===L:L%10===0) && !prevStars ? CALL.egg : 0;   // 2회차부터는 10판 장 그대로

/** 합류한 동료의 기록(없으면 null). */
export const mateOf = (d, id) => (d.mates && d.mates[id]) || null;
/** 동료가 합류했는지 본다. */
export const joined = (d, id) => !!mateOf(d, id);
/** 무전 호출에 나오는 동료(이야기로만 합류하는 동료는 합류한 뒤에만). */
export const radioMemberIds=d=>MATE_IDS.filter(id=>!progressOnlyJoin(MATES[id].join.type)||!!(d&&joined(d,id)));
/* 지금 그 자리에 나갈 수 있나(키트가 있고 합류했다) — 대장은 레벨도 있어야 한다 */
export const canLead = (d, id) => !!(MATES[id] && MATES[id].lead && HEROES[id] && joined(d, id) && heroLvOf(d, id) > 0);
/** 합류했고 지원으로 데려갈 수 있는 동료인지 본다. */
export const canSup = (d, id) => !!(MATES[id] && MATES[id].sup && PETS[id] && joined(d, id));
/* 대장의 성 특성(단계 4 — core.heroStar와 같은 문턱): 3성 이상이면 그 성, 아니면 0(판에 필드가 안 생긴다) */
export const leadStar = (d, id) => { const n = (mateOf(d, id) || {}).star | 0; return n >= STAR_TRAIT.first.star ? Math.min(STAR_MAX, n) : 0; };
/* 지원 세기: 성 s = 펫 Lv 2s */
export const supLv = (d, id) => starPetLv((mateOf(d, id) || {}).star || 1);

/* 무전탑 꾸미기(STORY.md 6.6 — 7-E1): radio에 n개 이상 놓으면 호출 천장이 cut만큼 짧아진다 [초안] */
export const RADIO_DECO = { n: 2, cut: 1 };
/** 확정 호출까지의 횟수(무전기 꾸미기가 있으면 줄어든다). */
export const pityOf = (d) => CALL.pity - (endedCycles(d) >= 1 && placedN(d, 'radio') >= RADIO_DECO.n ? RADIO_DECO.cut : 0);

/* 성 · 공명: 다음 걸음에 드는 신호(5성 전 = 성 올리기, 5성 = 공명 올리기) */
export function nextStep(m) {
  if (!m) return null;
  return m.star < STAR_MAX ? { k: 'star', to: m.star + 1, cost: STAR_SIG[m.star - 1] } : { k: 'res', to: (m.res | 0) + 1, cost: resCost(m.res | 0) };
}
/* 다음 성 · 공명까지 남은 신호(0이면 올릴 수 있다) */
export const sigLeft = (m) => { const n = nextStep(m); return n ? Math.max(0, n.cost - (m.sig | 0)) : 0; };
/* 한 걸음 올린다(신호를 쓴다). 돌려주는 것: null(못 올림) | { k: 'star' | 'res', to, star5(이번에 5성 — 공명이 열렸다) } */
export function stepUp(d, id) {
  const m = mateOf(d, id), n = nextStep(m);
  if (!n || (m.sig | 0) < n.cost) return null;
  m.sig -= n.cost;
  if (n.k === 'star') m.star = n.to; else m.res = n.to;
  return { k: n.k, to: n.to, star5: n.k === 'star' && n.to === STAR_MAX };
}

/* 신호 받기: 합류하지 않은 동료면 1성으로 둔다(호출은 1회차 엔딩부터라 보통은 모두 합류했다). first = 그 동료의 신호를 처음 받았다(한 줄 대사 — d.tips) */
export function addSig(d, id, n, source = 'signal') {
  if (!MATES[id] || !(n > 0) || progressOnlyJoin(MATES[id].join.type) && !joined(d,id)) return { first: false };
  if (!d.mates[id]) { d.mates[id] = { lv: 1, star: 1, sig: 0, res: 0 }; recordAcquisition(d, id, source); }
  d.mates[id].sig += n;
  const k = 'sig_' + id, first = !d.tips[k];
  if (first) d.tips[k] = 1;
  return { first };
}

/* 무전탑 호출 하나: 부품 CALL.parts → 아홉 가운데 고르게 하나에 신호 CALL.sig. CALL.pity번째마다 고르는 신호 CALL.pick을 더(call.pick에 쌓는다).
   돌려주는 것: null(부품 모자람) | { id, sig, pick(이번에 받은 고르는 신호), first } */
export function callOnce(d, rnd = Math.random) {
  if ((d.parts | 0) < CALL.parts) return null;
  d.parts -= CALL.parts;
  partsEvent(d, 'call', -CALL.parts);
  const ids=radioMemberIds(d);
  const id = ids[Math.min(ids.length - 1, Math.floor(rnd() * ids.length))];
  const { first } = addSig(d, id, CALL.sig, 'call');
  d.call.pity = (d.call.pity | 0) + 1;
  let pick = 0;
  if (d.call.pity >= pityOf(d)) { d.call.pity = 0; pick = CALL.pick; d.call.pick = (d.call.pick | 0) + pick; }
  return { id, sig: CALL.sig, pick, first };
}
/* n번 호출(가진 부품만큼) — 결과 합: { n, sig: { id: 신호 }, pick, first: [id] } */
export function callMany(d, n, rnd = Math.random) {
  const out = { n: 0, sig: {}, pick: 0, first: [] };
  for (let i = 0; i < n; i++) {
    const r = callOnce(d, rnd);
    if (!r) break;
    out.n++;
    out.sig[r.id] = (out.sig[r.id] | 0) + r.sig;
    out.pick += r.pick;
    if (r.first) out.first.push(r.id);
  }
  return out;
}
/* 쌓인 고르는 신호를 동료 하나에게 준다(n개, 가진 만큼) */
export function givePick(d, id, n = d.call.pick) {
  const k = Math.min(d.call.pick | 0, Math.max(0, n | 0));
  if (!k || !MATES[id] || progressOnlyJoin(MATES[id].join.type) && !joined(d,id)) return null;
  d.call.pick -= k;
  return { n: k, ...addSig(d, id, k, 'pick') };
}
/* 호출 확률(화면에 적는다) — 아홉 가운데 하나 */
export const callOdds = d => 1 / radioMemberIds(d).length;

/* 부품 꾸러미(STORY.md 5.2 — 알 사기 자리): 코인 CALL.pack.coins → 부품 CALL.pack.parts, 출격 1번(마을의 하루 town.day)마다 CALL.pack.per번 */
export const packLeft = (d) => CALL.pack.per - ((d.call.packDay === (d.town.day | 0)) ? d.call.packN | 0 : 0);
export function buyPack(d) {
  if (packLeft(d) <= 0 || d.coins < CALL.pack.coins) return false;
  if (d.call.packDay !== (d.town.day | 0)) { d.call.packDay = d.town.day | 0; d.call.packN = 0; }
  d.call.packN++;
  d.coins -= CALL.pack.coins;
  d.parts += CALL.pack.parts;
  partsEvent(d, 'pack', CALL.pack.parts);
  return true;
}

/* ---------- 덱 ---------- */
export const deckIds = (d) => [...(d.deck.lead ? [d.deck.lead] : []), ...d.deck.sup];
/* 파견 나간 동료(send.js — 7-E2): 덱에 넣을 수 없다 */
export const isAway = (d, id) => Array.isArray(d.send) && d.send.some((x) => x && x.id === id);
/* 대장으로 세운다(지원에 있으면 뺀다) */
export function setLead(d, id) {
  if (!canLead(d, id) || isAway(d, id)) return false;
  d.deck.lead = id;
  d.deck.sup = d.deck.sup.filter((x) => x !== id);
  syncLegacy(d);
  return true;
}
/* 지원 칸에 넣거나 뺀다(slots = 열린 칸). 칸이 차 있으면 false */
export function toggleSup(d, id, slots) {
  if (!canSup(d, id) || id === d.deck.lead) return false;
  const i = d.deck.sup.indexOf(id);
  if (i >= 0) d.deck.sup.splice(i, 1);
  else if (isAway(d, id)) return false;
  else if (d.deck.sup.length < slots) d.deck.sup.push(id);
  else return false;
  syncLegacy(d);
  return true;
}
/* 옛 칸(heroes.sel · pets.team)에도 비춘다 — 옛 탭이 열어도 같은 덱 */
function syncLegacy(d) {
  d.heroes.sel = d.deck.lead;
  d.pets.team = d.deck.sup.filter((x) => d.pets.own && d.pets.own[x]);
  d.pets.sel = d.pets.team[0] || '';
}
/* 원정 판의 공명(core newEndless opt.res): 덱 동료 가운데 공명 1 이상 */
export function resForRun(d, ids = deckIds(d)) {
  const out = {};
  for (const id of ids) { const m = mateOf(d, id); if (m && m.res > 0) out[id] = m.res; }
  return Object.keys(out).length ? out : null;
}
/* 공명 n의 몫(화면 글): 지원 솜씨 확률 · 대장 수치 +RES·n */
export const resPct = (n) => ({ sup: Math.round(RES.sup * n * 100), lead: Math.round(RES.lead * n * 100) });

/* ---------- 원정 신호(STORY.md 4.5) ----------
   보스 b(1부터)를 잡으면 덱 동료 하나(대장 → 지원 1 → 2 → 3 차례로 돈다)에게 1, 대왕(6구간째 — b가 6의 배수)이면 덱 전원에게 1 더.
   처음 닿는 바퀴(지금까지의 최고 기록 best를 넘겨 b가 6의 배수가 될 때)는 고르는 신호 CALL.pick */
export const KING_EVERY = 6;
/** 무한모드에서 보스를 잡고 편성 동료가 받는 신호 수. */
export function bossSig(deck, b) {
  const out = {};
  if (!deck.length || b < 1) return out;
  const one = deck[(b - 1) % deck.length];
  out[one] = 1;
  if (b % KING_EVERY === 0) for (const id of deck) out[id] = (out[id] | 0) + 1;
  return out;
}
/* 한 판(보스 bosses까지)에 받은 신호 합 — 결과 화면 */
export function runSig(deck, bosses) {
  const out = {};
  for (let b = 1; b <= bosses; b++) for (const [id, n] of Object.entries(bossSig(deck, b))) out[id] = (out[id] | 0) + n;
  return out;
}
/* 이 판에 처음 닿은 바퀴의 고르는 신호(prevBest = 판 앞의 최고 기록) */
export const lapPick = (prevBest, bosses) => CALL.pick * Math.max(0, Math.floor(bosses / KING_EVERY) - Math.floor(Math.max(0, prevBest) / KING_EVERY));
/* 보스 b 하나의 몫을 저장에 넣는다(판 도중 — 이어하기로 두 번 받지 않게 부르는 쪽이 바로 저장한다). 돌려주는 것: { sig: { id: n }, pick, first: [id] } */
export function grantBoss(d, deck, b, prevBest) {
  const sig = bossSig(deck, b), first = [];
  for (const [id, n] of Object.entries(sig)) if (addSig(d, id, n, 'boss').first) first.push(id);
  const pick = b % KING_EVERY === 0 && b > prevBest ? CALL.pick : 0;
  if (pick) d.call.pick = (d.call.pick | 0) + pick;
  return { sig, pick, first };
}
/* 결과 화면 한 줄: '나비 +4 · 공명 3까지 6' */
export function sigLine(d, id, n) {
  const m = mateOf(d, id), s = nextStep(m);
  const left = s ? Math.max(0, s.cost - (m.sig | 0)) : 0;
  const goal = !s ? '' : left <= 0 ? (s.k === 'star' ? ` · ${s.to}성 올릴 수 있어요` : ` · 공명 ${s.to} 올릴 수 있어요`) : s.k === 'star' ? ` · ${s.to}성까지 ${left}` : ` · 공명 ${s.to}까지 ${left}`;
  return `${MATES[id].name} +${n}${goal}`;
}
/* 진행으로 합류한 동료를 Lv1 · 1성으로(판이 끝난 뒤 — store.normalize도 같은 일을 한다) */
export function joinByProgress(d, origin = {}) {
  const out = [];
  for (const id of matesEarned(d.maxL, totalStars(d))) if (!d.mates[id]) { d.mates[id] = { lv: 1, star: 1, sig: 0, res: 0 }; recordAcquisition(d, id, 'progress', origin); out.push(id); }
  return out;
}
