// Analysis-only verifier. Reads exact Git objects; never executes product modules.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const Module = require('node:module');
const bundled = process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
if (!bundled) throw Error('Node bundled Acorn unavailable; do not downgrade to regex.');
const parser = new Module('asis-acorn');
parser._compile(bundled, 'asis-acorn.js');
const acorn = parser.exports;
const [base, head] = process.argv.slice(2);
for (const sha of [base, head]) assert.match(sha || '', /^[a-f0-9]{40}$/);
const git = (...args) => execFileSync('git', args, { maxBuffer: 64*1024*1024, encoding: 'utf8' });
const tree = sha => new Map(git('ls-tree','-r','-z',sha,'squad').split('\0').filter(Boolean).map(line => {
  const [info,path] = line.split('\t'); return [path,info.split(' ')[2]];
}));
const a = tree(base), b = tree(head);
const product = p => /^squad\/(assets\/|index\.html$|sw\.js$|manifest\.webmanifest$|tests\/|tools\/)/.test(p);
const paths = [...new Set([...a.keys(),...b.keys()])].filter(product).sort();
const changed = paths.filter(p=>a.get(p)!==b.get(p));
const allowed = new Set(['core','roster','quest','main','render'].map(n=>'squad/assets/'+n+'.js'));
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
function parse(source) {
  const tokens=[], comments=[];
  const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module',onToken:tokens,onComment:comments,locations:true});
  const raw=tokens.map(t=>[t.type.label,source.slice(t.start,t.end),t.loc.start.line,t.loc.end.line]);
  const normalized=JSON.parse(JSON.stringify(ast,(k,v)=>['start','end','loc','range'].includes(k)?undefined:typeof v==='bigint'?String(v)+'n':v));
  const size=comments.reduce((n,c)=>n+Buffer.byteLength(source.slice(c.start,c.end)),0);
  return {tokenHash:digest(raw),astHash:digest(normalized),tokens:tokens.length,comments:comments.length,commentBytes:size,bytes:Buffer.byteLength(source)};
}
for(const p of changed) {
  assert(allowed.has(p) && a.has(p) && b.has(p),'Unexpected product/test/tool change: '+p);
  const old=parse(git('show',base+':'+p)), current=parse(git('show',head+':'+p));
  assert.equal(current.tokenHash,old.tokenHash,p+' tokens / token line positions');
  assert.equal(current.astHash,old.astHash,p+' AST');
  console.log(JSON.stringify({path:p,old,current,result:'PASS'}));
}
console.log(JSON.stringify({base,head,parser:acorn.version,productFiles:paths.length,changed:changed.length,unchanged:paths.length-changed.length,result:'PASS'}));
