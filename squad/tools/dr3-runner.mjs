import fs from 'node:fs';
import * as C from '../tests/archived-pre-e07/core.js';
import {getDefenseLayout,getFacilityResultStats,FACILITY_IDS} from '../tests/archived-pre-e07/facilities.js';
import {play,S,R} from './benchlib.mjs';
import {flow} from './coinflow.mjs';
import * as G from '../assets/guard.js';
import * as D from '../assets/defense.js';
import {bumpDay,upgState,heroLimitOf} from '../assets/town.js';
import {joinByProgress,setLead,campaignParts} from '../assets/mates.js';
import {recordRoll} from '../assets/chronicle.js';
import {onBoot,onBegin,onFinish,onRaid,bonusCoins} from '../assets/village.js';
import {makeBot} from '../tests/bots.mjs';
import {autoCalc,autoDefend,syncDefense,hurtLess} from '../assets/defense.js';
import {claimDirectRaidSettlement,winRaid,loseRaid,raidRecord} from '../assets/guard.js';
export const config=JSON.parse(fs.readFileSync(new URL('./dr3-config.json',import.meta.url),'utf8'));
export function compare(c,k,n=config.combat.newExploration.n,seed0=config.combat.newExploration.seedStart,ids=FACILITY_IDS,level=1){const row=C.raidRow(c,k),lv=C.buildRaid(k,c),layout=getDefenseLayout({fort:{fac:Object.fromEntries(ids.map(id=>[id,level]))}}),out=[];for(let i=0;i<n;i++)for(const trial of [false,true]){const s=C.newRaid({...row,c,k,lead:{id:'mungchi'},fixedFront:true,...(trial?{facilities:layout,facilityConfig:config.combat.effectCandidates}:{})});const r=play(lv,makeBot('sloppy0.1',seed0+i),{},{state:s,max:Math.ceil((lv.arenaZ/lv.speed+60)/C.DT)});out.push({seed:seed0+i,trial,won:r.won,t:r.t,fin:r.fin,stats:getFacilityResultStats(s),damage:s.stats.dmg});}return out;}
// Registered legal Lv1 reference investment exploration; no new simulator.
export function referenceInvestmentPilot(){
 const p=config.combat.judgment.referenceInvestedExploration;
 return p.cells.map(({c,k,ids,level})=>{
  const rows=compare(c,k,p.n,p.seedStart,ids,level);
  const stats=trial=>{const a=rows.filter(r=>r.trial===trial),w=a.filter(r=>r.won);return {n:a.length,wins:w.length,meanWinSeconds:w.length?w.reduce((s,r)=>s+r.t,0)/w.length:null,meanSurvivors:a.reduce((s,r)=>s+r.fin,0)/a.length};};
  return {c,k,ids,level,seedStart:p.seedStart,off:stats(false),on:stats(true)};
 });
}
export const trialAuto=(d,c,k,pick={})=>autoCalc(d,c,k,pick,config.combat.effectCandidates);
export const trialAutoDefend=(d,pick={},rnd=Math.random)=>autoDefend(d,pick,rnd,config.combat.effectCandidates);
export const trialSyncDefense=d=>syncDefense(d,config.combat.effectCandidates);
export function settleTrialDirect(d,s,id,startN,rnd=Math.random){if(!['won','lost'].includes(s.phase)||!claimDirectRaidSettlement(d,s.raid.c,s.raid.k,id))return {ok:false};const won=s.phase==='won',res=won?winRaid(d,s.raid.c,s.raid.k,raidRecord(s,startN),rnd):loseRaid(d,hurtLess(d));onRaid(d,{won,lead:s.hero?.id||''});return {ok:true,won,...res};}

/* Actual-growth orchestration, not a second simulator. Reuse coinflow.flow's
   campaign loop and benchlib.play, actual normalized save, actual guard and
   defense APIs. The policy is intentionally explicit, deterministic and shared
   across candidate runs; it is a pilot proxy for players, not a UX replay.
   No forced victory, no injected coins/parts/ownership, no free repair without win. */
