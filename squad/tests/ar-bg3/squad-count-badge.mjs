import assert from 'node:assert/strict';
import {test} from 'node:test';
import {squadCountBadge} from '../../assets/render.js';

const place=(out, bounds, opts={})=>squadCountBadge(out,bounds,
  opts.width??195,opts.floor??396,opts.w??34,opts.h??20,opts.tier??5,opts.extra??0,2,opts.skill??null,opts.raid??false);
// APPROVED-DIFF 2026-12-31(사용자 '숫자는 가능한 붙여서'): 가로 자리를 붙들지 않고 부대 바로 옆을 따라간다. 높이는 2026-12-31 추가 요청으로 선두 근처에 올리되 고정한다.
const gapOf=(out,l,r,w=34)=>out.side<0?l-out.x-w:out.x-r;
const bounds=(left,right,front=332,rear=378)=>({left,right,front,rear});

test('height stays fixed as ranks grow, boss camera moves, and pill/tier change',()=>{
  const out={side:0};
  assert.equal(place(out,bounds(65,124)),true);
  const first={...out};
  assert.equal(first.side,-1);
  for(const [f,r,w,h,tier] of [[310,360,34,22,0],[260,390,37,20,5],[180,285,41,22,5],[Infinity,-Infinity,34,20,0]]){
    assert.equal(place(out,bounds(65,124,f,r),{w,h,tier}),true);
    assert.equal(out.y,first.y);
    assert.ok(out.x>=3&&out.x+w<=192);
  }
});

test('the badge stays right beside the squad and changes side only when that side has no room',()=>{
  const out={side:0};
  for(const [l,r] of [[65,110],[95,140],[50,95],[41,86]]){
    place(out,bounds(l,r));assert.equal(out.side,-1,`${l}`);
    assert.ok(gapOf(out,l,r)>=3&&gapOf(out,l,r)<=6,`gap ${gapOf(out,l,r)}`);
  }
  const y=out.y;
  place(out,bounds(30,75));assert.equal(out.side,1);assert.equal(out.y,y);assert.equal(gapOf(out,30,75),3);
  place(out,bounds(65,110));assert.equal(out.side,1,'가운데로 돌아와도 쪽은 그대로');
  assert.ok(gapOf(out,65,110)<=6);
  place(out,bounds(120,165));assert.equal(out.side,-1);assert.equal(out.y,y);
});

test('walking sway of a pixel or two does not shake the badge',()=>{
  const out={side:0};place(out,bounds(70,120));place(out,bounds(72,118));const first={...out};
  for(const [l,r] of [[71,119],[70,120],[72,118],[73,117],[71,120]]){place(out,bounds(l,r));assert.deepEqual(out,first);}
});

test('wide formation remains on the same row and on-screen with the recovery tag',()=>{
  for(const width of [160,180,195]){
    const out={side:0};
    place(out,bounds(60,100),{width});const y=out.y;
    for(const [left,right,extra] of [[5,width-5,0],[0,width,19],[0,width,0],[60,width-10,19]]){
      assert.equal(place(out,bounds(left,right,200,390),{width,extra}),true);
      assert.equal(out.y,y);
      assert.ok(out.x-(out.side<0?extra:0)>=3);
      assert.ok(out.x+34+(out.side>0?extra:0)<=width-3);
    }
  }
});

test('skill button is avoided horizontally',()=>{
  const out={side:0};
  place(out,bounds(65,110));const first={...out};
  const skill={left:0,right:150,top:570,bottom:690};
  assert.equal(place(out,bounds(65,110),{skill}),true);
  assert.equal(out.y,first.y);assert.equal(out.side,1);
  assert.ok(out.x*2>=skill.right+8);
});

test('fixed row remains inside the HUD at 320/360/390 viewport sizes and on empty formation bounds',()=>{
  for(const [width,floor] of [[160,250],[180,285],[195,396]]){
    const out={side:0};
    assert.equal(place(out,bounds(Infinity,-Infinity),{width,floor,h:22}),true);
    const y=out.y;
    assert.ok(y>=8&&y+22+3<floor);
    assert.equal(y,Math.round(floor*.78-11),'leading-rank fixed row');
    assert.ok(y < Math.round(floor*.82-11),'raised from former centre-height row');
    place(out,bounds(10,width-10),{width,floor,h:20});
    assert.equal(out.y,y);
  }
});

test('full-width sweeps never cover the squad and flip once per lane end',()=>{
  for(const width of [160,180,195]){
    for(const bodyWidth of [30,50,80]){
      const out={side:0},centre=Math.floor((width-bodyWidth)/2);let flips=0,side=-1;
      const put=left=>{place(out,bounds(left,left+bodyWidth),{width});
        if(out.side!==side){flips++;side=out.side;}
        const gap=gapOf(out,left,left+bodyWidth),room=left>=40||width-left-bodyWidth>=40;
        if(room)assert.ok(gap>=3&&gap<=6,`width=${width} body=${bodyWidth} left=${left} gap=${gap}`);
        assert.ok(out.x>=3&&out.x+34<=width-3);};
      put(centre);
      const end=width-3-bodyWidth;
      for(let l=centre;l>=3;l--)put(l);
      const atLeft=flips;assert.ok(atLeft<=1);
      for(let l=3;l<=end;l++)put(l);
      assert.ok(flips-atLeft<=1);
      const atRight=flips;for(let l=end;l>=centre;l--)put(l);
      assert.ok(flips-atRight<=1);
    }
  }
});

test('desktop wide canvas keeps the badge by the squad too',()=>{
  const out={side:0},put=(left,right)=>squadCountBadge(out,bounds(left,right),455,302,34,20,0,0,3,null);
  for(const [l,r] of [[205,249],[167,211],[250,294],[151,195]]){
    assert.ok(put(l,r));assert.equal(out.side,-1);assert.ok(gapOf(out,l,r)*3<=12,'physical gap');
  }
  put(2,46);assert.equal(out.side,1);
});


test('defence uses its own higher fixed row without changing the runner row or horizontal policy',()=>{
  for(const [width,floor] of [[160,284],[180,320],[213,378],[195,422]]){
    const raid={side:0},runner={side:0},opts={width,floor};
    place(runner,bounds(60,100),opts);
    place(raid,bounds(60,100),{...opts,raid:true});
    assert.equal(raid.y,Math.round(floor*.63-11+Math.max(-2,Math.min(8,(floor-320)*.1-2))));
    assert.equal(runner.y,Math.round(floor*.78-11));
    assert.ok(raid.y<runner.y);
    const y=raid.y;
    for(const [left,right] of [[65,105],[90,130],[30,70],[0,40],[60,100],[width-45,width-5]]){
      place(raid,bounds(left,right,175,240),{...opts,raid:true});
      assert.equal(raid.y,y);
      assert.ok(raid.x>=3&&raid.x+34<=width-3);
      assert.ok(gapOf(raid,left,right)>=3);
    }
  }
});
