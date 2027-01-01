// Exercise the actual main.js UI entry functions with a minimal isolated DOM;
// no mock progression/settlement ownership or product code copied into the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
function slice(start,end){return source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));}
function fixture(){
 const nodes=new Map(),timers=new Map();let next=0;
 const pane={scrollTop:340},nested={scrollTop:120};
 const $=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,style:{},dataset:{},scrollTop:0,
  classList:{values:new Set(),contains(k){return this.values.has(k)},add(k){this.values.add(k)},remove(k){this.values.delete(k)},toggle(k,v){v?this.values.add(k):this.values.delete(k)}},querySelector:()=>null,querySelectorAll:()=>[pane,nested],
  setAttribute(k,v){this[k]=v;},textContent:''});return nodes.get(id)};
 const nop=()=>{};
 const g=vm.createContext({$,data:{coins:289,deck:{lead:'fox'}},mode:'card',s:null,SCREENS:['scrTown','scrCard','scrHero','scrRaid'],TOWN_SUBSCREENS:new Set(),
  townSceneVisible:false,vnBattleReveal:null,syncField:nop,coverEntry:nop,prepareStories:nop,closeResourceHint:nop,townView:{setActive:nop},renderVillageTabs:nop,TOPBAR_SCREENS:new Set(['scrHero']),topbar:{mount:nop,leave:nop},readNewsAt:nop,trainingView:{track:nop,setView:nop},matesView:{setView:nop},renderHero:nop,armHistory:nop,sfx:{click:nop},
  syncSkillMode:nop,syncSkillAvoidRect:nop,syncFormationHudTop:nop,renderer:{},updateMusic:nop,compact:String,heroTab:'hero',heroPickFromCard:false,
  setTimeout(fn){timers.set(++next,fn);return next;},clearTimeout(id){timers.delete(id);}});
 vm.runInContext(slice('let toastT = 0;','/* 46.3 특별 구간 끝')+
   slice('function show(id) {','// Legacy internal')+
   slice('function showHudCoins(amount)','function updateHud()')+
   slice('function openHero(tab','function openUpg('),g);
 return {g,$,timers,pane,nested};
}
test('first and returning sortie card reads money from the committed current save',()=>{
 const {g,$}=fixture();$('hudCoins').textContent='0';g.show('scrCard');
 assert.equal($('hudCoins').textContent,'289');assert.equal($('hudCoins')['aria-label'],'코인 289');
 g.data.coins=298;g.show('scrCard');assert.equal($('hudCoins').textContent,'298');
 g.data.coins=201;g.show('scrHero');assert.equal($('hudCoins').textContent,'298');
});
test('quick launch stage banner sits in the cleared bottom strip, off the side status columns; clears on timeout or leaving play',()=>{
 const {g,$,timers}=fixture();
 assert.match(html,/<\/div>\s*<div id="stageStartNotice" hidden role="status"><\/div>/);
 assert.match(readFileSync(new URL('../../assets/battle/hud-status.css',import.meta.url),'utf8'),/#stageStartNotice\{position:fixed;[^}]*bottom:/);
 assert.match(source,/ownedRunId=run.id;[\s\S]*?mode = 'play';[\s\S]*?show\(null\);\s*showStageStartNotice\(stageNotice\)/);
 g.mode='play';g.showStageStartNotice('레벨 9 · ★★★ 355명');assert.equal($('stageStartNotice').hidden,false);
 assert.equal($('stageStartNotice').textContent,'레벨 9 · ★★★ 355명');[...timers.values()][0]();assert.equal($('stageStartNotice').hidden,true);
 g.showStageStartNotice('레벨 10');g.mode='pause';g.show('scrHero');assert.equal($('stageStartNotice').hidden,true);
});
test('reopening formation starts at the top without moving the scroll on in-screen refresh',()=>{
 const {g,pane,nested}=fixture();g.mode='card';g.openHero();
 assert.equal(pane.scrollTop,0);assert.equal(nested.scrollTop,0);
 pane.scrollTop=220;nested.scrollTop=43;g.openHero();
 assert.equal(pane.scrollTop,220);assert.equal(nested.scrollTop,43);
});
test('won campaign displays every pending acquisition before result, without stale join notices',async()=>{
 const pending=['fox','bori'],seen=[];let resumeStory;
 const g=vm.createContext({newlyEarned:()=>pending,openJoin:id=>{seen.push(id);return true;},
  joinAfter:null,playDueStory:fn=>{resumeStory=fn;}});
 vm.runInContext(slice('const storyBeforeResult =','/* 최초의 마을.')+';globalThis.start=storyBeforeResult;',g);
 let finished=false;const result=g.start().then(()=>{finished=true;});
 assert.deepEqual(seen,[],'story must be completed before acquisition');
 await Promise.resolve();assert.equal(finished,false);
 resumeStory();assert.deepEqual(seen,['fox']);await Promise.resolve();assert.equal(finished,false);
 pending.shift();g.joinAfter();assert.deepEqual(seen,['fox','bori']);await Promise.resolve();assert.equal(finished,false);
 pending.shift();g.joinAfter();await result;assert.equal(finished,true);
 const render=slice('async function showCampaignResult(','function canAffordUpg()');
 assert.match(render,/await storyBeforeResult\(\);/);
 assert.ok(render.indexOf('await storyBeforeResult()')<render.indexOf('renderResultStats('),'acquisition precedes result rendering');
 assert.doesNotMatch(render,/새 대장 합류|새 동료 합류|훈련소에서 만나요|동료 편성에서 만나요/);
});

test('formation informational toast never carries onto a sortie card or battle HUD',()=>{
 const {g,$}=fixture();g.mode='hero';g.toast('1장 엔딩 후 지원 가능');
 assert.equal($('toast').hidden,false);g.show('scrHero');assert.equal($('toast').hidden,false);
 g.mode='card';g.show('scrCard');assert.equal($('toast').hidden,true);
 g.mode='play';g.toast('전투 알림');g.show(null);assert.equal($('toast').hidden,false);
});

test('defense success toast stays in preparation and a later general toast resets the scope',()=>{
 const {g,$}=fixture();g.mode='raid';g.show('scrRaid');
 g.toast('시설 완성');$('toast').classList.add('raid-only');
 g.show('scrRaid');assert.equal($('toast').hidden,false);
 g.show('scrTown');assert.equal($('toast').hidden,true);
 g.mode='play';g.toast('전투 알림');assert.equal($('toast').classList.contains('raid-only'),false);
 g.show(null);assert.equal($('toast').hidden,false);
});


test('skill mode is a separate sibling button, gauge stays visual and statuses stay accessible',()=>{
 assert.match(html,/<button id="skillMode"[^>]*aria-pressed="false"[^>]*>[\s\S]*?<\/button>\s*<button id="skillBtn"/);
 const nodes=new Map(),progress=[];const $=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,textContent:'',style:{setProperty:(k,v)=>progress.push(v)},classList:{values:new Set(),toggle(k,v){if(v)this.values.add(k);else this.values.delete(k);},contains(k){return this.values.has(k);}},setAttribute(k,v){this[k]=v;}});return nodes.get(id)};
 const h={id:'fox',charge:.12,act:0,cd:0};const g=vm.createContext({$,s:{hero:h},mode:'play',brFor:()=>null,data:{set:{autoSkill:false}},HEROES:{fox:{skill:{name:'Counter'}}}});
 vm.runInContext(slice("let skillState = ''","function updateSpChips()"),g);const update=()=>g.updateHeroUi();update();
 assert.equal($('skillModeText').textContent,'수동');assert.equal($('skillMode')['aria-pressed'],'false');assert.match($('skillBtn')['aria-label'],/충전 중/);assert.equal(progress.at(-1),'0.120');
 h.charge=.78;update();assert.equal(progress.at(-1),'0.780');assert.equal($('skillModeText').textContent,'수동');assert.doesNotMatch($('skillBtn')['aria-label'],/%/);
 h.charge=1;update();assert.match($('skillBtn')['aria-label'],/준비!/);assert.equal($('skillModeText').textContent,'수동');
 g.data.set.autoSkill=true;update();assert.equal($('skillModeText').textContent,'자동');assert.equal($('skillMode')['aria-pressed'],'true');assert.match($('skillBtn')['aria-label'],/자동 대기/);
 h.act=3;update();assert.equal($('skillModeText').textContent,'자동');assert.match($('skillBtn')['aria-label'],/발동 3초/);h.act=0;h.cd=7;update();assert.equal($('skillModeText').textContent,'자동');assert.match($('skillBtn')['aria-label'],/대기 7초/);assert.equal($('skillLbl').textContent,'');assert.equal($('skillBtn').title,'Counter');assert.match($('skillBtn')['aria-label'],/^Counter · 자동 · 대기 7초$/);assert.equal($('skillLbl').classList.contains('has-gain'),false);
 // 딸깍: 실제 증원 숫자만 표시. 이름과 상태는 버튼의 접근성 이름·제목에 유지한다.
 Object.assign(h,{cd:0,skillGain:96});g.fmtN=String;g.data.set.autoSkill=false;update();
 assert.equal($('skillModeText').textContent,'수동');assert.equal($('skillLbl').textContent,'+96명');assert.equal($('skillLbl').classList.contains('has-gain'),true);assert.match($('skillBtn')['aria-label'],/^Counter · 수동 · \+96명$/);
 h.skillGain=120;update();assert.equal($('skillLbl').textContent,'+120명');assert.match($('skillBtn')['aria-label'],/120명/);
 g.data.set.autoSkill=true;update();assert.equal($('skillModeText').textContent,'자동');assert.equal($('skillLbl').textContent,'+120명');
 h.charge=.3;update();assert.equal($('skillLbl').textContent,'');assert.equal($('skillLbl').classList.contains('has-gain'),false);assert.match($('skillBtn')['aria-label'],/^Counter · 자동 · 충전 중$/);
});

