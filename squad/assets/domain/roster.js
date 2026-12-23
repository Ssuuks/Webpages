// 동료 · 강화 · 편성 · 호출의 상태와 규칙을 소유한다.
import {c02WorldUnlocks,c02AmmoUnlocked,c02AmmoEvent} from '../c02.js';
import { ValidationError, requireCount, requireUint32 } from '../kernel/contracts.js';
import { createRng, rand, snapshotRng, restoreRng } from '../kernel/rng.js';

import { BASIC_UPGRADE_PRICE, progressOnlyJoin } from '../catalog/roster-legacy-data.js';
import { worldOf, settledBy, ammoUnlockRegion, regionAmmoUnlocked } from '../c1.js';

const coin='currency:coins', parts='currency:parts', pick='currency:pick-signal';
const owns=(o,k)=>Object.hasOwn(o,k);
const plain=x=>x!==null&&typeof x==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
/** 안쪽까지 모두 바꿀 수 없게 얼린다. */
export function deepFreeze(value) {
  if (value && typeof value==='object') { Object.values(value).forEach(deepFreeze); Object.freeze(value); }
  return value;
}
function freeze(x) { return deepFreeze(x); }
const isCount=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0);
const u=x=>{if(Object.is(x,-0))throw new ValidationError('count','signed zero');return requireCount(x);};
const shape=(o,keys)=>plain(o)&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>{
  const d=Object.getOwnPropertyDescriptor(o,k);return d?.enumerable&&owns(d,'value');
});
const mapData=o=>plain(o)&&Reflect.ownKeys(o).every(k=>typeof k==='string'&&
  Object.getOwnPropertyDescriptor(o,k)?.enumerable&&owns(Object.getOwnPropertyDescriptor(o,k),'value'));
const sequence=a=>Array.isArray(a)&&Reflect.ownKeys(a).length===a.length+1&&
  Array.from({length:a.length},(_,i)=>Object.getOwnPropertyDescriptor(a,String(i)))
    .every(x=>x?.enumerable&&owns(x,'value'));
const stable=(x,ns)=>typeof x==='string'&&x.startsWith(ns+':')&&x.length>ns.length+1;
const err=code=>Object.freeze({ok:false,code});
export const rulesOf=c=>c.require('roster-rules','roster-rules:standard').data;
const member=(c,id)=>stable(id,'mate')?c.get('mate',id)?.data:null;
const ordered=c=>[...c.list('mate')].sort((a,b)=>a.data.order-b.data.order);
const callMembers=(c,s)=>ordered(c).filter(x=>!progressOnlyJoin(x.data.joinKind)||owns(s?.members??{},x.id));
function progressJoinOpen(a,f){
  if(a.joinKind==='stars')return f.stars>=a.joinAt;
  if(a.joinKind==='c02-clear')return f.cycle2MaxLevel>a.joinAt;
  if(a.joinKind==='c02-ending')return f.endSeen>=2 && f.cycle2MaxLevel>a.joinAt;
  if(a.joinKind==='c01-c02-perfect')return f.bothStoryCampaignsPerfect===true;
  return f.maxLevel>a.joinAt;
}
const defaultMember=()=>({level:1,star:1,resonance:0});
const upgradeIds=['start','fire','coin'];
const levelSet=()=>({start:0,fire:0,coin:0});
/** 동료 · 강화 · 편성 · 장비의 처음 값을 만든다. */
export function createRoster() {
  return freeze({members:{},upgrades:levelSet(),finals:levelSet(),deck:{lead:null,support:[]},
    ownedSlots:1,gear:{campaign:null,endless:null,gun:null},
    call:{pity:0,packDay:null,packCount:0},firstSignal:{}});
}
export const supportSlotCount=(c,s,f)=>Math.max(s.ownedSlots,c02WorldUnlocks(f.cycle2MaxLevel).slots);
const supportsOpen=f=>f.endedCycles>=1;
const stage=f=>f.endedCycles<1?1:f.endedCycles>=2?4:f.perfectCycle?3:2;
const heroCap=l=>Math.min(5,2+worldOf(l));   // BT-C: 지역마다 +1(roster.heroCap과 같다)
const score=(r,l)=>r.upgCapByLevel[Math.min(r.upgCapByLevel.length,Math.max(1,l))-1];
/** 다음 강화의 코인 가격(레벨과 구간이 오를수록 비싸진다). */
export const upgradePrice=(l,{base,grow,levelsPerBand,bandGain}=BASIC_UPGRADE_PRICE)=>
  Math.round(base*Math.pow(grow,l%levelsPerBand)*(1+bandGain*Math.floor(l/levelsPerBand)));
