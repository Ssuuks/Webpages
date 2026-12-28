/* 밤 행렬 · 수비대(정본 work/defense-remaster/RESCUE-JOIN.md) — DOM 없는 셈.
   - 행렬이 회차에서 처음 열리는 밤 그 지역 수문장의 행렬이 온다. 회차마다 12번(행렬 k = 1~12). 막는 법은 둘 — 직접(방어전 한 판) · 자동(defense.js).
   - 수비대는 원정대와 별도이고 마을과 함께 자란다. 따로 사지 않는다: 병력 = 주민의 10%, 장비 단계 = 지은 시설 단계의 합 ÷ 2, 함께 나가는 분대 수 = 마을 단계.
     그래서 병력 · 장비는 저장하지 않고 늘 지금 마을에서 센다(guardN · guardGear).
   - 저장: guard { units: [{ id, cls, grade, out }], open: [열린 분대], uid, lead? }, raid { c, done, rec, coin, woke, fall?, gone? } — 설계도(bp)는 지갑(M04)에서 읽어 붙인다.
   - 지면 고른다: 다시 막기(잃는 것 없음) · 피해 감수(주민 일부가 끌려가고 그 밤이 끝난다). fall = 마지막으로 진 방어 하나뿐이라 여러 번 져도 피해가 쌓이지 않는다.
   판 규칙(core.js)은 읽기만 한다(행렬 판 · 표 · 경보 레벨). */
import { RAID, raidK, raidL, raidLook, raidRow, raidMix, raidPlan, expectAt, levelTag } from './core.js';
import { townPop, townPopInfo, RESCUE } from './town.js';
import { LAST_CAMPAIGN_CYCLE, maxCycle, capStage } from './store.js';
import { BIOMES } from './roster.js';
import { folkSize } from './mode/defense.js';
import { worldOf, RAID_AT, midBossLabel, midBossOf } from './c1.js';
export { RAID_AT };

/* ---------- 수치 [초안 — STORY.md 7.3 · 5.3 · 7.6] ---------- */
export const GUARD = {
  min: 10,                                      // 수비대 병력의 바닥
  perPop: 0.1,                                  // 수비대 병력 = 주민 × 0.1(화면 글 '주민 10명마다 병력 1명')
  gearPer: 2,                                   // 시설 단계 합 2마다 장비 +1단계(1단계에서 시작)
  gearMax: RAID.gunMax,
  gradeMax: 3,                                  // 분대 등급 1 · 2 · 3 = 그 특수병의 Lv. 2등급부터 설계도(SQUAD_BP)
  slots: [0, 2, 3, 4, 5],                       // 상한 단계(store.capStage) → 함께 나가는 분대 수
  reward: { coin: 2, parts: 8, bpAgain: 0.3 },  // 직접 막으면: 코인 2B · 부품 8. 설계도는 직접 · 자동 같다(처음 막은 행렬은 반드시, 다시 막으면 30%)
  coinKeep: 5,                                  // B = 최근 캠페인 정산 다섯의 평균
  close: 0.15, fast: 0.6,                       // 기록: 아슬아슬(남은 병력 ≤ 시작 15%) · 우두머리 빨리(우두머리전 ≤ bossKill × 0.6초)
};
/* 막지 못한 밤의 피해 감수. 끌려가는 주민 = 지금 주민 × (base + 돌파 몫 × breach). 자동 방어는 돌파를 세지 않아 base만이다.
   cap: 아직 돌아오지 못한 사람은 온 마을의 이 몫을 넘지 않는다 — 수비대(주민의 10%)가 80% 아래로 줄지 않아, 측정에서 이기던 세기가 남는다.
   back: 구하러 다녀오는 값 = B × back × (끌려간 사람 ÷ 온 마을의 10%). 다음 밤을 막으면 값 없이 모두 돌아온다. */
