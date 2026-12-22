import { partsEvent } from './playlog.js';
/* 파견(STORY.md 10.3 — 7-E2) — DOM 없는 셈. 덱에 넣지 않은 동료를 여명의 지도의 땅(town.dawnLoops ≥ 1)에 보내면 출격 SEND.days번 뒤 돌아온다.
   보상 굴림은 저장에서 정해진다(hash(VERSION, 이름표, id, 땅, 보낸 날)) — 확률은 sendInfo로 화면에. 저장: send [{ id, to, back, at }] · 찾은 꾸미기는 town.found(deco.js가 셈에 넣는다).
   send → deco 한 방향(deco는 send를 부르지 않는다). 판 규칙은 건드리지 않는다. */
import { VERSION, hash } from './core.js';
import { BIOMES, MATES, MATE_IDS } from './roster.js';
import { placedN } from './store.js';
import { c02RewardLevel, c02RewardUnlocked } from './c02.js';
import { dawnLoops, townDay } from './town.js';
import { addSig, deckIds, isAway, joined } from './mates.js';
import { DECO_BY_ID, DECOS, decoOwned } from './deco.js';

export const SEND = {
  slots: 2, radioN: 3,             // 칸 2 · 무전탑에 꾸미기 3개 이상이면 3
  days: 3,                         // 출격 3번 뒤 돌아온다
  coin: [300, 450, 600, 800, 1000],   // 땅의 바퀴(1~5 — 5 넘으면 5)별 코인 [초안]
  sig: [2, 3, 4, 5, 6],               // 보낸 동료가 받는 신호 [초안]
  parts: 5, pParts: [0.3, 0.4, 0.5, 0.6, 0.7],   // 부품 5의 확률 [초안]
  pDeco: [0.2, 0.25, 0.3, 0.35, 0.4],            // 그 땅의 꾸미기(아직 없는 별3 · 특산 — 없으면 부품 5) [초안]
};

const SEND_LOCK = `2장 레벨 ${c02RewardLevel('dispatch')}을 이기면 열려요`;
export const slotsOf = (d) => SEND.slots + (placedN(d, 'radio') >= SEND.radioN ? 1 : 0);
export const sendOpen = (d) => c02RewardUnlocked('dispatch', d.cyc?.[2]?.maxL ?? 1);   // 2장 보상 데이터가 여는 판을 정한다
const loopOf = (d, to) => Math.min(5, dawnLoops(d, to));
const ownedDecosIn = (d, to) => DECOS.filter((x) => x.biome === to && (x.kind === 'star' || x.kind === 'sp'));

export function lands(d) {
  const owned = decoOwned(d);
  return BIOMES.map((b, to) => {
    const loops = loopOf(d, to);
    if (loops < 1) return null;
    return {
      to, name: b.name, loops,
      coin: SEND.coin[loops - 1], sig: SEND.sig[loops - 1],
      parts: SEND.pParts[loops - 1], deco: SEND.pDeco[loops - 1],
      left: ownedDecosIn(d, to).filter((x) => !owned[x.id]).length,
    };
  }).filter(Boolean);
}

export function sendInfo(d) {
  const open = sendOpen(d), landList = lands(d);
  const why = !open ? SEND_LOCK : !landList.length ? '원정에서 빛을 되찾은 땅이 없어요' : '';
  const day = townDay(d), out = Array.isArray(d.send) ? d.send : [];
  const deck = deckIds(d);
  return {
    open, why, slots: slotsOf(d),
    out: out.map((x) => ({ id: x.id, to: x.to, back: x.back, left: Math.max(0, x.back - day) })),
    can: MATE_IDS.filter((id) => joined(d, id) && !deck.includes(id) && !isAway(d, id)),
    lands: landList,
  };
}

export function dispatch(d, id, to) {
  if (!sendOpen(d)) return { ok: false, why: SEND_LOCK };
  if (!joined(d, id)) return { ok: false, why: '' };
  if (deckIds(d).includes(id)) return { ok: false, why: '덱에 있는 동료는 보낼 수 없어요' };
  if (isAway(d, id)) return { ok: false, why: '벌써 나가 있어요' };
  const out = Array.isArray(d.send) ? d.send : [];
  if (out.length >= slotsOf(d)) return { ok: false, why: '파견 칸이 다 찼어요' };
  if (!Number.isInteger(to) || dawnLoops(d, to) < 1 || !BIOMES[to]) return { ok: false, why: '아직 빛을 되찾지 못한 땅이에요' };
  const back = townDay(d) + SEND.days;
  if (!Array.isArray(d.send)) d.send = [];
  d.send.push({ id, to, back, at: townDay(d) });
  return { ok: true, back };
}

export const roll = (id, to, at, tag) => (hash(VERSION, 'send', tag, id, to, at) >>> 0) / 4294967296;

// The optional grant port is used by M05 to plan ordered owner commands, not
// to mutate wallet/roster or call the global diagnostic observer.
export function daySend(d, news = [], grant = (x, coin, sig, parts) => {
  d.coins = (d.coins | 0) + coin;
  addSig(d, x.id, sig);
  d.parts = (d.parts | 0) + parts;
  partsEvent(d, 'dispatch-return', parts, { to: x.to, mate: x.id });
}) {
  const day = townDay(d), current = Array.isArray(d.send) ? d.send : [], remain = [];
  for (const x of current) {
    if (day < x.back) { remain.push(x); continue; }
    const loops = Math.max(1, loopOf(d, x.to));
    const coin = SEND.coin[loops - 1], sig = SEND.sig[loops - 1];
    let parts = 0, deco = '';
    if (roll(x.id, x.to, x.at, 'parts') < SEND.pParts[loops - 1]) parts += SEND.parts;
    if (roll(x.id, x.to, x.at, 'deco') < SEND.pDeco[loops - 1]) {
      const owned = decoOwned(d);
      const item = ownedDecosIn(d, x.to).find((candidate) => !owned[candidate.id]);
      if (item) {
        if (!d.town.found || typeof d.town.found !== 'object' || Array.isArray(d.town.found)) d.town.found = {};
        d.town.found[item.id] = 1;
        deco = item.id;
      } else parts += SEND.parts;
    }
    grant(x, coin, sig, parts);
    news.push({ k: 'send', id: x.id, to: x.to, coin, sig, parts, deco });
  }
  d.send = remain;
  return news;
}

export function newsText(n) {
  if (!n || n.k !== 'send' || !MATES[n.id] || !BIOMES[n.to]) return '';
  const item = n.deco ? DECO_BY_ID[n.deco] : null;
  return `${MATES[n.id].name} 귀환 — ${BIOMES[n.to].name}: 코인 +${n.coin} · 신호 +${n.sig}${n.parts ? ` · 부품 +${n.parts}` : ''}${item ? ` · 꾸미기 ${item.name}` : ''}`;
}
/* 마을 알림에 아직 안 본 파견 귀환이 있다 */
export const sendDot = (d) => Array.isArray(d.town && d.town.news) && d.town.news.some((n) => n && n.k === 'send');
