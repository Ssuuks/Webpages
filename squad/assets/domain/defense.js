// AR-I-M03: permanent defense owner. Legacy policy queries are reused over a
// detached read projection; Wallet owns ALL balances, knowledge and kit stock.
// No writer, no receipt journal, no battle simulation, no implicit RNG.
import {GUARD,CLASS,CLASSES,BLUEPRINTS,raidDue,raidNext,guardOn,guardReady,guardCap,unitSlots,unitLv,unitMax,
  classOpen,raidInfo,raidScout,RAID_CHUNK_NAME,baseB,recruitCost,gearCost,unitCost,promoteCost,raidReward,loseRaid,healSortie,syncRaid,recordSettle} from '../guard.js';
import {FAC,FACS,KIT,KITS,DEF,facLv,facOn,facCount,facSlots,facCost,facUnlocked,scarred,autoOpen,hireOpen,autoCalc,autoCost,
  hireCost,consFix,consCost,sideReward,applyLoss,hurtLess,syncDefense,needRepair,repairCost,repair,trainCost,trainedToday,
  kitCost,raidOpts,raidTwistInfo,repairRun,getDefenseLayout} from '../defense.js';
import {raidL} from '../core.js';
import {WALLET_IDS as W,blueprintId,kitId} from '../catalog/wallet-data.js';
import {deepFreeze} from './roster.js';
import {count,positive,reject} from './progress.js';

const copy=structuredClone;
const own=(o,k)=>Object.hasOwn(o,k);
const validRoll=x=>Number.isFinite(x)&&x>=0&&x<1;
export function createDefense(){
  return deepFreeze({guard:null,raid:{c:1,done:{},rec:{},coin:[],woke:0,pend:[],news:[]},fort:{fac:{},scar:[],sleep:0,fixed:{}}});
}
/** Read adapter for shared existing policy. No balances copied into owner state.
 * ctx.progress = M01 owner snapshot, ctx.town and ctx.quest = M05 facts.
 * wallet.balance/plan are M04 ports over the same current snapshot.
 */
function projection(state,ctx,wallet){
  const d={...copy(ctx.progress),town:copy(ctx.town),quest:copy(ctx.quest??{}),...copy(state)};
  guardStock(d.guard,wallet);
  return d;
}
/** Legacy guard.bp / guard.kits read fields, derived from M04 balances (never stored in M03).
 * Shared by this owner's policy projection and the A01 product read view. Mutates the detached copy. */
