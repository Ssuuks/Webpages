import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../archived-pre-e07/core.js';
import {moveLateral} from '../../archive/assets/battle/motion.js';
import {radiusWithCap, touches, EDGE} from '../../assets/battle/geometry.js';
import {laneBounds,divPad,padsUpdate} from '../../assets/battle/terrain.js';
import {ownerSlice,readBattleFacts,addMen,removeMen,createOwnerPort} from '../archived-pre-e07/battle/state.js';
import {createModifierSlots,resolveContact} from '../archived-pre-e07/battle/slots.js';
import {compileCatalog} from '../../assets/catalog/compile.js';
import {STEP_STAGES} from '../archived-pre-e07/battle/step.js';
const make=()=>C.newGame(C.prepareLevel(1),C.expectLoadout(1));
test('movement, collision and cap boundaries',()=>{
 const q={x:0,vx:0};assert.equal(moveLateral(q,{tx:100},1,null,()=>1),0);
 assert.equal(q.vx,16);assert.equal(q.x,16*C.DT);
 q.x=EDGE;moveLateral(q,{dir:1},1,null,()=>1);assert.equal(q.x,EDGE);assert.equal(q.vx,0);
 assert.equal(radiusWithCap(0,2.4),0.35+0.18);assert.equal(radiusWithCap(10000,1.1),1.1);
 assert.equal(touches(0,0,1,1,1,1),true);
 assert.equal(divPad({z0:10},10,2),0);assert.equal(divPad({z0:10},100,2),2);
 const lane={z0:0,z1:100,open:[]};const [lo,hi]=laneBounds(lane,1,10,.5);assert.ok(lo<hi);
 const s={speed:20,squad:{x:0,z:10},pads:[{z:10,x0:-1,x1:1,len:8,mul:3}]};
 const ev=[];padsUpdate(s,9,(_,e)=>ev.push(e));assert.equal(s.squad.boost.mul,35/20);assert.equal(ev.length,1);
 const a={n:99};assert.equal(addMen(a,5,100),1);assert.equal(removeMen(a,200),100);assert.equal(a.n,0);
});
test('slot order, identity and contact intermediate values',()=>{
 const log=[];const add=(slot,ordinal,owner,apply)=>({slot,ordinal,owner,apply});
 const regs=[
 add('enemy.contactCost',0,'B05',n=>Math.max(1,Math.round(n*.7))),
 add('enemy.contactCost',1,'G02',n=>Math.max(1,Math.round(n*.7))),
 add('enemy.contactCost',2,'G02',n=>{log.push('early shatter');return Math.max(1,Math.round(n*.5));}),
 add('enemy.contactCost',3,'G02',n=>Math.max(1,Math.round(n*.5))),
 add('enemy.contactPreLoss.medic',0,'G02',(_,c)=>c.medic),
 add('enemy.contactPreLoss.facility',0,'G03',n=>{log.push('facility');return n-1;}),
 add('enemy.contactPostLoss.shatter',0,'G02',()=>log.push('late shatter')),
 add('enemy.contactPostLoss.medic',0,'G02',(_,c)=>{assert.equal(c.medic,true);assert.equal(c.cost,1);log.push('heal');})
 ];
 const slots=createModifierSlots(regs),trace=[],ctx={medic:true};
 const ports={bite:()=>log.push('bite'),baseCost:()=>11,bomb:(_,n)=>n,cart:()=>{},lose:(c,n)=>{assert.equal(n,1);c.medic=false;log.push('lose');}};
 resolveContact(ctx,ports,slots,e=>trace.push(e));
 assert.deepEqual(trace.filter(e=>e.slot==='enemy.contactCost').map(e=>[e.before,e.after]),[[11,8],[8,6],[6,3],[3,2]]);
 assert.deepEqual(log,['bite','early shatter','facility','lose','late shatter','heal']);
 assert.equal(slots.run('move.lateralScale',1,{}),1);assert.equal(slots.run('terrain.crossing',false,{}),false);
 assert.throws(()=>createModifierSlots([regs[1],regs[0]]),RangeError);
 let touched=false;resolveContact({}, {...ports,bite:()=>{touched=true;}},createModifierSlots([add('enemy.contactCounter',0,'B05',()=>true)]));assert.equal(touched,false);
});
test('live step stages, actual substitution and terminal behavior',()=>{
 const s=make(),t=make(),trace=[];let reached=0;
 C.step(s,{tx:2},name=>trace.push(name));
 assert.deepEqual(trace.filter(n=>STEP_STAGES.includes(n)),STEP_STAGES);
 const mutant=C.createLegacyBattleShell({lateral(q,...args){reached++;const prev=moveLateral(q,...args);q.x+=.01;return prev;}});
 mutant(t,{tx:2});assert.equal(reached,1);assert.notEqual(t.squad.x,s.squad.x);
 const tick=s.tick;s.phase='lost';C.step(s,{});assert.equal(s.tick,tick+1);assert.equal(s.ev.length,0);
 const frozen=make();frozen.endless={offer:[{}]};const before=frozen.tick;C.step(frozen,{});assert.equal(frozen.tick,before);
});
test('owner access, separate sessions and snapshots',()=>{
 const a=make(),b=make(),view=ownerSlice(a,'B02');view.squad.fireAcc=3;assert.equal(a.squad.fireAcc,3);assert.notEqual(b.squad.fireAcc,3);
 assert.throws(()=>{view.squad.n=42;},TypeError);assert.throws(()=>{readBattleFacts(a).squad.n=42;},TypeError);
 const r=C.restore(C.snapshot(b));assert.ok(r);for(let i=0;i<30;i++){C.step(b,{tx:1});C.step(r,{tx:1});assert.deepEqual(C.snapshot(r),C.snapshot(b));assert.deepEqual(r.ev,b.ev);}
});

test('C01 data-backed slot and owner-restricted port',()=>{
 const id='effect:ar-b01-arbitrary-id';
 const catalog=compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:[{namespace:'effect',id,source:'ar-b01 fixture',data:{scale:1.3}}]},{schemas:{effect:{fields:{scale:{type:'number',min:0}}}}});
 const s=make();
 const port=createOwnerPort('B02',({own,facts,catalog,commands})=>{
  assert.equal(facts.squad.n,s.squad.n);
  assert.equal(own.squad.n,undefined);assert.throws(()=>{own.squad.n=42;},TypeError);
  own.squad.fireAcc=2;commands.gain(1);
  return catalog.require('effect',id).data.scale;
 },{catalog,commands:{gain:(state,n)=>addMen(state.squad,n,9999)}});
 const n=s.squad.n,scale=port(s);
 assert.equal(s.squad.n,n+1);assert.equal(s.squad.fireAcc,2);
 const slots=createModifierSlots([{slot:'move.lateralScale',ordinal:0,owner:'G02',apply:()=>scale}]);
 const q={x:0,vx:0};moveLateral(q,{tx:3},1,null,()=>slots.run('move.lateralScale',1,{}));
 assert.equal(q.x,16*C.DT*1.3);
});
