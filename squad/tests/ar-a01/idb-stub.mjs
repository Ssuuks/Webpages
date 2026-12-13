// Minimal file-backed IndexedDB + localStorage for the A01 reload run (NOT a browser and NOT a full IDB).
// It implements only what persistence/idb.js uses: open(name, 1) with onupgradeneeded/onsuccess, one
// object store, transaction(store, mode).objectStore().get/put, oncomplete/onabort. Every completed
// readwrite transaction is written to disk, so a second node process booting main.js sees the same
// save, the way a page reload sees the same IndexedDB.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { serialize, deserialize } from 'node:v8';

// fault(key, value) → DOMException name or null: a put that returns a name throws it, the way a full disk
// (QuotaExceededError) fails a put inside a real IndexedDB transaction.
export function installPersistentStorage(file, { fault = null } = {}) {
  const load = () => (existsSync(file) ? deserialize(readFileSync(file)) : { idb: {}, ls: {} });
  const disk = load();
  const flush = () => writeFileSync(file, serialize(disk));
  const later = (f) => setTimeout(f, 0);

  const ls = new Map(Object.entries(disk.ls));
  globalThis.localStorage = {
    getItem: (k) => (ls.has(k) ? ls.get(k) : null),
    setItem: (k, v) => { ls.set(k, String(v)); disk.ls[k] = String(v); flush(); },
    removeItem: (k) => { ls.delete(k); delete disk.ls[k]; flush(); },
    key: (i) => [...ls.keys()][i] ?? null,
    get length() { return ls.size; },
  };
  globalThis.sessionStorage = globalThis.localStorage;

  function transaction(dbName, mode) {
    const rows = (disk.idb[dbName] ??= {});
    const staged = new Map();
    const tx = { oncomplete: null, onabort: null, onerror: null, error: null, aborted: false, pending: 0 };
    const done = () => {
      if (tx.pending || tx.aborted || tx.finished) return;
      tx.finished = true;
      later(() => {
        if (tx.aborted) return;
        if (mode === 'readwrite') { for (const [k, v] of staged) rows[k] = structuredClone(v); flush(); }
        tx.oncomplete?.();
      });
    };
    tx.abort = () => { if (tx.finished && !tx.aborted && tx.completed) throw new Error('finished'); tx.aborted = true; later(() => tx.onabort?.()); };
    tx.objectStore = () => ({
      get(key) {
        const req = { result: undefined, onsuccess: null };
        tx.pending++;
        later(() => {
          req.result = staged.has(key) ? structuredClone(staged.get(key)) : structuredClone(rows[key]);
          req.onsuccess?.({ target: req });
          tx.pending--;
          later(done);
        });
        return req;
      },
      put(value, key) {
        if (mode !== 'readwrite') throw new DOMException('read only', 'ReadOnlyError');
        const f = fault?.(key, value);
        if (f) throw new DOMException(f, f);
        staged.set(key, structuredClone(value));
      },
    });
    return tx;
  }

  globalThis.indexedDB = {
    open(name) {
      const req = { result: null, onsuccess: null, onupgradeneeded: null, onerror: null, onblocked: null };
      later(() => {
        const db = {
          transaction: (_store, mode = 'readonly') => transaction(name, mode),
          createObjectStore: () => ({}),
          close() {}, onversionchange: null, onclose: null,
        };
        req.result = db;
        if (!disk.idb[name]) { disk.idb[name] = {}; req.onupgradeneeded?.(); }
        req.onsuccess?.();
      });
      return req;
    },
  };
}
