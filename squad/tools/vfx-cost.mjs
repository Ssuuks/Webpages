// BG3 VFX 한 번 그리기당 fillRect 호출 수를 센다(캔버스 없이). 사용: node squad/tools/vfx-cost.mjs [repoRoot]
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[2]??'.');
const file=resolve(root,'squad/assets/pix/bg3-vfx.js');
const {draw,defs}=await import(pathToFileURL(file).href);
let n=0;
const g=new Proxy({globalAlpha:1},{get(o,k){if(k==='fillRect')return()=>{n++};if(k in o)return o[k];return()=>{}},set(o,k,v){o[k]=v;return true}});
const count=(key,p,opt)=>{n=0;draw(g,key,0,0,p,opt);return n};
const rows=Object.keys(defs).map(k=>{let sum=0,max=0;for(let i=0;i<=10;i++){const c=count(k,i/10,{seed:3});sum+=c;max=Math.max(max,c)}return [k,Math.round(sum/11),max]}).sort((a,b)=>b[1]-a[1]);
console.log('key\tavg\tmax   (p=0..1, 11단계)');
for(const r of rows)console.log(r.join('\t'));
// 제품 렌더러는 산탄 투사체를 p=.23 고정으로 그린다(render.js projectile 경로).
const pellet=[0,7,123,999].map(s=>count('pellet',.23,{seed:s,scale:.2}));
console.log('\npellet 투사체(p=.23) seed별:',pellet.join(' '));
