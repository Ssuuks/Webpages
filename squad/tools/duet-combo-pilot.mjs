import {BOSS_GAP,parFor,starGoals,starsFor} from '../assets/core.js';
import {growthV3Stage} from '../assets/c1.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession} from '../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {prepareC01CampaignLevel,c01Growth} from '../assets/mode/c01-campaign.js';
import {biomeOf} from '../assets/roster.js';
import {MATES_DATA} from '../assets/catalog/roster-legacy-data.js';
import {arenaBot} from './boss-duel-check.mjs';
import {roadX} from './duet-combo-road.mjs';
const C=await createProductBattleContent();
const stages=[7,8,13,18,31,36,43,57,66,73];
const combos=[
 ['mungchi',null],['mungchi','sniper'],['mungchi','rocket'],['mungchi','medic'],['mungchi','flame'],
 ['nabi',null],['nabi','sniper'],['nabi','rocket'],
 ['penguin',null],['penguin','rocket'],['penguin','sniper'],
 ['bori',null],['bori','medic'],['bori','rocket'],
 ['sprite',null],['sprite','flame'],['sprite','sniper'],
 ['fox',null],['fox','sniper'],['fox','medic'],
 ['newt',null],['newt','rocket'],['newt','sniper']
];
const group=+process.argv[2],groups=+process.argv[3];
function play(L,hero,unit,{seed=1,start=52,fire=20,heroLv=7,weapon='rifle',supports=[],ammo,pick=null,layout='wide',chapter=2}={}){
 const level=chapter===1?prepareC01CampaignLevel(L):prepareC02CampaignLevel(L);
 if(layout!=='wide'){
  if(L!==7)throw Error('layout diagnostic only L7');
  const groups=[];for(const f of level.foes){const g=groups.at(-1);if(!g||f.z-g.at(-1).z>13)groups.push([f]);else g.push(f);}
  for(const [n,g] of groups.entries())if(layout==='ball'||n%2===1){const z=g.reduce((t,f)=>t+f.z,0)/g.length,cx=(n%2?1:-1)*1.4;for(const [i,f] of g.entries()){const a=i*2.4,r=.55*Math.sqrt(i);f.x=Math.round((cx+Math.cos(a)*r)*1000)/1000;f.z=Math.round((z+Math.sin(a)*r)*1000)/1000;}}
  level.foes.sort((a,b)=>a.z-b.z||a.id-b.id);
 }
 const road=structuredClone(level),par=parFor(level),duel=arenaBot({react:.5,miss:.25,seed});
 const session=createCampaignSession({content:C,level,runId:'duet-pilot:'+L+':'+hero+':'+unit,biome:level.mapId??biomeOf(L).id,bossGap:BOSS_GAP,star3Troops:starGoals(par,level).three,start,fire,weapon,
 growthV3:growthV3Stage(L,chapter),spitLead:true,troopPromotion:true,...(hero?{hero:{id:hero,lv:heroLv,charge:35}}:{}),supports,specials:unit?[{id:unit,lv:1}]:[],...(ammo?{ammo:[{id:ammo}]}:{})});
 let tx=0,at=0,arena=0,casts=0,waste=0,max=0,specialMax={},heroHits=0,contacts=0,foeLoss=0;
 const liveRows=road.rows,originalRows=level.rows;
 while(!session.result()&&session.view().tick<13200){
  const v=session.view(),boss=v.phase==='arena';if(boss){arena||=v.n;at||=v.tick;tx=duel(v);}else if(v.tick%15===0){
   for(const g of v.gatePreviews??[]){const r=liveRows[g.row],c=r?.cells[g.cell];if(c&&c.op==='add')c.v=g.value;}
   tx=roadX(road,v,pick,session.rewardInfo);
  }
  session.step({tx,autoSkill:true,skill:boss});max=Math.max(max,v.n);
  for(const x of v.squad.specials){const k=x.kind.replace('bspecial:','');specialMax[k]=Math.max(specialMax[k]??0,x.lv);}
  for(const x of session.cues()){
   if(x.kind==='allied'&&x.source==='hero'&&x.what==='skill'&&x.ok)casts++;
   if(x.kind==='skillSkipped'&&x.action==='l2Activate')waste++;
   if(x.kind==='heroSkillVfx'&&x.phase==='hit')heroHits++;
   if(x.kind==='contact'&&x.owner==='foe'&&x.ok)contacts++;
   if(x.kind==='loss'&&x.cause==='foe')foeLoss+=x.amount;
  }
 }
 const result=session.result(),v=session.view(),won=result?.outcome==='won',left=v.n;
 return {chapter,L,hero,unit,seed,start,fire,heroLv,weapon,supports,ammo,pick,layout,won,stars:won?starsFor(par,left,true,level):0,left,arena,max,casts,waste,heroHits,contacts,foeLoss,healed:v.ledger.healed,kills:v.kills,specialMax,road:(at||v.tick)/60,boss:at?(v.tick-at)/60:null,damage:result?.stats?.damage??null,loss:v.losses};
}
if(process.argv[4]==='c1'){
 const levels=[1,4,7,10,14,15,19,25,30,35,45,55,65,75,80,95,112,115];
 const preferred={mungchi:['sniper','medic','rocket'],fox:['medic','sniper','rocket'],bori:['medic','sniper','rocket'],nabi:['sniper','medic','rocket'],penguin:['rocket','sniper','medic'],cat:['sniper','medic','rocket'],sprite:['sniper','medic','rocket'],newt:['sniper','rocket','medic']};
 for(const [i,L] of levels.entries())if(i%groups===group){
   const level=prepareC01CampaignLevel(L);const offered=new Set([...level.rows.flatMap(r=>r.cells.filter(x=>x.op==='unit').map(x=>x.k)),...level.props.filter(x=>x.reward?.type==='unit').map(x=>x.reward.k)]);
   const g=c01Growth(L),heroes=MATES_DATA.filter(x=>x.joinKind==='clear'?x.joinAt<L:x.joinKind==='stars'?x.joinAt<=L-1:false).map(x=>x.key);
   for(const hero of heroes.length?heroes:[null])for(const seed of [1,2]){
    const pick=(preferred[hero]??[]).find(u=>offered.has(u))??null;
    console.log(JSON.stringify(play(L,hero,null,{seed,pick,chapter:1,start:12+2*g.start,fire:g.fire,heroLv:Math.max(1,g.heroLv)})));
   }
 }
}else if(process.argv[4]==='layout'){
 const cs=[['penguin','rocket'],['penguin','sniper'],['mungchi','rocket'],['mungchi','medic'],['bori','medic'],['fox','medic'],['nabi','sniper']].flatMap(([h,p])=>['wide','mixed','ball'].map(layout=>[h,p,layout]));
 for(const [i,[hero,pick,layout]] of cs.entries())if(i%groups===group)for(const seed of [1,2])console.log(JSON.stringify(play(7,hero,null,{seed,pick,layout,start:42,fire:15,heroLv:5})));
}else if(process.argv[4]==='l66'){
 const cs=['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum','click'].flatMap(h=>['sniper','rocket','medic'].flatMap(p=>[false,true].map(normal=>[h,p,normal])));
 for(const [i,[hero,pick,normal]] of cs.entries())if(i%groups===group)for(const seed of [1,2])console.log(JSON.stringify(play(66,hero,null,{seed,pick,...(normal?{}:{start:42,fire:15,heroLv:5})})));
}else if(process.argv[4]==='supply'){
 const cases=[
 [7,'mungchi','medic'],[7,'penguin','rocket'],[7,'penguin','sniper'],[7,'bori','medic'],[7,'nabi','sniper'],
 [8,'nabi','sniper'],[8,'penguin','rocket'],[8,'penguin','sniper'],[8,'fox','medic'],[8,'mungchi','sniper'],
 [13,'bori','medic'],[13,'bori','rocket'],[13,'fox','medic'],[13,'nabi','sniper'],[13,'sprite','sniper'],
 [66,'mungchi',null],[66,'mungchi','sniper'],[66,'mungchi','rocket'],[66,'mungchi','medic'],
 [66,'penguin','rocket'],[66,'penguin','sniper'],[66,'sprite',null],[66,'sprite','sniper'],
 [66,'fox','medic'],[66,'fox','sniper'],[66,'puppy',null],[66,'puppy','sniper'],[66,'puppy','medic'],
 [73,'nabi','sniper'],[73,'bori','medic'],[73,'mungchi','sniper'],
 ];
 for(const [i,[L,hero,pick]] of cases.entries())if(i%groups===group)for(const seed of [1,2])console.log(JSON.stringify(play(L,hero,null,{seed,pick,start:42,fire:15,heroLv:5})));
}else if(process.argv[4]==='support'){
 const examples=[
 [8,'nabi','sniper','rifle',[]],[8,'nabi','sniper','marksman',[]],[8,'nabi','sniper','marksman',[{id:'fox',lv:5}]],
 [7,'penguin','rocket','rifle',[]],[7,'penguin','rocket','shotgun',[]],[7,'penguin','rocket','shotgun',[{id:'nabi',lv:5}]],
 [13,'bori','medic','rifle',[]],[13,'bori','medic','rifle',[{id:'nabi',lv:5}]],[13,'bori','rocket','rifle',[{id:'nabi',lv:5}]],
 [66,'puppy','sniper','rifle',[]],[66,'puppy','sniper','rifle',[{id:'sprite',lv:5}]],[66,'puppy','sniper','rifle',[{id:'bori',lv:5}]],
 [66,'sprite','sniper','rifle',[]],[66,'sprite','sniper','rifle',[{id:'puppy',lv:5}]],[66,'sprite','sniper','rifle',[{id:'nabi',lv:5}]],
 [66,'mungchi','sniper','rifle',[{id:'sprite',lv:5}]],[66,'mungchi','sniper','rifle',[{id:'puppy',lv:5}]],
 [73,'nabi','sniper','rifle',[]],[73,'nabi','sniper','marksman',[]],[73,'nabi','sniper','marksman',[{id:'bori',lv:5}]],
 ];
 for(const [i,[L,hero,pick,weapon,supports]] of examples.entries())if(i%groups===group)for(const seed of [1,2])console.log(JSON.stringify(play(L,hero,null,{seed,pick,weapon,supports,start:42,fire:15,heroLv:5})));
}else for(const [i,L] of stages.entries())if(i%groups===group)for(const [hero,unit] of combos)console.log(JSON.stringify(play(L,hero,unit,process.argv[4]==='low'?{start:32,fire:10,heroLv:5}:process.argv[4]==='mid'?{start:42,fire:15,heroLv:5}:{})));
