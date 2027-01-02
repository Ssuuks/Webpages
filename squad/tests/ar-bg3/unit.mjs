import test from 'node:test';
import assert from 'node:assert/strict';
import {createBG3CodeSource} from '../../testlab/bg3.js';
test('BG3-01 does not load product HD PNGs or environment images',async()=>{
  const s=createBG3CodeSource();
  assert.equal(s.enabled,false);
  assert.deepEqual(s.names(),[]);
  assert.deepEqual(s.boot(),[]);
  assert.deepEqual(await s.load(['soldier','boss','grunt']),[]);
  assert.equal(s.get('soldier'),null);
  assert.equal(s.hasEnv('sand-pass'),false);
  assert.equal(await s.loadEnv('sand-pass'),null);
  assert.deepEqual(s.loaded,[]);
  assert.deepEqual(s.failed,[]);
});

import {createBG3PilotSource} from '../../testlab/bg3.js';
import {ENGINE,FRAMES,INFANTRY_MATRIX,INFANTRY_ANIMATION,infantrySource} from '../../testlab/bg3-infantry.js';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {advanceFireFrame,squadMarch,BODY_WALK,isMungchiBasicProjectile,drawMungchiTracer,formGeom,crowdArrange,formPositions,TIER,TROOP_ART_SCALE,bg3LooseArrange,bg3LooseTarget,heroClearSlot} from '../../assets/render.js';
test('BG3-02 preoutlined eight-frame matrix is accepted at native HD3 size',()=>{
  assert.deepEqual([ENGINE,FRAMES],[42,8]);
  const src=infantrySource();
  assert.equal(src.preoutlined,true);
  assert.deepEqual(src.animation,INFANTRY_ANIMATION);
  assert.equal(src.px.data.length,42*42*8*4);
  assert.equal(hdSheetSource('soldier',src),src);
  assert.ok(src.frames.every(f=>f[2]===42&&f[3]===42&&f[4]===21&&f[5]===39));
  for(let i=3;i<src.px.data.length;i+=4)assert.ok(src.px.data[i]===0||src.px.data[i]===255);
  assert.equal(hdSheetSource('soldier',{...src,animation:null,preoutlined:false}),null);
  assert.equal(hdSheetSource('soldier',{...src,frames:src.frames.slice(0,6)}),null);
  assert.equal(hdSheetSource('soldier',{...src,frames:src.frames.map((f,i)=>i===3?[...f.slice(0,4),18,39]:f)}),null);
});
test('BG3-02 matrix input rejects invalid dimensions, palette symbols, and loop',()=>{
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,size:41}));
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,anchor:[20,39]}));
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,frames:INFANTRY_MATRIX.frames.slice(0,7)}));
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,frames:INFANTRY_MATRIX.frames.map((f,i)=>i?f:['!'+f[0].slice(1),...f.slice(1)])}));
});
test('BG3-02 every frame is visited, stable 3/4 groups, stop holds neutral pose',()=>{
  const a=INFANTRY_ANIMATION;
  assert.equal(new Set(Array.from({length:8},(_,i)=>advanceFireFrame(a,(i+.1)/a.fps,1,true))).size,8);
  for(const groups of [3,4]){
    const anim={...a,phaseGroups:groups};
    const offsets=groups===3?[0,3,5]:[0,2,4,6];
    assert.deepEqual(Array.from({length:groups},(_,id)=>advanceFireFrame(anim,0,id,true)),offsets);
    for(const n of [11,50,100,205]){
      const phase=Array(8).fill(0);
      for(let id=1;id<=n;id++)phase[advanceFireFrame(anim,0,id,true)]++;
      const active=phase.filter(Boolean);
      assert.equal(active.length,groups);
      assert.ok(Math.max(...active)-Math.min(...active)<=1);
      const ids=Array.from({length:n},(_,i)=>i+1);
      const before=new Map(ids.map(id=>[id,advanceFireFrame(anim,1,id,true)]));
      for(const id of ids.reverse().slice(1))assert.equal(advanceFireFrame(anim,1,id,true),before.get(id));
    }
  }
  assert.throws(()=>matrixHDSource({...INFANTRY_MATRIX,animation:{...a,phaseGroups:8}}));
  assert.equal(advanceFireFrame(a,1e6,205,false),0);
});
test('BG3-02 one cached soldier only, no product HD or painted environment',async()=>{
  const src=createBG3PilotSource();
  assert.deepEqual(src.names(),['soldier']);
  assert.equal(src.get('soldier'),src.get('soldier'));
  assert.equal(src.get('sq10'),null);
  assert.equal(src.hasEnv('sand-pass'),false);
  assert.deepEqual(await src.load(['soldier','sq10','boss']),['soldier']);
});

test('BG3-02 existing crowd keeps sprite size and compresses slots in a fixed footprint',()=>{
  const g={...formGeom(2.5,16,10,11,17),D:1.5,S:31.5};
  assert.equal(TIER[0].w,14);
  assert.equal(TIER[0].h,14);
  const dense=[];
  for(const n of [13,50,100,205]){
    const arr=crowdArrange(n,g), pos=formPositions(arr,g);
    assert.equal(arr.scale,1);
    assert.ok(pos.every(p=>p.scale===1&&Math.abs(p.x)<=g.R+1e-8&&Math.abs(p.z)<=g.D+1e-8));
    const rows=new Map();
    for(const p of pos){if(!rows.has(p.r))rows.set(p.r,[]);rows.get(p.r).push(p);}
    const gaps=[];
    for(const row of rows.values())for(let j=1;j<row.length;j++)gaps.push(Math.abs(row[j].x-row[j-1].x));
    dense.push(gaps.length?Math.min(...gaps):Infinity);
  }
  // Row topology changes at different counts; minimum gap is not monotonic.
  assert.ok(dense[2]<dense[1] && dense[3]<=dense[2]);
});