export const LOSS = { base: 0.05, breach: 0.05, cap: 0.2, back: 2 };
/* 분대: 열림 = 그 행렬(k)을 막으면, good = 잘 맞는 행렬(자동 방어 상성 · 화면의 '오늘 밤 유리') */
export const CLASSES = [
  { id: 'sniper', name: '저격조', sp: '저격수', k: 2, good: ['brute', 'elite'], what: '저격수가 멀리서 거구부터 쏴요' },
  { id: 'heavy', name: '중화기조', sp: '로켓병', k: 4, good: ['rush', 'split', 'horde'], what: '로켓병이 몰려오는 적을 한꺼번에 터뜨려요' },
  { id: 'engineer', name: '공병조', sp: '', k: 1, afterL: 22, good: ['drill', 'horde'], what: '바리케이드로 충돌 손실을 먼저 받고, 부서지면 다시 세워요' },
  { id: 'medic', name: '의무조', sp: '의무병', k: 5, good: ['toxic'], what: '의무병이 전투 손실을 되살려요' },
  { id: 'scout', name: '정찰조', sp: '', k: 6, good: ['ambush', 'elite', 'king'], what: '조명탄으로 몰려오는 적을 느리게 하고 보스 체력을 깎아요' },
];
/* 분대 2 · 3등급에 필요한 설계도 — 예전에 따로 달던 전술 장비가 그 분대의 것이 됐다 */
export const SQUAD_BP = Object.freeze({ sniper: 'scope', heavy: 'ammo', engineer: 'sandbag', medic: 'kit', scout: 'flare' });
export const CLASS = Object.fromEntries(CLASSES.map((c) => [c.id, c]));
/* 분대마다 이번 판에 한 일(결과 화면). 저격·중화기·의무는 특수병 이름으로 피해와 회복이 적힌다 */
export function crewResultStats(s) {
  const dmg = s.stats?.dmg ?? {}, all = Object.entries(dmg).reduce((a, [k, v]) => /^(foe|boss|hazard):/.test(k) ? a : a + v, 0);
  const gear = cls => s.crewGear?.find(g => g.cls === cls)?.contribution;
  return Object.entries(s.raid?.crew ?? {}).map(([cls, grade]) => ({ cls, grade,
    ...(cls === 'medic' ? { healed: s.stats?.healedBy?.['special:' + CLASS.medic.sp] ?? 0 }
      : cls === 'engineer' ? { saved: gear(cls)?.absorbed ?? 0, rebuilt: gear(cls)?.activations ?? 0 }
        : cls === 'scout' ? { flares: gear(cls)?.activations ?? 0 }
          : { damage: dmg['special:' + CLASS[cls].sp] ?? 0, share: all > 0 ? (dmg['special:' + CLASS[cls].sp] ?? 0) / all : 0 }) }));
}
/* 행렬 종류(STORY.md 7.2) — 이름 · 무엇이 오나 · 잘 맞는 병과 */
export const RAID_KINDS = {
  drill: { name: '연습', what: '졸개만, 짧게', good: '공병' },
  brute: { name: '거구', what: '거구 좀비의 줄', good: '저격' },
  rush: { name: '질주', what: '질주 좀비 떼 · 가장자리', good: '중화기' },
  elite: { name: '정예', what: '정예 보스 + 독침 엄호', good: '저격 · 정찰' },
  split: { name: '분열', what: '분열 좀비 무리', good: '중화기' },
  toxic: { name: '오염', what: '오염 좀비 · 보라 웅덩이', good: '의무' },
  ambush: { name: '매복', what: '옆에서 늦게 파고드는 질주 · 독침', good: '정찰' },
  horde: { name: '큰 무리', what: '졸개 대군 + 거구', good: '중화기 · 공병' },
  mix: { name: '겹침', what: '앞의 행렬을 섞는다', good: '고루' },
  king: { name: '대왕', what: '가장 큰 행렬 — 마을 문 앞까지', good: '고루 · 정찰' },
};
/* 청크 이름(정찰조가 있으면 방어 시트에 행렬 구성으로) */
export const RAID_CHUNK_NAME = { drill: '졸개 무리', wave: '무리', bruteLine: '거구 줄', rush: '질주 떼', elite: '정예 보스', spit: '독침', split: '분열 무리', toxic: '오염 무리', ambush: '옆 매복', horde: '큰 무리' };
/* 설계도: 행렬 k를 처음 직접 막으면 BLUEPRINTS[k−1]. 분대(SQUAD_BP) · 시설의 2 · 3단계에 쓰고, 확성기는 있기만 하면 주민을 더 넓게 부른다(RAID.folk.call) */
export const BLUEPRINTS = [
  { id: 'sandbag', name: '모래주머니' }, { id: 'scope', name: '망원경' }, { id: 'lamp', name: '조명등' }, { id: 'flare', name: '조명탄' },
  { id: 'ammo', name: '예비 탄통' }, { id: 'kit', name: '구급 상자' }, { id: 'tower', name: '감시탑' }, { id: 'barricade', name: '바리케이드' },
  { id: 'megaphone', name: '확성기' }, { id: 'bell', name: '종탑' }, { id: 'magazine', name: '탄약고' }, { id: 'infirmary', name: '의무실' },
];
export const BP = Object.fromEntries(BLUEPRINTS.map((b) => [b.id, b]));

