import assert from 'node:assert/strict';
import {test} from 'node:test';
import {squadCountBadge} from '../../assets/render.js';

const place=(out, bounds, opts={})=>squadCountBadge(out,bounds,
  opts.width??195,opts.floor??396,opts.w??34,opts.h??20,opts.tier??5,opts.extra??0,2,opts.skill??null,opts.gate??null);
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

test('hold x and side when the formation moves away; switch only when the chosen side no longer fits',()=>{
  const out={side:0};
  place(out,bounds(65,110));const first={...out};
  place(out,bounds(95,140));assert.deepEqual(out,first);
  place(out,bounds(50,100));assert.deepEqual(out,first);
  // APPROVED-DIFF 2026-12-31(사용자): 폰에서 부대가 끝까지 가면 숫자판이 병사를 가리지 않게 반대쪽으로 옮긴다.
  place(out,bounds(43,88));assert.deepEqual(out,first,'절반까지는 그대로');
  place(out,bounds(35,80));assert.equal(out.side,1);assert.equal(out.y,first.y);
  assert.ok(out.x>=80+4,'옮긴 자리는 부대와 겹치지 않는다');
  const right={...out};
  place(out,bounds(50,55));assert.deepEqual(out,right);
  place(out,bounds(100,150));assert.deepEqual(out,right);
  place(out,bounds(125,170));assert.equal(out.side,-1);assert.equal(out.y,first.y);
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

test('skill button is avoided horizontally; gate labels do not make the badge jump',()=>{
  const out={side:0};
  place(out,bounds(65,110));const first={...out};
  place(out,bounds(65,110),{gate:{x0:first.x-5,x1:first.x+40,y0:first.y-10,y1:first.y+25}});
  assert.deepEqual(out,first);
  const skill={left:0,right:150,top:600,bottom:730};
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
    place(out,bounds(10,width-10),{width,floor,h:20});
    assert.equal(out.y,y);
  }
});

test('normal centre travel and formation growth cannot move the anchored badge',()=>{
  const out={side:0};
  place(out,bounds(70,120)); const first={...out};
  for(const [l,r] of [[65,115],[52,102],[80,130],[45,115],[0,195],[5,190],[62,115]]){
    place(out,bounds(l,r),{extra:0});
    assert.deepEqual(out,first);
  }
  place(out,bounds(2,50));assert.equal(out.side,1);
  const switched={...out};
  for(const [l,r] of [[12,62],[45,95],[75,125],[0,195],[5,190]])
    {place(out,bounds(l,r));assert.deepEqual(out,switched);}
  place(out,bounds(145,193));assert.equal(out.side,-1);
});

test('full-width sweeps flip once per lane end, only when the squad is under half of the badge',()=>{
  for(const width of [160,180,195]){
    for(const bodyWidth of [30,50,80,100]){
      const out={side:0},go=left=>{place(out,bounds(left,left+bodyWidth),{width});return left;};
      const centre=Math.floor((width-bodyWidth)/2);
      go(centre);assert.equal(out.side,-1);
      let flips=0,covered=0;
      const sweep=(from,to)=>{for(let left=from;left!==to;left+=Math.sign(to-from)){
        const old={...out};go(left);
        if(out.side!==old.side){flips++;
          const mid=old.x+17;
          assert.ok(old.side<0?left<mid:left+bodyWidth>mid,`too early width=${width} body=${bodyWidth} left=${left}`);
          assert.ok(out.side<0?out.x+34<left:out.x>left+bodyWidth,'the new side is clear');
        } else assert.deepEqual(out,old,`width=${width} left=${left}`);
        if(out.side<0?left<out.x+17:left+bodyWidth>out.x+17)covered++;
      }};
      sweep(centre,3);assert.equal(flips,1);
      sweep(3,width-3-bodyWidth);assert.equal(flips,2);
      sweep(width-3-bodyWidth,centre);assert.equal(flips,2,'returning to the centre stays put');
      if(bodyWidth<=80)assert.equal(covered,0,`width=${width} body=${bodyWidth}`);
    }
  }
});


test('desktop wide canvas starts by the squad instead of the outer screen rail, then holds',()=>{
  const out={side:0},put=(left,right)=>squadCountBadge(out,bounds(left,right),455,302,34,20,0,0,3,null,null,194);
  assert.ok(put(205,249));assert.equal(out.side,-1);
  assert.ok((205-out.x-34)*3>=8&&(205-out.x-34)*3<=12,'initial physical gap');
  const left={...out};
  for(const [l,r] of [[167,211],[250,294],[151,195]]){put(l,r);assert.deepEqual(out,left);}
  put(2,46);assert.equal(out.side,1);assert.equal(out.y,left.y);
  const right={...out};put(200,244);assert.deepEqual(out,right);
});
