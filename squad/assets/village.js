/* 마을 소식의 글 — 인연 · 의뢰 · 파견 · 연구 · 만족도 알림을 화면 글로 바꾼다. 알림을 쌓고 보상을 주는 일은 domain/이 맡는다. */
import { newsText as bondText } from './bond.js';
import { newsText as questText } from './quest.js';
import { MATES } from './roster.js';
import { RESCUE } from './town.js';
import { labOpt, newsText as labText } from './lab.js';
import { newsText as decoText } from './deco.js';
import { newsText as sendText } from './send.js';

import { NEWS_MAX } from './brstate.js';
export { NEWS_MAX };   // 마을 알림 보관 수(ENGINE.md 2절)
export { labOpt };
/* 알림 하나의 화면 글 */
export function newsText(n) { return n && n.k === 'unlock' ? `${n.name} — ${n.text}` : n && n.k === 'bond' ? bondText(n) : n && n.k === 'quest' ? questText(n) : n && n.k === 'send' ? sendText(n) : n && n.k === 'lab' ? labText(n) : decoText(n); }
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
