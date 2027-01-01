// CD-E06-C production enemy definitions. Numbers are provisional until CD-BAL.
// Legacy IDs are bindings, not runtime branches. No asset or encounter activation here.
import { drumExplosion, drumContact, crashContact } from './battle-field.js';
const source = 'catalog/battle-foes.js';
const d = (namespace, key, data, origin = key) => ({ namespace, id: namespace + ':' + key, source: source + '#' + origin, data });
const S = value => ({ value, unit: 'Sec' }), M = value => ({ value, unit: 'M' });
const A = key => 'l2ability:c-' + key, E = key => 'l2effect:c-' + key, F = key => 'bfoe:' + key;
const direct = ['l2effect:direct'], instant = { kind: 'instant' };
const near = mode => ({ mode, select: 'nearest' });
const circle = (radius, maxTargets = 8) => ({ kind: 'circle', radius: M(radius), maxTargets });
const line = (length, width) => ({ kind: 'line', length: M(length), width: M(width), maxTargets: 8 });
const COMBO_ROLES = ['corner', 'patrol', 'rewind', 'forget', 'overwork', 'spotlight'];
const area = (delay, pulses = 1, interval = 0, anchor = 'fixed') => ({ kind: 'area', delay: S(delay), pulses, interval: S(interval), anchor });
const ab = (key, data, origin) => {
  const value = {
  attackType: 'l2attack:heavy', coefficient: 1, period: S(0.5), range: M(4), targeting: near('target'), filter: 'hostile',
  volley: { count: 1, spreadDeg: 0 }, burst: { count: 1, interval: S(0) }, shape: { kind: 'single' },
  delivery: instant, effects: direct, ...data
  };
  if (value.attackType === undefined) delete value.attackType;
  return d('l2ability', 'c-' + key, value, origin);
};
const effect = (key, data) => d('l2effect', 'c-' + key, { trigger: 'hit', to: 'target', ...data });
const refresh = { policy: 'refresh', max: 1 };
const point = (radius, delay = 0, pulses = 1, interval = 0) => ({
  targeting: near('point'), range: M(40), shape: circle(radius), delivery: delay || pulses > 1 ? area(delay, pulses, interval) : instant
});
const event = (radius, delay = 0, pulses = 1, interval = 0) => ({
  targeting: { mode: 'self' }, range: M(radius), shape: circle(radius), delivery: delay || pulses > 1 ? area(delay, pulses, interval) : instant
});
const friendly = { filter: 'friendly', targetLabels: ['foe'] };
export const l2 = [
  effect('mycelium', { op: { kind: 'hp', mode: 'damage', basis: 'attack', factor: 0.2 }, duration: S(3), interval: S(0.5), group: 'mycelium-contact', stacking: refresh }),
  effect('mend', { op: { kind: 'hp', mode: 'heal', basis: 'maxHp', factor: 0.04 } }),
  effect('officer', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 1.25 }, duration: S(1), group: 'officer-command', stacking: refresh }),
  effect('ice-death', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.6 }, duration: S(1.5), group: 'ice-death', stacking: refresh }),
  ab('bite', { attackType: 'l2attack:light', range: M(2.5) }, 'FOE_BASE/contact'),
  ab('mob-bite', { attackType: 'l2attack:light', range: M(2.5) }),
  ab('brute-bite', { attackType: 'l2attack:light', range: M(2.5) }),
  ab('mycelium-bite', { attackType: 'l2attack:light', range: M(2.5), effects: [...direct, E('mycelium')] }),
  ab('spit', { ...point(1.2, 0.9), range: M(18), period: S(2.4), coefficient: 1.1 }),
  ab('toxic-pool', { ...event(1.5, 0.8, 5, 0.5), coefficient: 0.35 }),
  ab('bomb-hostile', { ...event(2.2), coefficient: 0.8 }),
  ab('bomb-dodge-hostile', { ...event(2.2), coefficient: 0.8 }),
  ab('bomb-collateral', { ...event(2.2), targetLabels: ['foe','boss','prop'], coefficient: 1.5 }),
  ab('leap', { ...event(1.2), coefficient: 1.2 }),
  // 5% of the largest HP a second. A flat 2 HP a pulse healed nothing on a road of 100-400 HP bodies; the 15% of the old endless rule
  // left a whole night of the wall standing (1-10).
  ab('heal', { attackType: undefined, ...event(3), ...friendly, coefficient: 0.5, period: S(0.8), effects: [E('mend')] }),
  ab('fire-trail', { ...event(0.8, 0.1, 4, 0.5), period: S(0.8), coefficient: 0.25 }),
  ab('fire-death', { ...event(1.2, 0.2, 5, 0.5), coefficient: 0.35 }),
  ab('emerge', { ...event(1.2), coefficient: 1.2 }),
  ab('cannon', { ...point(2, 1.2), range: M(30), period: S(2.5), coefficient: 1.6 }),
  ab('ice-death', { attackType: undefined, ...event(1.5), ...friendly, coefficient: 0, effects: [E('ice-death')] }),
  ab('officer', { attackType: undefined, ...event(4), ...friendly, coefficient: 0, period: S(0.5), delivery: area(0, 1, 0, 'source'), effects: [E('officer')] }),
  // The telegraph draws these exact shapes; repeats get fresh warnings, not hidden second impacts.
  ab('clash', { range: M(8), period: S(0.5), coefficient: 2 }),
  ab('slam', { targeting: near('point'), range: M(40), shape: line(26, 3.3) }),
  ab('volley', { ...point(1.2, 0.3), coefficient: 0.8 }),
  ab('line', { ...point(1), coefficient: 0 }),
  ab('charge', { targeting: near('point'), range: M(40), shape: line(12, 3.3), coefficient: 1.5 }),
  // 5.2 m: a full-size squad standing in the middle can still leave it on either side (6.6 m reached past the road edge).
  ab('wide', { targeting: near('point'), range: M(40), shape: line(26, 5.2), coefficient: 1.25 }),
  ab('double', { targeting: near('point'), range: M(40), shape: line(26, 3.3) }),
  ab('drumroll', { ...point(1), coefficient: 0 }),
  // Boss duels (boss-duel.js). Lane strikes of a combo, melee swing, jump, and the blast of a broken thrown drum.
  ...COMBO_ROLES.map(key => ab(key, { targeting: near('point'), range: M(40), shape: line(27, 2.8) })),
  ...['rollcall', 'split', 'wall', 'throw', 'snowball', 'coal', 'march'].map(key => ab(key, { ...point(1), coefficient: 0 })),
  ab('club', { range: M(10), period: S(1.3), coefficient: 1.4 }),
  ab('hug', { ...point(2.1), coefficient: 1.6 }),
  // Close strikes of a boss that walked up (style.advance): a stamp under it, a sweep across its front.
  ab('stamp', { ...point(2.2), coefficient: 1.4 }),
  ab('pound', { ...point(2.3), coefficient: 1.8 }), // both iron fists
  ab('crush', { ...point(2.3), coefficient: 2.4 }), // a whole building's foot
  ab('sweep', { targeting: near('point'), range: M(40), shape: line(7.5, 4.4), coefficient: 2.2 }),
  ab('jab', { ...point(1.25), coefficient: 0.32 }), // a light throw between the big ones
  ab('recoil', { attackType: 'l2attack:light', ...event(2), targetLabels: ['boss'] }),
  ab('firespray', { ...point(1.8, 0.3, 5, 0.5), coefficient: 0.45 }),
];
const contact = (ability = 'bite', events) => ({ ability: A(ability), reach: 1.2, ...(events ? { events } : {}) });
const deathEvent = (ability, attack, team = 'enemy') => ({ kind: 'event', ability: A(ability), attack, team });
const contactEvent = (ability, attack, team) => ({ ability: A(ability), attack, team });
// BT-AI balance pilot: slow ordinary enemy movement (including encounter overrides) by 20%.
const FOE_MOVE_SCALE = 0.8;
const foe = (key, data) => d('bfoe', key, { targetLabel: 'foe', label: key, defense: 'human', hp: 30, r: 0.42, speed: 3.2, moveScale: FOE_MOVE_SCALE, attack: 3, contact: contact(), move: { kind: 'walk' }, ...data });
const blast = key => [
  contactEvent(key + '-hostile', 4, 'enemy'),
  contactEvent(key + '-collateral', 6, 'ally'),
];
const bombDeath = [deathEvent('bomb-collateral', 6, 'ally')];
const drumDeaths = drumExplosion.map(e => ({ kind: 'event', ...e }));
const pattern = {
  slam: { role: 'slam', every: 3, warn: 1.8, weight: 3 },
  volley: { role: 'volley', every: 5, warn: 1.2, repeat: { count: 3, gap: 0.7 } },
  line: { role: 'line', every: 7, warn: 1, kind: 'summon', foe: F('grunt'), count: 7, spread: 4, line: { gaps: 2, rows: 2, dz: 1.5 } },
  charge: { role: 'charge', every: 6.5, warn: 1.8, kind: 'charge' },
  wide: { role: 'wide', every: 6, warn: 2.2 },
  double: { role: 'double', every: 5, warn: 1.8, repeat: { count: 2, gap: 0.6 } },
  drumroll: { role: 'drumroll', every: 7, warn: 1.2, kind: 'summon', foe: F('rolling-drum'), count: 3, spread: 4, line: { gaps: 1 } },
  firespray: { role: 'firespray', every: 8, warn: 1.6 },
};
// City sends solid walls. A marching formation covers its leader until the last beat.
const rhythm = (name, role, gaps, beat, delay, time = 3.5, power = 1) =>
  ({ rhythm: { name, ability: A(role), gaps, beat, delay, power, rest: { time, exposed: 1.6 } } });
