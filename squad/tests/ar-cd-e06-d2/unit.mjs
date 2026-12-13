import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProductBattleContent,productBindings,projectWeaponModifiers,projectComboModifiers,productCombos,bodyWeaponId} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
const c=await createProductBattleContent();
const wr=['rifle','shotgun','marksman'];
const ammo=['pierce','burst','rapid','frost','shock','acid','execute'];
const make=(specials=[],z=12)=>createBattle({content:c,config:{
 runId:'d2',seed:17,squad:'bsquad:main',mode:{win:'none'},
 stage:{speed:0,rows:[],foes:[{x:2,z,def:'bfoe:thief'},{x:2.1,z:z+1,def:'bfoe:thief'}],props:[],window:{ahead:120,back:4}},
 loadout:{specials,facilities:[],specialCap:4},
}});
const step=(b,n)=>{for(let i=0;i<n;i++)b.step({dir:0});};
const install=(b,ids)=>b.command({kind:'setMods',add:ids.map(mod=>({mod,src:'d2-test'}))});
test('D2 all selectable weapon/ammo axes map to one registered profile; no cure or private knockback selection',()=>{
 for(const weapon of wr)for(const gunTier of [0,1,2])for(const tier of [0,1,2]){
   const mods=projectWeaponModifiers({weapon,gunTier,ammo:ammo.map(id=>({id,tier}))});
   assert.equal(new Set(mods).size,mods.length);
   const profiles=mods.flatMap(id=>c.battle.require('bmod',id).data.effects.filter(e=>e.kind==='attack.profile'));
   assert.equal(profiles.length,1);
   assert.ok(c.battle.require('bweapon',bodyWeaponId(weapon)).data.profiles.some(x=>x.key===profiles[0].key));
 }
 for(const id of ['cure','knockback','eutteum-knockback'])assert.throws(()=>projectWeaponModifiers({weapon:'rifle',ammo:[{id}]}),/acquisition/);
 assert.throws(()=>projectWeaponModifiers({weapon:'rifle',ammo:[{id:'frost'},{id:'frost',tier:2}]}),/duplicate/);
 for(const id of ['enh:flame.legend','enh:rifle.legend','enh:medic.legend','spevo2:medic']) {
   assert.equal(productBindings[id].length,1);
   assert.ok(c.battle.get('bmod',productBindings[id][0]));
 }
});
test('D2 combined rifle/pierce evolution and final ammo buffs reach actual battle and checkpoint',()=>{
 const b=make(),a=[{id:'pierce',tier:2},{id:'rapid',tier:2},{id:'acid',tier:2},{id:'execute',tier:2}];
 assert.ok(install(b,projectWeaponModifiers({weapon:'rifle',gunTier:2,ammo:a})).ok);
 step(b,30);
 const s=b.state().forces.body;
 assert.equal(s.profile,'rifle-evo-pierce2');assert.ok(Math.abs(s.spd-1.5*1.22)<1e-9);
 assert.ok(b.l2view().slots(s.l2)[0].riders.includes('l2effect:var-acid-two'));
 assert.ok(b.l2view().ledger()[s.l2].shots>0);
 const copy=restoreBattle({content:c,checkpoint:structuredClone(b.checkpoint())});
 step(b,130);step(copy,130);assert.equal(b.digest(),copy.digest());
});
test('D2 rapid+rocket and execute+medic are active independently; unfulfilled/inactive combos cannot contribute',()=>{
 const a=[{id:'rapid'},{id:'execute'},{id:'frost'},{id:'burst'}];
 const combo=projectComboModifiers({ammo:a,specials:['bspecial:rocket','bspecial:medic']});
 assert.ok(combo.includes(productCombos.rapidRocket.mods[0]));assert.ok(combo.includes(productCombos.executeMedic.mods[0]));
 assert.ok(!combo.includes(productCombos.burstRocket.mods[0]));
 assert.ok(!projectComboModifiers({ammo:a,specials:[]}).length);
 const b=make(['bspecial:rocket','bspecial:medic']);
 assert.ok(install(b,combo).ok);
 const rocket=b.state().forces.sources[0];
 assert.ok(rocket.spd>1);step(b,300);
 assert.ok(b.l2view().ledger()[rocket.l2].damage>0);
});
test('D2 each registered level-5/10 special actually mounts and activates its new production ability',()=>{
 for(const special of ['sniper','rocket','flame']) for(const lv of [5,10]){
   const b=make(['bspecial:'+special],special==='flame'&&lv===10?2:12);
   const id=b.state().forces.sources[0].l2;
   for(let i=2;i<=lv;i++)assert.ok(b.command({kind:'levelSpecial',special:'bspecial:'+special}).ok);
   const ab=productBindings['spevo'+(lv===5?1:2)+':'+special][0];
   assert.equal(b.l2view().slots(id)[0].ability,ab);
   step(b,125);
   const log=b.l2view().ledger()[id]?.byAbility?.[ab];
   assert.ok(log?.activations>0&&log?.damage>0,JSON.stringify({special,lv,log}));
 }
});
