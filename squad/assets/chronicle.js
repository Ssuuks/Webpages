import {c02RegionAt} from './c02.js';
/* 이야기 셈(STORY.md 3.4 · 6.4 · 9 · 10.4 — PLAN.md 단계 2). DOM 없이 셈만 — 글은 story.js, 화면은 storyview.js.
   장면이 '지금 나올 차례인가'는 저장에서 셈한다(본 장면 story.seen에 없고, 때가 지났으면 차례). 그래서 탭을 닫아도 다음 기회에 이어서 나온다.
   주민 명부는 저장한 것이 '그 레벨을 처음 깬 대장'(roll) 하나뿐이고 이름 · 곳 · 침식 단계 · 깨운 길 · 맡은 일 · 한 줄은 시드(회차 · 레벨)로 셈한다 — 같은 저장에서 늘 같다.
   판 규칙(core.js)은 건드리지 않는다. 여기서 core에서 읽는 것은 레벨 태그뿐. */
import { SCENES, TAPES, GRAVES, ROLL, LAST_LINE, CARD_LINES, BAND_ITEMS, UNLOCK_ITEMS, NIGHT_BOSS, FIRE_LINES, ARENA_LINES, DAWN_BAND } from './story.js';
import { prog, chapterEnds, endedCycles, sceneReached, totalStars, cycLevels } from './store.js';
import { MATES, BIOMES, bossNameOf, biomeOf, BOSS_PAT, MATE_IDS } from './roster.js';
import { levelTag } from './core.js';
import { firstRaidSafeReturn } from './guard.js';
import { isAway } from './mates.js';
import { levelAt, worldOf, worldEnd, isWorldEnd, isWorldStart, C1_LEVELS, c1BossDef, isKingBossDef, midBossLabel } from './c1.js';

const BY_ID = new Map(SCENES.map((s) => [s.id, s]));
export const sceneById = (id) => BY_ID.get(id) || null;
export const STORY_CYCLES = 2;   // 이야기가 있는 회차(3회차부터는 순찰 — 이야기 없음)

/* ---------- 본 장면 ---------- */
export const isSeen = (d, id) => !!(d.story && d.story.seen.includes(id));
export function markSeen(d, id) {
  if (!d.story || !Array.isArray(d.story.seen)) d.story = { ...(d.story || {}), seen: [] };
  if (!d.story.seen.includes(id)) d.story.seen.push(id);
}

/* ---------- 지금 나올 장면 ----------
   where: { kind: 'first' } 처음 실행 · { kind: 'card', cycle, L } 그 레벨 카드 앞 · { kind: 'after' } 결과 화면 뒤(합류 · 깬 직후 · 장 끝) · { kind: 'ending', cycle } 엔딩 앞.
   돌려주는 것: 장면 목록(SCENES의 차례) */
export const chiefSceneDue = (d, where) => where?.safeVillage === true && isSeen(d, 'raid_form') && firstRaidSafeReturn(d);
export function dueScenes(d, where) {
  const out = [];
  for (const sc of SCENES) {
    if (isSeen(d, sc.id)) continue;
    const w = sc.when;
    let hit = false;
    if (where.kind === 'first') hit = w.unlock === 'first' && firstSortie(d);
    else if (where.kind === 'card') hit = !!w.L && !w.clear && w.cycle === where.cycle && w.L === where.L
      && (!w.beforeJoin || !d.mates?.[w.beforeJoin])
      && (!(w.beforeClear || w.beforeJoin) || !sceneReached(d, w));
    else if (where.kind === 'ending') hit = !!w.ending && w.cycle === where.cycle;
    else if (where.kind === 'after') hit = w.firstDefenseSafe
      ? chiefSceneDue(d, where)
      : (!!w.join || !!w.clear || !!w.guard) && sceneReached(d, w);
    if (hit) out.push(sc);
  }
  return out;
}

/* ---------- 첫 출격(PLAN.md 3.6a · STORY.md 2절) ----------
   새 진행 = 한 번도 출격하지 않았고(plays 0) 깬 레벨 · 별 · 지난 회차가 없다. 출격 전 프롤로그를 봐도 출격 자격은 유지된다.
   한 번이라도 출격했으면(진 판 · 판 중 저장 포함) 아니다 — 판 중 이어 하기와 마을이 먼저. main.start가 부른다 */
