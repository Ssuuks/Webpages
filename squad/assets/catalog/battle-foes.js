// CD-E06-C production enemy definitions. Numbers are provisional until CD-BAL.
// Legacy IDs are bindings, not runtime branches. No asset or encounter activation here.
import { FOE_BASE } from './combat-tuning.js';
import { drumExplosion, drumContact } from './battle-field.js';
const source = 'catalog/battle-foes.js';
const d = (namespace, key, data, origin = key) => ({ namespace, id: namespace + ':' + key, source: source + '#' + origin, data });
const S = value => ({ value, unit: 'Sec' }), M = value => ({ value, unit: 'M' });
const A = key => 'l2ability:c-' + key, E = key => 'l2effect:c-' + key, F = key => 'bfoe:' + key;
const direct = ['l2effect:direct'], instant = { kind: 'instant' };
const near = mode => ({ mode, select: 'nearest' });
const circle = (radius, maxTargets = 8) => ({ kind: 'circle', radius: M(radius), maxTargets });
const line = (length, width) => ({ kind: 'line', length: M(length), width: M(width), maxTargets: 8 });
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
const SPIT_WINDUP = 0.9;
const friendly = { filter: 'friendly', targetLabels: ['foe'] };
export const l2 = [
  effect('mycelium', { op: { kind: 'hp', mode: 'damage', basis: 'attack', factor: 0.2 }, duration: S(3), interval: S(0.5), group: 'mycelium-contact', stacking: refresh }),
  effect('officer', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 1.25 }, duration: S(1), group: 'officer-command', stacking: refresh }),
  effect('ice-death', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.6 }, duration: S(1.5), group: 'ice-death', stacking: refresh }),
  ab('bite', { attackType: 'l2attack:light', range: M(2.5) }, 'FOE_BASE/contact'),
  ab('mycelium-bite', { attackType: 'l2attack:light', range: M(2.5), effects: [...direct, E('mycelium')] }),
  ab('spit', { ...point(1.2, SPIT_WINDUP), targeting: {...near('point'), lead: S(SPIT_WINDUP)}, range: M(18), period: S(2.4), coefficient: 1.1 }),
  ab('toxic-pool', { ...event(1.5, 0.8, 5, 0.5), coefficient: 0.35 }),
  ab('bomb-hostile', { ...event(2.2), coefficient: 0.8 }),
  ab('bomb-collateral', { ...event(2.2), targetLabels: ['foe','boss','prop'], coefficient: 1.5 }),
  ab('leap', { ...event(1.2), coefficient: 1.2 }),
  ab('heal', { attackType: undefined, ...event(3), ...friendly, coefficient: 0.5, period: S(0.8), effects: ['l2effect:mend'] }),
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
  ab('wide', { targeting: near('point'), range: M(40), shape: line(26, 6.6), coefficient: 1.25 }),
  ab('double', { targeting: near('point'), range: M(40), shape: line(26, 3.3) }),
  ab('drumroll', { ...point(1), coefficient: 0 }),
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
const boss = (key, classification, label, hp, attack, roles, extra = {}) => {
  const slots = [...roles, 'clash'].map(role => ({ role, ability: A(role), auto: false }));
  return d('bboss', key, { ...classification, label, hp, attack, defense: 'large', halfX: 1.8, depth: 0.8, gap: 0.8,
    move: { speed: 0.6, approach: 1.3 }, clash: 'clash', stagger: { damage: hp * 0.15, time: 1.3, push: 2, contactOnly: true },
    slots, phases: [{ below: 0.5, slots, defense: 'large', depth: 0.8, rate: 1.25, moveRate: 1.25 }],
    patterns: roles.map(role => pattern[role]), ...extra });
};
const policy = (key, lossUnit, threat, cause) => d('bpolicy', 'c-' + key, { ability: A(key), lossUnit, threat, cause });
// CD-BAL AI P0/P1 (CD-BAL-DESIGN §3.2): one shared pursuit table per behaviour class. Lateral caps stay well under the
// squad's 16 m/s so a feint and reversal still dodges; react is the aim lag. Provisional until the same-seed comparison.
const steer = (speed, distance, extra = {}) => ({ speed, distance, ...extra });
const PURSUIT = Object.freeze({
  walker: steer(1.4, 26, { react: 0.4, spread: 0.9 }),
  flanker: steer(3.2, 30, { react: 0.25, flank: { dx: 1.5, until: 16 }, rush: { within: 5, mul: 1.2 } }),
  heavy: steer(0.8, 30, { react: 0.6 }),
  hunter: steer(2.6, 32, { react: 0.2, rush: { within: 8, mul: 1.25 } }),
  front: steer(1.0, 26, { react: 0.5, spread: 0.9 }),
  mixed: steer(1.2, 24, { react: 0.45, spread: 0.9 }),
  slow: steer(0.8, 24, { react: 0.6 }),
  escort: steer(1.2, 24, { react: 0.5, escort: { reach: 10, gap: 3 } }),
});
// Mode defaults (CD-BAL-DESIGN §2): one engine, separate difficulty defaults. The campaign keeps story progression
// smooth for a player who does not dodge (P01 L14/L15 same-seed check), endless keeps the full profile.
// endlessV3: V3 성장 무한모드(CD-BAL 3단계). V3가 아닌 무한모드는 endless 0.7 그대로.
export const PURSUIT_MODE_SCALE = Object.freeze({ campaign: 0.7, endless: 0.7, endlessV3: 1, raid: 1 });
// CD-BAL 4단계 — 무한모드 적 공격력 성장. 체력 위협처럼 공격력도 구간 기준 병력을 따라간다. 기준 병력 = min(구간 시작 병력, T(k)).
// 일반병(공격 base)이 한 번 닿을 때 기준 병력의 share만큼 깎이도록 모든 적의 공격력에 같은 배수를 곱한다(유형 사이 비율은 그대로,
// 1배 아래로는 안 내림). from 구간부터 적용한다(1구간은 64명 출발이라 첫 보스 절벽을 다시 만들지 않게). V3 성장 무한모드 전용.
// T(k)는 정비 상한 trimT(k) = 4 × B(k)다(체력 위협 trimThreat도 정비 상한으로 막는다).
// 정예·대왕 구간(gradeMul < 1): 그 구간은 이미 적 체력·물량에 위협 배수(ENDLESS.threat × ENDLESS.wave)가 곱해진다.
// 공격력 몫은 그 배수로 나눠 두 배수가 겹치지 않게 한다(endless-product가 core 값으로 계산해 넘긴다). 일반 구간 1.
export const ENDLESS_ATTACK_GROWTH = Object.freeze({ share: 0.07, base: 3, from: 2 });
export const endlessAttackMul = (seg, ref, g = ENDLESS_ATTACK_GROWTH, gradeMul = 1) => seg < g.from ? 1 : Math.max(1, g.share * gradeMul * ref / g.base);
export const battle = [
  foe('grunt', { tier: 1, targetPriority: 10, tags: ['melee'], steer: PURSUIT.walker }),
  foe('runner', { tier: 2, targetPriority: 34, tags: ['melee', 'fast'], hp: 22, speed: 6.2, r: 0.36, attack: 3, steer: PURSUIT.flanker }),
  foe('brute', { tier: 3, targetPriority: 76, tags: ['melee', 'tank'], defense: 'large', hp: 90, speed: 1.6, r: 0.95, attack: 8, steer: PURSUIT.heavy }),
  foe('spit', { tier: 2, targetPriority: 60, tags: ['ranged', 'area'], speed: FOE_BASE.spit.spd, move: {kind:'walk',stopAt:8}, r: 0.5, hp: 24, attack: 4, abilities: [A('spit')] }),
  foe('toxic', { tier: 2, targetPriority: 37, tags: ['melee', 'area'], hp: 35, steer: PURSUIT.mixed, death: [deathEvent('toxic-pool', 4)] }),
  foe('split', { tier: 2, targetPriority: 42, tags: ['melee', 'summon'], hp: 45, steer: PURSUIT.mixed, death: [{ kind: 'spawn', foe: F('runner'), count: 2, spread: 1 }] }),
  foe('shield', { tier: 3, targetPriority: 66, tags: ['melee', 'tank'], defense: 'shield', hp: 55, speed: 2.4, steer: PURSUIT.front }),
  foe('bomb', { tier: 2, targetPriority: 83, tags: ['fast', 'explosive'], hp: 36, speed: 4.4, r: 0.55, steer: PURSUIT.hunter, contact: contact('bite', blast('bomb')), death: bombDeath }),
  foe('cart', { tier: 2, targetPriority: 81, tags: ['melee', 'explosive'], hp: 48, speed: 2.8, r: 0.55, attack: 4, steer: PURSUIT.slow, contact: drumContact, death: drumDeaths }),
  foe('leap', { tier: 2, targetPriority: 71, tags: ['fast', 'area'], hp: 45, attack: 5, move: { kind: 'leap', trigger: 8, warn: 1.1, ability: A('leap') } }),
  foe('healer', { tier: 3, targetPriority: 89, tags: ['support'], hp: 42, speed: 2, attack: 4, steer: PURSUIT.escort, abilities: [A('heal')] }),
  foe('thief', { tier: 2, targetPriority: 53, tags: ['drain'], hp: 36, speed: 0, drain: { reach: 4, frac: 0.35 } }),
  foe('firez', { tier: 2, targetPriority: 45, tags: ['melee', 'area'], hp: 48, speed: 2.8, attack: 4, steer: PURSUIT.mixed, abilities: [A('fire-trail')], death: [deathEvent('fire-death', 4)] }),
  foe('mole', { tier: 3, targetPriority: 73, tags: ['burrow', 'area'], hp: 70, speed: 3.2, attack: 5, move: { kind: 'burrow', trigger: 10, time: 1.1, ability: A('emerge') } }),
  foe('cannon', { tier: 3, targetPriority: 92, tags: ['ranged', 'area'], hp: 52, speed: 1.5, attack: 5, move: { kind: 'walk', stopAt: 20 }, abilities: [A('cannon')] }),
  foe('ice', { tier: 2, targetPriority: 62, tags: ['tank', 'control'], defense: 'shield', hp: 48, speed: 2.2, steer: PURSUIT.mixed, death: [deathEvent('ice-death', 0)] }),
  foe('officer', { tier: 3, targetPriority: 95, tags: ['support'], hp: 45, speed: 1.5, attack: 3, steer: PURSUIT.escort, abilities: [A('officer')] }),
  foe('mycelium', { tier: 2, targetPriority: 49, tags: ['melee', 'control'], hp: 38, speed: 3, attack: 5, steer: PURSUIT.mixed, contact: contact('mycelium-bite') }),
  // Boss summon can spawn only bfoe. A shot-destructible large rolling object uses the same body/contact/event contract.
  foe('rolling-drum', { targetLabel: 'prop', moveScale: 1, tier: 2, targetPriority: 55, tags: ['fast', 'explosive', 'obstacle'], label: '굴러오는 드럼통', defense: 'building', hp: 24, r: 0.48, speed: 5, attack: 4,
    contact: drumContact, death: drumDeaths }),
  boss('desert', { tier: 5, targetPriority: 85, tags: ['tank', 'melee', 'summon'] }, '우락이', 850, 6, ['slam','line','charge'], { stagger: { damage: 90, time: 1.3, push: 2, contactOnly: true } }),
  boss('snow', { tier: 5, targetPriority: 86, tags: ['tank', 'melee', 'summon'] }, '빙수', 950, 6, ['slam','line','double']),
  boss('city', { tier: 5, targetPriority: 87, tags: ['tank', 'melee', 'area', 'summon'] }, '와장창', 1100, 7, ['slam','wide','drumroll']),
  boss('forest', { tier: 5, targetPriority: 88, tags: ['tank', 'ranged', 'summon'] }, '뽀글이', 1000, 6, ['volley','line','double']),
  boss('lava', { tier: 5, targetPriority: 91, tags: ['tank', 'area', 'ranged'] }, '화르륵', 1200, 8, ['slam','wide','firespray']),
  boss('park', { tier: 5, targetPriority: 90, tags: ['tank', 'melee', 'summon'] }, '곰곰이', 1150, 7, ['charge','double','line']),
  // C02 finale uses a single positional mechanic and ordinary contact.
  boss('last-parade', { tier:5, targetPriority:100, tags:['tank','melee'] }, '마지막 퍼레이드 차', 1350, 5, [],
    {move:{speed:1.5,approach:1.3,sweep:{edge:3.5,halfX:.45,halfZ:.72,life:1.35,slow:.68}},phases:[]}),
  // C1 final forms: separate definitions, initially same combat kit as each named boss.
  boss('desert-king', { tier: 5, targetPriority: 93, tags: ['tank', 'melee', 'summon'] }, '우락이', 850, 6, ['slam','line','charge'], { stagger: { damage: 90, time: 1.3, push: 2, contactOnly: true } }),
  boss('snow-king', { tier: 5, targetPriority: 94, tags: ['tank', 'melee', 'summon'] }, '빙수', 950, 6, ['slam','line','double']),
  boss('city-king', { tier: 5, targetPriority: 96, tags: ['tank', 'melee', 'area', 'summon'] }, '와장창', 1100, 7, ['slam','wide','drumroll']),
  boss('forest-king', { tier: 5, targetPriority: 97, tags: ['tank', 'ranged', 'summon'] }, '뽀글이', 1000, 6, ['volley','line','double']),
  boss('lava-king', { tier: 5, targetPriority: 99, tags: ['tank', 'area', 'ranged'] }, '화르륵', 1200, 8, ['slam','wide','firespray']),
  boss('park-king', { tier: 5, targetPriority: 98, tags: ['tank', 'melee', 'summon'] }, '곰곰이', 1150, 7, ['charge','double','line']),
  // Regional midbosses.
  boss('mid-lost-giant', { tier: 4, targetPriority: 77, tags: ['tank', 'melee'] }, '길 잃은 거인', 400, 4, ['slam','charge']),
  boss('mid-yeti', { tier: 4, targetPriority: 78, tags: ['tank', 'melee'] }, '설인', 460, 4, ['slam','double']),
  boss('mid-demolition', { tier: 4, targetPriority: 79, tags: ['tank', 'area', 'summon'] }, '철거 작업자', 480, 5, ['wide','drumroll']),
  boss('mid-mycelium', { tier: 4, targetPriority: 80, tags: ['tank', 'ranged', 'summon'] }, '균사 거인', 430, 4, ['volley','line']),
  boss('mid-coal', { tier: 4, targetPriority: 82, tags: ['tank', 'ranged', 'melee'] }, '석탄 노동 거인', 500, 5, ['volley','slam']),
  boss('mid-conductor', { tier: 4, targetPriority: 84, tags: ['tank', 'area'] }, '악단 지휘자', 450, 4, ['double','wide']),
  policy('bite','hit','normal','foe'), policy('mycelium-bite','hit','normal','mycelium'),
  policy('spit','hit','normal','spit'), policy('toxic-pool','hit','normal','toxin'),
  policy('bomb-hostile','hit','normal','bomb'), policy('bomb-collateral','hit','normal','bomb'),
  policy('leap','hit','normal','leap'), policy('fire-trail','hit','normal','fire'), policy('fire-death','hit','normal','fire'),
  policy('emerge','hit','normal','mole'), policy('cannon','hit','normal','cannon'),
  policy('clash','hit','normal','boss-clash'), policy('slam','activation','heavy','boss'), policy('volley','hit','normal','boss'),
  policy('charge','hit','normal','boss'), policy('wide','activation','heavy','boss'), policy('double','activation','heavy','boss'),
  policy('firespray','hit','normal','fire'),
];
const bind = (namespace, keys, prefix) => Object.fromEntries(keys.map(key => [namespace + ':' + key, [prefix + key]]));
export const bindings = {
  ...bind('foe', ['grunt','runner','brute','spit'], 'bfoe:'),
  ...bind('elite', ['toxic','split','shield','bomb','cart','leap','healer','thief','firez','mole','cannon','ice','officer','mycelium'], 'bfoe:'),
  ...bind('boss', ['desert','snow','city','forest','lava','park'], 'bboss:'),
  ...bind('kingboss', ['desert-king','snow-king','city-king','forest-king','lava-king','park-king','last-parade'], 'bboss:'),
  ...bind('midboss', ['mid-lost-giant','mid-yeti','mid-demolition','mid-mycelium','mid-coal','mid-conductor'], 'bboss:'),
  ...bind('pattern', ['slam','volley','line','charge','wide','double','drumroll','firespray'], 'l2ability:c-'),
};
