// Product replay, isolated editor drafts. Never boot the game or write its save.
import {WHO} from '../assets/story.js';
import {appCatalog} from '../assets/app/catalog.js';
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
import {narrativeContracts} from '../assets/catalog/narrative-data.js';
import {DRAFT_KEY,clone,equal,timeline,emptyDraft,newEntry,changed,status,preview,mergeDraft,validateDraft,baseFrames,placementOf,proposedDefinition} from './vn-editor-model.js';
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
const backgrounds=new Set(),cgs=new Set(),art=new Map(),actorIdentities=new Set();
for(const d of defs)for(const f of [...d.data.frames,...(d.data.recallFrames||[])]){
  speakers.add(f.who);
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
    if(!speakers.has(f.who)||f.options||f.visual?.background&&!backgrounds.has(f.visual.background)||f.visual?.cg&&!cgs.has(f.visual.cg)||f.visual?.actors?.some(a=>!art.has(actorKey(a))))throw Error('미등록 화자/연출: '+e.id);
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
    if(!equal(placementOf(e.original),e.placement??placementOf(e.original)))diff.push('발생 조건 / 우선순위 변경: '+JSON.stringify(e.placement));
    row((r?rowLabel(r):e.id)+' · '+({pending:'미반영',conflict:'원본 충돌',reflected:'반영 후보',missing:'제품 장면 없음'}[s]),diff.join('\n'),
      [button('열기',()=>showScene(e.id)),button(s==='reflected'?'반영 확인 후 제거':'이 장면 수정 취소',()=>{if(confirm(s==='reflected'?'PR 반영을 확인했습니까?':'이 장면의 직접 수정 전체를 취소합니까?')){draft.entries=draft.entries.filter(x=>x.id!==e.id);save();drawBeat();drawPlacement();}})]);
  }
  for(const n of draft.notes){
    row('수정 지시 · '+n.scope+' · '+(n.target.sceneId||n.target.character||n.target.world||'전체'),n.text,[button('수정',()=>{const t=prompt('수정 지시',n.text);if(t?.trim()){n.text=t.trim();save();}}),button('삭제 / 반영 확인',()=>{if(confirm('지시를 목록에서 제거합니까?')){draft.notes=draft.notes.filter(x=>x.id!==n.id);save();}}),...(n.target.sceneId?[button('대상 열기',()=>showScene(n.target.sceneId,n.target.frameKey))]:[])]);
  }
  if(!edits.length&&!draft.notes.length){const p=document.createElement('p');p.textContent='아직 변경사항 없음';root.append(p);}
}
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
  if(p.camp?.choices?.length){
    playingOffset=0;
    view.playChoice(sc.title,p.frames[0],p.camp.choices.map((x,i)=>({id:String(i),text:x.choice||((i+1)+'번째 답변')})),async i=>({ok:true,text:p.camp.choices[Number(i)]?.reply||'검수 선택 · 점수 및 저장 변경 없음'}),done);
  }else if(!view.play([{...sc,lines:p.frames.slice(offset)}],done,{replay:true}))stopPlayback();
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
