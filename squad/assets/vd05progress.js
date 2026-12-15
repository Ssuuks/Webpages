// Appearance only: M01 progress and N01 completed history remain authoritative.
import { settledBy, levelAt, worldEnd } from './c1.js';
export const VD2_AT = levelAt(2, 10), VD3_AT = worldEnd(4);
export const FIRST_SETTLEMENT_SCENE = 'dawn1_1';
export function settlementComplete(game) {
  const h = game.scene.history[FIRST_SETTLEMENT_SCENE];
  return settledBy(game.progress.maxL) && !!h && !h.omitted && (h.read === true || h.skipped === true);
}
export function villageAppearance(game) {
  if (!settlementComplete(game)) return 0;
  const next = game.progress.maxL;
  // V4 renderer exists; its C2 trigger belongs to approved C2 content.
  return next > VD3_AT ? 3 : next > VD2_AT ? 2 : 1;
}
export function villageNextText(stage) {
  return stage === 1 ? '다음 확장 · 무너진 도시 10판' : stage === 2 ? '다음 확장 · 용암 협곡 마지막 판' : stage >= 3 ? '마을의 다음 확장은 이후 이야기에서' : '';
}
