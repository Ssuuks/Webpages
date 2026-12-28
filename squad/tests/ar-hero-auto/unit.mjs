import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {shouldAutoActivateHero} from '../../assets/battle/hero-auto.js';
import {parseArgs,runSweep} from '../../tools/hero-auto-sweep.mjs';

const content=await createProductBattleContent();
const unit=(z=9,x=0,def='bfoe:grunt')=>({def,x,z,hp:100});
const crowd=[unit(8,-.7),unit(8,.7)];
const charge=b=>b.facts().hero?.charge;
const casts=b=>b.state().forces.hero?.uses ?? 0;
const mk=(hero,{foes=[],rows=[],props=[],specials=[],facilities=[],kitMode='attack',n=40,cap=500}={})=>createBattle({content,config:{
  runId:'production-auto-test',seed:25,squad:'bsquad:main',
  mode:{win:'none'},initial:{troops:n,cap,...(hero?{heroCharge:100}:{})},
  stage:{rows,foes,props,speed:0,window:{ahead:120,back:6}},
  loadout:{...(hero?{hero:'bhero:'+hero}:{}),specials:specials.map(id=>'bspecial:'+id),
    facilities,kitMode,specialCap:4,referenceTroops:n}
}});
const go=(b,input,n=1)=>{for(let i=0;i<n&&!b.result();i++)b.step(input);return b;};
const AUTO={autoSkill:true};
const gate=z=>({z,cells:[{op:'add',value:2,x0:3.5,x1:5,shot:{per:1000000,step:1,cap:8}}]});
const contact=()=>[unit(.55,-.4,'bfoe:brute'),unit(.55,.4,'bfoe:brute')];

test('product registry: all eleven ready captains hold on empty field; no activation without a captain',()=>{
  const heroes=content.battle.list('bhero').map(d=>d.id.slice(6)).sort();
  assert.deepEqual(heroes,['bori','cat','click','eutteum','fox','mungchi','nabi','newt','penguin','puppy','sprite']);
  for(const id of heroes){
    if(id==='click')continue;   // Click fires on usable room at once (see the click test below).
    const b=go(mk(id),AUTO,12);
    assert.equal(casts(b),0,id);
    assert.equal(charge(b),100,id);
  }
  assert.doesNotThrow(()=>go(mk(null),AUTO,10));
});

for(const [id,options] of [
  ['mungchi',{foes:[unit(10)]}],
  ['fox',{foes:[unit(2.7,.8,'bfoe:brute')]}],
  ['nabi',{foes:[unit(14)]}],
  ['penguin',{foes:crowd}],
  ['sprite',{foes:crowd}],
  ['cat',{rows:[gate(8)]}],
  ['newt',{foes:[unit(10)],specials:['sniper']}],
  ['puppy',{foes:[unit(10)]}],
  ['eutteum',{foes:[unit(10)]}],
])test('actual product activation on useful situation: '+id,()=>{
  const b=go(mk(id,options),AUTO,6);
  assert.equal(casts(b),1,JSON.stringify(b.cues()));
  assert.ok(charge(b)<100);
});

test('Bori waits for real recoverable loss; Click grants on usable room after contact',()=>{
  for(const id of ['bori','click']){
    const b=mk(id,{foes:contact()});
    go(b,{},2);
    const sq0=b.state().squad;
    assert.ok(sq0.n<40 && sq0.pool>0,id+': '+JSON.stringify(sq0.ledger));
    go(b,AUTO,3);
    const sq=b.state().squad;
    assert.equal(casts(b),1,id);
    if(id==='bori')assert.ok(sq.ledger.healed>0,'heals real loss');
    else assert.ok(sq.ledger.byCause.skill.gained>0,'existing reference grant');
  }
});

test('no wasted cast: out of reach, area against one grunt, low-value gates, nobody near or full squad',()=>{
  for(const [id,opts] of [
    ['fox',{foes:[unit(18)]}], ['nabi',{foes:[unit(58)]}],
    ['sprite',{foes:[unit(12)]}], ['cat',{rows:[gate(35)]}], ['newt',{foes:[unit(40)],specials:['medic']}],
    ['puppy',{foes:[unit(10)],n:40,cap:40}],
  ]){
    const b=go(mk(id,opts),AUTO,3);
    assert.equal(casts(b),0,id);
    assert.equal(charge(b),100,id);
  }
});

