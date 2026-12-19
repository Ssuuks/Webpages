// AR-I-M01: immutable terminal facts -> ordered owner commands.
// No storage/writer, no run-local mutation. A01 must execute the entire plan
// under the same admitted revision/receipt; events are NOT published here.
import {CARD,MILESTONE,starsFor,coinsFor,endlessCoins} from '../core.js';
import {campaignParts,bossSig,lapPick,KING_EVERY} from '../mates.js';
import {CALL,MATES,AMMO,AMMO_IDS2,GUNS,GUN_IDS} from '../roster.js';
import {ammoUnlockRegion} from '../c1.js';
import {ammoOpenOf,chapterUnlocks,endedCycles,endlessUnlocks,totalStars,allStars,cycLevels} from '../store.js';
import {WALLET_IDS as W} from '../catalog/wallet-data.js';
import {deepFreeze} from './roster.js';
import {editCycle,levelValid,count,positive,reject,progressFacts} from './progress.js';

const clone=structuredClone;
const validRun=f=>f&&typeof f.runId==='string'&&f.runId.length>0&&['won','lost','aborted'].includes(f.outcome);
const validTroops=t=>t&&count(t.end)&&count(t.peak)&&t.peak>=t.end;
const numeric=x=>Number.isFinite(x)&&x>=0;
const duplicate=f=>deepFreeze({ok:true,already:true,runId:f.runId,steps:[],events:[]});
const add=(steps,id,delta,reason,meta={})=>{
  if(!count(delta))throw new RangeError('Non-integer or overflowing settlement amount: '+reason);
  if(delta)steps.push({owner:'M04',command:{type:'wallet.change',changes:[{id,delta}]},reason,meta});
};
const step=(steps,owner,command)=>steps.push({owner,command});
const event=(events,type,f,extra={})=>events.push({type,runId:f.runId,...extra});
const member=id=>typeof id==='string'&&Object.hasOwn(MATES,id);
const stable=id=>'mate:'+id;
const validDeck=deck=>Array.isArray(deck)&&deck.every(member)&&new Set(deck).size===deck.length;
function addStats(p,f,activity,bosses,win){
  p.stats.kills+=f.kills;
  p.stats.maxN=Math.max(p.stats.maxN,f.troops.peak);
  p.stats.bossKills+=bosses;
  p.stats.wins+=win?1:0;
  for(const k of ['spGot','heroUses','spUp','flips'])p.stats[k]+=activity[k];
  if(!Object.values(p.stats).every(count))throw new RangeError('Progress stats overflow');
}
const validActivity=a=>a&&['spGot','heroUses','spUp','flips'].every(k=>count(a[k]));
function finish(f,p,steps,events,result){
  return deepFreeze(clone({ok:true,already:false,runId:f.runId,source:f.kind,
    progress:p,steps,events,result}));
}
function applyProgress(steps,next){step(steps,'M01',{type:'replace-progress',progress:clone(next)});}

/** Context from admitted run + current owner snapshots (not mutable UI).
 * par/support/deck/launch facts from checkpoint; coinPct and joyPct from
 * current M02/M05 facts. activity is the canonical legacy view projection
 * (BR activity + hero uses), supplied by A01 for campaign AND endless.
 * receipt: bool derived from P01 by runId, revision protected by A01.
 */
