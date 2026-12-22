// Which captain, gun, ammo and special unit suits each generated C02 stage. Real sessions, one human-like bot, no save writes.
//   node squad/tools/map-type-check.mjs [levels=3,4,7,8,13] [what=guns|ammo|heroes|units|all] [start=32] [fire=10] [heroLv=5]
// One line per stage and choice: average stars, troops at the arena / par, wins. Only the named choice changes.
import {pathToFileURL} from 'node:url';
import {BOSS_GAP,parFor,starsFor,starGoals} from '../assets/core.js';
import {growthV3Stage} from '../assets/c1.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession} from '../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {arenaBot} from './boss-duel-check.mjs';

const near=(list,z,range)=>(list??[]).filter(o=>o.z>z-1&&o.z-z<range);
/** Road steering four times a second: better gate, thin wall, around traps, otherwise in front of the nearest foes. */
export function roadX(level,view,pick){
  const q=view.squad,row=level.rows.find(r=>r.z>=q.z&&r.z-q.z<17);
  const props=view.field.props,walls=near(props.filter(p=>p.def==='bprop:wall'),q.z,30).filter(p=>p.z>q.z),saws=near(props.filter(p=>p.def==='bprop:saw'),q.z,11);
  const mines=near(level.mines,q.z,16),rocks=near(level.rocks,q.z,9),foes=near(view.foes,q.z,26).sort((a,b)=>a.z-b.z).slice(0,10);
  const worth=(c,x)=>c.op==='unit'?(c.k===pick?30:0):(c.op==='mul'?view.n*(c.v-1):c.v)*.6-(Math.min(x-c.x0,c.x1-x)<.5?4:0);
  // The nearest wall: aim at its thinnest segment, then keep to the gap once a segment is down.
  const wallZ=walls.length?Math.min(...walls.map(w=>w.z)):null,row3=wallZ===null?[]:walls.filter(w=>w.z===wallZ);
  const gap=wallZ===null?null:level.props.find(p=>p.kind==='wall'&&Math.abs(p.z-wallZ)<.01&&!row3.some(w=>Math.abs(w.x-(p.x0+p.x1)/2)<.1));
  const aim=wallZ===null?null:gap?(gap.x0+gap.x1)/2:row3.reduce((a,b)=>a.hp<b.hp?a:b).x;
  let best=0,top=-Infinity;
  for(let x=-4.4;x<=4.4;x+=.4){
    let score=-Math.abs(x-q.x)*.12;
    const cell=row?.cells.find(c=>x>=c.x0&&x<c.x1);if(cell)score+=worth(cell,x);
    for(const [list,reach,cost] of [[mines,1.6,6],[rocks,1.9,7],[saws,2,7]])for(const o of list)if(Math.abs(o.x-x)<reach)score-=cost;
    if(aim!==null)score-=3*Math.abs(aim-x);
    else score+=1.5*foes.reduce((n,f)=>n+Math.max(0,1.6-Math.abs(f.x-x))/(1+(f.z-foes[0].z)*.25),0);
    if(score>top){top=score;best=x;}
  }
  return best;
}
export function playStage(content,L,{hero,unit,weapon='rifle',ammo,start=32,fire=10,heroLv=5,seed=1}){
  const level=prepareC02CampaignLevel(L),par=parFor(level),duel=arenaBot({react:.5,miss:.25,seed});
  const s=createCampaignSession({content,level,runId:'map-type:'+L,biome:level.mapId,bossGap:BOSS_GAP,star3Troops:starGoals(par,level).three,start,fire,weapon,
    growthV3:growthV3Stage(L,2),spitLead:true,hero:{id:hero,lv:heroLv,charge:35},...(ammo?{ammo:[{id:ammo}]}:{})});
  let tx=0,arena=0;
  while(!s.result()&&s.view().tick<60*220){
    const v=s.view(),boss=v.phase==='arena';
    if(boss){arena||=v.n;tx=duel(v);}else if(v.tick%15===0)tx=roadX(level,v,unit);
    s.step({tx,autoSkill:true,skill:boss});
  }
  const won=s.result()?.outcome==='won',left=s.view().n;
  return {won,arrive:arena/par,stars:won?starsFor(par,left,true,level):0,facts:s.settlementFacts()?.questFacts};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [levels='3,4,7,8,13',what='all',start=32,fire=10,heroLv=5]=process.argv.slice(2),content=await createProductBattleContent();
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
