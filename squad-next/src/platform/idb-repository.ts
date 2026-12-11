// DIP-02 §2 / contracts/save.ts: the one SaveRepository implementation (IndexedDB).
// DB `squad-next-save` v1, store `slots`, key "main". One transaction per call; every result resolves
// only from `oncomplete` (or as storage-error from abort/error). Legacy `squad` storage is never opened.
// The CAS decisions are pure functions (exported) so the semantics are testable without a browser.
import { canonicalJson } from "../contracts/determinism.ts";
import { SCHEMA_VERSION, SaveEnvelopeSchema, guardOf } from "../contracts/state.ts";
import type { SaveEnvelope, WriteGuard } from "../contracts/state.ts";
import type { SaveRead, SaveRepository, SaveWrite } from "../contracts/save.ts";

export const SAVE_DB_NAME = "squad-next-save";
export const SAVE_DB_VERSION = 1;
export const SAVE_STORE = "slots";
export const SAVE_KEY = "main";

type Reject = Extract<SaveWrite, { ok: false }>;
const reject = (reason: Reject["reason"]): Reject => ({ ok: false, reason });

function firstIssue(e: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }): string {
  const i = e.issues[0];
  return i ? `${i.path.map(String).join(".") || "(root)"}: ${i.message}` : "invalid";
}
function sameJson(a: unknown, b: unknown): boolean {
  try { return canonicalJson(a) === canonicalJson(b); } catch { return false; }
}
export function isValidEnvelope(v: unknown): boolean { return SaveEnvelopeSchema.safeParse(v).success; }

/** read(): classify a stored record. Other schemaVersion → incompatible, never parsed (UD-03). */
export function classifyRecord(cur: unknown): SaveRead {
  if (cur === undefined) return { kind: "missing" };
  if (cur === null || typeof cur !== "object" || Array.isArray(cur)) return { kind: "corrupt", detail: "record is not an object" };
  const sv = (cur as { schemaVersion?: unknown }).schemaVersion;
  if (typeof sv === "number" && Number.isInteger(sv) && sv !== SCHEMA_VERSION) return { kind: "incompatible", schemaVersion: sv };
  const p = SaveEnvelopeSchema.safeParse(cur);
  if (!p.success) return { kind: "corrupt", detail: firstIssue(p.error) };
  return { kind: "found", value: cur as SaveEnvelope };
}
/** The stored record as a current-version envelope, or null (another schemaVersion, corrupt, not an
 * object). Writes only ever replace such a record: anything else is left for read() to classify. */
function currentEnvelope(cur: unknown): SaveEnvelope | null {
  const r = classifyRecord(cur);
  return r.kind === "found" ? r.value : null;
}
/** takeOver(): CAS on revision+epoch; both +1. A record that is not a current-version envelope is
 * never rewritten (DIP-02 §3.1): stale, and the caller's re-read reports incompatible/corrupt. */
export function decideTakeOver(cur: unknown, expectedRevision: number, expectedEpoch: number): SaveWrite {
  if (cur === undefined) return reject("missing");
  const c = currentEnvelope(cur);
  if (c === null) return reject("stale");
  if (c.revision !== expectedRevision || c.writerEpoch !== expectedEpoch) return reject("stale");
  return { ok: true, value: { ...c, revision: expectedRevision + 1, writerEpoch: expectedEpoch + 1 } };
}
/** commit(): stale checks first (revision, epoch, active identity, +1 / fixed epoch), then validation. */
export function decideCommit(cur: unknown, guard: WriteGuard, next: SaveEnvelope, nextValid: boolean): SaveWrite {
  if (cur === undefined) return reject("missing");
  const c = currentEnvelope(cur);
  if (c === null) return reject("stale");                       // other version / corrupt: never overwritten
  if (c.revision !== guard.revision || c.writerEpoch !== guard.writerEpoch) return reject("stale");
  let storedGuard: WriteGuard;
  try { storedGuard = guardOf(c); } catch { return reject("stale"); }
  if (!sameJson(storedGuard.active, guard.active)) return reject("stale");
  if (next.revision !== guard.revision + 1 || next.writerEpoch !== guard.writerEpoch) return reject("stale");
  if (!nextValid) return reject("invalid");
  return { ok: true, value: next };
}

type TxOut<T> = Readonly<{ ok: true; value: T }> | Readonly<{ ok: false; detail: string }>;
const describe = (e: unknown): string => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));

export type IdbRepositoryOptions = Readonly<{ dbName?: string; factory?: IDBFactory }>;
export type IdbSaveRepository = SaveRepository & Readonly<{ dbName: string; close(): void }>;

