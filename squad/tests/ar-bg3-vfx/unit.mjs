import test from 'node:test';
import assert from 'node:assert/strict';
import {shotgunInfantrySource,infantrySource,needsShotgunSource,shotgunPilotSheets} from '../../testlab/bg3-infantry.js';
import {draw,gunMuzzle,effectDuration} from '../../assets/pix/bg3-vfx.js';
import {projectileLook,createVfxBinding,ownerVfxOptions,spriteMuzzleOffset,productVfxActive,productProjectileVfxAllowed,PRODUCT_VFX_API} from '../../assets/pix/bg3-vfx-binding.js';
test('R11 provisional looks use projected owner and weapon',()=>{
  assert.equal(projectileLook({source:'hero',sourceDef:'bhero:mungchi'}),'pistol');
  assert.equal(projectileLook({source:'hero',sourceDef:'bhero:fox'}),null);
  assert.equal(projectileLook({source:'special',sourceDef:'bspecial:rocket'}),'rocket');
  assert.equal(projectileLook({source:'special',sourceDef:'bspecial:sniper'}),'sniper');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:shotgun'}),'pellet');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:smg'},3),'shell');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:rifle'},3),'sniper');
  assert.equal(projectileLook({source:'support'}),null);
});
test('launch uses observation time, expires, resets and does not mutate view',()=>{
  const fx=createVfxBinding();
  const b=Object.freeze({id:12,source:'special',sourceId:5,sourceOrder:2,sourceDef:'bspecial:rocket'});
  const state=Object.freeze({tick:1,bullets:Object.freeze([b]),foes:Object.freeze([]),squad:Object.freeze({x:0,z:0}),stats:Object.freeze({})});
  fx.consume(state,[],1);
  assert.equal(fx.launchBlend(12,1),1);
  assert.ok(Math.abs(fx.launchBlend(12,1.1)-.5)<1e-8);
  assert.equal(fx.launchBlend(12,1.3),0);
  assert.equal(fx.launchBlend(99,1),0);
  fx.consume({...state,tick:2,bullets:[]},[],1.1);
  assert.equal(fx.launchBlend(12,1.1),0);
  fx.reset();
  assert.equal(fx.launchBlend(12,1),0);
});

function recordingContext(){
  const colors=[], stack=[];
  const g={globalAlpha:1,fillStyle:'',save(){stack.push([this.globalAlpha,this.fillStyle]);},restore(){[this.globalAlpha,this.fillStyle]=stack.pop();},
    translate(){},rotate(){},scale(){},fillRect(){colors.push(this.fillStyle);},beginPath(){},lineTo(){},moveTo(){},closePath(){},fill(){colors.push(this.fillStyle);}};
  return {g,colors};
}
test('semantic colors preserve neutral materials and default colors',()=>{
  const opt={color:'#8fceff',coreColor:'#effaff',trailColor:'#387cc4'};
  for(const key of ['casing','smoke','dustHit','death','grenade']){
    const a=recordingContext(),b=recordingContext();draw(a.g,key,0,0,.24);draw(b.g,key,0,0,.24,opt);
    assert.deepEqual(a.colors,b.colors,key);
  }
  const a=recordingContext(),b=recordingContext();
  draw(a.g,'pistol',0,0,.24);draw(b.g,'pistol',0,0,.24,opt);
  assert.deepEqual(a.colors,['#ffdc68','#fff9d5']);
  assert.deepEqual(b.colors,['#8fceff','#effaff']);
  const c=recordingContext(),d=recordingContext();
  gunMuzzle(c.g,'rifle',0,0,.04,{seed:5});gunMuzzle(d.g,'rifle',0,0,.04,{seed:5,...opt});
  assert.notDeepEqual(c.colors,d.colors);
  assert.equal(effectDuration('heal'),.8);assert.equal(effectDuration('heal',{duration:1.2}),1.2);
});
test('per-owner and per-effect overrides inherit defaults and multiply display scale',()=>{
  const src={source:'hero',sourceDef:'bhero:mungchi'};
  const profiles={effects:{pistol:{color:'#abcdef'}},hero:{alpha:.5},'hero:mungchi':{color:'#123456',scale:2,effects:{pistol:{coreColor:'#ffffff',offsetX:3}}}};
  assert.deepEqual(ownerVfxOptions(src,'pistol',{scale:.3,angle:.2,offsetX:2},profiles),
    {scale:.6,angle:.2,offsetX:5,color:'#123456',alpha:.5,coreColor:'#ffffff',offsetY:0});
  assert.equal(ownerVfxOptions({source:'special',sourceDef:'bspecial:rocket'},'rocket',{}).color,undefined);
  assert.equal(ownerVfxOptions(src,'pistol',{}).color,'#8fceff');
});

