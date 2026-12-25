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
  return shuffle({ rs: hash(VERSION, 'raidmix', Math.max(1, c | 0), k) }, RAID.kinds.slice(1, 8)).slice(0, RAID.mixOf[k]);
}

/** 무리 종류에 맞춰 적 물결의 차례를 정한다. */
export function selectRaidPlan(k0,c,{raid:RAID,raidK,raidMix}) {
  const k = raidK(k0);
  const kinds = raidMix(k, c);
  if (kinds.length === 1) return RAID.plan[kinds[0]].slice();
  const out = [];
  for (let i = 0; out.length < 3; i++) { const pl = RAID.plan[kinds[i % kinds.length]]; out.push(pl[Math.floor(i / kinds.length) % pl.length]); }
  return out;
}

/** 수비대 · 장비 · 시설을 반영한 방어전 시작 상태를 만든다. */
export function prepareRaidScreen(opt,{buildRaid,newGame,raid:RAID,raidSp:RAID_SP,spMax:SP_MAX,spLvMax,raidRow,raidK,dps}) {
  const dr=opt.fixedFront===true&&!opt.fix&&Array.isArray(opt.facilities)&&opt.facilities.some(f=>f&&f.level>0);
  if(dr)opt={...opt,fire:opt.facilityAmmo??0,wall:0,lamp:0,medic:0};
  const lv = buildRaid(opt.k, opt.c, { fix: !!opt.fix });
  const F = RAID.fac;
  const n1 = clamp(Math.floor(Number(opt.n)) || 1, 1, MAX_N);
  const n = opt.guardN ? Math.min(MAX_N, n1 + Math.max(1, Math.round(n1 * F.guardN))) : n1;
  const lead = opt.lead && HEROES[opt.lead.id] ? { id: opt.lead.id, lv: RAID.heroLv } : null;
  const fire = clamp(Math.floor(Number(opt.gun)) || 0, 0, RAID.gunMax) + clamp(Math.floor(Number(opt.fire)) || 0, 0, 5);
  const s = newGame(lv, { start: n, fire, hero: lead });
  s.mode = 'raid';
  s.raid = { k: lv.raid.k, c: lv.raid.c, armor: clamp(Math.floor(Number(opt.armor)) || 0, 0, RAID.gunMax) + clamp(Math.floor(Number(opt.armorUp)) || 0, 0, 5), wall: 0 };
  if (lv.raid.fix) s.raid.fix = 1;
  const lamp = clamp(Math.floor(Number(opt.lamp)) || 0, 0, 3);
  if (lamp) { const m = 1 - F.lamp * lamp; for (const f of s.foes) f.hp = f.max = Math.max(1, Math.round(f.hp * m)); for (const pr of s.props) if (pr.max > 0) pr.hp = pr.max = Math.max(1, Math.round(pr.max * m)); }
  if (opt.flare) s.bossHp = Math.max(30, Math.round(s.bossHp * (1 - F.flare)));
  // 병과 조: 병과마다 가장 높은 등급의 조 하나(저격 → 중화기 → 의무 차례로 SP_MAX까지), 공병은 바리케이드
  const best = {};
  for (const u of Array.isArray(opt.units) ? opt.units : []) {
    if (!u || typeof u !== 'object') continue;
    const gr = clamp(Math.floor(Number(u.grade)) || 1, 1, RAID.spLv.length);
    if (!(best[u.cls] >= gr)) best[u.cls] = gr;
  }
  const spUp = opt.spUp && typeof opt.spUp === 'object' ? opt.spUp : {};   // 망원경 · 예비 탄통: 그 병과 특수병 +1레벨
  for (const cls of Object.keys(RAID_SP)) if (best[cls] && s.squad.sp.length < SP_MAX) s.squad.sp.push({ id: s.nextId++, k: RAID_SP[cls], cd: 0.6, lv: Math.min(spLvMax(s), RAID.spLv[best[cls] - 1] + (spUp[cls] ? 1 : 0)) });
  if (opt.medic && !best.medic && s.squad.sp.length < SP_MAX) s.squad.sp.push({ id: s.nextId++, k: 'medic', cd: 0.6, lv: 1 });
  if (best.engineer) s.raid.wall = Math.max(2, Math.round(n * RAID.wall * best.engineer));
  const wl = clamp(Math.floor(Number(opt.wall)) || 0, 0, 3);
  if (wl) s.raid.wall += Math.max(2, Math.round(n * F.wall * wl));
  if (opt.fixedFront === true && !s.raid.fix) initRaidFront(s,lamp,lv,{raidRow,raidK,dps,folk:RAID.folk});
  if(dr)s.raid.facilities=resolveFacilityLayout(opt.facilities);
  return s;
}