/* ---------- 행렬 ---------- */
const cycMaxL = (d, c) => { const P = c <= 1 ? d : d.cyc && d.cyc[c]; return P ? P.maxL | 0 : 0; };
/* BT-C(2026-12-14): 1회차 115판에서 행렬 k의 경보가 오는 레벨(그 레벨을 처음 깨면 — 첫 경보는 P02 L5 승리 뒤).
   행렬의 세기 · 기록 칸은 그대로 raidL(k)(= 5k)이다 */
/* 회차 c에서 행렬 k의 경보가 왔나 — 1회차는 RAID_AT[k−1]을 깼다, 2회차부터는 L5k가 열렸다(L5k−1을 깼다) */
export const raidReached = (d, c, k) => cycMaxL(d, c) >= (c <= 1 ? RAID_AT[raidK(k) - 1] + 1 : raidL(k));
/* 회차 c에서 경보가 온 가장 늦은 행렬(없으면 0) */
export function raidTop(d, c) { for (let k = RAID.n; k >= 1; k--) if (raidReached(d, c, k)) return k; return 0; }
/* 행렬 정보(화면용): { c, k, L(경보 레벨), look(우두머리 그림 레벨), kind, kinds(겹침이면 섞인 것), name, what, good, plan } */
export function raidInfo(c, k0) {
  const k = raidK(k0);
  const kind = RAID.kinds[k - 1];
  const mix = kind === 'mix' ? raidMix(k, c) : null;
  const K = RAID_KINDS[kind];
  return {
    c, k, L: raidL(k), look: raidLook(k,c), kind, kinds: mix || [kind],
    name: K.name, what: mix ? `${mix.map((m) => RAID_KINDS[m].name).join(' + ')} 행렬을 섞었어요` : K.what, good: K.good,
    plan: raidPlan(k, c), region: worldOf(raidLook(k,c)),
    lead: midBossLabel(midBossOf(BIOMES[worldOf(raidLook(k,c))].id)),   // 앞장선 지역 수문장(전투 보스와 같다 — battle/raid-session.js)
  };
}
/* 행렬이 도는 회차: 열린 가장 높은 회차 — 그 회차에 아직 경보가 없으면(L5 전) 앞 회차(대왕 행렬이 다음 회차 첫 경보까지 남는다) */
export function raidCycle(d) {
  const c = maxCycle(d);
  return c > 1 && !raidTop(d, c) ? c - 1 : c;
}
/* 지금 막을 행렬(비상) { c, k, L } | null — 행렬이 도는 회차에서 경보가 온 가장 늦은 행렬이 아직 안 정해졌으면 */
export function raidDue(d) {
  const c = raidCycle(d);
  const k = raidTop(d, c);
  if (!k) return null;
  const R = d.raid;
  const done = R && R.c === c && R.done ? R.done[raidL(k)] : '';
  return done ? null : { c, k, L: raidL(k) };
}
/* 밤 행렬은 피할 수 없다(2026-12-25 사용자 결정): 경보가 울리면 막아 낼 때까지 아직 깨지 않은 레벨로 나갈 수 없다.
   지면 다시 막거나 피해를 감수하고 그 밤을 끝낸다(2026-12-28 사용자 결정) — 'lost'는 끝난 밤이지 막은 밤이 아니다.
   깬 레벨은 다시 나갈 수 있다 — 코인과 주민을 모아 마을을 키우는 길을 남겨, 진 뒤에 막히지 않게 한다. */
export const raidBlocks = (d, c, L) => guardOn(d) && !!raidDue(d) && L >= cycMaxL(d, c);
/* The first alarm is over and the village is quiet again, held or not (SCENARIO P02 EP1: the chief takes office whether or not it was won).
   A loss still waiting for the player's choice leaves the alert live; a skipped alert is not a defense. */
