/* 마을의 하루(ENGINE.md 2절) — main.js가 부르는 곳은 여기 하나다. 셈은 하지 않고 셈 모듈을 차례로 부른다.
   돌려주는 것은 늘 { news: [...] } — 마을에서 보여 줄 알림은 d.town.news(최근 16개)에도 쌓는다. 화면 글은 newsText. */
import { syncBond, sortieBond, raidBond, initCamp, tapPlaza as bondTap, answerCamp as bondAnswer, newsText as bondText } from './bond.js';
import { QUEST, judgeQuest, newsText as questText } from './quest.js';
import { labOpt, labMeta, newsText as labText } from './lab.js';
import { syncDeco, dayDeco, decoCoins, shopOpen, lifeInfo, newsText as decoText } from './deco.js';
import { daySend, newsText as sendText } from './send.js';
import { setScarMore } from './defense.js';
import { maxCycle } from './store.js';

export const NEWS_MAX = 16;   // 마을 알림 보관 수(ENGINE.md 2절)
/* 7-E3 침식 대상(방어 시설 밖): 열린 것만 — 꾸미기 상점(1회차 엔딩 뒤) · 의뢰 게시판(2회차) · 생활 시설(1단계 이상) */
export function scarMore(d) {
  return [
    ...(shopOpen(d) ? ['shop'] : []),
    ...(maxCycle(d) >= QUEST.cycle ? ['quests'] : []),
    ...lifeInfo(d).filter((x) => x.lv > 0).map((x) => x.id),
  ];
}
setScarMore(scarMore);
const keep = (d, list) => {
  if (!list.length) return;
  const t = d.town;
  t.news = [...(Array.isArray(t.news) ? t.news : []), ...list].slice(-NEWS_MAX);
};
/* 마을에서 동료와 이야기한 뒤(광장 · 모닥불) — 오른 단계 · 꾸미기를 바로 알린다 */
function onTalk(d) { const news = []; syncBond(d, news); syncDeco(d, news); keep(d, news); return news; }
export function tapPlaza(d, id) { const r = bondTap(d, id); return r.ok ? { ...r, news: onTalk(d) } : r; }
export function answerCamp(d, i) { const r = bondAnswer(d, i); return r.ok ? { ...r, news: onTalk(d) } : r; }
/* 불러온 뒤(부팅 · 다른 탭) — 멱등 */
export function onBoot(d) { const news = []; initCamp(d); syncBond(d, news); syncDeco(d, news); keep(d, news); return { news }; }
/* 출격 시작(마을의 하루가 바뀐다 — 7-E1 · 7-E2가 채운다) */
export function onBegin(d, run) { void run; const news = []; dayDeco(d, news); daySend(d, news); syncBond(d, news); syncDeco(d, news); keep(d, news); return { news }; }
/* 판 끝 — res: { mode, won, cycle, L, stars, prevStars, lead, sup, paid, s } */
export function onFinish(d, res) {
  const news = [];
  if (!res || !res.paid) return { news };
  initCamp(d);
  sortieBond(d, res.lead, res.sup || []);
  if (res.mode === 'campaign') judgeQuest(d, res, news);
  syncBond(d, news);
  syncDeco(d, news);
  keep(d, news);
  return { news };
}
export function onEndless(d, res) {
  const news = [];
  if (!res || !res.paid) return { news };
  sortieBond(d, res.lead, res.sup || []);
  labMeta(d, res, news);
  syncBond(d, news);
  syncDeco(d, news);
  keep(d, news);
  return { news };
}
export const bonusCoins = (d, base) => decoCoins(d, base);   // 캠페인 정산 코인 덤(보급창 꾸미기 · 만족도)
export { labOpt };
/* 방어전 끝(7-E2가 채운다) */
export function onRaid(d, res) {
  const news = [];
  if (res && res.won && res.lead) raidBond(d, res.lead);
  syncBond(d, news);
  syncDeco(d, news);
  keep(d, news);
  return { news };
}
/* 마을을 열 때: 쌓인 알림을 max개까지 꺼낸다(나머지는 다음에) */
export function townNews(d, max = 8) {
  const t = d.town;
  const all = Array.isArray(t.news) ? t.news : [];
  const out = all.slice(0, max);
  t.news = all.slice(max);
  return out;
}
export const newsLeft = (d) => (Array.isArray(d.town && d.town.news) ? d.town.news.length : 0);
/* 알림 하나의 화면 글 */
export function newsText(n) { return n && n.k === 'bond' ? bondText(n) : n && n.k === 'quest' ? questText(n) : n && n.k === 'send' ? sendText(n) : n && n.k === 'lab' ? labText(n) : decoText(n); }
