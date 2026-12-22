import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRoster, reduceRoster, prepareSummon, growthLimit, upgradePrice, finalPrice,
  leaderPrice, pityLimit, packLeft, supportSlotCount } from '../../assets/domain/roster.js';
import { projectLoadout, ammoSlotDecision, previewAmmoSwap } from '../../archive/assets/domain/loadout.js';
import { catalog, facts, late, wallet, port } from './fixtures.mjs';

const ORACLE='c8e037a9b3da520f09ee154a573154ffab7cd5df';
if(!process.argv[2])throw new Error('usage: node squad/tests/ar-m02/parity.mjs <clean oracle checkout>');
const root=resolve(process.argv[2]), git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),ORACLE);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const read=name=>import(pathToFileURL(resolve(root,'squad/assets',name+'.js')).href);
const [R,M,S,T,C]=await Promise.all(['roster','mates','store','town','core'].map(read));
const mat=k=>'mate:'+k, sig=k=>'currency:signal:'+k, am=k=>'roster-ammo:'+k, gun=k=>'roster-gun:'+k;
const raw=id=>id?.slice(id.indexOf(':')+1), coin='currency:coins',parts='currency:parts',pick='currency:pick-signal';
const good=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
const doIt=(roster,f,command,w=wallet())=>reduceRoster(catalog,roster,f,command,port(w),{revision:0});
const oldFacts=d=>facts({maxLevel:d.maxL,endedCycles:S.endedCycles(d),perfectCycle:S.allStars(d),
  cycle2MaxLevel:d.cyc[2]?.maxL??0,stars:S.totalStars(d),day:d.town.day,radioDecor:S.placedN(d,'radio')});
const owned=f=>good(doIt(createRoster(),f,{type:'join-progress'})).roster;

// Definitions, data and growth formulas checked against original modules, not a transcription of expected results.
for(const key of R.MATE_IDS) {
  const d=catalog.require('mate',mat(key)).data,p=R.PETS[key],h=R.HEROES[key];
  assert.deepEqual(d.supportChance,p.p);assert.equal(d.supportEffect,p.fx);
  assert.equal(d.skillCd,h.skill.cd); assert.equal(d.skillDuration,h.skill.dur);
  assert.equal(d.joinAt,R.MATES[key].join.L??R.MATES[key].join.n);
  assert.equal(d.joinKind,R.MATES[key].join.type);
  assert.equal(d.weight,1);
}
for(const a of R.AMMO_IDS2) {
  const d=catalog.require('roster-ammo',am(a)).data;
  if(a!=='pierce')assert.equal(d.stars,R.AMMO[a].stars);assert.equal(d.endlessOnly,!!R.AMMO[a].b2);
}
for(const k of R.GUN_IDS)assert.equal(catalog.require('roster-gun',gun(k)).data.stars,R.GUNS[k].stars);
for(let i=0;i<=30;i++)assert.equal(upgradePrice(i),S.upgCost(i));
for(let i=1;i<=20;i++)assert.equal(leaderPrice(catalog,i),R.heroCost(i));
for(let i=0;i<=30;i++)assert.equal(finalPrice(catalog,i),R.finCost(i));

const capFixtures=[];
for(let maxL=1;maxL<=61;maxL++){const d=S.defaults(); d.maxL=maxL;capFixtures.push(d);}
for(const lvl of [1,10,11,20,21,40,41,50,51,61])for(const perfect of [false,true]) {
  const d=S.defaults();d.maxL=116;d.cyc[2]={maxL:lvl,stars:{}};
  if(perfect) d.stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]));
  capFixtures.push(d);
}
for(const d of capFixtures) {
  const f=oldFacts(d);
  assert.deepEqual(good(doIt(createRoster(),f,{type:'join-progress'})).outcome,M.joinByProgress(d).map(mat));
  assert.equal(growthLimit(catalog,f,'upgrade'),T.upgState(d,'fire').cap);
  assert.equal(growthLimit(catalog,f,'lead'),T.heroLimitOf(d).cap);
  assert.equal(supportSlotCount(catalog,createRoster(),f),Math.max(d.pets.slots,S.slotFloor(d)));
  const out=projectLoadout(catalog,createRoster(),f,{mode:'endless'});
  assert.deepEqual(out.ammoAvailable,R.AMMO_IDS2.filter(k=>k==='pierce'?S.endedCycles(d)>=1&&(d.cycle>=2||(d.cyc[2]?.maxL??0)>1):S.ammoOpenOf(d,k)).map(am));
}

