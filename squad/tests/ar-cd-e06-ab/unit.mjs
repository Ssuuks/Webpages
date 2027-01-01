import { test } from 'node:test';
import assert from 'node:assert/strict';
import { l2 as common, AFFINITY_ID } from '../../assets/catalog/battle-common.js';
import { l2, battle, bindings, bodyWeaponId } from '../../assets/catalog/battle-allies.js';
import { assembleBattleContent, shotAttackOf, shotTierOf, variantId } from '../../assets/battle/content.js';
import { bodyWeaponTuning } from '../../assets/battle/growth.js';
import { radiusOf } from '../../assets/battle/squad.js';
import { createBattle, restoreBattle } from '../../assets/battle/runtime.js';
import { createL2Session, restoreL2Session } from '../../assets/battle/l2/engine.js';

const weapons = ['rifle','shotgun','marksman'];
const specials = ['medic','sniper','rocket','flame'];
const heroes = ['mungchi','bori','nabi','fox','penguin','cat','sprite','newt','puppy','eutteum','click'];
const supports = heroes.filter(x => x !== 'click');
const def = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'tests/ar-cd-e06-ab/unit.mjs', data });
const squad = battle.find(d => d.id === 'bsquad:main').data;
const contact = { coefficient: 1, period: { value: 1, unit: 'Sec' }, range: { value: 2, unit: 'M' },
  targeting: { mode: 'target', select: 'nearest' }, filter: 'hostile', volley: { count: 1, spreadDeg: 0 },
  burst: { count: 1, interval: { value: 0, unit: 'Sec' } }, shape: { kind: 'single' },
  delivery: { kind: 'instant' }, attackType: 'l2attack:light', effects: ['l2effect:direct'] };
const C = await assembleBattleContent({ profile: 'product', l2: structuredClone([...common, ...l2, def('l2ability','ab-contact',contact),def('l2ability','ab-saw',contact)]),
  battle: structuredClone([...battle, ...weapons.map(w => def('bsquad','ab-' + w,{ ...squad, start: 1, weapon: bodyWeaponId(w) })),
    def('bfoe','ab-target',{ label:'target', defense:'human', hp:1e5, r:0.35, speed:0, attack:1, contact:{ ability:'l2ability:ab-contact', reach:1.2 } }),
    def('bsquad','ab-saw-test',{...squad,start:20,death:{...squad.death,chance:1}}),
    def('bpolicy','ab-saw',{ability:'l2ability:ab-saw',lossUnit:'hit',threat:'normal',cause:'saw'}),
    def('bfoe','ab-saw',{ label:'saw-test', defense:'human', hp:1e5, r:0.35, speed:2, attack:8, contact:{ ability:'l2ability:ab-saw', reach:1.2 } }),
    def('bfoe','ab-wide',{ label:'target', defense:'human', hp:1e5, r:1.5, speed:0, attack:1, contact:{ ability:'l2ability:ab-contact', reach:1.2 } }),
    def('bfoe','ab-contact',{ label:'contact', defense:'human', hp:1e5, r:0.35, speed:2, attack:5, contact:{ ability:'l2ability:ab-contact', reach:1.2 } }),
    def('bhero','ab-ammo-fixture',{label:'fixture',chargeMax:1,cost:1,chargePerSec:1,cd:1,passive:[{mod:'bmod:ally-eutteum-knockback'}],actions:[{kind:'timedModifier',mod:'bmod:ally-eutteum-knockback-specials',duration:2}]}),
    def('bsupport','ab-ammo-fixture',{label:'fixture',chargeMax:1,cost:1,chargePerSec:1,cd:1,passive:[{mod:'bmod:ally-eutteum-knockback-sniper'}]})]),
  affinity: AFFINITY_ID, descriptor: { app:'squad-ar-test', fixture:'cd-e06-ab' } });
const W = w => C.battle.require('bweapon',bodyWeaponId(w)).data;
const make = (o={}) => createBattle({ content:C, config:{ runId:'e06ab', seed:7, squad:o.squad ?? 'bsquad:main',
  stage:{ speed:0, rows:[], foes:[], props:[], window:{ ahead:90, back:4 }, ...o.stage },
  mode:{ win:'none' }, loadout:{ specials:[], facilities:[], specialCap:4, ...o.loadout } } });
const body = bt => bt.state().forces.body;
const slot = (bt, l2) => bt.l2view().slots(l2)[0];
function run(bt, n, input) { const cues=[]; for(let i=0;i<n && !bt.result();i++){bt.step(input);cues.push(...bt.cues());} return cues; }
const mod = (bt, ...keys) => bt.command({kind:'setMods',add:keys.map(k=>({mod:'bmod:ally-' + k,src:'test:' + k}))});
const post = { z:15, x:0, def:'bfoe:ab-target' };

test('HR2 central hero formation follows real L2 coordinates, radius and drag; supports stay at center',()=>{
  for(const h of heroes){
    const id='bhero:'+h, front=['mungchi','fox','newt'].includes(h), sign=front?1:-1;
    const b=make({loadout:{hero:id,supports:['bsupport:bori'],...(h==='click'?{referenceTroops:10}:{})}});
    const check=()=>{
      const v=b.view(), st=b.state(), p=b.l2view().entity(st.forces.hero.l2);
      assert.equal(v.hero.x,p.x);assert.equal(v.hero.z,p.z);
      assert.equal(p.x,st.squad.x);
      assert.ok(Math.abs(p.z-st.squad.z-sign*(0.55*radiusOf(st.squad.shapeN)+(sign>0?1.5:0.8)))<1e-9);
      assert.equal(p.hittable,false);
      const support=b.l2view().entity(st.forces.supports[0].l2);
      assert.equal(support.x,st.squad.x);assert.equal(support.z,st.squad.z);
    };
    check();
    for(const n of [50,200]){
      assert.ok(b.command({kind:'grantTroops',n:n-b.state().squad.n}).ok);
      run(b,2,{tx:2});check();
    }
    const copy=restoreBattle({content:C,checkpoint:structuredClone(b.checkpoint())});
    assert.deepEqual(copy.view().hero,b.view().hero);
    for(let i=0;i<12;i++){b.step({tx:-2});copy.step({tx:-2});assert.equal(b.digest(),copy.digest());}
    check();
  }
});
test('HR2 actual front hero attack reaches ahead from formation position, not squad center',()=>{
  const b=make({stage:{foes:[{...post,z:3.8}]},loadout:{hero:'bhero:fox'}});
  run(b,60);
  const h=b.state().forces.hero;
  const damage=b.l2view().ledger()[h.l2].byAbility['l2ability:ally-basic-fox']?.damage??0;
  assert.ok(damage>0,'front offset must make the enemy reachable by the actual basic attack');
});
test('HR2 rear Bori retains self-centered heal overlap with squad at capped formation radius',()=>{
  const b=make({loadout:{hero:'bhero:bori'}});
  assert.ok(b.command({kind:'grantTroops',n:190}).ok);run(b,2);
  const v=b.view(),h=b.state().forces.hero;
  assert.ok(v.hero.z<v.squad.z);
  const ab=C.l2.require('l2ability','l2ability:ally-hero-bori').data;
  assert.ok(Math.abs(v.hero.z-v.squad.z)<ab.shape.radius.value);
  assert.equal(b.l2view().entity(h.l2).hittable,false);
});

