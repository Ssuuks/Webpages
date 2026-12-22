// Review only. Never boot the campaign or write progression/ownership.
import {createStoryView} from '../assets/storyview.js';
import {vnSceneJSON} from '../assets/catalog/narrative-data.js';
import {paintedPortrait} from '../assets/settlementart.js';
import {WHO} from '../assets/story.js';
import {battleBossSample,battleScenerySample,C02_STAGE_CANDIDATES,c02StageParams} from './c02-battle-review.js';
import {C02_PREVIEW_REGIONS} from './c02-vn.generated.js';

const $=id=>document.getElementById(id);
const rows=C02_PREVIEW_REGIONS.flatMap(region=>region.scenes.map(scene=>({region,scene})));
const byId=new Map(rows.map(row=>[row.scene.id,row]));
const requested=new URLSearchParams(location.search).get('scene')?.replace(/^narrative-scene:/,'');
let selected=byId.get(requested)??rows[0], view=null, queue=[];
const label=region=>region.id.replace(/^C0?2[- ]/,'')+' '+region.title;
function display(row,{link=false}={}){
  selected=row;
  const {region,scene}=row;
  $('region').value=region.id;
  $('scene').replaceChildren(...region.scenes.map(s=>new Option(s.title,s.id)));
  $('scene').value=scene.id;
  const battle = new URL('./testlab/index.html',document.baseURI);
  battle.search = battleScenerySample(region.mapId).params;
  $('battle-sample').href=battle.href;
  $('battle-sample').textContent=region.title+' 전투 배경 보기';
  const boss=battleBossSample(region.mapId);
  $('boss-sample').hidden=!boss.params;
  $('boss-note').textContent=boss.params
    ?boss.label+(region.mapId==='park'?' · C02 90판에 적용한 마지막 전투입니다.':' · 같은 지역의 네임드 보스 원형입니다.')
    :boss.label+' · 별도 보스입니다. 승인된 전투 원화가 없어 곰곰이로 대체하지 않습니다.';
  if(boss.params){
    battle.search=boss.params;$('boss-sample').href=battle.href;
    $('boss-sample').textContent=boss.label+' 전투 원형 보기';
  }else $('boss-sample').removeAttribute('href');

  const candidates=C02_STAGE_CANDIDATES.filter(s=>s.mapId===region.mapId);
  $('stage').textContent='전투 초안 '+candidates.filter(s=>s.status==='candidate').length+'판 / 설계 '+candidates.length+'판';
  $('battle-stage').replaceChildren(...candidates.map(s=>{const o=new Option(s.local+'판'+(s.status==='blocked'?' · 최종 보스 준비 중':''),s.id);o.disabled=s.status==='blocked';return o;}));
  function setStageLink(){battle.search=c02StageParams(candidates.find(s=>s.id===$('battle-stage').value));$('battle-play').href=battle.href;}
  $('battle-stage').onchange=setStageLink;setStageLink();
  $('rewards').replaceChildren(...region.rewardCandidates.map(reward=>{
    const item=document.createElement('li');item.textContent=reward.label;return item;
  }));
  if(link){
    const url=new URL(location.href);url.searchParams.set('chapter','c02');url.searchParams.set('scene',scene.id);
    history.replaceState(null,'',url);
  }
}
function stop(message='검수 재생 종료 · 저장 없음'){
  queue=[];view?.resetView();delete $('labToolbar').dataset.playing;
  $('playControls').hidden=true;$('status').textContent=message;$('play').focus();
}
function replay(row){
  if(!view||!row)return;
  view.resetView();
  display(row,{link:true});
  $('labToolbar').dataset.playing='true';$('playControls').hidden=false;
  try{
    const {scene}=row;
    const start=view.playJSON(vnSceneJSON({frames:scene.frames,bgm:scene.bgm}),{
      id:'narrative-scene:'+scene.id,title:scene.title,
      onEnd:()=>queue.length?replay(queue.shift()):stop(),
    });
    if(!start)stop('이 장면을 시작하지 못했습니다.');
  }catch(e){stop('재생 불가 · '+e.message);}
}
$('region').replaceChildren(...C02_PREVIEW_REGIONS.map(r=>new Option(label(r),r.id)));
$('region').onchange=()=>display(rows.find(r=>r.region.id===$('region').value),{link:true});
$('scene').onchange=()=>display(byId.get($('scene').value),{link:true});
$('play').onclick=()=>{queue=[];replay(selected);};
$('sequence').onclick=()=>{queue=rows.slice(rows.indexOf(selected)+1);replay(selected);};
$('stop').onclick=()=>stop();
display(selected);

try{
  const response=await fetch('./index.html',{cache:'no-store'});
  if(!response.ok)throw Error('제품 HTML '+response.status);
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  for(const id of ['scrStory','scrPast','scrRoll']){
    const el=doc.getElementById(id);if(!el)throw Error('제품 화면 누락: '+id);
    const shell=document.importNode(el,true);shell.hidden=true;document.body.append(shell);
  }
  for(const style of doc.querySelectorAll('head style,head link[rel="stylesheet"]'))document.head.append(document.importNode(style,true));
  document.head.append(document.querySelector('link[href="./testlab/vn-editor.css"]'));
  // The C02 frames already reference the product's registered backgrounds and portraits.
  const face=(id,scale)=>{
    const fallback=document.createElement('span');fallback.textContent=WHO[id]?.name?.[0]||'·';
    return paintedPortrait(id,scale,fallback);
  };
  const data={set:{low:matchMedia('(prefers-reduced-motion: reduce)').matches}};
  view=createStoryView({data:()=>data,scene:{},sfx:{click(){}},faceEl:face,petFaceEl:face,pop:()=>0,
    open(){throw Error('프리뷰에서는 게임 진행 화면을 열지 않습니다.');}});
  $('play').disabled=$('sequence').disabled=false;
  $('status').textContent='준비 완료 · '+C02_PREVIEW_REGIONS.length+'개 지역 · '+rows.length+'장면';
  if(byId.has(requested))replay(selected);
}catch(e){
  $('status').textContent='프리뷰를 열지 못했습니다 · '+e.message;
  $('status').classList.add('error');
}
