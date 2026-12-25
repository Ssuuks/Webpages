// Internal operations owned by the app (DIP-02 §3, §3.1). V0-04: op:new-game and op:discard-active.
// op:checkpoint/terminal/settle/scene-progress/scene-complete are added by V0-06/V0-08/V0-09/V0-10.
import type { Catalog } from "../contracts/catalog.ts";
import { SCHEMA_VERSION, emptyGameState } from "../contracts/state.ts";
import type { GameState, Notice, SaveEnvelope } from "../contracts/state.ts";
import { discardActive, type Discarded } from "../domain/discard.ts";

/** domain/reconcile.ts (U09-reconcile, DIP-02 §5). Injected: pure, idempotent, may throw on divergence. */
export type Reconcile = (game: GameState, catalog: Catalog) => Readonly<{ game: GameState; notices: readonly Notice[] }>;

/** Default loadout of a new game (DIP-02 §3): first owned gun in catalog order, first default ammo. */
function withDefaultLoadout(game: GameState, catalog: Catalog): GameState {
  const gunId = game.loadout.gunId ?? catalog.guns.find(g => game.gunLevels[g.id] !== undefined)?.id ?? null;
  const ammoId = game.loadout.ammoId ?? catalog.ammo.find(a => a.acquire.kind === "default")?.id ?? null;
  if (gunId === game.loadout.gunId && ammoId === game.loadout.ammoId) return game;
  return { ...game, loadout: { ...game.loadout, gunId, ammoId } };
}

/** op:new-game(saveSeed): empty state → reconcile (default guns, feature latches) → default loadout →
 * reconcile again (fixed point). Revision 1, writer epoch 1, no active. */
export function newGameEnvelope(saveSeed: number, catalog: Catalog, reconcile: Reconcile): SaveEnvelope {
  const first = reconcile(emptyGameState(saveSeed), catalog).game;
  const game = reconcile(withDefaultLoadout(first, catalog), catalog).game;
  return { schemaVersion: SCHEMA_VERSION, catalogId: catalog.catalogId, revision: 1, writerEpoch: 1, game, active: null };
}

/** op:discard-active(version | restore-failed). The next envelope for commit(guardOf(env), next). */
export function discardEnvelope(env: SaveEnvelope, catalog: Catalog, reconcile: Reconcile):
    Readonly<{ next: SaveEnvelope; discarded: Discarded; notices: readonly Notice[] }> {
  const d = discardActive(env.game, env.active, catalog);
  const r = reconcile(d.game, catalog);
  return {
    next: { ...env, revision: env.revision + 1, catalogId: catalog.catalogId, active: null, game: r.game },
    discarded: d.discarded,
    notices: r.notices,
  };
}
