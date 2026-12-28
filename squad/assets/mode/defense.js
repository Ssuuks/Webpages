// G03 selection and fixed-front admission; shared deterministic generation is supplied by explicit ports.
import {clamp} from '../kernel/math.js';
import {MAX_N} from '../battle/geometry.js';
import {FOE_BASE} from '../catalog/combat-tuning.js';
import {HEROES} from '../roster.js';
import {resolveFacilityLayout} from '../facilities.js';

/** 회차 · 단계에 맞는 방어전 기준 병력과 장비(표에 없으면 가까운 회차에서 늘려 잡는다). */
export function selectRaidRow(c0,k0,{table:RAIDT,sim:SIM,raid:RAID,raidK}) {
  const c = Math.max(1, Math.floor(c0) || 1), k = raidK(k0);
  const T = RAIDT && RAIDT.sim === SIM && RAIDT.rows ? RAIDT.rows : {};
  if (T[c] && T[c][k]) return T[c][k];
  let top = 0;
  for (const key in T) if (+key < c && +key > top && T[key][k]) top = +key;
  if (top) { const r = T[top][k]; return { ...r, mul: (r.mul || 1) * Math.pow(RAID.cycStep, c - top) }; }
  return { n: 10 + 4 * (k - 1) + 30 * (c - 1), gun: Math.min(RAID.gunMax, 1 + Math.floor((k - 1) / 2) + 4 * (c - 1)), armor: Math.min(RAID.gunMax, 1 + Math.floor((k - 1) / 2) + 4 * (c - 1)), units: [], mul: 1 };
}

/** 방어전 단계에 섞여 나오는 적 무리 종류. */
export function selectRaidMix(k0,c,{raid:RAID,raidK,shuffle,hash,version:VERSION}) {
  const k = raidK(k0);
  const kind = RAID.kinds[k - 1];
  if (kind !== 'mix') return [kind];
  if (c <= 1 && RAID.nights[k]) return RAID.nights[k].mix.slice();
  return shuffle({ rs: hash(VERSION, 'raidmix', Math.max(1, c | 0), k) }, RAID.kinds.slice(1, 8)).slice(0, RAID.mixOf[k]);
}

/** 무리 종류에 맞춰 적 물결의 차례를 정한다. */
export function selectRaidPlan(k0,c,{raid:RAID,raidK,raidMix}) {
  const k = raidK(k0);
  if (c <= 1 && RAID.nights[k]) return RAID.nights[k].plan.slice();
  const kinds = raidMix(k, c);
  if (kinds.length === 1) return RAID.plan[kinds[0]].slice();
  const out = [];
  for (let i = 0; out.length < 3; i++) { const pl = RAID.plan[kinds[i % kinds.length]]; out.push(pl[Math.floor(i / kinds.length) % pl.length]); }
  return out;
}

/** 수비대 · 장비 · 시설을 반영한 방어전 시작 상태를 만든다. */
export function prepareRaidScreen(opt,{buildRaid,newGame,raid:RAID,raidSp:RAID_SP,spMax:SP_MAX,spLvMax,raidRow,raidK,dps}) {
  const whole = (v, a, b) => clamp(Math.floor(Number(v)) || a, a, b);
  const lv = buildRaid(opt.k, opt.c);
  const n = whole(opt.n, 1, MAX_N);
  const lead = opt.lead && HEROES[opt.lead.id] ? { id: opt.lead.id, lv: whole(opt.lead.lv, 1, 10) } : null;
  const s = newGame(lv, { start: n, fire: whole(opt.gun, 0, RAID.gunMax), hero: lead });
  s.mode = 'raid';
  s.raid = { k: lv.raid.k, c: lv.raid.c, armor: whole(opt.armor, 0, RAID.gunMax), wall: 0, flare: 0, crew: {} };
  if (opt.flare) s.raid.flare = whole(opt.flare, 0, RAID.spLv.length);
  if (opt.flare) s.bossHp = Math.max(30, Math.round(s.bossHp * (1 - RAID.flare * whole(opt.flare, 0, RAID.spLv.length))));
  // 분대: 병과마다 하나(저격 → 중화기 → 의무 차례로 SP_MAX까지), 공병은 바리케이드, 정찰은 조명탄
  const best = {};
  for (const u of Array.isArray(opt.units) ? opt.units : []) if (u && typeof u === 'object') best[u.cls] = Math.max(best[u.cls] || 0, whole(u.grade, 1, RAID.spLv.length));
  for (const cls of Object.keys(RAID_SP)) if (best[cls] && s.squad.sp.length < SP_MAX) s.squad.sp.push({ id: s.nextId++, k: RAID_SP[cls], cd: 0.6, lv: Math.min(spLvMax(s), RAID.spLv[best[cls] - 1]) });
  s.raid.crew = best;   // 함께 나간 분대와 등급(결과 화면의 활약)
  if (best.engineer) s.raid.wall = Math.max(2, Math.round(n * RAID.wall * best.engineer));
  if (opt.fixedFront === true) initRaidFront(s,lv,{raidRow,raidK,dps,breach:RAID.breach,folk:opt.call?{...RAID.folk,reach:RAID.folk.call}:RAID.folk});
  if (Array.isArray(opt.facilities) && opt.facilities.length) s.raid.facilities=resolveFacilityLayout(opt.facilities);
  return s;
}

