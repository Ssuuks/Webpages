// Every C1 region boss is introduced before the first fight and stays tied to one companion until the last one.
import test from 'node:test';
import assert from 'node:assert/strict';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {c1BossDef,isC1NamedEncounter} from '../../assets/c1.js';
const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
const level=(d,kind)=>d.condition.children?.find(x=>x.metric?.kind===kind)?.value;
const shows=(d,who)=>d.frames.some(f=>f.who===who||(f.visual.actors??[]).some(a=>a.who===who));
const BOND=[
  ['snow','bingsu',20,35,['nabi','penguin']],['city','jangchang',40,55,['cat']],['forest','bogeul',60,75,['sprite']],
  ['lava','hareuruk',80,95,['newt']],['park','gomgom',100,115,['mungchi']],
];
const cards=L=>[...defs.values()].filter(d=>d.trigger==='card'&&level(d,'trigger-level')===L);

test('the first and the last fight with each region boss open with that boss on screen',()=>{
  for(const [key,who,first,last] of BOND){
    assert.equal(c1BossDef(first),'bboss:'+key);assert.ok(isC1NamedEncounter(first));
    for(let L=first-4;L<first;L++)assert.notEqual(c1BossDef(L),'bboss:'+key,'the first meeting is stage '+first);
    assert.equal(c1BossDef(last),'bboss:'+key+'-king');
    for(const L of [first,last])assert.ok(cards(L).some(d=>shows(d,who)),who+' before stage '+L);
    // Nothing names or shows the boss earlier than that first meeting.
    for(const [id,d] of defs){
      const at=level(d,'trigger-level')??level(d,'max-cleared-level');
      if(['card','after'].includes(d.trigger)&&Number.isInteger(at)&&at<(d.trigger==='card'?first:first))assert.ok(!shows(d,who),id+' shows '+who+' early');
    }
  }
});
test('each boss shares at least three scenes with its companion, the last fight included',()=>{
  for(const [,who,,last,mates] of BOND)for(const mate of mates){
    const both=[...defs].filter(([,d])=>shows(d,who)&&shows(d,mate)).map(([id])=>id);
    assert.ok(both.length>=3,who+' & '+mate+': '+both);
    assert.ok(cards(last).some(d=>shows(d,who)&&shows(d,mate)),mate+' faces '+who+' at the end');
  }
});
test('C1 keeps who the bosses were for C2',()=>{
  const ids=[...defs].filter(([id])=>/^(boss_p|c1p0|p01_|p03_l15|dawn1_|br_p06)/.test(id));
  for(const [id,d] of ids)for(const f of d.frames)assert.doesNotMatch(f.text,/대장님|언니였|책임자|시설관리|소장님|우리 부대장/,id+': '+f.text);
});
