/* 현장 의뢰 · 현장 노트(STORY.md 10.1 — 8-E1) — DOM 없는 셈.
   2회차 레벨마다 의뢰 하나(QUESTS). 이긴 판의 끝 상태로 판정하고(questDone — 판 규칙은 읽기만), 이루면 quest[L] = 1 · 현장 노트 = 이룬 수.
   보상: 현장 노트 1 · 구조 +RESCUE.quest명(town.js가 셈) · 그 판 대장의 인연 +QUEST.bond. 비상 동안에는 게시판이 멈춘다(판정하지 않는다). */
import { addBond } from './bond.js';
import { raidDue } from './guard.js';
import { MATES } from './roster.js';
import { QUEST_WHO, QUEST_TEXT } from './story.js';
import { RESCUE } from './town.js';
import { scarred } from './defense.js';

export const QUEST = { cycle: 2, bond: 2 };   // [초안]
export const QUESTS = {
  1: { t: 'keep', pct: 0.5 },
  2: { t: 'flip', n: 2 }, // 8-E5: independent 64-pair confirmation
  3: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  4: { t: 'keep', pct: 0.5 }, // M05: user-approved terminal-fact redesign
  5: { t: 'flip', n: 2 }, // 8-E5: independent 64-pair confirmation
  6: { t: 'flip', n: 1 },
  7: { t: 'keep', pct: 0.5 }, // 측정으로 n 5 → 3, n 3 → 2, n 2 → 1, → keep 50%
  8: { t: 'crate', n: 2 }, // 측정으로 n 3 → 2
  9: { t: 'kills', n: 10 }, // M05: user-approved terminal-fact redesign
  10: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  11: { t: 'sp', n: 1 }, // 측정으로 n 3 → 2, n 2 → 1
  12: { t: 'flip', n: 2 }, // 8-E5: independent 64-pair confirmation
  13: { t: 'keep', pct: 0.5 }, // M05: user-approved terminal-fact redesign
  14: { t: 'flip', n: 2 },
  15: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  16: { t: 'sp', n: 1 }, // 측정으로 n 3 → 2, n 2 → 1
  17: { t: 'kills', n: 12 }, // M05: user-approved terminal-fact redesign
  18: { t: 'keep', pct: 0.5 }, // 측정으로 n 5 → 3, n 3 → 2, n 2 → 1, → keep 50%
  19: { t: 'crate', n: 2 },
  20: { t: 'keep', pct: 0.6 }, // M05: user-approved terminal-fact redesign
  21: { t: 'keep', pct: 0.6 },
  22: { t: 'flip', n: 1 },
  23: { t: 'crate', n: 2 }, // 측정으로 n 3 → 2
  24: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  25: { t: 'keep', pct: 0.55 }, // M05: user-approved terminal-fact redesign
  26: { t: 'sp', n: 2 }, // 측정으로 n 3 → 2
  27: { t: 'kills', n: 15 }, // M05: user-approved terminal-fact redesign
  28: { t: 'luck', size: 2 },
  29: { t: 'kills', n: 15 }, // M05: user-approved terminal-fact redesign
  30: { t: 'keep', pct: 0.6 }, // M05: user-approved terminal-fact redesign
  31: { t: 'flip', n: 2 },
  32: { t: 'crate', n: 2 },
  33: { t: 'keep', pct: 0.5 }, // M05: user-approved terminal-fact redesign
  34: { t: 'kills', n: 15 }, // M05: user-approved terminal-fact redesign
  35: { t: 'keep', pct: 0.55 }, // M05: user-approved terminal-fact redesign
  36: { t: 'sp', n: 3 },
  37: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  38: { t: 'treasure', n: 1 }, // 8-E5: independent 64-pair confirmation
  39: { t: 'kills', n: 15 }, // M05: user-approved terminal-fact redesign
  40: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  41: { t: 'flip', n: 2 },
  42: { t: 'crate', n: 3 },
  43: { t: 'keep', pct: 0.5 }, // 측정으로 n 4 → 2, n 2 → 1, → keep 50%
  44: { t: 'keep', pct: 0.5 }, // 측정으로 n 8 → 4, n 4 → 2, n 2 → 1, → keep 50%
  45: { t: 'treasure', n: 1 }, // 8-E5: independent 64-pair confirmation
  46: { t: 'flip', n: 2 },
  47: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  48: { t: 'crate', n: 2 }, // 측정으로 n 3 → 2
  49: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  50: { t: 'keep', pct: 0.6 }, // M05: user-approved terminal-fact redesign
  51: { t: 'keep', pct: 0.5 }, // 측정으로 n 5 → 3, n 3 → 2, n 2 → 1, → keep 50%
  52: { t: 'kills', n: 20 }, // M05: user-approved terminal-fact redesign
  53: { t: 'luck', size: 2 },
  54: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  55: { t: 'keep', pct: 0.6 }, // M05: user-approved terminal-fact redesign
  56: { t: 'sp', n: 1 }, // 측정으로 n 4 → 2, n 2 → 1
  57: { t: 'kills', n: 20 }, // M05: user-approved terminal-fact redesign
  58: { t: 'flip', n: 3 },
  59: { t: 'keep', pct: 0.7 },
  60: { t: 'keep', pct: 0.7 }, // M05: user-approved terminal-fact redesign
};
const lostOf = (st, c) => Object.entries(st.lostBy || {}).reduce((n, [k, v]) => n + (k === c || k.startsWith(`${c}:`) || k.endsWith(`:${c}`) ? v : 0), 0);
export function questDone(q, s) {
  if (!q || !s) return false;
  const st = s.stats || {};
  switch (q.t) {
    case 'kills': return Number.isSafeInteger(st.kills) && st.kills >= q.n;
    case 'kill': return ((st.kb || {})[q.key] || 0) >= q.n;
    case 'safe': return q.causes.every((c) => lostOf(st, c) === 0);
    case 'flip': return (st.flips || 0) >= q.n;
    case 'crate': return (st.crates || 0) >= q.n;
    case 'treasure': return (st.treasure || 0) >= q.n;
    case 'luck': return (st.luck || []).slice(q.size).some((x) => x > 0);
    case 'sp': return ((s.squad && s.squad.sp) || []).length >= q.n;
    case 'keep': return s.squad && s.squad.n >= q.pct * Math.max(1, s.squad.peak || 0);
    default: return false;
  }
}
export const notes = (d) => Object.keys(d.quest || {}).length;
export function boardShut(d, res) {
  if (scarred(d, 'quests')) return true;
  const due = raidDue(d);
  if (!due) return false;
  return !(due.c === res.cycle && due.L === res.L + 1 && !res.prevStars);
}
export function questInfo(d, c, L) {
  const q = QUESTS[L];
  if (c !== QUEST.cycle || !q) return { on: false };
  const who = QUEST_WHO[Math.floor((L - 1) / 10)];
  return { on: true, shut: !!raidDue(d) || scarred(d, 'quests'), scar: scarred(d, 'quests'), done: !!(d.quest || {})[L], who, name: MATES[who].name, text: QUEST_TEXT[q.t](q) };
}
export function notesInfo(d) {
  return { n: notes(d), of: 60, list: Array.from({ length: 60 }, (_, i) => ({ L: i + 1, done: !!(d.quest || {})[i + 1] })) };
}
export function judgeQuest(d, res, news = []) {
  const q = res && QUESTS[res.L];
  if (!res || res.mode !== 'campaign' || !res.paid || !res.won || res.cycle !== QUEST.cycle || !q || (d.quest || {})[res.L] || boardShut(d, res) || !questDone(q, res.s)) return false;
  if (!d.quest || typeof d.quest !== 'object' || Array.isArray(d.quest)) d.quest = {};
  d.quest[res.L] = 1;
  if (res.lead && MATES[res.lead]) addBond(d, res.lead, QUEST.bond);
  news.push({ k: 'quest', L: res.L });
  return true;
}
export function newsText(n) {
  const q = n && QUESTS[n.L];
  return n && n.k === 'quest' && q ? `현장 의뢰 완료 — L${n.L} ${QUEST_TEXT[q.t](q)} · 현장 노트 +1 · 구조 +${RESCUE.quest}명` : '';
}
