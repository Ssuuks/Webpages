import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BUST_TOP,BUST_X,campMood,paintCamp,disposeMotion,formationPortrait,guideLine,paintBust,resultGuide,warmBusts} from '../../assets/settlementart.js';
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
  const lazy=sw.slice(sw.indexOf('const HERO_MOTIONS ='),sw.indexOf('const DEV_VN'));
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

// 가짜 화면: 그림의 onScreen이 보이는지 여부. see()가 브라우저처럼 보임 · 숨음을 알리고, wait()는 알린 뒤 기다린 시간까지 흘린다
const stageNow={timers:new Map(),loads:[]};
class FakeObserver{
  static all=new Set();
  constructor(tell){this.tell=tell;this.targets=new Map();FakeObserver.all.add(this);}
  observe(t){this.targets.set(t,null);}
  unobserve(t){this.targets.delete(t);}
  static see(){for(const o of FakeObserver.all){const list=[];for(const [target,was] of o.targets){const now=target.onScreen!==false;if(now!==was){o.targets.set(target,now);list.push({target,isIntersecting:now});}}if(list.length)o.tell(list);}}
}
async function bustStage(run){
  const kept=['Image','setTimeout','clearTimeout','IntersectionObserver'].map(k=>[k,globalThis[k]]);
  const loads=stageNow.loads=[],timers=stageNow.timers=new Map();let at=0;
  globalThis.Image=class{constructor(){stageNow.loads.push(this);}};
  globalThis.setTimeout=f=>{stageNow.timers.set(++at,f);return at;};
  globalThis.clearTimeout=id=>stageNow.timers.delete(id);
  globalThis.IntersectionObserver=FakeObserver;
  const img=()=>({dataset:{},hidden:true,onScreen:true,isConnected:true,classList:{add(){}},style:{setProperty(){}},removeAttribute(){this.src=undefined;}});
  const settle=async()=>{for(let i=0;i<5;i++)await null;};
  const done=async(i,ok=true)=>{ok?loads.at(i).onload():loads.at(i).onerror();await settle();};
  const see=()=>FakeObserver.see();
  const wait=()=>{see();const due=[...timers.values()];timers.clear();due.forEach(f=>f());};
  try{return await run({img,loads,done,see,wait});}
  finally{for(const [k,v] of kept){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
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
  paintBust(a,'cat','base');assert.equal(a.src,role('cat','base','motion'),'다시 끄면 같은 그림도 움직인다. 받아 둔 모션은 정지 컷을 거치지 않는다');assert.equal(loads.length,2);
  const f=img();paintBust(f,'fox','sad');wait();await done(-1,false);assert.equal(f.src,role('fox','sad','still'));paintBust(f,'fox','sad');wait();
  assert.equal(loads.filter(x=>x.src===role('fox','sad','motion')).length,2,'못 받은 모션은 다음에 다시 받는다');
  const n=loads.length,b=img();paintBust(b,'click','sad',()=>true);wait();
  assert.equal(b.src,role('click','sad','still'));assert.equal(loads.length,n);
  assert.equal(paintBust(b,'folk','base'),false);assert.equal(b.hidden,true);
}));

test('a hidden tab or a screen left early downloads nothing, and the motion starts once the hero is really shown',()=>bustStage(async({img,loads,done,see,wait})=>{
  const call=img(),send=img();send.onScreen=false;
  paintBust(call,'eutteum','base');paintBust(send,'bori','base');wait();
  assert.deepEqual(loads.map(x=>x.src),[role('eutteum','base','motion')],'숨은 파견 탭의 동료는 받지 않는다');
  send.onScreen=true;wait();assert.equal(loads.at(-1).src,role('bori','base','motion'),'탭을 열면 다시 그리지 않아도 받는다');
  await done(-1);assert.equal(send.src,role('bori','base','motion'));
  const left=img(),n=loads.length;paintBust(left,'fox','base');see();left.onScreen=false;wait();
  assert.equal(loads.length,n,'기다리는 동안 화면을 떠나면 받지 않는다');assert.equal(left.src,role('fox','base','still'));
  left.onScreen=true;paintBust(left,'fox','base');wait();assert.equal(loads.length,n+1,'돌아오면 받는다');
  const count=()=>[...FakeObserver.all].reduce((sum,o)=>sum+o.targets.size,0);
  const before=count(), requests=loads.length;
  for(let i=0;i<100;i++){
    const removed=img();paintBust(removed,'fox','serious');see();
    disposeMotion(removed);removed.isConnected=false; // 훈련소 재렌더
  }
  const detached=img();paintBust(detached,'fox','serious');see();
  detached.isConnected=false;detached.onScreen=false;wait();
  assert.equal(count(),before,'없어진 그림은 관찰 대상에 남지 않는다');
  assert.equal(loads.length,requests,'없어진 그림의 모션은 받지 않는다');
}));

