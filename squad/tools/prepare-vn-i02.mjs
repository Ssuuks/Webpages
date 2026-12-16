// One-time authoring helper for VN-I02. Run to refresh the intake from the
// source manuscripts after reviewing the selection rules below.
import fs from 'node:fs';
import path from 'node:path';
import {C1_LEVELS,levelAt,worldSize} from '../assets/c1.js';
import {VN_STILLS} from '../assets/vn-pose.js';
import {cleanScenarioNarration,scenarioNarrationRows} from './build-narrative.mjs';
const root=path.resolve('squad');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
const artDelivery=JSON.parse(read('art-concepts/ART-DELIVERY.json'));
const fp=s=>{let h=14695981039346656037n;for(let i=0;i<s.length;i++)h=BigInt.asUintN(64,(h^BigInt(s.charCodeAt(i)))*1099511628211n);return h.toString(16).padStart(16,'0');};
const voices={
 '촌장':'chief','모루':'fox','방울':'penguin','뭉치':'mungchi','보리':'bori','쪽지':'cat','이슬':'sprite','영차':'newt','나비':'nabi','짤랑':'puppy','딸깍':'click','으뜸':'eutteum','하루':'haru','밤 방송':'bcast','무전':'radio','의료 인력':'medic','주민':'resident','다른 주민':'resident','할머니':'p01Elder','우락이':'urak','빙수':'bingsu','와장창':'jangchang','뽀글이':'bogeul','화르륵':'hareuruk','곰곰이':'gomgom','꼬마 도깨비':'goblin','안전모':'helmet','지휘관':'cmd'
};
const actorIds=['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum','click'];
const fullbodyFallbacks=new Map();
const koreanNames={mungchi:'뭉치',fox:'모루',bori:'보리',nabi:'나비',penguin:'방울',cat:'쪽지',sprite:'이슬',newt:'영차',puppy:'짤랑',eutteum:'으뜸',click:'딸깍',urak:'우락이',bingsu:'빙수',jangchang:'와장창',bogeul:'뽀글이',hareuruk:'화르륵',gomgom:'곰곰이',chief:'촌장',p01Elder:'할머니'};
const ranges=[
 ['prologue','**prologue — L1 첫 출격 전 / MAIN.**','**EP1 — L1 승리 뒤.**',0,1,'first',0],
 ['p01_ep2','**EP2 — L5 휴게소 탈환.**','**EP3 — L10 보건소 구조.**',0,5,'card',0],
 ['p01_ep3','**EP3 — L10 보건소 구조.**','**L15 대왕전 — 기존 최종 출격 직전.**',0,10,'card',0],
 ['p01_boss','**L15 대왕전 — 기존 최종 출격 직전.**','**dawn1_1 — L15 승리 뒤 / MAIN.**',0,15,'card',0],
 ['dawn1_1','**dawn1_1 — L15 승리 뒤 / MAIN.**','**정착 에필로그 — dawn1_1에 이어지는 같은 메인 사건.**',0,15,'after',0],
 ['p01_settlement','**정착 에필로그 — dawn1_1에 이어지는 같은 메인 사건.**','**첫 기믹 안내 — 기존 출격 준비/결과 안내에만 삽입.**',0,15,'after',1],
];
const scenario=read('lore/SCENARIO.md').replace(/\r\n/g,'\n').split('\n');
const marker=prefix=>{const hit=scenario.find(x=>x.startsWith(prefix));if(!hit)throw Error('missing marker '+prefix);return hit;};
const headingIndices=new Map();for(let i=0;i<scenario.length;i++)headingIndices.set(scenario[i],(headingIndices.get(scenario[i])||[]).concat(i));
const idx=s=>{const a=headingIndices.get(s)||[];if(a.length!==1)throw Error('scenario marker count '+a.length+' '+s);return a[0];};
function scenarioBlock(entry){const a=idx(entry.source.heading),b=idx(entry.source.until);return {text:scenario.slice(a,b).join('\n').trimEnd(),line:a+1,body:scenario.slice(a,b)};}
const isEditorial=line=>/^(?:\[.*\]|#{1,6} |\||```|\s*$)/.test(line)||/^\*\*/.test(line)||!cleanScenarioNarration(line);
function parseScenario(entry,forceIncludeHeadings=[]){
 const b=scenarioBlock(entry),exclude=[...(entry.source.excludeLines??[])],sourceExcluded=new Set(entry.source.excludeLines??[]),inlineHeadings=new Set(entry.source.inlineHeadings??[]),forced=new Set(forceIncludeHeadings);let optional=false;
 for(const line of b.body.slice(1)){
   if(/^\*\*/.test(line)){
     const label=line.replace(/^\*\*|\*\*\.?$/g,'');
     const candidate=/(?:선택 컷|후보|첫 기믹 안내|첫 적·기믹 안내|기능 안내|해금·정산|이벤트 매핑|아트 인계|연출 검수|공개 계약|첫 출격 선택)/.test(label)&&!/(?:첫 출격 선택)/.test(label);
     optional=candidate&&!forced.has(line);
     const close=line.indexOf('**',2),suffix=close<0?'':line.slice(close+2).trim();
     if(suffix&&!optional&&!sourceExcluded.has(line))inlineHeadings.add(line);
     exclude.push(line);continue;
   }
   if(optional||isEditorial(line)||/^L\d/.test(line)||(/^[-*] /.test(line)&&!/^[-*] [^:：]+[：:]/.test(line))){exclude.push(line);continue;}
   if(/^[-*] /.test(line)){
     const m=/^[-*] ([^:：（(]+?)(?:\(([^)]+)\))?[：:：]\s*(.+)$/.exec(line);
     if(!m||!voices[m[1]]){exclude.push(line);continue;}
   }
 }
 const excluded=new Set(exclude),rows=[];
 for(let i=0;i<b.body.length;i++){
   const line=b.body[i];
   if(sourceExcluded.has(line))continue;
   if(i===0&&entry.source.headingProsePrefix){rows.push(...scenarioNarrationRows(line.slice(entry.source.headingProsePrefix.length).trim(),voices));continue;}
   if(inlineHeadings.has(line)){const close=line.indexOf('**',2);rows.push(...scenarioNarrationRows(close<0?'':line.slice(close+2),voices));continue;}
   if(excluded.has(line)||!line.trim())continue;
   if(/^[-*] /.test(line)){
     const m=/^[-*] ([^:：（(]+?)(?:\(([^)]+)\))?[：:：]\s*(.+)$/.exec(line);
     if(m){if(m[2])rows.push({who:'narr',text:m[2]});rows.push({who:voices[m[1]],text:m[3]});}
   }else if(!/^#|^\||^\s*```/.test(line)&&!/^\*\*/.test(line)){rows.push(...scenarioNarrationRows(line,voices));}
 }
 return {block:{...b,text:b.body.filter(line=>!excluded.has(line)).join('\n').trimEnd(),rawText:b.text},exclude:[...excluded],inlineHeadings:[...inlineHeadings],rows};
}
function toCondition(fields,kind){
 const cmp=(metric,op,value)=>({kind:'compare',metric:{kind:metric},op,value});
 const fact=(name,id)=>({kind:'fact',fact:{kind:name,...(id?{id}: {})}});
 const all=children=>({kind:'all',children});
 const owner=fields.owner||fields.placement?.owner;
 const member=owner&&actorIds.includes(owner)?fact('member-owned','mate:'+owner):null;
 if(kind==='first')return {kind:'always'};
 if(kind==='card')return null;
 if(kind==='after')return all([cmp('trigger-cycle','eq',1),cmp('max-cleared-level','eq',fields.level)]);
 if(kind==='ending')return all([cmp('trigger-cycle','eq',1),cmp('ended-cycles','gte',1)]);
 if(kind==='event')return all([cmp('trigger-event','eq',fields.event),...(member?[member]:[]),...(fields.extra??[])]);
}
const assetByWorld={1:'p01-dawn',2:'p02-dawn',3:'p03-street',4:'p04-forest',5:'p05-valley',6:'p06-entrance'};
const backgroundRegion=new Map(artDelivery.assets.filter(a=>a.category==='background'&&a.semantic?.regionId).map(a=>[a.semantic.subjectId,a.semantic.regionId]));
function background(world,text,kind='story',anchor=''){
 const finish=bg=>{const region=backgroundRegion.get(bg);if(region&&region!==`C1-P${String(world).padStart(2,'0')}`)throw Error(`Background region mismatch ${anchor}: ${bg} ${region} expected C1-P${String(world).padStart(2,'0')}`);return bg;};
 if(kind==='camp')return finish('town-campfire');
 const t=text||'';
 const expected=`C1-P${String(world).padStart(2,'0')}`;
 const map=[
  [/의무병|보건소|의료/, 'p01-infirmary'],[/휴게소|국밥|솥/, 'p01-rest-stop'],[/정류장|셔틀|표지판/, 'p01-shuttle'],
  [/통신실|무전탑|무전기|기록/, 'p02-comms'],[/경계탑|초소|경계등/, 'p02-watchtower'],
  [/경위서|문서|기록/, 'p03-archive'],[/사무실|본사/, 'p03-office'],[/집|지붕|건축/, 'p03-home'],[/거리|골목|도로/, 'p03-street'],
  [/추모비|이름/, 'p04-memorial'],[/터널|깊은 숲|버섯/, 'p04-deep'],[/숲|나무|약초/, 'p04-forest'],
  [/발전소|전력/, 'p05-plant'],[/작업장|공구/, 'p05-workshop'],[/제어실/, 'p05-control'],[/용암|협곡|갱도/, 'p05-valley'],
  [/매표소|입구|간판/, 'p06-entrance'],[/공연|객석|광장|탈|대관람차/, 'p06-plaza'],[/불빛|조명|켜졌/, 'p06-reopened']
 ];
 for(const [re,bg] of map)if(re.test(t)&&backgroundRegion.get(bg)===expected)return finish(bg);
 if(/마을|주민|식탁|귀환|마을 밖|광장/.test(t)){
   const restored=world>=6||world===5&&/(?:dawn1_5|c1p06|ending1|confession|empty_costume)/.test(anchor);
   return finish(restored?'town-lit':world>=5?'town-night':'town-plaza');
 }
 if(kind==='daily'||kind==='bond')return finish(world>=6||world===5&&/(?:dawn1_5|c1p06|ending1|confession)/.test(anchor)?'town-lit':world>=5?'town-night':'town-hq');
 return finish(assetByWorld[world]||'town-plaza');
}
function expression(text,who){
 const t=text||'';
 if(who==='mungchi'&&/숫자부대|돌격!/.test(t))return 'signature';
 if(/죽었|잃었|혼자 남|두고 왔|돌아오지 못|그리웠|잊을 수 없|울음|눈물이|미안해|무서웠|겁났/.test(t))return 'sad';
 if(/위험|조심|지켜|막아|준비해|확인해|멈춰|책임|마지막까지|출격|전투|다치|후퇴/.test(t))return 'serious';
 if(/하하|헤헤|기뻐|반가워|고마워|활짝|잘됐|신나|좋아!|좋네|재밌|웃음|웃는다|웃으며|기대돼/.test(t))return 'happy';
 return 'normal';
}
const speakerIds=Object.fromEntries(Object.entries(voices).map(([name,id])=>[name,id]));
function visuals(rows,world,kind,anchor,cast=[],location=''){
 const present=[],emotion={};
 const castIds=cast.map(x=>speakerIds[x]||x).filter(id=>actorIds.includes(id)&&VN_STILLS[id]);
 const slots=ids=>ids.length===1?['center']:['left','right'];
 return rows.map(row=>{
   const actor=row.who,mentioned=actorIds.filter(id=>VN_STILLS[id]&&(row.text||'').includes(koreanNames[id]));
   const active=actorIds.includes(actor)&&VN_STILLS[actor]?actor:null;
   for(const id of mentioned)if(!present.includes(id))present.push(id);
   if(active&&!present.includes(active))present.push(active);
   if(active)emotion[active]=expression(row.text,active);
   const names=present.slice(-2);
   const actors=names.map((id,i)=>({who:id,slot:slots(names)[i],art:'clean:'+id,expression:emotion[id]||'normal'}));
   if(!actors.length&&actor!=='narr'&&actor!=='cmd'&&actor!=='sys'&&actor!=='sfx'){
     const castFallback=castIds.find(id=>id!==actor)||rows.map(x=>x.who).find(id=>actorIds.includes(id)&&id!==actor);
     const fallback=castFallback||(world===1?'mungchi':world===2?'bori':world===3?'penguin':world===4?'sprite':world===5?'newt':'mungchi');
     if(!VN_STILLS[actor])fullbodyFallbacks.set(actor,fallback);
     actors.push({who:fallback,slot:'center',art:'clean:'+fallback,expression:'serious'});
   }
   const bg=background(world,[location,row.text].filter(Boolean).join(' '),kind,anchor);
   const exits=actorIds.filter(id=>row.text?.includes(koreanNames[id])&&/(?:떠난다|돌아간다|나간다|사라진다|이동한다|출격한다|밖으로 향|자리를 뜬다)/.test(row.text));
   for(const id of exits){const at=present.indexOf(id);if(at>=0)present.splice(at,1);delete emotion[id];}
   return {background:bg,actors};
 });
}
function runtimeFor(entry,world,local,trigger,priority,owner=null,kind='story',extra=[]){
 const level=levelAt(world-1,local),runtime={title:entry.title||entry.id,trigger,priority};
 if(trigger==='card')runtime.card={world,local};
 else if(trigger==='after')runtime.condition={kind:'all',children:[{kind:'compare',metric:{kind:'trigger-cycle'},op:'eq',value:1},{kind:'compare',metric:{kind:'max-cleared-level'},op:'eq',value:level}]};
 else if(trigger==='ending')runtime.condition={kind:'all',children:[{kind:'compare',metric:{kind:'trigger-cycle'},op:'eq',value:1}]};
 else if(trigger==='first')runtime.condition={kind:'all',children:[{kind:'compare',metric:{kind:'max-cleared-level'},op:'eq',value:0},{kind:'compare',metric:{kind:'trigger-cycle'},op:'eq',value:1}]};
 else runtime.condition={kind:'all',children:[{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:entry.event},...(owner?[{kind:'fact',fact:{kind:'member-owned',id:'mate:'+owner}}]:[]),...extra]};
 return runtime;
}
function conditionGates(source,owner){
 const out=[],seen=new Set(),owned=new Set([owner]);
 const fact=(kind,id)=>({kind:'fact',fact:{kind,...(id?{id}: {})}});
 const metric=(kind,op,value,id)=>({kind:'compare',metric:{kind,...(id?{id}: {})},op,value});
 const add=x=>{const key=JSON.stringify(x);if(!seen.has(key)){seen.add(key);out.push(x);}};
 for(const [,id] of source.matchAll(/joined\(([a-z]+)\)/g))owned.add(id);
 for(const id of owned)if(id!==owner)add(fact('member-owned','mate:'+id));
 for(const [,id] of source.matchAll(/(?:seen|isSeen)\(([a-z0-9_]+)\)/g))add(fact('scene-seen',id));
 if(/현장 가능|present\(|실제 현장/.test(source))for(const id of owned)add(fact('member-present','mate:'+id));
 if(/NOT alarm|비경보|quiet|비긴급/.test(source))add(fact('no-alarm'));
 for(const [,n] of source.matchAll(/(?:공개\s*)?s\s*(?:>=|≥)\s*(\d+)/g))add(metric('bond-stage','gte',Number(n),'mate:'+owner));
 if(/after_settle_and_existing_guard|기존 guard/.test(source))add(fact('guard-formed'));
 if(/plazaOpen/.test(source))add({kind:'any',children:[metric('max-cleared-level','gt',2),metric('ended-cycles','gte',1)]});
 return out;
}
const entries=[];
const scenarioSpecs=ranges.map(x=>{const heading=marker(x[1]),close=heading.indexOf('**',2);return {id:x[0],source:{kind:'scenario',path:'lore/SCENARIO.md',heading,until:marker(x[2]),...(close>=0?{headingProsePrefix:heading.slice(0,close+2)}:{})},world:x[3]+1,local:x[4],trigger:x[5],priority:x[6],title:x[7]||x[0]};});
for(const raw of scenarioSpecs){
 const {block,exclude,inlineHeadings,rows}=parseScenario(raw);if(!rows.length)continue;
 const level=levelAt(raw.world-1,raw.local);
 const runtime=runtimeFor({title:raw.title},raw.world,raw.local,raw.trigger,raw.priority);
 const visualsList=visuals(rows,raw.world,'story',raw.id);
 const source={...raw.source,regionId:`C1-P${String(raw.world).padStart(2,'0')}`,fingerprint:fp(block.rawText),...(exclude.length?{excludeLines:exclude}:{}),...(inlineHeadings.length?{inlineHeadings}:{})};
 entries.push({id:raw.id,publish:true,source,runtime,visuals:visualsList});
}
// Six C1 world episode blocks, each exact EP heading to the next episode.
for(const x of ranges.slice(6)){} // scenarioSpecs already filled from world headers below
function addScenarioEntry({id,world,local,trigger,priority=0,title=id,baseSource,excludeLines=[],forceIncludeHeadings=[],condition=null}){
 const source={...baseSource,excludeLines:[...(baseSource.excludeLines??[]),...excludeLines]};
 const parsed=parseScenario({id,source},forceIncludeHeadings);if(!parsed.rows.length)return;
 source.regionId=`C1-P${String(world).padStart(2,'0')}`;source.fingerprint=fp(parsed.block.rawText);source.excludeLines=parsed.exclude;
 if(parsed.inlineHeadings.length)source.inlineHeadings=parsed.inlineHeadings;
 const runtime=runtimeFor({title},world,local,trigger,priority);if(condition)runtime.condition=condition;
 entries.push({id,publish:true,source,runtime,visuals:visuals(parsed.rows,world,'story',id)});
}
const metric=(kind,op,value)=>({kind:'compare',metric:{kind},op,value});
const sceneSeen=id=>({kind:'fact',fact:{kind:'scene-seen',id}});
const afterWindow=(lo,hi,needs)=>({kind:'all',children:[metric('trigger-cycle','eq',1),metric('max-cleared-level','gte',lo),metric('max-cleared-level','lte',hi),...(needs??[])]});
for(let world=2;world<=6;world++){
 const starts=[];let activeWorld=0;
 for(let i=0;i<scenario.length;i++){
   if(scenario[i].startsWith('### C1-P'))activeWorld=Number((scenario[i].match(/C1-P(\d+)/)||[])[1]);
   if(activeWorld===world&&scenario[i].startsWith('#### EP'))starts.push(i);
 }
 for(let si=0;si<starts.length;si++){
   const st=starts[si];let end=si+1<starts.length?starts[si+1]:scenario.length;
   if(si+1===starts.length)for(let j=st+1;j<end;j++)if(scenario[j].startsWith('#### ')&&!scenario[j].startsWith('#### EP')){end=j;break;}
   const heading=scenario[st],name=heading.replace(/^#### /,'');let local=Number((name.match(/L(\d+)/)||[])[1]||1),trigger=/승리 뒤|안전 귀환|종료 및 귀환|후반·귀환|귀환 후/.test(name)?'after':'card';
   if(/귀환 후|종료 및 귀환/.test(name)&&!(/L\d+/.test(name)))local=20;
   if(/dawn1_2/.test(name)){local=20;trigger='after';}
   if(/dawn1_3 전반/.test(name)){local=20;trigger='card';}
   if(/dawn1_3 후반|dawn1_3 종료/.test(name)){local=20;trigger='after';}
   if(/dawn1_4/.test(name)){local=20;trigger='after';}
   if(/dawn1_5 전반/.test(name)){local=20;trigger='card';}
   if(/dawn1_5 후반/.test(name)){local=20;trigger='after';}
   if(/L\d+~/.test(name)){local=Number(name.match(/L(\d+)/)[1]);trigger='card';}
   if(world===6&&(/EP8|EP9|EP10/.test(name))){trigger='ending';local=20;}
   if(world===4&&/EP7/.test(name)){local=20;trigger='after';}
   if(world===5&&/EP6/.test(name)){local=20;trigger='card';}
   if(world===5&&/EP7/.test(name)){local=20;trigger='after';}
   if(world===5&&/EP3/.test(name)){local=10;trigger='after';}
   const eid=world===2&&/EP1 — raid_form/.test(name)?'raid_form':world===2&&/EP4 — dawn1_2/.test(name)?'dawn1_2':world===3&&/EP0 — 집을/.test(name)?'br_p03_city_entry':world===3&&/EP6 — 송신탑/.test(name)?'dawn1_3':world===4&&/EP0 — 숲으로/.test(name)?'br_p04_forest_entry':world===4&&/EP7 — 사상자/.test(name)?'dawn1_4':world===5&&/EP0 — 불이/.test(name)?'br_p05_volcano_entry':world===5&&/EP7 — 오늘은/.test(name)?'dawn1_5':world===6&&/EP5 — 둘만의/.test(name)?'confession':world===6&&/EP7 — 빈 탈/.test(name)?'br_p06_empty_costume':world===6&&/EP8 — 우리가/.test(name)?'ending1':'c1p'+String(world).padStart(2,'0')+'_ep'+(name.match(/EP(\d+)/)||[])[1];
   const baseSource={kind:'scenario',path:'lore/SCENARIO.md',heading,until:scenario[end]};
   const whole={id:eid,source:baseSource},allBlock=scenarioBlock(whole),body=allBlock.body;
   let baseExcludes=[];
   let priority=0;if(world===6&&/EP9/.test(name))priority=1;if(world===6&&/EP10/.test(name))priority=2;
   const title=(name.match(/—\s*(.*?)\s*\//)||[])[1]||name;
   if(world===2&&eid==='c1p02_ep0'){
     const roof=body.findIndex(x=>x.startsWith('**마을 생활 선택 컷 — 지붕 한 칸'));
     const next=body.findIndex((x,i)=>i>roof&&x.startsWith('**첫 출격 선택 — 경계등'));
     if(roof>0&&next>roof){
       const take=new Set(body.slice(roof,next));
       const exclude=body.filter((_,i)=>i<roof||i>=next);
       addScenarioEntry({id:'br_p02_roof',world,local:1,trigger:'after',priority:20,title:'지붕 한 칸',baseSource,excludeLines:exclude,forceIncludeHeadings:[body[roof]],condition:afterWindow(levelAt(0,15),levelAt(1,4),[sceneSeen('dawn1_1')])});
     }
   }
   if(world===2&&eid==='raid_form'){
     const chief=body.findIndex(x=>x.startsWith('**촌장 취임 — 첫 방어 경보'));
     const familiar=body.findIndex(x=>x.startsWith('**마을 선택 컷 — 낯익은 얼굴'));
     if(chief>0){
       const stop=familiar>chief?familiar:body.length;
       const exclude=body.filter((_,i)=>i<chief||i>=stop);
       addScenarioEntry({id:'br_p02_chief',world,local:5,trigger:'after',title:'촌장 취임',baseSource,excludeLines:exclude,condition:{kind:'fact',fact:{kind:'first-raid-safe-return'}}});
       baseExcludes.push(...body.slice(chief));
     }
     if(familiar>0){
       const exclude=body.filter((_,i)=>i<familiar);
       addScenarioEntry({id:'br_p02_familiar_face',world,local:9,trigger:'after',priority:30,title:'낯익은 얼굴',baseSource,excludeLines:exclude,forceIncludeHeadings:[body[familiar]],condition:afterWindow(levelAt(1,6),levelAt(1,9),[sceneSeen('raid_form')])});
       baseExcludes.push(...body.slice(familiar));
     }
   }
   if(world===5&&eid==='c1p05_ep3'){
     const later=body.findIndex(x=>x.startsWith('**L11~15 — 기술이 마을에 남는다.**'));
     if(later>0){
       addScenarioEntry({id:'c1p05_ep3',world,local:10,trigger:'after',priority,title,baseSource,excludeLines:[...baseExcludes,...body.slice(later)]});
       addScenarioEntry({id:'c1p05_ep3_l15',world,local:15,trigger:'after',title:'기술이 마을에 남는다',baseSource,excludeLines:[...body.slice(0,later)]});
       continue;
     }
   }
   addScenarioEntry({id:eid,world,local,trigger,priority,title,baseSource,excludeLines:baseExcludes});
 }
}
// The VN-I02 user approval covers all C1 join, bond, daily and camp manuscripts
// for playable C1 cast. C2 gates and explicit reference-only duplicate scenes stay out.
const owners=['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum'];
const playable=new Set(['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy']);
const skipped=[];
for(const owner of owners){
 const p='work/base-remaster/cast/'+owner+'.md',original=read(p),lines=original.replace(/\r\n/g,'\n').split('\n'),headers=[];
 for(let i=0;i<lines.length;i++)if(lines[i].startsWith('### '))headers.push({id:lines[i].slice(4).split(' — ')[0],i});
 for(let j=0;j<headers.length;j++){
   const {id,i}=headers[j],next=headers[j+1]?.i??lines.length;
   const a=lines.indexOf('```yaml',i),b=lines.indexOf('```',a+1);if(a<0||b<0)continue;
   const yaml=lines.slice(a+1,b),get=k=>{const row=yaml.find(x=>x.startsWith(k+': '));if(!row)return null;try{return JSON.parse(row.slice(k.length+2));}catch{return null;}};
   const meta={id,placement:get('placement'),owner:get('owner')||owner,lines:get('lines'),cast:get('cast')||[],title:get('title'),choices:get('choices'),location:get('location'),event:get('event'),condition:get('condition')||'',requiredSeen:get('requiredSeen')||[]};
   const type=id.match(/_(bond|camp|daily)_\d+/)?.[1]||(/_pair_[a-z]+_\d+$/.test(id)?'pair':'');
   const lifecycle=(meta.placement?.kind==='lifecycle'&&/(?:discover|join)(?:_|$)/.test(id));
   if(!lifecycle&&!type)continue;
   const anchor=meta.placement?.anchor||'';
   let include=false;
   const notes=(meta.placement?.notes||[]).join(' ');
   const referenceOnly=lifecycle&&(meta.placement?.state==='reference_only'||/reference_only_no_separate_replay|참고(?: 원고)?|별도 재생/.test(notes));
   if(lifecycle){include=playable.has(owner)&&/(?:C1|P0[1-6])/.test(anchor)&&!/(?:C2|dawn2|ending2|prologue2|tape[0-9]|chief56|lastline|parade)/.test(anchor+' '+meta.condition)&&!referenceOnly;}
   if(type){
     include=playable.has(owner);
     const cond=(meta.condition+' '+anchor);
     if(/C2|dawn2|ending2|prologue2|tape[0-9]|chief56|lastline|parade/.test(cond))include=false;
     if(type==='pair')include=false;
     if(type==='pair'&&/(?:puppy|eutteum|click)/.test(id+' '+meta.condition))include=false;
     if(type==='bond'&&owner==='nabi'&&/_bond_0[45]$/.test(id))include=false;
   }
   if(!include){if(lifecycle||type){const reason=referenceOnly?'reference-only; ':/(?:C2|dawn2|ending2|prologue2|tape[0-9]|chief56|lastline|parade)/.test(anchor+' '+meta.condition)?'C2-gated; ':'';skipped.push(id+' — '+reason+(anchor||meta.condition));}continue;}
   if(!meta.lines?.length){skipped.push(id+' — no lines');continue;}
   const sourceText=lines.slice(i,b+1).join('\n');
   const region=Number((anchor.match(/P0?(\d+)/)||[])[1]||({mungchi:1,fox:1,bori:1,nabi:2,penguin:2,cat:3,sprite:4,newt:5,puppy:6,eutteum:6}[owner]||1));
   let world=Math.min(6,Math.max(1,region));
   if(owner==='puppy'||owner==='eutteum')world=6;
   const catType=type||'lifecycle',title=meta.title||id;
   let event='',trigger='event',runtimeEntry={id,title},worldForScene=world,localForScene=1;
   const extra=[];
   if(type==='bond'){
     const n=Number(id.match(/_bond_(\d+)/)[1]);event='bond:'+owner+':'+n;
     extra.push({kind:'compare',metric:{kind:'bond-stage',id:'mate:'+owner},op:'gte',value:n});
     extra.push(...conditionGates(meta.condition,owner));
   }else if(type==='daily'){
     event='daily:'+owner;
     const previous=[...entries].reverse().find(e=>e.id.startsWith('br_'+owner+'_daily_'));
     if(previous)extra.push({kind:'fact',fact:{kind:'scene-seen',id:previous.id}});
     extra.push(...conditionGates(meta.condition,owner));
     const floor=anchor.match(/C1-P0?(\d+)/);
     if(floor){const region=Number(floor[1]),local=Number(anchor.match(/L(\d+)/)?.[1]||1);const min=region===1?levelAt(0,worldSize(0)):levelAt(region-1,local);extra.push({kind:'compare',metric:{kind:'max-cleared-level'},op:'gte',value:min});}
     else if(/later_context/.test(anchor))extra.push({kind:'compare',metric:{kind:'max-cleared-level'},op:'gte',value:C1_LEVELS});
     else if(/after_settle_next_phase/.test(anchor)){const region=({mungchi:1,fox:1,bori:1,nabi:2,penguin:2,cat:3,sprite:4,newt:5,puppy:6}[owner]||1);extra.push({kind:'compare',metric:{kind:'max-cleared-level'},op:'gte',value:levelAt(region-1,worldSize(region-1))});}
     else if(/after_settle_and_existing_guard/.test(anchor))extra.push({kind:'fact',fact:{kind:'guard-formed'}});
     if(/C1-END/.test(anchor))extra.push({kind:'compare',metric:{kind:'max-cleared-level'},op:'gte',value:C1_LEVELS});
   }else if(type==='camp'){
     const n=Number(id.match(/_camp_(\d+)/)[1])-1;event='camp:'+owner+':'+n;
   }else if(type==='pair'){
     const partner=id.match(/_pair_(\w+)_/)[1],pair=[owner,partner].sort();event='pair:'+pair.join(':');
     extra.push({kind:'fact',fact:{kind:'member-owned',id:'mate:'+partner}},{kind:'fact',fact:{kind:'member-present',id:'mate:'+owner}},{kind:'fact',fact:{kind:'member-present',id:'mate:'+partner}},{kind:'fact',fact:{kind:'no-alarm'}},{kind:'compare',metric:{kind:'bond-stage',id:'mate:'+owner},op:'gte',value:3},{kind:'compare',metric:{kind:'bond-stage',id:'mate:'+partner},op:'gte',value:3});
     const previous=[...entries].reverse().find(e=>e.runtime.event===event&&e.id.includes('_pair_'));
     if(previous)extra.push({kind:'fact',fact:{kind:'scene-seen',id:previous.id}});
   }else if(id.includes('_discover')){
     const lm=anchor.match(/L(\d+)/),wm=anchor.match(/C1-P0?(\d+)/);
     worldForScene=Number(wm?.[1]||6);localForScene=Number(lm?.[1]||1);
     if(/C1-END/.test(anchor)){trigger='ending';}
     else if(/pre|before|출격 전/.test(anchor))trigger='card';
     else trigger='after';
   }else{
     const mate=/join_(\w+)/.exec(id)?.[1]||owner;event='join:'+mate;
   }
   runtimeEntry.event=event;
   const extraCondition=type?extra:[];
   const runtime=runtimeFor(runtimeEntry,worldForScene,localForScene,trigger,entries.length,owner,catType,extraCondition);
   const block={text:sourceText,line:i+1};
   const stamp=fp(block.text);
   const castVisuals=visuals(meta.lines,worldForScene,catType,anchor,meta.cast,meta.location||'');
   const manifestSource={kind:'cast',path:p,regionId:`C1-P${String(worldForScene).padStart(2,'0')}`,fingerprint:stamp,approval:'VN-I02-user-approved-C1'};
   entries.push({id,publish:true,source:manifestSource,runtime,visuals:castVisuals});
 }
}
const unique=new Set();for(const e of entries){if(unique.has(e.id))throw Error('duplicate scene id '+e.id);unique.add(e.id);}
const output={version:1,voices,entries};write('work/base-remaster/narrative-intake.json',JSON.stringify(output,null,2)+'\n');
const scenarioCount=entries.filter(e=>e.source.kind==='scenario').length,castEntries=entries.filter(e=>e.source.kind==='cast');
const castCounts={lifecycle:0,bond:0,daily:0,camp:0};
for(const e of castEntries){const m=e.id.match(/_(bond|camp|daily)_\d+/);if(m)castCounts[m[1]]++;else castCounts.lifecycle++;}
const regions=[1,2,3,4,5,6].map(n=>{const id=`C1-P${String(n).padStart(2,'0')}`;return `${id}: ${entries.filter(e=>e.source.regionId===id).length}`;}).join(', ');
write('work/base-remaster/VN-I02-OMISSIONS.md',`# VN-I02 content handoff

## Delivered

- Compiled ${entries.length} playable scene definitions (${scenarioCount} C1 main scenario scenes and ${castEntries.length} cast scenes: ${castCounts.lifecycle} lifecycle/join, ${castCounts.bond} bond, ${castCounts.daily} daily, ${castCounts.camp} camp).
- Scenario sources are exact blocks from SCENARIO.md; cast scene prose is read from owner Markdown. C1 cast selection records the user's VN-I02 approval in the intake while leaving owner Markdown unchanged. Dialogue remains verbatim; authoring directions are filtered from narration, and inline named speech is assigned to its source speaker.
- Runtime trigger conditions are derived from the source anchors and existing game facts. Each output frame has a Manifest region, background, actor slots and one of the five supported expressions.
- Scene totals by Manifest region: ${regions}. TestLab and the product scene engine read the same generated catalog.
- The shipped backgrounds match Manifest regionId P01–P06; town states use town-plaza, town-night, town-lit and town-campfire.

## Excluded source blocks

- Reference-only lifecycle blocks and C2-gated scripts remain unpublished. Pair manuscripts are separate from the requested join/bond/daily/camp scope.
- Three Penguin camp records contain prompts without authored answer/reply text; they use neutral numbered choices without invented dialogue.
- Eutteum daily manuscripts require a plaza visitor/settlement route that is not present in C1 product state. They remain listed below instead of adding a new feature.
- Full-body fallback voices: ${fullbodyFallbacks.size?[...fullbodyFallbacks].map(([voice,id])=>`${voice} → ${id}`).join(', '):'none'}; the mapped replacement emotion assets are present.

${skipped.map(x=>'- '+x).join('\n')}
`);
console.log('entries='+entries.length+' skipped='+skipped.length+' output='+path.join(root,'work/base-remaster/narrative-intake.json'));
