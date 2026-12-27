import test from 'node:test';
import assert from 'node:assert/strict';
import {selectVNVisual,vnCommandErrorMessage} from '../../assets/vn-player.js';
const hero={who:'newt',slot:'left',art:'clean:newt',expression:'serious'};
const boss={who:'hareuruk',slot:'right',art:'fullbody.hareuruk.vn.king'};
const visual={background:'p05-plant',actors:[hero,boss]};
test('boss and hero use solo centered shots, without mutating authored cast',()=>{
 const before=structuredClone(visual);
 assert.deepEqual(selectVNVisual(visual,'hareuruk').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'newt').actors,[{...hero,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'narr','newt').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'cmd','newt').actors,[{...hero,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'cmd','other').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'cmd').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(visual,before);
});
test('general boss forms and two bosses also use a single centered shot',()=>{
 const general={who:'urak',slot:'left',art:'fullbody.urak.vn.general'};
 const duo={actors:[general,boss]};
 assert.deepEqual(selectVNVisual(duo,'urak').actors,[{...general,slot:'center'}]);
 assert.deepEqual(selectVNVisual(duo,'hareuruk').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual({actors:[general]},'narr').actors,[{...general,slot:'center'}]);
});
test('ordinary duo, CG, empty background and missing visual are unchanged',()=>{
 const ordinary={actors:[hero,{who:'mungchi',slot:'right',art:'clean:mungchi'}]};
 const cg={...visual,cg:'approved-cg'};
 const empty={background:'camp',actors:[]};
 for(const v of [ordinary,cg,empty,undefined])assert.equal(selectVNVisual(v,'newt'),v);
});

test('VN command failures distinguish tab ownership, stale camp and storage failures from generic errors',()=>{
  assert.match(vnCommandErrorMessage({ok:false,code:'read-only'}),/다른 탭에서 진행 중/);
  assert.match(vnCommandErrorMessage({ok:false,code:'stale-writer'}),/다른 탭에서 진행이 바뀌/);
  assert.match(vnCommandErrorMessage({ok:false,code:'STALE_CAMP'}),/이미 지난 대화/);
  assert.match(vnCommandErrorMessage({ok:false,code:'quota'}),/저장 공간/);
  assert.match(vnCommandErrorMessage({ok:false,code:'permission'}),/저장을 허용/);
  assert.match(vnCommandErrorMessage({ok:false,code:'damaged'}),/세이브 관리/);
  assert.equal(vnCommandErrorMessage(),vnCommandErrorMessage({ok:false,code:'INTERNAL'}));
});

// Through the real storyview -> VN option handler. DOM stub only: no layout or storage.
test('camp choice preserves the rejected command code through storyview, then permits a valid retry',async()=>{
  const {install}=await import('../ar-a01/dom-stub.mjs');
  const {createStoryView}=await import('../../assets/storyview.js');
  install();
  const shell=document.getElementById('storyVN');
  const root=document.getElementById('scrStory');root.hidden=true;
  globalThis.HTMLElement=class{static [Symbol.hasInstance](el){return el===shell;}};
  const bySelector=new Map();
  shell.querySelector=sel=>{if(!bySelector.has(sel))bySelector.set(sel,document.createElement('div'));return bySelector.get(sel);};
  shell.querySelector('.vn-log').hidden=true;
  shell.querySelector('.vn-who').style.getPropertyValue=()=>'';
  const options=shell.querySelector('.vn-options'),choices=[];
  options.replaceChildren=()=>{choices.length=0;};
  options.append=(b)=>{choices.push(b);};
  let tries=0,code='read-only';
  const view=createStoryView({data:()=>({set:{low:true}}),scene:{},sfx:{click(){}},faceEl:()=>document.createElement('span'),petFaceEl:()=>document.createElement('span')});
  assert.equal(view.playChoice('이슬 · 모닥불',{who:'sprite',text:'손 줘 봐.',visual:{cg:'__no_art__',actors:[]}},[
    {id:'0',text:'사람들 손'},{id:'1',text:'몰라'}],async id=>{
    assert.equal(id,'0');tries++;
    return code?{ok:false,code}:{ok:true,text:'고마워.'};
  }),true);
  const click=async()=>{const choice=choices[0];assert.ok(choice);choice.closest=()=>choice;shell.__fire('click',{target:choice});await new Promise(resolve=>setTimeout(resolve,0));};
  try{
    await click();assert.match(shell.querySelector('.vn-status').textContent,/다른 탭/);assert.equal(choices.length,2);
    code='STALE_CAMP';await click();assert.match(shell.querySelector('.vn-status').textContent,/지난 대화/);assert.equal(choices.length,2);
    code=null;await click();assert.equal(shell.querySelector('.vn-status').textContent,'');assert.equal(choices.length,0);assert.equal(tries,3);
    assert.equal(shell.querySelector('.vn-text').textContent,'고마워.');
  }finally{view.resetView();}
});
