// 아군 시인성(표시 전용): 차량이 있는 부대는 실제 그림 폭으로 줄을 채우고, 갓 나간 탄·깃발·특수병이 몸을 덮지 않는다.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BODY_ART_W,PACK_SHOULDER,packVehicleRows,fillerShown,shotLayer,shotPass,bodyTracerOrigin,bodyTracerPoint,bg3LooseArrange,bg3LooseTarget,formGeom,formPositions,heroClearSlot,bg3SpecialSlotPos} from '../../assets/render.js';

const COUNTS=[500,700,999,1000,1500,2000,2500,5000,9999];
// 실제 화면에서 잰 렌즈 [앞줄 px/m, 앞·뒤 세로 px/m, 뒷줄 px/m] (달리기 → 보스전 끝)
const LENS={
  '320@1':[14.4,6.11,6.43,14.77],'320@1 보스':[12.91,5.85,6.12,13.21],
  '360@1':[16.2,6.89,7.24,16.61],'360@1 보스':[14.53,6.62,6.93,14.86],
  '390@1':[17.55,8.74,9.16,17.97],'390@1 보스':[15.74,8.29,8.63,16.06],
  '320@2':[19.2,8.15,8.57,19.69],'320@2 보스':[17.21,7.97,8.32,17.59],
};
const plan=(n,lens=LENS['390@1 보스'],prev=null)=>{
  const g=formGeom(1.4,...lens),a=bg3LooseArrange(n,g,[n,0,0,0],1,true,prev),p=formPositions(a,g);
  return {g,a,p,q:p.map((v,i)=>({...bg3LooseTarget(v,g,i+1),t:v.t,r:v.r}))};
};
const each=fn=>{for(const [name,lens] of Object.entries(LENS))for(const n of COUNTS)fn(plan(n,lens),n,name);};
const pxAt=(g,z)=>1/(1/g.ppm+(z/-g.D)*(1/g.pb-1/g.ppm));

test('vehicles never cover each other at any real lens, and neighbours overlap only a shoulder',()=>{
  each(({g,a,q},n,name)=>{
    assert.equal(a.packed,true);
    assert.equal(a.rows.length,3,'three rows are kept');
    for(let r=0;r<3;r++){
      const row=q.filter(v=>v.r===r).sort((x,y)=>x.x-y.x);
      for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++){
        const l=row[i],h=row[j],free=(h.x-l.x)*pxAt(g,(h.z+l.z)/2)-(BODY_ART_W[l.t]+BODY_ART_W[h.t])/2;
        if(l.t>=2&&h.t>=2)assert.ok(free>=0,`${name} ${n} row ${r}: vehicles ${free}`);
        else if(j===i+1)assert.ok(free>-PACK_SHOULDER-1,`${name} ${n} row ${r}: ${free}`);   // 1px = 제자리 흔들림 몫
      }
    }
  });
});

test('tanks lead, tractors follow, and soldiers fill the space between and behind them',()=>{
  each(({g,a,p,q},n,name)=>{
    const kept=a.comp.split(',').map(Number),at=`${name} ${n}`;
    assert.ok(kept[0]>0&&kept[1]>0&&kept[2]>0,at);
    assert.equal(kept[3]>0,n>=1000,at);
    assert.equal(Math.max(...a.rows[0]),n>=1000?3:2,at);
    assert.ok(a.rows[1].every(t=>t<3)&&a.rows[2].every(t=>t<2),`${at}: no tank behind the front row`);
    for(const row of a.rows.slice(0,2)){
      row.forEach((t,j)=>{if(t>=2)assert.ok(j===0||j===row.length-1,'vehicles stand outside');});
      if(row.some(t=>t>=2))assert.ok(row.some(t=>t<2),'soldiers beside the vehicles');
    }
    // 판정 폭 밖으로 그림이 나가지 않는다
    assert.ok(q.every(v=>Math.abs(v.x)+BODY_ART_W[v.t]/2/pxAt(g,v.z)<=g.R+1e-6&&Math.abs(v.z)<=g.D+1e-8),at);
    assert.equal(heroClearSlot(p,n,{offsetZ:1.5}),-1,'the lead walks ahead of the row and replaces nobody');
  });
});

test('a second vehicle joins a row only where it really fits',()=>{
  const cars=w=>packVehicleRows([3,9,5,2],[w,w,w]).map(r=>r.filter(t=>t>=2));
  assert.deepEqual(cars(36.1),[[3],[2,2],[]],'320px boss lens');
  assert.deepEqual(cars(42.5),[[3,3],[2,2],[]],'390px boss lens');
  // 줄마다 따로 정한다: 앞줄만 좁으면 앞줄만 한 대
  assert.deepEqual(packVehicleRows([3,9,5,2],[36,44,44]).map(r=>r.filter(t=>t>=2)),[[3],[2,2],[]]);
});