// Deterministic K01 samples use identical ordered draws in original native callMany.
let callCases=0;
for(const seed of [0,1,7,42,999,0x12345678,0xffffffff])for(const radio of [0,2])for(const pity of [0,8,9]) {
  const d=S.defaults();d.maxL=116;d.town.place={radio:Array(radio).fill({})};d.parts=29;d.call.pity=pity;
  const f=oldFacts(d),s=createRoster(),state=structuredClone(s);state.call.pity=pity;
  const w=wallet({[parts]:29}),p=prepareSummon(catalog,state,f,port(w),{cmdId:'parity',count:10,seed,revision:0});
  let at=0;
  const old=M.callMany(d,10,()=>p.draws[at++]), a=good(doIt(state,f,p,w));
  assert.equal(at,p.draws.length);assert.equal(pityLimit(catalog,f),M.pityOf(d));
  assert.deepEqual({n:a.outcome.n,sig:Object.fromEntries(Object.entries(a.outcome.sig).map(([k,v])=>[raw(k),v])),
    pick:a.outcome.pick,first:a.outcome.first.map(raw)},old);
  assert.equal(a.roster.call.pity,d.call.pity);
  assert.equal(a.wallet.balances[parts],d.parts);assert.equal(a.wallet.balances[pick],d.call.pick);
  for(const k of Object.keys(old.sig))assert.equal(a.wallet.balances[sig(k)],d.mates[k].sig);
  callCases++;
}

let awakeCases=0;
for(const k of R.MATE_IDS) {
  const id=mat(k), d=S.defaults();d.maxL=116;d.mates[k]={lv:1,star:1,sig:100,res:0};
  let s=owned(late),w=wallet({[sig(k)]:100});
  for(let j=0;j<7;j++){
    const a=good(doIt(s,late,{type:'raise-star',id},w)), o=M.stepUp(d,k);
    assert.deepEqual({k:a.outcome.kind==='resonance'?'res':a.outcome.kind,to:a.outcome.to,star5:a.outcome.star5},o);
    assert.equal(a.wallet.balances[sig(k)],d.mates[k].sig);
    s=a.roster;w=a.wallet;awakeCases++;
  }
  d.call.pick=100;
  w=wallet({[pick]:100,[sig(k)]:d.mates[k].sig});
  const r=good(doIt(s,late,{type:'give-pick',id,count:999},w));
  const old=M.givePick(d,k,999);
  assert.equal(r.outcome.n,old.n);
  assert.equal(r.wallet.balances[sig(k)],d.mates[k].sig);
  assert.equal(r.wallet.balances[pick],d.call.pick);
}
{
  const d=S.defaults();d.maxL=116;d.coins=1800;d.parts=0;
  let s=owned(late),w=wallet({[coin]:1800});
  for(const day of [0,0,0,1]) {
    d.town.day=day;const f=oldFacts(d), before=packLeft(catalog,s,f);
    assert.equal(before,M.packLeft(d));
    const a=doIt(s,f,{type:'buy-pack'},w), old=M.buyPack(d);
    assert.equal(a.ok,old);
    if(a.ok){s=a.roster;w=a.wallet;}
    assert.equal(w.balances[coin],d.coins);assert.equal(w.balances[parts],d.parts);
  }
  const heroes=['mungchi','fox','bori'];d.deck={lead:'',sup:[]};d.pets.slots=2;
  for(const k of heroes)d.mates[k]={lv:1,star:1,res:0,sig:0};
  const m=structuredClone(s);m.ownedSlots=2;s=m;
  for(const [type,k] of [['set-lead','bori'],['toggle-support','fox'],['toggle-support','mungchi'],
      ['toggle-support','bori'],['set-lead','fox'],['toggle-support','mungchi']]){
    const a=doIt(s,oldFacts(d),{type,id:mat(k)},w);
    const o=type==='set-lead'?M.setLead(d,k):M.toggleSup(d,k,d.pets.slots);
    assert.equal(a.ok,o);if(a.ok)s=a.roster;
    assert.deepEqual({lead:raw(s.deck.lead),sup:s.deck.support.map(raw)},d.deck);
  }
}

