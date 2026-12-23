import test from 'node:test';
import assert from 'node:assert/strict';
import { recentDamageShares } from '../../assets/playlog.js';
import { resultTownDot } from '../../assets/town.js';
import { defaults } from '../../assets/store.js';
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


test('battle result only shows a town alert when the secondary action leads to the village', () => {
  const data = defaults();
  data.coins = 0;
  assert.equal(resultTownDot(data, {settled: false, newHero: true}), false, 'L1 recruit is not a town notification on sortie preparation');
  assert.equal(resultTownDot(data, {settled: true, newHero: true}), true, 'settled village keeps the pending recruit dot');
  assert.equal(resultTownDot(data, {settled: true}), false, 'no pending town notification');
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
