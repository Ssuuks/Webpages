// Generated image content keys for the SW's existing shell and lazy art inventories.
// Use the existing artwork bytes, not the server's deploy-time ETag.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=fileURLToPath(new URL('../',import.meta.url));
const file=path.join(dir,'sw.js');
const src=readFileSync(file,'utf8');
const pathsOf = (name) => {
  const start=src.indexOf('const '+name+' = ');
  if(start<0) throw new Error('Missing '+name);
  const end=src.indexOf(name==='SHELL'?'\n];':'\n].map',start);
  if(end<0) throw new Error('Cannot parse '+name);
  const block=src.slice(start,end);
  return [...block.matchAll(/'(\.\/[^']+)'/g)].map(m=>m[1]);
};
const hero=new Set(pathsOf('HERO_MOTIONS'));
const images=[...new Set([...pathsOf('SHELL'),...pathsOf('TOWN_PLATES')])].filter(x=>/\.(webp|png|jpe?g|svg|gif|avif|ico)$/i.test(x)&&!hero.has(x)).sort();
const hash=p=>createHash('sha256').update(readFileSync(path.resolve(dir,p))).digest('hex').slice(0,16);
const list=images.map(p=>`  ['${p}', '${hash(p)}'],`).join('\n');
const next=src.replace(/const STATIC_IMAGES = new Map\(\[[\s\S]*?\]\.map/, 'const STATIC_IMAGES = new Map([\n'+list+'\n].map');
if(!src.includes('const STATIC_IMAGES = new Map([')||!images.length) throw new Error('Missing SW image block');
if(process.argv.includes('--check')) {
  if(next!==src) throw new Error('SW image hashes out of date; run node squad/tools/wiki.mjs');
} else if(next!==src) writeFileSync(file,next);
console.log('SW IMAGE HASHES '+images.length);
