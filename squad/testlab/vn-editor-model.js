import {c02RegionAt} from '../assets/c02.js';
import {TOWN_VISIT,TOWN_TALK,TOWN_UNLOCK,SORTIE_PREP,ENDLESS_PREP} from '../assets/c02-scenes.js';
// Test Lab only. Product definitions are immutable; drafts are review payloads.
export const DRAFT_KEY='numbers-squad:testlab:vn-review:v1';
export const clone=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
export const equal=(a,b)=>canonical(a)===canonical(b);
const conjunction=c=>c?.kind==='all'?c.children.flatMap(conjunction):c?[c]:[];
// A C02 join scene also opens in the village for a save that already had the companion.
const c02Join=cs=>cs.find(x=>x.kind==='any')?.children.find(x=>x.kind==='compare'&&x.metric.kind==='trigger-event'&&String(x.value).startsWith('join:'))?.value;
export function timeline(defs,mates,{lastLevel,raidAt,worldOf}){
  const roster=new Map(mates.map(x=>[x.id,x.data]));
  const order=['main','conditional','bond','daily','camp','other'];
  return defs.map((def,index)=>{
    const d=def.data,cs=conjunction(d.condition);
    const metric=(kind,op)=>cs.find(x=>x.kind==='compare'&&x.metric.kind===kind&&x.op===op)?.value;
    const joining=c02Join(cs);
    const event=metric('trigger-event','eq')??joining;
    const level=metric('trigger-level','eq');
    const clear=metric('max-cleared-level','eq');
    const min=metric('max-cleared-level','gte');
    const max=metric('max-cleared-level','lte');
    const cycle=metric('trigger-cycle','eq');
    const simple=cs.every(x=>x.kind==='compare'&&['trigger-cycle','trigger-level','max-cleared-level'].includes(x.metric.kind));
    const exact=cs.every(x=>x.op==='eq');
    const chief=cs.some(x=>x.kind==='fact'&&x.fact.kind==='first-raid-safe-return');
    let group='other',L=null,phase=9,label='별도 발생 조건',character=null;
    if(d.trigger==='first'&&cycle===1&&simple&&exact){group='main';L=1;phase=0;label='첫 출격 전';}
    else if(d.trigger==='card'&&Number.isInteger(level)&&cycle===1&&simple&&exact){group='main';L=level;phase=1;label='L'+L+' 출격 전';}
    else if(d.trigger==='after'&&Number.isInteger(clear)&&cycle===1&&simple&&exact){group='main';L=clear;phase=2;label='L'+L+' 승리 후';}
    else if(d.trigger==='ending'&&cycle===1&&simple&&exact){group='main';L=lastLevel;phase=4;label='C1 엔딩';}
    else if(d.trigger==='event'&&typeof event==='string'){
      const [type,who,step]=event.split(':');character=who||null;
      const mate=roster.get('mate:'+who);
      if(type==='join'&&mate?.joinKind==='clear'&&cs.every(x=>x.kind==='compare'&&x.metric.kind==='trigger-event'||x.kind==='fact'&&x.fact.kind==='member-owned')){
        group='main';L=mate.joinAt;phase=3;label='L'+L+' 승리 후 · 합류 안내';
      }else if(type==='join'&&mate?.joinKind==='c02-clear'){
        group='conditional';L=mate.joinAt;phase=3;label='2장 L'+L+' 승리 후 · 합류 안내';
      }else if(type==='join'){
        group='conditional';label=mate?.joinKind==='stars'?'누적 별 '+mate.joinAt+'개 · 합류 조건':'합류 이벤트 · '+who;
      }else if(['bond','daily','camp'].includes(type)){
        group=type;label=(mate?.name||who||'')+' · '+({bond:'인연 '+step,daily:'일상',camp:'모닥불 '+(Number(step)+1)}[type]);
      }else if(event===SORTIE_PREP){
        group='conditional';L=min??null;label='별 '+metric('total-stars','gte')+'개 · L'+L+' 이후 출격 준비';
      }else if(event===ENDLESS_PREP){
        group='conditional';L=min??null;label='2장 엔딩 뒤 첫 침식 수색 준비';
      }else if(event===TOWN_UNLOCK){
        group='conditional';label='해금 뒤 마을 귀환 · '+cs.find(x=>x.fact?.kind==='feature-new')?.fact.id;
      }else if(event===TOWN_TALK){
        group='conditional';L=min??null;label='L'+L+' 이후 마을 귀환 · 하나씩';
      }else{group='conditional';label='이벤트 · '+event;}
    }else if(d.trigger==='after'||d.trigger==='card'||d.trigger==='first'||d.trigger==='ending'){
      group='conditional';L=chief?raidAt[0]:level??clear??min??null;
      label=chief?'첫 방어 안전 귀환 (L'+L+' 이후)':L!=null?'L'+L+(max!=null?'~'+max:' 이후')+' · 조건부':'발생 시점 가변';
    }
    const c02=cycle===2||[TOWN_VISIT,SORTIE_PREP,ENDLESS_PREP].includes(event)||joining?c02RegionAt(L):null;
    const world=c02?c02.index+1:L!=null&&L>=1&&L<=lastLevel?worldOf(L)+1:null;
    return {id:def.id,def,index,group,L,phase,world,label,character,event,joinOrder:roster.get('mate:'+character)?.order??Infinity};
  }).sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group)||(a.L??Infinity)-(b.L??Infinity)||a.phase-b.phase||
    (a.group==='main'&&a.phase===3&&b.phase===3?a.joinOrder-b.joinOrder:0)||(a.character||'').localeCompare(b.character||'')||a.def.data.priority-b.def.data.priority||a.index-b.index);
}
export const emptyDraft=()=>({schema:1,entries:[],notes:[]});
export const baseFrames=def=>def.data.frames.map((frame,i)=>({key:'b'+i,frame:clone(frame)}));
const bgmOf=e=>e.bgm===undefined?e.original.bgm??null:e.bgm;
const withBgm=(o,bgm)=>{if(bgm)o.bgm=bgm;else delete o.bgm;return o;};
export const placementOf=d=>({trigger:d.trigger,priority:d.priority,condition:clone(d.condition)});
export function newEntry(def,base){
  return {id:def.id,source:def.source,base:clone(base),original:clone(def.data),frames:baseFrames(def),camp:clone(def.data.camp??null),bgm:def.data.bgm??null,placement:placementOf(def.data)};
}
export function changed(e){return !equal(e.original.frames,e.frames.map(x=>x.frame))||!equal(e.original.camp??null,e.camp)||(e.original.bgm??null)!==bgmOf(e)||!equal(placementOf(e.original),e.placement??placementOf(e.original));}
export function proposedDefinition(e){
  const p={...clone(e.original),...clone(e.placement??placementOf(e.original)),frames:e.frames.map(x=>clone(x.frame))};
  if(e.camp===null)delete p.camp;else p.camp=clone(e.camp);return withBgm(p,bgmOf(e));
}
export function status(e,def){
  if(!def)return 'missing';
  if(equal(e.original,def.data))return 'pending';
  const proposed=proposedDefinition(e);
  return changed(e)&&equal(proposed,def.data)?'reflected':'conflict';
}
export function preview(def,entry){
  return entry&&status(entry,def)==='pending'?withBgm({frames:entry.frames.map(x=>clone(x.frame)),camp:clone(entry.camp)},bgmOf(entry)):withBgm({frames:clone(def.data.frames),camp:clone(def.data.camp??null)},def.data.bgm);
}
export function mergeDraft(local,incoming){
  const result=clone(local);
  for(const kind of ['entries','notes'])for(const row of incoming[kind]){
    const existing=result[kind].find(x=>x.id===row.id);
    if(existing&&!equal(existing,row))throw Error('동일 ID 변경사항 충돌: '+row.id);
    if(!existing)result[kind].push(clone(row));
  }
  return result;
}
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string';
const validFrame=f=>object(f)&&text(f.who)&&text(f.text)&&!f.options;
const validPlacement=p=>object(p)&&Object.keys(p).length===3&&['first','card','after','ending','event','followup'].includes(p.trigger)&&Number.isSafeInteger(p.priority)&&p.priority>=0&&object(p.condition);
export function validateDraft(d){
  if(!object(d)||d.schema!==1||!Array.isArray(d.entries)||!Array.isArray(d.notes))throw Error('지원하지 않는 검수 데이터');
  for(const kind of ['entries','notes']){
    if(new Set(d[kind].map(x=>x?.id)).size!==d[kind].length)throw Error('중복 ID');
    if(d[kind].some(x=>!object(x)||!text(x.id)||!x.id))throw Error('잘못된 ID');
  }
  for(const e of d.entries){
    if(!e.id.startsWith('narrative-scene:')||!text(e.source)||!object(e.base)||!object(e.original)||!Array.isArray(e.original.frames)||!e.original.frames.length||!e.original.frames.every(validFrame)||!validPlacement(placementOf(e.original))||!validPlacement(e.placement??placementOf(e.original))||!Array.isArray(e.frames)||!e.frames.length||
      new Set(e.frames.map(x=>x?.key)).size!==e.frames.length||
      e.frames.some(x=>!object(x)||!text(x.key)||!(/^(b(?:0|[1-9]\d*)|n[0-9a-z-]+)$/i.test(x.key))||(x.key[0]==='b'&&Number(x.key.slice(1))>=e.original.frames.length)||!validFrame(x.frame)||
        (x.frame.visual!=null&&(!object(x.frame.visual)||x.frame.visual.actors!=null&&(!Array.isArray(x.frame.visual.actors)||x.frame.visual.actors.length>2||x.frame.visual.actors.some(a=>!object(a)||!text(a.who)||!text(a.art)||!['left','center','right'].includes(a.slot))))))||
      (e.camp!==null&&(!object(e.camp)||!Array.isArray(e.camp.choices)||e.camp.choices.length!==2||e.camp.choices.some(x=>!object(x)||!text(x.choice)||x.reply!=null&&!text(x.reply)))))throw Error('잘못된 장면 변경사항: '+e.id);
  }
  for(const e of d.entries){if((e.original.camp==null)!==(e.camp==null))throw Error('모닥불 유형 변경 불가');if(e.camp&&(!Array.isArray(e.original.camp.choices)||e.original.camp.choices.length!==2||e.camp.choices.some((c,i)=>{const {choice,reply,...rest}=c;const {choice:oc,reply:or,...original}=e.original.camp.choices[i];return !equal(rest,original);})))throw Error('모닥불 점수/선택 효과 변경 불가');}
  for(const n of d.notes)if(!['frame','scene','transition','world','character','all'].includes(n.scope)||!text(n.text)||!n.text.trim()||!object(n.target)||!object(n.base))throw Error('잘못된 수정 지시: '+n.id);
  return clone(d);
}