export function planCampaignSettlement(progress,f,ctx){
  if(!validRun(f)||!['campaign','learning','patrol'].includes(f.kind)||!ctx||typeof ctx.receipt!=='boolean')return reject('INVALID_RESULT');
  if(ctx.receipt)return duplicate(f);
  const c=f.cycle,L=f.level;
  if(!levelValid(progress,c,L))return reject('LOCKED_LEVEL');
  const p=clone(progress),P=editCycle(p,c),prevStars=P.stars[L]??0,steps=[],events=[];
  if(f.outcome==='aborted'){
    if(typeof ctx.restartCounts!=='boolean')return reject('MISSING_RESTART_FACT');
    if(ctx.restartCounts){P.fails[L]=(P.fails[L]??0)+1;if(!count(P.fails[L]))return reject('OVERFLOW');}
    applyProgress(steps,p);
    event(events,'RunAbandoned',f,{cycle:c,L,countedFailure:ctx.restartCounts});
    return finish(f,p,steps,events,{paid:true,coins:0,parts:0,stars:0,prevStars});
  }
  if(!validTroops(f.troops)||!count(f.kills)||!count(f.crateCoins)||!count(f.specials)||
    !numeric(ctx.par)||typeof ctx.support!=='boolean'||!numeric(ctx.coinPct)||!numeric(ctx.joyPct)||
    !numeric(ctx.coinMultiplier)||ctx.coinMultiplier<1||!validActivity(ctx.activity)||
    !validDeck(ctx.deck)||!(ctx.runLead===null||ctx.runLead===ctx.deck[0]&&typeof ctx.runLead==='string')||typeof ctx.anyInput!=='boolean')return reject('INVALID_TERMS');
  const won=f.outcome==='won',lv={L,cycle:c,tag:f.tag};
  const stars=won?(ctx.support?1:starsFor(ctx.par,f.troops.end,true,lv)):0;
  const parts=campaignParts({paid:true,won,cycle:c,L,prevStars});
  const newStars=Math.max(0,stars-prevStars);
  const base=coinsFor(lv,{stats:{kills:f.kills,coins:f.crateCoins},squad:{sp:{length:f.specials}}},won,stars,ctx.coinPct)*ctx.coinMultiplier+20*newStars;
  const joy=Math.max(0,Math.round(base*ctx.joyPct/100));
  if(!count(base)||!count(joy)||!count(base+joy))return reject('INVALID_COIN_AMOUNT');
  add(steps,W.parts,parts,'campaign-king-first',{cycle:c,L,runId:f.runId});
  add(steps,W.coins,base,'campaign',{cycle:c,L,runId:f.runId});
  step(steps,'M03',{type:'record-settle',coins:base});
  add(steps,W.coins,joy,'campaign-joy',{cycle:c,L,runId:f.runId});
  if(won){
    P.stars[L]=Math.max(prevStars,stars);P.best[L]=Math.max(P.best[L]??0,f.troops.end);
    P.maxL=Math.max(P.maxL,L+1);P.cur=Math.max(P.cur,Math.min(cycLevels(c),L+1));P.fails[L]=0;
    if(!prevStars&&c<=2&&!P.roll[L])P.roll[L]=member(ctx.currentLead)?ctx.currentLead:'mungchi';
    p.cycle=Math.max(p.cycle,c);
  }else{P.fails[L]=(P.fails[L]??0)+1;if(!count(P.fails[L]))return reject('OVERFLOW');}
  addStats(p,f,ctx.activity,won?1:0,won);
  const seen=p.ammoSeen,starsNow=totalStars(p),chapterAmmo=chapterUnlocks(p).ammo;
  const newAmmo=AMMO_IDS2.filter(id=>ammoUnlockRegion(id)
    ?!ammoOpenOf(progress,id)&&ammoOpenOf(p,id)
    :AMMO[id].stars>seen&&starsNow>=AMMO[id].stars&&!chapterAmmo.includes(id));
  const newGun=GUN_IDS.filter(id=>GUNS[id].stars>0&&GUNS[id].stars>seen&&starsNow>=GUNS[id].stars);
  p.ammoSeen=Math.max(seen,starsNow);
  if(ctx.anyInput&&L===1)p.moved=true;
  applyProgress(steps,p);
  step(steps,'M02',{type:'join-progress',origin:{runId:f.runId,cycle:c,L},autoLead:false});
  step(steps,'M03',{type:'sync-defense'});
  const result={paid:true,won,cycle:c,L,stars,prevStars,newStars,firstClear:won&&!prevStars,
    coins:base+joy,baseCoins:base,joyCoins:joy,parts,newAmmo,newGun,perfectNew:!allStars(progress)&&allStars(p)};
  step(steps,'M05',{type:'campaign-finished',...result,runId:f.runId,deck:ctx.deck.map(stable),lead:ctx.runLead?stable(ctx.runLead):null,supports:ctx.deck.slice(ctx.runLead?1:0).map(stable),facts:clone(f),questFacts:clone(f.questFacts??ctx.questFacts??null)});
  step(steps,'M02',{type:'join-progress',origin:{runId:f.runId,cycle:c,L},autoLead:true});
  event(events,'RunEnded',f,{...result,facts:clone(f)});
  event(events,'ProgressChanged',f,{facts:progressFacts(p)});
  return finish(f,p,steps,events,result);
}

