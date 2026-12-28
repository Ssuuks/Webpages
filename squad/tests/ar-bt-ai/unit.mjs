import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnFoe, moveFoes } from '../../assets/battle/foes.js';
import { battle } from '../../assets/catalog/battle-foes.js';
import { DT } from '../../assets/kernel/contracts.js';

const defs = new Map(battle.filter(d => d.namespace === 'bfoe').map(d => [d.id, d.data]));
// Several foes on one tick: bodies by l2 id, one shared ctx (BE reads the active list in order).
function world({squadX=3,squadZ=0,squadVx=0,walls=[],mul=1,canMove=true,status=1}={}) {
  const bodies=new Map(); let next=1;
  const ctx={
    stage:{walls}, st:{clock:{t:0},squad:{x:squadX,z:squadZ,vx:squadVx},foes:{active:[]}},
    def:id=>defs.get(id), at:()=>[{v:mul}], newId:()=>next, link:()=>{},
    l2:{spawn:spec=>{const id=next++;bodies.set(id,{...spec,alive:true,canMove,moveSpeed:spec.moveSpeed*status});return id;},
      body:id=>bodies.has(id)?{...bodies.get(id)}:null,move:(id,x,z)=>Object.assign(bodies.get(id),{x,z})}
  };
  return {ctx,bodies,add(key,x,z,inst={},origin){const rec=spawnFoe(ctx,'bfoe:'+key,x,z,inst,origin);return bodies.get(rec.l2);},
    step(n=1,pursuit){for(let i=0;i<n;i++){ctx.st.clock.t+=DT;moveFoes(ctx,undefined,pursuit);}}};
}
function fixture(key,{x=-3,z=12,speed,pursuit,...w}={}) {
  const W=world(w), body=W.add(key,x,z,speed===undefined?{}:{speed});
  return {body,ctx:W.ctx,step:n=>W.step(n,pursuit)};
}
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const lateral=key=>defs.get('bfoe:'+key).steer;

test('CD-BAL AI catalog: every walking melee/support class has a bounded pursuit profile under the squad lateral speed',()=>{
  const walkers=['grunt','runner','brute','bomb','shield','toxic','split','cart','healer','firez','ice','officer','mycelium'];
  for(const key of walkers){
    const p=lateral(key);
    assert.ok(p,`${key} has steer`);
    assert.ok(p.speed>0&&p.speed<16/4,`${key} lateral cap ${p.speed} stays far below the 16 m/s squad`);
    assert.ok(p.distance>0&&p.distance<=(key==='bomb-dodge'?60:32)); // APPROVED-DIFF 2026-12-28 (user): the 자폭 of chapter 2 roads leaves the line of fire from afar, then rushes in
  }
  // Fixed, ranged-stop, telegraphed and obstacle classes keep their own movement rule.
  for(const key of ['spit','thief','cannon','leap','mole','rolling-drum']) assert.equal(lateral(key),undefined,key);
  // Distinct behaviour classes, not one shared number.
  assert.ok(lateral('runner').speed>lateral('bomb').speed&&lateral('bomb').speed>lateral('grunt').speed&&lateral('grunt').speed>lateral('brute').speed);
  assert.ok(lateral('runner').flank&&lateral('runner').rush&&lateral('bomb').rush&&lateral('healer').escort&&lateral('officer').escort);
});

