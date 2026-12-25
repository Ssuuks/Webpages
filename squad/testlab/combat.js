import {DT,ROAD} from '../assets/core.js';
import {C1_LEVELS,localOf,c1BossDef} from '../assets/c1.js';
import {biomeOf} from '../assets/roster.js';
import {bossBand} from '../assets/chronicle.js';
import {createRenderer} from '../assets/render.js';
import {createProductBattleRenderer,productBattleSheets} from '../assets/pix/bg3-source.js';
import {createBG3Renderer,needsShotgunSource} from './bg3.js';
import {campaignBotInput,syncCampaignView} from '../assets/battle/campaign-view.js';
import {FOES,HERO_LIST,SUPPORT_LIST,SPECIAL_LIST,WEAPONS,AMMO_LIST,normalizeConfig,launchLab,labContent} from './encounter.js';
const $=id=>document.getElementById(id);
const fields=['level','scenario','troops','fire','weapon','ammo','hero','support','heroLevel','special','specialLevel','foe','foeCount','speed','auto','hitbox','charged','hdArt','lowq','std','bg3','pilot','hold','v3'];
const options=(id,list,empty)=>{const el=$(id);if(empty)el.add(new Option(empty,''));for(const x of list){const opt=new Option(x.label+(x.available===false?' · '+x.reason:''),x.id);opt.disabled=x.available===false;el.add(opt);}};
options('level',Array.from({length:C1_LEVELS},(_,i)=>({id:String(i+1),label:'L'+(i+1)+' · '+biomeOf(i+1).name+' '+localOf(i+1)})));
options('weapon',WEAPONS);options('ammo',AMMO_LIST,'없음');options('hero',HERO_LIST,'없음');options('support',SUPPORT_LIST,'없음');options('special',SPECIAL_LIST,'없음');options('foe',FOES);
const query=new URLSearchParams(location.search);
const c02Stage=query.get('c02Stage');
if(c02Stage)for(const id of ['level','scenario','v3'])$(id).disabled=true;
for(const id of fields){const el=$(id);if(!query.has(id))continue;if(el.type==='checkbox')el.checked=query.get(id)==='1';else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===query.get(id)&&!o.disabled))el.value=query.get(id);}
const pilotMode=$('pilot').checked;
const legacyProduct=query.get('battleArt')==='legacy';
const inkMode=query.get('bg3Lines');
const compareUninked=inkMode==='0';
const heroesMode=pilotMode&&query.get('bg3Heroes')==='1';
const hero64Mode=pilotMode&&query.get('bg3Hero64')==='1';
const heroDotOff=query.get('heroDot')==='0';   // 영웅 도트(전투 영웅 9명) 끄기: 예전 도트와 비교
const heroDotPilot=pilotMode&&query.get('heroDot')==='1';
const ranksMode=pilotMode&&query.get('bg3Ranks')==='1';
const bg3Field=pilotMode&&query.get('bg3Field')==='1';
const bg3Foe=pilotMode&&query.get('bg3foe')==='1';
const bg3Boss=pilotMode&&query.get('bg3boss')==='1';
const selectedBoss=c1BossDef(Number($('level').value));
const bg3Mode=$('bg3').checked||pilotMode;
const uxMode=pilotMode&&query.get('bg3ux')==='1';
if(bg3Mode){$('std').checked=false;$('std').disabled=true;$('hdArt').disabled=true;}
const read=()=>({...Object.fromEntries(fields.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value])),...(c02Stage?{c02Stage}:{})});
const pilotVfx=pilotMode&&query.get('bg3Vfx')!=='0';
const preparedWeapon=normalizeConfig(read()).weapon;
const preparedShotgun=needsShotgunSource(preparedWeapon,pilotVfx);
function writeQuery(){const url=new URL(location.href);url.search='';for(const [k,v] of Object.entries({...read(),...normalizeConfig(read())}))url.searchParams.set(k,typeof v==='boolean'?(v?'1':'0'):String(v));if(legacyProduct)url.searchParams.set('battleArt','legacy');if(inkMode==='0'||inkMode==='1')url.searchParams.set('bg3Lines',inkMode);if(bg3Field)url.searchParams.set('bg3Field','1');if(ranksMode&&$('pilot').checked)url.searchParams.set('bg3Ranks','1');if(heroesMode&&$('pilot').checked)url.searchParams.set('bg3Heroes','1');if(hero64Mode&&$('pilot').checked)url.searchParams.set('bg3Hero64','1');if(bg3Foe&&$('pilot').checked)url.searchParams.set('bg3foe','1');if(bg3Boss&&$('pilot').checked)url.searchParams.set('bg3boss','1');if(query.has('bg3Vfx'))url.searchParams.set('bg3Vfx',query.get('bg3Vfx'));if(query.has('heroDot'))url.searchParams.set('heroDot',query.get('heroDot'));if(uxMode&&$('pilot').checked)url.searchParams.set('bg3ux','1');history.replaceState(null,'',url);return url.href;}
const compare=$('compareArt');
if(legacyProduct)compare.textContent='HD3 코드 도트로 돌아가기';
compare.onclick=e=>{
  e.preventDefault();
  const url=new URL(writeQuery());
  if(legacyProduct)url.searchParams.delete('battleArt');else url.searchParams.set('battleArt','legacy');
  for(const key of ['pilot','bg3','std'])url.searchParams.set(key,'0');
  url.searchParams.set('hdArt','1');
  location.href=url.href;
};
function showError(e){$('status').textContent='전투 오류: '+(e?.message||String(e));$('status').classList.add('error');$('bootHelp').hidden=false;console.error(e);}
let content,renderer,run=null,paused=true,acc=0,last=0,prevZ=0,skill=false,target=0,drag=null,keys=new Set(),hud=null;
function resize(){if(!renderer)return;const r=$('frame').getBoundingClientRect();if(r.width&&r.height)renderer.resize(r.width,r.height,devicePixelRatio||1);}
function setPause(v){paused=v;acc=0;renderer?.setFrozen(v);$('pause').textContent=v?'계속':'일시정지';hud?.update(run?.screen,paused,hudLoadout());}
function hudLoadout(){const c=run?.config;return {weapon:WEAPONS.find(x=>x.id===c?.weapon)?.label,ammo:AMMO_LIST.find(x=>x.id===c?.ammo)?.label,ammoId:c?.ammo,bossIntro:!!renderer?.bossIntroActive,skillIntro:!!renderer?.skillIntroActive,bossAnchor:renderer?.bossHudAnchor};}
function metrics(){if(!run)return;const s=run.screen;hud?.update(s,paused,hudLoadout());$('meter').textContent='병력 '+s.squad.n+' · '+s.phase+' · '+s.t.toFixed(1)+'초 · 적 '+s.foes.length+(s.boss?' · 보스 HP '+Math.ceil(s.boss.hp):'')+(s.hero?' · 스킬 '+Math.round(s.hero.charge*100)+'%':'');}
function start(){try{
  if(!content)return;
  // A different atlas requirement uses the same explicit reload seam as boss candidates.
  if((bg3Boss && c1BossDef(Number($('level').value))!==selectedBoss)||needsShotgunSource(normalizeConfig(read()).weapon,pilotVfx)!==preparedShotgun){writeQuery();location.reload();return;}
  const next=launchLab(content,read());run=next;target=0;drag=null;keys.clear();skill=false;prevZ=run.screen.squad.z;
  renderer.reset();renderer.setHitbox($('hitbox').checked);renderer.prepBiome(run.mapId);
  // 본편처럼 첫 장면과 타격 효과가 준비된 뒤에 움직인다
  const hold=$('hold').checked,mine=run;setPause(true);
  Promise.race([renderer.prepareEntryArt?.(run.screen),new Promise(r=>setTimeout(r,5000))]).then(()=>{if(run===mine&&!hold)setPause(false);});
  for(const id of ['pause','step','skill'])$(id).disabled=false;
  $('bootHelp').hidden=true;$('status').classList.remove('error');$('status').textContent=(run.candidate?'C02 전투 초안 · '+run.candidate.id+' (원본 L'+run.candidate.sourceLevel+')':'실행: L'+run.level.L+' · '+run.config.scenario)+' · 게임 저장 없음';
  writeQuery();metrics();
}catch(e){setPause(true);showError(e);}}
function tick(){if(!run)return;const {screen:s,session}=run;prevZ=s.squad.z;
  const left=keys.has('ArrowLeft')||keys.has('a'),right=keys.has('ArrowRight')||keys.has('d');
  const inp=$('auto').checked?campaignBotInput(s):left!==right?{dir:right?1:-1}:{tx:target};
  session.step({dir:inp.dir??0,...(Number.isFinite(inp.tx)?{tx:inp.tx}:{}),skill:skill||!!inp.skill});skill=false;
  syncCampaignView(s,session,{events:true});renderer.events(s,s.ev);
  if(['won','lost'].includes(s.phase)&&s.endT>2){setPause(true);$('status').textContent='종료: '+s.phase+' · 재시작으로 반복';}
}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(!run)return;
  try{if(!paused){acc+=dt*Number($('speed').value||1);let n=0;while(!paused&&acc>=DT&&n++<24){acc-=DT;tick();}if(n>=24)acc=0;}
    renderer.draw(run.screen,paused?1:Math.min(1,acc/DT),dt,prevZ);metrics();
  }catch(e){setPause(true);run=null;showError(e);}}