test('Moru intercepts a target at the newly extended range without wasting charge',()=>{
  const b=go(mk('fox',{foes:[unit(10)]}),AUTO,3);
  assert.equal(casts(b),1);
  assert.ok(charge(b)<100);
});

test('영차 fires alone or beside a medic: his own strikes are under the boost',()=>{
  for(const specials of [[],['medic']]){
    const b=go(mk('newt',{foes:[unit(10)],specials}),AUTO,3);
    assert.equal(casts(b),1,specials.join()||'alone');
  }
});

test('방울 holds a ready charge outside the barrage range; manual remains unconditional',()=>{
  const b=go(mk('penguin',{foes:[unit(55)]}),AUTO,12);
  assert.equal(casts(b),0);
  assert.equal(charge(b),100);
  const manual=go(mk('penguin'),{skill:true,autoSkill:true});
  assert.equal(casts(manual),1);
  assert.ok(manual.cues().some(c=>c.kind==='skillSkipped'&&c.reason==='no-target'));
});

test('방울 auto uses one eligible point and retains charge if it disappears before execution',()=>{
  const b=go(mk('penguin',{foes:[unit(29)]}),AUTO);
  assert.equal(casts(b),1);
  const gone=go(mk('penguin',{foes:[unit(.5,0,'bfoe:brute')]}),AUTO);
  assert.equal(casts(gone),0);
  assert.equal(charge(gone),100);
});

test('an R5 aim consumed by contact before R6b never spends the auto cast',()=>{
  const b=go(mk('nabi',{foes:[unit(.5,0,'bfoe:brute')]}),AUTO);
  assert.ok(b.cues().some(c=>c.kind==='allied'&&c.what==='skill'&&c.reason==='auto-context-gone'),JSON.stringify(b.cues()));
  assert.equal(casts(b),0);
  assert.equal(charge(b),100);
});

test('Bori retains charge at the troop cap even if earlier losses are recoverable',()=>{
  const b=go(mk('bori',{foes:contact(),cap:40}),{},2);
  assert.ok(b.state().squad.pool>0);
  assert.ok(b.command({kind:'grantTroops',n:40}).ok);
  assert.equal(b.facts().n,40);
  go(b,AUTO,6);
  assert.equal(casts(b),0);
  assert.equal(charge(b),100);
});

test('Cat accepts either a nearby applicable gate or hazard without needing both',()=>{
  const gateOnly=go(mk('cat',{rows:[gate(8)]}),AUTO);
  assert.equal(gateOnly.state().field.gates[0].v,8);
  assert.deepEqual(gateOnly.cues().filter(c=>c.kind==='fieldAction').map(x=>x.field),['gatePull']);
  const mine={def:'bprop:mine',x:-3,z:10};
  const hazard=go(mk('cat',{props:[mine]}),AUTO);
  assert.equal(casts(hazard),1);
  assert.deepEqual(hazard.cues().filter(c=>c.kind==='fieldAction').map(x=>x.field),['pathGuard']);
});

test('off keeps current rules; a simultaneous manual press takes priority and spends once',()=>{
  const off=mk('nabi',{foes:[unit(10)]}), explicit=mk('nabi',{foes:[unit(10)]});
  assert.throws(()=>off.step({autoSkill:1}),/input.autoSkill/);
  go(off,{},6); go(explicit,{autoSkill:false},6);
  assert.equal(casts(off),0); assert.equal(off.digest(),explicit.digest());
  const idle=go(mk('fox'),{skill:true,autoSkill:true});
  assert.equal(casts(idle),1);
  const live=go(mk('fox',{foes:[unit(3,.8,'bfoe:brute')]}),{skill:true,autoSkill:true});
  assert.equal(casts(live),1);
});

test('defense uses actual active attack facility; deterministic resume adds no checkpoint fields',()=>{
  const f={def:'bfacility:tower',x:0,z:0,level:1};
  // 감시탑이 병력에 맞춰 세져(perTroop) 체력 100은 첫 발에 쓰러진다. 스킬을 쓸 적이 남아 있게 한다.
  const b=mk('cat',{foes:[{...unit(6),hp:5000}],facilities:[f],kitMode:'defense'});
  const restored=restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  go(b,AUTO,10);go(restored,AUTO,10);
  assert.equal(casts(b),1);
  assert.equal(b.digest(),restored.digest());
  assert.ok(!JSON.stringify(b.checkpoint()).includes('autoSkill'));
  assert.equal(casts(go(mk('cat',{foes:[unit(6)],facilities:[{...f,active:false}],kitMode:'defense'}),AUTO,6)),0);
});

