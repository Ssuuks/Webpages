import test from 'node:test';
import assert from 'node:assert/strict';
import { moveFoes } from '../../assets/battle/foes.js';
import { battle } from '../../assets/catalog/battle-foes.js';
import { DT } from '../../assets/kernel/contracts.js';

const defs = new Map(battle.filter(d => d.namespace === 'bfoe').map(d => [d.id, d.data]));
function fixture(key, {x=-3,z=12,squadX=3,squadZ=0,speed,canMove=true,walls=[],mul=1,pursuit=true}={}) {
  const id = 'bfoe:'+key, d=defs.get(id);
  const body={x,z,r:d.r,alive:true,moveSpeed:speed??d.speed,canMove};
  const ctx={
    stage:{walls}, st:{clock:{t:0},squad:{x:squadX,z:squadZ},foes:{active:[{def:id,l2:1,mv:null,used:false,ev:null}]}},
    def:()=>d, at:()=>[{v:mul}],
    l2:{body:()=>({...body}),move:(_id,x,z)=>Object.assign(body,{x,z})}
  };
  return {body,ctx,step(n=1){for(let i=0;i<n;i++){ctx.st.clock.t+=DT;moveFoes(ctx, undefined, pursuit);}}};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('BT-AI-01 production profiles: grunt, runner, brute and bomb turn at distinct capped rates',()=>{
  for(const [key,rate] of [['grunt',.9],['runner',2.8],['brute',.5],['bomb',1.8]]){
    const f=fixture(key);f.step();
    near(f.body.x,-3+rate*DT);near(f.body.z,12-defs.get('bfoe:'+key).speed*DT);
    f.ctx.st.squad.x=-4;f.step();
    assert.ok(f.body.x<-3+rate*DT);
  }
});
test('BT-AI-01 no pursuit outside activation range or after passing; stationary/prop roles unchanged',()=>{
  for(const [key,opts] of [['grunt',{z:40}],['grunt',{z:-1}],['spit',{}],['thief',{}],['rolling-drum',{}]]){
    const f=fixture(key,opts);f.step(20);near(f.body.x,-3);
  }
});
test('BT-AI-01 root and slow respect L2 effective speed; composed movement multiplier applies to both axes',()=>{
  const locked=fixture('grunt',{canMove:false});locked.step(30);near(locked.body.x,-3);near(locked.body.z,12);
  const slow=fixture('runner',{speed:3.1,mul:.5});slow.step();
  near(slow.body.x,-3+2.8*.25*DT);near(slow.body.z,12-3.1*.5*DT);
});
test('BT-AI-01 bounded pursuit never overshoots target or crosses a closed divider',()=>{
  const close=fixture('runner',{x:2.99});close.step(30);assert.ok(close.body.x>=2.99&&close.body.x<=3);
  const wall=fixture('runner',{x:-.02,walls:[{x:0,z0:0,z1:20}]});wall.step();assert.ok(wall.body.x<0);
  const open=fixture('runner',{x:-.02,walls:[{x:0,z0:20,z1:30}]});open.step();assert.ok(open.body.x>0);
});


test('BT-AI-01 disabled rollout preserves longitudinal motion even for configured pursuit profiles',()=>{
  for(const key of ['grunt','runner','brute','bomb']){
    const f=fixture(key,{pursuit:false});f.step(30);
    near(f.body.x,-3);near(f.body.z,12-defs.get('bfoe:'+key).speed*.5);
  }
});