export const leaderPrice=(c,l)=>{
  const {heroCost,leaderAfterTable:r}=rulesOf(c);
  return l>=heroCost.length?r.perLevel*l+r.base:heroCost[l];
};
export const finalPrice=(c,l)=>{const x=rulesOf(c).fin;return Math.round(x.base*Math.pow(x.grow,l));};
export function growthLimit(c,f,kind) {
  const r=rulesOf(c), n=stage(f), isHero=kind==='lead';
  const max=(isHero?r.stageHero:r.stageUpg)[n-1];
  // 제품 A01은 N01의 영속 완료 여부를 전달한다. 독립 도메인 호출은 레벨 계약을 유지한다.
  if(f.firstSettlementComplete===false || n<=1&&!settledBy(f.maxLevel))return isHero?1:0;
  return n>1?max:Math.min(max,isHero?heroCap(f.maxLevel):score(r,f.maxLevel));
}
export function growthQuery(c,s,f,id) {
  if(upgradeIds.includes(id)) {
    const level=s.upgrades[id], cap=growthLimit(c,f,'upgrade'), final=level>=rulesOf(c).stageUpg.at(-1);
    return freeze({level,cap,final,finalLevel:s.finals[id],price:final?finalPrice(c,s.finals[id]):upgradePrice(level,rulesOf(c).basicUpgradePrice)});
  }
  const m=member(c,id);
  if(!m||!s.members[id])return null;
  const x=s.members[id],r=rulesOf(c), cap=growthLimit(c,f,'lead');
  const advancement=x.star<5?{kind:'star',to:x.star+1,price:r.starCost[x.star-1]}
    :{kind:'resonance',to:x.resonance+1,price:r.resonancePrice.base+r.resonancePrice.perStep*x.resonance};
  return freeze({level:x.level,star:x.star,resonance:x.resonance,cap,leaderPrice:leaderPrice(c,x.level),advancement});
}
export const pityLimit=(c,f)=>{
  const {pity,radioPity:r}=rulesOf(c);
  return pity-(supportsOpen(f)&&f.radioDecor>=r.decorRequired?r.discount:0);
};
export const packLeft=(c,s,f)=>rulesOf(c).packLimit-(s.call.packDay===f.day?s.call.packCount:0);
export function summonOdds(c,s) {
  const defs=callMembers(c,s),total=defs.reduce((n,d)=>n+d.data.weight,0);
  return freeze(Object.fromEntries(defs.map(d=>[d.id,d.data.weight/total])));
}
export function ammoUnlocked(c,id,f,endless=false) {
  const a=stable(id,'roster-ammo')?c.get('roster-ammo',id)?.data:null;
  if (!a) return false;
  const key=id.slice('roster-ammo:'.length);
  if(!endless&&a.endlessOnly&&!(['acid','shock'].includes(key)&&c02AmmoUnlocked(key,f.cycle2MaxLevel)))return false;
  const event=c02AmmoEvent(key);
  return ammoUnlockRegion(key) ? regionAmmoUnlocked(key,f) : event ? !!f.scenesSeen?.includes(event) : f.stars>=a.stars;
}
export function gunUnlocked(c,id,f) {
  const g=stable(id,'roster-gun')?c.get('roster-gun',id)?.data:null;
  return !!g&&f.stars>=g.stars;
}