test('BG3 150% allied art keeps fixed scale and reduces only dense visual slots',()=>{
  assert.equal(TROOP_ART_SCALE,1.5);
  for(const ppm of [12,16,20]){
    for(const n of [1,10,11,13,50,100,205,500,1000]){
      const R=Math.min(2.4,.35+.18*Math.sqrt(n));
      const g=formGeom(R,ppm,10,11,ppm+1),comp=[n,0,0,0];
      for(const arrange of [s=>crowdArrange(n,g,s),s=>bg3LooseArrange(n,g,comp,s)]){
        const base=arrange(1),large=arrange(TROOP_ART_SCALE),pos=formPositions(large,g);
        assert.equal(large.artScale,TROOP_ART_SCALE);
        assert.equal(pos.length,large.count);
        assert.ok(large.count<=base.count && large.count<=n);
        if(n<=12)assert.equal(large.count,n);
        if(n>=50)assert.ok(large.count<base.count);
        assert.equal(pos.reduce((sum,p)=>sum+1,0),large.count);
        assert.ok(pos.every(p=>p.scale===1 && Number.isFinite(p.x) && Number.isFinite(p.z) && Math.abs(p.x)<=g.R+1e-8 && Math.abs(p.z)<=g.D+1e-8));
        if(large.loose)for(const [i,p] of pos.entries()){
          const q=bg3LooseTarget(p,g,i+1);
          assert.ok(Math.abs(q.x)<=g.R+1e-8 && Math.abs(q.z)<=g.D+1e-8);
          assert.deepEqual(bg3LooseTarget(p,g,i+1),q);
        }
      }
    }
  }
});

test('BG3-02 natural gait keeps two transparent center pixels and modest stance',()=>{
  const {frames,animation}=INFANTRY_MATRIX;
  assert.equal(animation.fps,10);
  assert.equal(animation.phaseGroups,4);
  for(const f of frames){
    assert.ok(f.slice(34).every(r=>r.slice(20,22)==='..'));
    const xs=f.slice(34).flatMap(r=>[...r].flatMap((k,x)=>k==='.'?[]:[x]));
    assert.equal(Math.max(...xs)-Math.min(...xs)+1,13);
  }
  const footY=(frame,side)=>Math.max(...frame.flatMap((r,y)=>y<34?[]:[...r.slice(side?22:0,side?42:20)].some(k=>k!=='.')?[y]:[]));
  for(let i=0;i<4;i++){
    assert.equal(footY(frames[i],false),footY(frames[i+4],true));
    assert.equal(footY(frames[i],true),footY(frames[i+4],false));
  }
  const src=infantrySource();
  let hash=2166136261>>>0;
  for(const b of src.px.data)hash=Math.imul(hash^b,16777619)>>>0;
  assert.equal(hash,0xdb560182);
});

test('BG3-02 loose formation keeps at most three rows without scaling or unstable XY noise',()=>{
  for(const n of [0,1,2,11,12,13,25,50,100,200,500,9999]){
    const R=Math.min(2.4,.35+.18*Math.sqrt(Math.max(n,1)));
    const g=formGeom(R,16,10,11,17),a=bg3LooseArrange(n,g,[n,0,0,0]);
    const p=formPositions(a,g),q=p.map((v,i)=>bg3LooseTarget(v,g,i+1));
    assert.equal(p.length,a.count);
    const full=n>12?crowdArrange(n,g):{count:n,comp:[n,0,0,0].join(',')};
    assert.equal(a.columns,Math.max(1,Math.ceil(Math.sqrt(full.count))));
    assert.equal(a.count,Math.min(full.count,a.columns*3));
    assert.ok(a.sizes.length<=3);
    const kept=a.comp.split(',').map(Number), previous=full.comp.split(',').map(Number);
    assert.equal(kept.reduce((sum,x)=>sum+x,0),a.count);
    if(n<=12)assert.deepEqual(kept,previous);
    else {
      assert.ok(kept.every((x,i)=>x<=previous[i]),'do not add sprites when reducing depth');
      assert.ok(kept.every((x,i)=>!previous[i]||x>0),'keep infantry and each existing promotion tier');
      if(n===25||n===50||n===200)assert.deepEqual(kept.slice(1),previous.slice(1));
    }
    assert.ok(a.sizes.every(k=>k>0&&k<=a.columns));
    if(a.sizes.length)assert.ok(Math.max(...a.sizes)-Math.min(...a.sizes)<=1);
    assert.ok(p.every(v=>v.scale===1));
    assert.ok(q.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.z)&&Math.abs(v.x)<=g.R+1e-8&&Math.abs(v.z)<=g.D+1e-8));
    if(n===1)assert.deepEqual(q[0],{x:0,z:0});
    if(n>=11){
      assert.ok(q.some((v,i)=>Math.abs(v.x-p[i].x)>1e-6));
      assert.ok(q.some((v,i)=>Math.abs(v.z-p[i].z)>1e-6));
      assert.ok(new Set(q.map(v=>v.z.toFixed(5))).size>a.sizes.length);
    }
    for(let i=p.length-1;i>=0;i--)assert.deepEqual(bg3LooseTarget(p[i],g,i+1),q[i]);
  }
});

import './hero-unit.mjs';

