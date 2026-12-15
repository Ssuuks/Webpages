// Review-only entry: imports the product markup, CSS, controller and artwork, never main.js or save APIs.
import {JOIN_ART,JOIN_BACKDROP,presentJoinArt,createJoinPresentation} from '../../assets/join-art.js';
import {HEROES,MATES} from '../../assets/roster.js';
const $=id=>document.getElementById(id);
const tools=$('previewTools');
try{
  const response=await fetch('./index.html');if(!response.ok)throw Error('product HTML unavailable');
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  for(const style of doc.querySelectorAll('style'))document.head.append(document.importNode(style,true));
  const skin=document.createElement('link');skin.rel='stylesheet';skin.href='./assets/vn-surfaces.css';document.head.append(skin);
  const root=document.importNode(doc.querySelector('#scrJoin'),true);document.body.append(root);
  let view=null;
  const select=$('previewId');
  for(const id of Object.keys(JOIN_ART)){const o=document.createElement('option');o.value=id;o.textContent=MATES[id]?.name??id;select.append(o);}
  select.value=new URL(location.href).searchParams.get('id')||'newt';
  if(!select.value)select.value='newt';
  function show(still=false){
    view?.destroy();root.hidden=false;root.classList.remove('join-inspecting');
    $('joinDetails').hidden=true;$('joinFace').hidden=false;$('joinSummary').hidden=false;
    $('joinInspectLabel').textContent='자세히 보기';$('joinInspect').setAttribute('aria-expanded','false');
    const id=select.value,H=HEROES[id];
    root.querySelector('.join-sheet').style.setProperty('--join-backdrop',`url("${JOIN_BACKDROP}")`);
    $('joinName').textContent=MATES[id]?.name??H.name;$('joinRole').textContent=H.role;
    $('joinStars').textContent='★';$('joinStars').setAttribute('aria-label','검수용 1성');
    $('joinSummary').textContent=`“${H.line}”`;
    presentJoinArt($('joinFace'),id,()=>document.createTextNode('원화 로드 실패'));
    view=createJoinPresentation(root,{id,stillOnly:still});view.start();
    tools.open=false;tools.hidden=true;
  }
  $('previewStart').onclick=()=>show(false);$('previewStill').onclick=()=>show(true);select.onchange=()=>show(false);
  for(const id of ['joinSkip','joinMotionFrame','joinMotionContinue'])$(id).onclick=()=>view?.skip();
  $('joinReplay').onclick=()=>view?.play();
  $('joinInspect').onclick=()=>{const d=$('joinDetails'),opened=d.hidden;d.hidden=!opened;$('joinFace').hidden=opened;$('joinSummary').hidden=opened;root.classList.toggle('join-inspecting',opened);$('joinInspectLabel').textContent=opened?'소개로 돌아가기':'자세히 보기';$('joinInspect').setAttribute('aria-expanded',String(opened));if(opened){const H=HEROES[select.value];d.replaceChildren();const title=document.createElement('h3');title.className='join-detail-title';title.textContent='동료 능력 상세';const stats=document.createElement('p');stats.className='muted';stats.textContent=`검수용 Lv1 · 1성 · ${H.role}`;const card=document.createElement('div');card.className='skill-box';const head=document.createElement('b');head.textContent='대장일 때 · Lv1';card.append(head,document.createTextNode(`${H.skill.name}: ${H.skill.text(1)}`));d.append(title,stats,card); }};
  $('joinConfirm').onclick=()=>{view?.destroy();root.hidden=true;tools.hidden=false;tools.open=true;};
  show(false);
}catch(error){$('previewError').textContent=String(error);}
