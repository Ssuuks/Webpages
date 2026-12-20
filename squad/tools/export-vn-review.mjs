import {inlineProductImageCss} from './lib/review-image-css.mjs';
// Self-contained VN review: product CSS and controller, real assets, no external calls.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {JOIN_ART} from '../assets/join-art.js';
import {WHO} from '../assets/story.js';
const base=fileURLToPath(new URL('../',import.meta.url)),out=resolve(process.argv[2]||'vn-review.html');
const read=p=>readFile(resolve(base,p),'utf8');
const uri=async p=>{
  const ext=p.split('.').at(-1);
  const mime=({png:'image/png',webp:'image/webp',svg:'image/svg+xml'})[ext];
  if(!mime)throw Error('Unsupported review asset '+p);
  return 'data:'+mime+';base64,'+(await readFile(resolve(base,p))).toString('base64');
};
const product=await read('index.html');
let productStyle=product.match(/<style>([\s\S]*?)<\/style>/)?.[1]??'';
let css=await read('assets/vn-player.css')+'\n'+await read('assets/vn-surfaces.css');
for(const m of css.matchAll(/url\("(\.\/[^"]+)"\)/g))css=css.replaceAll(m[1],await uri('assets/'+m[1].slice(2)));
for(const m of productStyle.matchAll(/url\("(\.\/assets\/[^"]+)"\)/g))productStyle=productStyle.replaceAll(m[1],await uri(m[1]));
css=await inlineProductImageCss(css,uri);
productStyle=await inlineProductImageCss(productStyle,uri);
const sections=['scrPast','scrRoll','scrEnding','scrStory'].map(id=>{
  const start=product.indexOf('<section id="'+id+'"'),end=product.indexOf('</section>',start)+10;
  if(start<0||end<10)throw Error('Missing product section '+id);
  return product.slice(start,end).replace('<div id="storyVN" hidden></div>','');
}).join('\n');
const assets={},names={};
for(const [id,art] of Object.entries(JOIN_ART)){assets['actor:'+id]=await uri(art.still);names[id]=WHO[id]?.name??id;}
assets.camp=await uri('./assets/town/story-camp.webp');
assets.campfire=await uri('./assets/town/story-campfire.webp');
// Review-only adopted regional design reference; not a product scene binding.
assets.ridge=await uri('./art-concepts/br-world/c1-p01/sand-pass-key-visual-v01.webp');
const source=(await read('assets/vn-player.js')).replace(/^export /gm,'');
const preview=(await read('dev/vn/dialogue-check.js')).replace(/^export /gm,'');
const js=source+'\n'+preview+'\nmountDialogueReview(document.querySelector("#storyVN"),'+JSON.stringify(assets)+','+JSON.stringify(names)+');';
new Function(js);
const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const html='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>VN 대화 검수 '+sha.slice(0,7)+'</title><style>'+productStyle+'\n*{box-sizing:border-box}html,body{height:100%;margin:0;overflow:hidden;background:#091222;color:#fff;font-family:system-ui,sans-serif}body{display:grid;place-items:center}[hidden]{display:none!important}#reviewTools{position:fixed;z-index:100;left:6px;top:6px;max-width:calc(100% - 12px);padding:.45rem;background:#111c32ed;color:#fff6df;border:1px solid #c5a36c;border-radius:.4rem;font:13px system-ui}#reviewTools[open]{display:grid;gap:.35rem}#reviewTools button,#reviewTools select{font:inherit;color:inherit;background:#243855;border:1px solid #b8a477;border-radius:3px;padding:.35rem}#reviewTools summary{cursor:pointer}#reviewTools:not([open]){opacity:.8}#storyVN{height:100%;width:min(100%,36rem)}'+css+'</style><body><details id="reviewTools" open><summary>검수 · '+sha.slice(0,7)+'</summary><small>실제 제품 원화·렌더러 / 예문 / 저장 없음</small><label>화면 <select id="reviewSurface"><option value="dialogue">일반 대화</option><option value="camp">모닥불</option><option value="bond">인연 다시보기</option><option value="past">지난 이야기</option><option value="roll">주민 명부</option><option value="band">장 완료 안내</option><option value="ending">최종 엔딩</option><option value="retry">저장 재시도</option></select></label><label>구도 <select id="reviewMode"><option value="duo">2인</option><option value="solo">1인</option></select></label><label>인물 1 <select id="reviewLeft"></select></label><label>인물 2 <select id="reviewRight"></select></label><label>배경 <select id="reviewBackground"><option value="camp">캠프</option><option value="campfire">모닥불</option><option value="ridge">모래 고개 디자인 참고</option></select></label><button id="reviewStart">처음부터 보기</button><button id="reviewSwitch">1인/2인 전환</button></details><main id="storyVN"></main>'+sections+'<script>'+js.replaceAll('</script','<\\/script')+'</script></body></html>';
await mkdir(dirname(out),{recursive:true});await writeFile(out,html);console.log('VN review '+sha+' '+Buffer.byteLength(html)+' bytes: '+out);
