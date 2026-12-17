import test from 'node:test';
import assert from 'node:assert/strict';
import {draw,gunMuzzle,effectDuration} from '../../assets/pix/bg3-vfx.js';
import {projectileLook,createVfxBinding,ownerVfxOptions} from '../../assets/pix/bg3-vfx-binding.js';
test('R11 provisional looks use projected owner and weapon',()=>{
  assert.equal(projectileLook({source:'hero',sourceDef:'bhero:mungchi'}),'pistol');
  assert.equal(projectileLook({source:'hero',sourceDef:'bhero:fox'}),null);
  assert.equal(projectileLook({source:'special',sourceDef:'bspecial:rocket'}),'rocket');
  assert.equal(projectileLook({source:'special',sourceDef:'bspecial:sniper'}),'sniper');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:shotgun'}),'pellet');
  assert.equal(projectileLook({source:'body',sourceDef:'bweapon:rifle'},3),'shell');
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
