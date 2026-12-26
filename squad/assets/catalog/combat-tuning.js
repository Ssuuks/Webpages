// Numeric tuning snapshot from legacy core/roster; no runtime or UI dependencies.
export const TRAP3 = {
  roll: { from: 5, p: 0.3, two: 13, v: 5, near: 46 },
  cart: { from: 7, p: 0.25 },
  fire: { from: 8, n: 2, w: 2.4, len: 5, hit: 0.05, rate: 0.2, foe: 1 },
  rock: { from: 13, p: 0.5, n: 3, r: 1.2, warn: 1, hit: 0.1, brute: 0.5 },
  // 81절(67.2 둘째 · 셋째 묶음): 치유 좀비 · 불 좀비 · 지뢰 줄 · 옆바람 판 · 대포 좀비 · 얼음 좀비 · 겹침
  heal: { from: 11, r: 3, v: 0.15 },
  firez: { from: 14, p: 0.25, every: 0.6, w: 1.4, len: 1.6, T: 2 },
  mine: { from: 17, p: 0.5, gap: 3.6, step: 1.1, r: 2, hit: 0.08 },
  wind: { from: 19, p: 0.4, v: 4, len: 18 },
  cannon: { from: 20, n: 1, ahead: 35, cd: 2.5, T: 1.2, r: 2, hit: 0.1 },
  ice: { from: 23, gun: 0.7, slow: 1.5, r: 1.5 },
  overlap: { from: 22, kinds: ['fireDrum', 'mineHorde', 'windSaw', 'shutterCart', 'rockThief'], horde: 6 },   // 84절 · 86절: 낙석 + 도둑(도둑은 서 있다 — 가장 좋은 칸 앞 자리에 돌이 떨어진다)
  // 83절(67.2 남은 것): 셔터 · 땅굴 좀비 · 보스 드럼통 굴리기 · 불 뿌리기
  shutter: { from: 15, p: 0.5, per: 3, open: 1.2, hp: 1 },
  mole: { from: 16, p: 0.4, rise: 6, warn: 0.9, r: 1.2, hit: 0.05 },   // 85절(warnprobe): 들썩임 0.6 → 0.9초 — 들썩임만 보고도 P14(옆으로 3.5m · 0.84초)
  bossRoll: { from: 13, n: 3, cd: 7, first: 3 },
  bossFire: { from: 18, cd: 8, first: 5, warn: 0.9, T: 4, w: 2.4, len: 6 },   // 85절(warnprobe): 예고 0.8 → 0.9초(남는 몫 +0.05초뿐이었다)
};

export const PHYS = { blast: 1, wall: 1.5, push: 0.8, near: 0.03, fire: 1, fuse: 1, melt: 1, saw: 1, sawBite: 0.5, sawRate: 1.5, sawHorde: { from: 7, p: 0.25, ahead: 6 }, snipe: 1, shatter: 2 };

export const WEAPON = [1, 1.35, 1.7, 2.1, 2.5, 2.8, 3.1, 3.4, 3.7, 4];

export const FOE_BASE = {
  grunt: { r: 0.42, spd: 3.2, home: 0.9, homeDist: 24 },
  runner: { r: 0.36, spd: 6.2, home: 2.8, homeDist: 26 },
  brute: { r: 0.95, spd: 1.6, home: 0.5, homeDist: 20 },
  spit: { r: 0.5, spd: 0, home: 0, homeDist: 0 },
};

export const FOE2 = {
  bomb: { from: 3, two: 14, hp: 1.2, spd: 4.4, home: 1.8, hit: 0.08, near: 0.03, r: 2.2, dmg: 1.5 },
  leap: { from: 10, n: 2, three: 20, hp: 1.5, at: 11, crouch: 0.45, dist: 6, T: 0.35 },
  thief: { from: 14, two: 24, hp: 1.2, ahead: 4, near: 40, drain: 0.35 },
};

export const AMMO_NUM = {
  pierce: { dmg: 0.96, pierce: 0.6 },
  burst: { range: 27, splash: 0.35, r: 1 },
  rapid: { dmg: 1.15, range: 24 },
  frost: { dmg: 0.97, slow: 0.25, T: 0.8 },
  shock: { chain: 0.4 },
  acid: { acid: 0.03 },
  cure: { cure: 0.1 },
};

