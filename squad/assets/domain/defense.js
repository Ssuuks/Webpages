// AR-I-M03: permanent defense owner. Legacy policy queries are reused over a
// detached read projection; Wallet owns ALL balances and blueprint knowledge.
// No writer, no receipt journal, no battle simulation, no implicit RNG.
import {GUARD,classReward,openClass,BLUEPRINTS,raidDue,guardOn,unitSlots,
  baseB,raidReward,owedBlueprints,syncRaid,recordSettle,raidFall,lossFolk,goneFolk,rescueCost} from '../guard.js';
import {FAC,facLv,facCost,facUnlocked,squadCost,autoOpen,autoCalc,autoCost,sideReward,syncDefense} from '../defense.js';
import {raidL} from '../core.js';
import {WALLET_IDS as W,blueprintId} from '../catalog/wallet-data.js';
import {deepFreeze} from './roster.js';
import {count,positive,reject} from './progress.js';

const copy=structuredClone;
const own=(o,k)=>Object.hasOwn(o,k);
const validRoll=x=>Number.isFinite(x)&&x>=0&&x<1;
/** 방어전 · 수비대 · 방어시설 기록의 처음 값을 만든다. */
export function createDefense(){
  return deepFreeze({guard:null,raid:{c:1,done:{},rec:{},coin:[],woke:0},fort:{fac:{}}});
}
/** Read adapter for shared existing policy. No balances copied into owner state.
 * ctx.progress = M01 owner snapshot, ctx.town and ctx.quest = M05 facts,
 * ctx.present = joined member IDs not away on dispatch (M02 + M05; set-lead only).
 * wallet.balance/plan are M04 ports over the same current snapshot.
 */
function projection(state,ctx,wallet){
  const d={...copy(ctx.progress),town:copy(ctx.town),quest:copy(ctx.quest??{}),...copy(state)};
  guardStock(d.guard,wallet);
  return d;
}
/** guard.bp read field, derived from M04 balances (never stored in M03).
 * Shared by this owner's policy projection and the A01 product read view. Mutates the detached copy. */
