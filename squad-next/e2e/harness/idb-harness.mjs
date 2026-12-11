// Bridges createIdbRepository (real Chromium IndexedDB) to the Node test process via page.evaluate.
import { createIdbRepository, SAVE_DB_NAME } from "/src/platform/idb-repository.ts";

const repos = new Map();
window.__idb = {
  defaultName: SAVE_DB_NAME,
  open(name) { repos.set(name, createIdbRepository(name === null ? {} : { dbName: name })); return true; },
  async call(name, method, args) {
    const r = repos.get(name);
    if (!r) throw new Error("no repo " + name);
    return await r[method](...args);
  },
  async drop(name) {
    repos.get(name)?.close();
    repos.delete(name);
    await new Promise((res, rej) => { const d = indexedDB.deleteDatabase(name); d.onsuccess = res; d.onerror = () => rej(d.error); d.onblocked = res; });
    return true;
  },
  /** writes a raw record into a DB with the adapter's layout (corrupt / other-version fixtures) */
  async putRaw(name, value) {
    const db = await new Promise((res, rej) => { const o = indexedDB.open(name, 1);
      o.onupgradeneeded = () => o.result.createObjectStore("slots"); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
    await new Promise((res, rej) => { const t = db.transaction("slots", "readwrite"); t.objectStore("slots").put(value, "main");
      t.oncomplete = res; t.onabort = () => rej(t.error); });
    db.close();
    return true;
  },
  async databases() { return (await indexedDB.databases()).map(d => d.name).sort(); },
};
window.__ready = true;
