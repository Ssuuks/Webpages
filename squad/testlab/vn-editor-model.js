// Test Lab only. Product definitions are immutable; drafts are review payloads.
export const DRAFT_KEY='numbers-squad:testlab:vn-review:v1';
export const clone=x=>JSON.parse(JSON.stringify(x));
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
export const equal=(a,b)=>canonical(a)===canonical(b);
const conjunction=c=>c?.kind==='all'?c.children.flatMap(conjunction):c?[c]:[];
export function timeline(defs,mates,{lastLevel,raidAt,worldOf}){
  const roster=new Map(mates.map(x=>[x.id,x.data]));
  const order=['main','conditional','bond','daily','camp','other'];
  return defs.map((def,index)=>{
    const d=def.data,cs=conjunction(d.condition);
    const metric=(kind,op)=>cs.find(x=>x.kind==='compare'&&x.metric.kind===kind&&x.op===op)?.value;
    const event=metric('trigger-event','eq');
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
      }else if(type==='join'){
        group='conditional';label=mate?.joinKind==='stars'?'누적 별 '+mate.joinAt+'개 · 합류 조건':'합류 이벤트 · '+who;
      }else if(['bond','daily','camp'].includes(type)){
        group=type;label=(mate?.name||who||'')+' · '+({bond:'인연 '+step,daily:'일상',camp:'모닥불 '+(Number(step)+1)}[type]);
      }else{group='conditional';label='이벤트 · '+event;}
    }else if(d.trigger==='after'||d.trigger==='card'||d.trigger==='first'||d.trigger==='ending'){
      group='conditional';L=chief?raidAt[0]:level??clear??min??null;
      label=chief?'첫 방어 안전 귀환 (L'+L+' 이후)':L!=null?'L'+L+(max!=null?'~'+max:' 이후')+' · 조건부':'발생 시점 가변';
    }
    const world=L!=null&&L>=1&&L<=lastLevel?worldOf(L)+1:null;
    return {id:def.id,def,index,group,L,phase,world,label,character,event};
  }).sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group)||(a.L??Infinity)-(b.L??Infinity)||a.phase-b.phase||
    (a.character||'').localeCompare(b.character||'')||a.def.data.priority-b.def.data.priority||a.index-b.index);
}
export const emptyDraft=()=>({schema:1,entries:[],notes:[]});
export const baseFrames=def=>def.data.frames.map((frame,i)=>({key:'b'+i,frame:clone(frame)}));
export function newEntry(def,base){
  return {id:def.id,source:def.source,base:clone(base),original:clone(def.data),frames:baseFrames(def),camp:clone(def.data.camp??null)};
}
export function changed(e){return !equal(e.original.frames,e.frames.map(x=>x.frame))||!equal(e.original.camp??null,e.camp);}
export function status(e,def){
  if(!def)return 'missing';
  if(equal(e.original,def.data))return 'pending';
  const proposed={...e.original,frames:e.frames.map(x=>x.frame)};
  if(e.camp===null)delete proposed.camp;else proposed.camp=e.camp;
  return changed(e)&&equal(proposed,def.data)?'reflected':'conflict';
}
export function preview(def,entry){
  return entry&&status(entry,def)==='pending'?{frames:entry.frames.map(x=>clone(x.frame)),camp:clone(entry.camp)}:{frames:clone(def.data.frames),camp:clone(def.data.camp??null)};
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
export function validateDraft(d){
  if(!object(d)||d.schema!==1||!Array.isArray(d.entries)||!Array.isArray(d.notes))throw Error('지원하지 않는 검수 데이터');
  for(const kind of ['entries','notes']){
    if(new Set(d[kind].map(x=>x?.id)).size!==d[kind].length)throw Error('중복 ID');
    if(d[kind].some(x=>!object(x)||!text(x.id)||!x.id))throw Error('잘못된 ID');
  }
  for(const e of d.entries){
    if(!e.id.startsWith('narrative-scene:')||!text(e.source)||!object(e.base)||!object(e.original)||!Array.isArray(e.original.frames)||!Array.isArray(e.frames)||!e.frames.length||
      new Set(e.frames.map(x=>x?.key)).size!==e.frames.length||
      e.frames.some(x=>!object(x)||!text(x.key)||!object(x.frame)||!text(x.frame.who)||!text(x.frame.text)||
        (x.frame.visual!=null&&(!object(x.frame.visual)||x.frame.visual.actors!=null&&(!Array.isArray(x.frame.visual.actors)||x.frame.visual.actors.length>2||x.frame.visual.actors.some(a=>!object(a)||!text(a.who)||!text(a.art)||!['left','center','right'].includes(a.slot))))))||
      (e.camp!==null&&(!object(e.camp)||!Array.isArray(e.camp.choices)||e.camp.choices.length!==2||e.camp.choices.some(x=>!object(x)||!text(x.choice)||x.reply!=null&&!text(x.reply)))))throw Error('잘못된 장면 변경사항: '+e.id);
  }
  for(const n of d.notes)if(!['frame','scene','transition','world','character','all'].includes(n.scope)||!text(n.text)||!n.text.trim()||!object(n.target)||!object(n.base))throw Error('잘못된 수정 지시: '+n.id);
  return clone(d);
}