test('AB01 production compile and 35 battle bindings; Click retention remains external', () => {
  assert.equal(Object.keys(bindings).length,35);
  assert.equal(bindings['support:click'],undefined);
  const all = [...common,...l2,...battle]; const ids = new Set(all.map(d=>d.id));
  assert.equal(ids.size,all.length);
  for(const refs of Object.values(bindings)) for(const id of refs) assert.ok(ids.has(id),id);
  for(const h of heroes) assert.equal(C.battle.require('bhero','bhero:' + h).data.auto,undefined);
  for(const s of supports) assert.ok(C.battle.require('bsupport','bsupport:' + s));
});
for(const w of weapons) test('AB02 ' + w + ' ten tier boundaries, attack independent, radius capped', () => {
  const bt=make({squad:'bsquad:ab-' + w}), d=W(w);
  assert.equal(d.shotTable.length,10);
  const ns=[1,3,4,8,9,15,16,24,25,35,36,48,49,63,64,80,81,99,100,9999];
  let prev=0;
  for(const n of ns){
    if(n>bt.state().squad.n) assert.ok(bt.command({kind:'grantTroops',n:n-bt.state().squad.n}).ok);
    run(bt,1);
    const shots=Math.min(12,2+Math.floor(Math.sqrt(n)));
    assert.equal(d.shotTable[shotTierOf(d,n)].shots,shots);
    assert.equal(slot(bt,body(bt).l2).ability,variantId(d.template,shots));
    const atk=shotAttackOf(d,n);
    assert.ok(atk>=prev); const gun=bodyWeaponTuning(bodyWeaponId(w)); assert.equal(body(bt).atk,atk*gun.power/gun.bodies); prev=atk; // APPROVED-DIFF 2026-12-22: gun trade-off table; 2026-12-26: pierced bodies are paid for
    assert.ok(radiusOf(n)<=1.4);
  }
  for(const a of [d.template,...d.profiles.map(p=>p.template)]){
    const t=C.l2.require('l2ability',a).data;
    assert.equal(t.delivery.homing,undefined);
    assert.equal(t.targeting.mode,'forward');
    assert.equal(t.attackType,'l2attack:'+({rifle:'light',shotgun:'body-shotgun',marksman:'body-rifle'}[w])); // APPROVED-DIFF 2026-12-23: the squad's 소총 and 산탄총 have their own affinity rows
  }
});
for(const s of specials) test('AB03 special growth ' + s, () => {
  const bt=make({loadout:{specials:['bspecial:' + s]}}); let prev=0;
  for(let lv=1;lv<=10;lv++){
    if(lv>1) assert.ok(bt.command({kind:'levelSpecial',special:'bspecial:' + s}).ok);
    run(bt,1);
    const source=bt.state().forces.sources[0];
    const atk=bt.l2view().entity(source.l2).attack;
    assert.ok(atk>prev); prev=atk;
  }
  assert.equal(bt.command({kind:'levelSpecial',special:'bspecial:' + s}).reason,'max-level');
});
test('AB04 profile and independent riders execute with actual body',()=>{
  const bt=make({stage:{foes:[post]}});
  assert.ok(mod(bt,'ammo-pierce','ammo-shock','ammo-frost','ammo-acid','ammo-rapid','ammo-burst','ammo-execute').ok);
  run(bt,120);
  assert.equal(body(bt).profile,'pierce');
  const sl=slot(bt,body(bt).l2);
  assert.ok(sl.riders.includes('l2effect:ally-shock'));
  assert.ok(sl.riders.includes('l2effect:ally-frost'));
  assert.ok(sl.riders.includes('l2effect:ally-acid'));
  assert.ok(sl.riders.includes('l2effect:ally-burst'));
  assert.ok(sl.riders.includes('l2effect:ally-execute'));
  const cp=bt.checkpoint(), copy=restoreBattle({checkpoint:structuredClone(cp),content:C});
  for(let i=0;i<30;i++){bt.step({dir:0});copy.step({dir:0});assert.equal(copy.digest(),bt.digest());}
});
test('AB05 manual no-target spends once; redesigned supports never attack',()=>{
  const bt=make({loadout:{hero:'bhero:nabi',supports:['bsupport:nabi']}});
  run(bt,1500);
  assert.equal(bt.state().forces.hero.uses,0);
  assert.equal(bt.state().forces.supports[0].uses,0);
  const cues=run(bt,1,{skill:true});
  assert.equal(bt.state().forces.hero.uses,1);
  assert.ok(cues.some(c=>c.kind==='skillSkipped'&&c.reason==='no-target'));
  run(bt,10,{skill:true});assert.equal(bt.state().forces.hero.uses,1);
  const withTarget=make({stage:{foes:[post]},loadout:{supports:['bsupport:nabi','bsupport:penguin']}});
  run(withTarget,600);
  assert.ok(withTarget.state().forces.supports.every(s=>s.uses===0 && withTarget.l2view().slots(s.l2).length===0));
});
test('AB06 timed power, field skip and reinforcement',()=>{
  const horn=make({loadout:{hero:'bhero:mungchi'}});
  run(horn,1500);const initial=body(horn).atk;
  run(horn,1,{skill:true});run(horn,1);
  assert.equal(horn.state().forces.hero.uses,1);assert.ok(body(horn).atk>initial);
  const cat=make({loadout:{hero:'bhero:cat'}});
  run(cat,1500);run(cat,1,{skill:true});assert.equal(cat.state().forces.hero.uses,1);
  const puppy=make({loadout:{hero:'bhero:puppy'}});
  run(puppy,1700);run(puppy,1,{skill:true});   // APPROVED-DIFF (2026-12-28, user: "짤랑 28초+상자·철창 충전"): 14 s -> 28 s
  assert.equal(puppy.state().squad.n,11);   // 8% of 10 troops, at least oneassert.equal(puppy.state().squad.pool,0);
});
test('AB07 medic, Bori and support share one loss pool; no heal-generated reinforcement',()=>{
  const foe={z:1.5,x:0,def:'bfoe:ab-contact'};
  const plain=make({stage:{foes:[foe]}}), aid=make({stage:{foes:[foe]},loadout:{specials:['bspecial:medic'],hero:'bhero:bori',supports:['bsupport:bori']}});
  run(plain,600);run(aid,600);
  const p=plain.state().squad,q=aid.state().squad;
  assert.ok(p.ledger.lost>0);assert.ok(q.ledger.lost>0);
  assert.ok(q.ledger.healed>0);assert.ok(q.ledger.healed<=q.ledger.lost);
  assert.equal(q.ledger.gained,0);assert.ok(q.pool<=q.ledger.lost-q.ledger.healed);
  assert.ok(q.n>p.n);
  const empty=make({loadout:{specials:['bspecial:medic'],supports:['bsupport:bori']}});
  run(empty,600);assert.equal(empty.state().squad.n,10);
});
test('AB08 positive gate support and gate loss remain outside heal pool',()=>{
  const stage={speed:6,rows:[{z:1,cells:[{op:'add',value:5,x0:-5,x1:5}]},{z:3,cells:[{op:'add',value:-3,x0:-5,x1:5}]}]};
  const bt=make({stage,loadout:{supports:['bsupport:mungchi','bsupport:bori']}});
  run(bt,80);const q=bt.state().squad;
  assert.equal(q.n,13);assert.equal(q.pool,0);assert.equal(q.ledger.healed,0);
});

