// V0-04 — command pipeline (00 §5.3, DD04), serial queue, envelope cache, subscribe, boot (00 §5.1)
// and the version boundary (00 §5.5, DIP-02 §3.1). The only writer of SaveEnvelope.
// Query builders (hub/town/...), battle loop and scene controller are added by V0-08/V0-10; this class
// is the write half that GameApplication will be composed from.
import type { Catalog } from "../contracts/catalog.ts";
import { ADMISSION, NEEDS_CLEAR_FLOW, UiCommandSchema } from "../contracts/commands.ts";
import type { CommandResult, HandlerOutcome, RejectReason, UiCommand } from "../contracts/commands.ts";
import type { BattleConfig } from "../contracts/battle.ts";
import type { EntropyPort } from "../contracts/ports.ts";
import type { BootState } from "../contracts/query.ts";
import type { SaveRepository } from "../contracts/save.ts";
import { COMMAND_RECEIPT_KEEP, guardOf } from "../contracts/state.ts";
import type { Active, CommandReceipt, GameState, Notice, SaveEnvelope } from "../contracts/state.ts";
import { HANDLERS, type HandlerTable } from "./handlers.ts";
import { discardEnvelope, newGameEnvelope, type Reconcile } from "./ops.ts";

/** Why NEEDS_CLEAR_FLOW sorties are blocked now (startable front mandatory scene / open blocking alarm). */
export type FlowBlock = (game: GameState, catalog: Catalog) => "scene" | "alarm" | null;

export type ApplicationDeps = Readonly<{
  catalog: Catalog;
  repo: SaveRepository;
  entropy: EntropyPort;
  /** domain/reconcile.ts (U09-reconcile) */
  reconcile: Reconcile;
  /** domain story/defense (V0-08, V2-01) */
  flowBlock: FlowBlock;
  /** registry override (tests). Default: app/handlers.ts HANDLERS */
  handlers?: HandlerTable;
  /** Battle runtime (V0-06/V0-10). Absent → a handler outcome with launch is rejected `unsupported`. */
  launch?: (config: BattleConfig) => Active;
  /** Same-version battle restore at boot (V0-10). false → op:discard-active(restore-failed). */
  restoreBattle?: (active: Extract<Active, { kind: "battle" }>) => boolean;
  /** development log for contract violations (handler/reconcile throws); never shown as success */
  log?: (message: string, error?: unknown) => void;
}>;

const reject = (reason: RejectReason, detail: string | null = null): CommandResult => ({ ok: false, reason, detail });
const describe = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Keep the newest COMMAND_RECEIPT_KEEP command receipts (prune by ascending revision, DIP-02 §6). */
type StoredReceipt = GameState["receipts"]["commands"][string];
export function withCommandReceipt(game: GameState, receipt: StoredReceipt): GameState {
  const commands: Record<string, StoredReceipt> = { ...game.receipts.commands, [receipt.commandId]: receipt };
  const ids = Object.keys(commands);
  if (ids.length > COMMAND_RECEIPT_KEEP) {
    const drop = ids.sort((a, b) => (commands[a]?.revision ?? 0) - (commands[b]?.revision ?? 0) || (a < b ? -1 : a > b ? 1 : 0))
      .slice(0, ids.length - COMMAND_RECEIPT_KEEP);
    for (const id of drop) delete commands[id];
  }
  return { ...game, receipts: { ...game.receipts, commands } };
}

export class Application {
  readonly #d: ApplicationDeps;
  readonly #handlers: HandlerTable;
  #env: SaveEnvelope | null = null;
  #boot: BootState = { kind: "loading" };
  #queue: Promise<unknown> = Promise.resolve();
  readonly #listeners = new Set<() => void>();

  constructor(deps: ApplicationDeps) {
    this.#d = deps;
    this.#handlers = deps.handlers ?? HANDLERS;
  }

