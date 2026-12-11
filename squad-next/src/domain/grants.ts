/** BR-C U09-grants: single pure grant path (01-data-contract §3; DIP-02 §1). */
import type { Catalog, Grant } from "../contracts/catalog.ts";
import { GrantSchema } from "../contracts/catalog.ts";
import type { GameState, Notice } from "../contracts/state.ts";
import { NpcStageSchema } from "../contracts/state.ts";
import { Nat } from "../contracts/schema.ts";

export type GrantSource = Omit<GameState["receipts"]["grants"][string], "day">;
export type GrantOutcome = { game: GameState; notices: Notice[] };

const unchanged = (game: GameState): GrantOutcome => ({ game, notices: [] });
const own = <T>(record: Readonly<Record<string, T>>, id: string): T | undefined =>
  Object.hasOwn(record, id) ? record[id] : undefined;

export function applyGrant(
  game: GameState, grant: Grant, key: string | null, source: GrantSource, catalog: Catalog,
): GrantOutcome {
  // The ledger is checked before any effect, including notice emission.
  if (key !== null && Object.hasOwn(game.receipts.grants, key)) return unchanged(game);
  const g = GrantSchema.parse(grant);
  // Quantity grants may use a documented bundle marker, never an identity key.
  if ((g.kind === "currency" || g.kind === "item") && key !== null &&
      !/^(?:(?:first-win|rule|dev|feature):[^:]+|alarm:[^:]+:success)$/.test(key))
    throw new TypeError("quantity grant key mismatch");
  let next: GameState;
  let notice: Notice;
  switch (g.kind) {
    case "actor": {
      const identity = `actor:${g.actorId}`;
      if (key !== identity) throw new TypeError("actor grant key mismatch");
      if (!catalog.actors.some(a => a.id === g.actorId && a.kitId !== null))
        throw new TypeError("actor grant requires combat actor");
      if (Object.hasOwn(game.roster, g.actorId)) return unchanged(game);
      next = {
        ...game,
        roster: { ...game.roster, [g.actorId]: { level: 1, rank: 1, shards: 0 } },
        relationship: {
          ...game.relationship,
          [g.actorId]: { points: 0, revealed: 0, campIndex: 0, plazaDay: null },
        },
        loadout: game.loadout.leader === null ? { ...game.loadout, leader: g.actorId } : game.loadout,
      };
      notice = { kind: "actor-joined", actorId: g.actorId, grantKey: identity };
      break;
    }
    case "npc-stage": {
      if (key !== `npc:${g.actorId}:${g.stage}`) throw new TypeError("NPC grant key mismatch");
      if (!catalog.actors.some(a => a.id === g.actorId && a.npc !== null))
        throw new TypeError("NPC grant requires NPC definition");
      const previous = own(game.npc, g.actorId);
      // DIP-07 §2: lifecycle is monotonic; a direct later-stage grant is valid.
      const order = NpcStageSchema.options;
      if (previous && order.indexOf(previous.stage) >= order.indexOf(g.stage)) return unchanged(game);
      next = { ...game, npc: { ...game.npc, [g.actorId]: { stage: g.stage } } };
      notice = { kind: "npc-stage", actorId: g.actorId, stage: g.stage };
      break;
    }
    case "currency": {
      if (!catalog.currencies.some(c => c.id === g.id)) throw new TypeError("unknown currency grant");
      const amount = Nat.parse((own(game.wallet, g.id) ?? 0) + g.amount);
      next = { ...game, wallet: { ...game.wallet, [g.id]: amount } };
      notice = { kind: "currency", currencyId: g.id, delta: g.amount };
      break;
    }
    case "item": {
      if (!catalog.items.some(i => i.id === g.id)) throw new TypeError("unknown item grant");
      const amount = Nat.parse((own(game.items, g.id) ?? 0) + g.amount);
      next = { ...game, items: { ...game.items, [g.id]: amount } };
      notice = { kind: "item", itemId: g.id, delta: g.amount };
      break;
    }
  }
  if (key !== null) {
    next = {
      ...next,
      receipts: {
        ...next.receipts,
        grants: {
          ...next.receipts.grants,
          [key]: { day: game.counters.day, source: source.source, ref: source.ref },
        },
      },
    };
  }
  return { game: next, notices: [notice] };
}