export function guardStock(guard,wallet){
  if(!guard)return guard;
  guard.bp=Object.fromEntries(BLUEPRINTS.filter(b=>wallet.balance(blueprintId(b.id))===1).map(b=>[b.id,1]));
  guard.kits=Object.fromEntries(KITS.map(k=>[k.id,wallet.balance(kitId(k.id))]).filter(([,n])=>n>0));
  return guard;
}
function snapshot(d){
  const next={guard:d.guard,raid:d.raid,fort:d.fort};
  if(next.guard){delete next.guard.bp;delete next.guard.kits;}
  // A01 P01 receipts replace the old bounded per-defense attempt history.
  delete next.raid.drSettled;
  return next;
}
const findUnit=(d,uid)=>d.guard?.units.find(u=>u.id===uid);
const cost=(changes,c,reason)=>{
  for(const [id,n] of [[W.coins,c.coin??0],[W.parts,c.parts??0]])if(n)changes.push({id,delta:-n,reason});
};
const credit=(changes,id,n,reason)=>{if(n)changes.push({id,delta:n,reason});};
function reward(changes,r,reason){credit(changes,W.coins,r.coin,reason);credit(changes,W.parts,r.parts,reason);}
function xp(d,n){
  for(const u of d.guard.units)if(!(u.hurt>0)){u.xp+=n;u.lv=unitLv(u);}
}
function opens(d,k){
  const ids=CLASSES.filter(x=>x.k===k&&!d.guard.open.includes(x.id)).map(x=>x.id);
  d.guard.open.push(...ids);return ids;
}
const validAlert=(d,cmd)=>{const a=raidDue(d);return a&&a.c===cmd.c&&a.k===cmd.k;};
const blocked=()=>reject('BLOCKED');
function payPlan(wallet,changes){return wallet.plan(changes.map(({id,delta})=>({id,delta})));}
// Current UI selection is transient: use the same consFix/autoCalc path as
// auto execution and direct admission. Clone legacy table/cache data before freezing.
export function defenseFacts(state,ctx,wallet,pick={}){
  const d=projection(state,ctx,wallet),due=raidDue(d),B=baseB(d);
  const odds=due?autoCalc(d,due.c,due.k,pick):null;
  let briefing=null;
  if(due){
    const {c,k}=due,info=raidInfo(c,k),scout=raidScout(d,c,k);
    const showPlan=scout.on||facOn(d,'tower')>0;
    const cc=consCost(d,odds.cons,B);
    briefing={info,twist:raidTwistInfo(c,k),scout,showPlan,
      plan:showPlan?info.plan.map(id=>({id,name:RAID_CHUNK_NAME[id]||id})):null,
      cons:odds.cons,consCost:cc,
      autoCost:{coin:autoCost(d,B)+cc.coin,parts:cc.parts},
      hireCost:{coin:hireCost(d,k,B),parts:0}};
  }
  return deepFreeze(copy({due,next:raidNext(d),base:B,guardReady:guardReady(d),guardCap:guardCap(d),unitSlots:unitSlots(d),
    guard:copy(state.guard),auto: autoOpen(d),hire:hireOpen(d),facilitySlots:facSlots(d),facilityCount:facCount(d),
    facilities:FACS.map(f=>({id:f.id,level:facLv(d,f.id),unlocked:facUnlocked(d,f.id),scarred:scarred(d,f.id),cost:facCost(d,f.id)})),
    layout:getDefenseLayout(d),repair:needRepair(d)?{cost:repairCost(d),scar:d.fort.scar[0]??'',sleep:d.fort.sleep}:null,
    blueprintCount:BLUEPRINTS.filter(b=>wallet.balance(blueprintId(b.id))===1).length,
    odds,briefing}));
}
export function defenseLaunchFacts(state,ctx,wallet,{c,k,pick={},fix=false}){
  const d=projection(state,ctx,wallet);
  if(!positive(c)||!positive(k)||k>12||!guardOn(d)||(!fix&&!validAlert(d,{c,k}))||(fix&&!needRepair(d)))return reject('STALE');
  if(fix){
    const target=repairRun(d);
    if(c!==target.c||k!==target.k)return reject('STALE');
    return deepFreeze({ok:true,garrison:{...guardReady(d),c,k,fix:1},cons:{},cost:{coin:0,parts:0},
      repairTarget:{scar:d.fort.scar[0]??'',sleep:d.fort.sleep}});
  }
  const ro=raidOpts(d,c,k,pick);
  return deepFreeze({ok:true,garrison:{...guardReady(d),...ro.opt,c,k},cons:ro.cons,cost:consCost(d,ro.cons),repairTarget:null});
}
/** Expected version/receipt, draw tape and alarm target belong to A01 admission.
 * Calls with stale target are rejected before producing candidate state.
 * All changes (including fee before possible reward) are applied by M04 as
 * ordered prefix-checked deltas. Reject returns no candidate or events.
 */