test('frame-local anchors have no fabricated upper-body fallback',()=>{
  const record={ax:7,ay:13};
  const source={s:3,aimMuzzles:[[17,-48],null]};
  assert.deepEqual(spriteMuzzleOffset('hero_bori',0,record,source,null),{x:17/3,y:-16});
  assert.equal(spriteMuzzleOffset('hero_bori',1,record,source,null),null);
  assert.equal(spriteMuzzleOffset('hero_mungchi',0,record,null,{frames:[['...']]}),null);
  const sniper={frames:[['............','...........G','...........g']]};
  assert.deepEqual(spriteMuzzleOffset('sniper',0,record,null,sniper),{x:5,y:-12});
});
test('shotgun derivative retains eight frames, gait pixels, and an original clean barrel',()=>{
  const normal=infantrySource(), shotgun=shotgunInfantrySource();
  assert.deepEqual(shotgun.frames,normal.frames);
  assert.deepEqual(shotgun.animation,normal.animation);
  assert.equal(shotgun.aimMuzzles.length,8);
  assert.equal(shotgun.px.w,normal.px.w);assert.equal(shotgun.px.h,normal.px.h);
  for(const [x0,y0,w,h] of normal.frames){
    for(let y=33;y<h;y++)for(let x=0;x<w;x++){
      const j=((y0+y)*normal.px.w+x0+x)*4;
      assert.deepEqual(shotgun.px.data.slice(j,j+4),normal.px.data.slice(j,j+4));
    }
  }
  assert.notDeepEqual(shotgun.px.data,normal.px.data);
  // Default clean frame is byte-identical; firing frame has a separate muzzle anchor.
  const [x0,y0,w,h]=normal.frames[0];
  for(let y=0;y<h;y++){
    const j=((y0+y)*normal.px.w+x0)*4;
    assert.deepEqual(shotgun.px.data.slice(j,j+w*4),normal.px.data.slice(j,j+w*4));
  }
});
test('body shotgun flash uses observed volley age and does not become a rifle',()=>{
  const binding=createVfxBinding();
  binding.consume({tick:1,bullets:[{id:12,source:'body',sourceId:3,sourceDef:'bweapon:shotgun'}],squad:{x:0,z:0}},[],2);
  assert.equal(binding.bodyLook(0),'pellet');assert.equal(binding.bodyLook(3),'pellet');
  assert.ok(Math.abs(binding.bodyShotAge(2.05)-.05)<1e-8);
  binding.reset();assert.equal(binding.bodyShotAge(2),Infinity);
});

test('shotgun source is prepared only for selected shotgun with VFX enabled',()=>{
  for(const weapon of ['rifle','marksman','shotgun'])for(const enabled of [true,false]){
    const expected=weapon==='shotgun'&&enabled;
    assert.equal(needsShotgunSource(weapon,enabled),expected);
    const sheets=shotgunPilotSheets(weapon,enabled);
    assert.deepEqual(Object.keys(sheets),expected?['bg3_shotgun_soldier']:[]);
    if(expected)assert.equal(sheets.bg3_shotgun_soldier.frames.length,8);
  }
  assert.equal(needsShotgunSource('rifle'),false);
  assert.equal(needsShotgunSource('shotgun'),true);
});