export function firstRaidSafeReturn(d) {
  const r=d.raid;
  return r?.c===1 && ['direct','auto','hire','lost'].includes(r.done?.[raidL(1)]) && !raidDue(d);
}


/* ---------- 수비대: 마을에서 센다 ---------- */
export const guardOn = (d) => !!d.guard;
/** 수비대 병력 = 주민의 10%(바닥 10명). */
export const guardN = (d) => (d.guard ? Math.max(GUARD.min, Math.floor(townPop(d) * GUARD.perPop + 1e-9)) : 0);
/** 지은 방어 시설 단계의 합. */
export const facSum = (d) => Object.values((d.fort && d.fort.fac) || {}).reduce((a, x) => a + (x | 0), 0);
/** 수비대 장비 단계(화력과 방탄에 함께 쓴다) — 시설을 지을수록 오른다. */
export const guardGear = (d) => Math.min(GUARD.gearMax, 1 + Math.floor(facSum(d) / GUARD.gearPer));
/** 상한 단계로 정해지는, 함께 나가는 분대 수. */
export const unitSlots = (d) => GUARD.slots[Math.max(1, Math.min(4, capStage(d)))];
/** 오늘 밤 함께 나가는 분대. */
export function unitsOut(d) {
  const units = d.guard ? d.guard.units : [], slots = unitSlots(d);
  return units.length <= slots ? units.slice() : units.filter((u) => u.out).slice(0, slots);   // 자리가 남으면 고를 것 없이 모두 나간다
}
/** 방어전의 대장: 수비대에서 따로 고른 동료(합류해 있고 파견 중이 아니면), 없으면 편성의 대장. 원정 편성은 바꾸지 않는다. */
export function guardLead(d) {
  const id = d.guard?.lead;
  return id && d.mates?.[id] && !(d.send ?? []).some((x) => x?.id === id) ? id : d.deck?.lead || '';
}
/* 방어전에 나가는 수비대(newRaid 옵션) */
export function guardReady(d) {
  const gear = guardGear(d);
  return { n: guardN(d) || GUARD.min, gun: gear, armor: gear, units: unitsOut(d).map((u) => ({ cls: u.cls, grade: u.grade })) };
}
/** 그 분대가 열렸는지 본다. */
export const classOpen = (d, cls) => !!(d.guard && d.guard.open.includes(cls));
/** 이번 방어 승리로 실제로 여는 분대 (공병조는 첫 행렬 이후 L22 승리로 연다). */
export const classReward = (d, k) => CLASSES.filter(x => x.k === k && !classOpen(d, x.id) && (!x.afterL || d.maxL > x.afterL));
/** 함께 나가는 정찰조가 있는지 본다. */
export const hasScout = (d) => unitsOut(d).some((u) => u.cls === 'scout');

