import {C02_FINAL_BOSS,c02RegionAt} from './c02.js';
/* 이야기 셈(STORY.md 3.4 · 6.4 · 9 · 10.4 — PLAN.md 단계 2). DOM 없이 셈만 — 글은 story.js, 화면은 storyview.js.
   장면이 '지금 나올 차례인가'는 저장에서 셈한다(본 장면 story.seen에 없고, 때가 지났으면 차례). 그래서 탭을 닫아도 다음 기회에 이어서 나온다.
   주민 명부는 저장한 것이 '그 레벨을 처음 깬 대장'(roll) 하나뿐이고 이름 · 곳 · 침식 단계 · 깨운 길 · 맡은 일 · 한 줄은 시드(회차 · 레벨)로 셈한다 — 같은 저장에서 늘 같다.
   판 규칙(core.js)은 건드리지 않는다. 여기서 core에서 읽는 것은 레벨 태그뿐. */
import { SCENES, GRAVES, ROLL, LAST_LINE, CARD_LINES, BAND_ITEMS, UNLOCK_ITEMS } from './story.js';
import { chapterEnds, endedCycles, sceneReached, totalStars, cycLevels } from './store.js';
import { MATES, BIOMES, bossNameOf, biomeOf, BOSS_PAT } from './roster.js';
import { levelTag } from './core.js';
import { firstRaidSafeReturn } from './guard.js';
import { levelAt, worldOf, worldEnd, isWorldStart, C1_LEVELS, c1BossDef, isKingBossDef, midBossLabel } from './c1.js';

const BY_ID = new Map(SCENES.map((s) => [s.id, s]));
/** ID로 이야기 장면을 찾는다. */
export const sceneById = (id) => BY_ID.get(id) || null;
export const STORY_CYCLES = 2;   // 이야기가 있는 회차(3회차부터는 순찰 — 이야기 없음)

/* ---------- 본 장면 ---------- */
export const isSeen = (d, id) => !!(d.story && d.story.seen.includes(id));

/* ---------- 지금 나올 장면 ----------
   where: { kind: 'first' } 처음 실행 · { kind: 'card', cycle, L } 그 레벨 카드 앞 · { kind: 'after' } 이긴 직후 결과 화면 앞(합류 · 깬 직후 · 장 끝) · { kind: 'ending', cycle } 엔딩 앞.
   돌려주는 것: 장면 목록(SCENES의 차례) */
export const chiefSceneDue = (d, where) => where?.safeVillage === true && isSeen(d, 'raid_form') && firstRaidSafeReturn(d);

/* ---------- 첫 출격(PLAN.md 3.6a · STORY.md 2절) ----------
   새 진행 = 한 번도 출격하지 않았고(plays 0) 깬 레벨 · 별 · 지난 회차가 없다. 출격 전 프롤로그를 봐도 출격 자격은 유지된다.
   한 번이라도 출격했으면(진 판 · 판 중 저장 포함) 아니다 — 판 중 이어 하기와 마을이 먼저. main.start가 부른다 */
export function firstSortie(d) {
  if (!d || (d.plays | 0) > 0 || (d.maxL | 0) > 1 || totalStars(d) > 0 || endedCycles(d) > 0) return false;
  if (d.cyc && Object.keys(d.cyc).some((c) => +c > 1)) return false;
  // Showing or skipping the opening does not spend the first sortie.
  return true;
}
/* 첫 승리 뒤: 프롤로그(회상)가 나올 차례 — 결과 화면을 나가면 그 장면을 보고 다음 판으로(BT-C: 마을은 P01 정착 뒤 — main.afterStory) */
export function recallDue(d) {
  const sc = BY_ID.get('prologue');
  return !!sc?.recall && !isSeen(d, sc.id) && sceneReached(d, sc.when);
}


/* ---------- 보스 이름 띠 ---------- */
// 본편(1·2장)은 같은 외침을 쓴다. 무한모드와 방어전은 원래 등장 대사 그대로다.
const campaignLine = boss => boss.shout ?? boss.line;
export function bossBand(cycle, L, tag = '', def = null, outsideCampaign = false, mapId = '') {
  // The live boss ID and the authored C1 encounter identify the form; the
  // difficulty tag still controls stage rules, not the character's name.
  if(cycle===2&&!outsideCampaign){
    const region=c02RegionAt(L);
    if(!region)return null;
    const id=def??region.encounters?.[L-region.start+1]??(L===region.end?(region.mapId==='park'?C02_FINAL_BOSS:'bboss:'+region.mapId):c1BossDef(levelAt(BIOMES.findIndex(b=>b.id===region.mapId),1),1));
    const mid=midBossLabel(id);
    if(mid)return {name:mid,kind:'중간보스',title:'지역 수문장',line:''};
    if(id==='bboss:parade')return {name:'퍼레이드 차',title:'놀이공원의 꽃수레',line:''};
    if(id===C02_FINAL_BOSS)return {name:'마지막 퍼레이드 차',title:'놀이공원의 마지막 행렬',line:'마지막 퍼레이드가 시작됩니다~'};
    const boss=BIOMES.find(b=>b.id===region.mapId)?.boss;
    return boss?{...boss,line:campaignLine(boss)}:null;
  }
  const authored = outsideCampaign ? null : c1BossDef(L,cycle);
  const isC1 = authored !== null && (def === null || def === authored);
  const mid = midBossLabel(isC1 ? authored : def);
  if (mid) return { name: (!isC1 && tag==='hard'?'정예 ':'')+mid, kind:'중간보스', title:'지역 수문장', line:'' };
  const biome = BIOMES.find(b => b.id === mapId) ?? biomeOf(L), boss = biome.boss;   // 무한모드 구간은 mapId가 지역이다
  if (!boss) return null;
  const name = isC1 ? (isKingBossDef(authored) ? '대왕 ' : '') + boss.name : bossNameOf(L, tag, biome);
  return { name, kind: boss.kind, title: boss.title, line: outsideCampaign ? boss.line : campaignLine(boss) };
}
/** 보스 공격 이름(카드 · 알림). 이름표에 없으면 id 그대로. */
export function patName(k) {
  return BOSS_PAT[k] ? BOSS_PAT[k].name : k;
}