export function compareOwned(d,c,k,n=config.combat.newExploration.n,seed0=config.combat.newExploration.seedStart,{effectConfig=config.combat.effectCandidates,bot='sloppy0.1'}={}){
 const ready=G.guardReady(d),ro=D.raidOpts(d,c,k,{}),lv=C.buildRaid(k,c),out=[];
 const base={...ready,...ro.opt,k,c,lead:d.deck?.lead?{id:d.deck.lead}:null,fixedFront:true};
 for(let i=0;i<n;i++)for(const trial of [false,true]){
  // Same owned-state guard, consumables and kits, no old facility passives in control.
  const opt=trial?{...base,facilityConfig:effectConfig}:{...base,facilities:[],fire:ro.opt.facilityAmmo||0,wall:0,lamp:0,medic:0};
  const s=C.newRaid(opt),start=s.squad.n;
  const r=play(lv,makeBot(bot,seed0+i),{},{state:s,max:Math.ceil((lv.arenaZ/lv.speed+60)/C.DT)});
  out.push({seed:seed0+i,trial,won:r.won,t:r.t,fin:r.fin,cause:r.cause,start,stats:getFacilityResultStats(s),damage:s.stats.dmg});
 }return out;
}
export function growthFlow(path,seed,strategy='mixed',opt={}){
 const policy=config.economy.growthPolicy;
 if(!config.economy.modes.includes(path)||!config.economy.strategies.includes(strategy))throw Error('unknown growth policy');
 const cycles=opt.cycles??policy.cycles,maxL=opt.maxL??60;
 if(!Number.isInteger(cycles)||cycles<1||cycles>2||!Number.isInteger(maxL)||maxL<1||maxL>60||(cycles>1&&maxL!==60))throw Error('invalid growth horizon');
 const effectConfig=opt.effectConfig??config.combat.effectCandidates;
 let budget=0,attempted=new Map(),purchases=[],repairs=[],serial=0;
 const rng={rs:C.hash('dr-growth',seed)>>>0},rnd=()=>C.rand(rng);
 const take=(d,cost,fn,id,c,L)=>{
  if(!cost||cost.coin>Math.min(d.coins,budget)||((cost.parts||0)>d.parts))return false;
  const coin=d.coins,parts=d.parts,res=fn();if(!res.ok)return false;
  const debit=coin-d.coins;budget=Math.max(0,budget-debit);
  purchases.push({c,L,id,coin:debit,parts:parts-d.parts,level:D.FAC[id]?D.facLv(d,id):undefined});
  return true;
 };
 const facilityOrder=['mg_tower','mortar','barricade','lamp','magazine','infirmary','bell','tower'];
 const spendFacility=(d,c,L)=>{
  if(G.raidDue(d))return false;
  // Build unlocked unowned before upgrades, then cheapest legal next tier.
  for(const id of facilityOrder)if(!D.facLv(d,id)&&D.facUnlocked(d,id)&&take(d,D.facCost(d,id),()=>D.buildFac(d,id,0),id,c,L))return true;
  const ids=facilityOrder.filter(id=>D.facLv(d,id)>0).sort((a,b)=>(D.facCost(d,a)?.coin??Infinity)-(D.facCost(d,b)?.coin??Infinity));
  for(const id of ids){const old=D.facLv(d,id);if(take(d,D.facCost(d,id),()=>D.buildFac(d,id,old),id,c,L))return true;}return false;
 };
 const spendGuard=(d,c,L)=>{
  if(take(d,G.recruitCost(d),()=>G.buyRecruit(d),'recruit',c,L))return true;
  for(const cls of ['sniper','heavy','medic','engineer','scout'])if(G.classOpen(d,cls)&&!d.guard.units.some(u=>u.cls===cls)&&take(d,G.unitCost(d),()=>G.hireUnit(d,cls),'unit:'+cls,c,L))return true;
  for(const id of ['gun','armor'].sort((a,b)=>d.guard[a]-d.guard[b]))if(take(d,G.gearCost(d,id),()=>G.buyGear(d,id),id,c,L))return true;
  return false;
 };
 const invest=(d,c,L)=>{
  if(!G.guardOn(d))return;
  for(let i=0;i<policy.maxPurchasesPerCheckpoint;i++){
   const facilityFirst=strategy==='facility_first'||(strategy==='mixed'&&i%2===0);
   if(!(facilityFirst?(spendFacility(d,c,L)||spendGuard(d,c,L)):(spendGuard(d,c,L)||spendFacility(d,c,L))))break;
  }
 };
 const feeReserve=(d,c,L)=>{
  if(path==='skip'||path==='direct')return 0;
  if(path==='hire'&&c>=2)return D.hireCost(d,Math.min(12,Math.floor((L+1)/5)||1));
  return path!=='hire'&&L>=33?D.autoCost(d):0;
 };
 const spendCampaign=(d,c,L,won)=>{
  // While a raid is due preserve the defense earmark and upcoming service fee;
  // spend actual coins only. No duplicate wallets.
  const keep=Math.min(d.coins,Math.max(0,budget)+feeReserve(d,c,L));
  for(let i=0;i<200;i++){
   const list=S.UPGRADES.map(u=>({id:u.id,kind:'upg',cost:S.upgCost(S.upgLv(d,u.id)),ok:upgState(d,u.id).canBuy}));
   const lead=d.deck?.lead,lv=lead?S.heroLvOf(d,lead):0;
   if(lead&&lv<heroLimitOf(d).cap)list.push({id:lead,kind:'hero',cost:R.heroCost(lv),ok:true});
   list.sort((a,b)=>(strategy==='mate_first'?Number(b.kind==='hero')-Number(a.kind==='hero'):0)||a.cost-b.cost);
   const x=list.find(x=>x.ok&&x.cost<=d.coins-keep);if(!x)break;
   d.coins-=x.cost;if(x.kind==='hero')S.addHeroLv(d,x.id);else S.addUpg(d,x.id);
  }
 };
 const repair=(d,c,L,out)=>{
  if(!D.needRepair(d))return;
  // Actual free repair battle, not the old coinflow assumed win.
  const rr=D.repairRun(d),lv=C.buildRaid(rr.k,rr.c,{fix:true});
  const st=C.newRaid({...G.guardReady(d),k:rr.k,c:rr.c,fix:true,lead:d.deck?.lead?{id:d.deck.lead}:null});
  const r=play(lv,makeBot('sloppy0.1',C.hash('dr-fix',seed,c,L,serial++)>>>0),{},{state:st,max:Math.ceil((lv.arenaZ/lv.speed+60)/C.DT)});
  if(r.won)D.repair(d,'run');repairs.push({c,L,won:!!r.won,remaining:D.needRepair(d)});
 };
 const snapshot=(d)=>structuredClone(d);
 const driver={
  cycles,maxL,campaignAttempts:policy.campaignAttempts,policy:{...policy,path,strategy,seed,cycles,maxL},
  boot(d){onBoot(d);},
  loadout(d,c,L){const lead=d.deck?.lead;return {base:C.START_N+2*S.upgLv(d,'start'),fire:S.upgLv(d,'fire'),coin:S.upgLv(d,'coin'),hero:lead&&(c>1||L>=C.UNLOCK.hero)?{id:lead,lv:S.heroLvOf(d,lead)}:null};},
  begin(d,c,L,a){bumpDay(d);G.healSortie(d);onBegin(d,{id:'growth:'+seed+':'+c+':'+L+':'+a,cycle:c,L});},
  settleCampaign(d,P,{c,L,a,r,stars,prev,load,lv}){
   const won=!!r.won,coins=C.coinsFor(lv,r.s,won,stars,10*load.coin)+Math.max(0,stars-prev)*20;
   d.coins+=coins;G.recordSettle(d,coins);d.coins+=bonusCoins(d,coins);
   d.parts+=campaignParts({paid:true,won,cycle:c,L,prevStars:prev});d.plays++;
   if(won){P.stars[L]=Math.max(prev,stars);P.best[L]=Math.max(P.best[L]||0,r.fin);P.maxL=Math.max(P.maxL,L+1);P.cur=Math.min(60,L+1);P.fails[L]=0;d.cycle=c;d.stats.wins++;d.stats.bossKills++;if(!prev)recordRoll(d,c,L,d.deck.lead);}
   else P.fails[L]=(P.fails[L]||0)+1;
   for(const id of R.heroesEarned(d.maxL,S.totalStars(d)))if(!d.heroes.lv[id])d.heroes.lv[id]=1;
   joinByProgress(d);D.syncDefense(d,effectConfig);
   onFinish(d,{mode:'campaign',won,cycle:c,L,stars,prevStars:prev,lead:r.s.hero?.id||'',sup:[],paid:true,s:r.s});
   if(!d.deck.lead)for(const id of R.LEAD_IDS)if(setLead(d,id))break;
   if(G.guardOn(d))budget+=Math.floor(coins*policy.campaignDefenseShare);
  },
  spendCampaign,
  afterLevel(d,c,L,out){
   repair(d,c,L,out);
   const due=G.raidDue(d),key=due?due.c+':'+due.k:null;
   if(!due){invest(d,c,L);return;}
   let row=attempted.get(key);
   if(row&&(row.how==='skip'||row.result?.won||row.attempts.length>=policy.raidAttempts)){invest(d,c,L);return;}
   if(row&&(d.guard.heal>0||d.guard.units.some(u=>u.hurt>0))){invest(d,c,L);return;}
   const startIndex=purchases.length;
   // Guard upgrades are legal during an alert. Facilities remain blocked by buildFac.
   // Buy before the actual attempt; use the earmark, not a synthesized loadout.
   invest(d,c,L);
   if(!row){
    row={c:due.c,k:due.k,L,maxL:d.maxL,how:path,before:snapshot(d),attempts:[],purchases:[],budgetBefore:budget};
    attempted.set(key,row);out.raids.push(row);
   }
   // The actual alert is recorded even when skipped or a fee is unaffordable.
   // No assumed direct win. For insufficient paid options, fall back to direct.
   let res=null;
   if(path==='skip'){row.how='skip';}
   else{
    if(!row.attempts.length&&path==='hire'&&D.hireOpen(d)){row.how='hire';res=D.hireDefend(d);}
    else if(!row.attempts.length&&(path==='auto'||path==='auto2')&&due.k>=7&&D.autoOpen(d)){row.how='auto';res=D.autoDefend(d,{},rnd,effectConfig);}
    if(!res?.ok){
     if(res)row.paidFailure=res.why;
     row.how='direct';
     // One attempt per campaign checkpoint, then actual sortie healing before retry.
     // Keep the first alert snapshot for paired tests and record each attempt's real loadout.
     {
      const a=row.attempts.length+1;
      const ready=G.guardReady(d),ro=D.raidOpts(d,due.c,due.k,{}),lv=C.buildRaid(due.k,due.c);
      const s=C.newRaid({...ready,...ro.opt,k:due.k,c:due.c,lead:d.deck?.lead?{id:d.deck.lead}:null,fixedFront:true,facilityConfig:effectConfig}),start=s.squad.n;
      const r=play(lv,makeBot('sloppy0.1',C.hash('dr-raid',seed,due.c,due.k,a)>>>0),{},{state:s,max:Math.ceil((lv.arenaZ/lv.speed+60)/C.DT)});
      const actual=settleTrialDirect(d,s,'growth:'+seed+':'+key+':'+a,start,rnd);
      row.attempts.push({a,L,guard:ready,lead:d.deck?.lead||null,won:!!r.won,t:r.t,fin:r.fin,start,cause:r.cause,settled:actual.ok,stats:getFacilityResultStats(s)});
      res=actual;
     }
    }
   }
   if(res?.ok&&res.won&&(row.how==='direct'||path==='auto'))budget+=res.coin||0;
   row.result=res;invest(d,c,L);row.purchases.push(...purchases.slice(startIndex));row.after={coins:d.coins,parts:d.parts,fac:{...d.fort.fac},scar:d.fort.scar.slice(),guard:G.guardReady(d),due:G.raidDue(d)};
  }
 };
 const result=flow(path,seed,driver);result.purchases=purchases;result.repairs=repairs;return result;
}