function ledgerValid(f){
  if(!Array.isArray(f.ledger)||!count(f.bosses)||f.bosses!==f.ledger.length||!positive(f.segment)||
    f.segment<f.bosses||f.segment>f.bosses+1||!count(f.bank)||!count(f.parts)||!count(f.baseBossCoins)||!count(f.kings))return false;
  let bank=0,parts=0,base=0,kings=0;
  for(let i=0;i<f.ledger.length;i++){
    const x=f.ledger[i],n=i+1;
    if(!x||x.runId!==f.runId||x.id!==f.runId+':boss:'+n||x.segment!==n||
      ![x.coin,x.parts,x.bonus,x.trimCoin,x.bankDelta].every(count)||
      x.bankDelta!==x.coin+x.bonus+x.trimCoin)return false;
    bank+=x.bankDelta;parts+=x.parts;base+=x.coin;kings+=x.grade==='super'?1:0;
  }
  return count(bank)&&count(parts)&&count(base)&&bank===f.bank&&parts===f.parts&&base===f.baseBossCoins&&kings===f.kings;
}
/** G02 terminal ledger is the sole source of boss coin/part awards.
 * settlementSeconds is the actual durable legacy settlement clock, not
 * necessarily terminalClock. A01 must fix it for retries. bld is admitted
 * build eligibility (legacy bldOf), not inferred from final relic list.
 */