import {createSquad,periodicHeal,periodicHealRate} from '../../assets/battle/squad.js';
import {hudStatusModel,bossHudModel,mountLiveStatus,leaderLevelEffect} from '../../assets/battle/hud-status.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';
test('BG3 HUD periodic recovery reads the actual pipeline without spending the pool',()=>{
  const def={start:30,nMax:100},sq=createSquad(def);
  sq.recoveryByCause={contact:36};sq.pool=36;
  const pipe={at:k=>k==='heal.periodic'?[{v:1.2},{v:.3}]:k==='heal.mul'?[{v:2}]:[]};
  const before=structuredClone(sq);
  assert.equal(periodicHealRate(sq,def,pipe),3);
  assert.deepEqual(sq,before);
  assert.equal(periodicHeal(sq,def,pipe,1),3);
  assert.deepEqual([sq.pool,sq.n],[33,33]);
  assert.equal(periodicHealRate({...sq,pool:0},def,pipe),0);
  assert.equal(periodicHealRate({...sq,n:100},def,pipe),0);
  assert.equal(periodicHealRate({...sq,wiped:true},def,pipe),0);
  assert.equal(periodicHealRate(sq,def,{at:()=>[]}),0);
});
test('BG3 HUD shows the recovery rate now: a share of the lost troops slows down as they return',()=>{
  const def={start:2000,nMax:9999},sq=createSquad(def);sq.n=1000;sq.recoveryByCause={contact:1000};sq.pool=1000;
  const pipe={at:k=>k==='heal.periodic'?[{v:0.0515,e:{of:'lost'}}]:[]},first=periodicHealRate(sq,def,pipe);
  assert.equal(first,51.5);
  let back=0;for(let i=0;i<600;i++)back+=periodicHeal(sq,def,pipe,1/60);
  assert.ok(back>380&&back<420,'about 40% of the lost troops in 10 s, not 515: '+back);
  assert.ok(Math.abs(periodicHealRate(sq,def,pipe)-sq.pool*0.0515)<1e-9&&periodicHealRate(sq,def,pipe)<first);
});
test('BG3 HUD timed effects use real remaining duration and source targets',()=>{
  const mod={mod:'bmod:test',owner:'skill',src:'bhero:mungchi',left:3.21,effects:[
    {kind:'attack.mul',src:['body','special']},{kind:'attack.speed',src:['special'],targetIds:['bspecial:sniper']}]};
  const s={phase:'run',squad:{pool:33,recoveryRate:3},timedMods:[mod,{...mod,left:null}]};
  const v=hudStatusModel(s);
  assert.deepEqual([v.pool,v.rate,v.effects.length],[33,3,2]);
  assert.equal(v.effects[0].label,'본대·특수병 화력 강화');
  assert.match(v.effects[1].label,/저격|특수병/);
  assert.equal(v.effects[0].left,3.3);
  assert.equal(hudStatusModel({...s,squad:{pool:0,recoveryRate:3}}).rate,0);
  assert.deepEqual(hudStatusModel({...s,timedMods:[{...mod,left:0}]}).effects,[]);
  assert.equal(hudStatusModel({...s,timedMods:[{...mod,left:5}]}).effects[0].left,5);
  assert.deepEqual(hudStatusModel({...s,phase:'won'}).effects,[]);
});
test('BG3 HUD boss warning, firing, cancel, stagger and death consume actual projection',()=>{
  const s={L:15,phase:'arena',t:10,boss:{hp:100,patternRoles:['slam','charge']},
    newTelegraphs:[{source:'boss',pat:0}],bossPatternFired:[-1,10.35]};
  assert.deepEqual(bossHudModel(s).map(e=>e.state),['warn','fire']);
  assert.deepEqual(bossHudModel({...s,boss:{...s.boss,stun:1}}).map(e=>e.state),['stun']);
  assert.deepEqual(bossHudModel({...s,newTelegraphs:[],bossPatternFired:[]}),[]);
  assert.deepEqual(bossHudModel({...s,boss:{...s.boss,dead:true}}),[]);
});
test('BG3 HUD repeated read-only projection does not change the actual BR run',async()=>{
  const {labContent,launchLab}=await import('../../testlab/encounter.js');
  const config={level:1,scenario:'empty',troops:50,hero:'bori',charged:true};
  const a=launchLab(labContent,config),b=launchLab(labContent,config);
  let seen=false;
  for(let i=0;i<90;i++){
    const input={dir:0,skill:i===0};
    a.session.step(input);b.session.step(input);
    syncCampaignView(a.screen,a.session,{events:true});
    const v=hudStatusModel(a.screen);bossHudModel(a.screen);
    if(v.effects.some(e=>e.label==='피해 −35%'))seen=true;
  }
  assert.ok(seen,'Bori timed skill reached HUD from BR');
  assert.deepEqual(a.session.view(),b.session.view());
  assert.deepEqual(a.session.checkpoint(),b.session.checkpoint());
});

test('real timed hero effects show the exact catalog level, target and signed change',async()=>{
  const {labContent,launchLab}=await import('../../testlab/encounter.js');
  for(const [id,labels] of [['mungchi',['본대·특수병 화력 +12%']],['fox',['충돌 손실 −45%']],['newt',['특수병·대장 화력 +25%','특수병·대장 공격 속도 +15%']]]){
    const a=launchLab(labContent,{level:1,scenario:'empty',troops:50,hero:id,heroLevel:1,charged:true});
    a.session.step({dir:0,skill:true});
    syncCampaignView(a.screen,a.session,{events:true});
    const v=hudStatusModel(a.screen);for(const label of labels)assert.ok(v.effects.some(e=>e.label===label),id+': '+JSON.stringify(v.effects));
    assert.ok(a.screen.timedMods.some(m=>m.effects.some(e=>Number.isFinite(e.value))));
  }
});