test('mode toggle uses committed settings command, ignores repeat while pending, handles rejection without casting',async()=>{
 const calls=[],notices=[],nodes=new Map();let done,can=true,deny=0;const $=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',style:{setProperty(){}},classList:{toggle(){}},setAttribute(k,v){this[k]=v;}});return nodes.get(id)};
 const data={set:{autoSkill:false}},h={id:'fox',charge:0,act:0,cd:0};const g=vm.createContext({$,s:{hero:h},mode:'play',guideHold:false,modalOpen:()=>false,brFor:()=>null,data,HEROES:{fox:{skill:{name:'Counter'}}},sfx:{click(){},deny(){deny++;}},toast:t=>notices.push(t),skillPressed:false,act:cmd=>{calls.push(cmd);return new Promise(r=>{done=()=>{if(can)data.set.autoSkill=cmd.value;r(can?{ok:true}:{ok:false,why:'거절'});}});}});
 vm.runInContext(slice("let skillState = ''","function updateSpChips()"),g);g.updateHeroUi();const p=g.toggleSkillMode();assert.equal($('skillMode').disabled,true);await g.toggleSkillMode();assert.equal(calls.length,1);assert.equal(calls[0].type,'app.settings');assert.equal(calls[0].key,'autoSkill');assert.equal(calls[0].value,true);assert.equal(data.set.autoSkill,false);done();await p;assert.equal(data.set.autoSkill,true);assert.equal($('skillModeText').textContent,'자동');
 can=false;const q=g.toggleSkillMode();done();await q;assert.equal(data.set.autoSkill,true);assert.equal($('skillModeText').textContent,'자동');assert.equal($('skillMode').disabled,false);assert.equal(deny,1);assert.deepEqual(notices,['거절']);assert.equal(g.skillPressed,false);
 assert.match(source,/on\('skillMode', e => \{e\.stopPropagation\(\);toggleSkillMode\(\);\}\);/);assert.match(source,/on\('skillBtn', \(\) => pressSkill\(\)\);/);assert.match(source,/e\.target===\$\('skillMode'\).*Space/);
});