// Match identical rows before assigning changed rows, so reordering and inserting
// a beat do not move existing review notes to a different line.
export function replaceVNContent(entry,content,beatKey,makeId){
  const next=clone(entry);
  if(beatKey!=null){
    const row=next.frames.find(x=>x.key===beatKey);
    if(!row||content.frames.length!==1)throw Error('현재 컷 한 개만 입력하세요.');
    row.frame=clone(content.frames[0]);
    return next;
  }
  if(next.camp&&next.frames.length!==content.frames.length)throw Error('모닥불은 컷 수 변경 불가');
  if(Object.hasOwn(content,'camp'))next.camp=clone(content.camp);
  if(content.bgm!==undefined)next.bgm=content.bgm;
  const unused=new Set(next.frames);
  const matches=content.frames.map((frame,i)=>{
    const same=x=>unused.has(x)&&equal(x.frame,frame);
    const row=same(next.frames[i])?next.frames[i]:next.frames.find(same);
    unused.delete(row);
    return row;
  });
  next.frames=content.frames.map((frame,i)=>{
    const row=matches[i]??(unused.has(next.frames[i])?next.frames[i]:unused.values().next().value);
    unused.delete(row);
    return {key:row?.key??'n'+makeId(),frame:clone(frame)};
  });
  return next;
}

