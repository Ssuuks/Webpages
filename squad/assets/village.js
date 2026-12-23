/* 마을의 하루(ENGINE.md 2절) — main.js가 부르는 곳은 여기 하나다. 셈은 하지 않고 셈 모듈을 차례로 부른다.
   돌려주는 것은 늘 { news: [...] } — 마을에서 보여 줄 알림은 d.town.news(최근 16개)에도 쌓는다. 화면 글은 newsText. */
import { syncBond, sortieBond, raidBond, initCamp, tapPlaza as bondTap, answerCamp as bondAnswer, newsText as bondText } from './bond.js';
import { judgeQuest, newsText as questText } from './quest.js';
import { MATES } from './roster.js';
import { RESCUE } from './town.js';
import { labOpt, labMeta, newsText as labText } from './lab.js';
import { syncDeco, dayDeco, decoCoins, newsText as decoText } from './deco.js';
import { daySend, newsText as sendText } from './send.js';

import { NEWS_MAX, appendNews, takeNews } from './brstate.js';
export { NEWS_MAX };   // 마을 알림 보관 수(ENGINE.md 2절)
/* 10-E1: 확대 침식 대상 없음(옛 호출 호환). */
export function scarMore(d) { void d; return []; }
const keep = (d, list) => {
  if (!list.length) return;
  appendNews(d.town, list);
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
  return takeNews(d.town, max);
}
export const newsLeft = (d) => (Array.isArray(d.town && d.town.news) ? d.town.news.length : 0);
/* 알림 하나의 화면 글 */
export function newsText(n) { return n && n.k === 'bond' ? bondText(n) : n && n.k === 'quest' ? questText(n) : n && n.k === 'send' ? sendText(n) : n && n.k === 'lab' ? labText(n) : decoText(n); }
/* 마을 띠(두 줄)의 짧은 글. 자세한 내용은 띠를 눌러 여는 목록에 있다 */
export function newsBand(n) {
  const text = newsText(n);
  if (!text) return '';
  if (n.k === 'quest') return `의뢰 완료\n노트 +1 구조 +${RESCUE.quest}`;
  if (n.k === 'bond') return `${MATES[n.id].name} 인연 ${n.lv}단계\n이야기 열림`;
  return n.k === 'joy' || n.k === 'send' ? text.split(' — ')[0] : text;
}
/* 목록 한 줄: 같은 글을 제목과 설명으로 나눈다(인연은 '단계', 나머지는 ' — ' 앞이 제목) */
export function newsLines(n) {
  const text = newsText(n);
  if (!text) return null;
  const m = n.k === 'bond' ? text.match(/^(.+?단계) (.+)$/s) : text.match(/^(.+?) — (.+)$/s);
  return m ? { title: m[1], desc: n.k === 'quest' ? m[2].replace(' · 노트 +', '\n노트 +') : m[2] } : { title: text, desc: '' };
}
