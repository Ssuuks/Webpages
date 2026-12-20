// Reproduce the hero night report using the product BR, not saved account records.
// Default root is this repo. To replay on a separate pinned worktree, use SQUAD_WORKTREE.
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.env.SQUAD_WORKTREE ? resolve(process.env.SQUAD_WORKTREE) : fileURLToPath(new URL('../../',import.meta.url));
const open=file=>import(pathToFileURL(resolve(root,file)).href);
const [core,{biomeOf},{createProductBattleContent},{makeEndlessProduct},{createRaidSession},{campaignBotInput},{guardReady}]=await Promise.all(
  ['core','roster','battle/product','battle/endless-product','battle/raid-session','battle/campaign-view','guard'].map(x=>open('squad/assets/'+x+'.js')));
const content=await createProductBattleContent();
const heroes=['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy'];
const [group='nine',onlySeed]=process.argv.slice(2);
const seedFilter=onlySeed===undefined?null:Number(onlySeed);
if(seedFilter!==null && !Number.isSafeInteger(seedFilter))throw new RangeError('optional seed must be an integer');
const modes=process.env.SKILL_TIMING==='contextual'?['contextual']:process.env.SKILL_TIMING==='both'?['immediate','contextual']:['immediate'];
const input=(bot,mode)=>mode==='immediate'?bot:{...bot,skill:false,autoSkill:true};
const sum=(obj,prefix)=>Math.round(Object.entries(obj??{}).filter(([k])=>k.startsWith(prefix)).reduce((n,[,v])=>n+Object.values(v).reduce((a,x)=>a+x,0),0));
const emit=o=>console.log(JSON.stringify(o));

