import { partsEvent } from './playlog.js';
/* 밤 행렬 · 수비대(STORY.md 7.1~7.3 · 7.6~7.7, PLAN.md 3.5) — DOM 없는 셈.
   - 정예 · 대왕 레벨(L5k)이 회차에서 처음 열리는 밤(L5k−1 첫 클리어) 그 지역 터줏대감의 행렬이 온다. 회차마다 12번(행렬 k = 1~12).
   - 막는 법은 셋 — 직접(방어전 한 판 — core.newRaid) · 자동 · 위임(defense.js). 막지 않은 채 다음 경보가 오면 앞의 행렬은 '지나감'('pass') —
     defense.syncDefense가 수수료 · 보상 없는 자동 방어로 정리한다(지면 'lost' · 잠시의 상태).
   - 수비대(guard)는 줄지 않는다 — 진 방어의 부상은 '잠시 못 나가는' 상태(출격 몇 번 뒤 낫는다)다.
   - 저장: guard { n, hurt, heal, gun, armor, units, kits, bp, open, uid }, raid { c, done, rec, coin, woke } — store.normalize가 모양을, 여기 syncRaid가 결성 · 지나감을 맞춘다.
   판 규칙(core.js)은 읽기만 한다(행렬 판 · 표 · 경보 레벨). */
import { RAID, RAID_SP, raidK, raidL, raidLook, raidRow, raidMix, raidPlan, expectAt, levelTag, newRaid, bossPats } from './core.js';
import { townPop, townStage, RESCUE } from './town.js';
import { maxCycle } from './store.js';
import { BIOMES, BOSS_PAT } from './roster.js';
import { isWorldEnd, worldOf, C1_LEVELS, RAID_AT, midBossLabel, midBossOf } from './c1.js';
export { RAID_AT };

