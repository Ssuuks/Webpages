/* 10-E4 / D4 — controlled same-save recovery exploration.
   node squad/tools/recovery.mjs --seeds 8
   Conditional first success/failure uses boundary RNG, not an estimate of first-win frequency.
   Campaign progress between alarms is an explicit controlled intervention (five successful
   sorties, no earnings/spending or village rewards); it is not a simulated full campaign.
   Direct/free-repair combat is actually played by the existing bot in this tool.
   No game rules or save schema are changed. */
import { pathToFileURL } from 'node:url';
import { C, S, makeBot, play, parOf, starsOf } from './benchlib.mjs';
import * as G from '../assets/guard.js';
import * as D from '../assets/defense.js';
import * as Q from '../assets/quest.js';
import { bumpDay } from '../assets/town.js';

const clone = d => structuredClone(d);
const starsBefore = L => Object.fromEntries(Array.from({length:L-1},(_,i)=>[i+1,2]));
export function fixture(cycle=1, strength='weak', funds=10) {
  const d=S.defaults(), L=35;
  d.maxL=cycle===1?L:61; d.cur=cycle===1?L:60;
  d.stars=starsBefore(d.maxL); d.cycle=cycle;
  if(cycle===2) d.cyc[2]={maxL:L,cur:L,stars:starsBefore(L),best:{},fails:{}};
  d.guard=G.formGuard(cycle,7);
  d.raid.c=cycle;
  d.raid.done=Object.fromEntries(Array.from({length:6},(_,i)=>[5*(i+1),'direct']));
  d.fort.fac={tower:1,barricade:1}; d.fort.gift=1;
  if(strength==='weak'){
    d.guard.n=Math.max(1,Math.floor(d.guard.n*0.55));
    d.guard.units=d.guard.units.filter(u=>u.cls!=='engineer');
  }
  d.coins=funds*G.baseB(d); d.parts=funds===0?0:20;
  D.syncDefense(d);
  return d;
}
export function status(d, c=G.raidCycle(d), k=G.raidTop(d,c)) {
  const B=G.baseB(d), a=D.autoCalc(d,c,k,{});
  return {c,k,B,coins:d.coins,parts:d.parts,R:a.R,p:a.p,autoOpen:D.autoOpen(d),
    hireOpen:D.hireOpen(d),due:G.raidDue(d),scar:d.fort.scar.slice(),mark:(d.fort.mark||[]).slice(),
    sleep:d.fort.sleep,hurt:G.hurtN(d),heal:d.guard.heal||0,
    units:d.guard.units.map(u=>({id:u.id,hurt:u.hurt||0})),ready:G.guardReady(d).n,
    needRepair:D.needRepair(d),boardShut:Q.boardShut(d,{cycle:c,L:5*k,prevStars:0})};
}
const delta=(a,b)=>({coin:b.coins-a.coins,coinB:(b.coins-a.coins)/a.B,parts:b.parts-a.parts});
export function firstAuto(base, win) {
  const d=clone(base), before=status(d);
  const result=D.autoDefend(d,{},()=>win?0:0.999999);
  const after=status(d);
  return {d,report:{before,result,after,delta:delta(before,after)}};
}
function fight(d, r, seed, fix=false) {
  const opt={...G.guardReady(d),...(fix?{}:D.raidOpts(d,r.c,r.k,{}).opt),k:r.k,c:r.c,
    lead:d.deck?.lead?{id:d.deck.lead}:null,...(fix?{fix:1}:{})};
  const lv=C.buildRaid(r.k,r.c,fix?{fix:true}:{});
  const s=C.newRaid(opt), initial=s.squad.n;
  const rec=play(lv,makeBot('sloppy0.1',seed),{},{state:s,keep:true});
  let settled=null;
  if(s.phase==='won') settled=fix?D.repair(d,'run'):G.winRaid(d,r.c,r.k,G.raidRecord(s,initial),()=>0.5);
  else if(s.phase==='lost'&&!fix) settled=G.loseRaid(d,D.hurtLess(d));
  return {won:s.phase==='won',terminal:s.phase,seconds:rec.t,cause:rec.cause,settled};
}
export function recovery(base,seed) {
  const d=clone(base), before=status(d), attempts=[];
  // Match fortview: no loss/charge on failed free repair, no fictitious completion.
  for(let i=0;i<6&&D.needRepair(d);i++){
    const r=D.repairRun(d);
    attempts.push(fight(d,r,C.hash('repair',seed,i)>>>0,true));
  }
  const after=status(d);
  return {before,attempts,after,delta:delta(before,after),remaining:D.needRepair(d),
    totalSeconds:attempts.reduce((s,x)=>s+x.seconds,0)};
}
export function paidRecovery(base) {
  const d=clone(base),before=status(d),attempts=[];
  for(let i=0;i<6&&D.needRepair(d);i++){
    const r=D.repair(d,'pay');attempts.push(r);if(!r.ok)break;
  }
  const after=status(d);return {before,attempts,after,delta:delta(before,after)};
}
function nextAlarm(d) {
  const c=G.raidCycle(d), k=G.raidTop(d,c);
  if(k>=12||G.raidDue(d))return false;
  const p=c===1?d:d.cyc[c];
  for(let i=0;i<5;i++){p.stars[p.maxL]=Math.max(2,p.stars[p.maxL]||0);p.maxL++;p.cur=p.maxL;bumpDay(d);G.healSortie(d);}
  D.syncDefense(d);return true;
}
function direct(base,seed) {
  const d=clone(base),before=status(d),r=G.raidDue(d);
  const result=r?fight(d,r,seed):null,after=status(d);
  return {before,result,after,delta:delta(before,after)};
}
// Actual one-campaign battle at EXPECT upgrades, without pretending to replay DOM/start or full economy.
export function campaignProbe(base, seed) {
  const d=clone(base), c=G.raidCycle(d), p=c===1?d:d.cyc[c], L=p.maxL;
  const E=C.expectAt(L,c), lv=C.prepareLevel(L,c), hero=E.hero?{id:E.hero,lv:E.heroLv}:null;
  const start=C.START_N+2*E.start;
  bumpDay(d); G.healSortie(d);
  const r=play(lv,makeBot('sloppy0.1',seed),{start,fire:E.fire,hero},{keep:true});
  const won=r.s.phase==='won', prevStars=p.stars[L]||0, stars=won?starsOf(parOf(lv,start,E.fire,hero),r.fin,lv):0;
  if(won){p.stars[L]=Math.max(prevStars,stars);p.maxL=Math.max(p.maxL,L+1);p.cur=p.maxL;D.syncDefense(d);}
  const q={mode:'campaign',paid:true,won,cycle:c,L,prevStars,lead:'',s:r.s};
  const shut=Q.boardShut(d,q), completed=Q.judgeQuest(d,q), notes=Q.notes(d);
  const duplicate=Q.judgeQuest(d,{...q,paid:false});
  return {c,L,expectedUpgrades:E,won,terminal:r.s.phase,seconds:r.t,stars,shut,completed,notes,duplicate,after:status(d)};
}
export function explore(base,seed) {
  const initial=status(base), outcomes={};
  for(const win of [true,false]){
    const first=firstAuto(base,win), d=clone(first.d), next=[];
    const rng={rs:C.hash('recovery-auto',seed)>>>0};
    for(let i=0;i<3&&nextAlarm(d);i++){
      const before=status(d), due=G.raidDue(d);
      const result=D.autoDefend(d,{},()=>C.rand(rng));
      const after=status(d);
      next.push({before,result,after,delta:delta(before,after),directAlternative:result.ok?null:direct({...d},C.hash('direct-alt',seed,i)>>>0)});
      if(!result.ok)break;
    }
    const noMoney=clone(first.d);noMoney.coins=0;noMoney.parts=0;
    outcomes[win?'firstWin':'firstLoss']={first:first.report,next,
      paid:paidRecovery(first.d),free:recovery(first.d,seed),freeWithoutFunds:recovery(noMoney,seed),
      paidWithoutFunds:paidRecovery(noMoney),campaign:campaignProbe(first.d,C.hash('recovery-campaign',seed)>>>0)};
  }
  const hire=clone(base), before=status(hire), result=D.hireDefend(hire),after=status(hire);
  return {seed,initial,outcomes,direct:direct(base,C.hash('direct',seed)>>>0),hire:{before,result,after,delta:delta(before,after)}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const i=process.argv.indexOf('--seeds'),N=i<0?8:Number(process.argv[i+1]);
  if(!Number.isInteger(N)||N<1||N>64)throw Error('seeds must be 1..64');
  const runs=[];
  for(const cycle of [1,2])for(const strength of ['weak','reference'])for(let seed=1;seed<=N;seed++){
    runs.push({cycle,strength,...explore(fixture(cycle,strength),seed)});
  }
  const groups=[];
  for(const cycle of [1,2])for(const strength of ['weak','reference'])for(const key of ['firstWin','firstLoss']){
    const rows=runs.filter(r=>r.cycle===cycle&&r.strength===strength).map(r=>r.outcomes[key]);
    const available=rows.filter(r=>r.next[0]?.result.ok);
    groups.push({cycle,strength,key,n:rows.length,firstNextAvailable:available.length,
      firstNextWins:available.filter(r=>r.next[0].result.won).length,
      pBelow30Within3:rows.filter(r=>r.next.some(x=>x.before.p<0.3)).length,
      autoBlocked:rows.filter(r=>r.next.some(x=>!x.result.ok)).length,
      freeRecoverySuccess:rows.filter(r=>!r.free.remaining).length});
  }
  console.log(JSON.stringify({kind:'controlled-exploration',groups,runs},null,2));
}
