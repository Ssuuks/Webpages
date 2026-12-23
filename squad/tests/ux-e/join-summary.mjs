import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatesView} from '../../assets/matesview.js';
import {trainingCombatNotes} from '../../assets/training-guide.js';
import {MATE_IDS} from '../../assets/roster.js';
import {defaults,heroLvOf} from '../../assets/store.js';
import {supLv} from '../../assets/mates.js';
class El {
  constructor(){this.children=[];this.innerHTML='';this.textContent='';}
  append(...xs){this.children.push(...xs)}
  replaceChildren(...xs){this.children=xs}
}
test('join summary uses canonical current sortie notes for every hero at all tested levels',()=>{
  globalThis.document={createElement:()=>new El()};
  try{
    for(const lv of [1,4,10]){
      const d=defaults();
      for(const id of MATE_IDS)d.mates[id]={star:lv===1?1:3,lv};
      const v=createMatesView({data:()=>d});
      for(const id of MATE_IDS){
        const notes=trainingCombatNotes(id,heroLvOf(d,id),supLv(d,id));
        const panel=new El();
        assert.ok(notes&&v.renderJoinDetails(panel,id),id);
        const [lead,support]=panel.children.at(-1).children;
        assert.ok(lead.innerHTML.includes(notes.skillName),id);
        assert.ok(lead.innerHTML.includes(notes.passive),id);
        assert.ok(support.innerHTML.includes(notes.support),id);
        assert.doesNotMatch(lead.innerHTML+support.innerHTML,/스킬 외침|원정에서는|솜씨가 터지면/);
        assert.equal(panel.children[1].children[1].children.length,3,id);
      }
    }
    const d=defaults();d.mates.mungchi={star:1,lv:1};
    const panel=new El();assert.ok(createMatesView({data:()=>d}).renderJoinDetails(panel,'mungchi'));
    const [lead,support]=panel.children.at(-1).children;
    assert.match(lead.innerHTML,/공격력 \+12%/);
    assert.match(support.innerHTML,/증원 게이트로 얻는 병력 \+2\.75%/);
    assert.doesNotMatch(support.innerHTML,/17\.3%/);
    assert.equal(createMatesView({data:()=>d}).renderJoinDetails(new El(),'click'),false);
  }finally{delete globalThis.document;}
});
