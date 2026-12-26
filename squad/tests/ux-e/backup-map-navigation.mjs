import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEAD_IDS} from '../../assets/roster.js';
import {heroLvOf} from '../../assets/store.js';
const source=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
test('region back always returns to landing before settlement, including sortie-card return',()=>{
  const start=source.indexOf('function renderLevels() {');
  const end=source.indexOf("const grid = $('levelGrid');",start);
  assert.ok(start>=0&&end>start);
  const code=source.slice(start,end)+'} return renderLevels;';
  for(const pre of [true,false])for(const mode of ['title','levels']){
    const el={scrLevels:{toggleAttribute(k,v){this[k]=v},querySelector:()=>({})},levelsBack:{dataset:{}},mapSettlement:{}};
    const render=new Function('$','presettled','mode','settlementPending','heroCount','data',code)(id=>el[id],()=>pre,mode,()=>true,()=>2,{});
    render();
    assert.equal(el.scrLevels['data-root'],pre);
    assert.equal(el.levelsBack.dataset.back,pre?'landing':'title');
    assert.equal(el.levelsBack.textContent,pre?'타이틀로':'마을로');
    assert.equal(el.mapSettlement.hidden,!pre);
  }
});
test('backup preview counts legacy and mate-only captains without double counting',()=>{
  const match=source.match(/function backupHeroCount\(d\) \{[^}]*\}/);
  assert.ok(match);
  const count=new Function('LEAD_IDS','heroLvOf',match[0]+'; return backupHeroCount;')(LEAD_IDS,heroLvOf);
  const data={heroes:{lv:{mungchi:1}},mates:{mungchi:{lv:2},fox:{lv:1}}};
  assert.ok(LEAD_IDS.includes('fox'));
  assert.equal(count(data),2);
  assert.equal(count({heroes:{lv:{}},mates:{}}),0);
  assert.equal(count({heroes:{lv:{mungchi:1}},mates:{mungchi:{lv:2}}}),1);
  assert.match(source,/cmpRow\('대장', backupHeroCount\(data\), backupHeroCount\(d\)\)/);
});