/* D8: opt-in candidate, stationary world. The legacy raid table remains a
   comparison baseline, not a measured fixed-front difficulty table. */
const RAID_FRONT = Object.freeze({ spawnZ: 36, lineZ: -2 });

// D8: all 36 independently verified candidates (Test B, #117 comment 7506558825).
// Separate from RAID_TABLE: legacy raid/automatic defense must not inherit these.
// 2026-12-26: 1:6 · 1:8 · 1:9 낮춤 — 방어전은 막아야 다음 레벨이 열리는데 표준 수비대로 이길 수 없던 밤(tools/raid-balance.mjs).
const RAID_FRONT_TUNE = Object.freeze({
  '1:1': Object.freeze({ wave: 1.23, boss: 1.1 }),
  '1:2': Object.freeze({ wave: 2.2, boss: 1 }),
  '1:3': Object.freeze({ wave: 2, boss: 1 }),
  '1:4': Object.freeze({ wave: 1.487, boss: 1 }),
  '1:5': Object.freeze({ wave: 1.33, boss: 1 }),
  '1:6': Object.freeze({ wave: 1.87, boss: 1 }),
  '1:7': Object.freeze({ wave: 0.975, boss: 1 }),
  '1:8': Object.freeze({ wave: 2.14, boss: 1 }),
  '1:9': Object.freeze({ wave: 1.94, boss: 1 }),
  '1:10': Object.freeze({ wave: 1.538, boss: 1 }),
  '1:11': Object.freeze({ wave: 1.104, boss: 1 }),
  '1:12': Object.freeze({ wave: 2.288, boss: 1 }),
  '2:1': Object.freeze({ wave: 1.937, boss: 1 }),
  '2:2': Object.freeze({ wave: 1.945, boss: 1 }),
  '2:3': Object.freeze({ wave: 1.45, boss: 1.15 }),
  '2:4': Object.freeze({ wave: 1.35, boss: 1 }),
  '2:5': Object.freeze({ wave: 1.276, boss: 1 }),
  '2:6': Object.freeze({ wave: 1.6, boss: 1 }),
  '2:7': Object.freeze({ wave: 1.19, boss: 1 }),
  '2:8': Object.freeze({ wave: 2.218, boss: 1 }),
  '2:9': Object.freeze({ wave: 2.897, boss: 1 }),
  '2:10': Object.freeze({ wave: 1.538, boss: 1 }),
  '2:11': Object.freeze({ wave: 1.246, boss: 1 }),
  '2:12': Object.freeze({ wave: 2.388, boss: 1 }),
  '3:1': Object.freeze({ wave: 1.119, boss: 0.65 }),
  '3:2': Object.freeze({ wave: 1.672, boss: 0.38 }),
  '3:3': Object.freeze({ wave: 1.116, boss: 1 }),
  '3:4': Object.freeze({ wave: 1.122, boss: 1 }),
  '3:5': Object.freeze({ wave: 1.177, boss: 1.3 }),
  '3:6': Object.freeze({ wave: 1.321, boss: 1 }),
  '3:7': Object.freeze({ wave: 1.069, boss: 1 }),
  '3:8': Object.freeze({ wave: 1.785, boss: 1.1 }),
  '3:9': Object.freeze({ wave: 1.538, boss: 1 }),
  '3:10': Object.freeze({ wave: 1.538, boss: 1 }),
  '3:11': Object.freeze({ wave: 1.35, boss: 1 }),
  '3:12': Object.freeze({ wave: 1.735, boss: 0.7 }),
});

