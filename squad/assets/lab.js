/* 연구소(STORY.md 10.1 — 8-E3) — DOM 없는 셈. 2장 L76 승리로 소개 장면과 함께 연다. 현장 노트(quest.notes)가 단계의 need에 닿으면 두 갈래 가운데 하나를 고른다(바꾸기 무료).
   고른 것은 원정에만 든다: 판 안의 것은 labOpt → core opt.lab, 판 밖의 것(coin · sig)은 labMeta(원정 정산). 저장: lab ['', …] */
import { c02RewardLevel } from './c02.js';
import { notes } from './quest.js';
import { addSig } from './mates.js';
import { LAB_RUN } from './roster.js';

export const LAB_OPEN = c02RewardLevel('research');   // 이 판을 이기면 연다(C02 보상 데이터)
export const LAB_LOCK = `2장 레벨 ${LAB_OPEN} 클리어 필요`;
export const LAB_ROWS = [
  { need: 5, a: { id: 'card4', name: '넓은 탁자', text: '첫 보스 뒤 카드 4장' }, b: { id: 'rr', name: '여분 주사위', text: '다시 뽑기 +1' } },
  { need: 12, a: { id: 'crate', name: '튼튼한 상자', text: '보급 상자 병력 +20%' }, b: { id: 'trap', name: '위험물 지도', text: '길의 위험물 손실 −20%' } },
  { need: 20, a: { id: 'sp2', name: '선임 특수병', text: '처음 얻는 특수병이 Lv2로 합류' }, b: { id: 'fx1', name: '탄약 연구', text: '출격 탄 효과 +1레벨' } },
  { need: 30, a: { id: 'men', name: '든든한 출발', text: '출발 병력 +10%' }, b: { id: 'gun2', name: '총기 손질', text: '총 Lv2로 출발' } },
  { need: 42, a: { id: 'tier', name: '별 하나 더', text: '총 ★ +1로 출발' }, b: { id: 'rr2', name: '주사위 한 줌', text: '다시 뽑기 +2' } },
  { need: 55, a: { id: 'coin', name: '원정 장부', text: '무한모드 코인 +20%' }, b: { id: 'sig', name: '원정 무전', text: '무한모드에 나간 동료마다 신호 +2' } },
];
export const LAB_META = { coin: 0.2, sig: 2 };   // [초안]

/** 연구소가 열렸는지 본다(2회차 진행). */
export const labOpen = (d) => (d.cyc?.[2]?.maxL ?? 1) > LAB_OPEN;
export function labPicks(d) {
  const have = Array.isArray(d.lab) ? d.lab : [];
  const n = notes(d);
  return LAB_ROWS.map((r, i) => n >= r.need && [r.a.id, r.b.id].includes(have[i]) ? have[i] : '');
}
/** 연구 단계마다 필요한 노트 · 두 갈래 · 고른 것을 모은다. */
export function labInfo(d) {
  const open = labOpen(d), n = notes(d), picks = labPicks(d);
  return { open, notes: n, rows: LAB_ROWS.map((r, i) => ({ n: i, need: r.need, a: r.a, b: r.b, pick: picks[i], can: open && n >= r.need })) };
}
/** 연구 갈래를 고른다. 못 고르면 이유를 돌려준다. */
export function choose(d, n, id) {
  if (!labOpen(d)) return LAB_LOCK;
  if (!Number.isInteger(n) || n < 0 || n >= LAB_ROWS.length) return '';
  const r = LAB_ROWS[n];
  if (notes(d) < r.need) return `현장 노트 ${r.need}개가 필요해요`;
  if (id !== r.a.id && id !== r.b.id) return '';
  if (!Array.isArray(d.lab)) d.lab = ['', '', '', '', '', ''];
  d.lab[n] = id;
  return { ok: true };
}
/** 무한모드 판에 적용할 연구 갈래 목록. */
export function labOpt(d) {
  if (!labOpen(d)) return [];
  return labPicks(d).filter((id) => id && LAB_RUN.includes(id));
}
// A single reward formula; M05 supplies exact safe-integer coin base and
// plans grants instead of mutating other owners.
export function labMeta(d, res, news = [], grant = {
  coin: n => { d.coins += n; },
  signal: (id, n) => addSig(d, id, n),
}, coinBase = res?.coins | 0) {
  if (!res || res.mode !== 'endless' || !res.paid) return;
  const picked = labOpen(d) ? labPicks(d)[5] : '';
  let coin = 0, sig = 0;
  if (picked === 'coin') {
    coin = Math.round(coinBase * LAB_META.coin);
    grant.coin(coin);
  } else if (picked === 'sig') {
    const ids = [res.lead, ...(Array.isArray(res.sup) ? res.sup : [])];
    for (const id of new Set(ids)) if (id && d.mates && d.mates[id]) { grant.signal(id, LAB_META.sig); sig += LAB_META.sig; }
  }
  if (coin || sig) news.push({ k: 'lab', coin, sig });
}
/** 연구소 보상 알림 한 줄의 글. */
export function newsText(n) {
  return n && n.k === 'lab' ? `연구소 — ${n.coin ? `무한모드 코인 +${n.coin}` : `동료 신호 +${n.sig}`}` : '';
}