/* ---------- 수치 [초안 — STORY.md 7.3 · 5.3 · 7.6] ---------- */
export const GUARD = {
  form: { n: 10, gun: 1, armor: 1 },            // 결성(첫 행렬): 병력 10 · 총 · 방탄 1단계
  capDiv: 10,                                   // 병력 상한 = 주민 ÷ 10(결성 10명 아래로는 보지 않는다)
  recruit: { n: 10, b: 0.5 },                   // 모집 10명 = 0.5B(상한까지 남은 수가 적으면 그만큼만 — 값도 그 몫)
  gear: { b: 0.3, partsFrom: 6, parts: 3, max: RAID.gunMax },   // 공용 장비 t단계 = 0.3B × t, 6단계부터 부품 3 × (t − 5)
  unit: { b: 1, parts: 5 },                     // 병과 조 모집 = 1B + 부품 5
  promote: { b: [2, 2.5, 3, 3.5], parts: [5, 10, 20, 40], bp: [0, 0, 3, 6] },   // 등급 g → g+1: 코인 · 부품 · 가진 설계도 수(4 · 5등급 — 쓰지 않고 '알면' 된다)
  xp: 10, lvXp: 10,                             // 직접 막으면 나간 조마다 경험치 10, 조 레벨 = 1 + 경험치 ÷ 10(상한 = 등급 × 2)
  slots: [0, 2, 3, 4, 6],                       // 마을 단계 → 병과 조 칸(STORY.md 6.3)
  hurt: { frac: 0.2, sorties: 2, medic: 1 },    // 진 방어: 병력 20% · 가장 센 조 하나가 출격 2번 쉰다(의무조가 있으면 1번)
  reward: { coin: 2, parts: 8, bpAgain: 0.3 },  // 직접 막으면: 코인 2B · 부품 8 · 설계도(처음 막은 행렬은 반드시, 다시 막으면 30%)
  woke: (k) => 2 + k,                           // 행렬에 홀려 따라가다 구한 사람(주민 — 1 · 2회차만, 구조처럼)
  coinKeep: 5,                                  // B = 최근 캠페인 정산 다섯의 평균
  close: 0.15, fast: 0.6,                       // 기록: 아슬아슬(남은 병력 ≤ 시작 15%) · 우두머리 빨리(우두머리전 ≤ bossKill × 0.6초)
};
/* 병과 조(STORY.md 7.3): 열림 = 그 행렬(k)을 막으면, good = 자동 방어 상성(단계 6에서 쓴다) */
export const CLASSES = [
  { id: 'sniper', name: '저격조', sp: '저격수', k: 3, good: ['brute', 'elite'], what: '방어전에 저격수로 나가요' },
  { id: 'heavy', name: '중화기조', sp: '로켓병', k: 4, good: ['rush', 'split', 'horde'], what: '방어전에 로켓병으로 나가요' },
  { id: 'engineer', name: '공병조', sp: '', k: 3, good: [], what: '길에 아군 바리케이드 — 앞의 손실을 먼저 받아요' },
  { id: 'medic', name: '의무조', sp: '의무병', k: 5, good: ['toxic'], what: '방어전에 의무병으로 나가요 · 부상이 빨리 나아요' },
  { id: 'scout', name: '정찰조', sp: '', k: 6, good: ['ambush'], what: '행렬 구성을 미리 보여요' },
];
export const CLASS = Object.fromEntries(CLASSES.map((c) => [c.id, c]));
/* 행렬 종류(STORY.md 7.2) — 이름 · 무엇이 오나 · 잘 맞는 병과 */
export const RAID_KINDS = {
  drill: { name: '연습', what: '졸개만, 짧게', good: '병력' },
  brute: { name: '거구', what: '거구 좀비의 줄', good: '저격' },
  rush: { name: '질주', what: '질주 좀비 떼 · 가장자리', good: '중화기' },
  elite: { name: '정예', what: '정예 보스 + 독침 엄호', good: '저격 · 공병' },
  split: { name: '분열', what: '분열 좀비 무리', good: '중화기' },
  toxic: { name: '오염', what: '오염 좀비 · 보라 웅덩이', good: '의무 · 공병' },
  ambush: { name: '매복', what: '옆에서 늦게 파고드는 질주 · 독침', good: '정찰' },
  horde: { name: '큰 무리', what: '졸개 대군 + 거구', good: '중화기' },
  mix: { name: '겹침', what: '앞의 행렬을 섞는다', good: '고루 · 정찰' },
  king: { name: '대왕', what: '가장 큰 행렬 — 마을 문 앞까지', good: '고루' },
};
/* 청크 이름(정찰조가 있으면 방어 시트에 행렬 구성으로) */
export const RAID_CHUNK_NAME = { drill: '졸개 무리', wave: '무리', bruteLine: '거구 줄', rush: '질주 떼', elite: '정예 보스', spit: '독침', split: '분열 무리', toxic: '오염 무리', ambush: '옆 매복', horde: '큰 무리' };
/* 설계도(STORY.md 7.4 · 7.3 — 만드는 법): 행렬 k를 처음 직접 막으면 BLUEPRINTS[k−1]. 쓰는 곳(전술 장비 · 시설 2 · 3단계)은 단계 6 */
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
    c, k, L: raidL(k), look: raidLook(k), kind, kinds: mix || [kind],
    name: K.name, what: mix ? `${mix.map((m) => RAID_KINDS[m].name).join(' + ')} 행렬을 섞었어요` : K.what, good: K.good,
    plan: raidPlan(k, c), region: worldOf(raidLook(k)),
    lead: midBossLabel(midBossOf(BIOMES[worldOf(raidLook(k))].id)),   // 앞장선 지역 수문장(전투 보스와 같다 — battle/raid-session.js)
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
// Fixed-front settlement claim: current alert and unique attempt, including failed retries.
export function claimDirectRaidSettlement(d,c,k,id){const r=raidDue(d);if(!r||r.c!==c||r.k!==k||typeof id!=='string'||!id||!d.raid)return false;const seen=Array.isArray(d.raid.drSettled)?d.raid.drSettled:[];if(seen.includes(id))return false;d.raid.drSettled=[...seen,id].slice(-64);return true;}
export const raidDone = (d, c, k) => !!(d.raid && d.raid.c === c && d.raid.done && d.raid.done[raidL(k)]);
/* A real settlement (including an auto loss) can be a safe return.
   Direct loss leaves the alert live; a skipped alert is not a defense. */