  /** Last successfully committed envelope (query builders read this; never mutate it). */
  envelope(): SaveEnvelope | null { return this.#env; }
  boot(): BootState { return this.#boot; }
  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => { this.#listeners.delete(listener); };
  }

  /** 00 §5.1 step 4. Called once by main.ts after the catalog parsed. */
  start(): Promise<BootState> { return this.#serial(() => this.#start()); }
  /** Explicit "continue in this tab" from taken-over (never automatic). */
  takeOver(): Promise<BootState> {
    return this.#serial(async () => (this.#boot.kind === "ready" ? this.#boot : this.#start())); // already the writer
  }
  /** From new-game-required, or from corrupt after the user confirmed the reset. Never automatic. */
  newGame(): Promise<BootState> { return this.#serial(() => this.#newGame()); }
  execute(command: UiCommand): Promise<CommandResult> { return this.#serial(() => this.#execute(command)); }

  #serial<T>(job: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(job, job);
    this.#queue = run.catch(() => undefined);
    return run;
  }
  #notify(): void { for (const l of [...this.#listeners]) { try { l(); } catch (e) { this.#log("listener threw", e); } } }
  #log(message: string, error?: unknown): void { this.#d.log?.(message, error); }
  #setBoot(state: BootState, env: SaveEnvelope | null = this.#env): BootState {
    this.#boot = state;
    this.#env = env;
    this.#notify();
    return state;
  }

  async #start(): Promise<BootState> {
    const { repo } = this.#d;
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await repo.read();
      switch (r.kind) {
        case "missing": return this.#setBoot({ kind: "new-game-required", reason: "no-save" }, null);
        case "incompatible": return this.#setBoot({ kind: "new-game-required", reason: "other-version" }, null);
        case "corrupt": return this.#setBoot({ kind: "corrupt", detail: r.detail }, null);
        case "storage-error": return this.#setBoot({ kind: "storage-error", detail: r.detail }, null);
        case "found": break;
      }
      const t = await repo.takeOver(r.value.revision, r.value.writerEpoch);
      if (t.ok) return this.#afterTakeOver(t.value);
      if (t.reason === "stale") continue;                       // re-read + retry once (00 §5.1)
      if (t.reason === "missing") return this.#setBoot({ kind: "new-game-required", reason: "no-save" }, null);
      return this.#setBoot({ kind: "storage-error", detail: `takeOver: ${t.reason}` }, null);
    }
    return this.#setBoot({ kind: "taken-over" }, null);
  }

  /** Version boundary and same-version resume (00 §5.1 step 4, §5.5). */
  async #afterTakeOver(env: SaveEnvelope): Promise<BootState> {
    const { catalog } = this.#d;
    let discard = env.catalogId !== catalog.catalogId;            // op:discard-active(version)
    if (!discard && env.active?.kind === "battle" && this.#d.restoreBattle) {
      let restored = false;
      try { restored = this.#d.restoreBattle(env.active); } catch (e) { this.#log("restore threw", e); }
      discard = !restored;                                         // op:discard-active(restore-failed)
    }
    if (!discard) return this.#setBoot({ kind: "ready", revision: env.revision, discarded: null }, env);
    let op: ReturnType<typeof discardEnvelope>;
    try { op = discardEnvelope(env, catalog, this.#d.reconcile); } catch (e) {
      this.#log("op:discard-active failed", e);
      return this.#setBoot({ kind: "storage-error", detail: `discard-active: ${describe(e)}` }, null);
    }
    const w = await this.#d.repo.commit(guardOf(env), op.next);
    if (w.ok) return this.#setBoot({ kind: "ready", revision: w.value.revision, discarded: op.discarded }, w.value);
    if (w.reason === "stale") return this.#setBoot({ kind: "taken-over" }, null);
    return this.#setBoot({ kind: "storage-error", detail: `discard-active: ${w.reason}` }, null);
  }

  async #newGame(): Promise<BootState> {
    const b = this.#boot;
    const allowed = b.kind === "new-game-required" || b.kind === "corrupt";
    if (!allowed) return b;
    const { repo, catalog } = this.#d;
    if (!(b.kind === "new-game-required" && b.reason === "no-save")) {
      const r = await repo.reset();                               // other-version / corrupt: confirmed by the UI
      if (!r.ok) return this.#setBoot({ kind: "storage-error", detail: "reset failed" }, null);
    }
    let env: SaveEnvelope;
    try { env = newGameEnvelope(this.#d.entropy.newSaveSeed(), catalog, this.#d.reconcile); } catch (e) {
      this.#log("op:new-game failed", e);
      return this.#setBoot({ kind: "storage-error", detail: `new-game: ${describe(e)}` }, null);
    }
    const w = await repo.initialize(env);
    if (w.ok) return this.#setBoot({ kind: "ready", revision: w.value.revision, discarded: null }, w.value);
    if (w.reason === "exists") return this.#start();               // another tab created it first
    if (w.reason === "invalid") this.#log("new-game envelope failed validation");
    return this.#setBoot({ kind: "storage-error", detail: `new-game: ${w.reason}` }, null);
  }

  async #execute(raw: UiCommand): Promise<CommandResult> {
    // 1 schema
    const parsed = UiCommandSchema.safeParse(raw);
    if (!parsed.success) return reject("invalid", parsed.error.issues[0]?.message ?? "invalid command");
    const cmd = parsed.data;
    // 2 cache
    const env = this.#env;
    if (this.#boot.kind === "taken-over") return reject("stale", "taken-over");
    if (env === null || this.#boot.kind !== "ready") return reject("busy", `boot: ${this.#boot.kind}`);
    // 3 replay
    const commands = env.game.receipts.commands;                 // own keys only: "constructor" etc. are new ids
    const prior = Object.hasOwn(commands, cmd.commandId) ? commands[cmd.commandId] : undefined;
    if (prior !== undefined) return { ok: true, receipt: prior as CommandReceipt, replayed: true };
    const handler = this.#handlers[cmd.kind] as ((g: GameState, a: Active | null, c: UiCommand, ctx: { catalog: Catalog }) => HandlerOutcome) | null;
    if (handler === null) return reject("unsupported", cmd.kind);
    // 4 freshness + 5 admission
    const active = env.active;
    const admission = ADMISSION[cmd.kind];
    if (admission === "free" || admission === "any") {
      if (cmd.expectedRevision !== env.revision) return reject("stale", "revision");
      if (admission === "free" && active !== null) return reject("busy", active.kind);
    } else if (admission === "scene") {
      if (active?.kind !== "scene") return reject("busy", active?.kind ?? "none");
      if ("occurrenceId" in cmd && cmd.occurrenceId !== active.occurrenceId) return reject("stale", "occurrence");
      if ("beat" in cmd && cmd.beat !== active.beat) return reject("stale", "beat");
    } else {
      if (active?.kind !== "battle") return reject("busy", active?.kind ?? "none");
      if ("runId" in cmd && cmd.runId !== active.runId) return reject("stale", "run");
    }
    if (NEEDS_CLEAR_FLOW.has(cmd.kind)) {
      const block = this.#d.flowBlock(env.game, this.#d.catalog);
      if (block !== null) return reject("blocked", block);
    }
    // 6 pure handler
    let out: HandlerOutcome;
    try { out = handler(env.game, active, cmd, { catalog: this.#d.catalog }); } catch (e) {
      this.#log(`handler ${cmd.kind} threw`, e);
      return reject("invalid", "handler error");
    }
    if (!out.ok) return reject(out.reason, out.detail);
    // 7 launch
    let nextActive = out.active;
    if (out.launch !== null) {
      if (out.active !== null) { this.#log(`handler ${cmd.kind}: launch with active`); return reject("invalid", "launch with active"); }
      if (!this.#d.launch) return reject("unsupported", "battle runtime");
      try { nextActive = this.#d.launch(out.launch); } catch (e) {
        this.#log("launch threw", e);
        return reject("invalid", "launch error");
      }
    }
    // 8 reconcile
    let rec: ReturnType<Reconcile>;
    try { rec = this.#d.reconcile(out.game, this.#d.catalog); } catch (e) {
      this.#log("reconcile threw", e);
      return reject("invalid", "reconcile error");
    }
    // 9 receipt
    const notices: Notice[] = [...out.notices, ...rec.notices];
    const receipt: CommandReceipt = { commandId: cmd.commandId, kind: cmd.kind, revision: env.revision + 1, notices };
    const next: SaveEnvelope = { ...env, revision: env.revision + 1, game: withCommandReceipt(rec.game, receipt), active: nextActive };
    // 10 commit, 11 outcome
    const fail = await this.#commit(env, next);
    return fail ?? { ok: true, receipt, replayed: false };
  }

  /** CAS commit; on success swaps the cache and notifies. Returns the rejection or null. */
  async #commit(env: SaveEnvelope, next: SaveEnvelope): Promise<CommandResult | null> {
    const w = await this.#d.repo.commit(guardOf(env), next);
    if (w.ok) { this.#adopt(w.value); return null; }
    switch (w.reason) {
      case "storage-error": return reject("storage-error", null);   // cache unchanged, no success shown
      case "invalid": this.#log("commit rejected envelope as invalid"); return reject("invalid", "envelope");
      default: await this.#resync(env); return reject("stale", w.reason);
    }
  }

  /** Swap the cache to a committed envelope; ready.revision follows it (discarded is left as it was). */
  #adopt(env: SaveEnvelope): void {
    this.#env = env;
    if (this.#boot.kind === "ready") this.#boot = { ...this.#boot, revision: env.revision };
    this.#notify();
  }

  /** After stale: re-read. Another writer epoch → taken-over; same epoch → adopt the stored envelope. */
  async #resync(env: SaveEnvelope): Promise<void> {
    const r = await this.#d.repo.read();
    if (r.kind === "found") {
      if (r.value.writerEpoch !== env.writerEpoch) this.#setBoot({ kind: "taken-over" });
      else this.#adopt(r.value);
    } else if (r.kind === "missing") this.#setBoot({ kind: "new-game-required", reason: "no-save" }, null);
    else if (r.kind === "incompatible") this.#setBoot({ kind: "new-game-required", reason: "other-version" }, null);
    else if (r.kind === "corrupt") this.#setBoot({ kind: "corrupt", detail: r.detail }, null);
    // storage-error: keep the cache and boot state; the next command retries
  }
}

export function createApplication(deps: ApplicationDeps): Application { return new Application(deps); }
