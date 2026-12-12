// CD-E06-C production enemy definitions. Numbers are provisional until CD-BAL.
// Legacy IDs are bindings, not runtime branches. No asset or encounter activation here.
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
const friendly = { filter: 'friendly', targetLabels: ['foe'] };
export const l2 = [
  effect('mycelium', { op: { kind: 'hp', mode: 'damage', basis: 'attack', factor: 0.2 }, duration: S(3), interval: S(0.5), group: 'mycelium-contact', stacking: refresh }),
  effect('officer', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 1.25 }, duration: S(1), group: 'officer-command', stacking: refresh }),
  effect('ice-death', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.6 }, duration: S(1.5), group: 'ice-death', stacking: refresh }),
  ab('bite', { attackType: 'l2attack:light', range: M(2.5) }, 'FOE_BASE/contact'),
  ab('mycelium-bite', { attackType: 'l2attack:light', range: M(2.5), effects: [...direct, E('mycelium')] }),
  ab('spit', { ...point(1.2, 0.9), range: M(18), period: S(2.4), coefficient: 1.1 }),
  ab('toxic-pool', { ...event(1.5, 0.8, 5, 0.5), coefficient: 0.35 }),
  ab('bomb-hostile', { ...event(2.2), coefficient: 0.8 }),
  ab('bomb-collateral', { ...event(2.2), targetLabels: ['foe','boss','prop'], coefficient: 1.5 }),
  ab('cart-hostile', { ...event(2.2), coefficient: 0.5 }),
  ab('cart-collateral', { ...event(2.2), targetLabels: ['foe','boss','prop'], coefficient: 1.5 }),
  ab('leap', { ...event(1.2), coefficient: 1.2 }),
  ab('heal', { attackType: undefined, ...event(3), ...friendly, coefficient: 0.5, period: S(0.8), effects: ['l2effect:mend'] }),
  ab('fire-trail', { ...event(0.8, 0.1, 4, 0.5), period: S(0.8), coefficient: 0.25 }),
  ab('fire-death', { ...event(1.2, 0.2, 5, 0.5), coefficient: 0.35 }),
  ab('emerge', { ...event(1.2), coefficient: 1.2 }),
  ab('cannon', { ...point(2, 1.2), range: M(30), period: S(2.5), coefficient: 1.6 }),
  ab('ice-death', { attackType: undefined, ...event(1.5), ...friendly, coefficient: 0, effects: [E('ice-death')] }),
  ab('officer', { attackType: undefined, ...event(4), ...friendly, coefficient: 0, period: S(0.5), delivery: area(0, 1, 0, 'source'), effects: [E('officer')] }),
  // The telegraph draws these exact shapes; repeats get fresh warnings, not hidden second impacts.
  ab('slam', { targeting: near('point'), range: M(40), shape: line(26, 2.0) }),
  ab('volley', { ...point(1.2, 0.3), coefficient: 0.8 }),
  ab('line', { ...point(1), coefficient: 0 }),
  ab('charge', { targeting: near('point'), range: M(40), shape: line(12, 2.2), coefficient: 1.5 }),
  ab('wide', { targeting: near('point'), range: M(40), shape: line(26, 4.4), coefficient: 1.25 }),
  ab('double', { targeting: near('point'), range: M(40), shape: line(26, 1.8) }),
  ab('drumroll', { ...point(1), coefficient: 0 }),
  ab('firespray', { ...point(1.8, 0.3, 5, 0.5), coefficient: 0.45 }),
  ab('rolling-drum-contact', { range: M(2.5), coefficient: 1.5 }),
  ab('rolling-drum-burst', { ...event(2.2), targetLabels: ['foe','boss','prop'], coefficient: 2 }),
];
const contact = (ability = 'bite', events) => ({ ability: A(ability), reach: 1.2, ...(events ? { events } : {}) });
const deathEvent = (ability, attack, team = 'enemy') => ({ kind: 'event', ability: A(ability), attack, team });
const contactEvent = (ability, attack, team) => ({ ability: A(ability), attack, team });
const foe = (key, data) => d('bfoe', key, { label: key, defense: 'human', hp: 30, r: 0.42, speed: 3.2, attack: 3, contact: contact(), move: { kind: 'walk' }, ...data });
const blast = key => [
  contactEvent(key + '-hostile', 4, 'enemy'),
  contactEvent(key + '-collateral', 6, 'ally'),
];
const deathBlast = key => [deathEvent(key + '-hostile', 4), deathEvent(key + '-collateral', 6, 'ally')];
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
const boss = (key, label, hp, attack, roles, extra = {}) => {
  const slots = roles.map(role => ({ role, ability: A(role), auto: false }));
  return d('bboss', key, { label, hp, attack, defense: 'large', halfX: 1.8, depth: 0.8, gap: 0.8,
    slots, phases: [{ below: 0.5, slots, defense: 'large', depth: 0.8, rate: 1.25 }],
    patterns: roles.map(role => pattern[role]), ...extra });
};
const policy = (key, lossUnit, threat, cause) => d('bpolicy', 'c-' + key, { ability: A(key), lossUnit, threat, cause });
export const battle = [
  foe('grunt', {}),
  foe('runner', { hp: 22, speed: 6.2, r: 0.36, attack: 3 }),
  foe('brute', { defense: 'large', hp: 90, speed: 1.6, r: 0.95, attack: 8 }),
  foe('spit', { speed: 0, r: 0.5, hp: 24, attack: 4, abilities: [A('spit')] }),
  foe('toxic', { hp: 35, death: [deathEvent('toxic-pool', 4)] }),
  foe('split', { hp: 45, death: [{ kind: 'spawn', foe: F('runner'), count: 2, spread: 1 }] }),
  foe('shield', { defense: 'shield', hp: 55, speed: 2.4 }),
  foe('bomb', { hp: 36, speed: 4.4, r: 0.55, contact: contact('bite', blast('bomb')), death: deathBlast('bomb') }),
  foe('cart', { hp: 48, speed: 2.8, r: 0.55, contact: contact('bite', blast('cart')), death: deathBlast('cart') }),
  foe('leap', { hp: 45, attack: 5, move: { kind: 'leap', trigger: 8, warn: 1.1, ability: A('leap') } }),
  foe('healer', { hp: 42, speed: 2, attack: 4, abilities: [A('heal')] }),
  foe('thief', { hp: 36, speed: 0, drain: { reach: 4, frac: 0.35 } }),
  foe('firez', { hp: 48, speed: 2.8, attack: 4, abilities: [A('fire-trail')], death: [deathEvent('fire-death', 4)] }),
  foe('mole', { hp: 70, speed: 3.2, attack: 5, move: { kind: 'burrow', trigger: 10, time: 1.1, ability: A('emerge') } }),
  foe('cannon', { hp: 52, speed: 1.5, attack: 5, move: { kind: 'walk', stopAt: 20 }, abilities: [A('cannon')] }),
  foe('ice', { defense: 'shield', hp: 48, speed: 2.2, death: [deathEvent('ice-death', 0)] }),
  foe('officer', { hp: 45, speed: 1.5, attack: 3, abilities: [A('officer')] }),
  foe('mycelium', { hp: 38, speed: 3, attack: 5, contact: contact('mycelium-bite') }),
  // Boss summon can spawn only bfoe. A shot-destructible large rolling object uses the same body/contact/event contract.
  foe('rolling-drum', { label: '굴러오는 드럼통', defense: 'building', hp: 24, r: 0.48, speed: 5, attack: 5,
    contact: contact('rolling-drum-contact'), death: [deathEvent('rolling-drum-burst', 8, 'ally')] }),
  boss('desert', '우락이', 850, 6, ['slam','line','charge'], { stagger: { damage: 90, time: 1.3, push: 2 } }),
  boss('snow', '빙수', 950, 6, ['slam','line','double']),
  boss('city', '와장창', 1100, 7, ['slam','wide','drumroll']),
  boss('forest', '뽀글이', 1000, 6, ['volley','line','double']),
  boss('lava', '화르륵', 1200, 8, ['slam','wide','firespray']),
  boss('park', '곰곰이', 1150, 7, ['charge','double','line']),
  // New candidates are registered, not selected/placed by this module.
  boss('mid-lost-giant', '길 잃은 거인', 400, 4, ['slam','charge']),
  boss('mid-yeti', '설인', 460, 4, ['slam','double']),
  boss('mid-demolition', '철거 작업자', 480, 5, ['wide','drumroll']),
  boss('mid-mycelium', '균사 거인', 430, 4, ['volley','line']),
  boss('mid-coal', '석탄 노동 거인', 500, 5, ['volley','slam']),
  boss('mid-conductor', '악단 지휘자', 450, 4, ['double','wide']),
  policy('bite','hit','normal','foe'), policy('mycelium-bite','hit','normal','mycelium'),
  policy('spit','hit','normal','spit'), policy('toxic-pool','hit','normal','toxin'),
  policy('bomb-hostile','hit','normal','bomb'), policy('bomb-collateral','hit','normal','bomb'),
  policy('cart-hostile','hit','normal','cart'), policy('cart-collateral','hit','normal','cart'),
  policy('leap','hit','normal','leap'), policy('fire-trail','hit','normal','fire'), policy('fire-death','hit','normal','fire'),
  policy('emerge','hit','normal','mole'), policy('cannon','hit','normal','cannon'),
  policy('slam','activation','heavy','boss'), policy('volley','hit','normal','boss'),
  policy('charge','hit','normal','boss'), policy('wide','activation','heavy','boss'), policy('double','activation','heavy','boss'),
  policy('firespray','hit','normal','fire'), policy('rolling-drum-contact','hit','normal','drum'),
  policy('rolling-drum-burst','hit','normal','drum'),
];
const bind = (namespace, keys, prefix) => Object.fromEntries(keys.map(key => [namespace + ':' + key, [prefix + key]]));
export const bindings = {
  ...bind('foe', ['grunt','runner','brute','spit'], 'bfoe:'),
  ...bind('elite', ['toxic','split','shield','bomb','cart','leap','healer','thief','firez','mole','cannon','ice','officer','mycelium'], 'bfoe:'),
  ...bind('boss', ['desert','snow','city','forest','lava','park'], 'bboss:'),
  ...bind('midboss', ['mid-lost-giant','mid-yeti','mid-demolition','mid-mycelium','mid-coal','mid-conductor'], 'bboss:'),
  ...bind('pattern', ['slam','volley','line','charge','wide','double','drumroll','firespray'], 'l2ability:c-'),
};