test('AB09 all seven ammo coexist; pierce and shock actually hit distinct targets',()=>{
  // Two broad on-axis targets and a nearby off-axis recipient of shock.
  const foes=[{...post,z:12,def:'bfoe:ab-wide'},{...post,x:1.8,z:13},{...post,z:15,def:'bfoe:ab-wide'}];
  const bt=make({stage:{foes},squad:'bsquad:ab-rifle'});
  assert.ok(mod(bt,'ammo-pierce','ammo-shock','ammo-burst','ammo-rapid','ammo-frost','ammo-acid','ammo-execute').ok);
  run(bt,240);
  const b=body(bt), sl=slot(bt,b.l2), stats=bt.l2view().ledger()[b.l2], log=stats.byAbility;
  assert.equal(b.profile,'pierce');
  // APPROVED-DIFF 2026-12-22 (user): frost adds a foe-only deep slow, rapid 1.25 -> 1.2.
  assert.equal(sl.riders.length,6);
  assert.equal(b.spd,1.2);
  const direct=log[sl.ability], arc=log['l2ability:ally-shock-arc'];
  assert.ok(direct.hits>stats.shots, 'pierce must strike more than one target per projectile on average: '+JSON.stringify({direct,shots:stats.shots}));
  assert.ok(arc.hits>0 && arc.damage>0,'shock must actually damage a neighbour');
  assert.equal(arc.activations,direct.hits,'one nonrecursive shock cast per direct hit');
  assert.ok(arc.hits<=arc.activations);
});

test('AB10 saw loss guard preserves special at identical first loss',()=>{
  const o={squad:'bsquad:ab-saw-test',stage:{foes:[{z:1.5,x:0,def:'bfoe:ab-saw'}]},loadout:{specials:['bspecial:sniper']}};
  const plain=make(o), protectedRun=make(o);
  assert.ok(mod(protectedRun,'saw-special-guard').ok);
  for(const bt of [plain,protectedRun]) for(let i=0;i<120&&!bt.state().squad.ledger.lost;i++) run(bt,1);
  const a=plain.state().squad,b=protectedRun.state().squad;
  assert.ok(a.ledger.byCause.saw.lost>=4);
  assert.equal(a.n,b.n);
  assert.equal(a.sp.length,0);
  assert.equal(b.sp.length,1);
});

const flameKey = lv => 'l2ability:ally-special-flame' + (lv===1?'':'-lv'+lv);
const flameStat = bt => {
  const src=bt.state().forces.sources[0];
  return bt.l2view().ledger()[src.l2].byAbility[slot(bt,src.l2).ability] ?? {activations:0,hits:0,damage:0};
};
const addLv = (bt,kind,lv) => {
  for(let i=1;i<lv;i++) assert.ok(bt.command({kind:'levelSpecial',special:'bspecial:'+kind}).ok);
};
const hpByFoe = bt => bt.state().foes.active.map(f=>bt.l2view().entity(f.l2).hp);
for(const lv of [1,2,3]) test('AB11 flame Lv'+lv+' actual activation, multiple area pulses and two distinct enemies damaged',()=>{
  const stage={foes:[{...post,x:2.2},{...post,x:3.5}]};
  const control=make({stage,squad:'bsquad:main'});
  const bt=make({stage,squad:'bsquad:main',loadout:{specials:['bspecial:flame']}});
  addLv(bt,'flame',lv);
  run(control,360);
  const cues=run(bt,360),src=bt.state().forces.sources[0],id=flameKey(lv);
  assert.equal(slot(bt,src.l2).ability,id);
  const stat=flameStat(bt);
  assert.ok(stat.activations>0 && stat.damage>0,JSON.stringify(stat));
  // A single victim could take at most 5 hits per activation; more requires actual area hits.
  assert.ok(stat.hits>5*stat.activations,JSON.stringify(stat));
  const baseline=hpByFoe(control), actual=hpByFoe(bt);
  assert.equal(actual.length,2);
  assert.ok(actual.every((hp,i)=>hp<baseline[i]),JSON.stringify({actual,baseline}));
  assert.ok(cues.some(c=>c.kind==='allied'&&c.ability===id&&c.ok));
  assert.ok(!cues.some(c=>c.kind==='allied'&&c.ability===id&&c.reason==='invalid-aim'));
  const copy=restoreBattle({checkpoint:bt.checkpoint(),content:C});
  assert.deepEqual(run(bt,180),run(copy,180));assert.equal(bt.digest(),copy.digest());
});
test('AB12 flame point range excludes body-edge-only targets; eligible near target still attacked',()=>{
  const far=[{...post,z:21,x:-0.5,def:'bfoe:ab-wide'},{...post,z:21,x:0.5,def:'bfoe:ab-wide'}];
  const opts={squad:'bsquad:main',loadout:{specials:['bspecial:flame']}};
  const none=make({...opts,stage:{foes:far}});
  const emptyCues=run(none,360);
  assert.equal(flameStat(none).activations,0);
  assert.ok(!emptyCues.some(c=>c.kind==='allied'&&c.ability===flameKey(1)),'invalid centre should not be queued');
  const bt=make({...opts,stage:{foes:[post,...far]}});
  const cues=run(bt,360);
  assert.ok(flameStat(bt).activations>0&&flameStat(bt).damage>0);
  assert.ok(!cues.some(c=>c.kind==='allied'&&c.ability===flameKey(1)&&['invalid-aim','out-of-range'].includes(c.reason)));
  const exact=make({...opts,stage:{foes:[{...post,z:20}]}});
  run(exact,360);assert.ok(flameStat(exact).activations>0);
});
for(const kind of ['sniper','rocket']) test('AB13 '+kind+' entity-target execution remains functional',()=>{
  const bt=make({stage:{foes:[post]},loadout:{specials:['bspecial:'+kind]}});
  run(bt,360);
  const stat=flameStat(bt);
  assert.ok(stat.activations>0&&stat.damage>0,JSON.stringify(stat));
});