test('live HUD shows one current neutral DPS rather than competing percent bonuses',()=>{
  const make=()=>({children:[],dataset:{},hidden:false,textContent:'',classList:{add(){},toggle(){}},
    append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}});
  const old=globalThis.document;globalThis.document={createElement:make};
  try{
    const root=make(),portrait=make(),slots={hero:make(),kills:make(),distance:make(),effects:make()};portrait.id='skillFace';
    const update=mountLiveStatus(root,null,portrait,slots),state={phase:'run',squad:{n:1940,pool:0,z:104},hero:{id:'newt',lv:7,basicDps:1234},
      growth:{role:'defense',segmentPeak:1940,eligibleKills:20,distanceMm:104000,bonusPct:10,capped:false}};
    update(state);const [peak,source,bonus]=root.children[0].children;
    assert.equal(peak.dataset.pair,'구간 최고 1,940');
    assert.equal(bonus.dataset.pair,'초당 피해 1,234');assert.equal(source.hidden,true);
    assert.equal(slots.hero.children.length,2,'only fixed level info sits at the top of the right plate');
    assert.equal(slots.hero.children[0].children.at(-1).textContent,'Lv7','the level stays one large value, not just its digit');
    for(const [id,role,name] of [['nabi','attack','처치 성장'],['mungchi','operations','병력 성장']]){
      update({...state,hero:{id,lv:7,basicDps:567},growth:{...state.growth,role,bonusPct:15}});
      assert.equal(bonus.dataset.pair,'초당 피해 567');assert.equal(source.hidden,true);
    }
    update({...state,growth:{...state.growth,bonusPct:100,capped:true}});
    assert.equal(bonus.dataset.pair,'초당 피해 1,234');assert.equal(source.hidden,true);
    // Product frames keep the last hero snapshot until the next screen loads.
    for(const phase of ['won','lost','title','town']){
      update({...state,phase});assert.equal(root.hidden,true,phase);assert.equal(bonus.hidden,true,phase);
    }
    update(state);assert.equal(root.hidden,false);assert.equal(bonus.dataset.pair,'초당 피해 1,234');
  }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});

test('BG3 HUD suppresses only live status during skill cut-in and restores current values',()=>{
  const make=()=>({children:[],dataset:{},hidden:false,textContent:'',classList:{
    values:new Set(),add(k){this.values.add(k);},toggle(k,v){if(v)this.values.add(k);else this.values.delete(k);},contains(k){return this.values.has(k);}
  },append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
  get lastElementChild(){return this.children.at(-1);}});
  const old=globalThis.document;globalThis.document={createElement:make};
  try{
    const root=make(),update=mountLiveStatus(root);
    const s={phase:'run',squad:{pool:36,recoveryRate:1.5},timedMods:[]};
    update(s);assert.equal(root.hidden,false);assert.equal(root.classList.contains('live-hud-skill-intro'),false);
    update(s,true);assert.equal(root.classList.contains('live-hud-skill-intro'),true);
    update({...s,squad:{pool:31,recoveryRate:1.5}},true);
    assert.equal(root.children[0].children[0].textContent,'되살릴 병력 31명');
    update({...s,squad:{pool:31,recoveryRate:1.5}},false);
    assert.equal(root.classList.contains('live-hud-skill-intro'),false);
    update({...s,squad:{pool:31,recoveryRate:0}});
    assert.equal(root.children[0].children[1].hidden,true);assert.equal(root.children[0].children[1].textContent,'');
    update({...s,squad:{pool:31,recoveryRate:0,autoRecoveryRate:2.8,sp:[{k:'medic',lv:1}]}});
    assert.equal(root.children[0].children[1].hidden,false);assert.equal(root.children[0].children[1].textContent,'2.8명/초');
    assert.equal(root.children[0].children[1].classList.contains('inactive'),false);
    update({...s,squad:{pool:31,recoveryRate:.3,autoRecoveryRate:3.1,sp:[{k:'medic',lv:1}]}});
    assert.equal(root.children[0].children[1].textContent,'3.1명/초');
    update({...s,squad:{pool:1000,recoveryRate:51.5}});
    assert.equal(root.children[0].children[1].textContent,'51.5명/초');
    update({...s,squad:{pool:31,recoveryRate:0,sp:[]}});
    assert.equal(root.children[0].children[1].hidden,true);assert.equal(root.children[0].children[1].textContent,'');
    update({...s,squad:{pool:0,recoveryRate:0,sp:[{k:'medic',lv:1}]}});
    assert.equal(root.children[0].children[1].hidden,true);assert.equal(root.children[0].children[1].textContent,'');
    update({...s,phase:'won'});assert.equal(root.hidden,true);
  }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});

test('leader level effect uses actual permanent catalog attack, not in-run growth',()=>{
  assert.equal(leaderLevelEffect({id:'bori',lv:1}),'');
  assert.equal(leaderLevelEffect({id:'bori',lv:3}),'기본 공격 +18%');
  assert.equal(leaderLevelEffect({id:'unknown',lv:3}),'');
  assert.equal(leaderLevelEffect({id:'fox',lv:3,growth:{bonusPct:80}}),'기본 공격 +18%');
  const make=()=>({children:[],dataset:{},hidden:false,textContent:'',classList:{add(){},toggle(){}},
    append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},get lastElementChild(){return this.children.at(-1);}});
  const old=globalThis.document;globalThis.document={createElement:make};
  try{
    const root=make(),badges=[],portrait={id:'skillFace',classList:{toggle(){}},after(el){badges.unshift(el);}};
    const update=mountLiveStatus(root,null,portrait);
    const s={phase:'run',squad:{n:20,pool:0},hero:{id:'bori',lv:3}};
    update(s);assert.equal(badges[0].textContent,'기본 공격 +18%');assert.equal(badges[1].textContent,'Lv3');
    update({...s,hero:{id:'fox',lv:1}});assert.equal(badges[0].hidden,true);assert.equal(badges[1].textContent,'Lv1');
    update({...s,hero:null});assert.ok(badges.every(b=>b.hidden));
  }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});