function walletRead(wallet,id) { return u(wallet.balance(id)); }
function factCheck(f) {
  if (!plain(f)||typeof f.perfectCycle!=='boolean'|| !Array.isArray(f.away)||
    f.away.some(x=>!stable(x,'mate'))) return false;
  if(!['maxLevel','cycle2MaxLevel','endedCycles','stars','day','radioDecor'].every(k=>isCount(f[k])))return false;
  return f.maxLevel>=1;
}
export function rosterFacts(c,s) {
  return freeze(Object.fromEntries(ordered(c).map(({id})=>[id,s.members[id]
    ?{owned:true,...s.members[id]}:{owned:false}])));
}
/** 동료 · 편성 상태가 카탈로그 규칙에 맞는지 본다. */
export function validateRoster(c,s) {
  try { return validRoster(c,s); }
  catch(e) { if(e instanceof ValidationError)return false; throw e; }
}
function validRoster(c,s) {
  if (!shape(s,['members','upgrades','finals','deck','ownedSlots','gear','call','firstSignal'])||
    !mapData(s.members)||(!shape(s.deck,['lead','support'])&&!shape(s.deck,['lead','support','positions']))||
    !shape(s.gear,['campaign','endless','gun'])||!mapData(s.firstSignal)||
    !shape(s.call,['pity','packDay','packCount'])||
    !shape(s.upgrades,upgradeIds)||!shape(s.finals,upgradeIds)) return false;
  if (![1,2,3].includes(s.ownedSlots)||!sequence(s.deck.support)||s.deck.support.length>3||
    new Set(s.deck.support).size!==s.deck.support.length||s.deck.support.includes(s.deck.lead)) return false;
  if(owns(s.deck,'positions')) {
    const positions=s.deck.positions;
    if(!sequence(positions)||positions.length!==s.deck.support.length||
      positions.some((slot,i)=>!isCount(slot)||slot>=s.ownedSlots||(i>0&&slot<=positions[i-1])))return false;
  }
  for(const [id,m] of Object.entries(s.members)) {
    if(!member(c,id)||!shape(m,['level','star','resonance'])||u(m.level)<1||m.level>99||u(m.star)<1||m.star>5) return false;
    u(m.resonance); if(m.star<5&&m.resonance!==0) return false;
  }
  if(s.deck.lead!==null&&(!s.members[s.deck.lead]||!member(c,s.deck.lead)?.lead))return false;
  if(s.deck.support.some(id=>!s.members[id]||!member(c,id)?.support))return false;
  for(const id of upgradeIds){if(u(s.upgrades[id])>rulesOf(c).stageUpg.at(-1)) return false;u(s.finals[id]);}
  for(const [k,ns] of [['campaign','roster-ammo'],['endless','roster-ammo'],['gun','roster-gun']])
    if(s.gear[k]!==null&&(!stable(s.gear[k],ns)||!c.get(ns,s.gear[k])))return false;
  if(s.call.packDay!==null)u(s.call.packDay);
  if(u(s.call.packCount)>rulesOf(c).packLimit||u(s.call.pity)>=rulesOf(c).pity)return false;
  if(Object.entries(s.firstSignal).some(([id,value])=>!s.members[id]||value!==true))return false;
  return true;
}

export const summonTarget=(c,v,s)=>draw(callMembers(c,s),v);
function draw(defs, v) {
  const sum=defs.reduce((n,d)=>n+d.data.weight,0);
  if(!Number.isSafeInteger(sum)||sum<=0||typeof v!=='number'||v<0||v>=1||!Number.isFinite(v))
    throw new RangeError('invalid draw');
  let cursor=Math.floor(v*sum);
  for(const d of defs){ if(cursor<d.data.weight)return d.id; cursor-=d.data.weight; }
  return defs.at(-1).id;
}
function admittedCalls(c,n,available) {
  return Math.min(u(n),Math.floor(available/rulesOf(c).parts));
}
const snapshotOf=(c,state,f,wallet,revision)=>({revision,parts:walletRead(wallet,parts),
  pity:state.call.pity,pityLimit:pityLimit(c,f)});
