import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {createL2Session,restoreL2Session} from '../../assets/battle/l2/engine.js';
import {specialLevel,shotAttackOf,shotTierOf} from '../../assets/battle/content.js';
import {C1_ALLIED_BALANCE,bodyDirectMul,captainDirectMul,specialDirectMul,nominalDps} from '../../assets/battle/damage-balance.js';

const content=await createProductBattleContent();
const find=(ns,id)=>content.battle.require(ns,ns+':'+id).data;
const ability=id=>content.l2.require('l2ability',id).data;
const smg=find('bweapon','smg'), shotgun=find('bweapon','shotgun'), rifle=find('bweapon','rifle');
const troops=[10,50,100,500,1000,9999];
const body=(weapon,n,level)=>bodyDirectMul({weapon,ability:ability(weapon.template),n,level})*
  nominalDps(ability(weapon.template))*weapon.shotTable[shotTierOf(weapon,n)].shots*shotAttackOf(weapon,n);
const hero=(def,n,level)=>{
  const kit=find('bhero',def), a=ability(kit.basic.ability);
  return captainDirectMul({kit,def,weapon:smg,ability:a,level})*nominalDps(a)*kit.power.attackScale[0]*(1+kit.power.troopInfluence*(shotAttackOf(smg,n)-1));
};
const specialist=(def,n,level)=>{
  const L=specialLevel(find('bspecial',def),1),a=ability(L.ability);
  return specialDirectMul({def,weapon:smg,ability:a,reference:{scale:L.attackScale,ability:a},level})*nominalDps(a)*L.attackScale*shotAttackOf(smg,n);
};

test('C1 direct balance is monotonic, with a close-range shotgun premium and a long-range rifle tradeoff',()=>{
  for(const level of [1,35,60,95,115])for(const w of [smg,shotgun,rifle]){
    const vals=troops.map(n=>body(w,n,level));
    vals.forEach((d,i)=>assert.ok(Number.isFinite(d)&&d>0&&(!i||d>vals[i-1]),[w.role,level,...vals]));
  }
  for(const level of [1,35,95]){
    assert.ok(body(shotgun,1000,level)>body(smg,1000,level)*1.16);
    assert.ok(body(rifle,1000,level)<body(smg,1000,level));
    assert.ok(ability(rifle.template).range.value>ability(shotgun.template).range.value);
  }
});
test('C1 late reference is approximately 4:3:3, without boosting healers or guaranteeing shares',()=>{
  const split=(level)=>[body(smg,1000,level),hero('mungchi',1000,level),['sniper','rocket','flame'].reduce((a,k)=>a+specialist(k,1000,level),0)];
  const early=split(1), mid=split(54), late=split(95);
  const share=a=>a.map(x=>x/a.reduce((s,n)=>s+n,0));
  assert.ok(share(early)[0]>.90);
  assert.ok(share(mid)[0]<share(early)[0]&&share(mid)[0]>share(late)[0]);
  share(late).forEach((p,i)=>assert.ok(Math.abs(p-[.4,.3,.3][i])<.025, JSON.stringify(late)));
  assert.equal(specialist('medic',1000,95),0);
});
test('Real L2 retains a snapshot of the weapon factor, applies it to the foe, not the gate/prop',()=>{
  const game=createL2Session({catalog:content.l2,affinity:content.affinity,seed:7});
  const basic='l2ability:ally-basic-fox';
  const attacker=game.spawn({label:'hero',team:'ally',defense:'human',vitals:'hp',hp:100,maxHp:100,x:0,z:0,r:.25,attack:10,attackSpeed:1,moveSpeed:0,killable:true,displaceable:false,hittable:true,guidance:'none',
    abilities:[{ability:basic,auto:false,combatDamageMul:2}],reactions:[]});
  const victim=(label,x)=>game.spawn({label,team:'enemy',defense:'human',vitals:'hp',hp:100,maxHp:100,x,z:2,r:.30,attack:0,attackSpeed:1,moveSpeed:0,killable:true,displaceable:false,hittable:true,guidance:'none',abilities:[],reactions:[]});
  const foe=victim('foe',-.28), prop=victim('prop',.28);
  const l2=restoreL2Session({catalog:content.l2,snapshot:game.snapshot()});
  assert.equal(l2.slots(attacker)[0].combatDamageMul,2);
  assert.ok(l2.activate(attacker,basic).ok);
  const hit=id=>100-l2.body(id).hp;
  assert.ok(hit(prop)>0);
  assert.ok(Math.abs(hit(foe)-2*hit(prop))<1e-9);
});
test('Actual battle assembly and save keep balance only on the enabled run; skills stay at 1',()=>{
  const make=profile=>({runId:'balance-test',seed:7,squad:'bsquad:main',stage:{speed:6,rows:[],foes:[],props:[],window:{ahead:96,back:4}},
    mode:{win:'boss',kind:'campaign',level:100,...(profile?{alliedBalance:C1_ALLIED_BALANCE}:{})},initial:{troops:1000},
    loadout:{hero:'bhero:mungchi',specials:[],facilities:[],specialCap:4}});
  const old=createBattle({content,config:make(false)}), tuned=createBattle({content,config:make(true)});
  const get=(battle,label)=>battle.checkpoint().l2.entities.find(e=>e.label===label).slots;
  assert.equal(get(old,'hero').find(x=>x.ab.endsWith('basic-mungchi')).dm,undefined);
  const h=get(tuned,'hero');
  assert.ok(h.find(x=>x.ab.endsWith('basic-mungchi')).dm>10);
  assert.equal(h.find(x=>x.ab.endsWith('hero-mungchi')).dm,undefined);
  const again=restoreBattle({content,checkpoint:tuned.checkpoint()});
  assert.deepEqual(get(again,'hero'),h);
});