test('HR-AMMO1 general pool replacement and private knockback modules, no commands or forged restore',()=>{
  assert.ok(bindings['ammo:execute']);
  assert.equal(bindings['ammo:cure'],undefined);
  assert.equal(Object.keys(bindings).filter(k=>k.startsWith('ammo:')).length,7);
  assert.ok(!Object.keys(bindings).some(k=>/knockback/.test(k)));
  const bt=make({loadout:{hero:'bhero:ab-ammo-fixture',supports:['bsupport:ab-ammo-fixture'],specials:['bspecial:sniper','bspecial:rocket','bspecial:medic']}});
  const [sniper,rocket,medic]=bt.state().forces.sources;
  const kb='l2effect:ally-knockback';
  assert.ok(slot(bt,body(bt).l2).riders.includes(kb));
  assert.ok(slot(bt,sniper.l2).riders.includes(kb));
  assert.ok(!slot(bt,rocket.l2).riders.includes(kb));
  assert.ok(!slot(bt,medic.l2).riders.includes(kb));
  const before=bt.digest();
  for(const k of ['eutteum-knockback','eutteum-knockback-specials','eutteum-knockback-sniper']) assert.equal(mod(bt,k).reason,'kit-only-mod');
  assert.equal(bt.digest(),before);
  run(bt,62,{skill:true});
  assert.ok(slot(bt,rocket.l2).riders.includes(kb));
  assert.equal(slot(bt,sniper.l2).riders.filter(x=>x===kb).length,1);
  assert.ok(!slot(bt,medic.l2).riders.includes(kb));
  const copy=restoreBattle({content:C,checkpoint:bt.checkpoint()});
  run(bt,150);run(copy,150);assert.equal(bt.digest(),copy.digest());
  assert.ok(!slot(bt,rocket.l2).riders.includes(kb));
  const tampered=structuredClone(bt.checkpoint());
  tampered.mods.push({mod:'bmod:ally-eutteum-knockback',owner:'cmd',src:'test:forged',lv:1,left:null,uses:null});
  assert.throws(()=>restoreBattle({content:C,checkpoint:tampered}),/kit-only/);
});
test('HR-AMMO2 actual execute and knockback effects, label/HP/boss protection and deterministic replay',()=>{
  const spec=(label,team,hp,extra={})=>({label,team,defense:'human',vitals:'hp',hp,maxHp:100,x:0,z:team==='ally'?0:3,r:0.3,attack:1,attackSpeed:1,moveSpeed:0,killable:true,displaceable:true,hittable:true,guidance:'none',abilities:[],reactions:[],...extra});
  const create=(label,hp,rider,seed=1,extra={})=>{
    const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed});
    const target=s.spawn(spec(label,'enemy',hp,extra));
    const src=s.spawn(spec('test','ally',100,{abilities:[{ability:'l2ability:ab-contact',auto:false,riders:[rider]}]}));
    // contact range 2m plus target radius; bring target into range.
    s.move(target,0,1.5);
    return {s,target,src};
  };
  const fire=x=>{assert.ok(x.s.activate(x.src,'l2ability:ab-contact',{targetId:x.target}).ok);return x.s.drainEvents();};
  const exec='l2effect:ally-execute', kb='l2effect:ally-knockback';
  const low=create('foe',11,exec);assert.ok(fire(low).some(x=>x.type==='kill'&&x.cause==='execute'));
  for(const [label,hp,extra] of [['foe',30,{}],['boss',5,{killable:false,displaceable:false}],['prop',5,{}]]){
    const x=create(label,hp,exec,1,extra);assert.ok(!fire(x).some(e=>e.type==='kill'));assert.ok(x.s.entity(x.target).alive);
  }
  let seen=0;
  for(let seed=1;seed<=128;seed++){
    const x=create('foe',100,kb,seed), y=restoreL2Session({catalog:C.l2,snapshot:x.s.snapshot()});
    const ev=fire(x);assert.ok(y.activate(x.src,'l2ability:ab-contact',{targetId:x.target}).ok);assert.deepEqual(y.drainEvents(),ev);
    assert.equal(x.s.digest(),y.digest());
    if(ev.some(e=>e.type==='displace')) {seen++;assert.ok(x.s.entity(x.target).z>1.5);}
    for(const label of ['boss','prop']){
      const q=create(label,100,kb,seed);assert.ok(!fire(q).some(e=>e.type==='displace'));
    }
  }
  assert.ok(seen>0,'actual knockback must occur');
});

