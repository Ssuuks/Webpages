import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formationPortrait} from '../../assets/settlementart.js';
import {VN_STILLS} from '../../assets/vn-pose.js';
import {LEAD_IDS} from '../../assets/roster.js';
import {JOIN_ART,JOIN_SCENE_MOTION} from '../../assets/join-art.js';

function element(tag){
  return {tag,attrs:{},children:[],events:{},style:{setProperty(){}},
    classList:{add(){}},setAttribute(k,v){this.attrs[k]=v;},
    append(...items){this.children.push(...items);},
    addEventListener(t,f){this.events[t]=f;},remove(){this.removed=true;}};
}

test('formation thumbnails and details read the same adopted still; only detail can start a clip',()=>{
  const oldDoc=globalThis.document,oldWin=globalThis.window;
  try {
    globalThis.document={createElement:element};
    globalThis.window={matchMedia:()=>({matches:false})};
    for(const id of ['mungchi','fox','sprite','newt']){
      const idle=element('canvas'), thumb=formationPortrait(id,1,idle);
      const detail=formationPortrait(id,3,element('canvas'),{detail:true,name:id});
      assert.equal(thumb.tag,'span');
      assert.equal(thumb.children[1].src,JOIN_ART[id].still);
      assert.equal(thumb.events.click,undefined);
      assert.equal(detail.children[1].src,thumb.children[1].src);
      assert.equal(detail.tag,'button');
      assert.equal(typeof detail.events.click,'function');
      assert.equal(thumb.children[1].hidden,true);
      thumb.children[1].onload();
      assert.equal(thumb.children[1].hidden,false);
      assert.equal(idle.removed,true);
    }
    for(const [id,options] of [['bori',{detail:true}],['fox',{detail:true,motion:false}]]){
      const f=formationPortrait(id,3,element('canvas'),options);
      assert.equal(f.tag,'span');assert.equal(f.events.click,undefined);
    }
    window.matchMedia=()=>({matches:true});
    assert.equal(formationPortrait('mungchi',3,element('canvas'),{detail:true}).tag,'span');
    const fallback=element('canvas');
    assert.equal(formationPortrait('unregistered',1,fallback),fallback);
    assert.match(JOIN_SCENE_MOTION.mungchi.clip,/story-mungchi-join-motion\.webp$/);
    assert.match(JOIN_SCENE_MOTION.fox.clip,/story-moru-first-meeting-v10\.webp$/);
  } finally {globalThis.document=oldDoc;globalThis.window=oldWin;}
});


test('all hero head crops use the canonical still without cropping the detail portrait',()=>{
  const oldDoc=globalThis.document;
  try {
    globalThis.document={createElement:element};
    for (const id of LEAD_IDS) {
      const thumb=formationPortrait(id,1,element('canvas')).children[1];
      const detail=formationPortrait(id,3,element('canvas'),{detail:true,motion:false}).children[1];
      assert.equal(thumb.src,VN_STILLS[id],id);
      assert.equal(detail.src,thumb.src,id);
      assert.equal(thumb.className,'formation-face-head',id);
      const insets=thumb.style.objectViewBox.match(/[\d.]+(?=%)/g).map(Number);
      assert.equal(insets.length,4,id);
      assert.ok(insets[0]+insets[2]<100 && insets[1]+insets[3]<100,id);
      assert.equal(detail.style.objectViewBox,undefined,id);
    }
  } finally {globalThis.document=oldDoc;}
});

test('shipped join artwork and animation parameters are the projection of ART-DELIVERY', async()=>{
  const {execFileSync}=await import('node:child_process');
  const {readFileSync}=await import('node:fs');
  const {fileURLToPath}=await import('node:url');
  const output=execFileSync(process.execPath,[fileURLToPath(new URL('../../tools/build-join-art.mjs',import.meta.url)),'--check'],{encoding:'utf8'});
  assert.match(output,/9 existing characters/);
  const {characterJoinArt}=JSON.parse(readFileSync(new URL('../../art-concepts/ART-DELIVERY.json',import.meta.url)));
  const expected=new Set(characterJoinArt.characters.map(row=>row.id.slice(5)));
  assert.deepEqual(new Set(Object.keys(JOIN_ART)),expected);
  assert.equal(JOIN_ART.click,undefined);
  assert.equal(JOIN_ART.eutteum,undefined);
  for(const row of characterJoinArt.characters){
    const role=row.id.slice(5);
    assert.equal(JOIN_ART[role].still,'./'+row.still.path);
    assert.equal(JOIN_ART[role].motion,row.loop&&'./'+row.loop.path);
    assert.equal(JOIN_SCENE_MOTION[role]?.clip,row.scene&&'./'+row.scene.path);
  }
});
