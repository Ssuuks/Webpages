// Product replay, isolated editor drafts. Never boot the game or write its save.
import {commitVN} from './vn-github.js';
import {selectVNVisual} from '../assets/vn-player.js';
import {WHO} from '../assets/story.js';
import {publishedCatalog as appCatalog,localVNProduct,VN_LOCAL_KEY} from '../assets/app/catalog.js';
import {narrativeSceneId,scenePresentationList} from '../assets/domain/scene.js';
import {defaults} from '../assets/store.js';
import {createStoryView} from '../assets/storyview.js';
import {paintedPortrait} from '../assets/settlementart.js';
import {createRenderer} from '../assets/render.js';
import {C1_LEVELS,RAID_AT,worldOf} from '../assets/c1.js';
import {PATCH} from '../assets/patch.js';
import {compileCatalog} from '../assets/catalog/compile.js';
import {walletSchemas} from '../assets/catalog/wallet-data.js';
import {rosterSchemas} from '../assets/catalog/roster-data.js';
import {narrativeContracts,parseVNJSON,vnSceneJSON} from '../assets/catalog/narrative-data.js';
import {batchRows,selectBatch,batchDocument,importBatch,replaceVNContent,DRAFT_KEY,clone,equal,timeline,emptyDraft,newEntry,changed,status,preview,mergeDraft,validateDraft,baseFrames,placementOf,proposedDefinition} from './vn-editor-model.js';
const $=id=>document.getElementById(id);
const defs=appCatalog.list('narrative-scene');
const rows=timeline(defs,appCatalog.list('mate'),{lastLevel:C1_LEVELS,raidAt:RAID_AT,worldOf});
const byId=new Map(rows.map(r=>[r.id,r]));
const presentations=new Map(scenePresentationList(appCatalog).map(s=>[s.id,s]));
const semantic=new Map(defs.map(d=>[narrativeSceneId(d),d.id]));
const version={product:PATCH.ver,catalogHash:appCatalog.contentHash};
const worlds=['모래 고개','눈보라 기지','무너진 도시','버섯 숲','용암 협곡','한밤 놀이공원'];
const name=id=>WHO[id]?.name||appCatalog.get('mate','mate:'+id)?.data?.name||id;
const speakers=new Set(Object.keys(WHO));
const motionKeys=new Set(),backgrounds=new Set(),cgs=new Set(),art=new Map(),actorIdentities=new Set();
for(const d of defs)for(const f of [...d.data.frames,...(d.data.recallFrames||[])]){
  speakers.add(f.who);
  if(f.visual?.cgMotion)motionKeys.add(f.visual.cgMotion);
  if(f.visual?.background)backgrounds.add(f.visual.background);
  if(f.visual?.cg)cgs.add(f.visual.cg);
  for(const a of f.visual?.actors||[]){
    actorIdentities.add(a.who);speakers.add(a.who);
    const k=JSON.stringify([a.who,a.expression||'normal',a.art,a.motion||'',a.fallbackArt||'']);
    if(!art.has(k))art.set(k,clone(a));
  }
}
const opt=(label,value)=>new Option(label,value);
const setOptions=(el,options,value)=>{el.replaceChildren(...options.map(([v,t])=>opt(t,v)));if(options.some(([v])=>v===value))el.value=value;};
setOptions($('speaker'),[...speakers].map(x=>[x,name(x)]));
setOptions($('background'),[['','기본 배경'],...[...backgrounds].sort().map(x=>[x,x])]);
function validateAgainstCatalog(d){
  const entries=new Map(d.entries.filter(e=>status(e,byId.get(e.id)?.def)==='pending'&&changed(e)).map(e=>[e.id,e]));
  if(!entries.size)return;
  for(const e of entries.values())for(const {frame:f} of e.frames){
    for(const fx of f.effects??[]){
      if(!['speaker','scene','background'].includes(fx.target)&&!f.visual?.actors?.some(a=>a.who===fx.target))throw Error(e.id+' · 효과 대상 확인 · '+fx.target);
    }
    if(f.visual?.cgMotion&&!motionKeys.has(f.visual.cgMotion)||!speakers.has(f.who)||f.options||f.visual?.background&&!backgrounds.has(f.visual.background)||f.visual?.cg&&!cgs.has(f.visual.cg)||f.visual?.actors?.some(a=>!art.has(actorKey(a))))throw Error('미등록 화자/연출: '+e.id);
  }
  compileCatalog({schemaVersion:appCatalog.schemaVersion,rulesVersion:appCatalog.rulesVersion,profile:appCatalog.profile,definitions:appCatalog.definitions.map(d=>entries.has(d.id)?{...d,data:proposedDefinition(entries.get(d.id))}:d)},
    {schemas:{...walletSchemas,...rosterSchemas,...narrativeContracts.schemas},variables:narrativeContracts.variables});
}
let draft=emptyDraft(),lastSaved=null,storageOK=true;
const warn=msg=>{$('storageStatus').textContent=msg;$('storageStatus').classList.toggle('error',!!msg);};
try{lastSaved=localStorage.getItem(DRAFT_KEY);if(lastSaved){const loaded=validateDraft(JSON.parse(lastSaved));validateAgainstCatalog(loaded);draft=loaded;}}
catch(e){storageOK=false;warn('자동 저장 읽기 실패 · 기존 데이터 덮어쓰기 금지. 현재 작업은 JSON으로 내보내세요. '+e.message);}
function save(){
  try{
    if(!storageOK||localStorage.getItem(DRAFT_KEY)!==lastSaved)throw Error('다른 탭 변경 또는 저장소 차단');
    const next=JSON.stringify(draft);localStorage.setItem(DRAFT_KEY,next);lastSaved=next;warn('');
  }catch(e){warn('자동 저장 실패 · 현재 변경은 메모리에 유지됩니다. JSON으로 내보내세요. '+e.message);}
  drawChanges();
}
let activeRow=null,visible=[],activeBeat=null,playingId=null,playingOffset=0,sequence=null,view=null;
const entryFor=id=>draft.entries.find(e=>e.id===id);
const current=()=>activeRow?.def;
const editable=()=>{const d=current(),e=d&&entryFor(d.id);return !!d&&(!e||status(e,d)==='pending');};
const currentEntry=()=>{const d=current();if(!d||!editable())throw Error('원본 충돌: 편집 불가');let e=entryFor(d.id);if(!e){e=newEntry(d,version);draft.entries.push(e);}return e;};
const activeFrames=()=>{const d=current();if(!d)return [];const e=entryFor(d.id);return e&&status(e,d)==='pending'?e.frames:baseFrames(d);};
const currentBeat=()=>activeFrames().find(f=>f.key===activeBeat);
const id=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const sceneTitle=r=>r.def.data.title===narrativeSceneId(r.def)?narrativeSceneId(r.def):r.def.data.title;
const rowLabel=r=>[r.world?'P'+String(r.world).padStart(2,'0'):null,r.label,sceneTitle(r)].filter(Boolean).join(' · ');
function setFilter(){
  const g=$('group').value,all=rows.filter(r=>g==='all'||r.group===g),old=$('filter').value;
  const options=[['','전체']];
  if(['main','conditional','all'].includes(g))for(const w of [...new Set(all.map(r=>r.world).filter(Boolean))].sort((a,b)=>a-b))options.push(['w'+w,'P'+String(w).padStart(2,'0')+' '+(worlds[w-1]||'')]);
  if(['bond','daily','camp','all'].includes(g))for(const c of [...new Set(all.map(r=>r.character).filter(Boolean))].sort())options.push(['c'+c,name(c)]);
  setOptions($('filter'),options,old);
}
function refreshList(prefer=activeRow?.id){
  const g=$('group').value,f=$('filter').value;
  visible=rows.filter(r=>(g==='all'||r.group===g)&&(!f||f==='w'+r.world||f==='c'+r.character));
  setOptions($('scene'),visible.map(r=>[r.id,rowLabel(r)]),prefer);
  selectScene($('scene').value);
}
function showScene(id,beat){
  const r=byId.get(id);if(!r)return;
  if(visible.some(x=>x.id===id)){$('scene').value=id;selectScene(id);}else{$('group').value=r.group;setFilter();$('filter').value='';refreshList(id);}
  if(beat&&activeFrames().some(f=>f.key===beat)){activeBeat=beat;drawBeat();}
}
function selectScene(id){
  activeRow=byId.get(id)||null;activeBeat=activeFrames()[0]?.key??null;
  $('sceneMeta').textContent=activeRow?rowLabel(activeRow)+' · 우선순위 '+activeRow.def.data.priority+' · '+activeRow.def.source:'이 조건에 해당하는 장면 없음';
  $('condition').textContent=activeRow?JSON.stringify({trigger:activeRow.def.data.trigger,priority:activeRow.def.data.priority,condition:activeRow.def.data.condition,stale:activeRow.def.data.stale,late:activeRow.def.data.late},null,2):'';
  const i=visible.findIndex(r=>r.id===id);$('previous').disabled=i<=0;$('next').disabled=i<0||i>=visible.length-1;
  $('play').disabled=$('sequence').disabled=!view||!activeRow;
  drawBeat();drawTarget();drawPlacement();
}
function step(delta){const i=visible.findIndex(r=>r.id===activeRow?.id);if(visible[i+delta]){$('scene').value=visible[i+delta].id;selectScene(visible[i+delta].id);}}
$('group').onchange=()=>{setFilter();refreshList();};$('filter').onchange=()=>refreshList();$('scene').onchange=()=>selectScene($('scene').value);
$('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);
function updateFrame(fn,redraw=true){
  if(!editable()||!currentBeat())return;
  const e=currentEntry(),row=e.frames.find(f=>f.key===activeBeat);fn(row.frame,e,row);
  save();if(redraw)drawBeat();else drawOriginal();
}
function drawOriginal(){
  const d=current(),b=currentBeat(),e=d&&entryFor(d.id),index=b?.key.startsWith('b')?Number(b.key.slice(1)):-1;
  const original=(e?.original??d?.data)?.frames?.[index];
  $('originalText').textContent=!d?'':(e&&status(e,d)!=='pending'?'원본 변경 감지 · 편집 잠금. JSON 내보내기 후 Codex 검토 필요. ': '')+(original?'원문: '+name(original.who)+' · '+original.text:'새 대사');
}
function actorKey(a){return JSON.stringify([a.who,a.expression||'normal',a.art,a.motion||'',a.fallbackArt||'']);}
function drawActors(frame){
  const root=$('actorFields');root.replaceChildren();if(!frame)return;
  const actors=frame.visual?.actors||[];
  for(let i=0;i<2;i++){
    const wrapper=document.createElement('div');wrapper.className='fields';
    const a=actors[i],label=document.createElement('label'),sel=document.createElement('select');
    label.append('인물 '+(i+1)+' / 표정',sel);
    setOptions(sel,[['','없음'],...[...art].map(([k,v])=>[k,name(v.who)+' · '+(v.expression||'normal')+' · '+v.art])],a?actorKey(a):'');
    const label2=document.createElement('label'),slot=document.createElement('select');label2.append('위치',slot);
    setOptions(slot,[['left','왼쪽'],['center','중앙'],['right','오른쪽']],a?.slot??'center');
    sel.disabled=!editable();slot.disabled=!editable()||!a;
    sel.onchange=()=>updateFrame(f=>{
      f.visual??={};let list=[...(f.visual.actors||[])];
      if(!sel.value)list.splice(i,1);
      else{
        const chosen=clone(art.get(sel.value));chosen.slot=a?.slot??'center';
        if(list.some((x,j)=>j!==i&&x.who===chosen.who)){alert('같은 인물을 중복 배치할 수 없습니다.');return;}
        if(i<list.length)list[i]=chosen;else list.push(chosen);
        delete f.visual.cg;
      }
      if(list.length===2){list[0].slot='left';list[1].slot='right';}
      else if(list.length===1)list[0].slot='center';
      f.visual.actors=list;
    });
    slot.onchange=()=>updateFrame(f=>{
      const list=f.visual.actors;if(list.length===2&&slot.value==='center'){alert('2인 장면에는 좌우 배치만 가능합니다.');return;}
      if(list.length===2)list[1-i].slot=slot.value==='left'?'right':'left';
      list[i].slot=slot.value;
    });
    wrapper.append(label,label2);root.append(wrapper);
  }
  if(frame.visual?.cg){const p=document.createElement('p');p.textContent='CG: '+frame.visual.cg+' (인물 선택 시 CG 제거)';root.append(p);}
}
function drawCamp(){
  const root=$('campFields');root.replaceChildren();const d=current();if(!d)return;
  const e=entryFor(d.id),camp=preview(d,e).camp;
  if(!camp?.choices?.length)return;
  camp.choices.forEach((c,i)=>{
    for(const [field,label] of [['choice','선택지'],['reply','응답']]){
      const l=document.createElement('label'),t=document.createElement('textarea');t.rows=2;t.value=c[field]??'';t.disabled=!editable();l.append((i+1)+'번 '+label,t);root.append(l);
      t.oninput=()=>{if(!editable())return;currentEntry().camp.choices[i][field]=t.value;save();};
    }
  });
}
function drawPlacement(){
  const d=current(),e=d&&entryFor(d.id),p=d?(e&&status(e,d)==='pending'?e.placement??placementOf(d.data):placementOf(d.data)):null;
  $('trigger').value=p?.trigger??'';$('priority').value=p?.priority??'';$('conditionEdit').value=p?JSON.stringify(p.condition,null,2):'';
  for(const k of ['trigger','priority','conditionEdit','savePlacement','restorePlacement'])$(k).disabled=!editable();
}
$('savePlacement').onclick=()=>{try{if(!editable())return;const placement={trigger:$('trigger').value,priority:Number($('priority').value),condition:JSON.parse($('conditionEdit').value)};const d=current(),candidate=clone(draft),old=candidate.entries.find(x=>x.id===d.id);const e=old??newEntry(d,version);e.placement=placement;if(!old)candidate.entries.push(e);const valid=validateDraft(candidate);validateAgainstCatalog(valid);draft=valid;save();drawPlacement();$('status').textContent='발생 조건 변경안 저장 · 제품 실행 미변경';}catch(e){$('status').textContent='조건 저장 실패 · '+e.message;}};
$('restorePlacement').onclick=()=>{if(!editable())return;currentEntry().placement=placementOf(current().data);save();drawPlacement();};
function drawDeleted(){const root=$('deletedBeats');root.replaceChildren();const d=current(),e=d&&entryFor(d.id);if(!e||!editable())return;for(let i=0;i<e.original.frames.length;i++)if(!e.frames.some(x=>x.key==='b'+i)){const b=button((i+1)+'번 삭제 대사 복원',()=>{e.frames.splice(Math.min(i,e.frames.length),0,{key:'b'+i,frame:clone(e.original.frames[i])});activeBeat='b'+i;save();drawBeat();});root.append(b);}}
function drawDirection(frame,enabled){
  const box=$('direction');
  box.replaceChildren();
  box.disabled=!enabled;
  if(!frame)return;
  const field=(row,title,values,value,apply)=>{
    const label=document.createElement('label');
    label.textContent=title;
    const input=document.createElement(values?'select':'input');
    if(values)setOptions(input,Object.entries(values),value);
    else {input.type='number';input.min=50;input.max=3000;input.placeholder='기본';input.value=value??'';}
    input.onchange=()=>updateFrame(f=>apply(f,input.value));
    label.append(input);row.append(label);
  };
  const kind=frame.type??(frame.who==='narr'?'narration':'dialogue');
  field(box,'표현',{dialogue:'대사',narration:'지문',center_text:'중앙 자막'},kind,(f,v)=>{
    f.type=v;
    if(v==='dialogue'&&f.who==='narr')f.who='cmd';
    if(v==='narration')f.who='narr';
  });
  if(selectVNVisual(frame.visual,frame.who)?.actors?.length===1&&!frame.visual.cg){
    const actor=selectVNVisual(frame.visual,frame.who).actors[0].who;
    const solo=x=>x.type==='zoom'&&[actor,'speaker'].includes(x.target);
    const zoom=frame.effects?.find(solo);
    field(box,'단독 구도',{full:'전신',thigh:'허벅지',upper:'상체'},frame.framing??'full',(f,v)=>{
      if(v!=='full')f.framing=v;else delete f.framing;
    });
    if(!frame.framing||frame.framing==='full')field(box,'단독 인물 확대',{off:'없음','1.05':'1.05배','1.15':'1.15배','1.25':'1.25배'},zoom?String(zoom.scale??(zoom.intensity==='strong'?1.15:1.05)):'off',(f,v)=>{
      const other=(f.effects??[]).filter(x=>!solo(x));
      if(v!=='off'&&other.length>=8){alert('효과는 최대 8개입니다.');return;}
      f.effects=other;
      if(v!=='off')f.effects.push({type:'zoom',target:actor,scale:Number(v),duration:350});
    });
  }
  if(kind==='center_text'){
    field(box,'크기',{normal:'장면 전환',large:'효과음'},frame.emphasis?'large':'normal',(f,v)=>{f.emphasis=v==='large';f.blackout=!f.emphasis;});
    field(box,'암전',{yes:'켜기',no:'끄기'},(frame.blackout??!frame.emphasis)?'yes':'no',(f,v)=>f.blackout=v==='yes');
  }
  const targets={scene:'장면',background:'배경',speaker:'화자'};
  for(const a of frame.visual?.actors??[])targets[a.who]=name(a.who);
  for(const [i,fx] of (frame.effects??[]).entries()){
    const row=document.createElement('div');row.className='fields';
    const set=k=>(f,v)=>{f.effects[i][k]=v;};
    field(row,'효과',{shake:'흔들림',zoom:'확대',flash:'플래시',fade:'페이드',move:'이동',brightness:'밝기'},fx.type,(f,v)=>{
      const x=f.effects[i];x.type=v;delete x.scale;delete x.direction;
      if(v==='move')x.target=frame.visual?.actors?.[0]?.who??'speaker';
    });
    field(row,'대상',targets,fx.target,set('target'));
    if(['shake','zoom','move'].includes(fx.type))field(row,'강도',{weak:'약',medium:'중',strong:'강'},fx.intensity??'medium',(f,v)=>{delete f.effects[i].scale;set('intensity')(f,v);});
    if(fx.type==='move')field(row,'출발',{left:'왼쪽',right:'오른쪽'},fx.direction??'left',set('direction'));
    if(fx.type==='fade')field(row,'방향',{in:'밝아짐',out:'어두워짐'},fx.direction??'in',set('direction'));
    field(row,'시간(ms)',null,fx.duration,(f,v)=>{if(v)f.effects[i].duration=Math.round(Math.min(3000,Math.max(50,+v)));else delete f.effects[i].duration;});
    row.append(button('효과 삭제',()=>updateFrame(f=>f.effects.splice(i,1))));
    box.append(row);
  }
  if((frame.effects?.length??0)<8)box.append(button('＋ 효과 추가',()=>updateFrame(f=>(f.effects??=[]).push({type:'shake',target:'scene'}))));
}
function drawBeat(){
  const frames=activeFrames(),d=current();if(!frames.some(f=>f.key===activeBeat))activeBeat=frames[0]?.key??null;
  setOptions($('beat'),frames.map((x,i)=>[x.key,(i+1)+' · '+name(x.frame.who)+' · '+x.frame.text.slice(0,35)]),activeBeat);
  const frame=currentBeat()?.frame;
  $('speaker').value=frame?.who??'';$('background').value=frame?.visual?.background??'';$('line').value=frame?.text??'';
  $('sceneJSON').disabled=$('beatJSON').disabled=!frame;
  const edit=!!frame&&editable(),i=frames.findIndex(f=>f.key===activeBeat);
  for(const x of ['speaker','background','line','addBeat','deleteBeat','upBeat','downBeat','restoreBeat'])$(x).disabled=!edit;
  // Camp has its own choice replay contract: edit its prompt/answers but not frame count.
  const camp=!!d?.data.camp;
  $('addBeat').disabled=!edit||camp;$('deleteBeat').disabled=!edit||camp||frames.length<=1;
  $('upBeat').disabled=!edit||camp||i<=0;$('downBeat').disabled=!edit||camp||i>=frames.length-1;
  $('restoreBeat').disabled=!edit||!activeBeat?.startsWith('b');
  $('previewBeat').disabled=!view||!frame;
  drawDirection(frame,edit);drawOriginal();drawActors(frame);drawCamp();drawDeleted();
}
$('beat').onchange=()=>{activeBeat=$('beat').value;drawBeat();};
$('speaker').onchange=()=>updateFrame(f=>{f.who=$('speaker').value;if(f.type!=='center_text')f.type=f.who==='narr'?'narration':'dialogue';});
$('background').onchange=()=>updateFrame(f=>{f.visual??={};if($('background').value)f.visual.background=$('background').value;else delete f.visual.background;});
$('line').oninput=()=>updateFrame(f=>{f.text=$('line').value;},false);
$('line').onchange=()=>drawBeat();
$('addBeat').onclick=()=>{const e=currentEntry(),i=e.frames.findIndex(f=>f.key===activeBeat),frame=clone(e.frames[i].frame);frame.text='';delete frame.options;activeBeat='n'+id();e.frames.splice(i+1,0,{key:activeBeat,frame});save();drawBeat();};
$('deleteBeat').onclick=()=>{const e=currentEntry(),i=e.frames.findIndex(f=>f.key===activeBeat);if(e.frames.length<=1)return;e.frames.splice(i,1);activeBeat=e.frames[Math.min(i,e.frames.length-1)].key;save();drawBeat();};
function moveBeat(delta){const e=currentEntry(),i=e.frames.findIndex(f=>f.key===activeBeat);if(i+delta<0||i+delta>=e.frames.length)return;[e.frames[i],e.frames[i+delta]]=[e.frames[i+delta],e.frames[i]];save();drawBeat();}
$('upBeat').onclick=()=>moveBeat(-1);$('downBeat').onclick=()=>moveBeat(1);
$('restoreBeat').onclick=()=>{const e=currentEntry(),i=Number(activeBeat.slice(1));if(e.original.frames[i])e.frames.find(f=>f.key===activeBeat).frame=clone(e.original.frames[i]);save();drawBeat();};
function drawTarget(){
  const scope=$('scope').value;$('targetLabel').hidden=!['world','character'].includes(scope);
  if(scope==='world')setOptions($('target'),worlds.map((w,i)=>[String(i+1),'P'+String(i+1).padStart(2,'0')+' '+w]),String(activeRow?.world??1));
  if(scope==='character')setOptions($('target'),[...actorIdentities].map(w=>[w,name(w)]),activeRow?.character??currentBeat()?.frame.who);
}
$('scope').onchange=drawTarget;
$('addNote').onclick=()=>{
  const scope=$('scope').value,t=$('instruction').value.trim(),d=current();if(!t)return;
  if(['frame','scene','transition'].includes(scope)&&!d){alert('장면을 선택하세요.');return;}
  const target={};
  if(['frame','scene','transition'].includes(scope)){target.sceneId=d.id;target.source=d.source;}
  if(scope==='frame'){const b=currentBeat();if(!b)return;target.frameKey=b.key;target.index=activeFrames().findIndex(x=>x.key===b.key);target.snapshot=clone(b.frame);}
  if(scope==='transition'){const i=visible.findIndex(r=>r.id===d.id);target.nextSceneId=visible[i+1]?.id??null;}
  if(scope==='world'||scope==='character')target[scope]=$('target').value;
  draft.notes.push({id:id(),scope,target,text:t,base:clone(version)});$('instruction').value='';save();
};
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}
function drawChanges(){
  const root=$('changes');root.replaceChildren();
  const edits=draft.entries.filter(changed);$('changesTitle').textContent='변경사항 · 직접 수정 '+edits.length+'장면 / 지시 '+draft.notes.length+'건';
  const row=(title,detail,buttons)=>{const box=document.createElement('div');box.className='change';const b=document.createElement('b'),p=document.createElement('p');b.textContent=title;p.textContent=detail;box.append(b,p,...buttons);root.append(box);};
  for(const e of edits){
    const r=byId.get(e.id),s=status(e,r?.def),before=e.original.frames,after=e.frames;
    const diff=[];
    for(const b of after){const i=b.key.startsWith('b')?Number(b.key.slice(1)):-1;if(i<0)diff.push('추가: '+b.frame.text);else if(!equal(before[i],b.frame))diff.push((i+1)+'번: '+before[i].text+' → '+b.frame.text+(equal(before[i].visual??null,b.frame.visual??null)?'':' [연출 변경]')+(before[i].who===b.frame.who?'':' [화자 변경]'));}
    for(let i=0;i<before.length;i++)if(!after.some(x=>x.key==='b'+i))diff.push('삭제: '+before[i].text);
    if(!equal(after.filter(x=>x.key.startsWith('b')).map(x=>x.key),before.map((_,i)=>'b'+i).filter(k=>after.some(x=>x.key===k))))diff.push('대사 순서 변경');
    if(!equal(e.original.camp??null,e.camp))diff.push('모닥불 선택지 / 응답 변경');
    const nextBgm=preview(r?.def??{data:e.original},e).bgm??null;if(s==='pending'&&(e.original.bgm??null)!==nextBgm)diff.push('배경음악 '+(e.original.bgm??'자동')+' → '+(nextBgm??'자동'));
    if(!equal(placementOf(e.original),e.placement??placementOf(e.original)))diff.push('발생 조건 / 우선순위 변경: '+JSON.stringify(e.placement));
    row((r?rowLabel(r):e.id)+' · '+({pending:'미반영',conflict:'원본 충돌',reflected:'반영 후보',missing:'제품 장면 없음'}[s]),diff.join('\n'),
      [button('열기',()=>showScene(e.id)),button(s==='reflected'?'반영 확인 후 제거':'이 장면 수정 취소',()=>{if(confirm(s==='reflected'?'PR 반영을 확인했습니까?':'이 장면의 직접 수정 전체를 취소합니까?')){draft.entries=draft.entries.filter(x=>x.id!==e.id);save();drawBeat();drawPlacement();}})]);
  }
  for(const n of draft.notes){
    row('수정 지시 · '+n.scope+' · '+(n.target.sceneId||n.target.character||n.target.world||'전체'),n.text,[button('수정',()=>{const t=prompt('수정 지시',n.text);if(t?.trim()){n.text=t.trim();save();}}),button('삭제 / 반영 확인',()=>{if(confirm('지시를 목록에서 제거합니까?')){draft.notes=draft.notes.filter(x=>x.id!==n.id);save();}}),...(n.target.sceneId?[button('대상 열기',()=>showScene(n.target.sceneId,n.target.frameKey))]:[])]);
  }
  if(!edits.length&&!draft.notes.length){const p=document.createElement('p');p.textContent='아직 변경사항 없음';root.append(p);}
}
// Raw editing is isolated until the same catalog and draft checks used on import pass.
const jsonEditor=$('jsonEditor'),source=$('jsonSource');
let jsonSession=null;
function jsonMessage(message,error=false){
  $('jsonMessage').textContent=message;
  $('jsonMessage').classList.toggle('error',error);
}
function openJSON(single){
  const d=current(),beat=currentBeat();
  if(!d||!beat)return;
  const original=single?JSON.stringify(beat.frame,null,2):vnSceneJSON(preview(d,entryFor(d.id)));
  jsonSession={scene:d.id,beat:single?activeBeat:null,original};
  $('jsonTitle').textContent=sceneTitle(activeRow)+' · '+(single?($('beat').selectedIndex+1)+'번째 컷':'장면 전체');
  $('jsonHelp').textContent=(single?'컷 객체 하나를 입력하세요.':'frames 배열 순서대로 장면 전체를 교체합니다.')+' 적용하면 이 브라우저의 초안에 저장됩니다.';
  source.value=original;source.readOnly=!editable();
  for(const key of ['jsonApply','jsonCheck','jsonPaste','jsonFormat','jsonReset','jsonPlay'])$(key).disabled=!editable()||(key==='jsonPlay'&&!view);
  jsonMessage(editable()?'복사 후 직접 수정하거나 다른 JSON을 붙여넣으세요.':'원본 충돌 · 읽기 전용');
  jsonEditor.showModal();source.focus();source.setSelectionRange(0,0);source.scrollTop=0;
}
$('sceneJSON').onclick=()=>openJSON(false);
$('beatJSON').onclick=()=>openJSON(true);
source.oninput=()=>jsonMessage('미적용 · 검증 후 적용하세요.');
function closeJSON(){
  if(source.value!==jsonSession.original&&!confirm('적용하지 않은 JSON 수정을 버릴까요?'))return;
  jsonEditor.close();
}
jsonEditor.oncancel=e=>{e.preventDefault();closeJSON();};
$('jsonClose').onclick=closeJSON;
$('jsonReset').onclick=()=>{if(source.value===jsonSession.original||confirm('입력 내용을 지우고 편집 전 초안으로 돌아갈까요?')){source.value=jsonSession.original;jsonMessage('편집 전 초안을 불러왔습니다.');}};
$('jsonCopy').onclick=async()=>{
  try{await navigator.clipboard.writeText(source.value);jsonMessage('JSON을 복사했습니다.');}
  catch{source.focus();source.select();jsonMessage('원문을 선택했습니다. 기기의 복사 기능을 사용하세요.');}
};
$('jsonPaste').onclick=async()=>{
  const session=jsonSession,before=source.value;
  try{
    const value=await navigator.clipboard.readText();
    if(session!==jsonSession||!jsonEditor.open||source.value!==before)return;
    if(!value.trim())throw Error();
    source.value=value;source.oninput();
  }catch{source.focus();source.select();jsonMessage('원문을 선택했습니다. Ctrl+V 또는 기기의 붙여넣기를 사용하세요.');}
};
function resolveSpeaker(value){
  if(speakers.has(value))return value;
  const ids=[...speakers].filter(x=>name(x)===value);
  return ids.length===1?ids[0]:value;
}
function processJSON(action){
  try{
    if(source.value.length>5*1024*1024)throw Error('5MB 초과');
    if(action==='format'){source.value=JSON.stringify(JSON.parse(source.value),null,2);source.oninput();return;}
    const d=current(),{scene,beat}=jsonSession;
    if(!editable()||d.id!==scene)throw Error('장면 원본을 다시 확인하세요.');
    const content=parseVNJSON(source.value,{single:beat!==null,resolveSpeaker});
    for(const [i,f] of content.frames.entries()){
      const bad=msg=>{throw Error((i+1)+'번째 컷 · '+msg);};
      if(!speakers.has(f.who))bad('미등록 화자 '+f.who);
      for(const fx of f.effects??[]){
      if(!['speaker','scene','background'].includes(fx.target)&&!f.visual?.actors?.some(a=>a.who===fx.target))throw Error(e.id+' · 효과 대상 확인 · '+fx.target);
    }
    if(f.visual?.cgMotion&&!motionKeys.has(f.visual.cgMotion))bad('미등록 CG 모션');
      for(const fx of f.effects??[]){
        if(!['speaker','scene','background'].includes(fx.target)&&!f.visual?.actors?.some(a=>a.who===fx.target))bad('효과 대상 확인 · '+fx.target);
      }
    }
    const entry=replaceVNContent(entryFor(scene)??newEntry(d,version),content,beat,id);
    const candidate=validateDraft({...draft,entries:[...draft.entries.filter(x=>x.id!==scene),entry]});
    validateAgainstCatalog(candidate);
    if(action==='check'){jsonMessage('검증 통과 · '+content.frames.length+'컷 · 아직 적용 전입니다.');return;}
    draft=candidate;save();drawBeat();drawPlacement();jsonEditor.close();
    $('status').textContent='JSON 적용 완료 · '+content.frames.length+'컷';
    if(action==='play'){sequence=null;playRow(activeRow,beat?entry.frames.findIndex(x=>x.key===beat):0);}
  }catch(e){jsonMessage('초안 유지 · '+e.message,true);}
}
for(const action of ['Format','Check','Apply','Play'])$('json'+action).onclick=()=>processJSON(action.toLowerCase());
const groups={main:'메인·확정 합류',conditional:'조건부',bond:'인연',daily:'일상',camp:'모닥불',other:'기타'};
const allRows=()=>batchRows(rows,entryFor,worldOf);
function checks(root,choices){
  for(const [id,title] of choices){
    const label=document.createElement('label'),box=document.createElement('input');
    box.type='checkbox';box.value=id;label.append(box,title);$(root).append(label);
  }
}
checks('batchGroups',Object.entries(groups));
checks('batchCast',[...new Set(allRows().flatMap(r=>r.cast))].map(x=>[x,name(x)]).sort((a,b)=>a[1].localeCompare(b[1],'ko')));
for(const side of ['from','to'])for(const key of ['C','P','L']){
  const label=document.createElement('label'),input=document.createElement('input');
  label.textContent=key+(side==='from'?' 시작':' 종료');
  input.type='number';input.min=1;input.placeholder='전체';input.id=side+key;
  label.append(input);$('batchRange').append(label);
}
const marked=id=>[...$(id).querySelectorAll(':checked')].map(x=>x.value);
function limits(side){
  const data={};
  for(const key of ['C','P','L']){
    const field=$(side+key);
    if(!field.validity.valid)throw Error(key+' 범위는 1 이상의 정수입니다.');
    if(field.value)data[key]=Number(field.value);
  }
  return data;
}
function selection(){
  return selectBatch(allRows(),{groups:marked('batchGroups'),characters:marked('batchCast'),
    from:limits('from'),to:limits('to'),unplaced:$('includeLoose').checked});
}
function counts(){
  try{
    const found=selection();
    $('batchCount').textContent=found.length+' / '+rows.length+'장면 · '+found.reduce((s,r)=>s+r.content.frames.length,0)+'컷 · 시점 가변 '+found.filter(x=>x.variable).length+'장면';
  }catch(e){$('batchCount').textContent=e.message;}
}
$('batch').ontoggle=counts;
$('batch').onchange=e=>{if(e.target.tagName==='INPUT')counts();};
$('batchReset').onclick=()=>{for(const input of $('batch').querySelectorAll('input')){input.checked=false;input.value=input.type==='checkbox'?input.value:'';}counts();};
function downloadJSON(file,data){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=file;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
const bulk=$('batchText');
function report(id,message,error=false){$(id).textContent=message;$(id).classList.toggle('error',error);}
function makeBatch(){
  const found=selection();
  if(!found.length)throw Error('선택한 범위에 장면이 없습니다.');
  return JSON.stringify(batchDocument(found),null,2);
}
function showBatch(raw){
  bulk.value=raw;
  report('batchNotice','입력 내용은 적용 전입니다. 장면 ID와 revision을 유지하세요.');
}
$('batchPrepare').onclick=()=>{try{showBatch(makeBatch());}catch(e){report('batchNotice',e.message,true);}};
$('batchDownload').onclick=()=>{try{downloadJSON('VN-scenes.json',makeBatch());}catch(e){report('batchNotice',e.message,true);}};
$('batchCopy').onclick=async()=>{
  try{if(!bulk.value)showBatch(makeBatch());await navigator.clipboard.writeText(bulk.value);report('batchNotice','입력창 JSON을 복사했습니다.');}
  catch(e){bulk.focus();bulk.select();report('batchNotice',bulk.value?'선택된 내용을 직접 복사하세요.':e.message,true);}
};
$('batchPaste').onclick=async()=>{
  try{const raw=await navigator.clipboard.readText();if(!raw.trim())throw Error();showBatch(raw);}
  catch{bulk.focus();bulk.select();report('batchNotice','Ctrl+V 또는 기기 붙여넣기를 사용하세요.');}
};
$('batchOpen').onclick=()=>$('batchFile').click();
$('batchFile').onchange=async()=>{
  const file=$('batchFile').files[0];$('batchFile').value='';if(!file)return;
  try{showBatch(await file.text());}catch(e){report('batchNotice',e.message,true);}
};
bulk.oninput=()=>report('batchNotice','입력 변경 · 적용 전');
const credential=$('gitCredential');
function clearCredential(){credential.value='';}
window.addEventListener('pagehide',clearCredential);
$('gitPanel').ontoggle=()=>{if(!$('gitPanel').open)clearCredential();};
$('gitSave').onclick=async()=>{
  const token=credential.value.trim();
  clearCredential();
  $('gitSave').disabled=true;
  report('gitNotice','GitHub 연결 및 저장 중…');
  try{
    const r=await commitVN(readHistory(),token);
    const link=document.createElement('a');
    link.href=r.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='저장된 JSON 열기';
    report('gitNotice',r.existing?'이미 저장된 기록입니다. ':'커밋 완료 · ');
    $('gitNotice').append(link);
  }catch(e){
    report('gitNotice',e instanceof TypeError?'연결 실패 · 다시 시도하기 전 GitHub 기록을 확인하세요.':e.message,true);
  }finally{$('gitSave').disabled=false;}
};
function readHistory(){
  const raw=localStorage.getItem(VN_LOCAL_KEY);
  return raw?JSON.parse(raw):{catalog:appCatalog.contentHash,history:[]};
}
function drawHistory(){
  try{
    const log=readHistory();$('liveLog').replaceChildren();
    $('archivePrevious').hidden=log.catalog===appCatalog.contentHash;
    if(log.catalog!==appCatalog.contentHash)throw Error('제품 대본이 달라 기존 적용은 중지됐습니다. 전후 기록을 저장한 뒤 새 이력을 시작하세요.');
    for(const item of log.history.slice(-10).reverse()){
      const details=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent=new Date(item.time).toLocaleString('ko-KR')+' · '+item.action+' '+item.changes.length+'장면';
      details.append(summary);
      details.ontoggle=()=>{
        if(details.open&&details.childElementCount===1){
          const p=document.createElement('p');p.textContent=item.changes.map(x=>x.id+' · '+x.before.frames.length+' → '+x.after.frames.length+'컷').join('\n');details.append(p);
        }
      };
      $('liveLog').append(details);
    }
  }catch(e){report('liveStatus',e.message,true);}
}
$('archivePrevious').onclick=()=>{
  try{
    const old=readHistory();
    if(old.catalog===appCatalog.contentHash)return;
    localStorage.setItem(VN_LOCAL_KEY+':archive:'+old.catalog+':'+Date.now(),JSON.stringify(old));
    localStorage.removeItem(VN_LOCAL_KEY);
    drawHistory();report('liveStatus','이전 이력을 브라우저에 보관했습니다. 새 버전에서 다시 적용하세요.');
  }catch(e){report('liveStatus',e.message,true);}
};
function applyLocal(candidate,ids,undo=false){
  const record=readHistory();
  if(!undo&&(!storageOK||localStorage.getItem(DRAFT_KEY)!==lastSaved))throw Error('다른 탭 변경 또는 저장소 오류');
  if(record.catalog!==appCatalog.contentHash)throw Error('다른 버전의 기록입니다. 전후 기록을 먼저 저장하세요.');
  const base=new Map();
  for(const b of record.history)for(const x of b.changes)base.set(x.id,x.after);
  const changes=[];
  function add(id,after){
    const before=base.get(id)??preview(byId.get(id).def);
    if(!equal(before,after))changes.push({id,before,after});
  }
  if(undo){
    const previous=record.history.at(-1);
    if(!previous)throw Error('적용 기록이 없습니다.');
    for(const x of previous.changes)add(x.id,x.before);
  }else{
    validateAgainstCatalog(candidate);
    for(const id of ids){
      const d=byId.get(id)?.def,e=candidate.entries.find(x=>x.id===id);
      if(!d||e&&status(e,d)!=='pending')throw Error('원본 충돌 · '+id);
      const content=preview(d,e);
      parseVNJSON(vnSceneJSON(content));
      add(id,content);
    }
  }
  if(!changes.length)return 0;
  record.history.push({version,time:new Date().toISOString(),action:undo?'되돌림':'적용',changes});
  localVNProduct(appCatalog,record);
  localStorage.setItem(VN_LOCAL_KEY,JSON.stringify(record));
  drawHistory();
  return changes.length;
}
function applyMessage(n){return n?'이 브라우저 본편 '+n+'장면 적용 · 본편 새로고침 후 확인 · 전후 기록 저장됨':'이 브라우저 본편과 동일합니다.';}
for(const key of ['liveCurrent','liveAll','liveUndo','liveHistory'])$(key).onclick=()=>{
  try{
    if(key==='liveHistory'){downloadJSON('VN-history.json',JSON.stringify(readHistory(),null,2));return;}
    const ids=key==='liveCurrent'?[current()?.id]:draft.entries.filter(changed).map(x=>x.id);
    const n=applyLocal(draft,ids,key==='liveUndo');
    report('liveStatus',applyMessage(n)+(key==='liveUndo'?' 편집 초안은 유지됩니다.':''));
  }catch(e){report('liveStatus','적용 중단 · '+e.message,true);}
};
function processBatch(action){
  try{
    if(action!=='batchCheck'&&(!storageOK||localStorage.getItem(DRAFT_KEY)!==lastSaved))throw Error('다른 탭 변경 또는 저장소 오류');
    const doc=JSON.parse(bulk.value);
    const {candidate,ids}=importBatch(doc,allRows(),draft,id=>{
      const def=byId.get(id).def,old=entryFor(id);
      if(old&&status(old,def)!=='pending')throw Error('기존 초안 충돌');
      return old??newEntry(def,version);
    },s=>parseVNJSON(s,{resolveSpeaker}),id);
    validateAgainstCatalog(candidate);
    const summary=doc.scenes.length+'장면 중 초안 변경 '+ids.length+'개';
    if(action==='batchCheck'){report('batchNotice',summary+' · 오류 없음 · 적용 전');return;}
    const live=action==='batchLive'?applyMessage(applyLocal(candidate,doc.scenes.map(s=>s.id))):'초안에 적용했습니다.';
    draft=candidate;save();drawBeat();drawPlacement();counts();
    report('batchNotice',summary+' · '+live);
  }catch(e){report('batchNotice','일괄 처리 중단 · '+e.message,true);}
}
for(const key of ['batchCheck','batchImport','batchLive'])$(key).onclick=()=>processBatch(key);
drawHistory();
function payload(){return JSON.stringify({...draft,entries:draft.entries.filter(changed)},null,2);}
$('download').onclick=()=>{const url=URL.createObjectURL(new Blob([payload()],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='squad-vn-review-'+version.product+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(payload());$('status').textContent='변경사항 JSON 복사 완료';}catch{$('status').textContent='복사 실패 · JSON 내보내기를 사용하세요.';}};
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{const file=$('importFile').files[0];$('importFile').value='';if(!file)return;try{if(file.size>5*1024*1024)throw Error('5MB 초과');const incoming=validateDraft(JSON.parse(await file.text()));const candidate=mergeDraft({...draft,entries:draft.entries.filter(changed)},incoming);validateAgainstCatalog(candidate);draft=candidate;save();drawBeat();drawPlacement();$('status').textContent='변경사항 병합 완료 · 충돌 장면은 편집 잠금';}catch(e){$('status').textContent='불러오기 실패 · 기존 데이터 유지: '+e.message;}};
const query=new URLSearchParams(location.search);
const share=()=>{const u=new URL(location.href);if(activeRow)u.searchParams.set('scene',narrativeSceneId(activeRow.def));history.replaceState(null,'',u);return u.href;};
$('share').onclick=async()=>{const u=share();try{await navigator.clipboard.writeText(u);$('status').textContent='조건 URL 복사 완료 (수정안 미포함)';}catch{$('status').textContent='주소창에 조건을 기록했습니다.';}};
function stopPlayback(keepBeat=false){
  if(keepBeat&&playingId){
    const shown=document.querySelector('#storyVN .vn-tag')?.textContent??'';
    const m=shown.match(/(\d+)\/\d+\s*$/),i=(m?Number(m[1])-1:0)+playingOffset;
    const r=byId.get(playingId),e=entryFor(playingId);
    const f=e&&status(e,r?.def)==='pending'?e.frames:baseFrames(r.def);
    const key=f[Math.min(i,f.length-1)]?.key;
    view?.resetView();sequence=null;showScene(playingId,key);
  }else{view?.resetView();sequence=null;}
  playingId=null;delete $('labToolbar').dataset.playing;$('playControls').hidden=true;$('status').textContent='검수 재생 종료 · 본편 저장 없음';
}
function playRow(r,offset=0){
  if(!view||!r)return;
  view.resetView();playingId=r.id;playingOffset=offset;
  $('labToolbar').dataset.playing='true';$('playControls').hidden=false;
  const sc=presentations.get(narrativeSceneId(r.def)),p=preview(r.def,entryFor(r.id));
  const done=()=>{if(sequence?.length){const next=sequence.shift();playRow(next);}else stopPlayback(true);};
  if(p.camp)playingOffset=0;
  try{
    if(!view.playJSON(vnSceneJSON(p),{id:sc.id,title:sc.title,offset:playingOffset,onEnd:done}))stopPlayback();
  }catch(e){
    stopPlayback();$('status').textContent='재생 불가 · '+e.message;
  }
}
$('play').onclick=()=>{share();sequence=null;playRow(activeRow);};
$('previewBeat').onclick=()=>{sequence=null;playRow(activeRow,Math.max(0,activeFrames().findIndex(x=>x.key===activeBeat)));};
$('sequence').onclick=()=>{const i=visible.findIndex(r=>r.id===activeRow?.id);if(i<0)return;sequence=visible.slice(i+1);playRow(activeRow);};
$('stop').onclick=()=>stopPlayback(true);$('editNow').onclick=()=>{stopPlayback(true);$('line').focus();};
$('playNext').onclick=()=>{const r=sequence?.shift()??visible[visible.findIndex(x=>x.id===playingId)+1];if(r)playRow(r);else stopPlayback(true);};
setFilter();refreshList();drawChanges();
const requested=semantic.get(query.get('scene'))??query.get('scene');if(byId.has(requested))showScene(requested);
try{
  const response=await fetch('./index.html',{cache:'no-store'});if(!response.ok)throw Error('제품 HTML '+response.status);
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  for(const id of ['scrStory','scrPast','scrRoll']){const el=doc.getElementById(id);if(!el)throw Error('제품 화면 누락: '+id);el.hidden=true;document.body.append(document.importNode(el,true));}
  for(const style of doc.querySelectorAll('head style,head link[rel="stylesheet"]'))document.head.append(document.importNode(style,true));
  // Load lab style last so product rules cannot hide the review toolbar.
  const lab=document.querySelector('link[href="./testlab/vn-editor.css"]');document.head.append(lab);
  const canvas=document.createElement('canvas'),r=createRenderer(canvas);await r.ready;
  const face=(id,scale)=>{let f;try{f=r.portrait(id,scale);f.classList.add('pix');}catch{f=document.createElement('span');f.textContent=WHO[id]?.name?.[0]||'·';}return paintedPortrait(id,scale,f);};
  const data=defaults();view=createStoryView({data:()=>data,scene:{},sfx:{click(){}},faceEl:face,petFaceEl:(id,scale)=>r.petFace(id,scale),pop:()=>0,open(){throw Error('Test Lab only supports replay');}});
  $('stop').disabled=false;selectScene(activeRow?.id);$('status').textContent='준비 완료 · 제품 카탈로그 '+defs.length+'장면 · 조건부 순서는 고정하지 않음';
  if(byId.has(requested))$('play').click();
}catch(e){$('status').textContent='오류: '+e.message;$('status').classList.add('error');console.error(e);}
