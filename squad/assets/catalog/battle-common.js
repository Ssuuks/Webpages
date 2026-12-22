// CD-E06 shared product definitions. Initial affinity values are provisional user candidates
// (CD-E01 fixtures INITIAL_AFFINITY; CD-E03 direction), not TEST_AFFINITY or final balance.
const source = 'catalog/battle-common.js';
const def = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source, data });
const affinity = [
  ['light', 1.1, 0.9, 1.0, 1.0],
  ['rifle', 1.0, 1.2, 1.2, 1.0],
  ['shotgun', 1.5, 0.7, 1.0, 1.5],
  ['body-rifle', 1.0, 1.35, 1.35, 1.0],   // the squad's chosen 소총 only (2026-12-22)
  ['body-shotgun', 1.7, 0.7, 1.0, 1.5],   // the squad's chosen 산탄총 only (2026-12-22)
  ['heavy', 0.8, 1.2, 1.5, 1.5],
  ['sniper', 1.2, 1.5, 1.3, 0.5],
];
export const AFFINITY_ID = 'l2affinity:initial';
export const l2 = [
  ...affinity.map(([key]) => def('l2attack', key, {})),
  def('l2affinity', 'initial', { rows: affinity.map(([key, human, shield, large, building]) =>
    ({ attack: 'l2attack:' + key, human, shield, large, building })) }),
  def('l2effect', 'direct', { trigger: 'hit', to: 'target', op: { kind: 'hp', mode: 'damage', basis: 'unit', factor: 1 } }),
  def('l2effect', 'mend', { trigger: 'hit', to: 'target', op: { kind: 'hp', mode: 'heal', basis: 'unit', factor: 1 } }),
];