test('HD3 product source contains only registered matrices; no PNG or environment fallback',async()=>{
  const {createBG3MatrixSource}=await import('../../assets/pix/bg3-source.js');
  const {shotgunInfantrySource}=await import('../../assets/pix/bg3-infantry.js');
  const source=createBG3MatrixSource({bg3_shotgun_soldier:shotgunInfantrySource()});
  assert.deepEqual(source.boot(),['soldier','bg3_shotgun_soldier']);
  assert.deepEqual(await source.load(['soldier','boss','hero_nabi']),['soldier']);
  assert.equal(source.get('hero_nabi'),null);
  assert.equal(source.hasEnv('sand-pass'),false);
  assert.equal(await source.loadEnv('sand-pass'),null);
});

test('BG3 64px hero art is padded 1:1 into a 66px cell at the same logical ground anchor',async()=>{
  const {hero64MatrixSource}=await import('../../assets/pix/matrix.js');
  const {hdSheetSource}=await import('../../assets/pix/atlas.js');
  const {SHEETS}=await import('../../assets/pix/art.js');
  const rows=Array(64).fill('.'.repeat(64));
  rows[61]='.'.repeat(32)+'A'+'.'.repeat(31);
  const source=hero64MatrixSource({frames:SHEETS.hero_nabi.frames.map(()=>rows),palette:{A:'#123456'}});
  assert.equal(hdSheetSource('hero_nabi',source),source);
  assert.deepEqual(source.frames[0],[0,0,66,66,33,63]);
  assert.deepEqual([...source.px.data.slice((62*source.px.w+33)*4,(62*source.px.w+34)*4)],[18,52,86,255]);
  assert.equal(hdSheetSource('soldier',source),null);
  assert.equal(hdSheetSource('hero_nabi',{...source,format:undefined}),null);
  assert.equal(hdSheetSource('hero_nabi',{...source,frames:[[0,0,66,66,30,63],...source.frames.slice(1)]}),null);
  assert.throws(()=>hero64MatrixSource({frames:[rows.slice(1)],palette:{A:'#123456'}}),/hero64 art dimensions/);
});

test('Nabi width migration preserves every pixel relative to the anchor in all 15 frames',async()=>{
  const {heroWalkSource,hero64PaddingPilot}=await import('../../testlab/bg3-hero-walk.js');
  const {hdSheetSource}=await import('../../assets/pix/atlas.js');
  const a=heroWalkSource('hero_nabi'), b=hero64PaddingPilot();
  assert.equal(hdSheetSource('hero_nabi',a),a);
  assert.equal(hdSheetSource('hero_nabi',b),b);
  function anchored(src,i){
    const [x,y,w,h,ax,ay]=src.frames[i], out=[];
    for(let j=0;j<h;j++)for(let k=0;k<w;k++){
      const p=((y+j)*src.px.w+x+k)*4;
      if(src.px.data[p+3])out.push([k-ax,j-ay,...src.px.data.slice(p,p+4)]);
    }
    return out;
  }
  for(let i=0;i<a.frames.length;i++)assert.deepEqual(anchored(a,i),anchored(b,i));
});

test('HR2 only reserves one front-center visual slot, with or without enlarged troop art',()=>{
  for(const n of [11,49,50,100,205,1000])for(const ppm of [12,16,20]){
    const g=formGeom(Math.min(1.4,.35+.18*Math.sqrt(n)),ppm,10,11,ppm+1);
    for(const scale of [1,1.5])for(const arr of [crowdArrange(n,g,scale),bg3LooseArrange(n,g,[n,0,0,0],scale)]){
      const pos=formPositions(arr,g), before=structuredClone(pos);
      const slot=heroClearSlot(pos,n,{offsetZ:1.5});
      assert.equal(heroClearSlot(pos,n,{offsetZ:-1.5}),-1);
      assert.equal(heroClearSlot(pos,n,null),-1);
      if(n<50)assert.equal(slot,-1);
      else {
        assert.ok(slot>=0&&slot<pos.length);
        const front=Math.max(...pos.map(p=>p.z));
        assert.ok(Math.abs(pos[slot].z-front)<1e-7);
        assert.ok(pos.filter(p=>Math.abs(p.z-front)<1e-7).every(p=>Math.abs(p.x)>=Math.abs(pos[slot].x)-1e-7));
        assert.equal(pos.filter((p,i)=>i!==slot).length,pos.length-1);
        assert.equal(heroClearSlot(pos,n,{offsetZ:1.5}),slot);
      }
      assert.deepEqual(pos,before);
    }
  }
});

test('arithmetic gate panels match the title mark while gameplay valence stays separate',async()=>{
  const {gatePanelStyle}=await import('../../assets/render.js');
  const {cellGood}=await import('../../assets/core.js');
  const tone=(op,v)=>gatePanelStyle({op,v}).hex;
  assert.deepEqual([tone('add',3),tone('add',-3),tone('div',2),tone('mul',2)],
    ['#3E8BEA','#E8384F','#E1BE32','#259957']);
  assert.equal(tone('add',0),'#9696AF');
  assert.equal(tone('mul',1),tone('mul',2));
  assert.notEqual(tone('div',2),tone('unit',1));
  assert.equal(cellGood({op:'div',v:2}),-1);
  assert.equal(cellGood({op:'mul',v:1}),0);
});

