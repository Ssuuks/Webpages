// Test-only minimal IDBFactory for the adapter's connection handling (never shipped; the real
// IndexedDB contract runs in the browser suite e2e/save-contract.node.mjs). One object store per
// database, async request/transaction events, failure injection: a blocked open (the connection
// still succeeds later, as browsers do), transaction() throwing InvalidStateError, abnormal close.
const later = (f) => setTimeout(f, 0);
const invalidState = () => Object.assign(new Error("The database connection is closing."), { name: "InvalidStateError" });

export function fakeIdbFactory() {
  const data = new Map(); // dbName -> Map(key -> value)
  const state = { opens: 0, block: 0, failTransaction: 0, connections: [] };
  const storeOf = (name) => { let m = data.get(name); if (!m) { m = new Map(); data.set(name, m); } return m; };

  function makeDb(name) {
    const m = storeOf(name);
    const db = {
      closed: false, onversionchange: null, onclose: null,
      objectStoreNames: { contains: () => true },
      createObjectStore() {},
      close() { db.closed = true; },
      transaction() {
        if (db.closed) throw invalidState();
        if (state.failTransaction > 0) { state.failTransaction--; throw invalidState(); }
        let pending = 0, done = false;
        const t = {
          error: null, oncomplete: null, onabort: null, onerror: null, aborted: false,
          abort() { if (!done) { done = true; t.aborted = true; later(() => t.onabort?.()); } },
          objectStore: () => api,
        };
        const idle = () => later(() => { if (pending === 0 && !done) { done = true; t.oncomplete?.(); } });
        const req = (fn) => {
          pending++;
          const r = { result: undefined, onsuccess: null };
          later(() => { r.result = fn(); pending--; r.onsuccess?.(); idle(); });
          return r;
        };
        const api = {
          get: (k) => req(() => structuredClone(m.get(k))),
          put: (v, k) => req(() => { m.set(k, structuredClone(v)); }),
          delete: (k) => req(() => { m.delete(k); }),
        };
        idle();
        return t;
      },
    };
    state.connections.push(db);
    return db;
  }

  const factory = {
    open(name) {
      state.opens++;
      const r = { result: null, error: null, onsuccess: null, onerror: null, onblocked: null, onupgradeneeded: null };
      later(() => {
        const succeed = () => { r.result = makeDb(name); r.onsuccess?.(); };
        if (state.block > 0) { state.block--; r.onblocked?.(); later(succeed); return; }
        succeed();
      });
      return r;
    },
  };
  return {
    factory, state,
    seed: (name, key, value) => { storeOf(name).set(key, structuredClone(value)); },
    peek: (name, key) => structuredClone(storeOf(name).get(key)),
    /** the browser closed the connection (e.g. storage cleared): no close() call by the app */
    dropConnection(db) { db.closed = true; db.onclose?.(); },
  };
}
