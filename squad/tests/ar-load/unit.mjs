// LOAD-05: service-worker update cost and cache consistency. Runs the real squad/sw.js install/activate handlers
// with a small shell on a fake origin (strong ETags, 304 on If-None-Match), see tools/sw-sim.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createOrigin, createCacheStorage, install} from '../../tools/sw-sim.mjs';

const real = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const files = {'index.html': 'page', 'assets/a.js': 'export const a = 1;', 'art/p.webp': 'picture-bytes', 'art/q.png': 'png-bytes', 'town/plate.webp': 'plate-v1'};
function setup({plates = false, deployEtags = false} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-load-'));
  for (const [rel, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); fs.writeFileSync(path.join(root, rel), body); }
  let sw = real.replace(/const SHELL = \[[\s\S]*?\n\];/, "const SHELL = [\n  './', './index.html', './assets/a.js', './art/p.webp', './art/q.png',\n];");
  if (plates) sw = sw.replace(/const TOWN_PLATES = new Set\(\[[\s\S]*?\]\.map/, "const TOWN_PLATES = new Set([\n  './town/plate.webp',\n].map");
  assert.notEqual(sw, real);
  return {sw, origin: createOrigin(root,{deployEtags}), storage: createCacheStorage()};
}
const text = async (storage, name, rel) => { const r = storage.stores.get(name)?.get(new URL(rel, 'https://example.test/squad/').href); return r && r.clone().text(); };

test('first install downloads the whole shell once; a version bump with no changed file downloads no body', async () => {
  const {sw, origin, storage} = setup();
  assert.equal((await install(sw, {origin, storage, version: 'squad-t1'})).ok, true);
  assert.deepEqual([origin.stats.requests, origin.stats.bodies, origin.stats.conditional], [5, 5, 0]);
  origin.reset();
  assert.equal((await install(sw, {origin, storage, version: 'squad-t2'})).ok, true);
  assert.deepEqual([origin.stats.requests, origin.stats.bodies, origin.stats.notModified], [5, 0, 5], 'every file re-checked, none re-downloaded');
  assert.deepEqual([...storage.stores.keys()], ['squad-t2'], 'activate removed the old version cache');
  for (const rel of ['index.html', 'assets/a.js', 'art/p.webp', 'art/q.png']) assert.equal(await text(storage, 'squad-t2', rel), files[rel]);
});

test('a changed file is downloaded and replaces the cached copy; unchanged files are kept', async () => {
  const {sw, origin, storage} = setup();
  await install(sw, {origin, storage, version: 'squad-t1'});
  origin.set('assets/a.js', Buffer.from('export const a = 2;'));
  origin.set('art/q.png', Buffer.from('png-v2'));
  origin.reset();
  assert.equal((await install(sw, {origin, storage, version: 'squad-t2'})).ok, true);
  assert.deepEqual([origin.stats.bodies, origin.stats.notModified], [2, 3]);
  assert.equal(await text(storage, 'squad-t2', 'assets/a.js'), 'export const a = 2;');
  assert.equal(await text(storage, 'squad-t2', 'art/q.png'), 'png-v2');
  assert.equal(await text(storage, 'squad-t2', 'art/p.webp'), files['art/p.webp']);
});

test('a failing shell file fails the install, drops the new cache and leaves the running version untouched', async () => {
  const {sw, origin, storage} = setup();
  await install(sw, {origin, storage, version: 'squad-t1'});
  origin.set('art/p.webp', {status: 500});
  const r = await install(sw, {origin, storage, version: 'squad-t2'});
  assert.equal(r.ok, false);
  assert.deepEqual([...storage.stores.keys()], ['squad-t1']);
  assert.equal(await text(storage, 'squad-t1', 'art/p.webp'), files['art/p.webp']);
});

test('town plates already cached by the old version are carried over after revalidation, never fetched at install otherwise', async () => {
  const {sw, origin, storage} = setup({plates: true});
  await install(sw, {origin, storage, version: 'squad-t1'});
  assert.equal(origin.stats.requests, 5, 'a plate not cached yet is not downloaded at install');
  const cache = await storage.caches.open('squad-t1');
  await cache.put('https://example.test/squad/town/plate.webp', await origin.fetch('https://example.test/squad/town/plate.webp'));
  origin.reset();
  await install(sw, {origin, storage, version: 'squad-t2'});
  assert.deepEqual([origin.stats.requests, origin.stats.bodies], [6, 0]);
  assert.equal(await text(storage, 'squad-t2', 'town/plate.webp'), 'plate-v1');
  origin.set('town/plate.webp', Buffer.from('plate-v2'));
  origin.reset();
  await install(sw, {origin, storage, version: 'squad-t3'});
  assert.equal(origin.stats.bodies, 1);
  assert.equal(await text(storage, 'squad-t3', 'town/plate.webp'), 'plate-v2');
});

test('hero motions already received are kept across updates by content, even when the server changes every ETag', async () => {
  const {origin, storage, sw: base} = setup();
  const url = name => 'https://example.test/squad/motion/' + name, sha = body => createHash('sha256').update(body).digest('hex').slice(0, 16);
  const withMotions = map => base.replace(/const HERO_MOTIONS = new Map\(\[[\s\S]*?\]\.map/, 'const HERO_MOTIONS = new Map([\n' + Object.entries(map).map(([n, b]) => `  ['./motion/${n}', '${sha(b)}'],\n`).join('') + '].map');
  const v1 = withMotions({'same.webp': 'same', 'changed.webp': 'old', 'unseen.webp': 'unseen'});
  assert.notEqual(v1, base);
  await install(v1, {origin, storage, version: 'squad-t1'});
  const cache = await storage.caches.open('squad-t1');
  for (const [n, b] of [['same.webp', 'same'], ['changed.webp', 'old'], ['gone.webp', 'gone']]) await cache.put(url(n), new Response(b, {headers: {ETag: '"deploy-1"'}}));
  origin.reset();
  assert.equal((await install(withMotions({'same.webp': 'same', 'changed.webp': 'new', 'unseen.webp': 'unseen'}), {origin, storage, version: 'squad-t2'})).ok, true);
  assert.equal(origin.stats.requests, 5, 'only the shell is re-checked; no motion is requested');
  assert.equal(await text(storage, 'squad-t2', 'motion/same.webp'), 'same');
  for (const n of ['changed.webp', 'unseen.webp', 'gone.webp']) assert.equal(await text(storage, 'squad-t2', 'motion/' + n), undefined, n);
});


// Static images use the existing #712 content scheme; keep the old conditional fixtures above
// so the un-hashed code/CSS path and migration behavior continue to be exercised.
const staticHash = body => createHash('sha256').update(body).digest('hex').slice(0,16);
function withStatic(sw, map) {
  return sw.replace(/const STATIC_IMAGES = new Map\(\[[\s\S]*?\]\.map/, 'const STATIC_IMAGES = new Map([\n'+Object.entries(map).map(([rel,b])=>`  ['./${rel}', '${staticHash(b)}'],\n`).join('')+'].map');
}
const art = {'art/p.webp':files['art/p.webp'],'art/q.png':files['art/q.png']};

test('static image hashes skip unchanged downloads even when every deployment changes ETag; changed same URL is replaced', async () => {
  const {sw,origin,storage}=setup({deployEtags:true});
  // Migrate directly from the old worker's cache: no prior hash metadata required.
  await install(sw,{origin,storage,version:'squad-old'});
  const v1=withStatic(sw,art);
  origin.deploy(); origin.reset();
  const a=await install(v1,{origin,storage,version:'squad-new'});
  assert.equal(a.ok,true);
  assert.deepEqual([origin.stats.requests,origin.stats.bodies],[3,3]);
  assert.equal(await text(storage,'squad-new','art/q.png'),art['art/q.png']);
  origin.deploy(); origin.set('art/q.png',Buffer.from('changed-at-same-url')); origin.reset();
  const b=await install(withStatic(sw,{...art,'art/q.png':'changed-at-same-url'}),{origin,storage,version:'squad-next'});
  assert.equal(b.ok,true);
  assert.deepEqual([origin.stats.requests,origin.stats.bodies],[4,4]);
  assert.equal(await text(storage,'squad-next','art/q.png'),'changed-at-same-url');
  assert.equal(await text(storage,'squad-next','art/p.webp'),art['art/p.webp']);
});

test('same-page-version image fetch is cache-first, new page under old worker gets network bytes and cannot corrupt the old cache',async()=>{
  const {sw,origin,storage}=setup();
  const live=await install(withStatic(sw,art),{origin,storage,version:'squad-v1'});
  live.identify(live.version);
  origin.reset();
  assert.equal(await (await live.request('./art/p.webp')).text(),art['art/p.webp']);
  assert.equal(origin.stats.requests,0);
  // JS remains network-first even for identified clients.
  assert.equal(await (await live.request('./assets/a.js')).text(),files['assets/a.js']);
  assert.equal(origin.stats.requests,1);
  origin.set('art/p.webp',Buffer.from('new art'));
  live.identify('squad-v2','new-page');
  assert.equal(await (await live.request('./art/p.webp','new-page')).text(),'new art');
  assert.equal(await text(storage,'squad-v1','art/p.webp'),art['art/p.webp']);
  assert.equal(await (await live.request('./art/p.webp')).text(),art['art/p.webp']);
  // Unknown process/client uses network, but never stores the wrong release.
  assert.equal(await (await live.request('./art/p.webp','unknown-page')).text(),'new art');
  assert.equal(await text(storage,'squad-v1','art/p.webp'),art['art/p.webp']);
  origin.offline(true);
  assert.equal(await (await live.request('./art/p.webp')).text(),art['art/p.webp']);
  assert.equal((await live.request('./art/p.webp','new-page')).type,'error');
  assert.equal(await (await live.request('./art/p.webp','unknown-page')).text(),art['art/p.webp']);
});

test('failed or wrong-version mandatory image never activates; installed cache survives',async()=>{
  const {sw,origin,storage}=setup();
  await install(withStatic(sw,art),{origin,storage,version:'squad-old'});
  // Even HTTP 200 is not success when a Pages edge serves the previous image.
  const v2=withStatic(sw,{...art,'art/q.png':'expected new'});
  assert.equal((await install(v2,{origin,storage,version:'squad-new'})).ok,false);
  assert.deepEqual([...storage.stores.keys()],['squad-old']);
  assert.equal(await text(storage,'squad-old','art/q.png'),art['art/q.png']);
  origin.set('art/q.png',{status:503});
  assert.equal((await install(v2,{origin,storage,version:'squad-new'})).ok,false);
  assert.deepEqual([...storage.stores.keys()],['squad-old']);
});

test('lazy static plate stays lazy and is inherited only if content matches, including offline fallback',async()=>{
  const {sw,origin,storage}=setup({plates:true,deployEtags:true});
  const same=withStatic(sw,{...art,'town/plate.webp':files['town/plate.webp']});
  let worker=await install(same,{origin,storage,version:'squad-t1'});
  assert.equal(origin.stats.requests,5,'cold install does not fetch lazy plate');
  worker.identify(worker.version);
  assert.equal(await (await worker.request('./town/plate.webp')).text(),files['town/plate.webp']);
  origin.reset(); origin.deploy();
  worker=await install(same,{origin,storage,version:'squad-t2'});
  assert.equal(worker.ok,true); assert.equal(origin.stats.requests,3);
  assert.equal(await text(storage,'squad-t2','town/plate.webp'),files['town/plate.webp']);
  origin.set('town/plate.webp',Buffer.from('plate-v2'));
  origin.reset(); origin.deploy();
  worker=await install(withStatic(sw,{...art,'town/plate.webp':'plate-v2'}),{origin,storage,version:'squad-t3'});
  assert.equal(worker.ok,true); assert.equal(origin.stats.requests,4);
  worker.identify(worker.version);
  origin.reset(); origin.offline(true);
  assert.equal(await (await worker.request('./town/plate.webp')).text(),'plate-v2');
  assert.equal(origin.stats.requests,0);
});

test('a worker stopped while idle still knows which pages match it, so received art is not downloaded again', async () => {
  const {sw, origin, storage} = setup({plates: true});
  const live = await install(withStatic(sw, {...art, 'town/plate.webp': files['town/plate.webp']}), {origin, storage, version: 'squad-v1'});
  await live.identify(live.version);
  await live.identify('squad-v2', 'new-page');
  await live.request('./town/plate.webp');
  live.restart(); origin.reset();
  assert.equal(await (await live.request('./art/p.webp')).text(), art['art/p.webp']);
  assert.equal(await (await live.request('./town/plate.webp')).text(), files['town/plate.webp']);
  assert.equal(origin.stats.requests, 0);
  // A page from another release stays network-first after the restart as well.
  origin.set('art/p.webp', Buffer.from('new art'));
  assert.equal(await (await live.request('./art/p.webp', 'new-page')).text(), 'new art');
  assert.equal(await text(storage, 'squad-v1', 'art/p.webp'), art['art/p.webp']);
  // Closed pages leave nothing behind.
  live.closePage('new-page');
  await live.identify(live.version, 'third-page');
  assert.deepEqual([...storage.stores.get('squad-v1').keys()].filter(u => u.includes('__client/')).map(u => u.split('/').at(-1)).sort(), ['test-page', 'third-page']);
});