for (const h of heroes) test('HR production '+h+' basic damages a live target, levels scale, manual cast executes',()=>{
 const id='bhero:'+h, label='l2ability:ally-basic-'+h, foes=[{...post,z:h==='puppy'?6:2.8}];
 const at=lv=>make({stage:{foes},loadout:{hero:id,kitLevels:{[id]:lv},...(h==='click'?{referenceTroops:10}:{})}});
 const lo=at(1),hi=at(10);
 const lowAtk=lo.state().forces.hero.atk, highAtk=hi.state().forces.hero.atk;
 assert.ok(highAtk>lowAtk);assert.equal(hi.state().forces.hero.uses,0);
 run(lo,120);run(hi,120);
 const damage=b=>b.l2view().ledger()[b.state().forces.hero.l2].byAbility?.[label]?.damage;
 assert.ok(damage(lo)>0,JSON.stringify(lo.l2view().ledger()));assert.ok(damage(hi)>damage(lo));
 assert.equal(hi.state().forces.hero.uses,0);
 const b=make({loadout:{hero:id,kitLevels:{[id]:10},...(h==='click'?{referenceTroops:20}:{})}});
 run(b,h==='puppy'?1700:1380);   // 짤랑 charges in 28 s (2026-12-28)
 const before=b.state().squad.n, cues=run(b,1,{skill:true});
 assert.equal(b.state().forces.hero.uses,1);
 assert.ok(cues.some(c=>c.kind==='allied'&&c.what==='skill'&&c.ok));
 if(h==='click'||h==='puppy') assert.equal(b.state().squad.n,before+Math.max(1,Math.floor(before*0.197)));
 const copy=restoreBattle({content:C,checkpoint:structuredClone(b.checkpoint())});
 run(copy,60);run(b,60);assert.equal(copy.digest(),b.digest());
});
test('HR production targeted support: only sniper grows; Medic power scales; no synthetic attacks',()=>{
 const loadout={specials:['bspecial:sniper','bspecial:rocket','bspecial:medic'],hero:'bhero:bori'};
 const s=make({loadout}),b=make({loadout:{...loadout,supports:['bsupport:nabi','bsupport:cat'],
   kitLevels:{'bsupport:nabi':8,'bsupport:cat':8,'bhero:bori':8}}});
 const sources=t=>Object.fromEntries(t.state().forces.sources.map(e=>[e.def,e]));
 const a=sources(s),q=sources(b);
 assert.ok(q['bspecial:sniper'].atk>a['bspecial:sniper'].atk);assert.ok(q['bspecial:sniper'].spd>1);
 assert.equal(q['bspecial:rocket'].atk,a['bspecial:rocket'].atk);assert.equal(q['bspecial:rocket'].spd,1);
 assert.ok(q['bspecial:medic'].atk>a['bspecial:medic'].atk);
 for(const x of b.state().forces.supports) assert.deepEqual(b.l2view().slots(x.l2),[]);
});
test('HR grant follows the troops now, not the launch reference; defense substitutions and allowed amplification stay deterministic',()=>{
 const b=make({loadout:{hero:'bhero:click',referenceTroops:100,supports:['bsupport:puppy','bsupport:penguin','bsupport:cat']}});
 const b2=make({loadout:{hero:'bhero:click',referenceTroops:100,supports:['bsupport:puppy','bsupport:penguin','bsupport:cat']}});
 assert.equal(b2.command({kind:'grantTroops',n:100}).ok,true);
 for(const x of [b,b2])run(x,1400);
 const before=[b.state().squad.n,b2.state().squad.n];
 for(const x of [b,b2])run(x,1,{skill:true});
 assert.ok(before[1]>before[0]);assert.ok(b2.state().squad.n-before[1]>b.state().squad.n-before[0]);
 const d=make({loadout:{hero:'bhero:cat',supports:['bsupport:mungchi'],kitMode:'defense'}});
 assert.ok(d.state().forces.body.atk>body(make()).atk);
 run(d,1020);
 const cues=run(d,1,{skill:true});
 assert.ok(cues.some(c=>c.kind==='modOn'&&c.mod==='bmod:ally-cat-siege'));
 assert.ok(!cues.some(c=>c.kind==='fieldAction'));
});

// #297 regression: user-facing role identity is separate from saved roster slots.
test('body guns are exactly SMG, shotgun, rifle; special sniper remains separate', () => {
  assert.deepEqual(C.battle.list('bweapon').map(x=>x.id).sort(),['bweapon:rifle','bweapon:shotgun','bweapon:smg']);
  assert.equal(squad.weapon,'bweapon:smg');
  assert.equal(bodyWeaponId('rifle'),'bweapon:smg');
  assert.equal(bodyWeaponId('marksman'),'bweapon:rifle');
  assert.equal(C.l2.require('l2ability','l2ability:ally-special-sniper').data.attackType,'l2attack:sniper');
});