test('a living squad always marches, even standing still (user decision 2026-12-22)',()=>{
  for(const phase of ['run','arena','offer']) assert.equal(squadMarch(phase,20),true,phase);
  for(const phase of ['won','lost','aborted']) assert.equal(squadMarch(phase,20),false,phase);
  assert.equal(squadMarch('arena',0),false);
  assert.equal(squadMarch.length,2,'boss state, vehicle rank and reduced motion must not stop the march again');
  assert.equal(new Set(Array.from({length:8},(_,i)=>
    advanceFireFrame(BODY_WALK,(i+.1)/BODY_WALK.fps,0,squadMarch('arena',20)))).size,8);
});

test('Mungchi contrast tracer uses only the authoritative basic projectile, not body fire or actives',()=>{
  assert.equal(isMungchiBasicProjectile({source:'hero',visualKey:'pistolShot'}),true);
  assert.equal(isMungchiBasicProjectile({source:'hero',sourceDef:'bhero:mungchi',ability:'l2ability:basic-mungchi'}),true);
  assert.equal(isMungchiBasicProjectile({source:'hero',sourceDef:'bhero:mungchi',ability:'l2ability:hero-mungchi'}),false);
  assert.equal(isMungchiBasicProjectile({source:'body',visualKey:'pistolShot'}),false);
  const marks=[],ctx={fillRect(...rect){marks.push([this.fillStyle,...rect]);}};
  drawMungchiTracer(ctx,12,20);
  assert.deepEqual(marks.map(x=>x.slice(1)),[[11,19,4,8],[12,20,2,6],[12,20,2,2]]);
  assert.deepEqual(marks.slice(1).map(x=>x[0]),['#65D8FF','#F4FDFF']);
});

test('cage world overlay is bound to all four approved exact front faces and a tracked crop (no generic substitution)', async () => {
  const { readFile } = await import('node:fs/promises');
  const { createHash } = await import('node:crypto');
  const { CAGE_HEADS, CAGE_HEAD_IMAGE, CAGE_HEAD_SHA256 } = await import('../../assets/pix/bg3-cage-heads.generated.js');
  const read = file => readFile(new URL('../../' + file, import.meta.url));
  const sum = data => createHash('sha256').update(data).digest('hex');
  const dir = 'art-concepts/bg3-sd-roster-v2/engine-pilots/soldier-motion-review/';
  const approved = JSON.parse(await read(dir+'manifest.json')).roster;
  const expected = {medic:'medic',sniper:'marksman',rocket:'rocket',flame:'flame'};
  assert.deepEqual(Object.keys(CAGE_HEADS),Object.keys(expected));
  for (const [kind, sourceID] of Object.entries(expected)) {
    const {state, assets:{frontNeutral: input}} = approved.find(row => row.id === sourceID);
    assert.equal(state,'APPROVED_PIXEL_INPUT');
    assert.equal(CAGE_HEADS[kind].source,dir+input.path);
    assert.equal(CAGE_HEADS[kind].sha256,input.sha256);
    assert.equal(sum(await read(CAGE_HEADS[kind].source)),input.sha256);
  }
  assert.equal(sum(await read('assets/battle-art/env/'+CAGE_HEAD_IMAGE)),CAGE_HEAD_SHA256);
});

test('ART-DELIVERY drives the four ID-keyed specialty art roles and Wiki rows', async () => {
  const {readFile} = await import('node:fs/promises');
  const {createHash} = await import('node:crypto');
  const {SPECIAL_ART, SPECIAL_ART_SOURCE_SHA256, SPECIAL_CAPTIVE_SHEET, CAGE_HEADS, specialArt} = await import('../../assets/pix/bg3-cage-heads.generated.js');
  const {battle} = await import('../../assets/catalog/battle-allies.js');
  const {createNativePixelGrid} = await import('../../assets/pix/bg3-native-roster.js');
  const {combatIconRaster} = await import('../../assets/pix/atlas.js');
  const read = path => readFile(new URL('../../'+path, import.meta.url));
  const sum = async path => createHash('sha256').update(await read(path)).digest('hex');
  const delivery = JSON.parse(await read('art-concepts/ART-DELIVERY.json')).specialArt;
  assert.equal(createHash('sha256').update(JSON.stringify(delivery)).digest('hex'),SPECIAL_ART_SOURCE_SHA256,
    'rebuild the generated runtime and Wiki when any binding or crop changes');
  const wiki = (await read('work/base-remaster/wiki/art.md')).toString().split('<!-- special-art:begin -->')[1].split('<!-- special-art:end -->')[0];
  const productIds = battle.filter(x=>x.namespace==='bspecial').map(x=>x.id).sort();
  assert.deepEqual(Object.keys(SPECIAL_ART).sort(),productIds);
  assert.deepEqual(SPECIAL_CAPTIVE_SHEET,delivery.captiveSheet);
  assert.equal(await sum(delivery.captiveSheet.path),delivery.captiveSheet.sha256);
  assert.equal(specialArt('mg'),null);
  assert.equal(specialArt('toString'),null);
  const pixelGrid=createNativePixelGrid();
  for(const [id,binding] of Object.entries(delivery.roles)){
    const role=specialArt(id);
    assert.equal(specialArt(role.kind),role);
    assert.equal(role.head,CAGE_HEADS[role.kind]);
    assert.deepEqual(role.head.crop,binding.front.crop);
    assert.equal(role.head.sha256,binding.front.sha256);
    assert.equal(binding.captive.frontSha256,binding.front.sha256);
    assert.deepEqual(role.captive,binding.captive.rect);
    const {sha256,...world}=binding.world;
    assert.deepEqual(role.world,world);
    assert.equal(await sum('assets/pix/native-actors/'+world.file),sha256);
    assert.equal(pixelGrid.army[world.id],'bg3_px_soldier_'+world.id);
    assert.deepEqual(combatIconRaster(id),combatIconRaster(role.kind),'same-role icon fallback');
    assert.ok(wiki.split('\n').some(row=>row.includes(id)&&row.includes(world.file)&&row.includes(role.head.source)));
  }
});

