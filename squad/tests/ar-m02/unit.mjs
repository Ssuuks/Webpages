import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { upgCost, defaults, ammoOpenOf, cycLevels } from '../../assets/store.js';
import { createRoster, validateRoster, reduceRoster, prepareSummon, rosterFacts, summonTarget, summonOdds,
  pityLimit, packLeft, growthQuery, growthLimit, supportSlotCount, upgradePrice } from '../../assets/domain/roster.js';
import { projectLoadout, ammoSlotDecision, previewAmmoSwap } from '../../archive/assets/domain/loadout.js';
import { createRepository } from '../../assets/persistence/repository.js';
import { identity } from '../ar-p01/fixtures.mjs';
import { rosterDefinitions } from '../../assets/catalog/roster-data.js';
import {createProgress,editCycle,progressFacts} from '../../assets/domain/progress.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession} from '../../assets/battle/campaign-session.js';
import {prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';
import { catalog,catalogWith,facts,late,wallet,port } from './fixtures.mjs';

const coin='currency:coins', parts='currency:parts', pick='currency:pick-signal';
const fox='mate:fox', m='mate:mungchi', b='mate:bori';
const mk=(type,id,extra={})=>({type,id,...extra});
const doIt=(s,f,c,w=wallet(),revision=0)=>reduceRoster(catalog,s,f,c,port(w),{revision});
const owned=(f=late)=>doIt(createRoster(),f,{type:'join-progress'}).roster;
const value=(w,id)=>w.balances[id];
const must=(r)=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};