export function firstSortie(d) {
  if (!d || (d.plays | 0) > 0 || (d.maxL | 0) > 1 || totalStars(d) > 0 || endedCycles(d) > 0) return false;
  if (d.cyc && Object.keys(d.cyc).some((c) => +c > 1)) return false;
  // Showing or skipping the opening does not spend the first sortie.
  return true;
}
/* 첫 출격을 시작할 때: 옛 저장에게만 하던 한 번 안내(마을과 이야기가 생겼다 · 끝이 생겼다 — main.showStoryNote · showEndgameNote)는 새 진행에 맞지 않으니 본 것으로 */
export function beginFirstSortie(d) {
  const t = d.tips || (d.tips = {});
  t.townStory = t.story = t.endgame = 1;
}
/* 첫 승리 뒤: 프롤로그(회상)가 나올 차례 — 결과 화면을 나가면 그 장면을 보고 다음 판으로(BT-C: 마을은 P01 정착 뒤 — main.afterStory) */
export function recallDue(d) {
  const sc = BY_ID.get('prologue');
  return !!sc?.recall && !isSeen(d, sc.id) && sceneReached(d, sc.when);
}
/* BT-C: P01 L15(대왕 우락이)를 처음 깬 뒤 — 새벽(dawn1_1) · 정착을 보고 최초 마을로 간다(main.afterStory) */
export function settleDue(d) {
  const sc = BY_ID.get('dawn1_1');
  return !!sc && !isSeen(d, sc.id) && sceneReached(d, sc.when);
}

/* 장면의 줄(녹음 조각이 들어간다) */
export function linesOf(sc, d = null) {
  const out = [];
  const present=id=>!!d?.mates?.[id]&&!isAway(d,id);
  for (const ln of sc.lines || []) {
    if (d && (ln.onsite?.some(id=>!present(id)) || (ln.without && present(ln.without)))) continue;
    if (!d && ln.without) continue;
    if (ln.tape) {
      const t = TAPES[ln.tape];
      if (!t) continue;
      out.push({ who: 'sfx', text: `— ${t.title} —`, head: true });
      for (const x of t.lines) out.push(x);
    } else if (ln.fire && d) {
      const line = fireLine(d);
      out.push(line ? { who: 'narr', text: line.text, fire: true } : ln);
    } else out.push(ln);
  }
  return out;
}
/* 녹음 조각 1 · 2는 2회차 3장 끝(딸깍)까지 잡음만 보인다 */
export const tapeNoisy = (d, n) => !!(TAPES[n] && TAPES[n].noise) && chapterEnds(d) < 3;

/* ---------- 2회차 엔딩 · 진보스 · 경기장(9-E1) ---------- */
export function nightBoss() { return false; } // Old L60 Goum encounter is not a C02 boss.
export function bossBand(cycle, L, tag = '', def = null, outsideCampaign = false) {
  // The live boss ID and the authored C1 encounter identify the form; the
  // difficulty tag still controls stage rules, not the character's name.
  if(cycle===2&&!outsideCampaign){
    const region=c02RegionAt(L);
    if(!region)return null;
    const id=def??(L===region.end?'bboss:'+region.mapId:c1BossDef(levelAt(BIOMES.findIndex(b=>b.id===region.mapId),1),1));
    const mid=midBossLabel(id);
    if(mid)return {name:mid,kind:'중간보스',title:'지역 수문장',line:''};
    if(L===region.end&&region.mapId==='park')return {name:'마지막 퍼레이드 차',title:'놀이공원의 마지막 행렬',line:''};
    return BIOMES.find(b=>b.id===region.mapId)?.boss??null;
  }
  const authored = outsideCampaign ? null : c1BossDef(L,cycle);
  const isC1 = authored !== null && (def === null || def === authored);
  const mid = midBossLabel(isC1 ? authored : def);
  if (mid) return { name: (!isC1 && tag==='hard'?'정예 ':'')+mid, kind:'중간보스', title:'지역 수문장', line:'' };
  if (nightBoss(cycle, L)) return { name: NIGHT_BOSS.name, kind: NIGHT_BOSS.kind, title: NIGHT_BOSS.title, line: NIGHT_BOSS.line };
  const boss = biomeOf(L).boss;
  if (!boss) return null;
  const name = isC1 ? (isKingBossDef(authored) ? '대왕 ' : '') + boss.name : bossNameOf(L, tag);
  return { name, kind: boss.kind, title: boss.title, line: boss.line };
}
export function patName(cycle, L, k) {
  if (nightBoss(cycle, L) && NIGHT_BOSS.pat[k]) return NIGHT_BOSS.pat[k];
  return BOSS_PAT[k] ? BOSS_PAT[k].name : k;
}
export function fireLine(d) {
  if (!d || !d.mates || typeof d.mates !== 'object') return null;
  let best = null;
  for (const id of MATE_IDS) {
    if (!d.mates[id]) continue;
    const bond = d.bond && d.bond[id];
    const stage = bond ? bond.s | 0 : 0;
    const points = bond ? bond.p | 0 : 0;
    if (stage < 3 || !FIRE_LINES[id]) continue;
    if (!best || points > best.p) best = { id, p: points };
  }
  return best ? { who: 'narr', text: FIRE_LINES[best.id], id: best.id } : null;
}
export function arenaLine(cycle, L, tag) {
  if (cycle !== 2 || (tag !== 'hard' && tag !== 'super')) return null;
  const row = ARENA_LINES[worldOf(L)];
  return row ? { name: row.name, text: row[tag] } : null;
}