// Regression contracts for specialist positions and actual BR flame presentation.
import './special-rows.mjs';
import './special-flame.mjs';

test('HUD distinguishes real medic healing from periodic hero regeneration',async()=>{
 const {createProductBattleContent}=await import('../../assets/battle/product.js');
 const {createBattle}=await import('../../assets/battle/runtime.js');
 const content=await createProductBattleContent();
 const b=createBattle({content,config:{
  runId:'medic-hud-regression',seed:25,squad:'bsquad:main',mode:{win:'none'},
  initial:{troops:40,cap:500},stage:{rows:[],foes:[{def:'bfoe:brute',x:-.4,z:.55,hp:100},{def:'bfoe:brute',x:.4,z:.55,hp:100}],props:[],speed:0,window:{ahead:120,back:6}},
  loadout:{specials:[],facilities:[],kitMode:'attack',specialCap:4,referenceTroops:40}
 }});
 for(let i=0;i<2;i++)b.step({});
 assert.ok(b.state().squad.pool>0);
 assert.equal(b.command({kind:'addSpecial',special:'bspecial:medic'}).ok,true);
 const p=b.view();
 assert.equal(p.squad.recoveryRate,0);
 assert.ok(p.squad.autoRecoveryRate>0,'medic is included in numeric auto recovery rate');
 assert.ok(p.squad.specials.some(x=>x.kind==='bspecial:medic'));
 const hud=hudStatusModel({phase:p.phase,squad:{pool:p.squad.pool,recoveryRate:p.squad.recoveryRate,autoRecoveryRate:p.squad.autoRecoveryRate,sp:p.squad.specials.map(x=>({k:x.kind.split(':')[1]}))},timedMods:[]});
 assert.equal(hud.medic,true);assert.equal(hud.rate,p.squad.autoRecoveryRate); const checkpoint=b.checkpoint();b.view();assert.deepEqual(b.checkpoint(),checkpoint);
 for(let i=0;i<120&&!b.result();i++)b.step({});
 assert.ok(b.state().squad.ledger.healed>0,'medic actually restores lost troops');
});

