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

test('rear escorts keep their order and one shared rear row through movement and crowded formations',async()=>{
  const {supportEscortSlots,pickBuffer}=await import('../../assets/render.js');
  for(const [width,height] of [[320,568],[360,640],[390,844]])for(const dpr of [1,2,3]){
    const {BW,cssPer}=pickBuffer(width,height,dpr);
    const floor=(height-70)/cssPer,foot=floor-12/cssPer;
    const skill={left:BW-68/cssPer,right:BW,top:foot-35,bottom:floor+10};
    let previous;
    for(let cx=BW*.05;cx<=BW*.95;cx+=1){
      const pos=supportEscortSlots(3,cx,foot,BW,floor,cssPer,skill);
      assert.equal(pos.length,3);
      assert.equal(new Set(pos.map(p=>p.y)).size,1);
      assert.equal(pos[1].x-pos[0].x,25);
      assert.equal(pos[2].x-pos[1].x,25);
      for(const [i,p] of pos.entries()){
        assert.ok(p.x-11>=2&&p.x+11<=BW-2);
        assert.ok(p.y+2<=floor);
        assert.ok(p.x+11<=skill.left||p.x-11>=skill.right||p.y-21>=skill.bottom||p.y+2<=skill.top);
        if(previous)assert.ok(Math.abs(p.x-previous[i].x)<=1.001,'no individual jumps');
      }
      previous=pos;
    }
    const p0=supportEscortSlots(3,BW/2,foot-10,BW,floor,cssPer,null);
    const p1=supportEscortSlots(3,BW/2,foot-5,BW,floor,cssPer,null);
    assert.ok(p1.every((p,i)=>p.x===p0[i].x&&p.y===p0[i].y+5));
    const a=supportEscortSlots(3,BW*.85,foot-70,BW,floor,cssPer,skill);
    const b=supportEscortSlots(3,BW*.85,foot,BW,floor,cssPer,skill);
    assert.deepEqual(a.map(p=>p.x),b.map(p=>p.x),'crossing the control height cannot move the row sideways');
  }
  assert.deepEqual(supportEscortSlots(0,90,240,180,245,2),[]);
});

test('real skill gain/level bounds and wide rear art stay disjoint at 320/360/390', async()=>{
  const {supportEscortSlots,pickBuffer}=await import('../../assets/render.js');
  for(const [width,height] of [[320,568],[360,640],[390,844]])for(const dpr of [1,2,3]){
    const {BW,cssPer}=pickBuffer(width,height,dpr);
    const top=height*(height<=600?.61:.63)-(height<=600?38:40);
    const bottom=top+(height<=600?76:80)+50;
    const floor=(height-52)/cssPer;
    for(const count of [1,2,3])for(const cell of [22,28,32]){
      const skill={left:(width-10-180)/cssPer,right:(width-10)/cssPer,top:(top-56)/cssPer,bottom:bottom/cssPer};
      let prev;
      for(let x=BW*.05;x<=BW*.95;x++){
        const slots=supportEscortSlots(count,x,floor-12/cssPer,BW,floor,cssPer,skill,cell,32,4);
        assert.equal(slots.length,count);
        for(const [i,p] of slots.entries()){
          const half=cell*p.factor/2, upper=32*p.factor,lower=4*p.factor;
          assert.ok(p.x-half>=1.999 && p.x+half<=BW-1.999);
          assert.ok(p.y+lower<floor);
          assert.ok(p.y-upper>=skill.bottom || p.y+lower<=skill.top ||
            p.x+half<=skill.left || p.x-half>=skill.right, JSON.stringify({width,dpr,count,cell,p,skill}));
          if(prev)assert.ok(Math.abs(p.x-prev[i].x)<=1.001,'group moves no faster than the formation');
        }
        prev=slots;
      }
    }
  }
});
