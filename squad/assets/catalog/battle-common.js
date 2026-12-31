// CD-E06 shared product definitions. Initial affinity values are provisional user candidates
// (CD-E01 fixtures INITIAL_AFFINITY; CD-E03 direction), not TEST_AFFINITY or final balance.
const source = 'catalog/battle-common.js';
const def = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source, data });
// Move the old human bonus into base power. Preserve non-boss hit damage.
const sniperPower = 1.2;
const affinity = [
  ['light', 1.1, 0.9, 1.0, 1.0],
  ['rifle', 1.0, 1.2, 1.2, 1.0],
  ['shotgun', 1.5, 0.7, 1.0, 1.5],
  // The squad's chosen guns only (2026-12-26 user decision: each gun has its own character, 기관단총 = 'light' is the plain reference).
  // 소총 takes down shields and brutes but is weak on a crowd and on doors; 산탄총 breaks crowds and doors but is weak on shields and brutes.
  // Last column: bosses, apart from brutes, so the elite role does not decide every boss fight.
  ['body-rifle', 0.9, 1.8, 1.6, 0.85, 1.1],
  ['body-shotgun', 2.1, 0.6, 0.9, 2.2, 1.8],
  ['heavy', 0.8, 1.2, 1.5, 1.5],
  ['sniper', 1, 1.5 / sniperPower, 1.3 / sniperPower, 0.5 / sniperPower, 1],
];
export const AFFINITY_ID = 'l2affinity:initial';
export const l2 = [
  ...affinity.map(([key]) => def('l2attack', key, key === 'sniper' ? { basePower: sniperPower } : {})),
  def('l2affinity', 'initial', { rows: affinity.map(([key, human, shield, large, building, boss]) =>
    ({ attack: 'l2attack:' + key, human, shield, large, building, ...(boss === undefined ? {} : { labels: [{ label: 'boss', value: boss }] }) })) }),
  def('l2effect', 'direct', { trigger: 'hit', to: 'target', op: { kind: 'hp', mode: 'damage', basis: 'unit', factor: 1 } }),
  def('l2effect', 'mend', { trigger: 'hit', to: 'target', op: { kind: 'hp', mode: 'heal', basis: 'unit', factor: 1 } }),
];