test('Bori support heals four real combat losses without a medic and HUD never claims zero',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createBattle}=await import('../../assets/battle/runtime.js');
  const {recoveryHudModel}=await import('../../assets/battle/hud-status.js');
  const content=await createProductBattleContent();
  for(const support of [0,2,4,10]){
    const b=createBattle({content,config:{runId:'bori-small-pool',seed:25,squad:'bsquad:main',mode:{win:'none'},
      initial:{troops:298,cap:500},stage:{rows:[],foes:[{def:'bfoe:grunt',x:0,z:.55,hp:100}],props:[],speed:0,window:{ahead:120,back:6}},
      loadout:{specials:[],facilities:[],kitMode:'attack',specialCap:4,referenceTroops:298,
        hero:'bhero:penguin',supports:support?['bsupport:bori']:[],kitLevels:{'bhero:penguin':5,...(support?{'bsupport:bori':support}:{})}}}});
    for(let i=0;i<2;i++)b.step({});
    const p=b.view(),expected=({0:0,2:.0012,4:.0016,10:.0028})[support]*298;
    assert.equal(p.n,294);assert.equal(p.squad.pool,4);
    assert.ok(Math.abs(p.squad.autoRecoveryRate-expected)<1e-9);
    assert.deepEqual(recoveryHudModel({phase:p.phase,squad:{...p.squad,sp:[]}}),
      support===0?null:{pool:'4명',rate:({2:'0.3명/초',4:'0.4명/초',10:'0.8명/초'})[support]});
    let first=null;while(b.view().t<21){b.step({});if(first===null&&b.view().ledger.healed>0)first=b.view().t;}
    if(!support)assert.equal(first,null);
    else {assert.ok(Math.abs(first-1/expected)<.05);assert.equal(b.view().ledger.healed,4);assert.equal(b.view().squad.pool,0);assert.equal(b.view().squad.autoRecoveryRate,0);}
  }
});
test('Peak recovery: medic and Bori captain use the same segment peak, keep gear and explicit support synergies, and restore',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createBattle,restoreBattle}=await import('../../assets/battle/runtime.js');
  const content=await createProductBattleContent(),peak=294;
  const make=(hero,supports=[],kind='campaign')=>createBattle({content,config:{
    runId:'peak-recovery:'+hero,seed:25,squad:'bsquad:main',mode:{win:'none',kind},initial:{troops:peak,cap:9999,attackMul:2,heroCharge:100},
    stage:{rows:[],props:[],foes:Array.from({length:5},(_,i)=>({def:'bfoe:brute',x:0,z:.55+i*.05,hp:1000})),speed:0,window:{ahead:120,back:6}},
    loadout:{specials:[],facilities:[],kitMode:'attack',specialCap:4,referenceTroops:peak,hero:'bhero:'+hero,supports:supports.map(x=>'bsupport:'+x),kitLevels:{['bhero:'+hero]:5,...Object.fromEntries(supports.map(x=>['bsupport:'+x,2]))}}}});
  const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,`${x} != ${y}`);
  for(const hero of ['penguin','bori']){
    const b=make(hero);
    b.step({});b.step({});assert.ok(b.view().squad.pool>=40);
    const passive=hero==='bori'?peak*.0068:0;
    near(b.view().squad.recoveryRate,passive);
    assert.equal(b.command({kind:'addSpecial',special:'bspecial:medic'}).ok,true);
    const medic=Math.max(1.5,peak*.0035)*2*(hero==='bori'?1.29:1);
    near(b.view().squad.autoRecoveryRate,passive+medic);
    if(hero==='bori'){
      // Bori's active gear scaling is kept on its own heal slot with the same level grade; ordinary attack uses its original slot.
      b.step({skill:true});assert.ok(b.cues().some(x=>x.kind==='allied'&&x.what==='skill'&&x.ok));
      const from=b.checkpoint().stats.healing['hero:보리'].squad;
      assert.ok(Math.abs(from-Math.max(6,peak*.02)*1.36*1.28)<=1,from+' Bori heal pulse');
    }
    for(let i=0;i<17;i++)b.step({});
    const checkpoint=JSON.parse(JSON.stringify(b.checkpoint()));
    // A save may carry recovery power only on the dedicated heal slot. Invalid damage slots fail closed.
    const invalid=structuredClone(checkpoint);
    invalid.l2.entities.find(e=>e.id===invalid.forces.body.l2).slots[0].heal=50;
    assert.throws(()=>restoreBattle({content,checkpoint:invalid}),/recovery-only slot/);
    const restored=restoreBattle({content,checkpoint});
    for(let i=0;i<120;i++){b.step({});restored.step({});assert.equal(restored.digest(),b.digest());}
  }
  const e=make('penguin',['bori','cat'],'endless');e.step({});e.step({});
  near(e.view().squad.recoveryRate,peak*.0012*1.4);
  assert.ok(e.view().squad.pool>0);const next=e.view().n;
  assert.ok(e.command({kind:'beginSegment',stage:{rows:[],props:[],foes:[],speed:0,window:{ahead:120,back:6}}}).ok);
  assert.equal(e.state().squad.segmentPeak,next);near(e.view().squad.recoveryRate,next*.0012*1.4);
});
test('recovery line sits under the troop number: count and positive one-decimal rate, hidden when nobody can return or nothing brings them back',async()=>{
  const {recoveryHudModel}=await import('../../assets/battle/hud-status.js');
  const at=(pool,recoveryRate,phase='run',sp=[],autoRecoveryRate,mode={})=>recoveryHudModel({phase,squad:{n:50,pool,recoveryRate,sp,autoRecoveryRate},...mode});
  assert.deepEqual(at(292.9,.8),{pool:'292명',rate:'0.8명/초'});
  assert.equal(at(3,0),null,'a green +3 must not look like a gain when the squad has no way to bring them back');
  assert.equal(at(3,0,'run',[{k:'sniper',lv:1}]),null);
  assert.deepEqual(at(3,0,'run',[{k:'medic',lv:1}]),{pool:'3명',rate:null});
  for(const mode of [{raid:{}},{endless:{}}])assert.deepEqual(at(3,0,'run',[],0,mode),{pool:'3명',rate:null},'facilities and relics return troops there');
  assert.equal(at(3,.02).rate,'<0.1명/초','positive sub-decimal recovery is never displayed as zero or rounded up');
  assert.equal(at(4,.06).rate,'<0.1명/초');
  assert.equal(at(3,.1).rate,'0.1명/초');
  assert.equal(at(3,.19).rate,'0.1명/초','never overstated');
  assert.equal(at(3,0,'run',[{k:'medic',lv:1}],2.8).rate,'2.8명/초');
  assert.equal(at(3,.3,'run',[{k:'medic',lv:1}],3.1).rate,'3.1명/초');
  assert.equal(at(.4,.3),null);
  assert.equal(at(30,.3,'won'),null);
});

test('a long effect name wraps instead of pushing its remaining time out of the plate',async()=>{
  const {readFileSync}=await import('node:fs');
  const css=readFileSync(new URL('../../assets/battle/hud-status.css',import.meta.url),'utf8');
  assert.match(css,/\.hud-side \.live-hud-effect>span\{[^}]*min-width:0;[^}]*white-space:normal/);
  assert.match(css,/\.hud-side \.live-hud-effect>b\{flex:none;/);
});

// These ran only by hand before; each takes well under a second or guards the approved route data.
import './field-art.mjs';
import './field-facilities.mjs';
import './field-facility-quartet.mjs';
import './field-saw.mjs';
import './field-terrain.mjs';
import './field.mjs';
import './formation-depth.mjs';
import './native-mole.mjs';
import './squad-count-badge.mjs';

test('operations HUD uses the same current DPS as other growth types',()=>{
  const make=()=>({children:[],dataset:{},hidden:false,textContent:'',classList:{add(){},toggle(){}},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}});
  const old=globalThis.document;globalThis.document={createElement:make};
  try{
    const root=make(),portrait=make(),slots={hero:make(),kills:make(),distance:make(),effects:make()};portrait.id='skillFace';
    const update=mountLiveStatus(root,null,portrait,slots);
    const state={phase:'run',squad:{n:150,pool:0,z:104},hero:{id:'mungchi',lv:5,basicDps:30},
      growth:{role:'operations',segmentStart:100,segmentPeak:200,eligibleKills:20,distanceMm:104000,bonusPct:0,capped:false}};
    update(state);const [,source,bonus]=root.children[0].children;
    assert.equal(bonus.dataset.pair,'초당 피해 30');assert.equal(source.hidden,true);assert.equal(bonus.hidden,false);
    update({...state,squad:{...state.squad,n:75},hero:{...state.hero,basicDps:15}});assert.equal(bonus.dataset.pair,'초당 피해 15');
    update({...state,hero:{id:'click',lv:5,basicDps:33},growth:{...state.growth,bonusPct:10}});
    assert.equal(bonus.dataset.pair,'초당 피해 33');assert.equal(source.hidden,true);
  }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});
