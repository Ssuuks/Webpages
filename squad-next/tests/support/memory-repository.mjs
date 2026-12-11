// Test-only SaveRepository over a plain variable (never shipped; DIP-02 §8: real IDB runs in the
// browser suite e2e/save-contract.node.mjs). Uses the adapter's pure CAS decisions so the pipeline
// tests exercise the same semantics, plus failure injection for storage-error.
import { classifyRecord, decideCommit, decideTakeOver, isValidEnvelope } from "../../src/platform/idb-repository.ts";

export function memoryRepository(initialRecord) {
  let stored = initialRecord === undefined ? undefined : structuredClone(initialRecord);
  const fail = { read: 0, commit: 0, takeOver: 0, initialize: 0, reset: 0 };
  const calls = { read: 0, commit: 0, takeOver: 0, initialize: 0, reset: 0, writes: 0 };
  const out = (v) => structuredClone(v);
  const failing = (op) => { calls[op]++; if (fail[op] > 0) { fail[op]--; return true; } return false; };
  const write = (w) => { if (w.ok) { stored = structuredClone(w.value); calls.writes++; } return out(w); };
  return {
    fail, calls,
    peek: () => (stored === undefined ? undefined : structuredClone(stored)),
    poke: (v) => { stored = structuredClone(v); },
    async read() { return failing("read") ? { kind: "storage-error", detail: "injected" } : out(classifyRecord(stored)); },
    async initialize(initial) {
      if (failing("initialize")) return { ok: false, reason: "storage-error" };
      if (stored !== undefined) return { ok: false, reason: "exists" };
      if (!isValidEnvelope(initial)) return { ok: false, reason: "invalid" };
      return write({ ok: true, value: initial });
    },
    async takeOver(rev, epoch) {
      if (failing("takeOver")) return { ok: false, reason: "storage-error" };
      return write(decideTakeOver(stored, rev, epoch));
    },
    async commit(guard, next) {
      if (failing("commit")) return { ok: false, reason: "storage-error" };
      return write(decideCommit(stored, guard, next, isValidEnvelope(next)));
    },
    async readRaw() { return stored === undefined ? null : JSON.stringify(stored); },
    async reset() { if (failing("reset")) return { ok: false, reason: "storage-error" }; stored = undefined; calls.writes++; return { ok: true }; },
  };
}

/** Test reconcile stand-in: identity (U09-reconcile not merged yet). Counts calls. */
export function identityReconcile() {
  const f = (game) => { f.calls++; return { game, notices: [] }; };
  f.calls = 0;
  return f;
}