test('a foe already behind the firing line does not spend a forward buff',()=>{
  for(const id of ['mungchi','eutteum']){
    const b=go(mk(id,{foes:[unit(-5)]}),AUTO,6);
    assert.equal(casts(b),0,id);
    assert.equal(charge(b),100,id);
  }
});

test('a slow-only lamp does not spend a facility attack boost',()=>{
  for(const id of ['cat','newt']){
    // 영차's boost also covers his own strikes, so his foe stands out of his reach here (2026-12-28).
    const b=mk(id,{foes:[unit(id==='newt'?30:6)],facilities:[{def:'bfacility:lamp',x:0,z:0,level:1}],kitMode:'defense'});
    go(b,AUTO,8);
    assert.equal(casts(b),0,id);
    assert.equal(charge(b),100,id);
  }
});

test('product caller separates manual and opt-in auto input and caches policy module',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  assert.match(main,/skill: skillPressed, autoSkill: !!data\.set\.autoSkill/);
  assert.match(main,/skill:!!inp\.skill,[\s\n]*\.\.\.\(inp\.autoSkill \? \{autoSkill:true\}/);
  assert.match(sw,/['"]\.\/assets\/battle\/hero-auto\.js['"]/);
});

// Independent spec check (2026-12-20): one synthetic observation per CD-HR2 row, no battle needed.
const situation=o=>({n:40,peak:40,pool:0,room:5,reference:40,defense:false,hasField:false,
  cone:()=>false,engaged:()=>false,bossEngaged:()=>false,aimedTarget:()=>false,aimedPoint:()=>false,aimedArea:()=>false,
  field:()=>false,facility:()=>false,divGateAhead:()=>false,gateAhead:()=>false,propAhead:()=>false,...o});
const auto=(id,o)=>shouldAutoActivateHero('bhero:'+id,situation(o));
test('spec rows: each captain fires only on its written situation (policy level)',()=>{
  assert.equal(auto('unknown',{cone:()=>true}),false);
  assert.equal(auto('mungchi',{}),false);
  assert.equal(auto('mungchi',{bossEngaged:()=>true}),true,'boss within firing-line reach');
  assert.equal(auto('mungchi',{gateAhead:()=>true}),true,'a live shot gate ahead (user hypothesis, 2026-12-20)');
  assert.equal(auto('mungchi',{propAhead:()=>true}),true,'an obstacle prop ahead');
  assert.equal(auto('fox',{cone:()=>true}),true);
  assert.equal(auto('fox',{engaged:()=>true}),false,'fox waits for its cone, not general contact');
  assert.equal(auto('bori',{room:0,pool:9}),false,'no recovery room');
  assert.equal(auto('bori',{pool:3}),false,'3 of 40 is 7.5%, below 8%');
  assert.equal(auto('bori',{pool:4}),true,'4 of 40 is the 8% threshold');
  assert.equal(auto('nabi',{aimedTarget:()=>true}),true);
  assert.equal(auto('penguin',{}),false,'no eligible barrage point');
  assert.equal(auto('penguin',{engaged:()=>true}),false,'use the barrage targeting contract, not general contact');
  assert.equal(auto('penguin',{aimedPoint:()=>true}),true,'one eligible point suffices');
  assert.equal(auto('sprite',{aimedArea:()=>true}),true,'2+ foes or heavy/boss inside the area');
  assert.equal(auto('cat',{hasField:true,field:()=>true}),true);
  assert.equal(auto('cat',{hasField:true,field:()=>false,facility:()=>true}),false,'field kit uses field, not facility');
  assert.equal(auto('cat',{hasField:false,facility:()=>true}),true,'defense kit uses an attack facility');
  // APPROVED-DIFF (2026-12-28): the 2026-12-21 rework put his own strikes under the boost; the old 'shooting 특수병 only' gate kept it from ever firing without one.
  assert.equal(auto('newt',{engaged:()=>true}),true,'also without a shooting special');
  assert.equal(auto('newt',{}),false,'nobody ahead');
  assert.equal(auto('newt',{defense:true,facility:()=>true}),true);
  assert.equal(auto('puppy',{n:30}),true,'loss counts even without engagement');
  assert.equal(auto('puppy',{}),false,'full opening, no contact, no gate');
  assert.equal(auto('puppy',{divGateAhead:()=>true}),true,'a division gate ahead');
  assert.equal(auto('puppy',{divGateAhead:()=>true,room:0}),false,'no room, no grant');
  assert.equal(auto('eutteum',{bossEngaged:()=>true}),true);
  assert.equal(auto('click',{}),true,'usable room at a full opening: take it, no shortfall needed');
  assert.equal(auto('click',{room:2}),true,'room at the 6% reference floor');
  assert.equal(auto('click',{room:1}),false,'room below the 6% floor');
  assert.equal(auto('click',{room:0,n:20}),false,'no room, no grant');
});

test('default off: every positive situation stays silent without the setting',()=>{
  for(const [id,options] of [
    ['mungchi',{foes:[unit(10)]}], ['fox',{foes:[unit(2.7,.8,'bfoe:brute')]}], ['nabi',{foes:[unit(14)]}],
    ['penguin',{foes:crowd}], ['sprite',{foes:crowd}], ['cat',{rows:[gate(8)]}],
    ['newt',{foes:[unit(10)],specials:['sniper']}], ['puppy',{foes:[unit(10)]}], ['eutteum',{foes:[unit(10)]}],
  ]){
    const b=go(mk(id,options),{},6);
    assert.equal(casts(b),0,id);
    assert.equal(charge(b),100,id);
  }
});

const divGate=z=>({z,cells:[{op:'div',value:2,x0:3.5,x1:5}]});   // division cells carry no shot
test('Puppy grants before a division gate ahead, and not when that gate is far',()=>{
  const near=go(mk('puppy',{rows:[divGate(20)]}),AUTO,6);
  assert.equal(casts(near),1,JSON.stringify(near.cues()));
  const far=go(mk('puppy',{rows:[divGate(60)]}),AUTO,6);
  assert.equal(casts(far),0);
  assert.equal(charge(far),100);
});

// Regression (independent review of PR #622 at 95d313f0): 방울 at L32 average, base squad, both bots.
// The immediate press (the pre-HERO-AUTO behaviour) wins with 2 stars and 132 troops (129 since
// v2.123.0, where the L32 midboss fights like its region boss). The contextual run must
// match it. The 뭉치-type trigger wiped the squad here (act 2, idle 2.8 s, the third cast lost).
test('방울 L32 regression: contextual timing equals the immediate press',async()=>{
  const options=parseArgs(['--heroes','penguin','--stages','32-32','--profiles','average',
    '--timings','immediate,contextual','--squad','base']);
  const rows=await runSweep({...options,spitLead:false},content);
  assert.equal(rows.length,4);
  for(const policy of ['greedy','sloppy']){
    const imm=rows.find(r=>r.policy===policy&&r.skillTiming==='immediate');
    const ctx=rows.find(r=>r.policy===policy&&r.skillTiming==='contextual');
    assert.equal(imm.won,true,policy);
    assert.equal(imm.stars,2,policy);
    assert.equal(imm.troops,160,policy); // APPROVED-DIFF 2026-12-26: 157 → 160, the yeti now follows its snowballs down. Approved faster runner changes road timing. Immediate/contextual must still match exactly.
    assert.deepEqual({won:ctx.won,stars:ctx.stars,troops:ctx.troops,act:ctx.act},
      {won:imm.won,stars:imm.stars,troops:imm.troops,act:imm.act},policy);
  }
  const live=await runSweep(options,content);
  for(const policy of ['greedy','sloppy']){
    const [imm,ctx]=['immediate','contextual'].map(t=>live.find(r=>r.policy===policy&&r.skillTiming===t));
    assert.ok(imm.won && imm.stars>=1,JSON.stringify(imm)); // two stars before v2.140.0: this bot walks into the yeti's throws
    assert.deepEqual([ctx.won,ctx.stars,ctx.troops,ctx.act],[imm.won,imm.stars,imm.troops,imm.act]);
  }
});
