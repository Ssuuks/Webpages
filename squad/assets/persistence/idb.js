// 저장본 한 칸을 브라우저 IndexedDB에 읽고 쓴다.
import { SAVE_NAMESPACE, SaveError, sameRaw } from './envelope.js';

// One slot, one IDB readwrite transaction. Resolve only on transaction completion.
export function createIndexedDbAdapter({ indexedDB = globalThis.indexedDB, name = SAVE_NAMESPACE } = {}) {
  let connection;
  function open() {
    if (!indexedDB) return Promise.reject(new SaveError('unavailable'));
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open(name, 1);
        let blocked = false;
        request.onupgradeneeded = () => request.result.createObjectStore('saves');
        request.onblocked = () => { blocked = true; reject(new SaveError('storage-blocked')); };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          if (blocked) { db.close(); return; }
          db.onversionchange = () => { db.close(); connection = undefined; };
          db.onclose = () => { connection = undefined; };
          resolve(db);
        };
      }).catch(err => { connection = undefined; throw err; });
    }
    return connection;
  }

  async function transact(mode, expected, replacement, { signal, preservePrevious, preserveQuarantine, rawMatch, slot = 'current' } = {}) {
    if (signal?.aborted) throw new SaveError('aborted');
    const db = await open();
    if (signal?.aborted) throw new SaveError('aborted');
    return new Promise((resolve, reject) => {
      const tx = mode === 'readwrite'
        ? db.transaction('saves', mode, { durability: 'strict' }) : db.transaction('saves', mode);
      const store = tx.objectStore('saves');
      let result, error;
      const abort = () => {
        try { tx.abort(); error = new SaveError('aborted'); } catch { /* already finished */ }
      };
      signal?.addEventListener('abort', abort, { once: true });
      const cleanup = () => signal?.removeEventListener('abort', abort);
      tx.oncomplete = () => { cleanup(); resolve(result); };
      tx.onabort = () => { cleanup(); reject(error ?? tx.error ?? new SaveError('aborted')); };
      tx.onerror = event => { error ??= event.target.error; };
      const req = store.get(slot);
      req.onsuccess = () => {
        const current = req.result;
        if (mode === 'readonly') { result = current; return; }
        const match = rawMatch ? sameRaw(current, expected) : expected === undefined ? current === undefined
          : current?.revision === expected.revision && current?.writerEpoch === expected.writerEpoch &&
            current?.writerId === expected.writerId && current?.lineage === expected.lineage && current?.integrity === expected.integrity;
        result = { applied: match, current };
        if (match) {
          try {
            store.put(replacement, 'current');
            if (preservePrevious && current) store.put(current, 'before-restore');
            if (preserveQuarantine && current !== undefined) {
              store.put(current, 'quarantine');
              store.put(current, 'quarantine:' + replacement.lineage + ':' + replacement.revision);
            }
          }
          catch (err) { error = err; tx.abort(); }
        }
      };
    });
  }

  return {
    read: () => transact('readonly'),
    readPrevious: () => transact('readonly', undefined, undefined, { slot: 'before-restore' }),
    readQuarantine: () => transact('readonly', undefined, undefined, { slot: 'quarantine' }),
    compareAndSwap: (expected, replacement, options) => transact('readwrite', expected, replacement, options),
    async close() { const pending = connection; connection = undefined; if (pending) (await pending).close(); },
  };
}
