// Run against detached, clean oracle checkout. Candidate imports remain outside the oracle.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { economicParity } from './parity-cases.mjs';
const sha='c8e037a9b3da520f09ee154a573154ffab7cd5df';
assert.ok(process.argv[2],'pass detached oracle worktree');
const root=resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const names={S:'store',R:'roster',M:'mates',G:'guard',D:'defense',T:'deco'};
const modules=Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k,v])=>[k,await import(pathToFileURL(resolve(root,'squad/assets/'+v+'.js')).href)])));
assert.ok(economicParity(modules,{raid:5,shop:61}));   // 고정 oracle은 1회차 60판, 첫 경보 L5
console.log('M04 pinned oracle: representative legacy economic transactions PASS',sha);
