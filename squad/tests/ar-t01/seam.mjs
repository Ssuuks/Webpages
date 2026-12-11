// Test-only seam: exact oracle stays untouched. Copies are isolated temp modules.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]||'.');
const expected=JSON.parse(readFileSync(new URL('./baseline.json',import.meta.url),'utf8'));
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),expected.productSha);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
for(const [n,sha] of Object.entries(expected.sourceBlobs)) assert.equal(git('hash-object','squad/assets/'+n),sha);
const temp=mkdtempSync(join(tmpdir(),'ar-seam-'));
const load=path=>import(pathToFileURL(path).href);
const anchor='const after = applyOp(before, c.op, c.v, nMax(s));';
const replacement=`const after = arGate(before, c.op, c.v, nMax(s));`;
const moduleText=`
export const arCalls=[];
function arGate(n, op, v, max) {
  const raw=op==='add'||op==='unit'?n+v:op==='mul'?n*v:Math.ceil(n/v);
  const result=Math.min(max,raw) MUTATION;
  arCalls.push({input:[n,op,v,max],output:result});
  return result;
}
`;
function copy(name,mutation=null){
  const dir=join(temp,name);mkdirSync(dir);writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  for(const n of Object.keys(expected.sourceBlobs))copyFileSync(join(root,'squad/assets',n),join(dir,n));
  const core=join(dir,'core.js');
  if(mutation!==null){
    const src=readFileSync(core,'utf8');
    assert.equal(src.split(anchor).length,2,'unique actual rowsUpdate call site');
    writeFileSync(core,src.replace(anchor,replacement)+moduleText.replace('MUTATION',mutation));
  }
  return load(core);
}
const rng=s=>({state:s.rs??null,pet:s.pet??null});
try{
  const O=await load(join(root,'squad/assets/core.js'));
  const S=await copy('unchanged');
  const C=await copy('candidate','');
  const M=await copy('mutant','+1');
  const make=X=>X.newGame(X.prepareLevel(1),X.expectLoadout(1));
  const o=make(O),s=make(S),c=make(C),m=make(M);
  for(const x of [s,c,m])assert.deepEqual(x,o,'initial state');
  const tape=[];let boundary=null;
  for(let i=0;i<12000;i++){
    assert.ok(o.phase==='run'||o.phase==='arena','reachable gate before terminal');
    const input=structuredClone(O.botInput(o));
    tape.push(input);
    const before=structuredClone(o);
    const from=C.arCalls.length;
    O.step(o,input); S.step(s,input); C.step(c,input); M.step(m,input);
    assert.deepEqual(s,o,'unchanged shell tick '+o.tick);
    assert.deepEqual(c,o,'candidate tick '+o.tick);
    if(C.arCalls.length===from){assert.deepEqual(m,o,'mutant before boundary');continue;}
    assert.ok(o.ev.some(e=>e.t==='gate'),'actual gate event');
    assert.notDeepEqual(m,o,'test-only +1 must diverge');
    assert.notDeepEqual(m.ev,o.ev,'event divergence');
    assert.equal(C.arCalls.length,M.arCalls.length);
    for(let k=from;k<C.arCalls.length;k++){
      const a=C.arCalls[k], b=M.arCalls[k];
      assert.deepEqual(a.input,b.input);
      assert.equal(b.output,a.output+1);
      assert.equal(a.output,O.applyOp(...a.input),'independent oracle function');
    }
    boundary={tick:o.tick,input,pre:before,post:structuredClone(o),events:structuredClone(o.ev),rngBefore:rng(before),rngAfter:rng(o),calls:C.arCalls.slice(from),mutantCalls:M.arCalls.slice(from),mutantEvents:structuredClone(m.ev),mutantHash:M.stateHash(m),oracleHash:O.stateHash(o)};
    break;
  }
  assert.ok(boundary,'actual seam reached');
  const replay=make(O);
  for(const input of tape)O.step(replay,input);
  assert.deepEqual(replay,boundary.post,'tape replay');
  const restore=O.restore(O.snapshot(boundary.pre));
  assert.ok(restore);
  O.step(restore,boundary.input);
  assert.deepEqual(restore.ev,boundary.events,'checkpoint event replay');
  assert.equal(O.stateHash(restore),boundary.oracleHash,'checkpoint state hash');
  assert.deepEqual(rng(restore),boundary.rngAfter,'checkpoint RNG cursor');
  console.log(JSON.stringify({productSha:expected.productSha,tape,boundary},null,2));
  console.error('AR-T01 shell parity, reached seam, mutation detection, tape replay PASS tick='+boundary.tick);
}finally{rmSync(temp,{recursive:true,force:true});}
