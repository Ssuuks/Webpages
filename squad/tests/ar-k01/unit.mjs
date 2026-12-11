import test from 'node:test';
import assert from 'node:assert/strict';
import { hash } from '../../assets/kernel/hash.js';
import { rand, randomBetween, chance, createRng, keyedRng, snapshotRng, restoreRng } from '../../assets/kernel/rng.js';
import { clamp, overlap } from '../../assets/kernel/math.js';
import { DT, ValidationError, requireFinite, requireCount, requireUint32, stableId, readClockMs, readEntropy } from '../../assets/kernel/contracts.js';
import { readFileSync, readdirSync } from 'node:fs';
import { PATCH } from '../../assets/patch.js';
const baseline = JSON.parse(readFileSync(new URL('../ar-t01/baseline.json', import.meta.url)));
test('literal SIM11 hash vectors, including UTF-16 and separators', () => {
  assert.equal(hash(),2166136261); assert.equal(hash(''),2601236033);
  assert.equal(hash('a','bc'),84447721); assert.equal(hash('ab','c'),1449150441);
  assert.equal(hash(0,-0,1.25,'한글','😀',null,undefined),2054499855);
  assert.equal(hash('squad-v1','mood',4294967295,3),1616415614);
});
test('T01 literal RNG vector and uint32 wrap', () => {
  const s=createRng(9);
  assert.deepEqual(Array.from({length:8},()=>[rand(s),s.rs]),baseline.rng);
  const edge=createRng(0xffffffff); rand(edge); assert.equal(edge.rs,1831565812);
});
test('keyed and sequential streams, draw order and restore', () => {
  const a=keyedRng('squad-v1','mood',4294967295,3);
  assert.equal(a.rs,1616415614);
  const b=createRng(9); const initial=snapshotRng(b);
  assert.equal(chance(b,0),false); assert.equal(b.rs,baseline.rng[0][1]);
  assert.equal(chance(b,1),true); assert.equal(b.rs,baseline.rng[1][1]);
  assert.equal(randomBetween(b,2,2),2); assert.equal(b.rs,baseline.rng[2][1]);
  const snap=snapshotRng(b); const restored=restoreRng(snap);
  assert.deepEqual(initial,{rs:9}); assert.notEqual(restored,b); assert.notEqual(snap,b);
  for(let i=0;i<100;i++) { assert.equal(rand(restored),rand(b)); assert.equal(restored.rs,b.rs); }
  assert.deepEqual(snap,{rs:baseline.rng[2][1]});
});
test('interleaved simulation, permanent and visual streams are independent', () => {
  const seeds=[0,4294967295,9,21,9];
  const a=seeds.map(createRng);
  const expected=seeds.map(seed=>{const s=createRng(seed);return Array.from({length:256},()=>[rand(s),s.rs]);});
  for(let i=0;i<256;i++) for(const [k,s] of a.entries()) assert.deepEqual([rand(s),s.rs],expected[k][i]);
});
test('math boundary, overlap, signed zero, fixed tick and rounding conventions', () => {
  for(const [v,lo,hi,want] of [[-1,0,5,0],[0,0,5,0],[5,0,5,5],[6,0,5,5],[1.25,0,5,1.25],[2,3,1,3],[-0,0,1,-0],[NaN,0,1,NaN]]) assert.equal(clamp(v,lo,hi),want);
  for(const [a,b,c,d,want] of [[0,2,2,4,0],[0,2,1,3,1],[0,3,1,2,1],[0,1,2,3,0],[0,1,.25,.75,.5]]) assert.equal(overlap(a,b,c,d),want);
  assert.equal(DT,0.016666666666666666);
  let t=0; for(let i=0;i<60;i++)t+=DT; assert.equal(t,1.0000000000000013);
  assert.equal(Math.round(-0.5),-0); assert.equal(Math.ceil(7/2),4); assert.equal(Math.floor(7/2),3);
});
test('new caller validation, ID, injected clock and entropy', () => {
  assert.equal(requireFinite(-0),-0); assert.equal(requireCount(0),0); assert.equal(requireUint32(0xffffffff),0xffffffff);
  for(const invalid of [NaN,Infinity,'1',null]) assert.throws(()=>requireFinite(invalid),ValidationError);
  for(const invalid of [-1,0.5,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>requireCount(invalid),ValidationError);
  for(const invalid of [-1,0.5,0x100000000,NaN])assert.throws(()=>createRng(invalid),ValidationError);
  assert.throws(()=>restoreRng({rs:-1}),ValidationError); assert.throws(()=>snapshotRng(null),ValidationError);
  assert.equal(stableId('hero','opaque:한글'),'hero:opaque:한글');
  assert.throws(()=>stableId('a:b','c'),ValidationError); assert.throws(()=>stableId('hero',''),ValidationError);
  let reads=0; assert.equal(readClockMs(()=>{reads++;return 1234.5;}),1234.5); assert.equal(reads,1);
  assert.equal(readEntropy(()=>{reads++;return 0;}),0); assert.equal(reads,2);
  assert.throws(()=>readClockMs(()=>Infinity),ValidationError);
  assert.throws(()=>readEntropy(()=>1),ValidationError); assert.throws(()=>readEntropy(()=>-1),ValidationError);
  assert.throws(()=>readEntropy(),ValidationError);
});
test('uint32 seed and snapshot reject negative zero', () => {
  for (const call of [() => requireUint32(-0), () => createRng(-0),
    () => snapshotRng({rs:-0}), () => restoreRng({rs:-0})]) {
    assert.throws(call, err => err instanceof ValidationError && err.code === 'INVALID_VALUE');
  }
  const zero=createRng(0);
  assert.deepEqual(snapshotRng(zero),{rs:0});
  assert.deepEqual(restoreRng(snapshotRng(zero)),zero);
  assert.equal(Object.is(zero.rs,0),true);
});
test('Kernel dependency boundary and service-worker shell registration', () => {
  const root=new URL('../../assets/kernel/',import.meta.url);
  const files=readdirSync(root).filter(n=>n.endsWith('.js')).sort();
  assert.deepEqual(files,['contracts.js','hash.js','math.js','rng.js']);
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  for(const file of files){
    const src=readFileSync(new URL(file,root),'utf8');
    assert.doesNotMatch(src,/\b(?:window|document|localStorage|sessionStorage|Date\.now|Math\.random|performance\.now)\b/);
    const imports=[...src.matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g)].map(x=>x[1]);
    for(const imp of imports)assert.ok(files.includes(imp.slice(2))&&imp.startsWith('./'),imp);
    assert.ok(sw.includes("'./assets/kernel/"+file+"'"),file);
  }
});

test('product version agrees across patch, service worker and rules', () => {
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  const rules=readFileSync(new URL('../../RULES.md',import.meta.url),'utf8');
  assert.equal(sw.match(/const VERSION = 'squad-v([^']+)'/)[1],PATCH.ver);
  assert.ok(rules.split('\n')[0].includes('v'+PATCH.ver+')'));
});