$('run').onclick=start;$('pause').onclick=()=>setPause(!paused);
$('step').onclick=()=>{if(!run)return;try{setPause(true);tick();renderer.setFrozen(true);renderer.draw(run.screen,1,0,run.screen.squad.z);metrics();}catch(e){showError(e);}};
$('skill').onclick=()=>{skill=true;};
$('hitbox').onchange=()=>renderer?.setHitbox($('hitbox').checked);
/* BT-HD04: 실제 전투에서 예전/고해상도 도트, 고화질(2×)/저사양(1×) 즉시 비교 */
const artView=()=>{if(!renderer)return;if(!bg3Mode)renderer.setHD($('hdArt').checked);renderer.setQuality($('lowq').checked?'low':'high');};
$('bg3').onchange=()=>{if($('bg3').checked)$('pilot').checked=false;writeQuery();location.reload();};
$('pilot').onchange=()=>{if($('pilot').checked)$('bg3').checked=false;writeQuery();location.reload();};
$('std').onchange=()=>{writeQuery();location.reload();};$('hdArt').onchange=artView;$('lowq').onchange=artView;
$('copy').onclick=async()=>{const url=writeQuery();try{await navigator.clipboard.writeText(url);$('status').textContent='조건 URL 복사 완료';}catch{$('status').textContent='주소창에 조건을 기록했습니다.';}};
for(const [id,x] of [['left',-4],['center',0],['right',4]])$(id).onclick=()=>{target=x;};
const cv=$('cv');cv.addEventListener('pointerdown',e=>{if(!run)return;drag={id:e.pointerId,x:e.clientX};target=run.screen.squad.x;cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;drag.x=e.clientX;target=Math.max(-ROAD,Math.min(ROAD,target+dx*ROAD*2/cv.getBoundingClientRect().width));});
for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null;});
window.addEventListener('keydown',e=>{if(e.target.matches?.('input,select,button,textarea'))return;if(['ArrowLeft','ArrowRight','a','d',' '].includes(e.key)){e.preventDefault();if(e.key===' ')skill=true;else keys.add(e.key);}});
window.addEventListener('keyup',e=>{if(keys.delete(e.key)&&run)target=run.screen.squad.x;});window.addEventListener('blur',()=>keys.clear());
let readyTimer;
try{
  $('status').textContent='렌더러 및 도트 준비 중…';
  // BT-S03 ?std=1: 표준 스프라이트(art-concepts/battle/sprite-standard)를 같은 종류 제품 시트 대신 HD 경로로 굽는다(검수 전용, 제품 저장·바인딩 불변)
  let hdSource;
  if(!bg3Mode&&query.get('std')==='1'){const [{loadStandard},{createHDSource},{HD_SHEETS,HD_ENV}]=await Promise.all([import('./sprite-std.js'),import('../assets/pix/hd.js'),import('../assets/pix/hd-sheets.js')]);hdSource=createHDSource({...HD_SHEETS,...(await loadStandard()).swap},{env:HD_ENV});}
  const field=bg3Field?await import('./bg3-field.js'):null;
  const rankSources=ranksMode?(await import('./bg3-ranks.js')).bg3RankSources():undefined;
  const heroModule=heroesMode||hero64Mode?await import('./bg3-hero-walk.js'):null;
  const heroSources=heroesMode?Object.fromEntries(heroModule.BG3_HERO_WALK_NAMES.map(name=>[name,heroModule.heroWalkSource(name)])):{};
  if(hero64Mode)heroSources.hero_nabi=heroModule.hero64PaddingPilot();
  if(heroDotPilot)Object.assign(heroSources,Object.fromEntries(Object.entries(productBattleSheets({productVfx:false})).filter(([k])=>k.startsWith('hero_'))));
  const foeSources=bg3Foe?{runner:(await import('./bg3-candidates/p01-runner.mjs')).default,brute:(await import('./bg3-candidates/p01-brute.mjs')).default,bt_foe_shield:(await import('./bg3-candidates/p02-shield.mjs')).default,bt_foe_ice:(await import('./bg3-candidates/p02-ice.mjs')).default}:{};
  const bossCandidates={
    'bboss:snow':{sheet:'bg3_bingsu_normal',base:'boss_snow',load:()=>import('./bg3-candidates/p02-bingsu-normal.mjs')},
    'bboss:desert-king':{sheet:'bg3_desert_king',base:'boss',load:()=>import('./bg3-candidates/p01-desert-king.mjs')},
    'bboss:desert':{sheet:'bg3_desert_normal',base:'boss',load:()=>import('./bg3-candidates/p01-urak-normal.mjs')},
    'bboss:mid-lost-giant':{sheet:'bg3_mid_lost_giant',base:'brute',load:()=>import('./bg3-candidates/p01-lost-giant.mjs')},
    'bboss:city':{sheet:'bg3_wajang_normal',base:'boss_city',load:()=>import('./bg3-candidates/p03-wajang-normal.mjs')},
    'bboss:mid-demolition':{sheet:'bg3_mid_demolition',base:'brute_city',load:()=>import('./bg3-candidates/p03-demolition.mjs')},
    'bboss:mid-yeti':{sheet:'bg3_mid_yeti',base:'brute_snow',load:()=>import('./bg3-candidates/p02-yeti.mjs')},
    'bboss:snow-king':{sheet:'bg3_snow_king',base:'boss_snow',load:()=>import('./bg3-candidates/p02-bingsu-king.mjs')},
  };
  // Only the configured encounter's candidate matrix is decoded and cached.
  const pilotBoss=bg3Boss&&bossCandidates[selectedBoss];
  const art=pilotBoss?(await pilotBoss.load()).default:null;
  const roles=pilotBoss?labContent.battle.require('bboss',selectedBoss).data.patterns.map(p=>p.role):[];
  const opts=art?{
    sheets:{[pilotBoss.sheet]:art},
    previewBoss:{[selectedBoss]:{sheet:pilotBoss.sheet,base:pilotBoss.base,roles}},
  }:{};
  let pixelGrid;
  if(!bg3Mode&&!legacyProduct&&compareUninked){
    const {createNativePixelGrid}=await import('../assets/pix/bg3-native-roster.js');
    pixelGrid=createNativePixelGrid({decorateFrame:null});
  }
  // Leave it undefined otherwise so Lab and the game both use the same native roster.
  renderer=bg3Mode?createBG3Renderer(cv,pilotMode,{...opts,weapon:preparedWeapon,sheets:{...rankSources,...heroSources,...opts.sheets,...foeSources},previewFoeKeys:Object.keys(foeSources),decorateSource:field?.withBG3Field,gateRail:field?.fieldGateRail}):hdSource?createRenderer(cv,{hdSource}):createProductBattleRenderer(cv,{legacy:legacyProduct,productVfx:query.get('bg3Vfx')!=='0',heroDot:!heroDotOff,pixelGrid});renderer.setBossBand(bossBand);artView();resize();new ResizeObserver(resize).observe($('frame'));content=labContent;
  // Readiness can take longer on a phone. Keep the status and recovery link
  // visible rather than leaving an apparently broken disabled launch button.
  readyTimer=setTimeout(()=>{$('status').textContent='도트 준비가 지연되고 있습니다. 기본 도트로 다시 열 수 있습니다.';$('bootHelp').hidden=false;},10000);
  await renderer.ready;
  clearTimeout(readyTimer);
  $('run').disabled=false;$('status').textContent='준비 완료 · 실행을 누르세요';$('bootHelp').hidden=true;last=performance.now();requestAnimationFrame(frame);
  // Detached, read-only inspection of the same real BR session in either mode.
  window.__bg3Lab=()=>run?{mode:pilotMode?'bg3-pilot':bg3Mode?'bg3-code':legacyProduct?'product-legacy':'product',paused,mapId:run.mapId,stageId:run.candidate?.id,view:structuredClone(run.session.view()),display:{tick:run.screen.tick,n:run.screen.squad.n},hd:renderer.hd,info:renderer.info}:null;
  // First visit opens a live encounter as well as shared condition URLs.
  start();
  if(uxMode){
    const {mountBattleHud}=await import('./bg3-hud.js');
    hud=mountBattleHud($('frame'),{
      onPause:()=>setPause(!paused),onSkill:()=>{if(!paused)skill=true;},
      onExit:()=>{setPause(true);hud.hide();renderer.setLiveHud(false);resize();},
      portrait:id=>renderer.portrait?.(id,3),icon:(id,scale)=>renderer.icon?.(id,scale)
    });
    const open=()=>{if(!run)return;hud.show();renderer.setLiveHud(true);resize();hud.update(run.screen,paused,hudLoadout());};
    const button=document.createElement('button');button.type='button';button.textContent='BG3 HUD 검수';button.onclick=open;$('run').parentElement.append(button);
    open();
  }
}catch(e){clearTimeout(readyTimer);showError(e);}