test('renderer reserves visible skill controls for the badge and full optional label space for escorts',()=>{
 const box=(left,top,right,bottom)=>({left,top,right,bottom});let reserved,shown=false;
 const gain={getClientRects:()=>shown?[box(220,390,312,408)]:[],getBoundingClientRect:()=>{assert.ok(shown,'hidden label must never enter the avoidance rectangle');return box(220,390,312,408)}};
 const el={skillBtn:{hidden:false,getBoundingClientRect:()=>box(230,300,310,380),querySelectorAll:()=>[gain]},skillMode:{hidden:false,getClientRects:()=>[box(230,244,310,292)],getBoundingClientRect:()=>box(230,244,310,292)},hudHero:{hidden:false,getBoundingClientRect:()=>{assert.fail('fixed top-right information is not part of the nearby skill avoidance rect')}}};
 const g=vm.createContext({$:id=>el[id],cvs:{getBoundingClientRect:()=>box(0,0,320,568)},renderer:{setSkillAvoidRect:r=>reserved=r}});
 vm.runInContext(slice('function syncSkillAvoidRect()','function syncFormationHudTop()'),g);
 g.syncSkillAvoidRect();assert.equal(reserved.top,244);assert.equal(reserved.bottom,380);assert.equal(reserved.left,230);assert.equal(reserved.right,310);
 // Rear escorts reserve the maximum optional gain width and level-badge depth
 // without moving the count badge before those labels become visible.
 assert.equal(reserved.escortLeft,130);assert.equal(reserved.escortTop,244);assert.equal(reserved.escortRight,310);assert.equal(reserved.escortBottom,430);
 shown=true;g.syncSkillAvoidRect();assert.equal(reserved.top,244);assert.equal(reserved.bottom,408);assert.equal(reserved.left,220);assert.equal(reserved.right,312);
 assert.equal(reserved.escortLeft,130);assert.equal(reserved.escortTop,244);assert.equal(reserved.escortRight,312);assert.equal(reserved.escortBottom,430);
 el.skillBtn.hidden=true;g.syncSkillAvoidRect();assert.equal(reserved,null);
 assert.match(html,/<div class="hud-side hud-side-r"><div id="hudHero" hidden>/);
 assert.match(readFileSync(new URL('../../assets/battle/hud-status.css',import.meta.url),'utf8'),/#skillBtn #skillLbl:not\(\.has-gain\)\{display:none!important\}/);
});

test('all eleven playable leaders use registered cached serious portraits rather than permanent pixel fallback',async()=>{const {LEAD_IDS}=await import('../../assets/roster.js');const {productImage}=await import('../../assets/product-image-art.generated.js');const map=slice('const SKILL_FACE_SOURCE = Object.freeze({','});');const entries=[...map.matchAll(/"([a-z]+)": productImage\('([^']+)'\)/g)];const sw=readFileSync(new URL('../../sw.js',import.meta.url),'utf8');assert.equal(LEAD_IDS.length,11);assert.deepEqual(entries.map(m=>m[1]).sort(),[...LEAD_IDS].sort());for(const [,id,art] of entries){const path=productImage(art);assert.ok(path.endsWith('.webp')&&path.includes('serious'),id);assert.ok(sw.includes("'"+path+"'"),id+' offline source');}assert.equal(productImage(entries.find(m=>m[1]==='eutteum')[2]),'./art-concepts/br-character/eutteum/eutteum-vn-pose-serious-v01.webp');assert.equal(productImage(entries.find(m=>m[1]==='click')[2]),'./art-concepts/br-character/click/click-vn-pose-serious-v01.webp');});

test('skill lesson uses one deliberate tap, never a drag, keyboard confirmation or unrelated guide',()=>{
 const code=slice('function closeGuide()', '/* 안내는 플레이 중에만 넘기고');
 const handlers={}, actions=[], guide={hidden:false,addEventListener:(name,fn)=>handlers[name]=fn};
 const box=(left,top,right,bottom)=>({hidden:false,disabled:false,getClientRects:()=>[1],getBoundingClientRect:()=>({left,top,right,bottom})});
 const mode=box(240,150,320,198),face=box(240,206,320,286), nodes={guide,skillMode:mode,skillBtn:face};
 const g={$:id=>nodes[id],guideHold:true,guidePoint:{at:{hud:'#skillBtn'}},guideTap:null,guideAt:0,performance:{now:()=>1000},
  acc:9,sfx:{click(){}},unlock(){},toggleSkillMode(){assert.equal(g.guideHold,false);actions.push('mode')},pressSkill(){assert.equal(g.guideHold,false);actions.push('skill')}};
 vm.runInNewContext(code,g);
 const fresh=(point='#skillBtn',at=0)=>Object.assign(g,{guideHold:true,guidePoint:{at:{hud:point}},guideTap:null,guideAt:at,acc:9})&&Object.assign(guide,{hidden:false});
 const event=(x,y,more={})=>({target:guide,clientX:x,clientY:y,pointerId:1,isPrimary:true,button:0,detail:1,preventDefault(){},stopPropagation(){},...more});
 const tap=(x,y,more={})=>{handlers.pointerdown(event(x,y,more));handlers.pointerup(event(x,y,more));handlers.click(event(x,y,more));};
 tap(280,175);assert.deepEqual(actions,['mode']);assert.equal(guide.hidden,true);assert.equal(g.acc,0);
 handlers.click(event(280,175));assert.deepEqual(actions,['mode'],'duplicate click cannot replay');
 fresh();tap(280,245);assert.deepEqual(actions,['mode','skill']);
 fresh('#hudHero');tap(280,175);assert.deepEqual(actions,['mode','skill']);assert.equal(guide.hidden,true);
 fresh();tap(280,175,{target:{}});assert.deepEqual(actions,['mode','skill'],'card confirmation is dismiss-only');
 fresh();handlers.click(event(280,175,{detail:0}));assert.deepEqual(actions,['mode','skill'],'keyboard is dismiss-only');
 fresh();handlers.pointerdown(event(280,175));handlers.pointerup(event(300,175));handlers.click(event(300,175));assert.deepEqual(actions,['mode','skill'],'drag cannot toggle');
 fresh();handlers.pointerdown(event(280,175));handlers.pointermove(event(330,175));handlers.pointerup(event(280,175));handlers.click(event(280,175));assert.deepEqual(actions,['mode','skill'],'dragging away and back cannot toggle');
 fresh();handlers.pointerdown(event(280,175));handlers.pointercancel();handlers.click(event(280,175));assert.deepEqual(actions,['mode','skill']);
 fresh('#skillBtn',900);tap(280,175);assert.equal(guide.hidden,false);assert.equal(g.guideHold,true);assert.deepEqual(actions,['mode','skill'],'250ms guard preserved');
 fresh('#skillBtn',900);handlers.pointerdown(event(280,175));g.guideAt=0;handlers.pointerup(event(280,175));handlers.click(event(280,175));assert.deepEqual(actions,['mode','skill'],'finger held from opening cannot activate');
 fresh();mode.disabled=true;tap(280,175);assert.deepEqual(actions,['mode','skill']);
 assert.match(source,/at\.hud === '#skillBtn' \? '#skillBtn,#skillMode'/,'spotlight covers both independent controls');
});

test('skill portrait fills the clipped inner circle without shrinking the canvas inside the existing hitbox',()=>{
 const css=readFileSync(new URL('../../assets/battle/hud-status.css',import.meta.url),'utf8');
 const rule=css.match(/#skillBtn \.face canvas,#skillBtn \.face img\{([^}]+)\}/)?.[1];
 assert.ok(rule);assert.match(rule,/width:100%!important;height:100%!important/);
 assert.match(html,/#skillBtn \.face \{[^}]*border-radius: 50%;[^}]*overflow: hidden;[^}]*border: 2px solid/);
 assert.match(html,/#skillBtn \{[^}]*padding: 5px;[^}]*border: 3px solid/);
 assert.match(css,/#skillBtn,#skillMode\{--skill-size:80px;/);
 assert.match(css,/#guide\[data-skill-lesson="true"\] \.guide-card\{[^}]*max-height:calc\(var\(--skill-guide-room\)[^}]*overflow-y:auto/);
 assert.match(source,/if \(skillLesson\) el\.style\.setProperty\('--skill-guide-room', t \+ 'px'\)/);

});

test('HUD face crop covers 11 leaders using one normalized square draw at identical 128px resolution',async()=>{const {LEAD_IDS}=await import('../../assets/roster.js');const block=slice('const SKILL_FACE_CROP = Object.freeze({','import { upgState');const crop=vm.runInNewContext(block+';SKILL_FACE_CROP');assert.deepEqual(Object.keys(crop).sort(),[...LEAD_IDS].sort());const actual=slice('function setSkillFace()','let skillState =');for(const id of LEAD_IDS){const [x,y,size]=crop[id];assert.ok(x-size/2>=0&&x+size/2<=1&&y>=0&&y+size<=1.5&&size>=.22&&size<=.38,id);for(const [w,h] of [[1024,1536],[1072,1608]]){const draw=[];let replaced;const fallback={isConnected:true,replaceWith:c=>{replaced=c;}};const face={appendChild:c=>assert.equal(c,fallback)};const lbl={};const canvas={getContext:()=>({drawImage:(...args)=>draw.push(args)})};let loaded;class Img{constructor(){this.naturalWidth=w;this.naturalHeight=h;}set src(v){loaded=this;this.onload();}}const fixture={$:x=>x==='skillFace'?face:lbl,faceEl:()=>fallback,document:{createElement:()=>canvas},s:{hero:{id}},skillState:'',SKILL_FACE_SOURCE:{[id]:'portrait'},SKILL_FACE_CROP:crop,HEROES:{[id]:{skill:{name:'skill'}}},Image:Img};vm.runInNewContext(actual+';setSkillFace()',fixture);assert.equal(replaced,canvas);assert.equal(canvas.width,128);assert.equal(canvas.height,128);assert.equal(draw.length,1);assert.equal(draw[0][0],loaded);const [,sx,sy,sw,sh,...dest]=draw[0];assert.ok(Math.abs(sx/w-(x-size/2))<1e-10&&Math.abs(sy/w-y)<1e-10&&Math.abs(sw/w-size)<1e-10&&sw===sh,id);assert.deepEqual(dest,[0,0,128,128]);assert.equal(lbl.textContent,'skill');}}});

test('lucky chest results and special levels are legible under the top progress bar, even with multiple events',async()=>{
  const {battleRewardNoticeModel,mountBattleRewardNotice}=await import('../../assets/battle/hud-status.js');
  const {UNITS}=await import('../../assets/roster.js');
  assert.match(html,/<\/button><\/div>\s*<div id="battleRewardNotice" hidden role="status" aria-live="polite"><\/div>\s*<!-- 왼쪽/);
  assert.match(source,/case 'spUp':[\s\S]*?battleRewardNotice\.push\(s,battleRewardNoticeModel\(e,LV\)\)/);
  assert.match(source,/e\.type === 'lucky'\) \{[\s\S]*?battleRewardNotice\.push\(s,battleRewardNoticeModel\(e,LV\)\)/);
  assert.match(source,/battleRewardNotice\.update\(s,dtReal,mode==='play'&&!guideHold&&!renderer\.bossIntroActive&&!renderer\.skillIntroActive/);
  const msg=size=>battleRewardNoticeModel({t:'crate',type:'lucky',size,troops:[-20,10,30,40][size],coin:size===1?13:0,...(size===3?{rank:2}:{})});
  assert.deepEqual([0,1,2,3].map(size=>msg(size).text),[
    '꽝! 독가스 · 병력 −20','행운 소! · 병력 +10 · 코인 +13','행운 중! · 병력 +30','행운 대! · 병력 +40 · 무기 2단계']);
  const big=(props)=>battleRewardNoticeModel({t:'crate',type:'lucky',size:3, ...props}).text;
  assert.equal(big({troops:40,stars:2}),'행운 대! · 병력 +40 · 무기 ★2');
  assert.equal(big({troops:70}),'행운 대! · 병력 +70');
  assert.equal(big({troops:40,ammo:'rapid',ammoLevel:2}),'행운 대! · 병력 +40 · 속사탄 Lv2');
  assert.equal(big({troops:40,gun:'rifle',gunLevel:3}),'행운 대! · 병력 +40 · 기관단총 Lv3');
  assert.equal(big({troops:40,coin:15}),'행운 대! · 병력 +40 · 코인 +15');
  assert.equal(big({troops:0}),'행운 대! · 변화 없음');
  assert.equal(msg(0).kind,'bad');
  assert.equal(battleRewardNoticeModel({t:'crate',type:'coin'}),null);
  const up=battleRewardNoticeModel({t:'spUp',k:'sniper',lv:2});
  assert.equal(up.text,UNITS.sniper.name+' Lv2 강화!');
  const root={hidden:true,textContent:'',dataset:{}},q=mountBattleRewardNotice(root),screen={};
  q.push(screen,msg(1));q.push(screen,up);
  q.update(screen,0,true,true);assert.equal(root.textContent,msg(1).text);assert.equal(root.hidden,false);
  q.update(screen,1,true,true);q.update(screen,20,false,true);assert.equal(root.hidden,true);
  q.update(screen,1,true,true);assert.equal(root.textContent,msg(1).text);
  q.update(screen,1.9,true,true);assert.equal(root.textContent,up.text);
  q.update(screen,2.9,true,true);assert.equal(root.hidden,true);
  q.push(screen,msg(3));q.update(screen,0,true,true);assert.equal(root.hidden,false);
  q.update({},0,true,true);assert.equal(root.hidden,true,'new run cannot show an old receipt');
});

test('troop chest notice uses actual count, including no increase at a cap',async()=>{
  const {battleRewardNoticeModel}=await import('../../assets/battle/hud-status.js');
  assert.equal(battleRewardNoticeModel({t:'crate',type:'men',troops:5}).text,'병력 상자 · +5명');
  assert.equal(battleRewardNoticeModel({t:'crate',type:'men',troops:0}).text,'병력 상자 · 병력 증가 없음');
  assert.equal(battleRewardNoticeModel({t:'crate',type:'men',v:12}),null);
  assert.match(source,/e\.type === 'men'\) \{ sfx\.crate\(\); battleRewardNotice\.push\(s,battleRewardNoticeModel\(e,LV\)\);/);
  const render=readFileSync(new URL('../../assets/render.js',import.meta.url),'utf8');
  assert.match(render,/e\.type === 'men'\) \{[\s\S]*?Number\.isSafeInteger\(e\.troops\)&&e\.troops>0[\s\S]*?float\(q\.x,3\.3\+\.3\*R,q\.z,'\+'\+e\.troops/);
});

test('same-tick special losses stay individually readable in the existing notice queue',async()=>{
  const {battleRewardNoticeModel,mountBattleRewardNotice}=await import('../../assets/battle/hud-status.js');
  const {UNITS}=await import('../../assets/roster.js');
  const root={hidden:true,textContent:'',dataset:{}},q=mountBattleRewardNotice(root),screen={};
  const events=[{t:'spLose',k:'medic',cause:'escort'},{t:'spLose',k:'rocket',cause:'hit'}];
  events.forEach(e=>q.push(screen,battleRewardNoticeModel(e)));
  q.update(screen,0,true,true);assert.equal(root.textContent,UNITS.medic.name+' · 병력 부족으로 이탈');
  q.update(screen,3,true,true);assert.equal(root.textContent,UNITS.rocket.name+' · 전투 중 쓰러짐');
  assert.match(source,/case 'spLose':\s*\{[\s\S]*?battleRewardNotice\.push\(s,battleRewardNoticeModel\(e,LV\)\)/);
});

test('escort guide uses the same whole-squad threshold as combat',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {escortCheck}=await import('../../assets/battle/squad.js');
  const battleContent=await createProductBattleContent();
  const def=battleContent.battle.require('bsquad','bsquad:main').data;
  const squad={n:def.escortMin,sp:[{order:1},{order:2},{order:3}]};
  assert.deepEqual(escortCheck(squad,def),[]);
  squad.n--;
  assert.deepEqual(escortCheck(squad,def),[3,2,1]);
  const tips=[];
  vm.runInNewContext("switch(e.t){"+slice("case 'spLose':","case 'snipe':")+"}",{
    e:{t:'spLose',cause:'escort',k:'medic'},battleContent,squad,s:{},sfx:{leave(){}},
    battleRewardNotice:{push(){}},battleRewardNoticeModel:()=>null,LV:1,
    tip:(key,text)=>tips.push([key,text])
  });
  assert.deepEqual(tips,[['escort',`병력이 ${def.escortMin}명 미만이면 특수병이 모두 떠나요`]]);
});
