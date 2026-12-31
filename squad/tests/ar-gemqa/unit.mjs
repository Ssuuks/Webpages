import test from 'node:test';
import assert from 'node:assert/strict';
import { SRC_NAME, recentDamageShares } from '../../assets/playlog.js';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { FOE_GUIDES } from '../../assets/battle/guides.js';
import { battle as foeCatalog } from '../../assets/catalog/battle-foes.js';
import { HEROES, MATES, AMMO, UNITS } from '../../assets/roster.js';
import { bossHudModel, mountBossStatus } from '../../assets/battle/hud-status.js';

test('recent battle display never rounds two sources to 101% or discards the rest', () => {
  assert.deepEqual(recentDamageShares({body:98.5,'hero:mungchi':1.5}), [['body',99],['hero:mungchi',1]]);
  assert.deepEqual(recentDamageShares({body:40,hero:30,rocket:20,fire:10}), [['body',40],['hero',30],[null,30]]);
  assert.deepEqual(recentDamageShares({}), []);
});

test('charge warning explicitly identifies the action and the remaining interrupt damage', () => {
  const s={phase:'arena',L:5,cyc:1,t:1,boss:{hp:100,patternRoles:['slam','charge'],chargeInterrupt:{need:35,damage:10}},
    newTelegraphs:[{source:'boss',pat:0},{source:'boss',pat:1}]};
  const labels=bossHudModel(s).map(x=>x.label);
  assert.match(labels[0],/내려찍기 예고/);
  assert.match(labels[1],/돌진 예고.*쏴서 막기 25$/);
});


test('보스 행진 중에는 현재와 다음 방향이 공격이 아닌 안전 칸이라고 표시한다',()=>{
  const boss={hp:100,patternRoles:[],counter:{kind:'barrage',name:'행진',row:1,total:5,x:-3.3,next:0}};
  const show=counter=>bossHudModel({phase:'arena',t:1,boss:{...boss,counter}})[0].label;
  assert.equal(show(boss.counter),'행진 1/5 · 안전 왼쪽 → 가운데');
  assert.equal(show({...boss.counter,row:5,x:3.3,next:null}),'행진 5/5 · 안전 오른쪽 · 마지막!');
  assert.equal(show({kind:'intermission',x:0}),'다음 더 빠름 · 안전 가운데');
});

test('boss HUD reserves skill space only at collision and keeps the Lab anchor', t => {
  const el=()=>({dataset:{},style:{},children:[],classList:{add(){}},
    append(n){this.children.push(n);},replaceChildren(...a){this.children=a;},
    get lastElementChild(){return this.children.at(-1);}});
  const oldDocument=globalThis.document;
  globalThis.document={createElement:el};
  t.after(()=>{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;});
  const s={phase:'arena',L:5,cyc:1,t:1,boss:{hp:100,patternRoles:['slam','charge','double'],chargeInterrupt:{need:56,damage:8}},
    newTelegraphs:[{source:'boss',pat:0},{source:'boss',pat:1}],bossPatternFired:[-1,-1,2]};
  for(const w of [320,360,390]){
    const root=el(),skill={hidden:false,offsetLeft:w-90,offsetTop:420,offsetHeight:80};
    root.ownerDocument={defaultView:{innerWidth:w,innerHeight:844}};
    let reads=0,available=true;
    Object.defineProperties(root,{
      offsetWidth:{get(){reads++;return available?Math.min(310,parseFloat(root.style.maxWidth)):0;}},
      offsetHeight:{get(){reads++;return available?38:0;}},
    });
    const update=mountBossStatus(root,null,skill),at={x:w/2,y:395};
    available=false;update(s,at); // initial draw beneath a hidden parent may measure zero
    available=true;update(s,at);
    assert.equal(root.children.length,3);
    assert.match(root.children[1].lastElementChild.textContent,/쏴서 막기 48$/);
    const protectedRight=skill.offsetLeft-12;
    assert.equal(root.style.maxWidth,`${protectedRight-8}px`);
    assert.ok(parseFloat(root.style.left)+parseFloat(root.style.maxWidth)/2<=protectedRight);
    const first=reads;update(s,at);assert.equal(reads,first,'no new reads on the same HUD state');
    update(s,{x:w,y:130});assert.equal(root.style.maxWidth,`${w-16}px`);
    assert.equal(parseFloat(root.style.left)+Math.min(310,w-16)/2,w-8);
    skill.hidden=true;update(s,at);assert.equal(root.style.maxWidth,`${w-16}px`);
    update(s,at,true);assert.equal(root.hidden,true);
    const lab=el();mountBossStatus(lab,null)(s,{x:w,y:420});
    assert.equal(lab.style.left,`${w}px`);
    assert.equal(lab.style.maxWidth,undefined);
  }
});

