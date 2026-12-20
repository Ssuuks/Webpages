import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaignDisplay, syncCampaignView} from '../../assets/battle/campaign-view.js';
import {createFlashLimiter} from '../../assets/render.js';

function fixture(){
  const screen = newCampaignDisplay({L:15, arenaZ:25, rows:[], speed:1});
  let p;
  const session = {view:()=>p,cues:()=>[],result:()=>null};
  const update = (tick, hp, {events=true,id=1,phase='arena'}={}) => {
    const t=tick/60;
    p=Object.freeze({tick,t,phase,n:10,peak:10,squad:{x:0,z:25,specials:[]},field:{row:0,props:[]},
      gates:[],foes:[],projectiles:[],telegraphs:[],activity:{spPk:{},kb:{}},ledger:{},rewards:[],
      boss:{id,def:'bboss:desert-king',x:0,z:35,hp,maxHp:100,down:hp===0}});
    Object.freeze(p.boss);
    const before=JSON.stringify(p);
    syncCampaignView(screen, session, {events});
    assert.equal(JSON.stringify(p),before);
    return screen.boss.hitT;
  };
  return {update,screen};
}

test('BR boss hit overlay uses forward HP loss, keeps the render throttle and respects reduced motion',()=>{
  const {update}=fixture();
  const flash=createFlashLimiter(.5,.034);
  assert.equal(update(50,100),-9,'boss appearance is not damage');
  const first=update(51,94);
  assert.equal(first,51/60);
  assert.equal(flash.on(-1,first,51/60,1,true),false);
  assert.equal(flash.on(-1,first,51/60,1,false),true);
  assert.equal(update(51,94),first,'drawing the same tick does not restamp');
  const next=update(52,90);
  assert.equal(next,52/60);
  assert.equal(flash.on(-1,next,52/60,1.1,false),false,'throttle unchanged');
  assert.equal(update(53,90),next,'retain enough history for the existing flash duration');
  assert.equal(update(54,94),next,'healing is not damage');
  assert.equal(update(55,0,{phase:'won'}),-9,'death uses its existing own effect');
});

test('snapshot restore, tick rewind and replacement do not fabricate a boss hit',()=>{
  const {update}=fixture();
  assert.equal(update(60,100),-9);
  assert.equal(update(61,80),61/60);
  assert.equal(update(62,70,{events:false}),-9,'restore does not infer a hit from the HP difference');
  assert.equal(update(30,55),-9,'rewind does not infer a hit');
  assert.equal(update(31,50,{id:2}),-9,'new boss does not inherit the old flash');
  assert.equal(update(50,49,{id:2}),-9,'jumped ticks do not infer a hit');
});