// Compact paired report from a legal, naturally reached alert. No acceptance
// claim from pilot samples and no prefilled fixture if the campaign stalls.
export function growthPilot(path,seed,strategy,{cycles=1,maxL=60,pairedN=config.combat.newExploration.n,seed0=config.combat.newExploration.seedStart,effectConfig=config.combat.effectCandidates}={}){
 const run=growthFlow(path,seed,strategy,{cycles,maxL,effectConfig});
 const summarize=rows=>{
  const wins=rows.filter(r=>r.won),times=wins.map(r=>r.t).sort((a,b)=>a-b);
  const med=times.length?(times.length%2?times[times.length>>1]:(times[times.length/2-1]+times[times.length/2])/2):null;
  const dmg=rows.reduce((a,r)=>a+Object.values(r.damage||{}).reduce((x,y)=>x+y,0),0);
  const fd=rows.reduce((a,r)=>a+r.stats.reduce((x,y)=>x+y.damage,0),0);
  return {n:rows.length,wins:wins.length,medianWinSeconds:med,meanWinSeconds:wins.length?wins.reduce((a,r)=>a+r.t,0)/wins.length:null,meanFin:rows.length?rows.reduce((a,r)=>a+r.fin,0)/rows.length:null,damage:dmg,facilityDamage:fd,facilityDamageShare:dmg?fd/dmg:null};
 };
 const checkpoints=run.raids.filter(r=>[1,2,7,10,12].includes(r.k)).map(r=>{
  const d=r.before,layout=getDefenseLayout(d),guard=G.guardReady(d);
  const pairs=compareOwned(d,r.c,r.k,pairedN,seed0,{effectConfig});
  const idle=compareOwned(d,r.c,r.k,pairedN,seed0,{effectConfig,bot:'idle'});
  const ref=C.raidRow(r.c,r.k);
  // Reference only on the two early cells, not a rerun of the D8 matrix.
  const refControl=r.c===1&&r.k<=2?summarize(compare(r.c,r.k,pairedN,seed0,[],1).filter(x=>!x.trial)):null;
  return {c:r.c,k:r.k,maxL:r.maxL,guard,lead:d.deck?.lead||null,guardCap:G.guardCap(d),reference:{n:ref.n,gun:ref.gun,armor:ref.armor,units:ref.units,lead:'mungchi'},refControl,layout:layout.map(f=>({id:f.id,level:f.level,active:f.active})),coins:d.coins,parts:d.parts,B:G.baseB(d),blueprints:Object.keys(d.guard.bp).sort(),actualAttempts:r.attempts.map(a=>({L:a.L,guard:a.guard,lead:a.lead,won:a.won,t:a.t,fin:a.fin,cause:a.cause})),control:summarize(pairs.filter(x=>!x.trial)),facilities:summarize(pairs.filter(x=>x.trial)),idleControl:summarize(idle.filter(x=>!x.trial)),idleFacilities:summarize(idle.filter(x=>x.trial))};
 });
 return {status:'EXPLORATORY_NOT_ACCEPTANCE',policy:run.policy,stuck:run.stuck||null,reached:run.levels.at(-1)||null,alerts:run.raids.map(r=>({c:r.c,k:r.k,how:r.how,won:r.result?.won??null,attempts:r.attempts.length,attemptLevels:r.attempts.map(a=>a.L),guard:G.guardReady(r.before),lead:r.before.deck?.lead||null,budget:r.budgetBefore,fac:r.before.fort.fac,coins:r.before.coins,parts:r.before.parts})),purchases:run.purchases.filter(p=>FACILITY_IDS.includes(p.id)),guardPurchases:run.purchases.filter(p=>!FACILITY_IDS.includes(p.id)),end:{coins:run.save.coins,parts:run.save.parts,fac:run.save.fort?.fac||{},maxL:run.save.maxL},checkpoints};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const args=process.argv.slice(2);
 if(args[0]==='pilot'){const [,path='direct',seed='101',strategy='mixed',n='24']=args;console.log(JSON.stringify(growthPilot(path,+seed,strategy,{pairedN:+n})));}
 else if(args[0]==='growth'){const [,path='direct',seed='101',strategy='mixed',cycles='1',maxL='60']=args;console.log(JSON.stringify(growthFlow(path,+seed,strategy,{cycles:+cycles,maxL:+maxL})));}
 else{const [c=1,k=6,n=config.combat.newExploration.n]=args.map(Number);console.log(JSON.stringify(compare(c,k,n)));}
}

