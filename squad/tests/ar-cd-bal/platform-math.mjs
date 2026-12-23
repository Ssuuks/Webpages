// Child process of unit.mjs: builds every chapter 1–2 stage and prints one digest. A seed other than 0 moves each irrational result of
// the engine-dependent Math functions by up to 4 units in the last place, which is wider than the differences seen between engines.
import {createHash} from 'node:crypto';
let r=Number(process.argv[2])>>>0;
if(r){
  const next=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296;},f=new Float64Array(1),bits=new BigInt64Array(f.buffer);
  for(const name of ['pow','log','log2','log10','exp','sin','cos','tan','atan','atan2','hypot','cbrt','tanh']){
    const real=Math[name];
    Math[name]=(...a)=>{const v=real(...a);if(!Number.isFinite(v)||Number.isInteger(v))return v;f[0]=v;bits[0]+=BigInt(Math.floor(next()*9)-4);return f[0];};
  }
}
const {prepareLevel}=await import('../../assets/core.js'),{prepareC01CampaignLevel}=await import('../../assets/mode/c01-campaign.js'),{prepareC02CampaignLevel}=await import('../../assets/mode/c02-campaign.js');
const {mainStoryLevel}=await import('../../assets/battle/campaign-session.js'),{STAGE_ROUTES}=await import('../../assets/battle/stage-routes.js');
const levels=[...Array.from({length:115},(_,i)=>mainStoryLevel(prepareLevel(i+1),{growthV3:true})),...Array.from({length:115},(_,i)=>prepareC01CampaignLevel(i+1)),...Array.from({length:90},(_,i)=>prepareC02CampaignLevel(i+1))];
const unread=Object.keys(STAGE_ROUTES).filter(k=>{const base=prepareLevel(+k.split(':')[1]);return mainStoryLevel(base,{growthV3:true})===base;});
console.log(JSON.stringify({stages:levels.length,unread,digest:createHash('sha256').update(JSON.stringify(levels)).digest('hex')}));