export function planEndlessSettlement(progress,f,ctx){
  if(!validRun(f)||f.kind!=='endless'||!ctx||typeof ctx.receipt!=='boolean')return reject('INVALID_RESULT');
  if(ctx.receipt)return duplicate(f);
  if(!ledgerValid(f)||!validTroops(f.troops)||!count(f.kills)||!count(f.crateCoins)||
    !numeric(f.coinMultiplier)||f.coinMultiplier<1||!numeric(ctx.coinPct)||!numeric(ctx.settlementSeconds)||
    typeof ctx.bld!=='boolean'||typeof ctx.petOpen!=='boolean'||!validActivity(ctx.activity)||
    !f.policy||!count(f.policy.unl)||typeof f.policy.flame!=='boolean'||
    !f.deck||!Array.isArray(f.deck.supports))return reject('INVALID_TERMS');
  const deck=[...(f.deck.hero?[f.deck.hero]:[]),...f.deck.supports.map(x=>x.id)];
  if(!validDeck(deck))return reject('INVALID_DECK');
  const p=clone(progress),rec=p.endless,prev=rec.best,steps=[],events=[];
  const before=endlessUnlocks(progress,CARD.stageMax);
  if(ctx.petOpen)for(const row of f.ledger){
    add(steps,W.parts,row.parts,row.grade==='super'?'endless-king':'endless-boss',{seg:row.segment,runId:f.runId});
    const signals=Object.entries(bossSig(deck,row.segment)).map(([id,n])=>({id:stable(id),count:n}));
    const pick=lapPick(prev,row.segment)-lapPick(prev,row.segment-1);
    if(signals.length||pick)step(steps,'M02',{type:'grant-resolved',source:'battle-settlement',signals,pick});
  }
  let mul=1;
  if(ctx.bld)for(const m of MILESTONE)if(ctx.settlementSeconds>=m.t)mul=m.mul;
  const coins=Math.round(endlessCoins({endless:{bank:f.bank},stats:{kills:f.kills,coins:f.crateCoins}},ctx.coinPct)*f.coinMultiplier*mul);
  if(!count(coins))return reject('INVALID_COIN_AMOUNT');
  add(steps,W.coins,coins,'endless',{runId:f.runId});
  rec.best=Math.max(prev,f.bosses);rec.bestN=Math.max(rec.bestN,f.troops.peak);rec.runs++;
  rec.unl=Math.max(rec.unl,ctx.testUnl?0:f.policy.unl);
  if(!ctx.testRun)rec.rel=Math.max(rec.rel,before.unl>=3?before.relics.length:0);
  if(f.policy.flame&&!ctx.testRun&&!ctx.testFlame)rec.fl=1;
  rec.kings+=Math.floor(f.bosses/KING_EVERY);
  let msEggs=0,msRelics=0;
  const seconds=Math.floor(ctx.settlementSeconds);
  if(ctx.bld){
    rec.bestT=Math.max(rec.bestT,seconds);
    MILESTONE.forEach((m,i)=>{if(ctx.settlementSeconds>=m.t){const k=['m5','m10','m20'][i];if(!rec[k]){msEggs+=m.eggs;msRelics+=m.relics??0;}rec[k]++;}});
    add(steps,W.relicTicket,msRelics,'endless-milestone',{runId:f.runId});
    add(steps,W.parts,CALL.egg*msEggs,'endless-milestone',{runId:f.runId});
  }
  if(!Object.values(rec).every(count))return reject('OVERFLOW');
  addStats(p,f,ctx.activity,f.bosses,false);
  applyProgress(steps,p);
  const after=endlessUnlocks(p,CARD.stageMax);
  const result={paid:true,coins,bosses:f.bosses,record:f.bosses>prev,prev,msMul:mul,msEggs,msRelics,
    bossParts:ctx.petOpen?f.parts:0,prevT:progress.endless.bestT,t:seconds,
    opened:{stages:Array.from({length:Math.max(0,after.unl-before.unl)},(_,i)=>before.unl+i+1),
      relics:after.relics.filter(id=>!before.relics.includes(id)),flame:after.flame&&!before.flame}};
  step(steps,'M05',{type:'endless-finished',...result,runId:f.runId,deck:deck.map(stable),lead:f.deck.hero?stable(f.deck.hero):null,supports:f.deck.supports.map(x=>stable(x.id)),facts:clone(f)});
  event(events,'RunEnded',f,{...result,facts:clone(f)});
  event(events,'ProgressChanged',f,{facts:progressFacts(p)});
  return finish(f,p,steps,events,result);
}
export function planSettlement(progress,f,ctx){
  return f?.kind==='endless'?planEndlessSettlement(progress,f,ctx):planCampaignSettlement(progress,f,ctx);
}

/** First ending gift is awarded when the ending is acknowledged, not at L60
 * result. A01 commits the gift flag and M04 delta atomically as a command. */
export function planEnding(progress,cycle){
  if(!positive(cycle)||cycle>endedCycles(progress))return reject('LOCKED');
  const p=clone(progress),steps=[],events=[];
  const parts=p.firstEndingGift?0:CALL.parts;
  if(parts){add(steps,W.parts,parts,'first-ending',{cycle});p.firstEndingGift=true;}
  p.endSeen=Math.max(p.endSeen,cycle);
  applyProgress(steps,p);
  if(parts)events.push({type:'FirstEndingGift',cycle,parts});
  return deepFreeze({ok:true,progress:p,steps,events,result:{parts,cycle}});
}