function raidFrontTuning(c,k,{raidRow,raidK}) {
  const key = Math.max(1, Math.floor(c) || 1) + ':' + raidK(k);
  // A table row may carry its own wave and boss tuning.
  const override = raidRow(c, k).front;
  if (override && Number.isFinite(override.wave) && override.wave > 0 &&
      Number.isFinite(override.boss) && override.boss > 0) return { wave: override.wave, boss: override.boss };
  return { ...(RAID_FRONT_TUNE[key] || { wave: 1, boss: 1 }) };
}

/** 홀린 주민 무리의 차례: 우두머리가 나오기 전에 모두 도착하도록 고르게 나눈다. 밤마다 좌우를 바꾼다(난수 없음). */
export function planFolk(folk,{start,k,bossAt,spawnZ}) {
  if (!folk || !(folk.groups > 0)) return [];
  const n = Math.max(folk.min, Math.round(start * folk.frac)), side = k % 2 ? 1 : -1;
  const last = bossAt - (spawnZ - folk.meetZ) / folk.speed - 1, span = Math.max(0, last - folk.first);
  return Array.from({ length: folk.groups }, (_, i) => ({
    n, at: folk.first + (folk.groups > 1 ? span * i / (folk.groups - 1) : 0),
    x: side * folk.lanes[(i + k) % folk.lanes.length], z: spawnZ,
  }));
}

function initRaidFront(s,lamp,lv,{raidRow,raidK,dps,folk}) {
  const first = Math.min(...lv.foes.map(f => f.z)), last = Math.max(...lv.foes.map(f => f.z));
  const bossAt = s.arenaZ / s.speed;
  // Provisional stationary-wave budget, independent of the player's current upgrades.
  // Preserve the lamp/flare reductions and the old wave composition, not the runner HP budget.
  const ref = raidRow(s.raid.c, s.raid.k), refD = dps(ref.n, 0, ref.gun);
  const raw = lv.foes.reduce((n, f) => n + f.hp, 0);
  const p = Math.min(1, Math.max(0, (ref.n - 10) / 161));
  const tune = raidFrontTuning(s.raid.c,s.raid.k,{raidRow,raidK});
  const scale = refD * (12 + 18 * p) / Math.max(1, raw) * tune.wave;
  s.bossHp = Math.max(30, Math.round(s.bossHp * refD * (6 + 2 * p) / lv.bossHp * tune.boss));
  s.bossRef = ref.n;
  const pending = s.foes.map((f) => {
    const at = 0.5 + (f.z - first) / Math.max(1, last - first) * (bossAt - 11);
    const hp = Math.max(1, Math.round(f.hp * scale));
    const foe = { ...f, hp, max: hp, z: RAID_FRONT.spawnZ, awake: true, spd: f.kind === 'spit' ? 4 : f.spd + 2 };
    // Gate thieves have no gate to steal from; retain the enemy as a normal advancing grunt.
    if (foe.elite === 'thief') { delete foe.elite; delete foe.row; delete foe.ci; foe.spd = FOE_BASE.grunt.spd + 2; }
    return { at, foe };
  }).sort((a, b) => a.at - b.at || a.foe.id - b.foe.id);
  s.raid.front = { pending, bossAt: s.arenaZ / s.speed, spawnZ: RAID_FRONT.spawnZ, lineZ: RAID_FRONT.lineZ, lamp,
    folkRule: folk, folk: planFolk(folk, { start: s.squad.n, k: raidK(s.raid.k), bossAt: s.arenaZ / s.speed, spawnZ: RAID_FRONT.spawnZ }) };
  s.squad.z = 0;
  s.squad.vz = 0;
  s.stopZ = 0;
  // No travelling gates or road traps. Candidate difficulty requires independent calibration.
  s.rows = []; s.foes = []; s.props = []; s.saws = []; s.marks = [];
  delete s.mines; delete s.flames; delete s.rocks; delete s.winds;
}