export function firstRaidSafeReturn(d) {
  const r=d.raid;
  return r?.c===1 && ['direct','auto','hire','lost'].includes(r.done?.[raidL(1)]) && !raidDue(d);
}

/* 다음 밤 행렬(레벨 카드 · 마을): 진행 중인 회차에서 아직 경보가 오지 않은 첫 행렬과, 그 경보까지 깨야 할 레벨 수. 열둘을 다 맞았으면 null */
export function raidNext(d) {
  const c = maxCycle(d);
  const k = raidTop(d, c) + 1;
  if (k > RAID.n) return null;
  const L = raidL(k);
  const kind = RAID.kinds[k - 1];
  return { c, k, L, left: Math.max(1, L - cycMaxL(d, c)), name: RAID_KINDS[kind].name };
}

/* ---------- 수비대 ---------- */
export const guardOn = (d) => !!(d.guard && d.guard.n > 0);
/* 병력 상한 = 주민 ÷ 10(결성 10명 아래로는 보지 않는다 — 이미 더 많으면 줄지 않고 모집만 멈춘다) */
export const guardCap = (d) => Math.max(GUARD.form.n, Math.floor(townPop(d) / GUARD.capDiv));
export const unitSlots = (d) => GUARD.slots[Math.max(1, Math.min(4, townStage(d)))];
export const unitLv = (u) => Math.min(2 * u.grade, 1 + Math.floor((u.xp | 0) / GUARD.lvXp));
export const unitMax = (u) => unitLv(u) >= 2 * u.grade;
export const hurtN = (d) => (d.guard ? Math.min(d.guard.n - 1, d.guard.hurt | 0) : 0);
/* 방어전에 나가는 수비대(newRaid 옵션 — 다친 사람 · 다친 조 빼고) */
export function guardReady(d) {
  const g = d.guard;
  if (!g) return { n: GUARD.form.n, gun: GUARD.form.gun, armor: GUARD.form.armor, units: [] };
  return { n: Math.max(1, g.n - hurtN(d)), gun: g.gun, armor: g.armor, units: g.units.filter((u) => !(u.hurt > 0)).map((u) => ({ cls: u.cls, grade: u.grade })) };
}
export const classOpen = (d, cls) => !!(d.guard && d.guard.open.includes(cls));
export const hasScout = (d) => !!(d.guard && d.guard.units.some((u) => u.cls === 'scout' && !(u.hurt > 0)));
/* 정찰 보고(방어 시트): 정찰조(다치지 않은)가 있으면 그 행렬 우두머리의 패턴 이름. 판을 하나 만들어 읽는다(같은 c · k면 늘 같다 — 캐시) */
const scoutCache = new Map();
export function raidScout(d, c, k0) {
  if (!hasScout(d)) return { on: false, pats: [] };
  const k = raidK(k0), key = `${c}:${k}`;
  if (!scoutCache.has(key)) scoutCache.set(key, bossPats(newRaid({ c, k })).map((p) => ({ k: p.k, name: BOSS_PAT[p.k].name, up: p.up | 0 })));
  return { on: true, pats: scoutCache.get(key) };
}
export const bpCount = (d) => (d.guard ? Object.keys(d.guard.bp).filter((id) => BP[id]).length : 0);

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
const up = (x) => Math.max(1, Math.ceil(x));
/* 모집: { n(이번에 오는 수), coin } | null(상한) */
export function recruitCost(d, B = baseB(d)) {
  const g = d.guard;
  if (!g) return null;
  const n = Math.min(GUARD.recruit.n, guardCap(d) - g.n);
  return n > 0 ? { n, coin: up((B * GUARD.recruit.b * n) / GUARD.recruit.n) } : null;
}
/* 공용 장비(gun · armor) 다음 단계: { t, coin, parts } | null(최대) */
export function gearCost(d, id, B = baseB(d)) {
  const g = d.guard;
  if (!g) return null;
  const t = (g[id] | 0) + 1;
  if (t > GUARD.gear.max) return null;
  return { t, coin: up(B * GUARD.gear.b * t), parts: t >= GUARD.gear.partsFrom ? GUARD.gear.parts * (t - GUARD.gear.partsFrom + 1) : 0 };
}
export const unitCost = (d, B = baseB(d)) => ({ coin: up(B * GUARD.unit.b), parts: GUARD.unit.parts });
/* 승급: { to, coin, parts, bp(가져야 하는 설계도 수), ready(레벨이 상한), bpOk } | null(5등급) */
export function promoteCost(d, u, B = baseB(d)) {
  if (!u || u.grade >= 5) return null;
  const i = u.grade - 1;
  return { to: u.grade + 1, coin: up(B * GUARD.promote.b[i]), parts: GUARD.promote.parts[i], bp: GUARD.promote.bp[i], ready: unitMax(u), bpOk: bpCount(d) >= GUARD.promote.bp[i] };
}

