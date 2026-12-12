// CD-E06-AB production allied definitions. All numbers provisional; no legacy or runtime imports.
// IDs are stable data references, not character definitions or engine dispatch keys.
const S = value => ({ value, unit: 'Sec' }), M = value => ({ value, unit: 'M' });
const def = (namespace, key, data, anchor) => ({ namespace, id: namespace + ':' + key,
  source: 'catalog/battle-allies.js; roster.js#' + anchor, data });
const A = key => 'l2ability:ally-' + key, E = key => 'l2effect:ally-' + key, B = key => 'bmod:ally-' + key;
const projectile = (speed, dist, maxTargets = 1, retain = 1) => ({ kind: 'projectile', speed: { value: speed, unit: 'MPerSec' }, radius: M(0.1), maxDistance: M(dist), pierce: { maxTargets, retain } });
const instant = { kind: 'instant' };
const near = mode => ({ mode, select: 'nearest' });
const circle = (radius, maxTargets = 8) => ({ kind: 'circle', radius: M(radius), maxTargets });
const area = (delay, pulses, interval) => ({ kind: 'area', delay: S(delay), pulses, interval: S(interval), anchor: 'fixed' });
const ability = (key, data, anchor) => def('l2ability', 'ally-' + key, {
  coefficient: 1, period: S(1), range: M(20), targeting: { mode: 'forward' }, filter: 'hostile',
  volley: { count: 1, spreadDeg: 0 }, burst: { count: 1, interval: S(0) },
  shape: { kind: 'single' }, delivery: instant, effects: ['l2effect:direct'], ...data
}, anchor);
const atk = type => ({ attackType: 'l2attack:' + type });
const effect = (key, data, anchor) => def('l2effect', 'ally-' + key, { trigger: 'hit', to: 'target', ...data }, anchor);
const status = (duration, extra = {}) => ({ duration: S(duration), stacking: { policy: 'refresh', max: 1 }, ...extra });
const damage = (basis, factor) => ({ kind: 'hp', mode: 'damage', basis, factor });
const guns = [
  { key: 'rifle', type: 'rifle', hz: 10, range: 30, pad: 0.42, speed: 45, coef: 1 },
  { key: 'shotgun', type: 'shotgun', hz: 4, range: 24, pad: 1.52, speed: 40, coef: 2 },
  { key: 'marksman', type: 'sniper', hz: 3, range: 40, pad: 0.12, speed: 120, coef: 2.5, aimed: true },
];
const profiles = ['pierce'];
const gunAbility = (g, profile = '') => ability('gun-' + g.key + (profile ? '-' + profile : ''), {
  ...atk(g.type), coefficient: g.coef * (profile === 'pierce' ? 0.96 : 1), period: S(1 / g.hz), range: M(g.range),
  targeting: g.aimed ? near('target') : { mode: 'forward' },
  volley: { count: 1, spreadDeg: 0, lane: { from: 'body', pad: g.pad, jitter: 0.8 } },
  delivery: projectile(g.speed, g.range, profile === 'pierce' ? 2 : 1, profile === 'pierce' ? 0.6 : 1)
}, 'GUNS/AMMO');
const healing = (key, coefficient, period, anchor) => ability(key, { coefficient, period: S(period), range: M(2),
  targeting: { mode: 'self' }, filter: 'friendly', shape: circle(2, 4), effects: ['l2effect:mend'] }, anchor);
