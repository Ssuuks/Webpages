// 아군 시인성(표시 전용): 차량이 있는 부대는 실제 그림 폭으로 줄을 채우고, 갓 나간 탄·깃발·특수병이 몸을 덮지 않는다.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BODY_ART_W,packVehicleRows,bg3LooseArrange,bg3LooseTarget,formGeom,formPositions,heroClearSlot,bg3SpecialSlotPos} from '../../assets/render.js';

const COUNTS=[500,700,999,1000,1500,2000,2500,5000,9999];
const plan=(n,ppm=15.5)=>{
  const g=formGeom(1.4,ppm,10,11,ppm+1),a=bg3LooseArrange(n,g,[n,0,0,0],1,true),p=formPositions(a,g);
  return {g,a,p,q:p.map((v,i)=>({...bg3LooseTarget(v,g,i+1),t:v.t,r:v.r}))};
};
const pxAt=(g,z)=>1/(1/g.ppm+(z/-g.D)*(1/g.pb-1/g.ppm));

test('vehicles never cover each other and soldiers beside them overlap only a shoulder',()=>{
  for(const n of COUNTS){
    const {g,a,q}=plan(n);
    assert.equal(a.packed,true);
    for(let r=0;r<a.rows.length;r++){
      const row=q.filter(v=>v.r===r).sort((x,y)=>x.x-y.x);
      for(let i=1;i<row.length;i++){
        const l=row[i-1],h=row[i],free=(h.x-l.x)*pxAt(g,(h.z+l.z)/2)-(BODY_ART_W[l.t]+BODY_ART_W[h.t])/2;
        if(l.t>=2&&h.t>=2)assert.ok(free>=0,`${n} row ${r}: ${free}`);
        else if(l.t>=2||h.t>=2)assert.ok(free>-4.5,`${n} row ${r}: ${free}`);
        else assert.ok(free>-BODY_ART_W[0]*.45,`${n} row ${r}: ${free}`);
      }
    }
  }
});

test('tanks lead, tractors follow, and soldiers fill the space between and behind them',()=>{
  for(const n of COUNTS){
    const {g,a,p,q}=plan(n),kept=a.comp.split(',').map(Number);
    assert.ok(a.rows.length<=3);
    assert.ok(kept[0]>0&&kept[1]>0&&kept[2]>0);
    assert.equal(kept[3]>0,n>=1000);
    const top=a.rows.map(row=>Math.max(...row));
    assert.equal(top[0],n>=1000?3:2);
    assert.ok(top[1]<=2&&a.rows.at(-1).every(t=>t<2));
    for(const row of a.rows.slice(0,2)){
      row.forEach((t,j)=>{if(t>=2)assert.ok(j===0||j===row.length-1,'vehicles stand outside');});
      if(row.filter(t=>t>=2).length>1)assert.ok(row.some(t=>t<2),'soldiers between two vehicles');
    }
    assert.ok(a.count>=20);
    // 판정 폭 밖으로 그림이 나가지 않는다
    assert.ok(q.every(v=>Math.abs(v.x)+BODY_ART_W[v.t]/2/pxAt(g,v.z)<=g.R+1e-6&&Math.abs(v.z)<=g.D+1e-8));
    const slot=heroClearSlot(p,n,{offsetZ:1.5});
    assert.equal(slot,-1,'the lead walks ahead of the row and replaces nobody');
  }
});

test('soldiers fill every row gap so the squad reads as one body, covering only the foot of a vehicle in front',()=>{
  for(const n of COUNTS){
    const {g,a,q}=plan(n),fill=q.filter(v=>v.r%1);
    assert.equal(fill.length,a.fill.length);
    assert.deepEqual([.5,1.5].map(r=>fill.filter(v=>v.r===r).length),[4,3]);
    assert.ok(a.count===q.length&&a.count<=22);
    assert.ok(fill.every(v=>v.t<2),'only soldiers stand in the gaps');
    // 줄 사이 절반 깊이에 선다: 병사 키(52)에서 줄 간격 절반(표준 폰 65/2)을 뺀 만큼만 앞 차량의 발치를 가린다
    const y=v=>v.z>=0?-v.z*g.vf:-v.z*g.vb,stepY=g.S/(a.rows.length-1);
    for(const f of fill)for(const v of q.filter(v=>v.t>=2&&v.r===f.r-.5))assert.ok(y(f)-y(v)>stepY*.3,`${n}: too close behind tier ${v.t}`);
  }
});

test('the row plan does not change with the boss lens or screen width',()=>{
  for(const n of COUNTS)assert.equal(new Set([11,13,15.5,18,22].map(ppm=>plan(n,ppm).a.key)).size,1);
  assert.deepEqual(packVehicleRows([3,9,5,2],42.32).map(r=>r.filter(t=>t>=2)),[[3,3],[2,2],[]]);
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

test('launching shots are painted before the squad, each shot in exactly one pass',()=>{
  const src=readFileSync(new URL('../../assets/render.js',import.meta.url),'utf8');
  assert.match(src,/drawBullets\(s, alpha, false, -Infinity, shotPlane\)/);
  assert.match(src,/drawBullets\(s, alpha, false, shotPlane\)/);
  assert.match(src,/b\.z \+ ext < from \|\| b\.z \+ ext >= to/);
});
