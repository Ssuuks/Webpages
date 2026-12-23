// 1회차 지역 배치 · 보스 · 해금 기준을 정한다.
import {C02_LEVELS, c02AmmoUnlocked} from './c02.js';
/* C1 지역 배치(BT-C, 2026-12-14 사용자 결정 — lore/SCENARIO.md): 1회차는 6지역 115판.
   P01 모래 고개 15판, P02~P06(눈보라 기지 · 무너진 도시 · 버섯 숲 · 용암 협곡 · 한밤 놀이공원) 20판씩.
   전역 레벨 L(1~115)은 그대로 난이도 순서다. 지역 끝은 대왕(매우 어려움), 지역 안 5의 배수는 정예(어려움).
   115 뒤(무한 · 시험용 레벨 번호)는 20판 지역이 이어진다고 본다. 다른 모듈을 가져오지 않는다(순환 import 방지). */
export const C1_WORLDS = Object.freeze([15, 20, 20, 20, 20, 20]);
export const C1_LEVELS = C1_WORLDS.reduce((a, b) => a + b, 0);   // 115

/* BR4: 관통탄은 C2-P01 진입부터. C1 엔딩만으로는 열리지 않는다. */
export const PIERCE_AMMO = 'pierce';
export const pierceAmmoUnlocked = ({endedCycles, currentCycle = 1, cycle2MaxLevel = 0, endSeen = 0}) =>
  endedCycles >= 1 && (endSeen>=1 || currentCycle >= 2 || cycle2MaxLevel > 1);
// BR4 uses region IDs. The current C2 save uses ten levels per region.
export const ammoUnlockRegion = id => id === PIERCE_AMMO ? 'C2-P01' : id === 'acid' ? 'C2-P04' : null;
/** 지역 진행으로 여는 탄종(관통탄 · 산성탄)이 열렸는지 본다. */
export function regionAmmoUnlocked(id, facts) {
  if (id === PIERCE_AMMO) return pierceAmmoUnlocked(facts);
  if (id === 'acid') return facts.endedCycles >= 1 && c02AmmoUnlocked('acid',facts.cycle2MaxLevel??0);
  return false;
}
const START = [];
{ let s = 1; for (const n of C1_WORLDS) { START.push(s); s += n; } }
const TAIL = 20;
const lvl = (L) => Math.max(1, Math.floor(L) || 1);

/* 지역 번호(0부터) */
export function worldOf(L) {
  const l = lvl(L);
  if (l > C1_LEVELS) return C1_WORLDS.length + Math.floor((l - C1_LEVELS - 1) / TAIL);
  let w = 0;
  while (w + 1 < START.length && START[w + 1] <= l) w++;
  return w;
}
/** 지역(0부터)의 레벨 수. */
export const worldSize = (w) => (w < C1_WORLDS.length ? C1_WORLDS[w] : TAIL);
/** 지역(0부터)의 첫 레벨 번호. */
export const worldStart = (w) => (w < C1_WORLDS.length ? START[w] : C1_LEVELS + 1 + (w - C1_WORLDS.length) * TAIL);
/** 지역(0부터)의 마지막 레벨 번호. */
export const worldEnd = (w) => worldStart(w) + worldSize(w) - 1;
/* 지역 안 순번(1부터) */
export const localOf = (L) => lvl(L) - worldStart(worldOf(L)) + 1;
/** 지역의 마지막 레벨인지 본다. */
export const isWorldEnd = (L) => localOf(L) === worldSize(worldOf(L));
/** 지역의 첫 레벨인지 본다. */
export const isWorldStart = (L) => localOf(L) === 1;
/* 지역 w(0부터)의 전역 레벨 */
export const levelAt = (w, local) => worldStart(w) + local - 1;
// Campaign encounter identity is independent of level difficulty. C1 only.
const C1_BOSS_ROWS = Object.freeze([
  ['desert','mid-lost-giant','길 잃은 거인'],
  ['snow','mid-yeti','설인'],
  ['city','mid-demolition','철거 작업자'],
  ['forest','mid-mycelium','균사 거인'],
  ['lava','mid-coal','석탄 노동 거인'],
  ['park','mid-conductor','악단 지휘자'],
]);
// User-approved main story sortie anchors, expressed in world-local levels.
// Town-only/optional events are not encounter triggers. Final stages are handled separately.
const C1_NAMED_ENCOUNTERS = new Set([
  [5,10], [5,10,15], [5,10,15], [5,10,16], [5,10,16], [5,11,15],
].flatMap((locals,w)=>locals.map(local=>levelAt(w,local))));
/** 1회차에서 이름 있는 보스가 나오는 레벨인지 본다. */
export const isC1NamedEncounter = (L, cycle=1) => cycle === 1 && C1_NAMED_ENCOUNTERS.has(L);
/** 1회차 레벨에 나오는 보스 ID(대왕 · 지역 대장 · 중간보스). */
export function c1BossDef(L, cycle=1) {
  if (cycle !== 1 || !Number.isInteger(L) || L < 1 || L > C1_LEVELS) return null;
  const [named,mid] = C1_BOSS_ROWS[worldOf(L)];
  return 'bboss:' + (isWorldEnd(L) ? named+'-king' : C1_NAMED_ENCOUNTERS.has(L) ? named : mid);
}
// Boss HP multiplier per stage, fitted by bots on the real stages so an average formation sees the boss's own fight at
// least once: midbosses about 10 s, named bosses 15-30 s, finals 25-45 s. Stages not listed keep their generated HP.
// L36+ were refitted for combat growth V3 (2026-12-22). This table is the only boss HP rule on top of the shared V3 road scale.
const C1_BOSS_HP = Object.freeze({ 1: 1.4, 2: 3, 3: 3, 4: 6.7, 5: 2.3, 6: 4.4, 7: 2.3, 8: 3.2, 9: 5.7, 10: 7.6, 11: 2.4, 12: 4.4, 13: 3.7, 14: 2.7, 15: 7.5, 16: 8.7, 19: 2.3, 20: 2.1, 21: 2.1, 22: 3.8, 23: 2.5, 24: 1.6, 25: 2.6, 26: 3.7, 27: 1.2, 28: 3.2, 30: 3.45, 31: 2.4, 32: 1.7, 33: 2.2, 34: 1.8, 36: 1.38, 37: 2.03, 38: 3.08, 39: 0.692, 40: 2.8, 41: 2.55, 43: 0.938, 44: 0.905, 45: 2.08, 46: 1.27, 47: 2.74, 48: 1.74, 49: 0.522, 50: 3.23, 51: 1.36, 52: 1.67, 53: 2, 54: 2.37, 55: 2.71, 56: 4.54, 57: 5.34, 58: 3.83, 59: 1.73, 60: 3.51, 61: 5.92, 62: 4.79, 63: 1.57, 64: 2.95, 65: 3.14, 66: 6.21, 67: 4.24, 68: 1.82, 69: 2.28, 70: 1.15, 71: 4.37, 72: 3.22, 73: 2.65, 74: 1.51, 75: 6.17, 76: 2.96, 77: 2.24, 78: 4, 79: 2.42, 80: 26, 81: 3.83, 82: 2.78, 83: 3.24, 84: 1.99, 85: 4.91, 86: 4, 87: 5.15, 88: 1.28, 89: 1.14, 90: 2.01, 91: 6.84, 92: 4, 93: 2.96, 94: 4.32, 95: 4.33, 96: 2.48, 97: 5.88, 98: 3.45, 99: 3.11, 100: 3.06, 101: 3.13, 102: 2.34, 103: 2.95, 104: 1.73, 105: 2.32, 106: 6.63, 107: 1.23, 108: 5.25, 109: 1.21, 110: 0.468, 111: 4.32, 112: 1.79, 113: 2.6, 114: 3.93, 115: 1.46 });
/** 1회차 레벨별 보스 체력 배수(표에 없으면 1). */
export const c1BossHpMul = (L, cycle = 1) => (cycle === 1 ? C1_BOSS_HP[L] ?? 1 : 1);
/** 지역 끝의 대왕 보스 ID인지 본다. */
export const isKingBossDef = def => typeof def === 'string' && C1_BOSS_ROWS.some(([named])=>def==='bboss:'+named+'-king');
/** 중간보스 ID인지 본다. */
export const isMidBossDef = def => typeof def === 'string' && def.startsWith('bboss:mid-');
/** 중간보스의 화면 이름(중간보스가 아니면 null). */
export function midBossLabel(def) {
  return C1_BOSS_ROWS.find(row => 'bboss:'+row[1] === def)?.[2] ?? null;
}
 /* 지역 수문장(중간보스) — 밤 행렬은 지역 보스가 아니라 이들이 이끈다(2026-12-22 사용자 결정) */