const aimed = (key, type, coefficient, period, range, more, anchor) => ability(key, {
  ...atk(type), coefficient, period: S(period), range: M(range), targeting: near('target'), ...more
}, anchor);
const cone = (key, radius, coefficient, anchor) => ability(key, {
  ...atk('heavy'), coefficient, range: M(radius), shape: { kind: 'cone', radius: M(radius), angleDeg: 120, maxTargets: 16 },
  effects: ['l2effect:direct', E('push'), E('stun')]
}, anchor);
export const l2 = [
  ...guns.flatMap(g => [gunAbility(g), ...profiles.map(p => gunAbility(g, p))]),
  effect('frost', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.75 }, ...status(0.8, { group: 'ally-frost' }) }, 'AMMO'),
  effect('acid', { op: damage('attack', 0.1), ...status(3, { group: 'ally-acid', interval: S(1) }) }, 'AMMO'),
  // Independent on-hit arc: the L2 follow-up picks the nearest other hostile from the impact target.
  // It does not inherit riders, so pierce and other ammo stack without recursive arcs.
  effect('shock', { op: { kind: 'cast', ability: A('shock-arc') } }, 'AMMO'),
  ability('shock-arc', { ...atk('rifle'), coefficient: 0.4, range: M(2), targeting: near('target') }, 'AMMO'),
  effect('burst', { op: { kind: 'cast', ability: A('burst-splash') } }, 'AMMO'),
  ability('burst-splash', { ...atk('heavy'), coefficient: 0.35, range: M(1), targeting: { mode: 'self' }, shape: circle(1) }, 'AMMO'),
  // CD-HR: ordinary ammo replaces cure. Only actual foe bodies below the post-hit HP threshold; never bosses, gates or props.
  effect('execute', { targetLabels: ['foe'], op: { kind: 'execute' }, when: { kind: 'compare', metric: { kind: 'hp-ratio' }, op: 'lte', value: 0.1 } }, 'AMMO'),
  // Eutteum-only reusable effect: chance and per-target cooldown are provisional balance inputs, not engine constants.
  effect('knockback', { targetLabels: ['foe'], chance: 0.1, op: { kind: 'displace', distance: M(1) }, limit: { targetCooldown: S(0.4) } }, 'HEROES'),
  effect('crit', { chance: 0.05, op: damage('unit', 1) }, 'PETS'),
  effect('push', { op: { kind: 'displace', distance: M(2) } }, 'HEROES'),
  effect('stun', { op: { kind: 'restrict', move: true, attack: true }, ...status(0.4) }, 'HEROES'),
  healing('special-medic', 0.7, 1, 'UNITS'),
  ...[1.2, 1.05, 0.9].map((p, i) => aimed('special-sniper' + (i ? '-lv' + (i + 1) : ''), 'sniper', 3, p, 40,
    { delivery: projectile(120, 40) }, 'UNITS')),
  ...[2.4, 2.2, 2].map((p, i) => aimed('special-rocket' + (i ? '-lv' + (i + 1) : ''), 'heavy', 2.5, p, 30,
    { delivery: projectile(25, 30), shape: circle(2.2 + i * 0.4) }, 'UNITS')),
  ...[1, 1.2, 1.4].map((radius, i) => ability('special-flame' + (i ? '-lv' + (i + 1) : ''), {
    ...atk('heavy'), coefficient: 0.55, period: S(3), range: M(20), targeting: near('point'),
    delivery: area(0, 5, 0.5), shape: circle(radius + 1, 12)
  }, 'UNITS')),
  cone('hero-mungchi', 6, 2, 'HEROES'),
  healing('hero-bori', 6, 1, 'HEROES'),
  aimed('hero-nabi', 'sniper', 8, 1, 40, { burst: { count: 8, interval: S(0.35) }, delivery: projectile(120, 40) }, 'HEROES'),
  cone('hero-fox', 4, 5, 'HEROES'),
  ability('hero-penguin', { ...atk('heavy'), coefficient: 4, range: M(35), targeting: near('point'), delivery: area(1, 6, 0.15), shape: circle(2.4, 12) }, 'HEROES'),
  healing('hero-sprite', 4, 1, 'HEROES'),
  aimed('support-nabi', 'sniper', 4, 1, 40, { delivery: projectile(120, 40) }, 'PETS'),
  aimed('support-penguin', 'rifle', 3, 1, 40, { delivery: projectile(65, 40) }, 'PETS'),
  ability('support-cat', { ...atk('light'), coefficient: 1.5, range: M(24), volley: { count: 3, spreadDeg: 20 }, delivery: projectile(40, 24) }, 'PETS'),
];
const shotTable = [1,4,9,16,25,36,49,64,81,100].map((from, i) => ({ from, shots: i + 3 }));
const shotAttack = [{ n: 1, value: 1 }, { n: 100, value: 2 }, { n: 1000, value: 4 }, { n: 9999, value: 8 }];
const mod = (key, effects, anchor, extra = {}) => def('bmod', 'ally-' + key, { label: key, maxLv: 1, effects, ...extra }, anchor);
const val = (kind, value, extra = {}) => ({ kind, value: [value], ...extra });
const power = (v, src = ['body']) => val('attack.mul', v, { src });
const rider = key => ({ kind: 'attack.rider', ids: [E(key)], src: ['body'] });
const profile = key => ({ kind: 'attack.profile', key });
// C #328 uses loss causes (not prop names): prop covers wall/door/shutter.
const road = ['saw', 'prop', 'drum', 'rock', 'mine', 'fire', 'toxin', 'spit'];
const levels = key => Array.from({ length: 9 }, (_, i) => ({
  attackScale: 1 + 0.2 * (i + 1),
  ...(key !== 'medic' && i < 2 ? { ability: A('special-' + key + '-lv' + (i + 2)) } : {})
}));
const special = (key, label, role, select) => def('bspecial', key, {
  label, role, ability: A('special-' + key), policy: select ? 'targeted' : 'auto', ...(select ? { select } : {}),
  attackScale: 1, levels: levels(key), fallback: 4
}, 'UNITS');
const active = (key, aim) => ({ kind: 'l2Activate', ability: A(key), ...(aim ? { aim } : {}) });
const timed = (key, duration) => ({ kind: 'timedModifier', mod: B(key), duration });
const passive = key => [{ mod: B(key) }];
// Non-L2 kits have a dormant required ability reference; only the typed actions execute.
const kit = (ns, key, label, cd, actions, extra = {}, abilityKey = 'hero-bori') => def(ns, key, {
  label, ability: A(abilityKey), chargeMax: 100, cost: 100, chargePerSec: 100 / cd, cd, actions, ...extra
}, ns === 'bhero' ? 'HEROES' : 'PETS');
const hero = (...args) => kit('bhero', ...args);
const support = (...args) => kit('bsupport', ...args);
const passiveSupport = (key, label, modKey) => support(key, label, 600, [timed(modKey, 1)], { passive: passive(modKey) });
export const battle = [
  ...guns.map(g => def('bweapon', g.key, { template: A('gun-' + g.key), role: 'gun', ...(g.aimed ? { aim: 'highestHp' } : {}),
    profiles: profiles.map(key => ({ key, template: A('gun-' + g.key + '-' + key) })), shotTable, shotAttack }, 'GUNS')),
  def('bsquad', 'main', { label: '숫자부대', start: 10, nMax: 9999, weapon: 'bweapon:rifle', death: { minLoss: 3, frac: 0.2, chance: 0.25 }, escortMin: 3 }, 'UNITS'),
  // E07 must include this unconditional initial modifier in all applicable loadouts.
  mod('saw-special-guard', [val('death.guard', 1, { causes: ['saw'] })], 'UNITS'),
  mod('ammo-pierce', [profile('pierce')], 'AMMO'),
  mod('ammo-burst', [rider('burst')], 'AMMO'),
  mod('ammo-rapid', [val('attack.speed', 1.25, { src: ['body'] })], 'AMMO'),
  mod('ammo-frost', [rider('frost')], 'AMMO'),
  mod('ammo-shock', [rider('shock')], 'AMMO'),
  mod('ammo-acid', [rider('acid')], 'AMMO'),
  mod('ammo-execute', [rider('execute')], 'AMMO'),
  // Private kit modules: no general ammo binding and no command/card/relic acquisition.
  mod('eutteum-knockback', [rider('knockback')], 'HEROES', { kitOnly: true }),
  mod('eutteum-knockback-specials', [{ kind: 'attack.rider', ids: [E('knockback')], src: ['special'], targetIds: ['bspecial:sniper','bspecial:rocket','bspecial:flame'] }], 'HEROES', { kitOnly: true }),
  mod('eutteum-knockback-sniper', [{ kind: 'attack.rider', ids: [E('knockback')], src: ['special'], targetIds: ['bspecial:sniper'] }], 'HEROES', { kitOnly: true }),
  special('medic', '의무병', 'heal'),
  special('sniper', '저격수', 'snipe', 'highestHp'),
  special('rocket', '로켓병', 'rocket', 'densest'),
  special('flame', '화염병', 'flame', 'densest'),
  mod('mungchi-passive', [val('loss.contact', 0.1)], 'HEROES'),
  mod('mungchi-horn', [power(1.12, ['body','special'])], 'HEROES'),
  mod('bori-passive', [val('heal.periodic', 0.3)], 'HEROES'),
  mod('bori-guard', [val('loss.reduce', 0.5)], 'HEROES'),
  mod('nabi-passive', [power(1.15, ['special'])], 'HEROES'),
  mod('fox-passive', [rider('crit')], 'HEROES'),
  mod('fox-counter', [val('loss.contact', 1)], 'HEROES'),
  mod('penguin-passive', [val('attack.speed', 1.1, { src: ['body'] })], 'HEROES'),
  mod('cat-passive', [val('gate.reduce', 0.2)], 'HEROES'),
  mod('sprite-passive', [val('loss.reduce', 0.42, { causes: road })], 'HEROES'),
  mod('sprite-guard', [val('loss.reduce', 1, { causes: road })], 'HEROES'),
  mod('newt-passive', [val('death.guard', 0.5)], 'HEROES'),
  mod('newt-work', [power(1.6, ['special']), val('loss.reduce', 0.5, { threat: 'heavy' })], 'HEROES'),
  mod('puppy-passive', [val('gain.mul', 1.2, { causes: ['crate'] })], 'HEROES'),
  hero('mungchi', '뭉치', 16, [active('hero-mungchi'), timed('mungchi-horn',5)], { duration: 5, passive: passive('mungchi-passive') }, 'hero-mungchi'),
  hero('bori', '보리', 20, [active('hero-bori'), timed('bori-guard',2.5)], { duration: 2.5, passive: passive('bori-passive') }),
  hero('nabi', '나비', 15, [active('hero-nabi','highestHp')], { duration: 3, passive: passive('nabi-passive') }, 'hero-nabi'),
  hero('fox', '모루', 15, [active('hero-fox'), timed('fox-counter',3)], { duration: 3, passive: passive('fox-passive') }, 'hero-fox'),
  hero('penguin', '방울', 16, [active('hero-penguin','densest')], { duration: 1.5, passive: passive('penguin-passive') }, 'hero-penguin'),
  hero('cat', '쪽지', 16, [{ kind: 'fieldAction', field: 'gatePull' }], { passive: passive('cat-passive') }),
  hero('sprite', '이슬', 18, [active('hero-sprite'), timed('sprite-guard',2)], { duration: 2, passive: passive('sprite-passive') }, 'hero-sprite'),
  hero('newt', '영차', 18, [timed('newt-work',4)], { duration: 4, passive: passive('newt-passive') }),
  hero('puppy', '짤랑', 18, [{ kind: 'grantTroops', n: 5 }], { passive: passive('puppy-passive') }),
  mod('support-fox', [rider('crit')], 'PETS'),
  mod('support-sprite', [val('loss.evade', 0.04)], 'PETS'),
  mod('support-newt', [val('attack.speed', 1.1, { src: ['special'] })], 'PETS'),
  mod('support-mungchi', [val('gate.bonus', 1)], 'PETS'),
  mod('support-bori', [val('heal.periodic', 0.2)], 'PETS'),
  passiveSupport('fox', '모루 지원', 'support-fox'),
  support('penguin', '방울 지원', 5, [active('support-penguin','highestHp')], { auto: { when: 'target' } }, 'support-penguin'),
  support('cat', '쪽지 지원', 5, [active('support-cat')], { auto: { when: 'ready' } }, 'support-cat'),
  passiveSupport('sprite', '이슬 지원', 'support-sprite'),
  passiveSupport('newt', '영차 지원', 'support-newt'),
  passiveSupport('mungchi', '뭉치 지원', 'support-mungchi'),
  passiveSupport('bori', '보리 지원', 'support-bori'),
  support('nabi', '나비 지원', 4, [active('support-nabi','highestHp')], { auto: { when: 'target' } }, 'support-nabi'),
  // support:puppy is settlement-only, not a fake combat kit.
];
export const bindings = Object.fromEntries([
  ...guns.map(g => ['weapon:' + g.key, ['bweapon:' + g.key, A('gun-' + g.key), ...profiles.map(p => A('gun-' + g.key + '-' + p))]]),
  ...['pierce','burst','rapid','frost','shock','acid','execute'].map(key => ['ammo:' + key, [B('ammo-' + key)]]),
  ...['medic','sniper','rocket','flame'].map(key => ['special:' + key, ['bspecial:' + key, A('special-' + key)]]),
  ...['mungchi','bori','nabi','fox','penguin','cat','sprite','newt','puppy'].map(key => ['kit:' + key, ['bhero:' + key]]),
  ...['fox','penguin','cat','sprite','newt','mungchi','bori','nabi'].map(key => ['support:' + key, ['bsupport:' + key]]),
]);