export function guardStock(guard,wallet){
  if(!guard)return guard;
  guard.bp=Object.fromEntries(BLUEPRINTS.filter(b=>wallet.balance(blueprintId(b.id))===1).map(b=>[b.id,1]));
  return guard;
}
function snapshot(d){
  const next={guard:d.guard,raid:d.raid,fort:d.fort};
  if(next.guard)delete next.guard.bp;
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
/* 막은 밤의 설계도(직접 · 자동 같다): 처음이면 그 밤의 것, 이미 있으면 확률로 아직 없는 것 하나 */
function drawBlueprint(d,bp,rnd){
  if(bp!=='chance')return bp;
  if(rnd()>=GUARD.reward.bpAgain)return '';
  const left=BLUEPRINTS.filter(b=>!d.guard.bp[b.id]);
  return left[Math.min(left.length-1,Math.floor(rnd()*left.length))].id;
}
function opens(d,k){
  const ids=classReward(d,k).map(x=>x.id);
  for(const id of ids)openClass(d,id);
  return ids;
}
const validAlert=(d,cmd)=>{const a=raidDue(d);return a&&a.c===cmd.c&&a.k===cmd.k;};
const blocked=()=>reject('BLOCKED');
/* 진 방어 하나를 적는다. 앞의 실패는 덮어써 쌓이지 않고, n이 달라져 옛 화면의 '피해 감수'는 STALE이 된다. */
function fell(d,how,c,k,at={}){
  const f={c,k,n:(raidFall(d)?.n??0)+1,how,...at};
  return d.raid.fall={...f,gone:lossFolk(d,f)};
}
/* 막으면 앞서 끌려간 사람도 행렬에서 함께 돌아온다. */
function comeBack(d){const n=goneFolk(d);delete d.raid.gone;delete d.raid.fall;return n;}
function payPlan(wallet,changes){return wallet.plan(changes.map(({id,delta})=>({id,delta})));}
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
      outcome={changed:syncDefense(d)};
      // 자동 방어가 설계도를 주지 않던 때에 막은 밤의 것을 채운다(가진 뒤에는 더 주지 않는다)
      for(const bp of owedBlueprints(d)){credit(changes,blueprintId(bp),1,'raid-blueprint');outcome.changed=true;}
      break;
    case 'promote':{
      const u=findUnit(d,cmd.uid);
      if(!u||cmd.expectedGrade!==u.grade)return reject('STALE');
      const c=squadCost(d,u);if(!c?.bpOk)return blocked();
      cost(changes,c,'guard-promote');u.grade=c.lv;outcome={grade:u.grade};break;}
    case 'set-team':{
      const ids=cmd.uids;
      if(!g||!Array.isArray(ids)||new Set(ids).size!==ids.length||!ids.every(x=>findUnit(d,x))||ids.length>unitSlots(d))return blocked();
      for(const u of g.units)u.out=ids.includes(u.id);
      outcome={n:ids.length};break;}
    case 'set-lead':{
      if(!g||typeof id!=='string'||!ctx.present?.includes(id))return blocked();
      g.lead=id;outcome={lead:id};break;}
    case 'accept-loss':{
      const f=raidFall(d);
      if(!f||f.c!==cmd.c||f.k!==cmd.k||f.n!==cmd.n)return reject('STALE');
      const {c,k,gone}=f;
      d.raid.gone=goneFolk(d)+gone;d.raid.done[raidL(k)]='lost';delete d.raid.fall;
      outcome={c,k,gone};
      emit('DefenseVillageResult',{runId:`accept:${c}:${k}`,won:false,lead:''});
      emit('DefenseResolved',{how:'lost',won:false,...outcome});break;}
    case 'rescue-folk':{
      const n=goneFolk(d);
      if(!n||cmd.expected!==n)return reject('STALE');
      const coin=rescueCost(d);
      cost(changes,{coin},'raid-rescue');delete d.raid.gone;outcome={n,coin};
      emit('FolkRescued',outcome);break;}
    case 'build-facility':{
      if(!own(FAC,id)||!count(cmd.expectedLv)||cmd.expectedLv!==facLv(d,id))return reject('STALE');
      if(!facUnlocked(d,id)||!guardOn(d))return blocked();
      const c=facCost(d,id);
      if(!c?.bpOk)return blocked();
      cost(changes,c,'facility');d.fort.fac[id]=c.lv;outcome={lv:c.lv};break;}
    case 'auto':{
      syncRaid(d);
      if(!validAlert(d,cmd))return reject('STALE');
      const {c,k}=cmd,L=raidL(k),B=baseB(d);
      if(!autoOpen(d))return blocked();
      const calc=autoCalc(d,c,k);
      cost(changes,{coin:autoCost(d,B)},'raid-auto');
      // Reject before asking for an RNG outcome; costs are not published yet.
      const affordable=payPlan(wallet,changes);if(!affordable.ok)return reject(affordable.error.code);
      const won=rnd()<calc.p;
      outcome={won,c,k,R:calc.R,p:calc.p};
      if(won){
        const rw=sideReward(d,c,k,'auto',B),bp=drawBlueprint(d,raidReward(d,c,k,B).bp,rnd);reward(changes,rw,'raid-auto');
        if(bp)credit(changes,blueprintId(bp),1,'raid-blueprint');
        d.raid.woke+=rw.woke;Object.assign(outcome,rw,{bp,open:opens(d,k),back:comeBack(d)});d.raid.done[L]='auto';
      }else outcome.fall=fell(d,'auto',c,k);   // 지면 경보가 남는다 — 다시 막거나 피해를 감수한다
      emit('DefenseResolved',{how:'auto',...outcome});break;}
    case 'terminal':{
      const f=cmd.facts;
      if(!f||f.kind!=='defense'||typeof f.runId!=='string'||!f.runId||
        typeof cmd.receipt!=='boolean'||!['won','lost'].includes(f.outcome)||
        !positive(f.cycle)||!positive(f.k)||f.k>12||
        [f.breach,f.breachLimit].some(x=>x!==undefined&&!count(x))||
        !Array.isArray(f.facilities)||f.facilities.some((x,i)=>x.index!==i||!['town','run-only'].includes(x.scope)))
        return reject('INVALID_RESULT');
      if(cmd.receipt)return deepFreeze({ok:true,already:true,changes:[],events:[]});
      const won=f.outcome==='won',c=f.cycle,k=f.k,L=raidL(k);
      if(!validAlert(d,{c,k}))return reject('STALE');
      if(won){
        if(!cmd.rec||['p','a','f'].some(key=>cmd.rec[key]!==undefined&&cmd.rec[key]!==1))return reject('INVALID_RECORD');
        syncRaid(d);
        const rw=raidReward(d,c,k);reward(changes,rw,'raid-direct');
        const bp=drawBlueprint(d,rw.bp,rnd);
        if(bp)credit(changes,blueprintId(bp),1,'raid-blueprint');
        d.raid.woke+=rw.woke;
        const open=opens(d,k),was=d.raid.rec[L]??{},got={};
        for(const key of ['p','a','f'])if(cmd.rec[key]&&!was[key])got[key]=1;
        if(Object.keys(got).length)d.raid.rec[L]={...was,...got};
        d.raid.done[L]='direct';outcome={...rw,bp,open,rec:got,back:comeBack(d)};
      }else outcome={fall:fell(d,'direct',c,k,{breach:f.breach??0,limit:f.breachLimit??0})};   // 져도 수비대 · 시설은 줄지 않는다. 판 안에서 부서진 시설은 다음 판에 멀쩡하다
      emit('DefenseVillageResult',{runId:f.runId,won,lead:cmd.lead??''});
      emit('DefenseTerminal',{runId:f.runId,won,c,k,result:copy(outcome),facilities:copy(f.facilities)});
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
