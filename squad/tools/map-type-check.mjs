// Which captain, gun, ammo and special unit suits each generated C02 stage. Real sessions, one human-like bot, no save writes.
//   node squad/tools/map-type-check.mjs [levels=3,4,7,8,13] [what=guns|ammo|heroes|units|all] [start=52] [fire=20] [heroLv=7]
// One line per stage and choice: average stars, troops at the arena / par, wins. Only the named choice changes.
import {pathToFileURL} from 'node:url';
import {BOSS_GAP,parFor,starsFor,starGoals} from '../assets/core.js';
import {growthV3Stage} from '../assets/c1.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession} from '../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {prepareC01CampaignLevel} from '../assets/mode/c01-campaign.js';
import {biomeOf} from '../assets/roster.js';
import {arenaBot} from './boss-duel-check.mjs';
import {WIND_LEAN} from '../assets/battle/squad.js';

const WALLS=new Set(['bprop:wall','bprop:door','bprop:shutter']);
const near=(list,z,range)=>(list??[]).filter(o=>o.z>z-1&&o.z-z<range);
/** Road steering four times a second: better gate, thin wall, around traps, otherwise in front of the nearest foes. */
export function roadX(level,view,pick){
  // Where the finger is: a cross wind holds the squad downwind of it, and a player leans back by what the arrows show.
  const wind=(level.winds??[]).reduce((s,w)=>s+(view.squad.z>=w.z&&view.squad.z<=w.z+w.len?w.v:0),0),lean=wind*(WIND_LEAN+1/12);
  const q={z:view.squad.z,x:view.squad.x},row=level.rows.find(r=>r.z>=q.z&&r.z-q.z<17);
  const props=view.field.props,walls=near(props.filter(p=>WALLS.has(p.def)),q.z,30).filter(p=>p.z>q.z),saws=near(props.filter(p=>p.def==='bprop:saw'),q.z,11);
  const mines=near(level.mines,q.z,16),rocks=near(level.rocks,q.z,9),fires=near(level.fires,q.z,14),drums=near(props.filter(p=>p.def==='bprop:drum'||p.def==='bprop:roll'),q.z,10),crates=near(props.filter(p=>p.def==='bprop:reward-crate'),q.z,24),foes=near(view.foes,q.z,26).sort((a,b)=>a.z-b.z).slice(0,10);
  const worth=(c,x)=>c.op==='unit'?(c.k===pick?30:0):(c.op==='mul'?view.n*(c.v-1):c.op==='div'?-view.n*(1-1/c.v):c.v)*.6-(Math.min(x-c.x0,c.x1-x)<.5?4:0);
  // The nearest wall: aim at its thinnest segment, then keep to the gap once a segment is down.
  const wallZ=walls.length?Math.min(...walls.map(w=>w.z)):null,row3=wallZ===null?[]:walls.filter(w=>w.z===wallZ);
  const gap=wallZ===null?null:level.props.find(p=>WALLS.has('bprop:'+p.kind)&&Math.abs(p.z-wallZ)<.01&&!row3.some(w=>Math.abs(w.x-(p.x0+p.x1)/2)<.1));
  const aim=wallZ===null?null:gap?(gap.x0+gap.x1)/2:row3.reduce((a,b)=>a.hp<b.hp?a:b).x;
  let best=0,top=-Infinity;
  for(let x=-4.4;x<=4.4;x+=.4){
    let score=-Math.abs(x-q.x)*.12;
    const cell=row?.cells.find(c=>x>=c.x0&&x<c.x1);if(cell)score+=worth(cell,x);
    for(const [list,reach,cost] of [[mines,1.6,6],[rocks,1.9,7],[saws,2,7]])for(const o of list)if(Math.abs(o.x-x)<reach)score-=cost;
    for(const f of fires)if(Math.abs(f.x-x)<f.w/2+1.2)score-=8;
    for(const d of drums)if(Math.abs(d.x-x)<1.4)score-=5;
    if(crates.length&&Math.abs(crates[0].x-x)<1)score+=1.5;
    if(aim!==null)score-=3*Math.abs(aim-x);
    else score+=1.5*foes.reduce((n,f)=>n+Math.max(0,1.6-Math.abs(f.x-x))/(1+(f.z-foes[0].z)*.25),0);
    if(score>top){top=score;best=x;}
  }
  return best-lean;
}
/** hold = stand at this x from the arena on with automatic skills only: a boss must beat that. null = dodge like a person. */
export function playStage(content,L,{hero,unit,weapon='rifle',ammo,start=52,fire=20,heroLv=7,supports=[],seed=1,chapter=2,hold=null,hpMul=1,level=chapter===1?prepareC01CampaignLevel(L):prepareC02CampaignLevel(L)}){
  if(hpMul!==1)level={...level,bossHp:level.bossHp*hpMul}; // trial multiplier, for fitting only
  const par=parFor(level),duel=arenaBot({react:.5,miss:.25,seed});
  const s=createCampaignSession({content,level,runId:'map-type:'+L,biome:level.mapId??biomeOf(L).id,bossGap:BOSS_GAP,star3Troops:starGoals(par,level).three,start,fire,weapon,
    growthV3:growthV3Stage(L,chapter),spitLead:true,troopPromotion:true,...(hero?{hero:{id:hero,lv:heroLv,charge:35}}:{}),...(supports.length?{supports}:{}),...(ammo?{ammo:[{id:ammo}]}:{})});
  let tx=0,arena=0,from=0,low=1,top=0;const lost={};
  while(!s.result()&&s.view().tick<60*220){
    const v=s.view(),boss=v.phase==='arena';
    if(boss){arena||=v.n;from||=v.tick;tx=hold??duel(v);}else if(v.tick%15===0)tx=roadX(level,v,unit);
    s.step({tx,autoSkill:true,skill:boss&&hold===null});
    top=Math.max(top,v.n);low=Math.min(low,v.n/top); // deepest fall from the best count so far
    for(const c of s.cues())if(c.kind==='loss')lost[c.cause]=(lost[c.cause]??0)+c.amount;
  }
  const won=s.result()?.outcome==='won',left=s.view().n;
  return {won,arrive:arena/par,troops:arena,left,low,lost,seconds:from?(s.view().tick-from)/60:null,road:(from||s.view().tick)/60,stars:won?starsFor(par,left,true,level):0,facts:s.settlementFacts()?.questFacts};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [levels='3,4,7,8,13',what='all',start=52,fire=20,heroLv=7]=process.argv.slice(2),content=await createProductBattleContent();
  const units=['sniper','rocket','medic'],panel=['mungchi','bori','penguin','nabi','fox','sprite'],all=panel.flatMap(hero=>units.map((unit,i)=>({hero,unit,seed:i+1})));
  const choices={
    guns:['rifle','shotgun','marksman'].map(weapon=>[weapon,all.map(o=>({...o,weapon}))]),
    ammo:['pierce','rapid','burst','frost','shock','acid'].map(ammo=>[ammo,all.map(o=>({...o,ammo}))]),
    heroes:['mungchi','cat','puppy','fox','nabi','penguin','bori','sprite','newt','eutteum','click'].map(hero=>[hero,units.flatMap(unit=>[1,2,3].map(seed=>({hero,unit,seed})))]),
    units:units.map(unit=>[unit,panel.flatMap(hero=>[1,2].map(seed=>({hero,unit,seed})))]),
  };
  for(const L of levels.split(',').map(Number))for(const [group,rows] of Object.entries(choices))if(what==='all'||what===group)for(const [name,builds] of rows){
    const runs=builds.map(b=>playStage(content,L,{...b,start:+start,fire:+fire,heroLv:+heroLv})),mean=k=>runs.reduce((a,r)=>a+r[k],0)/runs.length;
    console.log(`L${L} ${group} ${name}: ${mean('stars').toFixed(2)} stars, ${mean('arrive').toFixed(2)} par, ${runs.filter(r=>r.won).length}/${runs.length}`);
  }
}