export function reduceDefense(state,ctx,cmd,wallet){
  if(!cmd||!ctx?.progress||!ctx.town||!wallet?.plan||!wallet?.balance)return reject('INVALID_INPUT');
  const d=projection(state,ctx,wallet),changes=[],events=[];
  const g=d.guard,id=cmd.id;
  let outcome=null;
  const draws=cmd.rolls??[];
  if(!Array.isArray(draws)||draws.some(x=>!validRoll(x)))return reject('INVALID_ROLLS');
  let cursor=0;
  const rnd=()=>{if(cursor>=draws.length)throw new RangeError('Missing admitted defense roll');return draws[cursor++];};
  const emit=(type,extra={})=>events.push({type,...extra});
  try{
    switch(cmd.type){
    case 'record-settle':
      if(!count(cmd.coins))return reject('INVALID_AMOUNT');
      recordSettle(d,cmd.coins);break;
    case 'sync-defense':
      outcome={changed:syncDefense(d)};break;
    case 'heal-sortie':
      healSortie(d);break;
    case 'take-news':
      outcome=copy(d.raid.news??[]);d.raid.news=[];break;
    case 'recruit':{
      const c=recruitCost(d);if(!c)return blocked();
      cost(changes,c,'guard-recruit');g.n+=c.n;outcome={n:c.n};break;}
    case 'gear':{
      if(!['gun','armor'].includes(id))return reject('INVALID_ID');
      const c=gearCost(d,id);if(!c)return blocked();
      cost(changes,c,'guard-gear');g[id]=c.t;outcome={t:c.t};break;}
    case 'hire-unit':{
      if(!g||!own(CLASS,id)||!classOpen(d,id)||g.units.length>=unitSlots(d))return blocked();
      cost(changes,unitCost(d),'guard-unit');g.uid++;
      g.units.push({id:'u'+g.uid,cls:id,grade:1,lv:1,xp:0,kit:'',hurt:0});break;}
    case 'promote':{
      const u=findUnit(d,cmd.uid),c=promoteCost(d,u);
      if(!c?.ready||!c.bpOk)return blocked();
      cost(changes,c,'guard-promote');u.grade=c.to;u.lv=unitLv(u);outcome={grade:u.grade};break;}
    case 'train':{
      const u=findUnit(d,cmd.uid);if(!u||trainedToday(d)||u.hurt>0||unitMax(u))return blocked();
      const c=trainCost(d,u);cost(changes,c,'guard-train');u.xp+=c.xp;u.lv=unitLv(u);
      g.train=d.town.day??0;outcome={lv:u.lv};break;}
    case 'craft-kit':
      if(!g||!own(KIT,id)||!g.bp[id])return blocked();
      cost(changes,kitCost(d),'guard-kit');credit(changes,kitId(id),1,'guard-kit');break;
    case 'equip-kit':{
      const u=findUnit(d,cmd.uid);if(!u||typeof id!=='string'||(id&&(!own(KIT,id)||!(g.kits[id]>0))))return blocked();
      if(u.kit&&own(KIT,u.kit))credit(changes,kitId(u.kit),1,'unequip-kit');
      if(id)credit(changes,kitId(id),-1,'equip-kit');u.kit=id;break;}
    case 'build-facility':{
      if(!own(FAC,id)||!count(cmd.expectedLv)||cmd.expectedLv!==facLv(d,id))return reject('STALE');
      if(!facUnlocked(d,id)||!guardOn(d)||raidDue(d)||scarred(d,id))return blocked();
      const c=facCost(d,id);
      if(!c||!c.bpOk||(c.lv===1&&!FAC[id].dedicated&&facCount(d)>=facSlots(d)))return blocked();
      cost(changes,c,'facility');d.fort.fac[id]=c.lv;outcome={lv:c.lv};break;}
    case 'repair-pay':
      if(!needRepair(d))return blocked();
      if(cmd.scar!==(d.fort.scar[0]??'')||cmd.sleep!==d.fort.sleep)return reject('STALE');
      cost(changes,repairCost(d),'repair');outcome=repair(d,'run');break;
    case 'prepare-direct':
    case 'direct-cons':{
      if(!validAlert(d,cmd))return reject('STALE');
      const cons=consFix(d,cmd.c,cmd.k,cmd.pick??{});
      if(cmd.type==='direct-cons')cost(changes,consCost(d,cons),'raid-direct-cons');
      outcome={cons};break;}
    case 'auto':
    case 'hire':{
      syncRaid(d);
      if(!validAlert(d,cmd))return reject('STALE');
      const {c,k}=cmd,L=raidL(k),B=baseB(d),isAuto=cmd.type==='auto';
      if(isAuto?!autoOpen(d):!hireOpen(d))return blocked();
      const calc=isAuto?autoCalc(d,c,k,cmd.pick??{}):null;
      const cc=isAuto?consCost(d,calc.cons,B):{coin:0,parts:0};
      cost(changes,{coin:(isAuto?autoCost(d,B):hireCost(d,k,B))+cc.coin,parts:cc.parts},'raid-'+cmd.type);
      // Reject before asking for an RNG outcome; costs are not published yet.
      const affordable=payPlan(wallet,changes);if(!affordable.ok)return reject(affordable.error.code);
      const won=!isAuto||rnd()<calc.p;
      outcome={won,c,k,...(isAuto?{R:calc.R,p:calc.p,cons:calc.cons}:{})};
      if(won){
        const rw=sideReward(d,c,k,cmd.type,B);reward(changes,rw,'raid-'+cmd.type);
        xp(d,rw.xp);d.raid.woke+=rw.woke;Object.assign(outcome,rw,{open:opens(d,k)});d.raid.done[L]=cmd.type;
      }else{outcome.loss=applyLoss(d,c,k,calc.R,rnd);d.raid.done[L]='lost';}
      emit('DefenseResolved',{how:cmd.type,...outcome});break;}
    case 'terminal':{
      const f=cmd.facts;
      if(!f||!['defense','repair'].includes(f.kind)||typeof f.runId!=='string'||!f.runId||
        typeof cmd.receipt!=='boolean'||!['won','lost'].includes(f.outcome)||
        !!f.fix!==(f.kind==='repair')||!positive(f.cycle)||!positive(f.k)||f.k>12||
        !Array.isArray(f.facilities)||f.facilities.some((x,i)=>x.index!==i||!['town','run-only'].includes(x.scope)))
        return reject('INVALID_RESULT');
      if(cmd.receipt)return deepFreeze({ok:true,already:true,changes:[],events:[]});
      const won=f.outcome==='won',c=f.cycle,k=f.k,L=raidL(k);
      if(f.fix){
        if(won){
          if(!needRepair(d)||cmd.scar!==(d.fort.scar[0]??'')||cmd.sleep!==d.fort.sleep)return reject('STALE');
          outcome=repair(d,'run');
        }
      }else{
        if(!validAlert(d,{c,k}))return reject('STALE');
        if(won){
          if(!cmd.rec||['p','a','f'].some(key=>cmd.rec[key]!==undefined&&cmd.rec[key]!==1))return reject('INVALID_RECORD');
          syncRaid(d);
          const rw=raidReward(d,c,k);reward(changes,rw,'raid-direct');
          let bp='';
          if(rw.bp==='chance'){
            if(rnd()<GUARD.reward.bpAgain){
              const left=BLUEPRINTS.filter(b=>!d.guard.bp[b.id]);bp=left[Math.min(left.length-1,Math.floor(rnd()*left.length))].id;
            }
          }else if(rw.bp)bp=rw.bp;
          if(bp)credit(changes,blueprintId(bp),1,'raid-direct-blueprint');
          xp(d,rw.xp);d.raid.woke+=rw.woke;
          const open=opens(d,k),was=d.raid.rec[L]??{},got={};
          for(const key of ['p','a','f'])if(cmd.rec[key]&&!was[key])got[key]=1;
          if(Object.keys(got).length)d.raid.rec[L]={...was,...got};
          d.raid.done[L]='direct';outcome={...rw,bp,open,rec:got};
        }else outcome=loseRaid(d,hurtLess(d));
        // Direct defeat injures; neither victory nor defeat converts G03
        // BROKEN town/run-only rows into permanent scar. S04 policy preserved.
        emit('DefenseVillageResult',{runId:f.runId,won,lead:cmd.lead??''});
      }
      emit('DefenseTerminal',{runId:f.runId,won,fix:f.fix,c,k,result:copy(outcome),facilities:copy(f.facilities)});
      break;}
    default:return reject('UNKNOWN_COMMAND');
    }
  }catch(e){if(e instanceof RangeError&&e.message==='Missing admitted defense roll')return reject('MISSING_ROLL');throw e;}
  const money=payPlan(wallet,changes);
  if(!money.ok)return reject(money.error.code);
  const defense=snapshot(d);
  emit('DefenseChanged',{command:cmd.type});
  return deepFreeze(copy({ok:true,defense,wallet:money.state,changes,events:[...events,...money.events],outcome,drawsUsed:cursor}));
}
