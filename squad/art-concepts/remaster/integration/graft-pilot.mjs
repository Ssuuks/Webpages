// Generate the two mask-preserving runtime sprite rows from pilot-rows.json.
// Run from repository root: node squad/art-concepts/remaster/integration/graft-pilot.mjs
import {readFileSync,writeFileSync} from 'node:fs';
const art=readFileSync('squad/assets/pix/art.js','utf8');
const cand=JSON.parse(readFileSync(new URL('./pilot-rows.json',import.meta.url),'utf8')).candidates;
const sol=Function(art.slice(art.indexOf('const B12'),art.indexOf('/* 의무병: 흰 철모'))+';return crowdFrames(SOL_HEAD,SOL_BODY,12)')();
const grunt=Function(art.slice(art.indexOf('const Z_HEAD'),art.indexOf('const SPIT_ROWS'))+';return zombieWalk(0).concat(Z_LUNGE)')();
const col=Function(art.slice(art.indexOf('const BASE ='),art.indexOf('const MEDIC =')).replace('OUT',"'#2B1D2E'")+';return TEAM')();
const zpal=Function('const BASE='+JSON.stringify(col)+';'+art.slice(art.indexOf('const ZG ='),art.indexOf('const ZR ='))+';return ZG')();
function graft(old,src,pal,groups,protectedKeys){
 const lum=h=>{let n=parseInt(h.slice(1),16);return .2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255)};
 function box(f){let l=999,t=999,r=-1,b=-1;f.forEach((row,y)=>[...row].forEach((k,x)=>{if(k!=="."){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}}));return[l,t,r,b]}
 return old.map((rows,i)=>{const c=src.frames[i].rows,b=box(rows),q=box(c);const sample=(x,y)=>{const xx=Math.round(q[0]+(x-b[0])*(q[2]-q[0])/Math.max(1,b[2]-b[0])),yy=Math.round(q[1]+(y-b[1])*(q[3]-q[1])/Math.max(1,b[3]-b[1]));const v=c[yy]?.[xx];return pal[v]?lum(pal[v]):null;};
 const stats=groups.map(group=>{let v=[];rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(group.includes(k)&&!protectedKeys.includes(k)){const z=sample(x,y);if(z!==null)v.push(z);}}));v.sort((a,b)=>a-b);return {lo:v[Math.floor(v.length*.24)],hi:v[Math.floor(v.length*.80)]};});
 return rows.map((row,y)=>[...row].map((k,x)=>{const gi=groups.findIndex(g=>g.includes(k));if(gi<0||protectedKeys.includes(k))return k;const z=sample(x,y),{lo,hi}=stats[gi];if(z===null||lo===undefined||hi===undefined||hi-lo<12)return k;const group=[...groups[gi]].sort((a,b)=>lum(pal[a])-lum(pal[b])),idx=group.indexOf(k);if(z<lo&&idx>0)return group[idx-1];if(z>hi&&idx<group.length-1)return group[idx+1];return k;}).join(""));});
}
const data={soldier:graft(sol,cand.find(x=>x.id==='soldier'),col,['Hhb','Bc','oO'],'H'),grunt:graft(grunt,cand.find(x=>x.id==='grunt'),zpal,['gG','uU'],'')};
writeFileSync(new URL('./graft-runtime.json',import.meta.url),JSON.stringify(data,null,2)+'\n');