let endlessInputs=0,campaignInputs=0;
for(const leader of R.MATE_IDS)for(const level of [1,5,6,9])for(const star of [1,3,5]) {
  const d=S.defaults();d.maxL=116;d.cyc[2]={maxL:21,stars:{}};
  d.upg={start:3,fire:4,coin:5};d.fin={start:2,fire:3,coin:4};
  const support=R.MATE_IDS.find(k=>k!==leader);
  d.mates[leader]={lv:level,star,res:star===5?2:0,sig:0};
  d.mates[support]={lv:1,star:4,res:0,sig:0};d.deck={lead:leader,sup:[support]};
  d.pets.slots=2;d.ammo.selE='shock';d.gun.sel='rifle';
  const f=oldFacts(d), s=structuredClone(owned(late));
  s.upgrades={...d.upg};s.finals={...d.fin};s.ownedSlots=d.pets.slots;
  s.members[mat(leader)]={level,star,resonance:d.mates[leader].res};
  s.members[mat(support)].star=4;s.deck={lead:mat(leader),support:[mat(support)]};
  s.gear.endless=am('shock');s.gear.gun=gun('rifle');
  const p=projectLoadout(catalog,s,f,{mode:'endless'});
  for(const k of Object.keys(R.HEROES[leader].num)) assert.equal(p.hero.stat[k],R.heroVal(leader,k,level));
  assert.equal(p.hero.star,M.leadStar(d,leader));assert.equal(p.supports[0].level,M.supLv(d,support));
  assert.equal(p.supports[0].chance,R.petP(support,M.supLv(d,support)));
  assert.equal(p.coinPct,10*S.upgLv(d,'coin')+R.FIN.coin*S.finLv(d,'coin'));
  assert.equal(p.start,C.START_N+2*S.upgLv(d,'start'));
  const old={start:C.START_N+2*S.upgLv(d,'start'),fire:S.upgLv(d,'fire'),hero:{id:leader,lv:level,...(M.leadStar(d,leader)?{star:M.leadStar(d,leader)}:{})},
    pets:[{id:support,lv:M.supLv(d,support)}],ammo:S.ammoOpenOf(d,'shock')?'shock':'',gun:'rifle',
    sdef:S.upgLv(d,'start'),fin:{def:d.fin.start,fire:d.fin.fire},res:M.resForRun(d)};
  const neo={start:p.start,fire:p.fire,hero:{id:raw(p.hero.id),lv:p.hero.level,...(p.hero.star?{star:p.hero.star}:{})},
    pets:p.supports.map(x=>({id:raw(x.id),lv:x.level})),ammo:raw(p.ammo)??'',gun:raw(p.gun),
    sdef:p.final.startDefenseLevel,fin:{def:p.final.def,fire:p.final.fire},
    res:Object.keys(p.resonance).length?Object.fromEntries(Object.entries(p.resonance).map(([k,v])=>[raw(k),v])):null};
  assert.deepEqual(neo,old);
  // This compares projection inputs against legacy inputs, not runtime B05
  // consumption. The same-engine hash added no evidence beyond equality above.
  endlessInputs++;
  d.ammo.sel='rapid';s.gear.campaign=am('rapid');
  for(const [L,cycle] of [[1,1],[C.UNLOCK.hero,1],[1,2]]){
    const q=projectLoadout(catalog,s,f,{mode:'campaign',level:L,cycle});
    const lv=S.heroLvOf(d,leader), stars=M.leadStar(d,leader);
    const h=(cycle>1||L>=C.UNLOCK.hero)&&lv?{id:leader,lv,...(stars?{star:stars}:{})}:null;
    const projected=q.hero?{id:raw(q.hero.id),lv:q.hero.level,...(q.hero.star?{star:q.hero.star}:{})}:null;
    assert.deepEqual(projected,h);
    assert.deepEqual(q.supports.map(x=>({id:raw(x.id),lv:x.level})),S.endedCycles(d)>=1?
      d.deck.sup.filter(k=>M.canSup(d,k)).slice(0,Math.min(C.PET_TEAM_MAX,d.pets.slots)).map(id=>({id,lv:M.supLv(d,id)})):[]);
    assert.equal(raw(q.ammo)??'',S.ammoOpenOf(d,'rapid')&&!R.AMMO.rapid.b2?'rapid':'');
    assert.equal(q.coinPct,10*S.upgLv(d,'coin'));
    assert.equal(q.start,C.START_N+2*S.upgLv(d,'start'));
    assert.equal(q.fire,S.upgLv(d,'fire'));
    assert.equal(q.final,null);assert.deepEqual(q.resonance,{});
    campaignInputs++;
  }
}
let slots=0;
for(const advanced of [false,true])for(const segment of [6,7])for(const pouch of [false,true]){
  const s=C.newEndless({seed:77,build:advanced?2:1,unl:3});
  s.endless.seg=segment;if(!advanced)delete s.endless.bld;
  s.endless.fx={pierce:5,rapid:2};s.endless.relic=pouch?['pouch']:[];
  const f={effects:{[am('pierce')]:5,[am('rapid')]:2},advanced,segment,pouch:C.fxSlots(s)>R.FX_SLOTS};
  for(const id of R.AMMO_IDS2){
    const x=ammoSlotDecision(catalog,f,am(id));
    assert.equal(x.slots,C.fxSlots(s));assert.equal(x.canAdd,C.fxCan(s,id));assert.equal(x.canSwap,C.fxFull(s,id));
    slots++;
  }
  const before=C.stateHash(s),o=C.swapCombos(s,'rapid','shock',1);
  const v=previewAmmoSwap(catalog,{...f,lead:null,special:[]},am('rapid'),am('shock'));
  assert.deepEqual({off:v.off.map(raw),on:v.on.map(raw)},o);assert.equal(C.stateHash(s),before);
}
console.log(JSON.stringify({oracle:ORACLE,capAndUnlock:capFixtures.length,summon:callCases,star:awakeCases,endlessProjectionInputs:endlessInputs,campaignProjectionInputs:campaignInputs,ammoSlot:slots}));
