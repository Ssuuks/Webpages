// CD-E06-C production field definitions. Geometry/layout and supply belong to G01~03.
const source = 'catalog/battle-field.js';
const d = (namespace, key, data, origin = key) => ({ namespace, id: namespace + ':' + key, source: source + '#' + origin, data });
const S = value => ({ value, unit: 'Sec' }), M = value => ({ value, unit: 'M' });
const A = key => 'l2ability:field-' + key;
const near = mode => ({ mode, select: 'nearest' });
const ab = (key, data = {}) => d('l2ability', 'field-' + key, {
  attackType: 'l2attack:heavy', coefficient: 1, period: S(0.5), range: M(8), targeting: near('target'), filter: 'hostile',
  volley: { count: 1, spreadDeg: 0 }, burst: { count: 1, interval: S(0) }, shape: { kind: 'single' },
  delivery: { kind: 'instant' }, effects: ['l2effect:direct'], ...data
});
const point = radius => ({ targeting: near('point'), range: M(30), shape: { kind: 'circle', radius: M(radius), maxTargets: 12 } });
export const l2 = [
  ab('crash'),
  ab('drum-shot', { ...point(2.2), targetLabels: ['foe','boss','prop'], coefficient: 2 }),
  ab('drum-near', { ...point(2.2), coefficient: 0.5 }),
  ab('drum-touch'),
  ab('saw', { coefficient: 0.6 }),
  ab('rock', { ...point(1.2), coefficient: 1.5 }),
  // The squad's own body reaches 1.2 m to each side: a wider blast would also cover the gap a mine row leaves.
  ab('mine', { ...point(0.3), coefficient: 1.2 }),
  ab('fire', { coefficient: 0.5, period: S(0.2) }),
  ab('poison', { coefficient: 0.35, period: S(0.5) }),
];
const contact = (key = 'crash', every) => ({ ability: A(key), reach: 1, ...(every === undefined ? {} : { every }) });
const prop = (key, data) => d('bprop', key, { tags: [data.reward ? 'reward' : 'obstacle'], label: key, defense: 'building', hp: 60, halfX: 0.6, halfZ: 0.4, attack: 4, ...data });
// Shared across stationary drums, rolling drums and cart enemies. Contact is separate from shot destruction.
export const drumExplosion = [
  { ability: A('drum-shot'), attack: 8, team: 'ally' },
  { ability: A('drum-near'), attack: 8, team: 'enemy' },
];
// A drum on the road (standing or rolling) takes a share of the squad; a plain crash, such as a cart enemy's body, costs its own attack.
export const drumContact = contact('drum-touch'), crashContact = contact();
const drumDeath = { kind: 'explode', ability: drumExplosion[0].ability, attack: drumExplosion[0].attack, extra: [drumExplosion[1]] };
const trigger = (key, dist, warn, attack) => ({ ability: A(key), dist, warn, attack, team: 'enemy' });
const zone = (key, attack, every) => d('bzone', key, { label: key, ability: A(key), attack, every });
// Traps cost a share of the squad (RULES.md: saw 8%, boulder 10%, mine row 8%, fire about 20% a second), so they mean the same at 40 and at 800.
const policy = (key, cause, share, each) => d('bpolicy', 'field-' + key, { ability: A(key), lossUnit: 'hit', threat: 'normal', cause, ...(share ? { share } : {}), ...(each ? { each } : {}) });
export const battle = [
  prop('wall', { targetPriority: 58, hp: 120, halfX: 1.6, contact: contact() }),
  prop('door', { targetPriority: 56, hp: 90, halfX: 1.4, contact: contact() }),
  prop('drum', { targetPriority: 18, hp: 18, halfX: 0.45, halfZ: 0.45, contact: drumContact, death: drumDeath }),
  prop('roll', { targetPriority: 57, hp: 18, halfX: 0.45, halfZ: 0.45, move: { kind: 'roll', speed: 5 }, contact: drumContact, death: drumDeath }),
  prop('saw', { targetPriority: 0, hp: 100, halfX: 0.6, halfZ: 0.3, attack: 4, hittable: false, move: { kind: 'sway', amp: 2, period: 4 }, contact: contact('saw', 1.5) }),
  prop('rock', { targetPriority: 0, hp: 100, halfX: 0.6, halfZ: 0.6, hittable: false, trigger: trigger('rock', 6, 1.2, 6) }),
  prop('mine', { targetPriority: 0, hp: 100, halfX: 0.3, halfZ: 0.3, hittable: false, trigger: trigger('mine', 6, 1.5, 5) }),
  prop('shutter', { targetPriority: 59, hp: 90, halfX: 1.4, contact: contact(), cycle: { period: 3, open: 1.2 } }),
  prop('crate', { targetPriority: 12, hp: 20, halfX: 0.4, reward: { kind: 'troops', n: 5 } }),
  // G supplies a reward policy key; BR records a receipt, G resolves the actual reward and any fallback.
  prop('reward-crate', { targetPriority: 13, hp: 20, halfX: 0.4, reward: { kind: 'external', key: 'supply' } }),
  prop('cage', { targetPriority: 32, hp: 20, halfX: 0.4, reward: { kind: 'special', special: 'bspecial:medic' } }),
  prop('lucky-good', { targetPriority: 7, hp: 20, halfX: 0.4, reward: { kind: 'troops', n: 8 } }),
  prop('lucky-blank', { targetPriority: 3, hp: 20, halfX: 0.4, reward: { kind: 'lose', n: 3 } }),
  prop('lucky-empty', { targetPriority: 1, hp: 20, halfX: 0.4, reward: { kind: 'none' } }),
  zone('fire', 2, 0.2), zone('poison', 2, 0.5),
  policy('crash','prop',0.03,true), policy('drum-shot','drum'), policy('drum-near','drum'), policy('saw','saw',0.08), policy('rock','rock',0.1),
  policy('mine','mine',0.08), policy('fire','fire',0.04), policy('drum-touch','drum',0.08), policy('poison','toxin'),
];
// wind is a typed StageSpec band, not a catalog definition. G supplies coordinates.
// overlap is a layout recipe, not an ability; references below are real components, not a new ID.
export const bindings = {
  'obstacle:door': ['bprop:door'], 'obstacle:drum': ['bprop:drum'], 'obstacle:shield': ['bfoe:shield'],
  'trap:roll': ['bprop:roll'], 'trap:cart': ['bfoe:cart'], 'trap:fire': ['bzone:fire'], 'trap:rock': ['bprop:rock'],
  'trap:heal': ['bfoe:healer'], 'trap:firez': ['bfoe:firez'], 'trap:mine': ['bprop:mine'],
  'trap:cannon': ['bfoe:cannon'], 'trap:ice': ['bfoe:ice'],
  'trap:overlap': ['bzone:fire','bprop:drum','bprop:mine','bfoe:grunt','bprop:saw','bprop:shutter','bfoe:cart','bprop:rock','bfoe:thief'],
  'trap:shutter': ['bprop:shutter'], 'trap:mole': ['bfoe:mole'],
  'trap:bossRoll': ['l2ability:c-drumroll','bfoe:rolling-drum'], 'trap:bossFire': ['l2ability:c-firespray'],
};