async function endless(){
  const groups={
    nine:heroes.map(hero=>[hero,[],4,180]),
    support:['nabi','penguin'].flatMap(hero=>[[],['fox']].map(pets=>[hero,pets,6,240])),
    factorial:['nabi','penguin'].flatMap(hero=>[[],['fox'],['cat'],['fox','cat']].map(pets=>[hero,pets,4,180])),
    sniper:[[],['nabi']].map(pets=>['mungchi',pets,1,240]),
  };
  if(!Object.hasOwn(groups,group))throw new RangeError('nine | support | factorial | sniper | defense | campaign');
  for(const [hero,pets,seeds,limit] of groups[group]) for(const mode of modes)
    for(let seed=1001;seed<1001+seeds;seed++){
      if(seedFilter!==null&&seed!==seedFilter)continue;
      const screen=core.newEndless({seed,start:32,fire:10,hero:{id:hero,lv:5},pets:pets.map(id=>({id,lv:2})),
        build:2,unl:1,gun:'rifle',learn:{},ammoOpen:[]});
      const b=makeEndlessProduct({content,screen,runId:'hero-study-'+seed,growthV3:true});
      const measure=()=>{
        const {stats,forces}=b.checkpoint().battle;
        const prefix=group==='sniper'?'special:저격수':'hero:';
        return {n:b.facts().n,damage:sum(stats.damage,prefix),kills:sum(stats.kills,prefix),uses:forces.hero?.uses??0};
      };
      let first,four,sniperSec,t=0;
      for(;t<limit*60&&!b.result();t++){
        if(b.facts().phase==='offer'){
          const choices=b.screen.endless.offer??[];
          const preferred=group==='sniper'?choices.findIndex(x=>JSON.stringify(x).includes('sniper')):-1;
          b.choose(preferred<0?0:preferred);
        }else b.step(input(campaignBotInput(b.screen),mode));
        if(!first&&b.screen.endless.seg>=2)first={...measure(),sec:Math.round(t/60)};
        if(!four&&b.screen.endless.seg>=4)four=measure();
        if(sniperSec===undefined&&b.screen.squad.sp.some(x=>x.k==='sniper'))sniperSec=Math.round(t/60);
      }
      emit({group,mode,seed,hero,pets,first,four,end:measure(),segment:b.screen.endless.seg,sec:Math.round(t/60),
        outcome:b.result()?.outcome??'alive-at-cap',sniperSec});
    }
}
async function defense(){
  // k is the alarm number. buildRaid().L is an internal stage ID; the campaign trigger is RAID_AT[k-1].
  const {RAID_AT}=await open('squad/assets/c1.js');
  for(const [k,hero,feature] of [
    [1,null,null],[1,'mungchi',null],[1,'fox',null],[1,'bori',null],
    [5,null,null],[5,'cat',null],[5,'cat','tower'],[5,'cat','lamp'],[5,'nabi','tower'],[8,'newt','tower'],
  ]) for(const mode of modes){
    const level=core.buildRaid(k,1);
    const options={...guardReady({}),...(k>1?{n:25,gun:3,armor:3}:{}),k,c:1,fixedFront:true,
      facilities:feature?[{id:feature,level:1,active:true}]:[],lead:hero?{id:hero}:null};
    const screen=core.newRaid(options);
    const b=createRaidSession({content,level,screen,runId:'raid-study-'+k,biome:biomeOf(level.L).id,bossGap:core.BOSS_GAP,armorPerLevel:core.RAID.armor});
    let casts=0,t=0,boss=false,lowest=options.n;
    for(;t<120*60&&!b.result();t++){
      b.step(input({tx:0,skill:true},mode));
      lowest=Math.min(lowest,b.facts().n);boss ||= !!b.facts().boss;
      casts+=b.cues().filter(x=>x.kind==='allied'&&x.what==='skill'&&x.ok&&x.source==='hero').length;
    }
    const res=b.result(),receipt=b.settlementFacts();
    emit({group,mode,k,triggerL:RAID_AT[k-1],raidInternalL:level.L,seed:level.seed,hero,heroLv:screen.hero?.lv??null,facility:feature,
      initialN:options.n,gun:options.gun,armor:options.armor,atBoss:boss,lowest,casts,n:b.facts().n,
      damage:sum(res?.stats.damage,'hero:'),healed:res?.troops.healed,outcome:res?.outcome??'timeout',seconds:Math.round(t/60),
      settlement:!!receipt,broken:receipt?.townFacilities.filter(x=>x.state==='BROKEN').length});
  }
}
async function campaign(){
  const [{runTrial},{standardFormations}]=await Promise.all([open('squad/tools/combat-growth-sim.mjs'),open('squad/tools/combat-stage-recipes.mjs')]);
  for(const [L,hero,policy] of [[18,'mungchi','sloppy'],[29,'mungchi','greedy'],[29,'mungchi','sloppy'],[18,'fox','greedy'],
    [29,'fox','greedy'],[29,'bori','greedy'],[29,'nabi','greedy'],[35,'penguin','greedy'],[35,'penguin','sloppy'],
    [35,'nabi','greedy'],[35,'nabi','sloppy'],[32,'penguin','greedy'],[32,'penguin','sloppy']])
    for(const mode of modes){
      const profile=standardFormations(L).find(x=>x.profile==='average');
      const loadout={...profile.loadout,weapon:'rifle',experimental:true,hero:{...profile.loadout.hero,id:hero}};
      const t=await runTrial({stageId:L,policy,growthV3:true,traceFoes:false,restoreTick:0,loadout},content,undefined,{skillTiming:mode});
      if(mode==='contextual'&&t.skillTiming!==mode)throw new Error('contextual campaign comparison requires PR #622');
      emit({group,mode,hero,L,policy,loadout,outcome:t.outcome,seed:t.seed,stars:t.stars,n:t.current,
        lowest:t.lowestTroops,damage:t.enemyDamage,healed:t.healedTroops,casts:t.heroActivations,fail:t.failure});
    }
}
if(group==='defense')await defense();
else if(group==='campaign')await campaign();
else await endless();