// The campaign uses global L numbers. A lower bound is not a guaranteed occurrence.
export function batchRows(rows,entryFor,worldOf){
  return rows.map((r,i)=>{
    const cs=conjunction(r.def.data.condition);
    const metric=(kind,op)=>cs.find(x=>x.kind==='compare'&&x.metric.kind===kind&&x.op===op)?.value;
    const L=r.L??metric('max-cleared-level','gte')??null;
    const endL=metric('max-cleared-level','lte')??L;
    const cast=new Set(r.character?[r.character]:[]);
    const content=preview(r.def,entryFor(r.id));
    for(const f of content.frames){
      if(f.who!=='narr')cast.add(f.who);
      for(const a of f.visual?.actors??[])cast.add(a.who);
    }
    const C=metric('trigger-cycle','eq')??([TOWN_VISIT,SORTIE_PREP,ENDLESS_PREP].includes(metric('trigger-event','eq'))||c02Join(cs)?2:1);
    const region=L=>!L?null:C===2?(c02RegionAt(L)?.index??-1)+1:worldOf(L)+1;
    return {id:r.id,order:i+1,group:r.group,C,
      P:region(L),L,endL,endP:region(endL),
      variable:r.group!=='main',cast:[...cast],content};
  });
}
export function selectBatch(items,{groups=[],characters=[],from={},to={},unplaced=false}={}){
  for(const k of ['C','P','L'])if((from[k]??0)>(to[k]??Infinity))throw Error(k+' 시작이 종료보다 큽니다.');
  return items.filter(r=>{
    if(groups.length&&!groups.includes(r.group))return false;
    if(characters.length&&!characters.some(x=>r.cast.includes(x)))return false;
    return ['C','P','L'].every(k=>{
      if(from[k]==null&&to[k]==null)return true;
      if(r[k]==null)return unplaced;
      return (r['end'+k]??r[k])>=(from[k]??0)&&r[k]<=(to[k]??Infinity);
    });
  });
}
// Change detector for AI round trips. The full scene is compared again on application.
const revision=content=>{
  let v=2166136261;
  for(const ch of canonical(content))v=Math.imul(v^ch.codePointAt(0),16777619);
  return (v>>>0).toString(16);
};
export function batchDocument(items){
  return {format:'vn-scenes-v1',scenes:items.map(({content,...meta})=>({...meta,revision:revision(content),...(content.bgm?{bgm:content.bgm}:{}),frames:content.frames,...(content.camp?{camp:content.camp}:{})}))};
}
export function importBatch(doc,items,draft,entry,parse,makeId){
  if(doc?.format!=='vn-scenes-v1'||!Array.isArray(doc.scenes)||!doc.scenes.length)throw Error('vn-scenes-v1 형식의 scenes 배열이 필요합니다.');
  const byId=new Map(items.map(r=>[r.id,r])),seen=new Set(),updates=new Map();
  for(const scene of doc.scenes){
    const id=scene?.id,r=byId.get(id);
    if(!r||seen.has(id))throw Error('미등록 또는 중복 ID · '+id);
    seen.add(id);
    if(scene.revision!==revision(r.content))throw Error('내보낸 뒤 변경된 장면 · '+id);
    const {order,group,C,P,L,endL,endP,variable,cast,revision:rev,id:key,...source}=scene;
    try{
      const content=parse(JSON.stringify(source));
      if(equal(content.frames,r.content.frames)&&equal(content.camp??r.content.camp,r.content.camp)&&(content.bgm===undefined||(content.bgm??null)===(r.content.bgm??null)))continue;
      const next=replaceVNContent(entry(id),content,null,makeId);
      updates.set(id,next);
    }catch(e){throw Error(id+' · '+e.message);}
  }
  return {ids:[...updates.keys()],candidate:validateDraft({...draft,entries:[...draft.entries.filter(e=>!updates.has(e.id)),...updates.values()]})};
}