test('row gaps hold soldiers from the troops that are left, never more than were there',()=>{
  each(({a,p},n,name)=>{
    const fill=p.filter(v=>v.fill);
    assert.equal(fill.length,a.fill.length);
    assert.ok(a.count===p.length&&a.count<=26,`${name} ${n}: ${a.count}`);
    assert.ok(fill.every(v=>v.t<2&&v.r%1===.5),'only soldiers stand in the gaps');
    const had=a.source.split(',').map(Number),kept=a.comp.split(',').map(Number);
    assert.ok(kept.every((v,t)=>v<=had[t]),`${name} ${n}`);
  });
});

test('a gap soldier is drawn by the two real gaps beside it, not by their average',()=>{
  const tank=[{x:0,t:3}];
  assert.equal(fillerShown(0,14,12,tank),true);
  // 평균은 같아도(13px) 앞 간격이 좁으면 차량을 가리고, 뒤 간격이 좁으면 머리끝만 남는다
  assert.equal(fillerShown(0,6,20,tank),false);
  assert.equal(fillerShown(0,20,6,tank),false);
  assert.equal(fillerShown(14,6,20,tank),true,'clear of the vehicle');
  // 경계에서 켜졌다 꺼졌다 하지 않는다
  assert.equal(fillerShown(0,14,6,tank,true),true);
  assert.equal(fillerShown(0,14,6,tank,false),false);
});

test('the row plan holds while the boss lens drifts by less than a pixel',()=>{
  for(const n of COUNTS){
    let prev=null,changes=0;
    for(const [run,boss] of [['320@1','320@1 보스'],['360@1','320@1 보스'],['390@1','360@1 보스']]){prev=null;changes=0;
    // 달리기 렌즈에서 보스 렌즈로 천천히 빠진다. 매 단계 ±0.1px/m 떨림을 넣어도 구성은 한쪽으로만 바뀐다
    for(let i=0;i<=120;i++){
      const u=i/120,k=(i&1?.1:-.1),lens=LENS[run].map((v,j)=>v+(LENS[boss][j]-v)*u+(j%3?0:k));
      const a=plan(n,lens,prev).a;
      if(prev&&a.key!==prev.key)changes++;
      a.rows.forEach((row,r)=>{   // 직전 구성을 지키는 동안에도 차량끼리는 닿지 않는다
        const [l,h]=row.filter(t=>t>=2),g=formGeom(1.4,...lens),z=formPositions(a,g).find(v=>v.r===r).z;
        if(h)assert.ok(2*g.R*pxAt(g,z)>=BODY_ART_W[l]+BODY_ART_W[h]-1e-6,`${n} row ${r} step ${i}`);
      });
      prev=a;
    }
    assert.ok(changes<=4,`${n} ${run}: ${changes} changes`);}
  }
});

test('squads without vehicles and pre-promotion runs keep their existing layout',()=>{
  const g=formGeom(1.4,15.5,10,11,16.5);
  assert.equal(bg3LooseArrange(300,g,[300,0,0,0],1,true).packed,undefined);
  assert.equal(bg3LooseArrange(2500,g,[2500,0,0,0],1).packed,undefined);
});

test('special units step to the side only beside vehicles',()=>{
  const q={x:0,z:10,sp:[{k:'medic'}]},R=1.4;
  assert.ok(Math.abs(bg3SpecialSlotPos(q,0,R,0).x)<R);
  assert.ok(bg3SpecialSlotPos(q,0,R,0,'medic',true).x<-R);
  assert.equal(bg3SpecialSlotPos(q,0,R,0,'medic',true).z,bg3SpecialSlotPos(q,0,R,0).z);
});

test('launching body shots are painted before the squad, each shot in exactly one pass',()=>{
  const shots=[undefined,'body','facility','special','hero'].map(source=>({source}));
  for(const b of shots)for(let z=0;z<40;z+=.5)for(const plane of [Infinity,20])for(const near of [-Infinity,8]){
    const pass=shotPass(b,z,plane,near);
    assert.ok(['behind','launch','air'].includes(pass));
    assert.equal(pass==='behind',z>plane);
    if(shotLayer(b))assert.notEqual(pass,'launch','hero and special shots stay above body shots even near the squad');
    else if(z<=plane)assert.equal(pass,z<near?'launch':'air');
  }
});

test('a shot keeps the muzzle it left from: dragging the squad does not pull it sideways',()=>{
  const ppm=14,muzzle={x:60,y:200},shot={x:70,y:180},z=2;   // 총구(60,199)에서 나가 x=70 줄로 모인다
  const o=bodyTracerOrigin([muzzle],shot.x,shot.y,z,ppm,true);
  assert.deepEqual([bodyTracerPoint(o,shot.x,shot.y,z,ppm).x,bodyTracerPoint(o,shot.x,shot.y,z,ppm).y],[60,199]);
  muzzle.x=20;muzzle.y=260;   // 부대를 왼쪽으로 끌었다
  let last=60;
  for(let d=.5;d<=5;d+=.5){
    const x=bodyTracerPoint(o,shot.x,shot.y,z+d,ppm).x;
    assert.ok(x>=last&&x<=70,`${d}m: ${x}`);last=x;
  }
  assert.equal(last,70,'exact trajectory after five metres');
});