/* CD-HR2: production abilities, not fixture-only effects. */
const hr2spec=(label,team,x,z,extra={})=>({label,team,defense:'human',vitals:'hp',hp:100,maxHp:100,x,z,r:0.3,attack:2,attackSpeed:1,moveSpeed:0,killable:true,displaceable:true,hittable:true,guidance:'none',abilities:[],reactions:[],...extra});
const hr2session=key=>{
  const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7}),ab='l2ability:ally-basic-'+key;
  const src=s.spawn(hr2spec('hero','ally',0,0,{abilities:[{ability:ab,auto:false}]}));
  return {s,ab,src};
};
const hr2step=(s,n)=>{for(let i=0;i<n;i++)s.step();};
test('HR2 crossbow is one projectile that pierces three aligned targets, never grants body ammo',()=>{
  const {s,ab,src}=hr2session('cat');
  const ids=[4,8,12,16].map(z=>s.spawn(hr2spec('foe','enemy',0,z)));
  assert.ok(s.activate(src,ab,{targetId:ids[0]}).ok);
  hr2step(s,120);
  const hp=ids.map(id=>s.entity(id).hp);
  assert.ok(hp[0]<hp[1]&&hp[1]<hp[2]&&hp[2]<100,JSON.stringify(hp));
  assert.equal(hp[3],100);
  assert.equal(C.battle.require('bhero','bhero:cat').data.passive[0].mod,'bmod:ally-cat-passive');
});
test('HR2 root snare damages and restricts movement, not attacks or bosses; expires',()=>{
  const {s,ab,src}=hr2session('sprite');
  const target=s.spawn(hr2spec('foe','enemy',0,8,{moveSpeed:3}));
  const boss=s.spawn(hr2spec('boss','enemy',0.6,8,{moveSpeed:3}));
  assert.ok(s.activate(src,ab,{x:0,z:8}).ok);
  assert.ok(s.entity(target).hp<100);
  assert.equal(s.entity(target).canMove,false);
  assert.equal(s.entity(target).canAttack,true);
  assert.equal(s.entity(boss).canMove,true);
  hr2step(s,60);
  assert.equal(s.entity(target).canMove,true);
  assert.equal(s.projectiles().length,0);
});
test('HR2 attack captain hits and roots each initial ordinary enemy once for two seconds; no field',()=>{
  const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7});
  const ab='l2ability:ally-hero-sprite', src=s.spawn(hr2spec('hero','ally',0,0,{abilities:[{ability:ab,auto:false}]}));
  const targets=[-1,1].map(x=>s.spawn(hr2spec('foe','enemy',x,8)));
  const boss=s.spawn(hr2spec('boss','enemy',0,8));
  const outside=s.spawn(hr2spec('foe','enemy',6,8));
  assert.ok(s.activate(src,ab,{x:0,z:8}).ok);
  const events=s.drainEvents();
  for(const id of targets){
    assert.equal(events.filter(e=>e.type==='hit'&&e.tgt===id&&e.ab===ab).length,1);
    assert.equal(events.find(e=>e.type==='hit'&&e.tgt===id&&e.ab===ab).amount,2*5.95);
    assert.equal(s.entity(id).canMove,false);
    assert.equal(s.entity(id).canAttack,true);
  }
  assert.equal(s.entity(boss).canMove,true);
  assert.equal(s.entity(boss).canAttack,true);
  assert.equal(s.entity(outside).hp,100);
  assert.equal(s.pending().length,0);
  assert.deepEqual(events.filter(e=>e.type==='shapeFx'&&e.ab===ab).map(e=>e.phase),['instant']);
  const late=s.spawn(hr2spec('foe','enemy',0,8));
  hr2step(s,119);
  for(const id of targets)assert.equal(s.entity(id).canMove,false);
  assert.equal(s.entity(late).canMove,true);
  assert.equal(s.entity(late).hp,100);
  hr2step(s,1);
  for(const id of targets)assert.equal(s.entity(id).canMove,true);
  assert.equal(s.drainEvents().filter(e=>e.type==='hit'&&e.ab===ab).length,0);
});
test('HR2 defense captain keeps the frost field without inheriting attack root',()=>{
  const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7});
  const ab='l2ability:ally-hero-sprite-defense';
  const src=s.spawn(hr2spec('hero','ally',0,0,{abilities:[{ability:ab,auto:false}]}));
  const foe=s.spawn(hr2spec('foe','enemy',0,8,{moveSpeed:1}));
  assert.ok(s.activate(src,ab,{x:0,z:8}).ok);
  assert.ok(s.pending().length>0);
  hr2step(s,22);
  assert.ok(s.entity(foe).hp<100);
  assert.equal(s.entity(foe).moveSpeed,0.75);
  assert.equal(s.entity(foe).canMove,true);
});
test('HR2 fixed erosion area pulls toward area center, clamps, respects immunity, replays pending pulses',()=>{
  const {s,ab,src}=hr2session('puppy');
  const a=s.spawn(hr2spec('foe','enemy',2,8)),b=s.spawn(hr2spec('foe','enemy',-0.2,8));
  const c=s.spawn(hr2spec('foe','enemy',0,8)),imm=s.spawn(hr2spec('foe','enemy',-1.8,8,{displaceable:false}));
  const boss=s.spawn(hr2spec('boss','enemy',1,8));
  const ally=s.spawn(hr2spec('friend','ally',0.5,8));
  assert.ok(s.activate(src,ab,{x:0,z:8}).ok);
  assert.ok(s.pending().length>0);
  const copy=restoreL2Session({catalog:C.l2,snapshot:s.snapshot()});
  s.drainEvents();copy.drainEvents();
  for(let i=0;i<90;i++){s.step();copy.step();assert.equal(s.digest(),copy.digest());assert.deepEqual(s.drainEvents(),copy.drainEvents());}
  assert.ok(Math.abs(s.entity(a).x)<1e-8);assert.ok(Math.abs(s.entity(b).x)<1e-8);
  assert.equal(s.entity(c).x,0);assert.equal(s.entity(a).z,8);
  assert.equal(s.entity(imm).x,-1.8);assert.equal(s.entity(boss).x,1);assert.equal(s.entity(ally).x,0.5);
  assert.ok(s.entity(a).hp<100);assert.equal(s.entity(boss).hp,100);
  assert.equal(s.pending().length,0);
});
// 2026-12-28: 방울의 포격 요청은 1초 뒤에 떨어진다. 쏜 순간의 자리를 겨누면 걸어 내려오는 보스와 적이 이미 지나가 한 발도 안 맞았다.
test('the radio barrage lands where a walking target will be; a standing one is still hit in place',()=>{
  for(const speed of [.01,3,5]){
    const b=createBattle({content:C,config:{runId:'lead',seed:7,squad:'bsquad:main',stage:{speed:0,rows:[],foes:[{...post,z:26,speed,hp:1e6}],props:[],window:{ahead:90,back:4}},
      mode:{win:'none'},initial:{heroCharge:100},loadout:{hero:'bhero:penguin',specials:[],facilities:[],specialCap:4}}});
    run(b,30);
    const cues=[...run(b,1,{skill:true}),...run(b,120)];
    assert.ok(cues.some(c=>c.kind==='allied'&&c.what==='skill'&&c.ok),'no cast at '+speed);
    const hits=cues.filter(c=>c.kind==='heroSkillVfx'&&c.phase==='hit').length;
    assert.equal(hits,6,'speed '+speed);
  }
});
test('HR2 personal impact does not mutate shared 10% rider; newt and click use forward area knockback',()=>{
  const personal=C.l2.require('l2effect','l2effect:ally-personal-impact').data;
  const shared=C.l2.require('l2effect','l2effect:ally-knockback').data;
  assert.equal(personal.chance,undefined);assert.equal(shared.chance,0.1);
  const {s,ab,src}=hr2session('eutteum'),foe=s.spawn(hr2spec('foe','enemy',0,8));
  assert.ok(s.activate(src,ab,{targetId:foe}).ok);hr2step(s,60);
  assert.ok(s.entity(foe).z>8);assert.ok(s.entity(foe).hp<100);
  for(const key of ['newt','click']){
    const {s,ab,src}=hr2session(key);
    const a=s.spawn(hr2spec('foe','enemy',0,3)),b=s.spawn(hr2spec('foe','enemy',1,3));
    const boss=s.spawn(hr2spec('boss','enemy',-1,3));
    assert.ok(s.activate(src,ab).ok);
    assert.ok(s.entity(a).z>3&&s.entity(b).z>3);assert.equal(s.entity(boss).z,3);
    assert.equal(s.projectiles().length,0);
  }
});

test('HR2 battle exposes real area pulses and impact coordinates without synthetic projectiles',()=>{
  for(const [id,key,count] of [['penguin','radioBarrage',1],['puppy','erosionTrap',3]]){
    const b=make({stage:{foes:[post]},loadout:{hero:'bhero:'+id}});
    const cues=[];let shot=false;
    for(let i=0;i<80;i++){b.step();cues.push(...b.cues());shot ||= b.view().projectiles.some(p=>p.source==='hero');}
    const fx=cues.filter(c=>c.kind==='heroBasicVfx'&&c.visualKey===key&&c.phase==='pulse');
    assert.deepEqual(fx.slice(0,count).map(c=>[c.x,c.z,c.pulse]),Array.from({length:count},(_,k)=>[0,15,k]),id);
    assert.equal(shot,false,id);
  }
  const b=make({stage:{foes:[post]},loadout:{hero:'bhero:cat'}});
  b.step();
  const bolt=b.view().projectiles.find(p=>p.source==='hero');
  assert.equal(bolt?.visualKey,'crossbowBolt');
  assert.equal(bolt?.ability,'l2ability:ally-basic-cat');
});