/* ---------- 기억할 이름 ---------- */
export const gravesOf = (cycle, ch) => (GRAVES[cycle] && GRAVES[cycle][ch]) || [];
/* 이 저장에서 회차 c의 명부에 적힌 이름 — [{ ch, cycle, name, note }] (장 순서) */
export function gravesListed(d, cycle) {
  const out = [];
  for (let ch = 1; ch <= 6; ch++) {
    if (!sceneReached(d, { cycle, L: cycle <= 1 ? worldEnd(ch - 1) : ch * 10, clear: true })) break;   // BT-C: 1회차 장 끝 = c1.js 지역 끝
    for (const g of gravesOf(cycle, ch)) out.push({ ch, cycle, ...g });
  }
  return out;
}
/** 그 회차에서 찾을 수 있는 이름 있는 묘비 수. */
export const gravesTotal = (cycle) => { let n = 0; for (let ch = 1; ch <= 6; ch++) n += gravesOf(cycle, ch).filter((g) => g.name).length; return n; };
/* 마흔두 번째 줄 — 2회차 4장 끝에 보이고(찾지 못한 사람), 2회차 엔딩에 줄이 그어진다 */
export function lastLine(d) {
  if (!LAST_LINE.note) return null;
  if (endedCycles(d) >= 2) return { state: 'done', text: LAST_LINE.done };
  return chapterEnds(d) >= 4 ? { state: 'open', text: LAST_LINE.note } : null;
}

/* ---------- 장 끝 보상 띠 ---------- */
export function bandOf(sc) {
  const items = (BAND_ITEMS[sc.n] || []).map((id) => ({ id, ...UNLOCK_ITEMS[id] })).filter((it) => !it.soon);
  return { n: sc.n, title: sc.n >= 6 ? '2장 엔딩 — 전부 열렸어요' : `2장 ${sc.n}지역 끝 — 이제 열려 있어요`, items };
}

/* ---------- 레벨 카드 한 줄 — 장의 첫 레벨(1회차 · 2회차) ---------- */
export function cardLine(cycle, L) {
  if (cycle < 1 || cycle > STORY_CYCLES || L < 1) return '';
  // BT-C: 1회차 장의 첫 레벨 = c1.js 지역 시작(1 · 16 · 36 · 56 · 76 · 96), 2회차는 10판 장(1 · 11 · …)
  const ch = cycle <= 1 ? (L <= C1_LEVELS && isWorldStart(L) ? worldOf(L) + 1 : 0) : (L % 10 === 1 ? (L - 1) / 10 + 1 : 0);
  const tab = CARD_LINES[cycle];
  return (ch && tab && tab[ch]) || '';
}

/* ---------- 주민 명부 ---------- */

/* 시드 */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const POOL = [...ROLL.names.map((name) => ({ name, anon: false })), ...ROLL.nicks.map((name) => ({ name, anon: true }))];
const permCache = {};
/* 회차마다 이름이 겹치지 않게 섞은 순서(80명 — 1회차 115판은 81판부터 처음 이름이 다시 나온다) */
function permOf(cycle) {
  if (permCache[cycle]) return permCache[cycle];
  const r = rng(hash(`roll|perm|${cycle}`));
  const a = POOL.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return (permCache[cycle] = a);
}
const JOB_IDS = Object.keys(ROLL.jobs);
const BIOME_KEYS = BIOMES.map((b) => b.id);
const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];

/* 회차 c의 레벨 L에서 깨운 이름 있는 주민(깬 적이 없으면 null).
   { cycle, L, name, anon(이름 모름 + 별명), place, state, way, job, line, lead(그 판의 대장 id), old(옛 저장 — 뭉치로 쳤다) } */
export function rollOf(d, cycle, L) {
  if (cycle < 1 || cycle > STORY_CYCLES || L < 1 || L > cycLevels(cycle)) return null;
  const P = cycle <= 1 ? d : d.cyc && d.cyc[cycle];
  if (!P) return null;
  if (!((P.stars && (P.stars[L] | 0) > 0) || (P.maxL | 0) > L)) return null;
  const rec = P.roll && P.roll[L];
  const lead = rec && MATES[rec] ? rec : 'mungchi';
  const biome = BIOME_KEYS[worldOf(L) % BIOME_KEYS.length];
  const r = rng(hash(`roll|${cycle}|${L}`));
  const perm = permOf(cycle);
  const who = perm[(L - 1) % perm.length];
  const tag = levelTag(L).tag;
  const high = tag === 'hard' || tag === 'super';
  const way = tag === 'super' ? ROLL.way.super : ROLL.way[(MATES[lead] || MATES.mungchi).kind];
  return {
    cycle, L, name: who.name, anon: who.anon,
    place: pick(ROLL.places[biome], r),
    state: high ? ROLL.state.high : ROLL.state.low,
    way,
    job: ROLL.jobs[pick(JOB_IDS, r)],
    line: pick(ROLL.lines[biome], r),
    lead, old: !rec,
  };
}
/* 회차 c의 이름 있는 주민 모두(레벨 순서) */
export function rollList(d, cycle) {
  const out = [];
  for (let L = 1; L <= cycLevels(cycle); L++) { const x = rollOf(d, cycle, L); if (x) out.push(x); }
  return out;
}
