import {inlineProductImageCss} from './lib/review-image-css.mjs';
// Create a standalone, read-only join review using the exact product source/assets.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {JOIN_ART,JOIN_BACKDROP} from '../assets/join-art.js';
import {HEROES,MATES} from '../assets/roster.js';
const base=fileURLToPath(new URL('../',import.meta.url)),out=resolve(process.argv[2]||'join-review.html');
const read=path=>readFile(resolve(base,path),'utf8');
const uri=async path=>{
  if(!path.startsWith('./'))throw Error('Expected local review asset: '+path);
  const ext=path.split('.').at(-1);
  const type=({png:'image/png',webp:'image/webp',svg:'image/svg+xml'})[ext];
  if(!type)throw Error('Unexpected asset type '+path);
  return 'data:'+type+';base64,'+(await readFile(resolve(base,path))).toString('base64');
};
const html=await read('index.html');
let css=html.match(/<style>([\s\S]*?)<\/style>/)?.[1];
const section=html.match(/<section id="scrJoin"[\s\S]*?<\/section>/)?.[0];
if(!css||!section)throw Error('Missing product review markup');
for(const match of css.matchAll(/url\("(\.\/assets\/join-ui\/[^"]+)"\)/g)){
  css=css.replaceAll(match[1],await uri(match[1]));
}
let skin=await read('assets/vn-surfaces.css');
for(const match of skin.matchAll(/url\("(\.\/[^\"]+)"\)/g))skin=skin.replaceAll(match[1],await uri('./assets/'+match[1].slice(2)));
css=await inlineProductImageCss(css+'\n'+skin,uri);
const source=(await read('assets/join-art.js')).replace(/^export /gm,'').replace(
  "const JOIN_BACKDROP = '"+JOIN_BACKDROP+"';",
  'const JOIN_BACKDROP = '+JSON.stringify(await uri(JOIN_BACKDROP))+';');
const embedded={},heroData={},mateData={};
for(const [id,art] of Object.entries(JOIN_ART)){
  embedded[id]={still:await uri(art.still)};
  if(art.motion)embedded[id].motion=await uri(art.motion);
  const H=HEROES[id];
  heroData[id]={name:H.name,role:H.role,line:H.line,skill:{name:H.skill.name},skillText:H.skill.text(1)};
  mateData[id]={name:MATES[id].name};
}
let review=(await read('dev/vn/join-check.js')).replace(/^import .*;\r?\n/gm,'');
const start=review.indexOf("  const response=await fetch('./index.html');"),end=review.indexOf('  let view=null;',start);
if(start<0||end<0)throw Error('Missing review startup boundary');
review=review.slice(0,start)+"  const root=document.getElementById('scrJoin');\n"+review.slice(end);
const script=source+'\nconst embedded='+JSON.stringify(embedded)+';\n'+
  'for(const [id,art] of Object.entries(embedded))Object.assign(JOIN_ART[id],art);\n'+
  'const HEROES='+JSON.stringify(heroData)+';const MATES='+JSON.stringify(mateData)+';\n'+
  'for(const h of Object.values(HEROES))h.skill.text=()=>h.skillText;\n'+review;
new Function(script); // syntax only; browser behavior is verified separately
const shell=await read('dev/vn/join-check.html');
const tag='<script type="module" src="./dev/vn/join-check.js"></script>';
if(!shell.includes(tag))throw Error('Missing review entry');
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const body=shell.replace('<base href="../../">','').replace('</head>','<style>'+css+'</style></head>')
  .replace(tag,section+'<script type="module">\n'+script.replaceAll('</script','<\\/script')+'\n</script>')
  .replace('검수 도구 (저장 없음)','검수 도구 · '+sha.slice(0,7)+' (저장 없음)');
await mkdir(dirname(out),{recursive:true});await writeFile(out,body);
console.log('Standalone review '+sha+' '+Buffer.byteLength(body)+' bytes: '+out);
