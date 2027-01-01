// Service-worker install simulator (LOAD-01/05). Runs squad/sw.js in a Node vm with an in-memory CacheStorage and a
// fake origin that serves files from a directory with strong ETags and answers If-None-Match with 304. Counts every
// request and every body byte, so install/update download cost can be compared between sw.js revisions.
//
//   node squad/tools/sw-sim.mjs [--base <other checkout>]   # prints first-install / update byte counts
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const SCOPE = 'https://example.test/squad/';

export function createOrigin(root, {deployEtags = false} = {}) {
  let epoch = 0, offline = false;
  const overrides = new Map(); // pathname -> Buffer | {status}
  const stats = {requests: 0, bodies: 0, bytes: 0, notModified: 0, conditional: 0};
  const bodyOf = rel => {
    if (overrides.has(rel)) return overrides.get(rel);
    const file = path.join(root, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    return fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file) : {status: 404};
  };
  async function fetch(input, init = {}) {
    const req = input instanceof Request ? input : new Request(input, init);
    const url = new URL(req.url);
    stats.requests++;
    if (offline) throw new TypeError('offline');
    const rel = decodeURIComponent(url.pathname.slice(new URL(SCOPE).pathname.length));
    const body = bodyOf(rel);
    if (!Buffer.isBuffer(body)) return new Response(null, {status: body.status});
    const etag = '"' + (deployEtags ? epoch + '-' : '') + crypto.createHash('sha1').update(body).digest('hex') + '"';
    const inm = (init.headers ? new Headers(init.headers) : req.headers).get('If-None-Match');
    if (inm) stats.conditional++;
    if (inm && inm.split(/\s*,\s*/).includes(etag)) { stats.notModified++; return new Response(null, {status: 304, headers: {ETag: etag}}); }
    stats.bodies++; stats.bytes += body.length;
    const r = new Response(body, {status: 200, headers: {ETag: etag, 'Content-Length': String(body.length)}});
    Object.defineProperty(r, 'url', {value: req.url});
    return r;
  }
  return {fetch, stats, deploy: () => { epoch++; }, offline: v => { offline = v; }, set: (rel, value) => overrides.set(rel, value), reset: () => Object.assign(stats, {requests: 0, bodies: 0, bytes: 0, notModified: 0, conditional: 0})};
}

export function createCacheStorage() {
  const stores = new Map();
  const key = r => (typeof r === 'string' ? new URL(r, SCOPE).href : r.url);
  const open = async name => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      match: async r => { const v = m.get(key(r)); return v && v.clone(); },
      put: async (r, res) => { m.set(key(r), new Response(await res.arrayBuffer(), {status: res.status, headers: res.headers})); },
      addAll: async reqs => {
        const got = await Promise.all(reqs.map(async q => { const res = await globalFetch(q); if (!res.ok) throw new TypeError('addAll ' + res.status); return [q, res]; }));
        for (const [q, res] of got) m.set(key(q), new Response(await res.arrayBuffer(), {status: res.status, headers: res.headers}));
      },
      delete: async r => m.delete(key(r)),
      keys: async () => [...m.keys()].map(url => ({url})),
      size: () => m.size,
      get: url => m.get(new URL(url, SCOPE).href),
    };
  };
  let globalFetch;
  return {
    bindFetch: f => { globalFetch = f; },
    caches: {
      open, keys: async () => [...stores.keys()], has: async n => stores.has(n), delete: async n => stores.delete(n),
      match: async (r) => { for (const m of stores.values()) { const v = m.get(key(r)); if (v) return v.clone(); } return undefined; },
    },
    stores,
  };
}