export const midBossOf = (biome) => { const row = C1_BOSS_ROWS.find(([named]) => named === biome); return row ? 'bboss:' + row[1] : null; };
/* 1회차 P01을 깼다(정착 · 최초 마을) — 1회차 진행 maxL로 */
export const P01_END = C1_WORLDS[0];
/** 첫 지역을 끝까지 깼는지 본다(마을 정착의 진행도 조건). */
export const settledBy = (maxL) => (maxL | 0) > P01_END;
/* 전투 성장 V3를 쓰는 본편 판: 1장(C01) · 2장(C02) 전체 — 2026-12-22 사용자 결정(앞서 1장 L1~35만). 출격 결정과 런타임 검증이 같은 표를 읽는다 */
export const GROWTH_V3_CAMPAIGN_END = Object.freeze({1: C1_LEVELS, 2: C02_LEVELS});
/** 전투 성장 규칙을 쓰는 캠페인 레벨인지 본다. */
export const growthV3Stage = (L, cycle = 1) => Number.isSafeInteger(L) && L >= 1 && L <= (GROWTH_V3_CAMPAIGN_END[cycle] ?? 0);
/* 1회차 방어 행렬 k(1~12)의 경보가 오는 레벨: 이 레벨을 처음 깨면(첫 경보 = P02 L5 승리 뒤). 마지막(대왕 행렬)은 P06 L15 */
export const RAID_AT = Object.freeze([20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 105, 110]);

/* P01 opens only when the existing N01 ending is durably read or skipped. */
export function firstSettlementComplete(maxL, scene) {
  const h = scene?.history?.dawn1_1;
  return settledBy(maxL) && !!h && !h.omitted && (h.read === true || h.skipped === true);
}

/* CG-04 verified P01 pilot data only; ordinary sorties do not consume these rows. */
const C1_GROWTH_PILOT_OPENINGS = Object.freeze({
  8: Object.freeze({before:150,start:109,spacing:7,supply:12}),
  9: Object.freeze({before:125,start:72,spacing:7,supply:24}),
  11: Object.freeze({before:120,start:72,spacing:11,supply:14,bossHpMul:0.72}),
});
/** 1회차 레벨의 초반 배치 보정값(없으면 undefined). */
export function c1GrowthPilotOpening(level, cycle=1) {
  return cycle===1 ? C1_GROWTH_PILOT_OPENINGS[level] : undefined;
}