test('boss HUD changes its picture when the same slot moves from an attack to the exhausted window', t => {
  const el=()=>({dataset:{},style:{},children:[],classList:{add(){}},
    append(n){this.children.push(n);},replaceChildren(...a){this.children=a;},
    get lastElementChild(){return this.children.at(-1);}});
  const oldDocument=globalThis.document;
  globalThis.document={createElement:el};
  t.after(()=>{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;});
  const s={phase:'arena',L:1,cyc:2,t:1,boss:{hp:100,patternRoles:['slam'],counter:{kind:'barrage',name:'발구르기',row:2,total:2,x:0,next:null}}};
  const root=el(),update=mountBossStatus(root,null),at={x:160,y:395};
  update(s,at,true);assert.equal(root.hidden,true);
  s.boss.counter.march=true;
  update(s,at,true);assert.equal(root.hidden,false);
  const beat=root.children[0];
  assert.equal(beat.dataset.icon,'pat_slam');
  s.boss.counter.row=1;update(s,at);assert.equal(root.children[0],beat,'the same picture keeps its element');
  s.boss.counter={kind:'exhausted'};s.boss.rest=1.4;update(s,at);
  assert.equal(root.children[0].dataset.icon,'star');
  assert.match(root.children[0].lastElementChild.textContent,/^탈진!/);
});

test('result damage rank labels enemy collateral without leaking IDs or changing shares', () => {
  const source = readFileSync(new URL('../../assets/main.js', import.meta.url), 'utf8');
  const take = (a,b) => {
    const i = source.indexOf(a), j = source.indexOf(b,i);
    assert.ok(i >= 0 && j > i);
    return source.slice(i,j);
  };
  const el = tag => ({tag, children:[], style:{}, appendChild(e){this.children.push(e);},
    append(...e){this.children.push(...e);}});
  // Execute the product's shared name resolver and its actual result/pause renderer.
  const {srcName, runDmgBox, runDmgRows} = runInNewContext(
    take('const srcName =', 'function showRecentRuns') +
    take('function runDmgRows(', '/* 39.3 판 끝') +
    ';({srcName,runDmgBox,runDmgRows})',
    {document:{createElement:el}, FOE_GUIDES, SRC_NAME, HEROES, MATES, AMMO, UNITS, fmtN:String});
  assert.equal(srcName('foe:bomb'), '자폭 좀비 피해');
  assert.equal(srcName('foe:bomb-dodge'), '자폭 좀비 피해');
  assert.equal(srcName('foe:cart'), '수레 좀비 피해');
  assert.equal(srcName('foe:굴러오는 드럼통'), '굴러오는 드럼통 피해');
  assert.equal(srcName('foe:future-unknown'), '기타 적 피해');
  assert.equal(srcName('squad'), '본대');
  assert.equal(srcName('hero:mungchi'), HEROES.mungchi.name);
  for (const def of foeCatalog.filter(x=>x.namespace==='bfoe')) {
    const key = 'foe:' + def.data.label;
    assert.match(srcName(key), / 피해$/);
    assert.notEqual(srcName(key), '기타 적 피해', key);
    assert.doesNotMatch(srcName(key), /foe:|bfoe:/);
  }
  const st={stats:{dmg:{squad:691,'hero:mungchi':306,'foe:bomb':3},kb:{squad:97,'hero:mungchi':9}}};
  const rows=runDmgRows(st);
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [
    {k:'squad',pct:69.1,kills:97},{k:'hero:mungchi',pct:30.6,kills:9},{k:'foe:bomb',pct:0.3,kills:0}
  ]);
  const box=runDmgBox(st,{n:3,loss:false});
  const labels=box.children[1].children.map(r=>[r.children[0].textContent,r.children[2].textContent]);
  assert.deepEqual(JSON.parse(JSON.stringify(labels)), [['본대','69.1% · 처치 97마리'],[HEROES.mungchi.name,'30.6% · 처치 9마리'],['자폭 좀비 피해','0.3% · 처치 0마리']]);
  assert.equal(st.stats.dmg['foe:bomb'],3,'telemetry key and value unchanged');
});