test('HR2 fixed erosion chooses clear ground ahead, not a nearer target inside the squad footprint',()=>{
  const near={...post,x:1.6,z:1};
  const b=make({stage:{foes:[near,post]},loadout:{hero:'bhero:puppy'}});
  const pulses=run(b,80).filter(c=>c.kind==='heroBasicVfx'&&c.phase==='pulse');
  assert.deepEqual(pulses.map(c=>[c.x,c.z,c.pulse]),[[0,15,0],[0,15,1],[0,15,2]]);
  const closeOnly=make({stage:{foes:[near]},loadout:{hero:'bhero:puppy'}});
  assert.ok(!run(closeOnly,80).some(c=>c.kind==='heroBasicVfx'&&c.phase==='pulse'));
});

test('Join basic stats come from the current combat catalog, for all eleven heroes', async () => {
  const {heroBasicStats} = await import('../../assets/matesview.js');
  const {heroDps,attackForDps}=await import('../../assets/battle/growth.js');
  for (const key of heroes) {
    const kit = battle.find(d => d.id === 'bhero:' + key).data;
    const a = l2.find(d => d.id === kit.basic.ability).data;
    for (const level of [1, 4, 10]) {
      assert.deepEqual(heroBasicStats(key, level), {
        power: attackForDps(heroDps({n:100,peak:100,captain:'bhero:'+key,grade:kit.power.attackScale[level-1]/kit.power.attackScale[0]}),a)*a.coefficient, period: a.period.value, range: a.range.value
      });
    }
  }
  assert.equal(heroBasicStats('not-a-captain', 1), null);
  assert.deepEqual(heroBasicStats('mungchi', 1), {power: 22, period: 1.1, range: 22});
});

test('Iseul and Jjallang join notes match their current sortie skills', async () => {
  const {joinCombatNotes} = await import('../../assets/matesview.js');
  const iseul = joinCombatNotes('sprite', 1);
  assert.equal(iseul.skill, '적이 몰린 곳을 공격 · 일반 적 2초 발 묶임 (공격 가능) · 스킬 충전 16초');
  assert.match(iseul.passive, /길의 위험물에 잃는 병력 −50%/);
  assert.match(joinCombatNotes('puppy', 1).skill, /지금 병력의 8% 즉시.*스킬 충전 28초$/);   // APPROVED-DIFF (2026-12-28): 14 s -> 28 s
  assert.match(joinCombatNotes('puppy', 10).skill, /지금 병력의 19.7% 즉시/);
  assert.match(joinCombatNotes('puppy', 1).passive, /병력 \+65%/);
  assert.match(joinCombatNotes('bori', 1).skill, /구간 최고 병력의 2% 즉시 회복.*최소 6명.*전투 손실만/);
});

test('Moru receipt shares the detail skill shout and describes the live kit', async () => {
  const {joinCardQuote, joinCombatNotes, leadSkillShout} = await import('../../assets/matesview.js');
  const {HEROES} = await import('../../assets/roster.js');
  const fresh = {mates: {fox: {}}};
  const bonded = {...fresh, bond: {fox: {s: 5}}};
  const quote = joinCardQuote(fresh, 'fox');
  assert.equal(quote, '들어와 봐. 카운터 간다!');
  assert.equal(quote, leadSkillShout(fresh, 'fox'));
  assert.doesNotMatch(quote, /맞는 건 자신 있어요/);
  assert.notEqual(leadSkillShout(bonded, 'fox'), quote, 'the unlocked shout uses the same resolver');
  assert.equal(joinCardQuote(bonded, 'fox'), leadSkillShout(bonded, 'fox'));
  assert.equal(joinCardQuote(fresh, 'mungchi'), HEROES.mungchi.line);
  const first = joinCombatNotes('fox', 1);
  assert.equal(first.skill, '앞의 적 4m 밀치기 · 3초간 충돌로 잃는 병력 −45% · 스킬 충전 15초'); // APPROVED-DIFF #749: counter knockback 2m → 4m.
  assert.match(first.passive, /5% 확률로 피해 2배/);
  assert.equal(first.supportName, '대장 화력');
  assert.match(first.support, /대장 공격력 \+10%/);
  assert.match(joinCombatNotes('fox', 2, 3).skill, /47\.8%/, 'CD-HR2 2026-12-21: Lv10 cap 70%, Lv2 0.4778');
  assert.match(joinCombatNotes('fox', 2, 3).support, /17%/);
});

test('forward melee and sonic basics hold their cooldown for a target actually inside the cone',()=>{
  for(const key of ['fox','newt','click']){
    const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7}), ab='l2ability:ally-basic-'+key;
    const d=C.l2.require('l2ability',ab).data;
    const src=s.spawn(hr2spec('hero','ally',0,0,{abilities:[{ability:ab,auto:true}]}));
    const side=s.spawn(hr2spec('foe','enemy',d.range.value*.6,.1));
    s.step();
    assert.equal(s.drainEvents().filter(e=>e.ab===ab&&e.type==='activate').length,0,key);
    assert.equal(s.entity(side).hp,100,key);
    const target=s.spawn(hr2spec('foe','enemy',0,2.5));
    s.step();
    assert.ok(s.entity(target).hp<100,key+' must hit on the first eligible tick');
  }
});

test('Yeongcha intercepts an approaching enemy before it reaches the front line',()=>{
  const b=make({stage:{speed:10,foes:[{...post,def:'bfoe:ab-contact',x:0,z:10}]},loadout:{hero:'bhero:newt'}});
  let swing=null,bite=null;
  for(let i=0;i<50&&!b.result();i++){
    b.step();
    for(const c of b.cues()){
      if(c.kind==='heroBasicVfx'&&c.phase==='hit'&&swing===null)swing=b.view().tick;
      if(c.kind==='contact'&&c.ok&&bite===null)bite=b.view().tick;
    }
  }
  assert.ok(swing!==null,JSON.stringify({swing,bite}));
  assert.ok(swing<=10,JSON.stringify({swing,bite}));
  assert.ok(bite===null||swing<bite,JSON.stringify({swing,bite}));
});