/** Run one install (+activate) of the given sw.js source. Returns {version, ok, error}. */
export async function install(swSource, {origin, storage, version}) {
  const src = version ? swSource.replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`) : swSource;
  let handlers = {};
  const openClients = new Set();
  const self = {
    registration: {scope: SCOPE}, location: new URL('sw.js', SCOPE),
    addEventListener: (t, f) => { handlers[t] = f; },
    skipWaiting: async () => {}, clients: {claim: async () => {}, matchAll: async () => [...openClients].map(id => ({id}))},
  };
  // Relative URLs resolve against the worker's location, as in a browser.
  class SwRequest extends Request { constructor(input, init) { super(typeof input === 'string' ? new URL(input, SCOPE).href : input, init); } }
  const swFetch = (input, init) => origin.fetch(typeof input === 'string' ? new URL(input, SCOPE).href : input, init);
  storage.bindFetch(swFetch);
  // A browser stops an idle worker and later runs the script again: memory is lost, caches stay.
  const start = () => { handlers = {}; vm.runInContext(src, vm.createContext({self, caches: storage.caches, fetch: swFetch, Request: SwRequest, Response, Headers, URL, Promise, Set, Map, Array, Object, Uint8Array, TypeError, console, crypto: crypto.webcrypto}), {filename: 'sw.js'}); };
  start();
  const run = async type => { const waits = []; handlers[type]?.({waitUntil: p => waits.push(p)}); await Promise.all(waits); };
  const v = src.match(/const VERSION = '([^']*)'/)[1];
  try { await run('install'); } catch (error) { return {version: v, ok: false, error: String(error)}; }
  await run('activate');
  const request = async (rel, clientId = 'test-page') => {
    let response;
    handlers.fetch?.({request:new SwRequest(rel),clientId,respondWith:p => {response=p;}});
    return response ? await response : await swFetch(rel);
  };
  const identify = (version, clientId = 'test-page') => {
    openClients.add(clientId);
    const waits = [];
    handlers.message?.({data:{type:'squad-asset-version',version},source:{id:clientId},waitUntil:p => waits.push(p)});
    return Promise.all(waits);
  };
  return {version: v, ok: true, request, identify, restart: start, closePage: id => openClients.delete(id)};
}

export function shellPaths(swSource) {
  const block = swSource.slice(swSource.indexOf('const SHELL = ['), swSource.indexOf('];', swSource.indexOf('const SHELL = [')));
  return [...block.matchAll(/'(\.\/[^']*)'/g)].map(m => m[1]);
}

async function report(root, deployEtags = false) {
  const sw = fs.readFileSync(path.join(root, 'squad/sw.js'), 'utf8');
  const origin = createOrigin(path.join(root, 'squad'), {deployEtags}), storage = createCacheStorage();
  const row = {};
  const step = async (name, version, source = sw) => {
    origin.reset();
    const r = await install(source, {origin, storage, version});
    row[name] = {ok: r.ok, requests: origin.stats.requests, bodies: origin.stats.bodies, MB: +(origin.stats.bytes / 1e6).toFixed(2), notModified: origin.stats.notModified};
    return r;
  };
  await step('firstInstall', 'squad-sim-1');
  origin.deploy();
  const live = await step('updateNoChange', 'squad-sim-2');
  const shell = shellPaths(sw).filter(p => p !== './');
  if (live.ok) {
    live.identify(live.version);
    origin.reset();
    // Sample a warm product launch: current code and display art use the actual fetch handler.
    const sample = shell.filter(p=>/\.(png|webp|svg|jpe?g)$/i.test(p)).slice(0,20);
    for (const p of ['./index.html','./assets/main.js',...sample]) await live.request(p);
    row.warmSample = {images:sample.length,requests:origin.stats.requests,bodies:origin.stats.bodies,MB:+(origin.stats.bytes/1e6).toFixed(2)};
  }
  origin.deploy();
  let next = sw;
  for (const p of [shell.find(x => x.endsWith('.js')), shell.find(x => x.endsWith('.webp')), shell.find(x => x.endsWith('.png'))]) {
    const body=Buffer.from('changed '+p);
    origin.set(p.slice(2),body);
    const old=next.matchAll(/\['(\.\/[^']+)', '([0-9a-f]{16})'\]/g);
    for(const [all,name] of old) if(name===p) next=next.replace(all,`['${p}', '${crypto.createHash('sha256').update(body).digest('hex').slice(0,16)}']`);
  }
  await step('update3Changed', 'squad-sim-3',next);
  return {shellFiles: shell.length + 1, ...row};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), i = args.indexOf('--base');
  const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const deployEtags=args.includes('--deploy-etags');
  const out = {cand: await report(here,deployEtags)};
  if (i >= 0) out.base = await report(path.resolve(args[i + 1]),deployEtags);
  console.log(JSON.stringify(out, null, 1));
}