// One round of its own attacks first. `below`: a squad that brings it down to this share of its HP sooner meets the beats then.
const opened = ({ rhythm: score }, below) => ({ rhythm: { ...score, below } });
const march = (name, gaps, beat, delay, rest, power, extra = {}) => {
  const {rhythm: score} = rhythm(name, 'spotlight', gaps, beat, delay, rest, power);
  return { rhythm: { ...score, cover: 0.3, ...extra } };
};
const BOSS_HP_MUL = 1.05;
const RHYTHMS = {
  // Keep the giant's stomp after the same damage as before. A later stomp lets a melee stagger cancel its attack in C02 L14.
  'mid-lost-giant': opened(rhythm('발구르기','corner',[0,1],1.6,10,1.5,4),1 - .6 / BOSS_HP_MUL),
  'mid-yeti': opened(rhythm('눈사태','patrol',[0,1,2],1.5,11,1.8,4),.4),
  'mid-mycelium': rhythm('균사','forget',[1,0,1],1.4,3,1.8),
  'mid-coal': rhythm('불똥','overwork',[0,2,1],1.6,3,1.8,3.5),
  'mid-demolition': opened(rhythm('낙석','rewind',[2,0,1],1.6,14,1.8,3.5),.3),
  'mid-conductor': march('행진',[0,1,2,1,0],1.5,.8,2.5,2.5,{ reprise: 5 }),
  desert: rhythm('지진','corner',[0,1,2,0],1.5,4,3.5,2),
  snow: rhythm('빙하','patrol',[0,2,1,0],1.4,3,3.5,2.4),
  forest: rhythm('포자','forget',[1,0,1,2,1],1.3,3),
  lava: rhythm('분화','overwork',[0,2,1,0,2],1.5,4),
  park: rhythm('발도장','spotlight',[1,0,2,1,2,0],1.25,2,3.5,1.9),
  parade: march('퍼레이드',[0,1,2,1,0,2,1,2],1.25,8.1,3.5,6),
  'last-parade': march('피날레',[0,1,2,0,2,1,0,2],1.5,8.1,4,5,{ reprise: 1.2, finale: { pause: .8, beat: 1.2 } }),
};
// C02 fight personalities: vary only the time until an attack, never its warning,
// damage, hit geometry, or the number of rhythm beats. The named roles are the
// boss's existing signature attacks, preferred over its common fillers.
const tempo = (signature, spread, rhythmJitter, weight = 1.6, varyOpening = false) => ({ c02Tempo: { signature, spread, rhythmJitter, weight, ...(varyOpening ? { varyOpening } : {}) } });
const C02_TEMPO = {
  'mid-lost-giant': tempo(['charge','slam'], .16, 2.2, 1.6, true), // a wandering giant's first approach varies
  'mid-yeti': tempo(['snowball','stamp'], .20, 2.5, 1.8), // roll, then close
  'mid-mycelium': tempo(['split','volley'], .24, 3.2, 2), // decoys and volleys
  'mid-coal': tempo(['coal','stamp'], .22, 2.8, 1.9), // coal / close strike
  'mid-demolition': tempo(['wall','stamp'], .18, 2.5, 1.9), // wall then press
  'mid-conductor': tempo(['march','slam'], .14, 2, 2), // marching rhythm
  desert: tempo(['charge','slam'], .18, 3.2, 1.8),
  snow: tempo(['rollcall','sweep'], .20, 3.5, 2),
  forest: tempo(['split','line'], .24, 3.5, 2),
  lava: tempo(['throw','pound'], .22, 3.2, 2),
  city: tempo(['wall','crush'], .18, 0, 2), // the moving wall is the signature
  park: tempo(['hug','slam'], .20, 4, 2),
  parade: tempo([], .12, 0), // a fixed march opening gives the sweep a predictable escape window
  'last-parade': tempo(['double'], .12, 1.2, 1.8),
};
const boss = (key, classification, label, hp, attack, roles, extra = {}) => {
  const slots = [...roles, 'clash'].map(role => ({ role, ability: A(role), auto: false }));
  return d('bboss', key, { hpMul: BOSS_HP_MUL, ...RHYTHMS[key], ...C02_TEMPO[key], ...classification, label, hp, attack, defense: 'large', halfX: 1.8, depth: 0.8, gap: 0.8,
    move: { speed: 0.6, approach: 1.3 }, clash: 'clash', stagger: { damage: hp * 0.15, time: 1.3, push: 2, contactOnly: true },
    slots, phases: [{ below: 0.5, slots, defense: 'large', depth: 0.8, rate: 1.25, moveRate: 1.25 }],
    patterns: roles.map(role => pattern[role]), ...extra });
};
// ---------------- Boss duels: own fight + shipped basics; kings add their combo ----------------
// Sizes are seconds of the attacking squad's own fire, capped by a share of the boss HP (boss-duel.js).
// The squad also dodges quick throws while these bodies come, so what must be shot down needs about 70% of the fire it did.
const EXPOSED = (time, exposed) => ({ time, exposed });
const STYLE = {
  // `trail`: a boss that throws or sends bodies walks down behind them, so it lies open in front of the squad and not at the far end.
  // At 1.3 m/s it never got there: 산탄총 (16 m) broke the bodies and could not reach the opening it had earned (2026-12-26).
  brawl: { kind: 'brawl', speed: 5, side: 1.6, reach: 2.6 }, far: { kind: 'hold', keep: 19, side: 0.8, speed: 5, trail: 13 },
  // Walls and rows of soldiers need the road in front of them, so these bodies start further back.
  rear: { kind: 'hold', keep: 24, side: 0.8, speed: 5, trail: 13 },
  near: { kind: 'hold', keep: 13.5, side: 0.8, speed: 6 }, hop: { kind: 'hop', keep: 14, speed: 1.3, every: 1.7, air: 0.5 },
};
// Between acts a boss leaves its line and goes back and forth between middle and close distance, attacking at every stop.
const MIDDLE = { keep: 12, hits: 1 }, STRIKE = { keep: 4.6, hits: 1, close: true }, NEAR = { keep: 7.5, hits: 1 };
const ADVANCE = {
  melee: { first: 6, every: 8, speed: 9, side: 3, routes: [[MIDDLE, STRIKE, MIDDLE, STRIKE], [STRIKE, MIDDLE, STRIKE, MIDDLE]] },
  step: { first: 6, every: 8, speed: 7, side: 2, routes: [[NEAR, MIDDLE, NEAR], [MIDDLE, NEAR, MIDDLE]] },
  // Its walls are most of its fight: it leaves them less often.
  heavy: { first: 8, every: 11, speed: 9, side: 3, routes: [[MIDDLE, STRIKE, MIDDLE, STRIKE], [STRIKE, MIDDLE, STRIKE, MIDDLE]] },
};
// A midboss makes one short trip.
const MID_ROUTES = { melee: [[MIDDLE, STRIKE], [STRIKE, MIDDLE]], step: [[NEAR, MIDDLE]] };
// A king also needs room for its combo.
const KING_ADVANCE = { first: 13, every: 14 };
const safe = lane => [0, 1, 2].filter(x => x !== lane);
/** `list` = the safe lane of each beat. */
const beats = (list, beat, warn, from = 0) => list.map((lane, i) => ({ t: +(from + i * beat).toFixed(3), lanes: safe(lane), warn }));
const combo = (role, variants, rest = EXPOSED(1.8, 1.6), extra = {}) => ({ role, kind: 'combo', every: 8, first: 6, warn: 1, weight: 12, tempo: 0.92, rest, combo: variants, ...extra });
const basic = (key, every, first, extra = {}) => ({ ...pattern[key], every, first, mix: true, weight: 2, ...extra });
const ACT = {
  // Own fights
  charge: { ...pattern.charge, every: 11, first: 9, weight: 6, rest: EXPOSED(1.6, 1.6) },
  rollcall: { role: 'rollcall', weight: 6, every: 3.4, first: 1, warn: 0.9, kind: 'summon', foe: F('sentry'), count: 7, spread: 3.9, line: { gaps: 0, rows: 3, dz: 1.5 }, size: { secs: 0.13, share: 0.0065 }, rest: EXPOSED(3.4, 1.8) },
  split: { role: 'split', weight: 6, every: 3.5, first: 1.2, warn: 0.9, kind: 'summon', scene: 'split', foe: F('decoy'), size: { secs: 0.9, share: 0.036 }, life: 8, find: { secs: 1.6, share: 0.066 }, rest: EXPOSED(3, 1.8) },
  wall: { role: 'wall', weight: 6, every: 3.4, first: 1, warn: 0.9, kind: 'summon', scene: 'wall', mix: false, foe: F('wall'), size: { secs: 14, share: 1 }, weak: { foe: F('wall-weak'), secs: 1.25, share: 0.059 }, rest: EXPOSED(2.8, 1.6) },
  throw: { role: 'throw', weight: 6, every: 3.2, first: 1, warn: 0.6, kind: 'summon', scene: 'throw', foe: F('hot-drum'), size: { secs: 0.45, share: 0.016 }, recoil: { ability: A('recoil'), share: 0.08, within: 12 } },
  // The coal worker shovels its own burning coal: the thrown-drum rules on a lump of coal.
  coal: { role: 'coal', weight: 6, every: 3.2, first: 1, warn: 0.6, kind: 'summon', scene: 'throw', foe: F('hot-coal'), size: { secs: 0.45, share: 0.016 }, recoil: { ability: A('recoil'), share: 0.08, within: 12 } },
  // The conductor's band marches in on the beat.
  march: { role: 'march', weight: 6, every: 3.4, first: 1, warn: 0.9, kind: 'summon', foe: F('band'), count: 4, spread: 3.3, line: { gaps: 0, rows: 2, dz: 2 }, size: { secs: 0.17, share: 0.009 }, rest: EXPOSED(2.4, 1.6) },
  // One ball down the squad's own lane: break it while small, or leave the lane.
  snowball: { role: 'snowball', weight: 6, every: 3.2, first: 1, warn: 0.9, kind: 'summon', scene: 'roll', foe: F('snowball'), size: { secs: 3, share: 0.18 }, rest: EXPOSED(2, 1.5) },
  hug: { role: 'hug', weight: 6, every: 6.5, first: 4.5, warn: 1.6, mix: true, kind: 'pounce', rest: EXPOSED(2.2, 1.8) },
  // Close strikes: only during an advance
  stamp: { role: 'stamp', every: 1, first: 0, warn: 1.2, close: true, rest: EXPOSED(1.1, 1.5) },
  pound: { role: 'pound', every: 1, first: 0, warn: 1.3, close: true, rest: EXPOSED(1.1, 1.5) },
  crush: { role: 'crush', every: 1, first: 0, warn: 1.35, close: true, rest: EXPOSED(1.1, 1.5) },
  sweep: { role: 'sweep', every: 1, first: 0, warn: 1.2, close: true, rest: EXPOSED(1.1, 1.5) },
  // Fills the time in which nothing else is warned: on the way in and out, and while walls and balls roll.
  jab: { role: 'jab', every: 1.3, first: 1.2, warn: 0.95, quick: 0.35 },
  // Shipped basics
  slam: basic('slam', 3, 3), double: basic('double', 4.5, 3), volley: basic('volley', 4, 3), wide: basic('wide', 6, 5),
  line: basic('line', 8, 6, { mix: false, weight: 6, size: { secs: 0.2, share: 0.01 } }),
  // King combos
  corner: combo('corner', [1, 0, 2].map(i => [{ t: 0, lanes: safe(i), warn: 1.5 }, { t: 1.55, charge: true, warn: 1.7 }]), EXPOSED(1.8, 1.6), { first: 5 }),
  patrol: combo('patrol', [[1, 2, 1, 0], [1, 0, 1, 2]].map(l => beats(l, 1.15, 1.35))),
  rewind: combo('rewind', [[0, 1], [2, 1], [1, 0], [1, 2]].map(l => [...beats(l, 1.35, 1.5), ...beats([...l].reverse(), 1.15, 1.15, 3.1)])),
  forget: combo('forget', [[0, 1], [1, 2], [2, 1], [1, 0]].map(l => l.map((lane, i) => ({ t: i, lanes: safe(lane), warn: i ? 2.5 : 2.4, show: 1 })))),
  overwork: combo('overwork', [[[0, 1.4], [1.4, 1.25], [2.65, 1.1], [3.75, 1], [4.75, 0.95]].map(([t, warn]) => ({ t, aim: true, warn }))], EXPOSED(3, 1.8)),
  spotlight: combo('spotlight', [[1, 0], [0, 2], [2, 0, 1], [1, 2], [0, 1, 2]].map(l => l.map((lane, i) => ({ t: +(i * 0.9).toFixed(3), lanes: safe(lane), light: lane, ...(i === l.length - 1 ? { warn: 1.35 } : { warn: 1.7, feint: 0.85 }) })))),
};
const STAGGER = { damage: 90, time: 1.2, push: 9, contactOnly: true, brawl: { secs: 1.5, share: 0.062 } };
const slotsOf = roles => [...roles.map(role => ({ role, ability: A(role), auto: false })), { role: 'clash', ability: A('club'), auto: false }];
/** acts: one per phase; a single act repeats faster below half HP. `lite` replaces parts of an act (midbosses). */
const duel = (key, classification, label, hp, attack, acts, { lite = {}, advance = {}, ...extra } = {}) => {
  // Preserve the order of authored slots: saved casts refer to pattern indices.
  const styleOf = act => ({ ...STYLE[act.style], ...(act.advance ? { advance: { ...ADVANCE[act.advance], ...advance } } : {}) });
  const phase = (act, below, rate) => ({ below, slots: slotsOf(act.roles), defense: 'large', depth: 0.8, rate, style: styleOf(act) });
  return d('bboss', key, { hpMul: BOSS_HP_MUL, ...RHYTHMS[key], ...C02_TEMPO[key], ...classification, label, hp, attack, defense: 'large', halfX: 1.8, depth: 0.8, gap: 1.7, move: { speed: 0.6, approach: 1.3 }, clash: 'clash',
    stagger: STAGGER, style: styleOf(acts[0]), slots: slotsOf(acts[0].roles),
    phases: acts.length > 1 ? acts.slice(1).map((act, i) => phase(act, 1 - (i + 1) / acts.length, 1)) : [phase(acts[0], 0.5, 1.25)],
    patterns: [...new Set(acts.flatMap(act => act.roles))].map(role => Object.fromEntries(Object.entries({ ...ACT[role], ...lite[role] }).filter(([, v]) => v !== undefined))), ...extra });
};
// A brawler is in contact most of the time and a hopper already keeps the squad moving: both throw less often.
const CALMER = { jab: { every: 2.6, quick: 0.8 } }, BUSIER = { jab: { every: 1.1, quick: 0.25 } };
const NAMED_LITE = { desert: CALMER, park: CALMER, city: BUSIER };
// Rematches belong to the named encounter only, never to its king or the endless variant.
const REMATCH = {
  city: { wall: { rematch: { cycle: 2, level: 70, barrage: {
    gaps: [0, 1, 2, 1, 0], beat: 1.4, speed: 12, distance: 14.4, rest: EXPOSED(3.5, 1.6)
  } } } },
  snow: { rollcall: { rematch: { cycle: 2, level: 25, escort: { foe: F('snowball'), secs: 0.95, share: 0.045, lead: 5, crackX: 3.3 } } } },
  forest: { split: { rematch: { cycle: 2, level: 40, swapAt: 0.5, spores: { radius: 1.15, seconds: 0.85 } } } },
  lava: { throw: { rematch: { cycle: 2, level: 55, twin: { lead: 4, share: 0.06, ventShare: 0.05, first: { secs: 0.25, share: 0.01 } } } } },
};
const DUELS = [
  ['desert', '우락이', 850, 8, 'brawl', ['charge', 'jab', 'slam'], 'corner', ['tank', 'melee'], 85, 93],
  ['snow', '빙수', 950, 5.5, 'rear', ['rollcall', 'jab', 'double', 'slam', 'sweep'], 'patrol', ['tank', 'melee', 'summon'], 86, 94, 'melee'],
  ['city', '와장창', 1100, 8, 'rear', ['wall', 'jab', 'slam', 'wide', 'crush'], 'rewind', ['tank', 'melee', 'area', 'summon'], 87, 96, 'heavy'],
  ['forest', '뽀글이', 1000, 5.4, 'near', ['split', 'jab', 'volley', 'line'], 'forget', ['tank', 'ranged', 'summon'], 88, 97, 'step'],
  ['lava', '화르륵', 1200, 6.8, 'far', ['throw', 'jab', 'slam', 'wide', 'pound'], 'overwork', ['tank', 'area', 'ranged'], 91, 99, 'melee'],
  ['park', '곰곰이', 1150, 6.2, 'hop', ['hug', 'jab', 'slam', 'double'], 'spotlight', ['tank', 'melee', 'summon'], 90, 98, 'step'],
];
const MID_BASICS = { jab: { every: 1.9, quick: 0.6 }, slam: { every: 5, first: 4 }, double: { every: 7, first: 4 }, volley: { every: 6.5, first: 4 } };
const LIGHTER = { every: 2.6, quick: 0.8 }; // their thrown bodies and bands already ask for aim
const MIDS = [
  ['mid-lost-giant', '길 잃은 거인', 400, 4, 'brawl', ['charge', 'jab', 'slam'], {}, ['tank', 'melee'], 77],
  ['mid-yeti', '설인', 460, 4, 'rear', ['snowball', 'jab', 'slam', 'stamp'], { snowball: { size: { secs: 2.2, share: 0.13 }, rematch: { cycle: 2, level: 16, secondLead: 4 } }, jab: LIGHTER }, ['tank', 'area', 'summon'], 78, 'melee'],
  // Two walls and an open lane instead of a weak wall to break. Chapter one's main road brings thicker ones (c01-campaign MID_BODIES).
  ['mid-demolition', '철거 작업자', 480, 5, 'rear', ['wall', 'jab', 'slam', 'stamp'], { wall: { every: 9, weak: undefined, size: { secs: 5, share: 0.3 }, rematch: { cycle: 2, level: 56, secondLead: 4 } }, jab: { every: 1.35, quick: 0.35 } }, ['tank', 'area', 'summon'], 79, 'melee'],
  ['mid-mycelium', '균사 거인', 430, 4, 'near', ['split', 'jab', 'volley'], { split: { every: 9, count: 1, life: 5, rematch: { cycle: 2, level: 26, copies: 2 } } }, ['tank', 'ranged', 'summon'], 80, 'step'],
  ['mid-coal', '석탄 노동 거인', 500, 5, 'far', ['coal', 'jab', 'slam', 'stamp'], { coal: { every: 4 }, jab: LIGHTER }, ['tank', 'ranged', 'melee'], 82, 'melee'],
  ['mid-conductor', '악단 지휘자', 450, 4, 'far', ['march', 'jab', 'slam'], { march: { every: 5 }, jab: LIGHTER }, ['tank', 'melee', 'summon'], 84, 'step'],
];
const NAMED_ATTACK = 1.6, KING_ATTACK = 1.9, MID_ATTACK = 1.2;
const policy = (key, lossUnit, threat, cause, share, each) => d('bpolicy', 'c-' + key, { ability: A(key), lossUnit, threat, cause, ...(share ? { share } : {}), ...(each ? { each } : {}) });
// CD-BAL AI P0/P1 (CD-BAL-DESIGN §3.2): one shared pursuit table per behaviour class. Lateral caps stay well under the
// squad's 16 m/s so a feint and reversal still dodges; react is the aim lag. Provisional until the same-seed comparison.
const steer = (speed, distance, extra = {}) => ({ speed, distance, ...extra });
const PURSUIT = Object.freeze({
  walker: steer(1.4, 26, { react: 0.4, spread: 0.9 }),
  flanker: steer(3.2, 30, { react: 0.25, flank: { dx: 1.5, until: 16 }, rush: { within: 5, mul: 1.2 } }),
  heavy: steer(0.8, 30, { react: 0.6 }),
  hunter: steer(2.6, 32, { react: 0.2, rush: { within: 8, mul: 1.6 } }),
  // 자폭 on the roads of chapter 2: keeps out of the straight fire on the side away from the squad, then turns in and rushes for the last 8 m.
  dodger: steer(3.9, 60, { react: 0.2, flank: { dx: 4, until: 8 }, rush: { within: 8, mul: 1.6 } }),
  front: steer(1.0, 26, { react: 0.5, spread: 0.9 }),
  mixed: steer(1.2, 24, { react: 0.45, spread: 0.9 }),
  slow: steer(0.8, 24, { react: 0.6 }),
  escort: steer(1.2, 24, { react: 0.5, escort: { reach: 10, gap: 3 } }),
});
// Mode defaults (CD-BAL-DESIGN §2): one engine, separate difficulty defaults. The campaign keeps story progression
// smooth for a player who does not dodge (P01 L14/L15 same-seed check), endless keeps the full profile.
// endlessV3: V3 성장 무한모드(CD-BAL 3단계). V3가 아닌 무한모드는 endless 0.7 그대로.
// Generated/approved roads carry the pre-tuning absolute hp and speed. Apply
// these ratios only at the product projection boundary, so route fingerprints
// and authored pacing are preserved; default catalog bodies already have the new values.
export const FOE_ROAD_TUNING = Object.freeze({
  'bfoe:cart': Object.freeze({speed:4/3.2}),
  'bfoe:bomb': Object.freeze({speed:3.5/4.4,hp:45/36}),
  'bfoe:bomb-dodge': Object.freeze({speed:3.5/4.4,hp:45/36}),
});
export const PURSUIT_MODE_SCALE = Object.freeze({ campaign: 0.7, endless: 0.7, endlessV3: 1, raid: 1 });
// CD-BAL 4단계 — 무한모드 적 공격력 성장. 체력 위협처럼 공격력도 구간 기준 병력을 따라간다. 기준 병력 = min(구간 시작 병력, T(k)).
// 일반병(공격 base)이 한 번 닿을 때 기준 병력의 share(5%. 길의 위험물이 비율 피해가 되면서 7%에서 낮춤, 2026-12-23)만큼 깎이도록 모든 적의 공격력에 같은 배수를 곱한다(유형 사이 비율은 그대로,
// 1배 아래로는 안 내림). from 구간부터 적용한다(1구간은 64명 출발이라 첫 보스 절벽을 다시 만들지 않게). V3 성장 무한모드 전용.
// T(k)는 정비 상한 trimT(k) = 4 × B(k)다(체력 위협 trimThreat도 정비 상한으로 막는다).
// 정예·대왕 구간(gradeMul < 1): 그 구간은 이미 적 체력·물량에 위협 배수(ENDLESS.threat × ENDLESS.wave)가 곱해진다.
// 공격력 몫은 그 배수로 나눠 두 배수가 겹치지 않게 한다(endless-product가 core 값으로 계산해 넘긴다). 일반 구간 1.
export const ENDLESS_ATTACK_GROWTH = Object.freeze({ share: 0.05, base: 3, from: 2 });
/** 무한모드 구간의 기준 병력에 맞춘 적 공격 배수. */
export const endlessAttackMul = (seg, ref, g = ENDLESS_ATTACK_GROWTH, gradeMul = 1) => seg < g.from ? 1 : Math.max(1, g.share * gradeMul * ref / g.base);
export const battle = [
  foe('grunt', { tier: 1, targetPriority: 10, tags: ['melee'], steer: PURSUIT.walker }),
  foe('runner', { tier: 2, targetPriority: 34, tags: ['melee', 'fast'], hp: 22, speed: 6.2, moveScale: .9, r: 0.36, attack: 3, steer: PURSUIT.flanker }),
  // 무리 좀비 (CD-BAL §3.27): the thin bodies of a horde. One bite costs a small share of the squad, so a leak hurts a squad of 900 and does not end one of 30.
  foe('mob', { tier: 1, targetPriority: 8, tags: ['melee'], label: '무리 좀비', hp: 12, attack: 1, steer: PURSUIT.walker, contact: contact('mob-bite') }),
  foe('mob-runner', { tier: 1, targetPriority: 22, tags: ['melee', 'fast'], label: '무리 질주 좀비', hp: 9, speed: 6.2, moveScale: .9, r: 0.36, attack: 1, steer: PURSUIT.flanker, contact: contact('mob-bite') }),
  foe('brute', { tier: 3, targetPriority: 76, tags: ['melee', 'tank'], defense: 'large', hp: 90, speed: 1.6, r: 0.95, attack: 8, steer: PURSUIT.heavy, contact: contact('brute-bite') }),
  foe('spit', { tier: 2, targetPriority: 60, tags: ['ranged', 'area'], speed: 0, r: 0.5, hp: 24, attack: 4, abilities: [A('spit')] }),
  foe('toxic', { tier: 2, targetPriority: 37, tags: ['melee', 'area'], hp: 35, steer: PURSUIT.mixed, death: [deathEvent('toxic-pool', 4)] }),
  foe('split', { tier: 2, targetPriority: 42, tags: ['melee', 'summon'], hp: 45, steer: PURSUIT.mixed, death: [{ kind: 'spawn', foe: F('runner'), count: 2, spread: 1, hpShare: 0.25 }] }),
  foe('shield', { tier: 3, targetPriority: 66, tags: ['melee', 'tank'], defense: 'shield', hp: 55, speed: 2.4, steer: PURSUIT.front }),
  foe('bomb', { tier: 2, targetPriority: 83, tags: ['fast', 'explosive'], hp: 45, speed: 3.5, r: 0.55, steer: PURSUIT.hunter, contact: contact('bite', blast('bomb')), death: bombDeath }),
  foe('bomb-dodge', { tier: 2, targetPriority: 83, tags: ['fast', 'explosive'], label: 'bomb', hp: 45, speed: 3.5, r: 0.55, steer: PURSUIT.dodger, contact: contact('bite', [contactEvent('bomb-dodge-hostile', 4, 'enemy'), contactEvent('bomb-collateral', 6, 'ally')]), death: bombDeath }),
  // A walking foe that carries a drum: its body hits with its own attack; only drums on the road take a share of the squad.
  foe('cart', { tier: 2, targetPriority: 81, tags: ['melee', 'explosive'], hp: 48, speed: 4, moveScale: 1, r: 0.55, attack: 4, steer: PURSUIT.slow, contact: crashContact, death: drumDeaths }),
  foe('leap', { tier: 2, targetPriority: 71, tags: ['fast', 'area'], hp: 45, attack: 5, move: { kind: 'leap', trigger: 20, warn: 1.1, ability: A('leap') } }),
  foe('healer', { tier: 3, targetPriority: 89, tags: ['support'], hp: 42, speed: 2, attack: 4, steer: PURSUIT.escort, abilities: [A('heal')] }),
  foe('thief', { tier: 2, targetPriority: 53, tags: ['drain'], hp: 36, speed: 0, drain: { reach: 4, frac: 0.35 } }),
  foe('firez', { tier: 2, targetPriority: 45, tags: ['melee', 'area'], hp: 48, speed: 2.8, attack: 4, steer: PURSUIT.mixed, abilities: [A('fire-trail')], death: [deathEvent('fire-death', 4)] }),
  foe('mole', { tier: 3, targetPriority: 73, tags: ['burrow', 'area'], hp: 70, speed: 3.2, attack: 5, move: { kind: 'burrow', trigger: 20, time: 1.1, ability: A('emerge') } }),
  foe('cannon', { tier: 3, targetPriority: 92, tags: ['ranged', 'area'], hp: 52, speed: 1.5, attack: 5, move: { kind: 'walk', stopAt: 20 }, abilities: [A('cannon')] }),
  foe('ice', { tier: 2, targetPriority: 62, tags: ['tank', 'control'], defense: 'shield', hp: 48, speed: 2.2, steer: PURSUIT.mixed, death: [deathEvent('ice-death', 0)] }),
  foe('officer', { tier: 3, targetPriority: 95, tags: ['support'], hp: 45, speed: 1.5, attack: 3, steer: PURSUIT.escort, abilities: [A('officer')] }),
  foe('mycelium', { tier: 2, targetPriority: 49, tags: ['melee', 'control'], hp: 38, speed: 3, attack: 5, steer: PURSUIT.mixed, contact: contact('mycelium-bite') }),
  // Boss summon can spawn only bfoe. A shot-destructible large rolling object uses the same body/contact/event contract.
  foe('rolling-drum', { targetLabel: 'prop', moveScale: 1, tier: 2, targetPriority: 55, tags: ['fast', 'explosive', 'obstacle'], label: '굴러오는 드럼통', defense: 'building', hp: 24, r: 0.48, speed: 5, attack: 4,
    contact: drumContact, death: drumDeaths }),
  // Bodies a boss brings into its fight: sized and armed per fight (ACT), so hp/attack here are only defaults.
  foe('sentry', { tier: 1, targetPriority: 11, tags: ['melee'], label: '얼어붙은 보초', speed: 3.2, moveScale: 1, seek: 0.8 }),
  foe('decoy', { tier: 2, targetPriority: 16, tags: ['melee'], label: '분신', hp: 150, r: 1.1, speed: 2.2, moveScale: 1, attack: 28, seek: 0.5 }),
  foe('wall', { targetLabel: 'prop', pushable: false, tier: 2, targetPriority: 17, tags: ['obstacle'], label: '밀려오는 벽', defense: 'building', hp: 2400, r: 1.6, speed: 3.4, moveScale: 1, attack: 36 }),
  foe('wall-weak', { targetLabel: 'prop', pushable: false, tier: 2, targetPriority: 14, tags: ['obstacle'], label: '금 간 벽', defense: 'building', hp: 280, r: 1.6, speed: 3.4, moveScale: 1, attack: 26 }),
  foe('hot-drum', { targetLabel: 'prop', tier: 2, targetPriority: 15, tags: ['explosive', 'obstacle'], label: '불붙은 드럼통', defense: 'building', hp: 108, r: 0.9, speed: 5.2, moveScale: 1, attack: 22, seek: 1.5 }),
  foe('hot-coal', { targetLabel: 'prop', tier: 2, targetPriority: 20, tags: ['explosive', 'obstacle'], label: '불붙은 석탄', defense: 'building', hp: 108, r: 0.9, speed: 5.2, moveScale: 1, attack: 22, seek: 1.5 }),
  // beat: walks for `go` s, halts for `rest` s; the whole band shares the battle clock, so it steps together.
  foe('band', { tier: 1, targetPriority: 21, tags: ['melee'], label: '행진 악대', speed: 6.4, moveScale: 1, beat: { go: 0.3, rest: 0.3 } }),
  // Grows as it rolls: r and attack go from the values here to `grow` over the first `over` metres.
  foe('snowball', { targetLabel: 'prop', tier: 2, targetPriority: 19, tags: ['obstacle'], label: '눈덩이', defense: 'building', hp: 100, r: 0.6, speed: 5, moveScale: 1, attack: 10, grow: { over: 12, r: 1.4, attack: 2.4 } }),
  ...DUELS.map(([key, label, hp, attack, style, roles, , tags, priority, , advance]) => duel(key, { tier: 5, targetPriority: priority, tags }, label, hp, attack * NAMED_ATTACK, [{ style, roles, advance }], { lite: { ...NAMED_LITE[key], ...REMATCH[key] } })),
  // The retreating cart sweeps more slowly. The finale adds two aimed strikes with separate warnings.
  boss('parade', { tier:5, targetPriority:74, tags:['tank','melee'] }, '퍼레이드 차', 1350, 3.5, [],
    {move:{speed:1.25,approach:1.3,sweep:{edge:3.5,halfX:.45,halfZ:.72,life:1.1,slow:.78}},phases:[]}),
  boss('last-parade', { tier:5, targetPriority:100, tags:['tank','melee'] }, '마지막 퍼레이드 차', 1350, 5, ['double'],
    {move:{speed:1.5,approach:1.3,sweep:{edge:3.5,halfX:.45,halfZ:.72,life:1.35,slow:.68}},phases:[]}),
  // C1 final forms: the named boss's fight plus its own combo, hitting harder.
  // Great Urak's repeated corner charges must not stack 9m recoils beyond short weapons.
  // Keep the stun/interrupt window; only the physical recoil is reduced.
  ...DUELS.map(([key, label, hp, attack, style, roles, sign, tags, , priority, advance]) => duel(key + '-king', { tier: 5, targetPriority: priority, tags }, label, hp, attack * KING_ATTACK, [{ style, roles: [...roles, sign], advance }], { advance: KING_ADVANCE, lite: NAMED_LITE[key], ...(key === 'desert' ? { stagger: { ...STAGGER, push: 2 } } : {}) })),
  // Endless great king (every sixth segment): three fights in one, changing at each third of its HP.
  duel('grand', { tier: 5, targetPriority: 75, tags: ['tank', 'melee', 'summon'] }, '대왕', 1200, 9.5, [
    { style: 'far', roles: ['rollcall', 'jab', 'double', 'sweep', 'patrol'], advance: 'melee' }, { style: 'near', roles: ['split', 'jab', 'volley', 'forget'], advance: 'step' }, { style: 'brawl', roles: ['charge', 'jab', 'corner'] },
  ], { look: 'desert-king' }),
  // Regional midbosses.
  // The region boss's own fight, scaled down: smaller act, slower and weaker blows, no combo.
  ...MIDS.map(([key, label, hp, attack, style, roles, lite, tags, priority, advance]) => duel(key, { tier: 4, targetPriority: priority, tags }, label, hp, attack * MID_ATTACK, [{ style, roles, advance }], { advance: { first: 3.5, routes: MID_ROUTES[advance] }, gap: 2.6, stagger: { ...STAGGER, damage: hp * 0.15 }, lite: { ...MID_BASICS, ...lite } })),
  // A hit costs a share of the squad, like a trap does (battle-field.js), or its own attack when that is more: the same warning
  // means the same at 50 troops and at 800. Flat attacks took 1-6 of 600 (2026-12-29, CD-BAL §3.29).
  policy('bite','hit','normal','foe',0.015,true), policy('mob-bite','hit','normal','foe',.005), policy('brute-bite','hit','normal','foe',0.04,true), policy('mycelium-bite','hit','normal','mycelium',0.01,true),
  policy('spit','hit','normal','spit',0.02), policy('toxic-pool','hit','normal','toxin',0.03),
  policy('bomb-hostile','hit','normal','bomb'), policy('bomb-dodge-hostile','hit','normal','bomb',0.08), policy('bomb-collateral','hit','normal','bomb'),
  policy('leap','hit','normal','leap',0.05), policy('fire-trail','hit','normal','fire',0.015), policy('fire-death','hit','normal','fire',0.02),
  policy('emerge','hit','normal','mole',0.06), policy('cannon','hit','normal','cannon',0.04),
  policy('clash','hit','normal','boss-clash'), policy('slam','activation','heavy','boss'), policy('volley','hit','normal','boss'),
  policy('charge','hit','normal','boss'), policy('wide','activation','heavy','boss'), policy('double','activation','heavy','boss'),
  policy('firespray','hit','normal','fire'),
  ...COMBO_ROLES.map(key => policy(key, 'hit', 'normal', 'boss')), policy('club', 'hit', 'normal', 'boss-clash'), policy('hug', 'hit', 'normal', 'boss'), policy('stamp', 'hit', 'normal', 'boss'), policy('pound', 'hit', 'normal', 'boss'), policy('crush', 'hit', 'normal', 'boss'), policy('sweep', 'hit', 'normal', 'boss'), policy('jab', 'hit', 'normal', 'boss'),
];
const bind = (namespace, keys, prefix) => Object.fromEntries(keys.map(key => [namespace + ':' + key, [prefix + key]]));
export const bindings = {
  ...bind('foe', ['grunt','runner','mob','mob-runner','brute','spit'], 'bfoe:'),
  ...bind('elite', ['toxic','split','shield','bomb','bomb-dodge','cart','leap','healer','thief','firez','mole','cannon','ice','officer','mycelium'], 'bfoe:'),
  ...bind('boss', ['desert','snow','city','forest','lava','park','parade'], 'bboss:'),
  ...bind('kingboss', ['desert-king','snow-king','city-king','forest-king','lava-king','park-king','last-parade'], 'bboss:'),
  ...bind('midboss', ['mid-lost-giant','mid-yeti','mid-demolition','mid-mycelium','mid-coal','mid-conductor'], 'bboss:'),
  ...bind('pattern', ['slam','volley','line','charge','wide','double','drumroll','firespray'], 'l2ability:c-'),
};