test('melee reach and knockback are real, staggered, forward only, and exclude bosses',()=>{
  for(const [key,range,push] of [['fox',9,1.2],['newt',10,3.5]]){
    const {s,ab,src}=hr2session(key);
    const ahead=s.spawn(hr2spec('foe','enemy',0,range-.8));
    const behind=s.spawn(hr2spec('foe','enemy',0,-3));
    const outside=s.spawn(hr2spec('foe','enemy',0,range+2));
    const boss=s.spawn(hr2spec('boss','enemy',0,range-1,{displaceable:false}));
    assert.ok(s.activate(src,ab).ok);
    assert.ok(s.entity(ahead).hp<100,key);
    assert.ok(Math.abs(s.entity(ahead).z-(range-.8+push))<1e-8,key);
    assert.equal(s.entity(behind).hp,100);
    assert.equal(s.entity(outside).hp,100);
    assert.equal(s.entity(boss).z,range-1);
    assert.equal(s.projectiles().length,0);
    if(key==='fox'){
      hr2step(s,21);s.place(ahead,0,range-.8);
      assert.ok(s.activate(src,ab).ok);
      assert.equal(s.entity(ahead).z,range-.8,'same target cannot be repeatedly knockback locked by fast punches');
    }
  }
  const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7}),ab='l2ability:ally-hero-fox';
  const src=s.spawn(hr2spec('hero','ally',0,0,{abilities:[{ability:ab,auto:false}]}));
  const foe=s.spawn(hr2spec('foe','enemy',0,8));
  assert.ok(s.activate(src,ab).ok);
  assert.ok(s.entity(foe).hp<100);assert.equal(s.entity(foe).z,12);
});

test('Nabi re-aims every straight burst shot when the target or shooter moves, without homing',()=>{
  for(const move of ['stationary','target','shooter']){
    const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7}),ab='l2ability:ally-hero-nabi';
    const src=s.spawn(hr2spec('hero','ally',0,0,{attack:1,abilities:[{ability:ab,auto:false}]}));
    const f=s.spawn(hr2spec('foe','enemy',0,20,{hp:1000,maxHp:1000}));
    assert.ok(s.activate(src,ab,{targetId:f}).ok);
    for(let i=0;i<14;i++){s.step();s.drainEvents();}
    if(move==='target')s.place(f,2,20);if(move==='shooter')s.place(src,2,0);
    const copy=restoreL2Session({catalog:C.l2,snapshot:s.snapshot()});
    for(let i=0;i<160;i++){s.step();copy.step();assert.equal(s.digest(),copy.digest());assert.deepEqual(s.drainEvents(),copy.drainEvents());}
    assert.equal(s.ledger()[src].byAbility[ab].hits,8,move);
    assert.equal(s.snapshot().work,0);
  }
  const d=C.l2.require('l2ability','l2ability:ally-hero-nabi').data;
  assert.equal(d.burst.count,8);assert.equal(d.burst.interval.value,.35);assert.equal(d.delivery.homing,undefined);
  assert.equal(d.burst.reaim,true);
  assert.equal(C.l2.require('l2ability','l2ability:ally-basic-nabi').data.burst.reaim,undefined);
});

test('Nabi picks the strongest remaining forward target and skips empty launches; no queued projectile leak',()=>{
 for(const replacement of [false,true]) {
   const s=createL2Session({catalog:C.l2,affinity:AFFINITY_ID,seed:7}),ab='l2ability:ally-hero-nabi';
   const src=s.spawn(hr2spec('hero','ally',0,0,{attack:1,abilities:[{ability:ab,auto:false}]}));
   const f=s.spawn(hr2spec('foe','enemy',0,20,{hp:3,maxHp:3}));
   const weak=replacement?s.spawn(hr2spec('foe','enemy',-3,15,{hp:50,maxHp:50})):null;
   const strong=replacement?s.spawn(hr2spec('foe','enemy',3,20,{hp:1000,maxHp:1000})):null;
   const behind=s.spawn(hr2spec('foe','enemy',0,-4,{hp:2000,maxHp:2000}));
   assert.ok(s.activate(src,ab,{targetId:f}).ok);
   hr2step(s,180);
   assert.equal(s.ledger()[src].byAbility[ab].hits,replacement?8:1);
   if(replacement){assert.ok(s.entity(strong).hp<1000);assert.equal(s.entity(weak).hp,50);}
   assert.equal(s.entity(behind).hp,2000);
   assert.equal(s.snapshot().work,0);
 }
});

test('Bangul basic and radio barrage select only ahead of the squad, in campaign and defense',()=>{
  for (const kitMode of ['attack','defense']) {
    const scenario = foes => createBattle({content:C,config:{runId:'bangul-ahead',seed:7,squad:'bsquad:main',
      stage:{speed:0,rows:[],foes,props:[],window:{ahead:90,back:4}},
      mode:{win:'none'},initial:{heroCharge:100},loadout:{hero:'bhero:penguin',kitMode,specials:[],facilities:[],specialCap:4}}});
    const rear={...post,z:-1,x:2}, same={...post,z:0,x:-2}, front={...post,z:15,x:2};
    const behind=scenario([rear,same]);
    const none=run(behind,90,{autoSkill:true});
    assert.ok(behind.state().foes.active.length>0, 'rear enemy still present');
    assert.equal(none.filter(c=>c.kind==='heroBasicVfx'||c.kind==='heroSkillVfx').length,0,kitMode+' rear only');
    assert.equal(behind.state().forces.hero.uses,0,kitMode+' no empty auto cast');
    const manual=run(behind,1,{skill:true});
    assert.ok(manual.some(c=>c.kind==='skillSkipped'&&c.reason==='no-target'),kitMode+' rear-only manual skipped');
    assert.equal(run(behind,80).filter(c=>c.kind==='heroBasicVfx'||c.kind==='heroSkillVfx').length,0);
    const both=scenario([rear,same,front]);
    const fired=run(both,120,{autoSkill:true});
    const basic=fired.filter(c=>c.kind==='heroBasicVfx'&&c.phase==='pulse');
    const skill=fired.filter(c=>c.kind==='heroSkillVfx'&&c.phase==='pulse');
    assert.ok(basic.length>0&&skill.length===6,kitMode+' existing attacks fire');
    assert.ok([...basic,...skill].every(c=>c.z===front.z),kitMode+' only the forward point');
    assert.ok(fired.some(c=>c.kind==='heroBasicVfx'&&c.phase==='hit'),kitMode+' basic hit');
    assert.ok(fired.some(c=>c.kind==='heroSkillVfx'&&c.phase==='hit'),kitMode+' skill hit');
  }
});
