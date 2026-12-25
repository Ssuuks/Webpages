import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BUST_TOP,formationPortrait,guideLine,paintBust,resultGuide,warmBusts} from '../../assets/settlementart.js';
import {PRODUCT_IMAGE_ROLES} from '../../assets/product-image-art.generated.js';
import {RAID_LINES} from '../../assets/story.js';
import {VN_STILLS} from '../../assets/vn-pose.js';
import {LEAD_IDS} from '../../assets/roster.js';
import {JOIN_ART,JOIN_SCENE_MOTION} from '../../assets/join-art.js';

function element(tag){
  return {tag,attrs:{},children:[],events:{},style:{setProperty(){}},
    classList:{add(){}},setAttribute(k,v){this.attrs[k]=v;},
    append(...items){this.children.push(...items);},
    addEventListener(t,f){this.events[t]=f;},remove(){this.removed=true;}};
}

test('formation thumbnails and details read the same adopted still; including retired motion details',()=>{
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
      assert.equal(detail.tag,'span');
      assert.equal(detail.events.click,undefined);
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
    assert.deepEqual(JOIN_SCENE_MOTION,{});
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

/* 영웅 상반신(결과 · 편성 · 무전탑 · 방어 화면) */
const MOODS=['base','happy','sad','serious'];
const FOLDER={fox:'moru-sol'};
test('every hero has a registered bust per mood: stills ship in the shell, motions load on demand, headroom matches the art manifest',()=>{
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  const shell=sw.slice(sw.indexOf('const SHELL ='),sw.indexOf('const TOWN_PLATES'));
  const lazy=sw.slice(sw.indexOf('const BUST_ART ='),sw.indexOf('const DEV_VN'));
  assert.deepEqual(Object.keys(BUST_TOP).sort(),[...LEAD_IDS].sort());
  for(const id of LEAD_IDS){
    const manifest=JSON.parse(readFileSync(new URL(`../../art-concepts/br-character/${FOLDER[id]??id}/manifest.json`,import.meta.url)));
    MOODS.forEach((mood,i)=>{
      const still=PRODUCT_IMAGE_ROLES[`product.bust.${id}.${mood}.still`],motion=PRODUCT_IMAGE_ROLES[`product.bust.${id}.${mood}.motion`];
      assert.ok(shell.includes(`'${still}'`)&&!shell.includes(`'${motion}'`)&&lazy.includes(`'${motion}'`),id+mood);
      const entry=manifest.motionPilot.bustExpressionMotions.find(e=>e.expression===mood),art=entry.images[0];
      // 제품은 가벼운 재압축본만 싣고, 무손실 정본은 저장소에 남는다
      assert.equal(entry.productMotion.sourceSha256,art.sha256);
      assert.deepEqual([entry.productMotion.dimensions,entry.productMotion.frameCount,entry.productMotion.durationMs],[art.dimensions,art.frameCount,art.durationMs]);
      assert.ok(entry.productMotion.bytes<art.bytes*.7,id+mood+' 용량');
      for(const [file,made] of [[still,entry.productStill],[motion,entry.productMotion]]){
        assert.equal('./'+made.path.replace('squad/',''),file);
        assert.equal(createHash('sha256').update(readFileSync(new URL('../../'+file.slice(2),import.meta.url))).digest('hex'),made.sha256);
      }
      assert.ok(Math.abs(BUST_TOP[id][i]-art.visibleFrameUnionBBox[1]/art.dimensions[1])<.006,id+mood+' 머리 위 빈칸');
    });
  }
});

async function bustStage(run){
  const oldImage=globalThis.Image,oldTimer=globalThis.setTimeout,loads=[],timers=[];
  globalThis.Image=class{constructor(){loads.push(this);}};
  globalThis.setTimeout=fn=>{timers.push(fn);return timers.length;};
  const img=()=>({dataset:{},hidden:true,isConnected:true,classList:{add(){}},style:{setProperty(){}},removeAttribute(){this.src=undefined;}});
  const settle=async()=>{for(let i=0;i<5;i++)await null;};
  const done=async(at,ok=true)=>{ok?loads.at(at).onload():loads.at(at).onerror();await settle();};
  try{return await run({img,loads,done,wait:()=>timers.splice(0).forEach(f=>f())});}
  finally{globalThis.Image=oldImage;globalThis.setTimeout=oldTimer;}
}
const role=(id,mood,kind)=>PRODUCT_IMAGE_ROLES[`product.bust.${id}.${mood}.${kind}`];
test('a bust shows its still first, swaps only the visible hero, and stays still when asked or when the file fails',()=>bustStage(async({img,loads,done,wait})=>{
  const a=img();
  assert.ok(paintBust(a,'bori','base'));assert.equal(a.src,role('bori','base','still'));
  paintBust(a,'nabi','base');wait();
  assert.deepEqual(loads.map(x=>x.src),[role('nabi','base','motion')],'넘긴 동료의 모션은 받지 않는다');
  assert.equal(a.src,role('nabi','base','still'),'다 받기 전·실패 때는 정지 컷');
  paintBust(a,'cat','base');await done(0);
  assert.equal(a.src,role('cat','base','still'),'늦게 온 모션이 다른 동료를 덮지 않는다');
  wait();await done(1);assert.equal(a.src,role('cat','base','motion'));
  a.src='playing';paintBust(a,'cat','base');assert.equal(a.src,'playing','같은 그림은 처음부터 다시 재생하지 않는다');
  paintBust(a,'cat','base',()=>true);assert.equal(a.src,role('cat','base','still'),'저사양을 켜면 정지 컷으로 돌아온다');
  paintBust(a,'cat','base');assert.equal(loads.length,3,'받은 적 있는 모션은 기다리지 않는다');await done(2);assert.equal(a.src,role('cat','base','motion'),'다시 끄면 같은 그림도 움직인다');
  const f=img();paintBust(f,'fox','sad');wait();await done(-1,false);assert.equal(f.src,role('fox','sad','still'));paintBust(f,'fox','sad');wait();
  assert.equal(loads.filter(x=>x.src===role('fox','sad','motion')).length,2,'못 받은 모션은 다음에 다시 받는다');
  const n=loads.length,b=img();paintBust(b,'click','sad',()=>true);wait();
  assert.equal(b.src,role('click','sad','still'));assert.equal(loads.length,n);
  assert.equal(paintBust(b,'folk','base'),false);assert.equal(b.hidden,true);
}));

test('result motions are fetched one at a time during battle, and stop when stilled or no longer needed',()=>bustStage(async({img,loads,done})=>{
  let live=true;const all=warmBusts('newt',['happy','sad'],()=>false,()=>live);
  assert.deepEqual(loads.map(x=>x.src),[role('newt','happy','motion')]);assert.equal(loads[0].fetchPriority,'low');
  await done(0);assert.equal(loads[1].src,role('newt','sad','motion'));await done(1);await all;
  const n=loads.length;await warmBusts('newt',['happy','sad']);assert.equal(loads.length,n,'받은 것은 다시 받지 않는다');
  const a=img();paintBust(a,'newt','happy');await done(-1);assert.equal(a.src,role('newt','happy','motion'),'결과 화면에서 기다리지 않고 움직인다');
  const left=warmBusts('puppy',['happy','sad'],()=>false,()=>live);live=false;const m=loads.length;await done(-1);await left;assert.equal(loads.length,m);
  await warmBusts('sprite',['happy'],()=>true);assert.equal(loads.length,m,'저사양 · 동작 줄이기에서는 받지 않는다');
}));

test('the hero-motion setting reaches every bust screen, not only the campfire',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  const calls=main.match(/(?:paintBust|campfireActor)\((?:[^()]|\([^()]*\))*\)/g).filter(c=>!c.startsWith('paintBust(id'));
  assert.equal(calls.length,4);for(const c of calls)assert.match(c,/stillHero\)$/);
  assert.equal(main.match(/still: stillHero,\n  data:/g).length,2,'수비대 · 방어 시설 화면');
});