test('CD-BAL AI P0: first step uses the class speed scale on both axes (cart restored to full speed)',()=>{
  for(const key of ['grunt','brute','bomb','shield','toxic','cart']){
    const f=fixture(key,{z:8});f.step(1);
    const scale=key==='cart'?1:.8;
    near(f.body.x,-3+lateral(key).speed*scale*DT);
    near(f.body.z,8-defs.get('bfoe:'+key).speed*scale*DT);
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
  const slow=fixture('brute',{status:.5,mul:.5});slow.step(1);
  near(slow.body.x,-3+lateral('brute').speed*.8*.25*DT);near(slow.body.z,12-1.6*.8*.25*DT);
});

test('CD-BAL AI: bounded pursuit never overshoots its target or crosses a closed divider',()=>{
  const close=fixture('grunt',{x:2.99,z:8});close.step(30);assert.ok(close.body.x>=2.99-1e-9&&close.body.x<=3+1e-9);
  const wall=fixture('grunt',{x:-.02,z:8,walls:[{x:0,z0:0,z1:20}]});wall.step(3);assert.ok(wall.body.x<0);
  const open=fixture('grunt',{x:-.02,z:8,walls:[{x:0,z0:20,z1:30}]});open.step(3);assert.ok(open.body.x>0);
});

test('CD-BAL AI: reaction lag aims at where the squad was, so a feint then a reversal still dodges',()=>{
  // Squad at x=0 moving right at 10 m/s: grunt (react .4 s) aims 4 m behind the squad's travel, at x=-4.
  const lag=fixture('grunt',{x:-2,z:8,squadX:0,squadVx:10});lag.step(1);assert.ok(lag.body.x< -2,'turns toward the lagged point');
  const still=fixture('grunt',{x:-2,z:8,squadX:0,squadVx:0});still.step(1);assert.ok(still.body.x> -2,'without motion it closes in');
});

test('CD-BAL AI: runner approaches from its own side while far, converges and rushes forward when close',()=>{
  const far=fixture('runner',{x:1,z:20,squadX:0});far.step(1);assert.ok(far.body.x>1,'far: keeps to its flank (target 1.5 m out)');
  const nearF=fixture('runner',{x:1,z:12,squadX:0});nearF.step(1);assert.ok(nearF.body.x<1,'inside 16 m: cuts in');
  const burst=fixture('runner',{x:0,z:4,squadX:0});burst.step(1);
  near(burst.body.z,4-6.2*.9*1.2*DT);
  const ordinary=fixture('runner',{x:0,z:9,squadX:0});ordinary.step(1);
  near(ordinary.body.z,9-6.2*.9*DT);
  const off=fixture('runner',{x:0,z:6,squadX:0,pursuit:false});off.step(1);near(off.body.z,6-6.2*.9*DT);
});

test('CD-BAL AI: escort support follows the lead foe ahead and holds a gap behind it',()=>{
  const W=world({squadX:3});
  W.add('grunt',-2,8); const healer=W.add('healer',0,10);
  W.step(1);
  assert.ok(healer.x<0,'heads toward the lead, not the squad');
  near(healer.z,10,1e-9);  // 2 m behind the lead, inside the 3 m gap: holds
  const alone=world({squadX:3}), h=alone.add('healer',0,10);alone.step(1);
  assert.ok(h.x>0&&h.z<10,'without a lead it advances on the squad like a walker');
});

test('CD-BAL AI: spread separates neighbours symmetrically and does not depend on list order',()=>{
  const run=order=>{const W=world({squadX:0});const out={};for(const x of order)out[x]=W.add('grunt',x,8);W.step(10);return out;};
  const a=run([-.2,.2]), b=run([.2,-.2]);
  near(a[-.2].x,b[-.2].x);near(a[.2].x,b[.2].x);
  assert.ok(a[-.2].x< -.2&&a[.2].x>.2,'pushed apart against the shared pull to the centre');
});

test('CD-BAL AI: boss summon lines keep their authored formation; split children pursue like stage foes',()=>{
  const W=world({squadX:3});
  const summoned=W.add('grunt',-3,8,{},'summon'), split=W.add('runner',-3,8,{},'split');
  W.step(5);
  near(summoned.x,-3);near(summoned.z,8-3.2*.8*5*DT);
  assert.ok(split.x>-3,'split child turns toward the squad');
});

test('BT-AI-01 explicit pursuit-off comparison still uses reduced longitudinal speed',()=>{
  for(const key of ['grunt','runner','brute','bomb','healer']){
    const f=fixture(key,{pursuit:false});f.step(30);
    near(f.body.x,-3);near(f.body.z,12-defs.get('bfoe:'+key).speed*(key==='runner'?.9:.8)*.5);
  }
});

test('BT-AI-01 all production foes receive the scale once at spawn, including stage speed overrides; prop is exempt',()=>{
  for(const [id,d] of defs){
    const key=id.slice(5), scale=d.moveScale??(d.targetLabel==='prop'?1:.8); // bodies a boss brings keep their authored speed
    if(key==='runner'||key==='mob-runner')assert.equal(scale,.9);else if(/sentry|decoy|wall|hot-drum|hot-coal|band|snowball|^cart$/.test(key))assert.equal(scale,1);else assert.equal(scale,d.targetLabel==='prop'?1:.8);
    near(fixture(key).body.moveSpeed,d.speed*scale);
    near(fixture(key,{speed:4}).body.moveSpeed,4*scale);
  }
});
