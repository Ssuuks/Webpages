// Reuse product markup/styles and storyview's documented non-persistent replay route.
import {WHO} from '../assets/story.js';
import {appCatalog} from '../assets/app/catalog.js';
import {scenePresentationList} from '../assets/domain/scene.js';
const SCENES=scenePresentationList(appCatalog);
import {defaults} from '../assets/store.js';
import {createStoryView} from '../assets/storyview.js';
import {paintedPortrait} from '../assets/settlementart.js';
import {createRenderer} from '../assets/render.js';
const $=id=>document.getElementById(id);
for(const s of SCENES)$('scene').add(new Option(s.id+' · '+s.title,s.id));
const query=new URLSearchParams(location.search);if(SCENES.some(s=>s.id===query.get('scene')))$('scene').value=query.get('scene');
const share=()=>{const u=new URL(location.href);u.searchParams.set('scene',$('scene').value);history.replaceState(null,'',u);return u.href;};
$('share').onclick=async()=>{const u=share();try{await navigator.clipboard.writeText(u);$('status').textContent='조건 URL 복사 완료';}catch{$('status').textContent='주소창에 조건을 기록했습니다.';}};
try{
  const response=await fetch('./index.html',{cache:'no-store'});if(!response.ok)throw new Error('제품 HTML '+response.status);
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  for(const id of ['scrStory','scrPast','scrRoll']){const el=doc.getElementById(id);if(!el)throw new Error('제품 화면 누락: '+id);el.hidden=true;document.body.append(document.importNode(el,true));}
  // Do not adopt scripts, main game, manifests or SW registrations.
  for(const style of doc.querySelectorAll('head style,head link[rel="stylesheet"]'))document.head.append(document.importNode(style,true));
  const css=document.createElement('style');css.textContent='#labToolbar{position:fixed;z-index:10000;top:0;left:0;right:0;padding:8px;background:#172333f2;max-width:640px;margin:auto;color:#eef5ff}#labToolbar h1{font:700 16px system-ui;margin:0 0 4px}#labToolbar select{position:static;display:block;max-width:100%;min-height:38px}#labToolbar nav,#labToolbar .actions{display:flex;gap:5px;flex-wrap:wrap}#labToolbar p{font:12px system-ui;margin:5px 0 0}#labToolbar button,#labToolbar a{font:13px system-ui;min-height:34px;padding:6px 9px}';css.textContent+=' #labToolbar[data-playing]{top:max(.5rem,env(safe-area-inset-top));left:.5rem;right:auto;width:max-content;max-width:none;margin:0;padding:0;background:none}#labToolbar[data-playing] :is(h1,nav,label,#status,#play,#share){display:none}#labToolbar[data-playing] #stop{min-height:44px;background:#172333e6}';document.head.append(css);
  const canvas=document.createElement('canvas'),r=createRenderer(canvas);await r.ready;
  const face=(id,scale)=>{let f;try{f=r.portrait(id,scale);f.classList.add('pix');}catch{f=document.createElement('span');f.textContent=WHO[id]?.name?.[0]||'·';}return paintedPortrait(id,scale,f);};
  const data=defaults();
  const view=createStoryView({data:()=>data,scene:{},sfx:{click(){}},faceEl:face,petFaceEl:(id,scale)=>r.petFace(id,scale),
    pop:()=>0,open(){throw new Error('Test Lab only supports replay');}});
  const done=()=>{delete $('labToolbar').dataset.playing;$('status').textContent='장면 종료 · 저장 없음';};
  $('play').onclick=()=>{
    view.resetView();const sc=SCENES.find(s=>s.id===$('scene').value);if(!sc)return;
    share();$('labToolbar').dataset.playing='true';$('status').textContent='재생 중 · '+sc.id;
    const data=appCatalog.get('narrative-scene','narrative-scene:'+sc.id)?.data;
    if(data?.camp?.choices?.length){
      view.playChoice(sc.title,sc.lines[0],data.camp.choices.map((x,i)=>({id:String(i),text:x.choice||`${i+1}번째 답변`})),async id=>({ok:true,text:data.camp.choices[Number(id)]?.reply||'검수 미리보기 선택 · 저장 및 점수 변경 없음'}),done);
    }else view.play([sc],done,{replay:true});
  };
  $('stop').onclick=()=>{view.resetView();done();};$('play').disabled=$('stop').disabled=false;$('status').textContent='준비 완료 · 제품 storyview 재생 (저장 없음)';
  if(query.has('scene'))$('play').click();
}catch(e){$('status').textContent='오류: '+e.message;$('status').classList.add('error');console.error(e);}
