// Compile approved manuscript selections + explicit staging. No runtime MD parser.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {levelAt,worldSize} from '../assets/c1.js';
import {resolvePoseArt,VN_STILLS} from '../assets/vn-pose.js';
import {WHO} from '../assets/story.js';
import {compileCatalog} from '../assets/catalog/compile.js';
import {narrativeContracts} from '../assets/catalog/narrative-data.js';
import {walletSchemas,walletDefinitions} from '../assets/catalog/wallet-data.js';
import {rosterSchemas,rosterDefinitions} from '../assets/catalog/roster-data.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
function fingerprint(s){let h=14695981039346656037n;for(let i=0;i<s.length;i++)h=BigInt.asUintN(64,(h^BigInt(s.charCodeAt(i)))*1099511628211n);return h.toString(16).padStart(16,'0');}
function uniqueIndex(lines,needle){const hits=lines.flatMap((line,i)=>line===needle?[i]:[]);if(hits.length!==1)throw Error('Expected exactly one source marker: '+needle);return hits[0];}
function sourceBlock(raw,entry){const ls=raw.replace(/\r\n/g,'\n').split('\n');const s=entry.source;let start,end;
  if(s.kind==='cast'){start=uniqueIndex(ls,'### '+entry.id);const open=ls.indexOf('```yaml',start+1);if(open<0||ls.slice(start+1,open).some(x=>/^### /.test(x)))throw Error('Missing YAML: '+entry.id);end=ls.indexOf('```',open+1);if(end<0)throw Error('Unclosed YAML: '+entry.id);return {text:ls.slice(start,end+1).join('\n'),line:start+1};}
  if(s.kind!=='scenario')throw Error('Unknown source kind: '+s.kind);
  start=uniqueIndex(ls,s.heading);end=uniqueIndex(ls,s.until);if(end<=start)throw Error('Invalid source range: '+entry.id);
  return {text:ls.slice(start,end).join('\n').trimEnd(),line:start+1};
}
function parseSource(block,entry,voices){const ls=block.text.split('\n');if(entry.source.kind==='cast'){
  const yaml=ls.slice(ls.indexOf('```yaml')+1,ls.lastIndexOf('```'));const field=k=>{const hits=yaml.filter(x=>x.startsWith(k+': '));if(hits.length!==1)throw Error('Missing/duplicate '+k+' '+entry.id);return JSON.parse(hits[0].slice(k.length+2));};
  if(field('sceneID')!==entry.id||field('placement').state!=='approved')throw Error('Cast scene not approved: '+entry.id);
  const rows=field('lines');if(!Array.isArray(rows)||!rows.length)throw Error('No cast lines: '+entry.id);
  return rows.map(x=>{if(!x||typeof x.who!=='string'||typeof x.text!=='string'||!x.text.trim()||Object.keys(x).some(k=>!['who','text'].includes(k)))throw Error('Unsupported cast frame: '+entry.id);return {who:x.who,text:x.text};});
 }
 const result=[];
 for(let line of ls.slice(1)){
   if(!line.trim())continue;
   if(entry.source.stripPrefix&&result.length===0){if(!line.startsWith(entry.source.stripPrefix))throw Error('Editorial prefix changed: '+entry.id);line=line.slice(entry.source.stripPrefix.length);}
   if(line.startsWith('- ')){const m=/^- ([^:（(]+?)(?:\(([^)]+)\))?:\s*(.+)$/.exec(line);if(!m||!Object.hasOwn(voices,m[1]))throw Error('Unknown speaker: '+line);if(m[2])result.push({who:'narr',text:m[2]});result.push({who:voices[m[1]],text:m[3]});}
   else {if(/^#|^\||^\s*```|^\*\*/.test(line))throw Error('Unrecognized prose in '+entry.id);result.push({who:'narr',text:line});}
 }
 return result;
}
function makeDefinitions(manifest,read,levelAt,validateFrame){
 const ids=new Set();return manifest.entries.map(e=>{
  if(!/^[a-z][a-z0-9_]*$/.test(e.id)||ids.has(e.id))throw Error('Invalid/duplicate ID '+e.id);ids.add(e.id);
  const allowed=e.source.kind==='scenario'?e.source.path==='lore/SCENARIO.md':/^work\/base-remaster\/cast\/[a-z]+\.md$/.test(e.source.path);
  if(!allowed||e.publish!==true)throw Error('Invalid/non-published source '+e.id);
  const block=sourceBlock(read(e.source.path),e),stamp=fingerprint(block.text);
  if(stamp!==e.source.fingerprint)throw Error('Source changed; review runtime guards and visual beats, update fingerprint: '+e.id+' '+stamp);
  const rows=parseSource(block,e,manifest.voices);if(!rows.length||rows.length!==e.visuals.length)throw Error('Frame/visual count mismatch '+e.id);
  const frames=rows.map((row,i)=>{const v=e.visuals[i];if(!v||!v.background&&!v.cg)throw Error('Explicit background or CG required '+e.id+' '+i);
   const frame={...row,visual:v};validateFrame(frame,e,i);return frame;});
  const {title,trigger,priority}=e.runtime;let condition=e.runtime.condition;
  if(e.runtime.card){if(trigger!=='card'||condition)throw Error('Conflicting card guard '+e.id);const {world,local}=e.runtime.card;const L=levelAt(world-1,local);const cmp=(kind,value)=>({kind:'compare',metric:{kind},op:'eq',value});condition={kind:'all',children:[cmp('trigger-cycle',1),cmp('trigger-level',L),cmp('max-cleared-level',L-1)]};}
  if(!condition)throw Error('Missing executable condition '+e.id);
  return {namespace:'narrative-scene',id:'narrative-scene:'+e.id,source:e.source.path+':'+block.line+' #'+stamp,data:{title,trigger,priority,condition,frames}};
 });
}
function render(defs){return '// GENERATED by tools/build-narrative.mjs. Edit approved MD and narrative-intake.json, not this file.\n'+
 "export const CITY_ENTRY='narrative-scene:br_p03_city_entry';\nexport const FOREST_ENTRY='narrative-scene:br_p04_forest_entry';\nexport const VOLCANO_ENTRY='narrative-scene:br_p05_volcano_entry';\n"+
 'export const productNarrativeDefinitions=()=>('+JSON.stringify(defs,null,2)+');\n';}
export {fingerprint,sourceBlock,parseSource,makeDefinitions,render};
const validExpr=new Set(['normal','happy','sad','serious','signature']);
function checkArt(path,sw,label){if(!path||!existsSync(resolve(root,path))||!sw.includes("'"+path+"'")&&!Object.values(VN_STILLS).includes(path))throw Error('Missing/unshipped art: '+label+' '+path);}
export function buildProduct(){
 const manifest=JSON.parse(read('work/base-remaster/narrative-intake.json'));
 if(manifest.version!==1||!Array.isArray(manifest.entries)||!manifest.entries.length)throw Error('Invalid intake');
 const sw=read('sw.js');
 const defs=makeDefinitions(manifest,read,(w,l)=>{if(!Number.isInteger(w)||w<0||w>=6||!Number.isInteger(l)||l<1||l>worldSize(w))throw Error('Invalid card anchor');return levelAt(w,l);},(f,e,i)=>{
  const label=e.id+':'+i,v=f.visual;
  if(!Object.hasOwn(WHO,f.who))throw Error('Unknown speaker: '+label+' '+f.who);
  for(const key of [v.background,v.cg].filter(Boolean)){
   if(!/^[a-z0-9-]+$/.test(key))throw Error('Invalid background key '+key);
   checkArt('./assets/town/story-'+key+'.webp',sw,label);
  }
  for(const a of v.actors??[]){
   if(!Object.hasOwn(VN_STILLS,a.who)||!validExpr.has(a.expression??'normal'))throw Error('Unknown actor/expression '+label);
   if(a.motion)throw Error('Motion requires explicit delivery support '+label);
   checkArt(resolvePoseArt(a.art),sw,label);
   if(a.expression&&a.expression!=='normal')checkArt(resolvePoseArt('pose:'+a.who+':'+a.expression),sw,label);
   if(a.fallbackArt)checkArt(resolvePoseArt(a.fallbackArt),sw,label);
  }
 });
 // Run the same schema, typed conditions and references as the game.
 compileCatalog({schemaVersion:1,rulesVersion:1,profile:'product',definitions:[...walletDefinitions(),...rosterDefinitions(),...defs]}, {schemas:{...walletSchemas,...rosterSchemas,...narrativeContracts.schemas},variables:narrativeContracts.variables});
 return render(defs);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const output='assets/catalog/narrative-product.js',next=buildProduct();
 if(process.argv.includes('--check')){
  if(read(output)!==next)throw Error('STALE runtime narrative; run node squad/tools/build-narrative.mjs');
  console.log('PASS: MD and staged runtime catalog match');
 }else{writeFileSync(resolve(root,output),next);console.log('Generated '+output);}
}