/** A01 captures the current P01 revision and persistent K01 seed at admission.
 * A failed commit retries the same frozen plan against the same save revision.
 * A01/P01 checks the full token (including epoch/lineage) and cmdId on commit. */
export function prepareSummon(c,state,f,wallet,{cmdId,count,seed,revision}) {
  if(typeof cmdId!=='string'||!cmdId.trim())throw new TypeError('cmdId required');
  if(!validateRoster(c,state)||!factCheck(f)||!supportsOpen(f))throw new ValidationError('summon','unavailable');
  u(revision);
  const expected=snapshotOf(c,state,f,wallet,revision), max=admittedCalls(c,count,expected.parts);
  const cursor=createRng(requireUint32(seed));
  return freeze({type:'summon',cmdId,count,expected,draws:Array.from({length:max},()=>rand(cursor)),
    before:{rs:seed},after:snapshotRng(cursor)});
}
function validTape(command) {
  if(typeof command.cmdId!=='string'||!command.cmdId.trim()||!sequence(command.draws)||
    !isCount(command.count)||!shape(command.before,['rs'])||!shape(command.after,['rs'])||
    !shape(command.expected,['revision','parts','pity','pityLimit'])||!Object.values(command.expected).every(isCount))return false;
  let cursor;
  try { cursor=restoreRng(command.before); }
  catch(e) { if(e instanceof ValidationError)return false;throw e; }
  for(const x of command.draws) if(rand(cursor)!==x)return false;
  return snapshotRng(cursor).rs===command.after.rs;
}

// 전투·정산에는 기존의 밀집 배열을 전달한다. 중간에 빈 칸이 있을 때만 실제 칸 번호를 저장한다.
function supportSlots(deck) {
  const slots=[null,null,null];
  deck.support.forEach((id,i)=>{slots[deck.positions?.[i]??i]=id;});
  return slots;
}
function writeSlots(deck,slots) {
  deck.support=slots.filter(Boolean);
  const positions=slots.flatMap((id,i)=>id?[i]:[]);
  if(positions.some((slot,i)=>slot!==i))deck.positions=positions;
  else delete deck.positions;
}
function removeSupport(deck,id) {
  if(deck.support.includes(id))writeSlots(deck,supportSlots(deck).map(x=>x===id?null:x));
}

const grantSources=Object.freeze({'battle-settlement':'boss',dispatch:'signal','other-approved':'signal'});
function progressOrigin(origin) {
  if(!mapData(origin))return {};
  return {
    ...(typeof origin.runId==='string'&&origin.runId.length>0&&origin.runId.length<=160?{runId:origin.runId}:{}),
    ...(isCount(origin.cycle)&&origin.cycle>0?{cycle:origin.cycle}:{}),
    ...(isCount(origin.L)&&origin.L>0?{L:origin.L}:{}),
  };
}

/** wallet port: {balance(id), plan(changes)} over one immutable M04 snapshot.
 * Both returned states/events are provisional; A01 commits them together via P01.
 */
