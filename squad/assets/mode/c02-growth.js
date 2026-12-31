// C02 growth: when a road brings the squad to full size, and what stands on the rest of it (CD-BAL §3.33). Pure and seeded: same level, same road.
// 사용자 2026-12-30: "마지막에 병력이 x2로 증가한다던지 크게 증가하는데 오히려 중후반부에 달성하고 유지하게하는 방식이 적합하다고 봄"
import {shotCells,mapHpScale,seeded} from './map-types.js';
import {ROAD} from '../core.js';

/** `peak` = where the last big gate of a borrowed road stands, as a share of the road (`latest` where many gates need `room` m each for the horde in
 *  front of them); the gates before it close up and the first one stays. Behind it come holding gates, one about every `every` m: the good side makes up for what a stretch of foes costs (`gain` of the stage's par,
 *  only `lean` on the stages in LEAN, where a full squad would beat the boss standing still); the other brings `poor` of that or starts below zero. No gate behind the peak makes the squad much bigger. */
export const GROWTH=Object.freeze({peak:.66,latest:.72,room:46,every:66,gain:.075,lean:.025,poor:.35,late:.85});
const LEAN=new Set([16,56,69,71,73]),REACH=14,q=v=>Math.round(v*1000)/1000;
/** Room a gate row needs, against everything that does not move with it. */
function blocked(level){
  const spans=[...(level.props??[]).map(p=>[p.z-3,p.z+2]),...(level.divs??[]).map(d=>[d.z0-2,d.z1+2])];
  for(const k of ['saws','rocks','mines','fires','zones','flames','winds','pads'])for(const h of level[k]??[])if(Number.isFinite(h.z))spans.push([h.z-2,h.z+(h.len??0)+2]);
  return z=>spans.some(([a,b])=>a<z+2&&b>z-9);
}
/** The clear place nearest to z, not before `from`; past `from` the next clear one, however far. */
function place(z,from,shut){
  const at=Math.max(z,from);
  for(let d=0;d<=REACH;d++)for(const x of d?[at-d,at+d]:[at])if(x>=from&&!shut(x))return x;
  for(let x=at+REACH+1;x<at+GROWTH.room;x++)if(!shut(x))return x;
  return at;
}
/** 마지막 큰 게이트를 길의 3분의 2로 당기고, 남은 길에 지키는 게이트를 놓는다. 이미 앞에서 다 자라는 길은 그대로 둔다. */
export function growEarly(level){
  const at=[...new Set(level.rows.map(r=>r.z))].filter(z=>z<level.arenaZ).sort((a,b)=>a-b),first=at[0],last=at.at(-1),peak=GROWTH.peak*level.arenaZ;
  if(at.length<2||last<GROWTH.late*level.arenaZ)return level;
  // Gates that stood apart keep `room` for the horde in front of the next one; what is left over is shared out like the donor's own distances.
  const gaps=at.slice(1).map((z,i)=>z-at[i]),least=gaps.map(d=>Math.min(d,GROWTH.room)),sum=a=>a.reduce((x,y)=>x+y,0);
  const span=Math.min(Math.max(peak-first,sum(least)),GROWTH.latest*level.arenaZ-first);
  let lo=0,hi=1;
  for(let i=0;i<30;i++){const c=(lo+hi)/2;if(sum(gaps.map((d,j)=>Math.max(least[j],d*c)))>span)hi=c;else lo=c;}
  const fit=Math.min(1,span/sum(least)),wide=gaps.map((d,j)=>Math.max(least[j],d*lo)*fit);
  const shut=blocked(level),to=new Map([[first,first]]);
  let before=first,aim=first;
  at.slice(1).forEach((z,i)=>{
    aim+=wide[i];
    // A trap in the way moves a gate on, never closer to the one before than `room`, or than the donor had them.
    before=place(Math.round(aim),Math.ceil(before+least[i]*fit),shut);
    to.set(z,before);
  });
  const moved=z=>to.get(z)??z,rows=level.rows.map(r=>({...r,z:moved(r.z)}));
  // A thief waits at one gate: it goes where the gate goes.
  const foes=level.foes.map(f=>{const row=f.elite==='thief'&&at.find(z=>Math.abs(z-f.z)<=4);return row?{...f,z:f.z+moved(row)-row}:f;});
  const g=seeded((level.seed^0x2c9b)>>>0),n=Math.max(1,Math.round((level.arenaZ-before)/GROWTH.every)-1),step=(level.arenaZ-before)/(n+1),scale=mapHpScale(Math.min(150,Math.round(level.par/5)*5));
  const peakZ=before;let id=level.nextId;
  for(let i=1;i<=n;i++){
    const z=place(Math.round(before+step),before+GROWTH.room,shut),up=Math.max(3,Math.round(level.par*(LEAN.has(level.L)?GROWTH.lean:GROWTH.gain))),cells=shotCells(level.par*.8,up,undefined,g,x=>q(x/scale));
    const cell=(x0,x1,[op,v,shot])=>({op,v,v0:v,x0,x1,step:0,acc:0,cap:v,hitT:-9,...shot}),good=cells.blue(up),other=i%2?cells.red():cells.blue(Math.max(2,Math.round(up*GROWTH.poor))),left=g()<.5;
    rows.push({id:id++,z,cells:[cell(-ROAD,0,left?good:other),cell(0,ROAD,left?other:good)],done:false,chosen:-1,ng:Math.round(level.par*.8),src:'gate',kind:'hold'});
    before=z;
  }
  return {...level,peakZ,rows:rows.sort((a,b)=>a.z-b.z||a.id-b.id),foes,nextId:id};
}
