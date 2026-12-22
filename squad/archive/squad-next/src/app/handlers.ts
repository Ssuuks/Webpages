// U04-handlers — command handler registry (00 §5.3, commands.ts). One line per UiCommand kind.
// null = not implemented in this build → the pipeline rejects with `unsupported` before any state
// change (never fake success). A card registers its kind by replacing ONLY its own line with the pure
// handler (work-packages §7.2 conflict rule). Comments name the owning card.
import type { CommandHandler, UiCommand, UiCommandKind } from "../contracts/commands.ts";

export type HandlerOf<K extends UiCommandKind> = CommandHandler<Extract<UiCommand, { kind: K }>>;
export type HandlerTable = { readonly [K in UiCommandKind]: HandlerOf<K> | null };

export const HANDLERS: HandlerTable = Object.freeze({
  // flow / content (DIP-03, DIP-04 §3)
  "start-stage": null,        // V0-08 (before-stage) + V0-10 (launch)
  "cancel-start": null,       // V0-08
  "start-scene": null,        // V0-08 (formal first) / V1-10 (optional, reread)
  "scene-skip": null,         // V0-08
  "scene-choose": null,       // V1-10
  "scene-dismiss": null,      // V1-08
  "ack-grants": null,         // V0-09 (DIP-02 §6)
  // battle (DIP-04/05/06)
  "abort-battle": null,       // app-handled with the live session (00 §5.3) — V0-10
  "start-endless": null,      // V3-01
  "start-defense": null,      // V2-01
  "auto-defend": null,        // V2-01
  "delegate-defense": null,   // V2-01
  // growth / economy (DIP-08)
  "set-loadout": null,        // V0-10 (U09-loadout)
  "upgrade-track": null,      // V1-06
  "gun-level": null,          // V1-06
  "hero-level": null,         // V1-06
  "hero-rank": null,          // V1-06
  "buy": null,                // V2-05
  "call": null,               // V2-05
  "research": null,           // V3-03
  "develop": null,            // V3-03
  "dispatch": null,           // V2-05
  // village / defense prep (DIP-06/07)
  "decor-buy": null,          // V1-04
  "decor-place": null,        // V1-04
  "guard-class-up": null,     // V2-01
  "facility-buy": null,       // V2-01
  "facility-upgrade": null,   // V2-01
  "facility-place": null,     // V2-01
  "equipment-up": null,       // V2-01
  "service-action": null,     // V1-04
  "plaza-tap": null,          // V1-09
});