/* ---------- 값 — B(STORY.md 5.3) ---------- */
/* 그 레벨의 기대 정산 코인(첫 출격 전 · 기록이 없을 때의 B) */
export function expectB(L, c = 1) {
  const l = Math.max(1, Math.min(60, Math.floor(L) || 1));
  const T = levelTag(l);
  return Math.max(10, Math.round((20 + 2 * l) * (T.coinMul || 1) * (1 + 0.1 * expectAt(l, c).coin)));
}
/* B = 최근 캠페인 출격 다섯의 정산 코인 평균(없으면 지금 레벨의 기대 정산) */
export function baseB(d) {
  const a = d.raid && Array.isArray(d.raid.coin) ? d.raid.coin : [];
  if (a.length) return Math.max(10, Math.round(a.reduce((x, y) => x + y, 0) / a.length));
  const c = raidCycle(d);
  return expectB(Math.min(60, Math.max(1, (cycMaxL(d, c) || d.maxL) - 1)), c);   // 마지막으로 깬 레벨
}
/* 캠페인 정산을 B 기록에 더한다(main.js finish) */
export function recordSettle(d, coins) {
  if (!(coins > 0)) return;
  ensureRaid(d);
  d.raid.coin.push(Math.round(coins));
  while (d.raid.coin.length > GUARD.coinKeep) d.raid.coin.shift();
}
/* ---------- 방어전 결과 ---------- */
/** 그날 밤 걸어오는 홀린 주민 모두. 막으면 함께 싸웠든 마을로 바로 들어갔든 그대로 마을 주민이 된다(1 · 2장만, 구조처럼). */
export const raidFolk = (d, c) => (c <= RESCUE.cycles ? RAID.folk.groups * folkSize(RAID.folk, guardN(d)) : 0);
/** 피해를 감수하면 끌려갈 주민 수. fall = 진 방어 { breach, limit }(자동 방어는 0). */
export function lossFolk(d, { breach = 0, limit = 0 } = {}) {
  const { total, gone } = townPopInfo(d), part = limit > 0 ? Math.min(1, breach / limit) : 0;
  const n = Math.max(1, Math.round(total * (LOSS.base + LOSS.breach * part)));
  return Math.max(0, Math.min(n, Math.floor((total + gone) * LOSS.cap) - gone));
}
/** 끌려가 아직 돌아오지 못한 주민 수. */
export const goneFolk = (d) => townPopInfo(d).gone;
/** 끌려간 주민을 모두 구하러 다녀오는 값(코인). */
export function rescueCost(d, B = baseB(d)) {
  const { total, gone } = townPopInfo(d);
  return gone ? Math.max(1, Math.ceil((B * LOSS.back * gone) / ((total + gone) * 0.1))) : 0;
}
/** 고르기를 기다리는, 이번 경보에서 마지막으로 진 방어. */
export function raidFall(d) {
  const f = d.raid?.fall, r = f && raidDue(d);
  return r && r.c === f.c && r.k === f.k ? f : null;
}
/* 직접 막았을 때 받는 것(미리 보기 — 설계도는 '반드시'인지 '30%'인지. 설계도 칸은 자동 방어도 같다) */
export function raidReward(d, c, k0, B = baseB(d)) {
  const k = raidK(k0);
  const own = BLUEPRINTS[k - 1];
  const have = !!(d.guard && d.guard.bp[own.id]);
  const left = BLUEPRINTS.filter((b) => !(d.guard && d.guard.bp[b.id])).length;
  return {
    coin: Math.round(GUARD.reward.coin * B), parts: GUARD.reward.parts,
    bp: have ? (left ? 'chance' : '') : own.id, woke: raidFolk(d, c),
  };
}
/** 이번 장에서 자동 방어로 막았는데 아직 없는 그 밤의 설계도(2026-12-27 전에는 자동 방어가 설계도를 주지 않았다). */
export const owedBlueprints = (d) => !d.guard ? [] : BLUEPRINTS.filter((b, i) => d.raid?.done?.[raidL(i + 1)] === 'auto' && !d.guard.bp?.[b.id]).map((b) => b.id);
/** 설계도 id를 얻을 다음 밤 { c, k, chance }. 그 밤이 이번 장에서 지나갔으면 다음 장의 같은 밤, 마지막 장이면 이미 가진 설계도의 남은 밤(확률). 더 없으면 c = 0. */
export function blueprintFrom(d, id) {
  const own = BLUEPRINTS.findIndex((b) => b.id === id) + 1, c = raidCycle(d), due = raidDue(d), top = raidTop(d, c);
  const left = (k) => k > top || due?.k === k;   // 이번 장에서 아직 막을 수 있는 밤
  if (left(own)) return { c, k: own, chance: false };
  if (c < LAST_CAMPAIGN_CYCLE) return { c: c + 1, k: own, chance: false };
  const again = BLUEPRINTS.findIndex((b, i) => left(i + 1) && d.guard?.bp?.[b.id]) + 1;
  return again ? { c, k: again, chance: true } : { c: 0, k: own, chance: false };
}
/* 판 하나의 기록(완벽 · 아슬아슬 · 우두머리 빨리). s = 끝난 방어전 상태 */
export function raidRecord(s, n0) {
  if (!s || s.phase !== 'won') return {};
  const r = {};
  if ((s.stats.lost | 0) === 0) r.p = 1;
  if (s.squad.n <= Math.max(1, GUARD.close * n0)) r.a = 1;
  if (s.boss && s.boss.t <= GUARD.fast * (s.params && s.params.bossKill || RAID.bossKill)) r.f = 1;
  return r;
}
/* ---------- 결성 · 지나감 — 저장을 지금 진행에 맞춘다(불러온 뒤 · 판 끝마다, 멱등) ---------- */
function ensureRaid(d) {
  if (!d.raid || typeof d.raid !== 'object') d.raid = { c: raidCycle(d), done: {}, rec: {}, coin: [], woke: 0 };
  return d.raid;
}
/* 결성: 첫 경보에 수비대가 생긴다. 분대는 행렬을 막으며 하나씩 온다 */
export const formGuard = () => ({ units: [], open: [], uid: 0 });
/* 상한 단계가 오르면(2장 열림 · 별 모두 · 2장 엔딩) 출전 자리가 는다. 늘어난 만큼만, 는 그때 한 번 대기 중인 분대로 채운다.
   그 밖의 빈자리는 플레이어가 비운 것이라 건드리지 않는다. guard.slots = 지금까지 본 자리 수(없던 저장은 지금 수만 적고 채우지 않는다) */