/* ---------- 막사에서 하는 일(저장을 바꾼다 — 성공하면 { ok: true }, 아니면 { ok: false, why }) ---------- */
const pay = (d, coin, parts = 0, reason = '') => {
  if (d.coins < coin) return '코인이 모자라요';
  if ((d.parts | 0) < parts) return '부품이 모자라요';
  d.coins -= coin;
  d.parts = (d.parts | 0) - parts;
  partsEvent(d, reason, -parts);
  return '';
};
export function buyRecruit(d) {
  const c = recruitCost(d);
  if (!c) return { ok: false, why: '최대 병력이에요 — 주민이 늘면 더 모집할 수 있어요' };
  const why = pay(d, c.coin);
  if (why) return { ok: false, why };
  d.guard.n += c.n;
  return { ok: true, n: c.n };
}
export function buyGear(d, id) {
  if (id !== 'gun' && id !== 'armor') return { ok: false, why: '' };
  const c = gearCost(d, id);
  if (!c) return { ok: false, why: '가장 높은 단계예요' };
  const why = pay(d, c.coin, c.parts, 'guard-gear');
  if (why) return { ok: false, why };
  d.guard[id] = c.t;
  return { ok: true, t: c.t };
}
export function hireUnit(d, cls) {
  const g = d.guard;
  if (!g || !CLASS[cls]) return { ok: false, why: '' };
  if (!classOpen(d, cls)) return { ok: false, why: `${CLASS[cls].k}번째 밤 행렬 방어 성공 필요` };
  if (g.units.length >= unitSlots(d)) return { ok: false, why: '분대 칸이 다 찼어요 — 마을이 커지면 늘어요' };
  const c = unitCost(d);
  const why = pay(d, c.coin, c.parts, 'guard-unit');
  if (why) return { ok: false, why };
  g.uid = (g.uid | 0) + 1;
  g.units.push({ id: 'u' + g.uid, cls, grade: 1, lv: 1, xp: 0, kit: '', hurt: 0 });
  return { ok: true };
}
export function promoteUnit(d, uid) {
  const g = d.guard;
  const u = g && g.units.find((x) => x.id === uid);
  const c = promoteCost(d, u);
  if (!c) return { ok: false, why: '가장 높은 등급이에요' };
  if (!c.ready) return { ok: false, why: `레벨 ${2 * u.grade} 필요 (방어 성공 · 훈련으로 상승)` };
  if (!c.bpOk) return { ok: false, why: `설계도 ${c.bp}장이 있어야 해요` };
  const why = pay(d, c.coin, c.parts, 'guard-promote');
  if (why) return { ok: false, why };
  u.grade = c.to;
  u.lv = unitLv(u);
  return { ok: true, grade: u.grade };
}

