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
function setup({plates = false} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-load-'));
  for (const [rel, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(root, rel)), {recursive: true}); fs.writeFileSync(path.join(root, rel), body); }
  let sw = real.replace(/const SHELL = \[[\s\S]*?\n\];/, "const SHELL = [\n  './', './index.html', './assets/a.js', './art/p.webp', './art/q.png',\n];");
  if (plates) sw = sw.replace(/const TOWN_PLATES = new Set\(\[[\s\S]*?\]\.map/, "const TOWN_PLATES = new Set([\n  './town/plate.webp',\n].map");
  assert.notEqual(sw, real);
  return {sw, origin: createOrigin(root), storage: createCacheStorage()};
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