test('defense guides show only joined speakers; results stand the speaker or the acting hero with the outcome mood',()=>bustStage(({img})=>{
  const oldDoc=globalThis.document;globalThis.document={createElement:element};
  try{
    const line=()=>({textContent:'',hidden:false,children:[],append(...x){this.children=x;}});
    const still=()=>true,flags=[],bust=()=>Object.assign(img(),{parentElement:{toggleAttribute:(k,v)=>flags.push(v)}});
    let el=line(),b=bust();
    guideLine(el,b,RAID_LINES.fort,'쪽지',{still,joined:false});assert.equal(b.hidden,true);assert.equal(b.src,undefined);
    guideLine(el,b,RAID_LINES.fort,'쪽지',{still,joined:true});assert.equal(b.src,role('cat','base','still'));assert.equal(el.children.length,1,'상반신이 있으면 작은 얼굴은 뺀다');
    assert.deepEqual(flags,[false,true]);
    el=line();b=img();resultGuide(el,b,RAID_LINES.won,'주민',{still,actor:'nabi',won:true});
    assert.equal(b.src,role('nabi','happy','still'));assert.equal(el.children.length,2,'주민 대사에는 주민 얼굴');
    b=img();resultGuide(el,b,RAID_LINES.lost,'보리',{still,joined:true,actor:'nabi'});assert.equal(b.src,role('bori','sad','still'));
    b=img();resultGuide(el,b,RAID_LINES.hurt,'주민',{still,actor:''});assert.equal(b.hidden,true);
    for(const L of Object.values(RAID_LINES))if(L.mood)assert.ok(role(L.who,L.mood,'motion'),L.who+L.mood);
  }finally{globalThis.document=oldDoc;}
}));
