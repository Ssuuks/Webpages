import test from 'node:test';
import assert from 'node:assert/strict';
import { bg3HeroDrawX, bg3HeroDrawZ, bg3RearHeroFootY, bg3SpecialSlotPos, heroZ, slotPos } from '../../assets/render.js';

test('front and rear specialist lanes are stable regardless of rescue order', () => {
  const q = {z:100,sp:[{k:'sniper'},{k:'rocket'},{k:'medic'},{k:'flame'}]};
  for (const R of [1,2,4]) {
    const pos = q.sp.map((_,i)=>bg3SpecialSlotPos(q,i,R,3));
    const [sniper,rocket,medic,flame] = pos;
    assert.ok(flame.z>q.z && rocket.z>q.z && medic.z<q.z && sniper.z<q.z);
    assert.ok(flame.z<rocket.z && medic.z>sniper.z);
    assert.ok(pos.every(p=>p.x>=3-R && p.x<3));
    assert.ok(flame.x<rocket.x && medic.x<sniper.x);
    assert.deepEqual(bg3SpecialSlotPos({...q,sp:[{k:'rocket'}]},0,R,3),rocket);
    assert.deepEqual(bg3SpecialSlotPos({...q,sp:[]},3,R,3,'medic'),medic);
  }
});

test('unrecognized specialists use the existing composition slot', () => {
  const q={z:100,sp:[{k:'mg'}]};
  assert.deepEqual(bg3SpecialSlotPos(q,0,2,0),slotPos(q,0,2,0));
});

test('rear hero stays inside the left half; neutral and front heroes stay centered', () => {
  for (const R of [.65,1,2.4]) {
    const qx=4.3;
    const rear=bg3HeroDrawX(qx,R,{offsetZ:-2});
    assert.ok(rear>qx-R && rear<qx);
    const q = {z:100};
    assert.ok(bg3HeroDrawZ(q,R,{offsetZ:-2}) < heroZ(q,R,{offsetZ:-2}));
    for (const offsetZ of [undefined,0,2]) {
      assert.equal(bg3HeroDrawX(qx,R,{offsetZ}),qx);
      assert.equal(bg3HeroDrawZ(q,R,{offsetZ}),heroZ(q,R,{offsetZ}));
    }
  }
});

test('rear hero follows the visible rear infantry row without entering the HUD', () => {
  assert.equal(bg3RearHeroFootY(214,225,260,2),237);
  assert.equal(bg3RearHeroFootY(214,233,260,2),245);
  assert.equal(bg3RearHeroFootY(214,255,260,2),256.5);
  assert.equal(bg3RearHeroFootY(214,-Infinity,260,2),214);
});

test('rear escort places three full-size support cells around lead and skill control at narrow widths',async()=>{
  const {supportEscortSlots,pickBuffer}=await import('../../assets/render.js');
  for(const width of [320,360,390])for(const dpr of [1,2,3]){
    const {BW,cssPer}=pickBuffer(width,640,dpr);
    const floor=570/cssPer, foot=floor-12/cssPer;
    const lead={left:BW/2-20,right:BW/2+2,top:foot-21,bottom:foot+2};
    const skill={left:BW-68/cssPer,right:BW,top:foot-35,bottom:floor+10};
    for(const cx of [BW*.15,BW*.5,BW*.85]){
      const pos=supportEscortSlots(3,cx,foot,BW,floor,cssPer,[lead,skill]);
      assert.equal(pos.length,3,[width,dpr,cx].join('/'));
      for(const [i,p] of pos.entries()){
        assert.ok(p.x-11>=2&&p.x+11<=BW-2);
        assert.ok(p.y+2<=floor);
        for(const r of [lead,skill,...pos.slice(0,i).map(p=>({left:p.x-11,right:p.x+11,top:p.y-21,bottom:p.y+2}))])
          assert.ok(p.x+11<=r.left||p.x-11>=r.right||p.y-21>=r.bottom||p.y+2<=r.top);
      }
    }
  }
  // A rear specialist can block the same row as the lead and skill
  // control. Use a second, staggered row rather than silently losing #3.
  const dense=[{left:60,right:82,top:230,bottom:258},{left:125,right:160,top:218,bottom:270},
    {left:31,right:50,top:225,bottom:249}];
  for(let cx=30;cx<=129;cx++){
    const pos=supportEscortSlots(3,cx,255,160,260,2,dense);
    assert.equal(pos.length,3);
    assert.ok(pos.every(p=>dense.every(r=>p.x+11<=r.left||p.x-11>=r.right||p.y-21>=r.bottom||p.y+2<=r.top)));
  }
  assert.deepEqual(supportEscortSlots(0,90,240,180,245,2),[]);
});