function fillNewSlots(d) {
  const g = d.guard, slots = unitSlots(d), had = g.slots ?? slots;
  if (slots > had) {
    const out = unitsOut(d);
    let room = Math.min(slots - had, slots - out.length);
    for (const u of g.units) u.out = out.includes(u) || room-- > 0;
  }
  g.slots = Math.max(slots, had);
}
/** 분대가 열리면 1등급으로 바로 합류한다. 자리가 있으면 오늘 밤부터 함께 나간다. */
export function openClass(d, id) {
  const g = d.guard;
  if (!g || !CLASS[id] || g.open.includes(id)) return false;
  g.open.push(id);
  if (g.units.some((u) => u.cls === id)) return true;
  const out = unitsOut(d);
  for (const u of g.units) u.out = out.includes(u);
  g.units.push({ id: 'u' + (++g.uid), cls: id, grade: 1, out: out.length < unitSlots(d) });
  return true;
}
/* 병력 · 장비를 따로 사던 때의 저장을 지금 모양으로 옮긴다: 분대는 그대로 데려오고(5등급 → 3등급), 사 둔 병력 · 장비 · 부상 · 고장은 마을에서 다시 센다 */
function modernize(d) {
  const g = d.guard, f = d.fort;
  if (g && 'n' in g) {
    const slots = unitSlots(d);
    d.guard = { units: (g.units || []).filter((u) => CLASS[u.cls]).map((u, i) => ({ id: u.id, cls: u.cls, grade: Math.max(1, Math.min(GUARD.gradeMax, Math.ceil((u.grade | 0) * 0.6))), out: i < slots })),
      open: [], uid: g.uid | 0, slots, ...(g.bp ? { bp: g.bp } : {}) };
    for (const id of g.open || []) openClass(d, id);
  }
  if (f && 'scar' in f) d.fort = { fac: f.fac || {}, ...(f.gift ? { gift: 1 } : {}) };
  if (d.raid) { delete d.raid.pend; delete d.raid.news; }
}
/* 진행에 맞춘다: 새 회차면 행렬 표가 다시 돈다(done을 비운다 — 기록 · B · 구한 주민은 그대로), 가장 늦게 온 경보 앞의 안 막은 행렬은 지나감,
   첫 경보가 오면 수비대 결성. 바뀐 것이 있으면 true */
export function syncRaid(d) {
  const had = JSON.stringify([d.raid || null, d.guard || null, d.fort || null]);
  modernize(d);
  const R = ensureRaid(d);
  const c = raidCycle(d);
  if (R.c !== c) { R.c = c; R.done = {}; }
  const top = raidTop(d, c);
  for (let k = 1; k < top; k++) if (!R.done[raidL(k)]) R.done[raidL(k)] = 'pass';
  if (top && !d.guard) d.guard = formGuard();
  // A missed/failed alarm must not permanently lock a class. The next alarm
  // grants any earlier class; the C01 clear also catches up legacy saves.
  if (d.guard) for (const x of CLASSES) {
    if (c > 1 || (x.afterL ? d.maxL > x.afterL : top > x.k)) openClass(d, x.id);
  }
  if (d.guard) fillNewSlots(d);
  if (R.fall && !raidFall(d)) delete R.fall;   // 끝난 경보의 실패는 남기지 않는다
  return had !== JSON.stringify([d.raid, d.guard || null, d.fort || null]);
}
