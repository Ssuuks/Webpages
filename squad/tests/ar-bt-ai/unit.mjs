import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnFoe, moveFoes } from '../../assets/battle/foes.js';
import { battle } from '../../assets/catalog/battle-foes.js';
import { DT } from '../../assets/kernel/contracts.js';

const defs = new Map(battle.filter(d => d.namespace === 'bfoe').map(d => [d.id, d.data]));
function fixture(key, {x=-3,z=12,squadX=3,squadZ=0,speed,status=1,canMove=true,walls=[],mul=1,pursuit}={}) {
  const id = 'bfoe:'+key, d=defs.get(id);
  let body;
  const ctx={
    stage:{walls}, st:{clock:{t:0},squad:{x:squadX,z:squadZ},foes:{active:[]}},
    def:()=>d, at:()=>[{v:mul}], newId:()=>1, link:()=>{},
    l2:{spawn:spec=>{body={...spec,alive:true,canMove,moveSpeed:spec.moveSpeed*status};return 1;},
      body:()=>({...body}),move:(_id,x,z)=>Object.assign(body,{x,z})}
  };
  spawnFoe(ctx,id,x,z,speed===undefined?{}:{speed});
  return {body,ctx,step(n=1){for(let i=0;i<n;i++){ctx.st.clock.t+=DT;moveFoes(ctx, undefined, pursuit);}}};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('BT-AI-01 production profiles: grunt, runner, brute and bomb turn at distinct 80% capped rates by default',()=>{
  for(const [key,rate] of [['grunt',.9],['runner',2.8],['brute',.5],['bomb',1.8]]){
    const f=fixture(key);f.step();
    near(f.body.x,-3+rate*.8*DT);near(f.body.z,12-defs.get('bfoe:'+key).speed*.8*DT);
    f.ctx.st.squad.x=-4;f.step();
    assert.ok(f.body.x<-3+rate*.8*DT);
  }
});
test('BT-AI-01 no pursuit outside activation range or after passing; stationary/prop roles unchanged',()=>{
  for(const [key,opts] of [['grunt',{z:40}],['grunt',{z:-1}],['spit',{}],['thief',{}],['rolling-drum',{}]]){
    const f=fixture(key,opts);f.step(20);near(f.body.x,-3);
    if(key==='spit'||key==='thief')near(f.body.z,12);
    if(key==='rolling-drum')near(f.body.z,12-5*20*DT);
  }
});
test('BT-AI-01 root and slow respect L2 effective speed; composed movement multiplier applies to both axes',()=>{
  const locked=fixture('grunt',{canMove:false});locked.step(30);near(locked.body.x,-3);near(locked.body.z,12);
  const slow=fixture('runner',{status:.5,mul:.5});slow.step();
  near(slow.body.x,-3+2.8*.8*.25*DT);near(slow.body.z,12-6.2*.8*.25*DT);
});
test('BT-AI-01 bounded pursuit never overshoots target or crosses a closed divider',()=>{
  const close=fixture('runner',{x:2.99});close.step(30);assert.ok(close.body.x>=2.99&&close.body.x<=3);
  const wall=fixture('runner',{x:-.02,walls:[{x:0,z0:0,z1:20}]});wall.step();assert.ok(wall.body.x<0);
  const open=fixture('runner',{x:-.02,walls:[{x:0,z0:20,z1:30}]});open.step();assert.ok(open.body.x>0);
});
test('BT-AI-01 explicit pursuit-off comparison still uses reduced longitudinal speed',()=>{
  for(const key of ['grunt','runner','brute','bomb']){
    const f=fixture(key,{pursuit:false});f.step(30);
    near(f.body.x,-3);near(f.body.z,12-defs.get('bfoe:'+key).speed*.8*.5);
  }
});
test('BT-AI-01 all production foes receive the scale once at spawn, including stage speed overrides; prop is exempt',()=>{
  for(const [id,d] of defs){
    const key=id.slice(5), scale=d.targetLabel==='prop'?1:.8;
    near(fixture(key).body.moveSpeed,d.speed*scale);
    near(fixture(key,{speed:4}).body.moveSpeed,4*scale);
  }
});