test('campfire heroes keep a still cut from the same motion for every mood, registered with the shipped bytes',()=>{
  const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');
  const shell=sw.slice(sw.indexOf('const SHELL ='),sw.indexOf('const TOWN_PLATES')),lazy=sw.slice(sw.indexOf('const HERO_MOTIONS ='),sw.indexOf('const DEV_VN'));
  const read=path=>readFileSync(new URL('../../'+path.replace(/^(?:squad|\.)\//,''),import.meta.url)),sha=path=>createHash('sha256').update(read(path)).digest('hex');
  for(const id of LEAD_IDS){
    const folder={fox:'moru-sol'}[id]||id,pilot=JSON.parse(read(`art-concepts/br-character/${folder}/manifest.json`)).motionPilot;
    for(const mood of ['base','happy','sad','serious','signature']){
      const still=PRODUCT_IMAGE_ROLES[`product.campfire.${id}.${mood}.still`],motion=PRODUCT_IMAGE_ROLES[`product.campfire.${id}.${mood}.motion`];
      const entry=id==='sprite'?pilot.fullbodyExpressionCanon.expressions[mood]:
        mood==='base'?pilot.campfireMotion:pilot.expressionMotions.find(x=>x.expression===mood);
      const made=entry.productMotion;
      // 이슬 V09는 새로 승인된 30프레임 전체가 한 주기다. 으뜸만 책을 다시 펴는 여섯 컷을 덧붙인다.
      const count=id==='eutteum'&&mood==='base'?36:30;
      if(id==='sprite'){
        assert.equal(made.sourceSha256,sha(entry.optimizedReference.path));
        assert.equal(entry.sourceStill.sha256,sha(entry.sourceStill.path));
        assert.ok(!sw.includes(entry.optimizedReference.path.slice(6)));
      }
      assert.equal('squad/'+still.slice(2),entry.productStill.path);assert.equal('squad/'+motion.slice(2),made.path);
      assert.equal(sha(still),entry.productStill.sha256);assert.equal(sha(motion),made.sha256);
      assert.deepEqual([entry.productStill.dimensions,made.dimensions,made.frameCount,made.durationMs],[[360,640],[360,640],count,count*100]);
      assert.ok(shell.includes(`'${still}'`)&&!shell.includes(`'${motion}'`),id+mood);
      assert.ok(lazy.includes(`['${motion}', '${made.sha256.slice(0,16)}']`),'업데이트 때 내용을 가리는 해시: '+id+mood);
    }
  }
});

test('Bori signature selects the approved book-corrected three framing sources and replaces only the live campfire mood',()=>{
  const pilot=JSON.parse(readFileSync(new URL('../../art-concepts/br-character/bori/manifest.json',import.meta.url))).motionPilot;
  const paths=['expressionMotions','thighExpressionMotions','bustExpressionMotions'];
  for(const collection of paths){
    const entry=pilot[collection].find(e=>e.expression==='signature'),art=entry.images[0];
    assert.equal(entry.artCanonStatus,'APPROVED_CANONICAL_ART_REFERENCE');
    assert.equal(entry.archivedOriginal.storage,'GOOGLE_DRIVE_ARCHIVE');
    assert.ok(art.path.endsWith('-display.webp'));
    assert.equal(art.frameCount,30);assert.equal(art.durationMs,3000);
    assert.equal(createHash('sha256').update(readFileSync(new URL('../../'+art.path.replace('squad/',''),import.meta.url))).digest('hex'),art.sha256);
    assert.equal(entry.productApplied,collection==='expressionMotions');
  }
  const camp=pilot.expressionMotions.find(e=>e.expression==='signature');
  assert.equal(camp.productMotion.sourceSha256,camp.images[0].sha256);
  assert.equal(PRODUCT_IMAGE_ROLES['product.campfire.bori.signature.motion'],'./'+camp.productMotion.path.replace('squad/',''));
  assert.equal(PRODUCT_IMAGE_ROLES['product.campfire.bori.signature.still'],'./'+camp.productStill.path.replace('squad/',''));
  assert.ok(!Object.values(PRODUCT_IMAGE_ROLES).some(x=>x.includes('bori-signature-gemini-v02-transparent-v04-')));
  assert.ok(!PRODUCT_IMAGE_ROLES['product.bust.bori.signature.motion'],'no new bust-signature UI role');
});

test('the campfire hero starts from the first frame, keeps playing across redraws, and changes with the situation',()=>bustStage(async({img,loads,done,wait})=>{
  const camp=(id,mood,kind)=>PRODUCT_IMAGE_ROLES[`product.campfire.${id}.${mood}.${kind}`],a=img();
  assert.ok(paintCamp(a,'bori','base'));assert.equal(a.src,camp('bori','base','still'));
  wait();assert.deepEqual(loads.map(x=>x.src),[camp('bori','base','motion')]);await done(0);assert.equal(a.src,camp('bori','base','motion'));
  a.src='playing';paintCamp(a,'bori','base');assert.equal(a.src,'playing','탭을 바꿔 다시 그려도 처음부터 다시 재생하지 않는다');
  paintCamp(a,'bori','happy');assert.equal(a.src,camp('bori','happy','still'));wait();await done(-1,false);assert.equal(a.src,camp('bori','happy','still'),'못 받으면 정지 컷');
  const n=loads.length;paintCamp(a,'bori','sad',()=>true);wait();assert.equal(a.src,camp('bori','sad','still'));assert.equal(loads.length,n,'저사양 · 동작 줄이기');
  assert.equal(paintCamp(a,'folk','base'),false);assert.equal(a.hidden,true);
  assert.deepEqual([campMood(),campMood({alarm:true}),campMood({alarm:true,talked:true}),campMood({talked:true,story:true})],['base','serious','happy','signature']);
}));

test('result motions are fetched one at a time during battle, and stop when stilled or no longer needed',()=>bustStage(async({img,loads,done,wait})=>{
  let live=true;const all=warmBusts('newt',['happy','sad'],()=>false,()=>live);
  assert.deepEqual(loads.map(x=>x.src),[role('newt','happy','motion')]);assert.equal(loads[0].fetchPriority,'low');
  await done(0);assert.equal(loads[1].src,role('newt','sad','motion'));await done(1);await all;
  const n=loads.length;await warmBusts('newt',['happy','sad']);assert.equal(loads.length,n,'받은 것은 다시 받지 않는다');
  const a=img();paintBust(a,'newt','happy');assert.equal(a.src,role('newt','happy','motion'),'미리 받은 모션이 결과 화면에서 움직인다');
  const left=warmBusts('puppy',['happy','sad'],()=>false,()=>live);live=false;const m=loads.length;await done(-1);await left;assert.equal(loads.length,m);
  await warmBusts('sprite',['happy'],()=>true);assert.equal(loads.length,m,'저사양 · 동작 줄이기에서는 받지 않는다');
}));

test('the hero-motion setting reaches every bust screen, not only the campfire',()=>{
  const main=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
  const calls=main.match(/paintBust\((?:[^()]|\([^()]*\))*\)/g).filter(c=>!c.startsWith('paintBust(id'));
  assert.match(main,/paintCamp\(campActor,id,.*,stillHero\)/);
  assert.equal(calls.length,3);for(const c of calls)assert.match(c,/stillHero\)$/);
  assert.equal(main.match(/still: stillHero,\n  data:/g).length,1,'마을 방어 화면');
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
    b=img();resultGuide(el,b,RAID_LINES.won,'주민',{still,actor:''});assert.equal(b.hidden,true);
    for(const L of Object.values(RAID_LINES))if(L.mood)assert.ok(role(L.who,L.mood,'motion'),L.who+L.mood);
  }finally{globalThis.document=oldDoc;}
}));
test('hero figures are never faded with a mask, so the scene cannot show through their bodies',()=>{
  for(const file of ['ssd7','settlement','ux-r']){
    const css=readFileSync(new URL(`../../assets/${file}.css`,import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    for(const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      if(/(\.bust|\.guide-bust|\.ssd-actor|#campScene>img)(?![\w-])/.test(selector)&&!/::(after|before)/.test(selector))
        assert.doesNotMatch(body,/mask/,`${file}.css ${selector.trim()}: 인물 대신 인물과 배경을 함께 덮는 그늘을 쓴다`);
  }
});
test('centred heroes line up by their torso, not by the picture that also holds a cape or a prop',()=>{
  assert.deepEqual(Object.keys(BUST_X),Object.keys(BUST_TOP));
  for(const [id,xs] of Object.entries(BUST_X)){assert.equal(xs.length,4,id);for(const x of xs)assert.ok(x>.25&&x<.75,id);}
  const set={},img={classList:{add(){}},style:{setProperty:(k,v)=>{set[k]=v;}},dataset:{},removeAttribute(){}};
  assert.ok(paintBust(img,'mungchi','sad',()=>true));
  assert.equal(set['--bust-x'],BUST_X.mungchi[2]);
  const css=readFileSync(new URL('../../assets/ssd7.css',import.meta.url),'utf8');
  assert.match(css,/\.result-head \.bust\{left:50%;transform:translateX\(calc\(-100%\*var\(--bust-x,\.5\)\)\)\}/);
});