/* D8: stationary world. */
/* passed: 이만큼 뒤로 가면 몸 전체가 방어선(lineZ)을 넘었고 더는 부대에 닿을 수 없다. */
const RAID_FRONT = Object.freeze({ spawnZ: 36, lineZ: -2, passed: 3.2 });

/** 방어선이 뚫리는 돌파 수: 그 밤에 오는 적의 일정 몫(바닥값 있음). 홀린 주민과 보스가 부른 것은 들어가지 않는다. */
export const breachLimit = (breach, wave) => Math.max(breach.min, Math.ceil(wave * breach.share));

/** 홀린 주민 한 무리의 사람 수(시작 병력에 비례). */
export const folkSize = (folk, start) => Math.max(folk.min, Math.round(start * folk.frac));
/** 홀린 주민 무리의 차례: 우두머리가 나오기 전에 모두 도착하도록 고르게 나눈다. 밤마다 좌우를 바꾼다(난수 없음). */
export function planFolk(folk,{start,k,bossAt,spawnZ}) {
  if (!folk || !(folk.groups > 0)) return [];
  const n = folkSize(folk, start), side = k % 2 ? 1 : -1;
  const last = bossAt - (spawnZ - folk.meetZ) / folk.speed - 1, span = Math.max(0, last - folk.first);
  return Array.from({ length: folk.groups }, (_, i) => ({
    n, at: folk.first + (folk.groups > 1 ? span * i / (folk.groups - 1) : 0),
    x: side * folk.lanes[(i + k) % folk.lanes.length], z: spawnZ,
  }));
}

/* 무리 좀비로 나누는 보통 적과, 나뉜 몸이 벌려 서는 폭 · 뒤따르는 간격(초). */
const MOB = Object.freeze({ grunt: 'mob', runner: 'mob-runner' }), MOB_STEP = 1.1, MOB_LATE = 0.16;
/** 보통 적 하나를 crowd명의 약한 무리 좀비로 나눈다. 체력의 합은 그대로고, 정예 · 거구 · 독침병은 나누지 않는다. */
export function spreadBodies(foes, crowd, nextId) {
  let owed = 0;
  return foes.flatMap((f) => {
    if (crowd <= 1 || f.elite || f.as || !MOB[f.kind]) return [{ foe: f, late: 0 }];
    owed += crowd;
    const n = Math.max(1, Math.floor(owed)), side = f.id % 2 ? 1 : -1;
    owed -= n;
    return Array.from({ length: n }, (_, i) => ({ late: i * MOB_LATE,
      foe: { ...f, id: i ? nextId() : f.id, as: MOB[f.kind], hp: f.hp / n, x: clamp(f.x + side * (i % 2 ? 1 : -1) * Math.ceil(i / 2) * MOB_STEP, -4.4, 4.4) } }));
  });
}

function initRaidFront(s,lv,{raidRow,raidK,dps,folk,breach}) {
  const first = Math.min(...lv.foes.map(f => f.z)), last = Math.max(...lv.foes.map(f => f.z));
  const bossAt = s.arenaZ / s.speed;
  // Provisional stationary-wave budget, independent of the player's current upgrades.
  // Preserve the flare reduction and the old wave composition, not the runner HP budget.
  const ref = raidRow(s.raid.c, s.raid.k), refD = dps(ref.n, 0, ref.gun);
  const raw = lv.foes.reduce((n, f) => n + f.hp, 0);
  const p = Math.min(1, Math.max(0, (ref.n - 10) / 161));
  const tune = ref.front || { wave: 1, boss: 1 };   // 밤마다의 세기는 기준 수비대와 한 줄에 적는다(raidtable.js)
  const scale = refD * (12 + 18 * p) / Math.max(1, raw) * tune.wave;
  s.bossHp = Math.max(30, Math.round(s.bossHp * refD * (6 + 2 * p) / lv.bossHp * tune.boss));
  s.bossRef = ref.n;
  const pending = spreadBodies(s.foes, tune.crowd || 1, () => s.nextId++).map(({ foe: f, late }) => {
    const at = 0.5 + (f.z - first) / Math.max(1, last - first) * (bossAt - 11) + late;
    const hp = Math.max(1, Math.round(f.hp * scale));
    const foe = { ...f, hp, max: hp, z: RAID_FRONT.spawnZ, awake: true, spd: f.kind === 'spit' ? 4 : f.spd + 2 };
    // Gate thieves have no gate to steal from; retain the enemy as a normal advancing grunt.
    if (foe.elite === 'thief') { delete foe.elite; delete foe.row; delete foe.ci; foe.spd = FOE_BASE.grunt.spd + 2; }
    return { at, foe };
  }).sort((a, b) => a.at - b.at || a.foe.id - b.foe.id);
  s.raid.front = { bite: tune.bite || 1, blow: tune.blow, pending, bossAt: s.arenaZ / s.speed, spawnZ: RAID_FRONT.spawnZ, lineZ: RAID_FRONT.lineZ, passed: RAID_FRONT.passed,
    breachLimit: breachLimit(breach, pending.length),
    folkRule: folk, folk: planFolk(folk, { start: s.squad.n, k: raidK(s.raid.k), bossAt: s.arenaZ / s.speed, spawnZ: RAID_FRONT.spawnZ }) };
  s.squad.z = 0;
  s.squad.vz = 0;
  s.stopZ = 0;
  // No travelling gates or road traps. Candidate difficulty requires independent calibration.
  s.rows = []; s.foes = []; s.props = []; s.saws = []; s.marks = [];
  delete s.mines; delete s.flames; delete s.rocks; delete s.winds;
}