test('C01 schemas cover legacy definitions; source mutation cannot leak; progression joins in source order exactly once',()=>{
  assert.equal(catalog.list('mate').length,11);
  assert.equal(catalog.list('roster-combo').length,12);
  const defs=rosterDefinitions(),d=defs.find(x=>x.id===m);d.data.stats[0].atOne=999;
  assert.equal(catalog.require('mate',m).data.stats[0].atOne,1.2);
  assert.equal(rosterDefinitions().find(x=>x.id===m).data.stats[0].atOne,1.2);
  const a=must(doIt(createRoster(),facts({maxLevel:26,stars:30}),{type:'join-progress',autoLead:true}));
  assert.deepEqual(a.outcome,[m,fox,'mate:nabi']);
  assert.equal(a.roster.deck.lead,m);
  assert.deepEqual(must(doIt(a.roster,facts({maxLevel:26,stars:30}),{type:'join-progress'})).outcome,[]);
  assert.deepEqual(rosterFacts(catalog,a.roster)[m],{owned:true,level:1,star:1,resonance:0});
  assert.equal(rosterFacts(catalog,a.roster)[b].owned,false);
});
test('base upgrades, hero costs and caps; Wallet rejection cannot give a candidate',()=>{
  const s=owned(), w=wallet({[coin]:189}), before=structuredClone(s);
  const first=must(doIt(s,late,mk('raise-upgrade','fire'),w));
  assert.equal(value(first.wallet,coin),149);
  assert.equal(first.roster.upgrades.fire,1);
  assert.deepEqual(doIt(first.roster,late,mk('raise-lead',m),first.wallet),{ok:false,code:'INSUFFICIENT'});
  assert.deepEqual(s,before);assert.equal(value(w,coin),189);
  assert.equal(growthLimit(catalog,late,'lead'),7);
  assert.equal(growthLimit(catalog,{...late,perfectCycle:true},'upgrade'),25);
  assert.equal(growthLimit(catalog,{...late,endedCycles:2},'upgrade'),30);
  assert.equal(doIt(s,late,mk('raise-final','fire'),w).code,'LOCKED');
  const maxed=structuredClone(s);maxed.upgrades.fire=30;
  const p=must(doIt(maxed,{...late,endedCycles:2},mk('raise-final','fire'),wallet({[coin]:5000})));
  assert.equal(p.roster.finals.fire,1);assert.equal(value(p.wallet,coin),0);
});
test('five-star boundary opens resonance, exact signal costs stay in Wallet',()=>{
  let s=owned(), w=wallet({'currency:signal:mungchi':56});
  const costs=[];
  for(let i=0;i<5;i++){
    const p=must(doIt(s,late,mk('raise-star',m),w));
    costs.push(p.outcome.price);s=p.roster;w=p.wallet;
  }
  assert.deepEqual(costs,[5,9,13,17,10]);
  assert.deepEqual(s.members[m],{level:1,star:5,resonance:1});
  assert.equal(value(w,'currency:signal:mungchi'),2);
  assert.equal(growthQuery(catalog,s,late,m).advancement.price,12);
});
test('summon buckets, batch truncation, radio threshold, no reroll on failed-commit replay',()=>{
  const defs=['mungchi','fox','bori','penguin','nabi','cat','sprite','newt'].map(k=>'mate:'+k); // Puppy enters the pool once she has joined in C02.
  defs.forEach((x,i)=>{assert.equal(summonTarget(catalog,i/8),x);assert.equal(summonOdds(catalog)[x],1/8);});
  const s=structuredClone(owned());s.call.pity=8;
  const f={...late,radioDecor:2},w=wallet({[parts]:25});
  assert.equal(pityLimit(catalog,f),9);
  const p=prepareSummon(catalog,s,f,port(w),{cmdId:'call-1',count:10,seed:42,revision:0});
  assert.equal(p.draws.length,2);
  const a=must(doIt(s,f,p,w)), retry=must(doIt(s,f,JSON.parse(JSON.stringify(p)),w));
  assert.deepEqual(retry,a);
  assert.equal(s.call.pity,8);assert.equal(value(w,parts),25);
  assert.equal(a.outcome.n,2);assert.equal(a.outcome.pick,5);
  assert.equal(a.roster.call.pity,1);assert.equal(value(a.wallet,parts),5);
  assert.equal(doIt(s,f,{...p,draws:[0,0]},w).code,'INVALID_DRAW_TAPE');
  assert.equal(doIt(s,f,p,wallet({[parts]:10})).code,'STALE_DRAW_PLAN');
});
test('pity near boundary without radio, duplicate signals, pick clamp and resolved rewards',()=>{
  const s=structuredClone(owned());s.call.pity=8;let w=wallet({[parts]:20});
  let p=prepareSummon(catalog,s,late,port(w),{cmdId:'call-a',count:1,seed:7,revision:0});
  const a=must(doIt(s,late,p,w));assert.equal(a.roster.call.pity,9);assert.equal(a.outcome.pick,0);
  p=prepareSummon(catalog,a.roster,late,port(a.wallet),{cmdId:'call-b',count:1,seed:7,revision:1});
  const z=must(doIt(a.roster,late,p,a.wallet,1));assert.equal(z.roster.call.pity,0);assert.equal(z.outcome.pick,5);
  assert.deepEqual(z.outcome.first,[]);
  assert.equal(value(z.wallet,catalog.require('mate',a.outcome.drawn[0]).data.signal),6);
  const x=must(doIt(z.roster,late,mk('give-pick',fox,{count:99}),z.wallet));
  assert.equal(x.outcome.n,5);assert.equal(value(x.wallet,pick),0);
  const h=must(doIt(createRoster(),late,{type:'grant-resolved',source:'battle-settlement',
    signals:[{id:m,count:7},{id:m,count:2}],pick:5},wallet()));
  assert.deepEqual(h.outcome.first,[m]);assert.equal(value(h.wallet,'currency:signal:mungchi'),9);
  assert.equal(value(h.wallet,pick),5);
});
test('pack day limit resets and Wallet overflow rolls back both owner slices',()=>{
  const s=owned(),w=wallet({[coin]:1800});
  const a=must(doIt(s,late,{type:'buy-pack'},w));
  const b=must(doIt(a.roster,late,{type:'buy-pack'},a.wallet));
  assert.equal(packLeft(catalog,b.roster,late),0);
  assert.equal(doIt(b.roster,late,{type:'buy-pack'},b.wallet).code,'DAILY_LIMIT');
  const c=must(doIt(b.roster,{...late,day:1},{type:'buy-pack'},b.wallet));
  assert.equal(c.roster.call.packCount,1);assert.equal(value(c.wallet,parts),30);
  const full=wallet({[coin]:600,[parts]:Number.MAX_SAFE_INTEGER});
  assert.deepEqual(doIt(s,late,{type:'buy-pack'},full),{ok:false,code:'OVERFLOW'});
  assert.equal(value(full,coin),600);
});
test('deck ownership, dispatch, capacity, removal, switching leader, free unlock and purchase',()=>{
  let s=owned();s=must(doIt(s,late,mk('set-lead',m))).roster;
  assert.equal(doIt(s,late,mk('toggle-support',m)).code,'ALREADY_LEADING');
  assert.equal(doIt(s,{...late,away:[fox]},mk('toggle-support',fox)).code,'AWAY');
  s=must(doIt(s,late,mk('toggle-support',fox))).roster;
  assert.equal(doIt(s,late,mk('toggle-support',b)).code,'FULL');
  const f={...late,cycle2MaxLevel:16};
  assert.equal(supportSlotCount(catalog,s,f),2);
  const a=must(doIt(s,f,{type:'buy-slot'},wallet({[coin]:8000})));
  assert.equal(a.roster.ownedSlots,3);assert.equal(value(a.wallet,coin),0);
  s=must(doIt(a.roster,f,mk('set-lead',fox))).roster;
  assert.deepEqual(s.deck.support,[]);
  assert.equal(doIt(s,f,mk('set-lead','mate:missing')).code,'UNOWNED');
});
test('loadout projection with level stats, thresholds, arsenal, and endless-only modifiers',()=>{
  const s=structuredClone(owned());s.deck={lead:m,support:[fox]};s.members[m]={level:7,star:5,resonance:2};s.members[fox].star=3;
  s.upgrades.start=2;s.upgrades.fire=5;s.upgrades.coin=1;s.finals.coin=2;
  const f={...late,stars:0,cycle2MaxLevel:21};
  // Star ammo opens with its village scene; stars alone do not.
  const open={...f,stars:600,scenesSeen:['narrative-scene:br_eutteum_progress_c2_03']};
  assert.equal(projectLoadout(catalog,s,f,{mode:'campaign',level:2}).hero,null);
  const a=must(doIt(s,open,mk('set-ammo','roster-ammo:shock',{mode:'endless'})));
  assert.equal(doIt(s,{...f,stars:600},mk('set-ammo','roster-ammo:shock',{mode:'endless'})).code,'LOCKED');
  assert.equal(doIt(s,f,mk('set-ammo','roster-ammo:shock',{mode:'campaign'})).code,'LOCKED');
  const e=projectLoadout(catalog,a.roster,open,{mode:'endless'});
  assert.deepEqual(e.deck,[m,fox]);assert.equal(e.hero.kitId,'lead-kit:mungchi');
  assert.equal(e.hero.startingChargeFloor,0.5);assert.equal(e.hero.cooldownMultiplier,0.85);
  assert.equal(e.supports[0].level,6);assert.equal(e.start,16);assert.equal(e.fire,5);
  assert.equal(e.ammo,'roster-ammo:shock');assert.equal(e.gun,'roster-gun:rifle');
  assert.deepEqual(e.resonance,{[m]:2});assert.equal(e.coinPct,20);assert.ok(Object.isFrozen(e.hero.stat));
  const camp=projectLoadout(catalog,a.roster,f,{mode:'campaign',level:3});
  assert.equal(camp.coinPct,10);assert.equal(camp.final,null);assert.deepEqual(camp.resonance,{});
});
test('ammo slots/existing cap and immutable synergy preview; no battle mutation',()=>{
  const p='roster-ammo:pierce', r='roster-ammo:rapid', q='roster-ammo:shock',effects={[p]:5,[r]:2};
  assert.equal(ammoSlotDecision(catalog,{effects,advanced:true,segment:6},p).canAdd,false);
  assert.equal(ammoSlotDecision(catalog,{effects,advanced:true,segment:7},p).canAdd,true);
  assert.deepEqual(ammoSlotDecision(catalog,{effects,advanced:true,segment:6},q),
    {slots:2,canAdd:false,canSwap:true,drop:r,baseLevel:0});
  assert.equal(ammoSlotDecision(catalog,{effects,advanced:false,segment:6},q).canSwap,false);
  assert.equal(ammoSlotDecision(catalog,{effects,advanced:true,segment:6,pouch:true},q).canAdd,true);
  const result=previewAmmoSwap(catalog,{effects,advanced:true,lead:m,special:['special:rocket']},r,q);
  assert.deepEqual(result,{off:['roster-combo:rapidRocket','roster-combo:rapidMungchi'],on:['roster-combo:shockRocket']});
  assert.deepEqual(effects,{[p]:5,[r]:2});
});
test('new Catalog member uses same growth, draw and projection paths; no ID dispatch',()=>{
  const id='mate:example', balance='currency:signal:example';
  const original=rosterDefinitions().find(d=>d.id===m);
  const c=catalogWith([{namespace:'mate',id,source:'test',data:{...original.data,leadKit:'lead-kit:example',signal:balance,order:9}},
    {namespace:'currency',id:balance,source:'test',data:{walletKind:'currency',initial:0,max:100,unit:'Count'}}]);
  const w=wallet({},c);
  const {roster}=must(reduceRoster(c,createRoster(),late,{type:'join-progress'},port(w,c)));
  assert.equal(summonTarget(c,0.999),id);
  const p=must(reduceRoster(c,roster,late,mk('set-lead',id),port(w,c)));
  assert.equal(projectLoadout(c,p.roster,late,{mode:'endless'}).hero.id,id);
  assert.equal(validateRoster(c,p.roster),true);
});
test('A01/P01 fixture commits both candidates or neither; no writes by domain',()=>{
  let root={roster:owned(),wallet:wallet({[coin]:150}),revision:0};
  const cmd=mk('raise-lead',m);
  const payload=must(reduceRoster(catalog,root.roster,late,cmd,port(root.wallet)));
  const before=structuredClone(root);
  function commit(expected,p) {
    if(expected!==root.revision)return false;
    root={roster:p.roster,wallet:p.wallet,revision:expected+1};return true;
  }
  assert.equal(commit(1,payload),false);assert.deepEqual(root,before);
  assert.equal(commit(0,payload),true);assert.equal(value(root.wallet,coin),0);
  assert.equal(root.roster.members[m].level,2);assert.equal(commit(0,payload),false);
});
test('M02 product modules have no Wallet/Battle/legacy/persistence imports and are registered',()=>{
  assert.equal(upgCost,upgradePrice,'live store pricing routes through M02');
  for(const name of ['assets/domain/roster','archive/assets/domain/loadout']) {
    const s=readFileSync(new URL('../../'+name+'.js',import.meta.url),'utf8');
    assert.doesNotMatch(s,/from\s+['"][^'"]*(?:wallet|core|\/battle|\/persistence|\.\.\/roster|\.\.\/store|\.\.\/mates)\.js/);
  }
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  for(const name of ['domain/roster','catalog/roster-data','catalog/roster-legacy-data'])
    assert.ok(sw.includes('./assets/'+name+'.js'));
});


test('review: auto-lead does not bypass an away first choice; new acquisition retains exact legacy origin',()=>{
  const f=facts({maxLevel:26,stars:30,away:[m]});
  const origin={runId:'run-1',cycle:1,L:3};
  const a=must(doIt(createRoster(),f,{type:'join-progress',autoLead:true,origin}));
  assert.equal(a.roster.deck.lead,null);
  assert.equal(a.roster.members[fox].level,1);
  assert.deepEqual(a.events.find(e=>e.type==='MemberAcquired'&&e.id===m),{type:'MemberAcquired',id:m,source:'progress',...origin});
  const captainInSupport=structuredClone(owned());
  captainInSupport.deck.support=[m];
  const l=must(doIt(captainInSupport,late,{type:'join-progress',autoLead:true}));
  assert.deepEqual(l.roster.deck,{lead:m,support:[]});
  for(const [source,legacy] of [['battle-settlement','boss'],['dispatch','signal']]){
    const z=must(doIt(createRoster(),late,{type:'grant-resolved',source,signals:[{id:m,count:1}]}));
    assert.equal(z.events.find(e=>e.type==='MemberAcquired').source,legacy);
  }
});

test('review: radio-only commands use the shipped unlock; malformed input is rejected without masking port defects',()=>{
  const f=facts({maxLevel:4}),s=owned(f),w=wallet({[pick]:5,'currency:signal:mungchi':9});
  assert.equal(doIt(s,f,mk('raise-star',m),w).code,'LOCKED');
  assert.equal(doIt(s,f,mk('give-pick',m),w).code,'LOCKED');
  assert.equal(doIt(s,late,mk('give-pick',b),w).code,'UNOWNED');
  assert.equal(doIt(s,late,mk('give-pick',m,{count:-1}),w).code,'INVALID_INPUT');
  assert.equal(doIt(s,late,{type:'grant-resolved',source:'dispatch',signals:[{}]},w).code,'INVALID_GRANT');
  assert.throws(()=>reduceRoster(catalog,s,late,mk('raise-star',m),{plan(){throw new TypeError('bug in adapter');}}),/bug in adapter/);
});

test('review: P01 CAS retry reuses draws; committed summon rejected after replenishment even when pity matches',async()=>{
  let raw, fail=false;
  const repo=createRepository({identity,writerId:'test-writer',newLineage:()=> 'm02-fixture',
    adapter:{
      read:async()=>structuredClone(raw),
      compareAndSwap:async(old,next)=>{
        if(fail){fail=false;throw new DOMException('failed','AbortError');}
        if(old?.integrity!==raw?.integrity)return {applied:false,current:structuredClone(raw)};
        raw=structuredClone(next);return {applied:true};
      },
    }});
  const before=must(await repo.create({roster:owned(),wallet:wallet({[parts]:100})}));
  const apply=(snap,cmd)=>doIt(snap.envelope.game.roster,late,cmd,snap.envelope.game.wallet,snap.token.revision);
  const command=prepareSummon(catalog,before.envelope.game.roster,late,port(before.envelope.game.wallet),
    {cmdId:'p01-checked',count:10,seed:42,revision:before.token.revision});
  const quote=must(apply(before,command));
  fail=true;
  assert.equal((await repo.update(before.token,{roster:quote.roster,wallet:quote.wallet})).code,'aborted');
  const again=must(await repo.read());
  const retry=must(apply(again,JSON.parse(JSON.stringify(command))));
  assert.deepEqual(retry,quote);
  const spent=must(await repo.update(again.token,{roster:retry.roster,wallet:retry.wallet}));
  assert.equal(spent.envelope.game.roster.call.pity,before.envelope.game.roster.call.pity);
  assert.equal((await repo.update(again.token,{roster:retry.roster,wallet:retry.wallet})).code,'stale-writer');
  const replenished=must(await repo.update(spent.token,{roster:retry.roster,wallet:before.envelope.game.wallet}));
  assert.equal(apply(replenished,command).code,'STALE_DRAW_PLAN');
  assert.equal(doIt(again.envelope.game.roster,{...late,radioDecor:2},command,again.envelope.game.wallet,again.token.revision).code,'STALE_DRAW_PLAN');
  assert.equal((await repo.read()).envelope.game.wallet.balances[parts],100);
});

test('guns open by stars alone, before the first ending too, and one choice serves both modes',()=>{
  const s=createRoster();
  for(const [id,stars] of [['shotgun',50],['marksman',90]]){
    assert.equal(doIt(s,facts({maxLevel:40,stars:stars-1}),mk('set-gun','roster-gun:'+id)).code,'LOCKED');
    const r=must(doIt(s,facts({maxLevel:40,stars}),mk('set-gun','roster-gun:'+id)));
    assert.equal(r.roster.gear.gun,'roster-gun:'+id);
  }
});

test('acid ignores C1 stars and opens in both modes after C02 L45',()=>{
  const id='roster-ammo:acid', d=defaults(), s=structuredClone(createRoster());
  s.gear.endless=id; d.ammo.selE='acid';
  d.stars=Object.fromEntries(Array.from({length:115},(_,i)=>[i+1,3]));
  function check(want) {
    const f=facts({maxLevel:d.maxL, stars:345, endedCycles:d.maxL>115?1:0, currentCycle:d.cycle, cycle2MaxLevel:d.cyc?.[2]?.maxL??0});
    assert.equal(ammoOpenOf(d,'acid'),want);
    const p=projectLoadout(catalog,s,f,{mode:'endless'});
    assert.equal(p.ammo,want?id:null);
    assert.equal(p.ammoAvailable.includes(id),want);
    assert.equal(doIt(s,f,mk('set-ammo',id,{mode:'endless'})).ok,want);
    assert.equal(doIt(s,f,mk('set-ammo',id,{mode:'campaign'})).ok,want);
  }
  check(false);
  d.maxL=116; check(false);
  d.cycle=2; d.cyc[2]={maxL:45,stars:{}}; check(false);
  d.cyc[2].maxL=46; check(true);
  d.cycle=1; check(true);
});

test('pierce unlocks at the C01 ending acknowledgement in store, roster commands and stale loadout selections',()=>{
  const id='roster-ammo:pierce', d=defaults(), s=structuredClone(createRoster());
  s.gear.campaign=id;s.gear.endless=id;
  d.ammo.sel='pierce';d.ammo.selE='pierce';
  d.stars=Object.fromEntries(Array.from({length:115},(_,i)=>[i+1,3]));
  function check(want,f){
    assert.equal(ammoOpenOf(d,'pierce'),want);
    assert.equal(ammoOpenOf(d,'burst'),false);   // 1장 별 만점이어도 2장 소개 전에는 안 열린다
    for(const mode of ['campaign','endless']){
      const p=projectLoadout(catalog,s,f,{mode});
      assert.equal(p.ammo,want?id:null);
      assert.equal(p.ammoAvailable.includes(id),want);
      assert.equal(doIt(s,f,mk('set-ammo',id,{mode})).ok,want);
    }
  }
  check(false,facts({stars:345}));
  d.maxL=116;
  check(false,facts({maxLevel:116,endedCycles:1,stars:345}));
  d.endSeen=1; check(true,facts({maxLevel:116,endedCycles:1,endSeen:1,stars:0}));
  d.cycle=2;
  check(true,facts({maxLevel:116,endedCycles:1,currentCycle:2,stars:0}));
  d.cycle=1;d.cyc[2]={maxL:2,stars:{1:1}};
  check(true,facts({maxLevel:116,endedCycles:1,cycle2MaxLevel:2,stars:0}));
});

test('support slots replace only the target and preserve gaps across reload and promotion',()=>{
  const s=structuredClone(owned());
  s.ownedSlots=3;
  const n='mate:nabi';
  s.deck={lead:m,support:[fox,b,n]};
  const put=(state,slot,previous,id,f=late)=>doIt(state,f,{type:'set-support',slot,previous,id});
  assert.equal(put(s,1,b,m).code,'ALREADY_LEADING');
  assert.equal(put(s,1,b,fox).code,'ALREADY_SUPPORTING');
  assert.equal(put(s,1,n,null).code,'STALE_SLOT');
  assert.equal(put(s,3,null,fox).code,'INVALID_SLOT');
  assert.equal(put(s,1,b,null,{...late,endedCycles:0}).code,'LOCKED');
  const gap=JSON.parse(JSON.stringify(must(put(s,1,b,null)).roster));
  assert.deepEqual(gap.deck,{lead:m,support:[fox,n],positions:[0,2]});
  assert.equal(validateRoster(catalog,gap),true);
  assert.equal(put(gap,1,null,b,{...late,away:[b]}).code,'AWAY');
  assert.deepEqual(must(put(gap,1,null,b)).roster.deck,s.deck);
  const replaced=must(put(gap,0,fox,b)).roster;
  assert.deepEqual(replaced.deck,{lead:m,support:[b,n],positions:[0,2]});
  assert.deepEqual(must(doIt(replaced,late,mk('set-lead',b))).roster.deck,{lead:b,support:[n],positions:[2]});
  for(const positions of [[2,0],[0,0],[0,3],[0]]) {
    assert.equal(validateRoster(catalog,{...gap,deck:{...gap.deck,positions}}),false);
  }
});

test('Jjallang joins at the C02 L15 clear, the scene she joins in, and never earlier by radio or signal',()=>{
  const id='mate:puppy',join=(s,f)=>must(doIt(s,f,{type:'join-progress'}));
  const c1=facts({maxLevel:116,endedCycles:1,stars:345,cycle2MaxLevel:15});
  const before=join(createRoster(),c1).roster;
  assert.equal(before.members[id],undefined);
  assert.equal(Object.hasOwn(summonOdds(catalog,before),id),false);
  assert.equal(doIt(before,c1,{type:'grant-resolved',source:'dispatch',signals:[{id,count:1}]}).code,'INVALID_GRANT');
  const after=join(before,{...c1,cycle2MaxLevel:16});
  assert.deepEqual(after.outcome,[id]);
  assert.equal(Object.hasOwn(summonOdds(catalog,after.roster),id),true);
  // A save that already owns her keeps her.
  assert.deepEqual(join(after.roster,c1).roster.members[id],after.roster.members[id]);
});

test('C02 ownership gates: ending acknowledgement for Eutteum; every C01/C02 board at 3★ for Click before ending acknowledgement',()=>{
  const e='mate:eutteum', c='mate:click';
  const p=structuredClone(createProgress());p.maxL=116;p.endSeen=1;
  const c2=editCycle(p,2);c2.maxL=91;
  for(const [i,cy] of [[1,p],[2,c2]])for(let L=1;L<=cycLevels(i);L++)cy.stars[L]=3;
  const f=()=>facts({...progressFacts(p),endSeen:p.endSeen});
  const reward=(s)=>must(doIt(s,f(),{type:'join-progress'}));
  c2.stars[90]=2;
  let s=reward(createRoster()).roster;
  assert.equal(s.members[e],undefined);
  assert.equal(s.members[c],undefined);
  assert.equal(Object.keys(summonOdds(catalog,s)).length,9); // puppy joined at C02 L15
  for(const id of [e,c]) {
    assert.equal(doIt(s,f(),{type:'grant-resolved',source:'dispatch',signals:[{id,count:1}]}).code,'INVALID_GRANT');
    assert.equal(doIt(s,f(),mk('give-pick',id),wallet({[pick]:25})).code,'UNOWNED');
  }
  p.endSeen=2;
  assert.deepEqual(reward(s).outcome,[e]);
  p.endSeen=1;c2.stars[90]=3;p.stars[115]=2;
  assert.deepEqual(reward(s).outcome,[]);
  p.stars[115]=3;c2.maxL=90;
  assert.deepEqual(reward(s).outcome,[]);
  c2.maxL=91;
  assert.deepEqual(reward(s).outcome,[c]);
  p.endSeen=2;
  const both=reward(s);
  assert.deepEqual(both.outcome,[e,c]);
  assert.deepEqual(reward(both.roster).outcome,[]);
  assert.equal(Object.keys(summonOdds(catalog,both.roster)).length,11);
  const deck=must(doIt(both.roster,f(),mk('set-lead',c))).roster;
  assert.equal(deck.deck.lead,c);
  assert.equal(must(doIt(deck,f(),{type:'set-support',slot:0,previous:null,id:e})).roster.deck.support[0],e);
  const flip=must(doIt(deck,f(),mk('set-lead',e))).roster;
  assert.equal(must(doIt(flip,f(),{type:'set-support',slot:0,previous:null,id:c})).roster.deck.support[0],c);   // 2026-12-22: 딸깍 supports too (endless rest retention)
  assert.equal(doIt(s,f(),{type:'set-support',slot:0,previous:null,id:c}).code,'UNOWNED');
});

test('released C02 leaders step their real product combat actions and Eutteum can support Click',async()=>{
  const content=await createProductBattleContent();
  const level=prepareC02CampaignLevel(1);
  for(const id of ['eutteum','click']){
    const s=createCampaignSession({content,level,runId:'hero-reward-'+id,biome:level.mapId,
      bossGap:8,start:100,hero:{id,lv:1,charge:100},supports:id==='click'?[{id:'eutteum',lv:1}]:[]});
    const config=s.checkpoint().battle.config;
    assert.equal(config.loadout.hero,'bhero:'+id);
    if(id==='click')assert.deepEqual(config.loadout.supports,['bsupport:eutteum']);
    s.step({skill:true,tx:0});
    assert.equal(s.view().hero.uses,1);
    if(id==='click')assert.equal(s.view().n,108);
  }
});