/* ---------- 방어전 결과 ---------- */
/* 직접 막았을 때 받는 것(미리 보기 — 설계도는 '반드시'인지 '30%'인지) */
export function raidReward(d, c, k0, B = baseB(d)) {
  const k = raidK(k0);
  const own = BLUEPRINTS[k - 1];
  const have = !!(d.guard && d.guard.bp[own.id]);
  const left = BLUEPRINTS.filter((b) => !(d.guard && d.guard.bp[b.id])).length;
  return {
    coin: Math.round(GUARD.reward.coin * B), parts: GUARD.reward.parts, xp: GUARD.xp,
    bp: have ? (left ? 'chance' : '') : own.id, woke: c <= RESCUE.cycles ? GUARD.woke(k) : 0,
  };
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
/* 직접 막았다: 보상 · 경험치 · 병과 조 열림 · 기록 · 비상 끝. rnd = 0~1 난수(설계도 30% — 화면은 Math.random, 시험은 고정값).
   돌려주는 것: { coin, parts, bp, xp, woke, open(새로 열린 병과), rec(새로 든 기록) } */
export function winRaid(d, c, k0, rec = {}, rnd = Math.random) {
  const k = raidK(k0);
  syncRaid(d);
  const g = d.guard, R = d.raid;
  const rw = raidReward(d, c, k);
  d.coins += rw.coin;
  d.parts = (d.parts | 0) + rw.parts;
  partsEvent(d, 'raid-direct', rw.parts, { cycle: c, k });
  let bp = '';
  if (rw.bp === 'chance') {
    if (rnd() < GUARD.reward.bpAgain) { const left = BLUEPRINTS.filter((b) => !g.bp[b.id]); bp = left[Math.min(left.length - 1, Math.floor(rnd() * left.length))].id; }
  } else if (rw.bp) bp = rw.bp;
  if (bp) g.bp[bp] = 1;
  for (const u of g.units) if (!(u.hurt > 0)) { u.xp = (u.xp | 0) + rw.xp; u.lv = unitLv(u); }
  R.woke = (R.woke | 0) + rw.woke;
  const open = CLASSES.filter((x) => x.k === k && !g.open.includes(x.id)).map((x) => x.id);
  for (const id of open) g.open.push(id);
  const L = raidL(k);
  const was = R.rec[L] || {};
  const got = {};
  for (const key of ['p', 'a', 'f']) if (rec[key] && !was[key]) got[key] = 1;
  if (Object.keys(got).length) R.rec[L] = { ...was, ...got };
  if (R.c === c) R.done[L] = 'direct';
  return { coin: rw.coin, parts: rw.parts, bp, xp: rw.xp, woke: rw.woke, open, rec: got };
}
/* 주민 명부 '수비대' 장(STORY.md 6.4 · 7.6): 특별 전투 기록이 든 행렬 — 레벨 차례. 기록 글은 GUARD_REC(story.js) */
export function recList(d) {
  const rec = (d.raid && d.raid.rec) || {};
  return Object.keys(rec).map(Number).filter((L) => L > 0).sort((a, b) => a - b).map((L) => {
    const r = rec[L] || {}, k = Math.round(L / 5);
    return { L, k, name: RAID_KINDS[RAID.kinds[k - 1]] ? RAID_KINDS[RAID.kinds[k - 1]].name : '', got: ['p', 'a', 'f'].filter((x) => r[x]) };
  });
}
/* 직접 막다 졌다: 병력 20%(다친 사람이 이미 그만큼이면 그대로)와 가장 센 다치지 않은 조 하나가 출격 2번(의무조가 있으면 1번) 쉰다.
   수비대는 줄지 않는다. 다시 하기는 무료 — 비상은 그대로 */
export function loseRaid(d, less = 0) {
  syncRaid(d);
  const g = d.guard;
  if (!g) return { hurt: 0, unit: '' };
  const med = g.units.some((u) => u.cls === 'medic' && !(u.hurt > 0));
  const T = Math.max(1, (med ? GUARD.hurt.medic : GUARD.hurt.sorties) - Math.max(0, less | 0));   // 단계 6: 의무실 · 구급 상자는 한 번 빨리(defense.hurtLess — 1번 아래로는 안 간다)
  const before = g.hurt | 0;
  g.hurt = Math.min(g.n - 1, Math.max(before, Math.ceil(GUARD.hurt.frac * g.n)));
  if (g.hurt > 0) g.heal = Math.max(g.heal | 0, T);
  const pool = g.units.filter((u) => !(u.hurt > 0)).sort((a, b) => b.grade - a.grade || unitLv(b) - unitLv(a) || (a.id < b.id ? -1 : 1));
  const u = pool[0];
  if (u) u.hurt = T;
  return { hurt: g.hurt - before, unit: u ? u.id : '' };
}
/* 출격 한 번(캠페인 · 원정 — main.js begin): 부상이 한 출격만큼 낫는다 */
export function healSortie(d) {
  const g = d.guard;
  if (!g) return;
  if (g.heal > 0) { g.heal--; if (!g.heal) g.hurt = 0; }
  for (const u of g.units) if (u.hurt > 0) u.hurt--;
}

/* ---------- 결성 · 지나감 — 저장을 지금 진행에 맞춘다(불러온 뒤 · 판 끝마다, 멱등) ---------- */
function ensureRaid(d) {
  if (!d.raid || typeof d.raid !== 'object') d.raid = { c: raidCycle(d), done: {}, rec: {}, coin: [], woke: 0 };
  return d.raid;
}
/* 결성: 처음 경보가 온 행렬의 기본 수비대(raidtable.js — 새 저장은 결성 10명 · 총 · 방탄 1단계, 옛 저장은 그 행렬의 기본 수비대).
   앞의 행렬로 열리는 병과는 열어 둔다(옛 저장 — 그 행렬들을 막은 것으로) */
export function formGuard(c, k) {
  const row = c <= 1 && k <= 1 ? { ...GUARD.form, units: [] } : raidRow(c, k);
  const units = (Array.isArray(row.units) ? row.units : []).filter((u) => CLASS[u.cls] && (!['sniper','heavy'].includes(u.cls) || c > 1 || CLASS[u.cls].k < k)).map((u, i) => ({ id: 'u' + (i + 1), cls: u.cls, grade: Math.max(1, Math.min(5, u.grade | 0 || 1)), lv: 1, xp: 0, kit: '', hurt: 0 }));
  for (const u of units) { u.xp = (2 * u.grade - 1) * GUARD.lvXp; u.lv = unitLv(u); }
  const open = CLASSES.filter((x) => c > 1 || x.k < k || units.some((u) => u.cls === x.id)).map((x) => x.id);
  return { n: Math.max(GUARD.form.n, Math.round(row.n) || 0), hurt: 0, heal: 0, gun: Math.max(GUARD.form.gun, row.gun | 0), armor: Math.max(GUARD.form.armor, row.armor | 0), units, kits: {}, bp: {}, open, uid: units.length };
}
/* 진행에 맞춘다: 새 회차면 행렬 표가 다시 돈다(done을 비운다 — 기록 · B · 구한 주민은 그대로), 가장 늦게 온 경보 앞의 안 막은 행렬은 지나감,
   첫 경보가 오면 수비대 결성. 바뀐 것이 있으면 true */
export function syncRaid(d) {
  const had = JSON.stringify([d.raid || null, d.guard ? 1 : 0]);
  const R = ensureRaid(d);
  const c = raidCycle(d);
  // 단계 6: 막지 않은 채 지나간 행렬은 '정리할 것'(pend)으로 — defense.syncDefense가 수수료 · 보상 없는 자동 방어로 정리한다(수비대가 있을 때만)
  const pend = (pc, pk) => { if (!d.guard) return; if (!Array.isArray(R.pend)) R.pend = []; if (!R.pend.some((x) => x.c === pc && x.k === pk)) R.pend.push({ c: pc, k: pk }); };
  if (R.c !== c) {
    const ot = raidTop(d, R.c);   // 앞 회차의 마지막 행렬(대왕)이 남아 있었으면
    if (R.c < c && ot && !R.done[raidL(ot)]) pend(R.c, ot);
    R.c = c; R.done = {};
  }
  const top = raidTop(d, c);
  for (let k = 1; k < top; k++) if (!R.done[raidL(k)]) { R.done[raidL(k)] = 'pass'; pend(c, k); }
  if (top && !d.guard) d.guard = formGuard(c, top);
  return had !== JSON.stringify([d.raid, d.guard ? 1 : 0]);
}
/* ---------- 기본 수비대(STORY.md 7.9 — 방어전 표의 바탕) ----------
   '그때까지의 직접 방어 보상을 수비대에 다 쓴' 수비대: 결성(10명 · 1 · 1단계)에서 출발해 행렬을 모두 직접 막고, 다음 행렬 앞에서 받은 코인 · 부품을
   ① 병력 모집(상한 = 기대 주민 ÷ 10) ② 새로 열린 병과 조(저격 → 중화기 → 의무 → 공병 → 정찰, 칸까지) ③ 공용 장비(싼 쪽부터) 차례로 다 쓴다.
   기대 주민 = 그때까지의 레벨을 모두 별 2로 깬 구조 · 이주민 + 행렬에서 구한 주민, B = 그 레벨의 기대 정산(expectB). 승급은 넣지 않는다(바닥으로 둔다).
   회차는 이어서 센다(2회차 수비대 = 1회차 끝의 수비대 + 2회차 보상). 마을 단계(조 칸) = 1회차 1 · 2회차 3 · 3회차부터 4 */
const HIRE_ORDER = ['sniper', 'heavy', 'medic', 'engineer', 'scout'];
function popExp(c, L) {
  let pop = 0;
  for (let cc = 1; cc <= Math.min(c, RESCUE.cycles); cc++) {
    const top = cc < c ? 60 : L - 1;
    for (let l = 1; l <= top; l++) pop += popOfStars(l, 2);
  }
  return pop;
}
const popOfStars = (L, st) => {   // town.popOf(그대로 — 순환 import를 피해 여기서 같은 식)
  const t = levelTag(L).tag;
  const R = t === 'super' ? RESCUE.super : t === 'hard' ? RESCUE.hard : RESCUE.normal;
  return Math.round(R * RESCUE.star[st]) + (L <= C1_LEVELS && isWorldEnd(L) ? RESCUE.migrant * (worldOf(L) + 1) : 0);
};
export function baseGuards(cMax = 3) {
  const out = {};
  const g = { n: GUARD.form.n, gun: GUARD.form.gun, armor: GUARD.form.armor, units: [], coins: 0, parts: 0, open: [], woke: 0 };
  for (let c = 1; c <= cMax; c++) {
    out[c] = {};
    const stage = c === 1 ? 1 : c === 2 ? 3 : 4;
    for (let k = 1; k <= RAID.n; k++) {
      const L = raidL(k);
      const B = expectB(L - 1, c);
      if (!(c === 1 && k === 1)) {
        const cap = Math.max(GUARD.form.n, Math.floor((popExp(c, L) + g.woke) / GUARD.capDiv));
        while (g.n < cap) { const n = Math.min(GUARD.recruit.n, cap - g.n), cost = up((B * GUARD.recruit.b * n) / GUARD.recruit.n); if (g.coins < cost) break; g.coins -= cost; g.n += n; }
        for (const cls of HIRE_ORDER) {
          if (!g.open.includes(cls) || g.units.length >= GUARD.slots[stage] || g.units.some((u) => u.cls === cls)) continue;
          const cost = up(B * GUARD.unit.b);
          if (g.coins < cost || g.parts < GUARD.unit.parts) continue;
          g.coins -= cost; g.parts -= GUARD.unit.parts; g.units.push({ cls, grade: 1 });
        }
        for (;;) {
          const id = g.gun <= g.armor ? 'gun' : 'armor';
          const t = g[id] + 1;
          if (t > GUARD.gear.max) break;
          const cost = up(B * GUARD.gear.b * t), parts = t >= GUARD.gear.partsFrom ? GUARD.gear.parts * (t - GUARD.gear.partsFrom + 1) : 0;
          if (g.coins < cost || g.parts < parts) break;
          g.coins -= cost; g.parts -= parts; g[id] = t;
        }
      }
      out[c][k] = { n: g.n, gun: g.gun, armor: g.armor, units: g.units.map((u) => ({ ...u })) };
      g.coins += Math.round(GUARD.reward.coin * B);
      g.parts += GUARD.reward.parts;
      if (c <= RESCUE.cycles) g.woke += GUARD.woke(k);
      for (const x of CLASSES) if (x.k === k && !g.open.includes(x.id)) g.open.push(x.id);
    }
  }
  return out;
}

/* 결성 장면을 볼 차례인가(수비대가 생겼다) — store.sceneReached의 when.guard */
export const guardFormed = (d) => guardOn(d);