// Live ammo numbers for both modes, one row per tier: [base, first evolution, second evolution].
// The catalogs build the effects from this table and `ammoLiveText` writes the player text from it, so text and
// battle cannot drift. AMMO_NUM above is the archived rule's data (oracle hashes read it) and is not used in battle.
export const AMMO_LIVE = {
  pierce: [{ hits: 2, retain: 0.8 }, { hits: 3, retain: 0.8 }, { hits: 4, retain: 0.8 }],
  burst: [{ share: 0.35, r: 1 }, { share: 0.42, r: 1.5 }, { share: 0.52, r: 2 }],
  rapid: [{ rate: 1.2, power: 1 }, { rate: 1.35, power: 1.05 }, { rate: 1.5, power: 1.12 }],
  frost: [{ slow: 0.7, time: 2 }, { slow: 0.75, time: 2.4 }, { slow: 0.8, time: 2.8 }],   // ordinary foes; bosses keep 25% 0.8s / 31% 1.05s / 38% 1.35s
  shock: [{ share: 0.4, r: 2, arcs: 1 }, { share: 0.46, r: 2.7, arcs: 1 }, { share: 0.38, r: 2.3, arcs: 3 }],
  acid: [{ dps: 10, time: 3 }, { dps: 13, time: 4 }, { dps: 16, time: 5 }],   // dps = base attacks each second: 기관단총 10 rounds, 산탄총·소총 2.5 (GUN_ROUND)
};
/** Damage of one round of each body gun, in units of the soldier's base attack (roster keys). On-hit ammo effects (burst, shock, acid)
 *  read the base attack, not the round, so with a heavier round the same effect is a smaller part of that round. The two slow guns fire
 *  heavy rounds, which leaves ammo effects to the fast 기관단총 (2026-12-26 user decision). */
export const GUN_ROUND = Object.freeze({ rifle: 1, shotgun: 4, marksman: 4 });
/** Guns that pierce without pierce ammo: `hits` bodies per round, each next one taking `retain`. Pierce ammo adds on top.
 *  산탄총 is the area gun: strong through a crowd, weak on one body (2026-12-23 user decision). The extra bodies count in the gun's
 *  damage budget (growth.js BODY_WEAPON_TUNING `bodies`). */
export const GUN_PIERCE = Object.freeze({ shotgun: Object.freeze({ hits: 3, retain: 0.8 }) });
/** Player text of one ammo tier (0 base, 1·2 evolutions) for the gun in use. `cure` keeps its own text in main.js. */
export function ammoLiveText(id, tier = 0, gun = 'rifle') {
  const v = AMMO_LIVE[id]?.[tier], pc = x => Math.round(x * 100);
  if (!v) return '';
  const key = Object.hasOwn(GUN_ROUND, gun) ? gun : 'rifle', round = GUN_ROUND[key];
  if (id === 'pierce') {
    const n = v.hits - 1 + (GUN_PIERCE[key]?.hits ?? 1) - 1, each = Array.from({ length: n }, (_, i) => pc(v.retain ** (i + 1)) + '%');
    return n > 1 ? `뒤의 좀비 ${n}마리까지 관통 (관통 피해 ${each.join(' → ')})` : `뒤의 좀비 1마리까지 관통 (관통 피해 ${each[0]})`;
  }
  if (id === 'burst') return `맞은 자리 주변 ${v.r}m에 ${pc(v.share / round)}% 피해`;
  if (id === 'rapid') return `연사 속도 +${pc(v.rate - 1)}%${v.power > 1 ? ` · 총알 피해 +${pc(v.power - 1)}%` : ''}`;
  if (id === 'frost') return `맞은 좀비가 ${v.time}초 동안 ${pc(v.slow)}% 느려져요 (보스는 조금만)`;
  if (id === 'shock') return `가까운 좀비 ${v.arcs}마리${v.arcs > 1 ? '까지' : '에'} ${pc(v.share / round)}% 피해 전이`;
  return `${v.time}초간 지속 피해 (초당 ${Math.round(v.dps / round * 10) / 10}발분)`;
}

// G02-FUT-REVIVE: provisional balance inputs shared by catalog and roster descriptions.
// The basis/method/threshold contracts live in battle-growth; these values can be tuned without engine changes.
export const RECOVERY_TUNING=Object.freeze({supply:1,medic:.5,transfusion:.3,transfusionThreshold:.5});
