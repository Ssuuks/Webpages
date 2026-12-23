/* 현장 의뢰 · 현장 노트(STORY.md 10.1 — 8-E1) — DOM 없는 셈.
   2장 L1~60마다 의뢰 하나(QUESTS). 조건은 실제 C02 배치(mode/c02-campaign.js)에서 이룰 수 있는 것만 — tools/c02-quest-check.mjs로 확인. 이긴 판의 끝 상태로 판정하고(questDone — 판 규칙은 읽기만), 이루면 quest[L] = 1 · 현장 노트 = 이룬 수.
   보상: 현장 노트 1 · 구조 +RESCUE.quest명(town.js가 셈) · 그 판 대장의 인연 +QUEST.bond. 비상 동안에는 게시판이 멈춘다(판정하지 않는다). */
import { addBond } from './bond.js';
import { raidDue } from './guard.js';
import { MATES, BIOMES } from './roster.js';
import { QUEST_WHO, QUEST_TEXT, QUEST_DONE_TEXT } from './story.js';
import { RESCUE } from './town.js';
import { scarred } from './defense.js';
import { C02_REGIONS, c02RegionAt } from './c02.js';

export const QUEST = { cycle: 2, bond: 2 };   // [초안]
export const QUESTS = {
  1: { t: 'keep', pct: 0.5 },
  2: { t: 'flip', n: 2 }, // 8-E5: independent 64-pair confirmation
  3: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  4: { t: 'loss', causes: ['prop'] }, // M05: diverse native terminal metrics
  5: { t: 'flip', n: 2 }, // 8-E5: independent 64-pair confirmation
  6: { t: 'flip', n: 1 },
  7: { t: 'keep', pct: 0.5 }, // 측정으로 n 5 → 3, n 3 → 2, n 2 → 1, → keep 50%
  8: { t: 'crate', n: 1 }, // C02 실제 배치에 맞춤
  9: { t: 'loss', causes: ['saw'] }, // C02 실제 배치에 맞춤
  10: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  11: { t: 'metric', key: 'healed', n: 1 }, // C02 실제 배치에 맞춤
  12: { t: 'flip', n: 2 }, // 8-E5: independent 64-pair confirmation
  13: { t: 'crate', n: 1 }, // C02 실제 배치에 맞춤
  14: { t: 'flip', n: 2 },
  15: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  16: { t: 'sp', n: 1 }, // 측정으로 n 3 → 2, n 2 → 1
  17: { t: 'metric', key: 'specialKills', n: 1 }, // M05: diverse native terminal metrics
  18: { t: 'keep', pct: 0.5 }, // 측정으로 n 5 → 3, n 3 → 2, n 2 → 1, → keep 50%
  19: { t: 'crate', n: 2 },
  20: { t: 'metric', key: 'heroUses', n: 1 }, // M05: diverse native terminal metrics
  21: { t: 'keep', pct: 0.6 },
  22: { t: 'flip', n: 1 },
  23: { t: 'crate', n: 2 }, // 측정으로 n 3 → 2
  24: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  25: { t: 'flip', n: 2 }, // C02 실제 배치에 맞춤
  26: { t: 'metric', key: 'walls', n: 1 }, // C02 실제 배치에 맞춤
  27: { t: 'sp', n: 1 }, // C02 실제 배치에 맞춤
  28: { t: 'crate', n: 2 }, // C02 실제 배치에 맞춤
  29: { t: 'metric', key: 'healed', n: 1 }, // C02 실제 배치에 맞춤
  30: { t: 'bossLoss', pct: 0.1 }, // M05: diverse native terminal metrics
  31: { t: 'flip', n: 2 },
  32: { t: 'metric', key: 'rocketCrates', n: 1 }, // C02 실제 배치에 맞춤
  33: { t: 'sp', n: 1 }, // C02 실제 배치에 맞춤
  34: { t: 'loss', causes: ['saw'] }, // C02 실제 배치에 맞춤
  35: { t: 'crate', n: 1 }, // C02 실제 배치에 맞춤
  36: { t: 'sp', n: 1 }, // C02 실제 배치에 맞춤
  37: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  38: { t: 'crate', n: 2 }, // C02 실제 배치에 맞춤
  39: { t: 'crate', n: 2 }, // C02 실제 배치에 맞춤
  40: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  41: { t: 'flip', n: 2 },
  42: { t: 'flip', n: 3 }, // C02 실제 배치에 맞춤
  43: { t: 'keep', pct: 0.5 }, // 측정으로 n 4 → 2, n 2 → 1, → keep 50%
  44: { t: 'keep', pct: 0.5 }, // 측정으로 n 8 → 4, n 4 → 2, n 2 → 1, → keep 50%
  45: { t: 'metric', key: 'healed', n: 1 }, // C02 실제 배치에 맞춤
  46: { t: 'flip', n: 2 },
  47: { t: 'keep', pct: 0.5 }, // 측정으로 → keep 50%
  48: { t: 'crate', n: 2 }, // 측정으로 n 3 → 2
  49: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  50: { t: 'metric', key: 'companionBossDamage', n: 1 }, // M05: diverse native terminal metrics
  51: { t: 'keep', pct: 0.5 }, // 측정으로 n 5 → 3, n 3 → 2, n 2 → 1, → keep 50%
  52: { t: 'metric', key: 'gateGain', n: 10 }, // M05: diverse native terminal metrics
  53: { t: 'flip', n: 3 }, // C02 실제 배치에 맞춤
  54: { t: 'keep', pct: 0.5 }, // 측정으로 n 3 → 2, n 2 → 1, → keep 50%
  55: { t: 'metric', key: 'heroUses', n: 2 }, // M05: diverse native terminal metrics
  56: { t: 'sp', n: 1 }, // 측정으로 n 4 → 2, n 2 → 1
  57: { t: 'loss', causes: ['saw'] }, // C02 실제 배치에 맞춤
  58: { t: 'bossLoss', pct: 0.1 }, // C02 실제 배치에 맞춤
  59: { t: 'keep', pct: 0.7 },
  60: { t: 'flip', n: 2 }, // C02 실제 배치에 맞춤
};
const lostOf = (st, c) => Object.entries(st.lostBy || {}).reduce((n, [k, v]) => n + (k === c || k.startsWith(`${c}:`) || k.endsWith(`:${c}`) ? v : 0), 0);
export function questDone(q, s) {
  if (!q || !s) return false;
  const st = s.stats || {};
  const f=s.questFacts;
  const loss=f?.lossesByCause;
  const validLoss=loss&&typeof loss==='object'&&!Array.isArray(loss)&&Object.values(loss).every(n=>Number.isSafeInteger(n)&&n>=0);
  switch (q.t) {
    case 'metric': return Number.isFinite(f?.[q.key]) && f[q.key]>=q.n;
    case 'loss': return !!validLoss && q.causes.every(c=>(loss[c]??0)===0);
    case 'bossLoss': return !!validLoss && Number.isSafeInteger(f.peak) && f.peak>0 && ((loss.boss??0)+(loss['boss-clash']??0))<=f.peak*q.pct;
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
const QUEST_MAPS = BIOMES.map((b) => b.id);   // QUEST_WHO와 같은 순서
/* 게시판 묶음: 의뢰가 있는 2장 지역만 */
export const QUEST_REGIONS = C02_REGIONS.map((r) => ({ biome: QUEST_MAPS.indexOf(r.mapId),
  levels: Object.keys(QUESTS).map(Number).filter((L) => L >= r.start && L <= r.end) })).filter((r) => r.levels.length);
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
  const who = QUEST_WHO[QUEST_MAPS.indexOf(c02RegionAt(L).mapId)];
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
  return n && n.k === 'quest' && q ? `의뢰 완료 — ${(QUEST_DONE_TEXT[q.t] ?? QUEST_TEXT[q.t])(q)} · 노트 +1 · 구조 +${RESCUE.quest}명` : '';
}