/* 원정 구간 seg(1부터)의 보스를 잡았을 때 띠: 지역은 (seg − 1) % 6 */
export function dawnBand(seg) {
  const b = ((Math.max(1, seg | 0) - 1) % 6 + 6) % 6;
  return { biome: b, text: DAWN_BAND[b] };
}

/* ---------- 기억할 이름 ---------- */
/* 장면이 적는 이름의 장(1~6, 없으면 0) — 장 끝 대왕을 깬 직후 장면과 2회차 엔딩 */
export function graveChOf(sc) {
  const w = sc.when || {};
  if (sc.kind === 'tape' || sc.kind === 'band') return 0;
  if (w.clear && w.L <= C1_LEVELS && isWorldEnd(w.L)) return worldOf(w.L) + 1;
  if (w.ending && w.cycle === 2) return 6;
  return 0;
}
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
  return { n: sc.n, title: sc.n >= 6 ? '2회차 엔딩 — 전부 열렸어요' : `2회차 ${sc.n}장 끝 — 이제 열려 있어요`, items };
}

/* ---------- 레벨 카드 한 줄 — 장의 첫 레벨(1회차 · 2회차) ---------- */
export function cardLine(cycle, L) {
  if (cycle < 1 || cycle > STORY_CYCLES || L < 1) return '';
  // BT-C: 1회차 장의 첫 레벨 = c1.js 지역 시작(1 · 16 · 36 · 56 · 76 · 96), 2회차는 10판 장(1 · 11 · …)
  const ch = cycle <= 1 ? (L <= C1_LEVELS && isWorldStart(L) ? worldOf(L) + 1 : 0) : (L % 10 === 1 ? (L - 1) / 10 + 1 : 0);
  const tab = CARD_LINES[cycle];
  return (ch && tab && tab[ch]) || '';
}

/* ---------- 지난 이야기 ---------- */
/* 모든 장면(보상 띠 빼고)과 지금 열려 있나 — 본 것이거나 때가 지났다. 본부 '지난 이야기'가 읽는다 */
export function pastList(d) {
  return SCENES.filter((sc) => sc.kind !== 'band').map((sc) => ({ sc, open: isSeen(d, sc.id) || sceneReached(d, sc.when) }));
}

/* ---------- 주민 명부 ---------- */
/* 레벨 첫 클리어에 '그 레벨을 처음 깬 대장'을 적는다(회차마다). 3회차부터는 새 주민이 없다 */
export function recordRoll(d, cycle, L, leadId) {
  if (cycle < 1 || cycle > STORY_CYCLES || L < 1 || L > cycLevels(cycle)) return;
  const P = prog(d, cycle);
  const R = P.roll || (P.roll = {});
  if (!R[L]) R[L] = MATES[leadId] ? leadId : 'mungchi';
}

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