test('production VFX uses BR projections, preserving legacy screens and low quality',()=>{
  const projected={tick:0,battleHostileShots:[]};
  assert.equal(productVfxActive(projected),true);
  assert.equal(productVfxActive(projected,'low'),false);
  assert.equal(productVfxActive({tick:0}),false);
  assert.equal(productVfxActive({battleHostileShots:[]}),false);
  assert.equal(productVfxActive(null),false);
  const body={source:'body'}, hero={source:'hero'};
  assert.equal(productProjectileVfxAllowed(body),true);
  assert.equal(productProjectileVfxAllowed(body,{ammo:'shock'}),false);
  assert.equal(productProjectileVfxAllowed(body,{gold:true}),false);
  assert.equal(productProjectileVfxAllowed(hero,{ammo:'shock',gold:true}),true);
  assert.equal(productProjectileVfxAllowed({...hero,c:true}),false);
  assert.equal(PRODUCT_VFX_API.createVfxBinding,createVfxBinding);
  assert.equal(PRODUCT_VFX_API.projectileLook,projectileLook);
});

test('HD3 hero basics reuse real projectile / non-projectile categories',async()=>{
  const {heroBasicEffect}=await import('../../assets/pix/bg3-vfx-binding.js');
  for(const [visualKey,key] of Object.entries({pistolShot:'pistol',smgBurst:'rifle',longRifle:'sniper',crossbowBolt:'bolt',impactShot:'impactBolt'}))
    assert.equal(projectileLook({source:'hero',visualKey}),key);
  for(const visualKey of ['boxingHit','radioBarrage','rootSnare','spannerSlam','erosionTrap','sonicWave'])
    assert.equal(projectileLook({source:'hero',visualKey}),null);
  assert.equal(heroBasicEffect({visualKey:'radioBarrage',phase:'hit'}),null);
  assert.equal(heroBasicEffect({visualKey:'radioBarrage',phase:'pulse'}),'explosion');
  assert.equal(heroBasicEffect({visualKey:'rootSnare',phase:'instant'}),'roots');
  const binding=createVfxBinding(),t={tick:1,squad:{x:0,z:0}};
  binding.consume(t,[{t:'heroBasicVfx',visualKey:'erosionTrap',phase:'pulse',x:2,z:19}],2);
  const rec=recordingContext(),coords=[];
  binding.world(rec.g,(x,y,z)=>{coords.push([x,z]);return {x:10,y:11};},2.1);
  assert.deepEqual(coords,[[2,19]]);
  assert.ok(rec.colors.length>0);
  assert.equal(binding.shotAge('hero',2.1),Infinity,'a target effect never becomes a muzzle');
  binding.reset();
  const crossbow={id:3,source:'hero',sourceId:2,visualKey:'crossbowBolt'};
  binding.consume({...t,bullets:[crossbow]},[],3);
  assert.equal(binding.shotAge('hero',3),Infinity,'a bow must not use powder muzzle/casing');
  assert.equal(binding.launchBlend(3,3),1);
});

test('body tracer begins at an actual visible muzzle and rejoins the untouched projected line',async()=>{
  const {bodyTracerOrigin,bodyTracerPoint}=await import('../../assets/render.js');
  const anchors=Object.freeze([Object.freeze({x:20,y:95,t:0}),Object.freeze({x:80,y:92,t:1})]);
  const left=bodyTracerOrigin(anchors,3,103,11,10,true);
  assert.equal(left.rank,0);
  assert.deepEqual(bodyTracerPoint(left,3,103,11,10),{x:20,y:94,blend:1});
  assert.deepEqual(bodyTracerPoint(left,3,103,16,10),{x:3,y:103,blend:0});
  const right=bodyTracerOrigin(anchors,105,103,11,10,true);
  assert.equal(right.rank,1);
  assert.deepEqual(bodyTracerPoint(right,105,103,11,10),{x:80,y:91,blend:1});
  const far=bodyTracerOrigin(anchors,105,40,60,5,false);
  assert.deepEqual(bodyTracerPoint(far,105,40,60,5),{x:105,y:40,blend:0});
  const missing=bodyTracerOrigin([],105,103,11,10,true);
  assert.deepEqual(bodyTracerPoint(missing,105,103,11,10),{x:105,y:103,blend:0});
  assert.equal(missing.rank,0);
});