export function createIdbRepository(options: IdbRepositoryOptions = {}): IdbSaveRepository {
  const dbName = options.dbName ?? SAVE_DB_NAME;
  const factory = options.factory ?? indexedDB;
  let dbPromise: Promise<IDBDatabase> | null = null;
  let dbOpen: IDBDatabase | null = null;

  /** Drop a connection that can no longer serve transactions; the next call opens a new one. */
  function forget(db: IDBDatabase): void {
    if (dbOpen !== db) return;
    dbOpen = null;
    dbPromise = null;
    try { db.close(); } catch { /* already closed */ }
  }

  function open(): Promise<IDBDatabase> {
    if (dbPromise) return dbPromise;
    let failed = false;
    const p = new Promise<IDBDatabase>((resolve, rejectOpen) => {
      const fail = (e: unknown) => { failed = true; rejectOpen(e); };
      let req: IDBOpenDBRequest;
      try { req = factory.open(dbName, SAVE_DB_VERSION); } catch (e) { fail(e); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SAVE_STORE)) db.createObjectStore(SAVE_STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        if (failed || dbPromise !== p) {                        // late success after blocked, or close() meanwhile
          db.close();
          fail(new Error("indexedDB connection closed while opening")); // settles waiting calls (no-op if already failed)
          return;
        }
        dbOpen = db;
        db.onversionchange = () => forget(db);
        db.onclose = () => forget(db);                         // closed abnormally by the browser
        resolve(db);
      };
      req.onerror = () => fail(req.error ?? new Error("indexedDB.open failed"));
      req.onblocked = () => fail(new Error("indexedDB.open blocked"));
    });
    dbPromise = p;
    p.catch(() => { if (dbPromise === p) dbPromise = null; });
    return p;
  }

  /** One transaction. `body` sets the result via `done`; the promise settles on complete/abort only. */
  async function tx<T>(mode: IDBTransactionMode, body: (store: IDBObjectStore, done: (v: T) => void) => void): Promise<TxOut<T>> {
    let db: IDBDatabase;
    try { db = await open(); } catch (e) { return { ok: false, detail: describe(e) }; }
    return new Promise<TxOut<T>>(resolve => {
      let t: IDBTransaction;
      try { t = db.transaction(SAVE_STORE, mode); } catch (e) {
        forget(db);                                              // e.g. InvalidStateError: connection closing
        resolve({ ok: false, detail: describe(e) });
        return;
      }
      let has = false;
      let value: T | undefined;
      let settled = false;
      const settle = (o: TxOut<T>) => { if (!settled) { settled = true; resolve(o); } };
      t.oncomplete = () => settle(has ? { ok: true, value: value as T } : { ok: false, detail: "transaction completed without result" });
      t.onabort = () => settle({ ok: false, detail: describe(t.error ?? new Error("transaction aborted")) });
      t.onerror = () => { /* followed by abort */ };
      try {
        body(t.objectStore(SAVE_STORE), v => { has = true; value = v; });
      } catch (e) {
        try { t.abort(); } catch { /* already finished */ }
        settle({ ok: false, detail: describe(e) });
      }
    });
  }

  /** get("main") then decide (and maybe put) inside the same readwrite transaction. */
  function getThen<T>(store: IDBObjectStore, done: (v: T) => void, decide: (cur: unknown) => T, put?: (v: T) => unknown): void {
    const g = store.get(SAVE_KEY);
    g.onsuccess = () => {
      const out = decide(g.result as unknown);
      const value = put?.(out);
      if (value !== undefined) store.put(value, SAVE_KEY);
      done(out);
    };
  }
  const writeOf = (w: SaveWrite): SaveEnvelope | undefined => (w.ok ? w.value : undefined);
  const asWrite = (o: TxOut<SaveWrite>): SaveWrite => (o.ok ? o.value : reject("storage-error"));

  return {
    dbName,
    close(): void {
      const p = dbPromise;
      dbPromise = null;
      dbOpen = null;
      p?.then(db => db.close(), () => undefined);
    },
    async read(): Promise<SaveRead> {
      const o = await tx<SaveRead>("readonly", (s, done) => getThen(s, done, classifyRecord));
      return o.ok ? o.value : { kind: "storage-error", detail: o.detail };
    },
    async initialize(initial: SaveEnvelope): Promise<SaveWrite> {
      const valid = isValidEnvelope(initial);
      return asWrite(await tx<SaveWrite>("readwrite", (s, done) => getThen(s, done,
        cur => (cur !== undefined ? reject("exists") : !valid ? reject("invalid") : { ok: true as const, value: initial }), writeOf)));
    },
    async takeOver(expectedRevision: number, expectedEpoch: number): Promise<SaveWrite> {
      return asWrite(await tx<SaveWrite>("readwrite", (s, done) => getThen(s, done,
        cur => decideTakeOver(cur, expectedRevision, expectedEpoch), writeOf)));
    },
    async commit(expected: WriteGuard, next: SaveEnvelope): Promise<SaveWrite> {
      const valid = isValidEnvelope(next); // pure; decided before the transaction so it stays short
      return asWrite(await tx<SaveWrite>("readwrite", (s, done) => getThen(s, done,
        cur => decideCommit(cur, expected, next, valid), writeOf)));
    },
    async readRaw(): Promise<string | null> {
      const o = await tx<string | null>("readonly", (s, done) => getThen(s, done, cur => {
        if (cur === undefined) return null;
        try { return canonicalJson(cur); } catch { return JSON.stringify(cur) ?? null; }
      }));
      return o.ok ? o.value : null;
    },
    async reset() {
      const o = await tx<true>("readwrite", (s, done) => {
        const d = s.delete(SAVE_KEY);
        d.onsuccess = () => done(true);
      });
      return o.ok ? { ok: true as const } : { ok: false as const, reason: "storage-error" as const };
    },
  };
}