export function reduceRoster(c,state,f,command,wallet,{revision}={}) {
  if(!validateRoster(c,state)||!factCheck(f)||!mapData(command))return err('INVALID_INPUT');
  const next=structuredClone(state), r=rulesOf(c), changes=[], events=[];
  const add=(id,delta)=>{ if(delta!==0) changes.push({id,delta}); };
  const id=command.id, m=member(c,id), own=next.members[id];
  let outcome=null;
  function join(id,source,origin={}) {
    if(!next.members[id]) {
      next.members[id]=defaultMember();
      events.push({type:'MemberAcquired',id,source,...origin});
      return true;
    }
    return false;
  }
  function credit(id,n,source) {
    // Caller validates each input before reaching the credit path.
    join(id,source);
    add(member(c,id).signal,n);
    const first=!owns(next.firstSignal,id);
    if(first){next.firstSignal[id]=true;events.push({type:'FirstSignal',id,source});}
    return first;
  }
  switch(command.type) {
  case 'join-progress': {
    outcome=[];
    next.ownedSlots=supportSlotCount(c,state,f);
    const origin=progressOrigin(command.origin);
    for(const x of ordered(c)) {
      if(progressJoinOpen(x.data,f)&&join(x.id,'progress',origin))outcome.push(x.id);
    }
    // Legacy paid campaign settlement auto-fills an empty leader choice.
    if(command.autoLead&&!next.deck.lead) {
      // Legacy finish chooses the first owned candidate once; a failed setLead
      // must not try another candidate (e.g. the first one is away).
      const first=ordered(c).find(x=>x.data.lead&&next.members[x.id])?.id;
      if(first&&!f.away.includes(first)) {
        next.deck.lead=first;
        removeSupport(next.deck,first);
      }
    }
    break;
  }
  case 'raise-upgrade': {
    if(!upgradeIds.includes(id))return err('UNKNOWN_UPGRADE');
    const l=next.upgrades[id];
    if(l>=growthLimit(c,f,'upgrade'))return err('AT_CAP');
    add(coin,-upgradePrice(l,r.basicUpgradePrice)); outcome=++next.upgrades[id]; break;
  }
  case 'raise-final': {
    if(!upgradeIds.includes(id))return err('UNKNOWN_UPGRADE');
    if(next.upgrades[id]<r.stageUpg.at(-1))return err('LOCKED');
    const price=finalPrice(c,next.finals[id]);
    if(!Number.isSafeInteger(price))return err('UNPAYABLE');
    add(coin,-price); outcome=++next.finals[id]; break;
  }
  case 'raise-lead': {
    if(!own||!m?.lead)return err('UNOWNED');
    if(own.level>=growthLimit(c,f,'lead'))return err('AT_CAP');
    add(coin,-leaderPrice(c,own.level)); outcome=++own.level; break;
  }
  case 'raise-star': {
    if(!supportsOpen(f))return err('LOCKED');
    if(!own)return err('UNOWNED');
    const a=growthQuery(c,state,f,id).advancement;
    if(!Number.isSafeInteger(a.price))return err('UNPAYABLE');
    add(m.signal,-a.price);
    if(a.kind==='star')own.star=a.to;else own.resonance=a.to;
    outcome={...a,star5:a.kind==='star'&&a.to===5}; break;
  }
  case 'buy-pack': {
    if(!supportsOpen(f))return err('LOCKED');
    if(packLeft(c,state,f)<=0)return err('DAILY_LIMIT');
    add(coin,-r.packCoins);add(parts,r.packParts);
    if(next.call.packDay!==f.day){next.call.packDay=f.day;next.call.packCount=0;}
    outcome=++next.call.packCount; break;
  }
  case 'summon': {
    if(!supportsOpen(f))return err('LOCKED');
    if(!validTape(command))return err('INVALID_DRAW_TAPE');
    const current=snapshotOf(c,state,f,wallet,revision);
    if(Object.keys(current).some(k=>current[k]!==command.expected[k]))return err('STALE_DRAW_PLAN');
    const n=admittedCalls(c,command.count,current.parts);
    if(n===0)return err('INSUFFICIENT');
    if(n!==command.draws.length)return err('STALE_DRAW_PLAN');
    const defs=callMembers(c,state), sig={},first=[],drawn=[];
    let picks=0;
    for(const v of command.draws) {
      const hit=draw(defs,v); add(parts,-r.parts);
      if(credit(hit,r.signal,'call'))first.push(hit);
      sig[hit]=(sig[hit]??0)+r.signal; drawn.push(hit);
      if(++next.call.pity>=pityLimit(c,f)){next.call.pity=0;picks+=r.pick;add(pick,r.pick);}
    }
    outcome={n,sig,pick:picks,first,drawn,cmdId:command.cmdId,after:command.after}; break;
  }
  case 'give-pick': {
    if(!supportsOpen(f))return err('LOCKED');
    if(!m)return err('UNKNOWN_MEMBER');
    if(!own)return err('UNOWNED');
    if(command.count!==undefined&&!isCount(command.count))return err('INVALID_INPUT');
    const have=walletRead(wallet,pick), n=Math.min(have,command.count===undefined?have:u(command.count));
    if(!n)return err('INSUFFICIENT');
    add(pick,-n);outcome={n,first:credit(id,n,'pick')}; break;
  }
  case 'grant-resolved': {
    if(!owns(grantSources,command.source)||!sequence(command.signals)||
      command.signals.some(x=>!mapData(x)||!member(c,x.id)||(progressOnlyJoin(member(c,x.id).joinKind)&&!owns(state.members,x.id))||!isCount(x.count)||x.count===0)||
      !isCount(command.pick??0))return err('INVALID_GRANT');
    outcome={first:[]};
    for(const x of command.signals) if(credit(x.id,x.count,grantSources[command.source]))outcome.first.push(x.id);
    add(pick,command.pick??0);break;
  }
  case 'set-lead':
    if(!m?.lead||!own)return err('UNOWNED');
    if(f.away.includes(id))return err('AWAY');
    next.deck.lead=id;removeSupport(next.deck,id);break;
  case 'set-support': {
    const {slot,previous}=command, slots=supportSlots(next.deck);
    if(!supportsOpen(f))return err('LOCKED');
    const capacity=supportSlotCount(c,state,f);
    if(!isCount(slot)||slot>=capacity)return err('INVALID_SLOT');
    if(slots[slot]!==previous)return err('STALE_SLOT');
    if(id!==null) {
      if(!m?.support||!own)return err('UNOWNED');
      if(next.deck.lead===id)return err('ALREADY_LEADING');
      if(f.away.includes(id))return err('AWAY');
      if(slots.includes(id))return err('ALREADY_SUPPORTING');
    } else if(!previous)return err('INVALID_SLOT');
    next.ownedSlots=capacity;
    slots[slot]=id;
    writeSlots(next.deck,slots);
    break;
  }
  case 'toggle-support': {
    if(!m?.support||!own)return err('UNOWNED');
    if(next.deck.lead===id)return err('ALREADY_LEADING');
    if(next.deck.support.includes(id)){removeSupport(next.deck,id);break;}
    if(!supportsOpen(f))return err('LOCKED');
    if(f.away.includes(id))return err('AWAY');
    if(next.deck.support.length>=supportSlotCount(c,state,f))return err('FULL');
    const slots=supportSlots(next.deck);
    slots[slots.indexOf(null)]=id;
    writeSlots(next.deck,slots);
    break;
  }
  case 'buy-slot': {
    if(!supportsOpen(f))return err('LOCKED');
    const slots=supportSlotCount(c,state,f);
    if(slots>=r.slotCost.length)return err('FULL');
    add(coin,-r.slotCost[slots]);outcome=next.ownedSlots=slots+1;break;
  }
  case 'set-ammo': {
    if(!['campaign','endless'].includes(command.mode))return err('INVALID_MODE');
    if(id!==null&&!ammoUnlocked(c,id,f,command.mode==='endless'))return err('LOCKED');
    if(command.mode==='endless'&&!supportsOpen(f))return err('LOCKED');
    next.gear[command.mode]=id;break;
  }
  case 'set-gun':
    if(!gunUnlocked(c,id,f))return err('LOCKED');
    next.gear.gun=id;break;
  default:return err('UNKNOWN_COMMAND');
  }
  if(!validateRoster(c,next))return err('INVALID_RESULT');
  const money=wallet.plan(changes);
  if(!money.ok)return err(money.error.code);
  return freeze({ok:true,roster:next,wallet:money.state,changes,events:[...events,...money.events],outcome:structuredClone(outcome)});
}
