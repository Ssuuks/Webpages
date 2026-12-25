// Compile approved manuscript selections + explicit staging. No runtime MD parser.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {levelAt,worldSize} from '../assets/c1.js';
import {resolvePoseArt,VN_STANDALONE_CG_ART,VN_STILLS} from '../assets/vn-pose.js';
import {VN_POSE_ART,VN_BOSS_FORM_ART} from '../assets/vn-pose-registry.js';
import {WHO,CAMP_LINES} from '../assets/story.js';
import {compileCatalog} from '../assets/catalog/compile.js';
import {narrativeContracts} from '../assets/catalog/narrative-data.js';
import {walletSchemas,walletDefinitions} from '../assets/catalog/wallet-data.js';
import {rosterSchemas,rosterDefinitions} from '../assets/catalog/roster-data.js';
import {applySlots,readySlots} from './lib/vn-art-slots.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
function fingerprint(s){let h=14695981039346656037n;for(let i=0;i<s.length;i++)h=BigInt.asUintN(64,(h^BigInt(s.charCodeAt(i)))*1099511628211n);return h.toString(16).padStart(16,'0');}
function uniqueIndex(lines,needle){const hits=lines.flatMap((line,i)=>line===needle||line.startsWith(needle+' — ')?[i]:[]);if(hits.length!==1)throw Error('Expected exactly one source marker: '+needle);return hits[0];}
function sourceBlock(raw,entry){const ls=raw.replace(/\r\n/g,'\n').split('\n');const s=entry.source;let start,end;
  if(s.kind==='cast'){start=uniqueIndex(ls,'### '+entry.id);const open=ls.indexOf('```yaml',start+1);if(open<0||ls.slice(start+1,open).some(x=>/^### /.test(x)))throw Error('Missing YAML: '+entry.id);end=ls.indexOf('```',open+1);if(end<0)throw Error('Unclosed YAML: '+entry.id);return {text:ls.slice(start,end+1).join('\n'),line:start+1};}
  if(s.kind!=='scenario')throw Error('Unknown source kind: '+s.kind);
  start=uniqueIndex(ls,s.heading);end=uniqueIndex(ls,s.until);if(end<=start)throw Error('Invalid source range: '+entry.id);
  return {text:ls.slice(start,end).join('\n').trimEnd(),line:start+1};
}
function castData(block,entry){
 const ls=block.text.split('\n'),yaml=ls.slice(ls.indexOf('```yaml')+1,ls.lastIndexOf('```'));
 const field=k=>{const hits=yaml.filter(x=>x.startsWith(k+': '));if(hits.length>1)throw Error('Duplicate '+k+' '+entry.id);return hits.length?JSON.parse(hits[0].slice(k.length+2)):null;};
 const camp=field('camp'),raw=field('choices')??field('answers')??(Array.isArray(camp?.a)?camp.a:null);
 const id=entry.id,match=/^br_(.+)_camp_(\d+)$/.exec(id),fallback=match?CAMP_LINES[match[1]]?.[Number(match[2])-1]:null;
 // Only camp scenes may use the archived q/a object; explicit options still win.
 const original=match?field('originalLine'):null;
 const options=raw??(Array.isArray(original?.a)?original.a:null);
 const big=field('big')??camp?.big??original?.big??fallback?.big;
 let choices=Array.isArray(options)?options.map((x,i)=>{
  const answer=Array.isArray(x)?{choice:x[0],reply:x[1]}:{choice:x.choice??x.answer?.text??x.answer,reply:x.reply?.text??x.response??x.reply,big:x.big,gain:x.points??x.gain};
  const specifiedBig=answer.big??(Number.isInteger(big)?i===big:undefined);
  return {choice:answer.choice,...(typeof answer.reply==='string'&&answer.reply.trim()?{reply:answer.reply}:{}),...(specifiedBig!==undefined?{big:specifiedBig}:{}),...(answer.gain!==undefined?{gain:answer.gain}:{})};
 }):null;
 if(match&&!choices)choices=[0,1].map(i=>({choice:`${i+1}번째 답변`,...(Number.isInteger(big)?{big:i===big}:{})}));
 return {title:field('title')||entry.runtime.title,choices};
}
const editorialSentence=/(?:\bC[12]-P\d{2}\b|\bC[12]-END\b|\bC2\b|\bP0[1-6]\b|\bBR-C\b|\bBR\d{2}\b|\bbr_[a-z0-9_]+\b|\bL\d{1,3}\b|\bEP\d{1,2}\b|\bHOLD\b|\[[^\]]+\]\([^)]*\)|접근 안내|기능 안내|짧게 안내|판 내 .*전에는|열람 불필요|열람 필수|미지원|후보|현행 결성|일반 출격 병력 아님|하루·지휘관 미포함|당직표|배급표|대피 지도|기존 생활 화면|정산 활용|접근 제한|지급\/열람|원격 제어|실제 안전 현장|인연\d|캠프\d|고백 반복 삽입|최종전 준비|정서적으로 회복|생사를 확신|1부의 마지막 인상|직책은 .*부여|당번·거처는 지문|NPC 의료|숫자 세기는 별개|근거 없음|확신도 신설|연출|직접 방어|첫 방어 이용|성공\/실패\/미실시|기존 주민 결과|인간 정체 확증|재도전 규칙|실제 판 결과|단정 금지|독립 구조 인원|진행\/포기|거짓 표시 금지|기록의 삭제 방식|누가 지웠는지|정확한 .* 추정 금지|기록은 .*보존|선택 반응|실제 구조 수|지역 해방의 결과|별도 호위|벽 영속 상태|서사 지문\/CG|자동 부활|목소리\/실루엣\/이름|고립·생존|딸깍 .*금지|숲에서 배운 것을|신규 .*?(?:재화|버프|규칙)|실제 재화|사고 원인|개인 책임|구조 실패|정확 수.*미공개|확약|전후 대비|체감한다|결과형|기록 화면|구매 상태|보상과 독립|지급과 독립|안전 가드|단일 원본|회수 후보|사실과 .* 구분|사건 .* 확증|설정하지 않는다|확증 금지|정체.*금지|복선이며|얼굴 복선|숫자 세기는 별개|사고 당일|셈을 알아보는|사고 이전|기억의 확신|지휘관 얼굴|직책 지급|새 관리 시스템|모루와 뭉치의 진행|보리 NPC|별 보리|선택 방문|저격 실력|무표정한 자랑|행동을 살린다|근무를 유지했다|자신의 판단으로 근무지|문 파괴|감금|호위 퀘스트|생존을 확신|생존은 확신하지 않는다|같은 부대 소속|서로 다른 근무 시설|지휘 본부|부대 책임자|승리 조건대로|아래 대사 뒤|최초 해금 안내|판 내 저격수|무기 선택|전투에서의 능숙함|대사를 |전투에는 기존|다른 내용은 표시하지 않는다|정착 사실만 확정|실제 .*?(?:상태|구매|지급|소유)|C1 필수 공개|일지 수집|필수 선택 열람|현재의 넘치는 불길|인과를 연결하지 않는다|메인 정적|문 파괴|의미가 아니라|자발적으로 거처를 요청|고백 직후|최종전 결단|장면을 끊지 않는다|사람 우선|남은 자재|화력으로 벽|외곽 공급을 방치|인력\/원격|(?:실제|신규|새로운?) .*?(?:기능|서비스|보상|편성|공격|비용|정산|기믹)|기존 .*?(?:설정|계약|키트|가드|정책|원문|기능|서비스|효과|표현|사용|프로필)|(?:신규|새로운?) .*?(?:없음|아님|금지)|(?:공개|확정).*(?:금지|않는다|하지 않는다)|(?:금지|않는다|하지 않는다).*(?:공개|확정)|(?:스킵|선택 열람|실제 소유|전투 소유|조건 불충족|정산과 독립|인수·중복))/i;
const scenarioDirection=/(?:촌장 미등장|장황한 .*설명 없음|숫자 외 새 발화 없음|(?:시작|종료) CG|화면 전환|카드 직전|설정은 아니다|정착은 아직 아니다|전투 체험과 연결|체험 직전|실제 판 내|실제 판 .*?(?:연결|안내|구분|분리|표현|정산|강화|획득)|원문(?:은|을)? 그대로|(?:영구 )?강화 없음|추가 대사 컷|판 안 텍스트 없음|불가 시|생활 반응 선택|선행 집필 없음|동료 부재 시|기존 .*?(?:그대로|유지|참조|우선|보존)|(?:신규|추가|별도) .*?(?:없음|아님|금지|미지원|비공개|잠금|조기 해금)|(?:UI|화면|기능|서비스|시스템|전투|보상|재화|강화|소유|정착|정산|인연|기믹|경제|기록|지급|공개).{0,35}(?:없음|아님|금지|미지원|잠금|분리|이연|보존|유지|참조|우선|요구하지 않는다|연결하지 않는다|혼동하지 않는다|표시하지 않는다|확정하지 않는다|보장하지 않는다|조건이 아니다)|(?:보존|유지|참조|우선|잠금|이연|분리|혼동하지 않는다|표시하지 않는다|확정하지 않는다|보장하지 않는다).{0,35}(?:원문|기존|신규|추가|서비스|시스템|설정|정착|전투|보상|공개|UI|조건|기획)|(?:기획|설계|지침|매핑|현황|현재 앵커|C1 종료|P0[1-6]|C1-P|C2-P|C1-END|C2-END|HOLD|C2까지|필수 선행|세부 미확정|실제.*(?:결과|수치|구매|지급|소유|접근)))/i;
const scenarioProduction=/(?:\bC[12]\b|\bP0[1-6]\b|\bL\d{1,3}\b|\bEP\d+\b|HOLD|CG 후보|원고|원문|현재 앵커|C1 종료|설계|정책|정착 에필로그|다음 준비 시|해당 선택|이 대사|이 장면|장면 자체|시간 경과|건축 몽타주|화면 전환|종료 CG|시작 CG|실제 판|실제 마을 화면|기존 .*?(?:보스|전투|씬|장면|대사|자산|구매|규칙|화면|문구|원문|외형|시설|기능)|(?:신규|추가|별도|필수|선택|후속|현행|실제) .*?(?:보스|전투|씬|장면|대사|자산|구매|규칙|화면|문구|원문|외형|시설|기능|UI|서비스|시스템|정산|보상|접근|강화|기믹|제작)|(?:할머니는 아직 촌장이 아니다|복선은 이후.*이관|결핍만으로 성격을 정의하지 않는다|가족 고백은 하지 않는다|보호 대상의 의지를 존중|비사실적 표현|시각적 인과이지|피해 최소화 학습|자발적 협력과 .*원인|정상 가동과 .*구분|방문 조건이 아니다|메인 필수 .*완료|기존 귀환 컷에서만|화면은 .*머문다|일원임을 보여 준다|대체하지 않는다|양립한다|새 동료를 임의로 지급하지 않는다|엔딩을 방해하지 않는다)|(?:안내|연출|연결|분리|보존|유지|참조|우선|잠금|이연|표시하지 않는다|요구하지 않는다|미공개|확증|선행 집필|공개 제한|접근 조건|해금 조건|결과형|몽타주|HOLD))/i;
const sceneDirectionNote=/(?:선택 미열람은 본편 진실 공개와 무관|2회차 회수는 총괄이 본편 자체로 완결한다|촌장의 낯익음은 불완전한 기억의 인상이다|표정·교류 중심|경계등과 기지는 배경|구조 무전·미러 신호가 아니라|판 안 텍스트·대사 없음|지휘관 새 발화 없음|실제 현장 불가 인물|할머니는 아직 일반 주민|목조 주택 외형 발전|행정부·종탑은 아직 미개방|회의 검토는 향후|새 마을을 만드는 사람들과|지도 수정 반복의 회수|동료 현장 부재 시|P04 인수·중복 금지|영차 대장 강제 없음|현실 지역의 실제 해방|하루의 생사·상실을 단정|모래 고개와 놀이공원은 가장 가까운 지역|전력 부족은 서사 동기 및 외형만|해당 세 명이 안전한 장소에 있을 때만|정확한 구조 인원은 판 결과와 독립적으로 단정하지 않음|판 안 대사 없음|미현장 시 생략|과거 가족 대체\/입양\/연애 아님)/i;
const isEditorialNarration=text=>editorialSentence.test(text)||scenarioDirection.test(text)||scenarioProduction.test(text)||sceneDirectionNote.test(text);
export function cleanScenarioNarration(text){
 let value=String(text??'').replace(/\s*\([^)]*\)/g,part=>isEditorialNarration(part)?'':part).trim();
 const parts=value.split(/(?<=[.!?…;])\s+/).filter(part=>part.trim()&&!isEditorialNarration(part));
 return parts.join(' ').trim();
}
function stripEditorialSuffix(text){
 const match=/\s*\(([^()]*)\)?\s*$/.exec(text);
 return match&&isEditorialNarration(match[1])?text.slice(0,match.index).trim():text;
}
export function scenarioNarrationRows(text,voices){
 const names=Object.keys(voices).sort((a,b)=>b.length-a.length).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const speech=new RegExp('('+names.join('|')+')\\s*[:：]\\s*','g');
 const value=String(text??''),matches=[...value.matchAll(speech)];
 if(!matches.length){
   const names=Object.keys(voices).sort((a,b)=>b.length-a.length).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
   const quote=/“[^”]*”|「[^」]*」|"[^"]*"/g,quoted=[...value.matchAll(quote)];
   const rows=[];let cursor=0;
   for(const match of quoted){const before=value.slice(cursor,match.index);const prose=cleanScenarioNarration(before);if(prose)rows.push({who:'narr',text:prose});
     const prefix=value.slice(Math.max(0,match.index-90),match.index);let who='narr';
     for(const name of names){const re=new RegExp(name+'(?:은|는|이|가)(?:[^.!?…]{0,80})$');if(re.test(prefix)){who=voices[name];break;}}
     rows.push({who,text:match[0]});cursor=match.index+match[0].length;}
   const after=cleanScenarioNarration(value.slice(cursor));if(after)rows.push({who:'narr',text:after});
   if(rows.length)return rows;
   const prose=cleanScenarioNarration(value);return prose?[{who:'narr',text:prose}]:[];
 }
 const subjects=names.filter(name=>/^[가-힣 ]+$/.test(name)).join('|');
 const narrationSubject=new RegExp('^(?:'+subjects+'|부대|주민|주민들|사람들|할머니|환자|인부들|동료들)(?:은|는|이|가|을|를)\\s');
 const rows=[];let cursor=0;
 for(let i=0;i<matches.length;i++){
   const match=matches[i],before=cleanScenarioNarration(value.slice(cursor,match.index));if(before)rows.push({who:'narr',text:before});
   const start=match.index+match[0].length,end=matches[i+1]?.index??value.length;let segment=stripEditorialSuffix(value.slice(start,end).trim());
   const quoted=/^(“[^”]*”|「[^」]*」|"[^"]*")/.exec(segment);
   if(quoted){rows.push({who:voices[match[1]],text:quoted[1]});segment=segment.slice(quoted[1].length).trim();const tail=cleanScenarioNarration(segment);if(tail)rows.push({who:'narr',text:tail});cursor=end;continue;}
   const sentences=segment.match(/[^.!?…;]+[.!?…;]+|[^.!?…;]+$/g)||[];
   // A speaker prefix is authored dialogue. Editorial keyword cleanup only
   // applies to unlabelled narration; it must never rewrite an utterance.
   for(const sentence of sentences){const text=stripEditorialSuffix(sentence.trim());if(!text||!/[\p{L}\p{N}]/u.test(text))continue;rows.push({who:voices[match[1]],text});}
   cursor=end;
 }
 const after=cleanScenarioNarration(value.slice(cursor));if(after)rows.push({who:'narr',text:after});
 return rows;
}
function parseSource(block,entry,voices){const ls=block.text.split('\n');if(entry.source.kind==='cast'){
  const yaml=ls.slice(ls.indexOf('```yaml')+1,ls.lastIndexOf('```'));const field=k=>{const hits=yaml.filter(x=>x.startsWith(k+': '));if(hits.length!==1)throw Error('Missing/duplicate '+k+' '+entry.id);return JSON.parse(hits[0].slice(k.length+2));};
  const selectedByUser=entry.source.approval==='VN-I02-user-approved-C1';
  if(field('sceneID')!==entry.id||(field('placement').state!=='approved'&&!selectedByUser))throw Error('Cast scene not approved: '+entry.id);
  const rows=field('lines');if(!Array.isArray(rows)||!rows.length)throw Error('No cast lines: '+entry.id);
  return rows.map(x=>{if(!x||typeof x.who!=='string'||typeof x.text!=='string'||!x.text.trim()||Object.keys(x).some(k=>!['who','text'].includes(k)))throw Error('Unsupported cast frame: '+entry.id);return {who:x.who,text:x.text};});
 }
 const result=[];
 if(entry.source.headingProsePrefix){const first=ls[0];if(!first.startsWith(entry.source.headingProsePrefix))throw Error('Editorial heading prefix changed: '+entry.id);result.push(...scenarioNarrationRows(first.slice(entry.source.headingProsePrefix.length),voices));}
 const excluded=new Set(entry.source.excludeLines??[]);
 const inlineHeadings=new Set(entry.source.inlineHeadings??[]);
 for(let line of ls.slice(1)){
   if(inlineHeadings.has(line)){const close=line.indexOf('**',2);result.push(...scenarioNarrationRows(close<0?'':line.slice(close+2),voices));continue;}
   if(excluded.has(line))continue;
   if(!line.trim())continue;
   if(entry.source.stripPrefix&&result.length===0){if(!line.startsWith(entry.source.stripPrefix))throw Error('Editorial prefix changed: '+entry.id);line=line.slice(entry.source.stripPrefix.length);}
   if(line.startsWith('- ')){const m=/^- ([^:（(]+?)(?:\(([^)]+)\))?:\s*(.+)$/.exec(line);if(!m||!Object.hasOwn(voices,m[1]))throw Error('Unknown speaker: '+line);const aside=cleanScenarioNarration(m[2]??'');if(aside&&/[\p{L}\p{N}]/u.test(aside))result.push({who:'narr',text:aside});result.push({who:voices[m[1]],text:m[3]});}
   else {if(/^#|^\||^\s*```/.test(line))throw Error('Unrecognized prose in '+entry.id);if(/^\*\*/.test(line))continue;result.push(...scenarioNarrationRows(line,voices));}
 }
 return result;
}
function makeDefinitions(manifest,read,levelAt,validateFrame){
 const ids=new Set();return manifest.entries.map(e=>{
  if(!/^[a-z][a-z0-9_]*$/.test(e.id)||ids.has(e.id))throw Error('Invalid/duplicate ID '+e.id);ids.add(e.id);
  const allowed=e.source.kind==='scenario'?e.source.path==='lore/SCENARIO.md':/^work\/base-remaster\/cast\/[a-z]+\.md$/.test(e.source.path);
  if(!allowed||e.publish!==true)throw Error('Invalid/non-published source '+e.id);
  const block=sourceBlock(read(e.source.path),e),stamp=fingerprint(block.text);
  if(stamp!==e.source.fingerprint)throw Error('Source changed; review runtime guards and visual beats, update fingerprint: '+e.id+' '+stamp);
  const rows=parseSource(block,e,manifest.voices);if(!rows.length||rows.length!==e.visuals.length)throw Error('Frame/visual count mismatch '+e.id);
  const frames=rows.map((row,i)=>{const v=e.visuals[i];if(!v||!v.background&&!v.cg)throw Error('Explicit background or CG required '+e.id+' '+i);
   const cue=e.cues?.[i]??{};
   if(Object.keys(cue).some(k=>!['type','framing','emphasis','blackout','effects','bgm'].includes(k)))throw Error('Invalid cue '+e.id+' '+i);
   const frame={...row,...cue,visual:v};validateFrame(frame,e,i);return frame;});
  const {title,trigger,priority,bgm}=e.runtime;let condition=e.runtime.condition;
  if(e.runtime.card){if(trigger!=='card'||condition)throw Error('Conflicting card guard '+e.id);const {world,local}=e.runtime.card;const L=levelAt(world-1,local);const cmp=(kind,value)=>({kind:'compare',metric:{kind},op:'eq',value});condition={kind:'all',children:[cmp('trigger-cycle',1),cmp('trigger-level',L),cmp('max-cleared-level',L-1)]};}
  if(!condition)throw Error('Missing executable condition '+e.id);
  const cast=e.source.kind==='cast'?castData(block,e):null;
  return {namespace:'narrative-scene',id:'narrative-scene:'+e.id,source:e.source.path+':'+block.line+' #'+stamp,data:{title:cast?.title||title,trigger,priority,...(bgm?{bgm}:{}),condition,frames,...(cast?.choices?{camp:{choices:cast.choices}}:{})}};
 });
}
function render(defs){return '// GENERATED by tools/build-narrative.mjs. Edit approved MD and narrative-intake.json, not this file.\n'+
 "export const CITY_ENTRY='narrative-scene:br_p03_city_entry';\nexport const FOREST_ENTRY='narrative-scene:br_p04_forest_entry';\nexport const VOLCANO_ENTRY='narrative-scene:br_p05_volcano_entry';\n"+
 'export const productNarrativeDefinitions=()=>('+JSON.stringify(defs,null,2)+');\n';}
export {fingerprint,sourceBlock,parseSource,makeDefinitions,render};
// Refresh intake visuals by matching their exact speaker and text in the
// previous generated catalog. Unchanged frames retain direction across edits;
// inserted, changed, repeated, or otherwise ambiguous frames keep fresh defaults.
export function preserveReviewedVisuals(entries,previousEntries,previousDefinitions){
 const previous=new Map((previousEntries??[]).map(e=>[e.id,e]));
 const definitions=new Map((previousDefinitions??[]).map(e=>[e.id?.replace(/^narrative-scene:/,''),e]));
 const key=frame=>JSON.stringify([frame?.who,frame?.text]);
 for(const entry of entries){
  const old=previous.get(entry.id),definition=definitions.get(entry.id),rows=entry.visualRows;
  if(old?.visualDirection!=='VN-I03'||!Array.isArray(old.visuals)||!Array.isArray(rows)||!Array.isArray(definition?.data?.frames))continue;
  const oldFrames=definition.data.frames;
  const sourceStamp=String(definition.source??'').match(/#([0-9a-f]{16})$/)?.[1];
  if(sourceStamp!==old.source?.fingerprint||old.visuals.length!==oldFrames.length)continue;
  if(JSON.stringify(old.visuals)!==JSON.stringify(oldFrames.map(frame=>frame.visual)))continue;
  const oldCounts=new Map(),newCounts=new Map(),oldByKey=new Map();
  oldFrames.forEach(frame=>{const k=key(frame);oldCounts.set(k,(oldCounts.get(k)||0)+1);oldByKey.set(k,{visual:frame.visual});});
  rows.forEach(frame=>{const k=key(frame);newCounts.set(k,(newCounts.get(k)||0)+1);});
  const visuals=[...entry.visuals];let restored=0;
  rows.forEach((frame,index)=>{const k=key(frame),match=oldByKey.get(k);if(oldCounts.get(k)===1&&newCounts.get(k)===1&&match?.visual){visuals[index]=match.visual;restored++;}});
  if(restored){entry.visuals=visuals;entry.visualDirection='VN-I03';}
 }
 return entries;
}
const validExpr=new Set(['normal','happy','sad','serious','signature']);
const registeredPortraitPaths=new Set([...Object.values(VN_STILLS),...Object.values(VN_POSE_ART).flatMap(Object.values),...Object.values(VN_BOSS_FORM_ART).flatMap(Object.values)]);
function checkArt(path,sw,label){if(!path||!existsSync(resolve(root,path))||!sw.includes("'"+path+"'")&&!registeredPortraitPaths.has(path))throw Error('Missing/unshipped art: '+label+' '+path);}
export function buildProduct(){
 const manifest=JSON.parse(read('work/base-remaster/narrative-intake.json'));
 if(manifest.version!==1||!Array.isArray(manifest.entries)||!manifest.entries.length)throw Error('Invalid intake');
 const artDelivery=JSON.parse(read('art-concepts/ART-DELIVERY.json'));
 const backgroundRegion=new Map(artDelivery.assets.filter(a=>a.category==='background'&&a.semantic?.regionId).map(a=>[a.semantic.subjectId,a.semantic.regionId]));
 const sw=read('sw.js');
 const defs=makeDefinitions(manifest,read,(w,l)=>{if(!Number.isInteger(w)||w<0||w>=6||!Number.isInteger(l)||l<1||l>worldSize(w))throw Error('Invalid card anchor');return levelAt(w,l);},(f,e,i)=>{
  const label=e.id+':'+i,v=f.visual;
  if(!Object.hasOwn(WHO,f.who))throw Error('Unknown speaker: '+label+' '+f.who);
  for(const key of [v.background,v.cg,v.cgMotion].filter(Boolean)){
   if(key===v.cgMotion&&key==='scene.c1-p01.join.fox.cg.motion'&&e.id==='join_fox')continue;
   if(!/^[a-z0-9-]+$/.test(key))throw Error('Invalid background key '+key);
   if(key==='black')continue; // Solid-color opening beat; no image asset is required.
   const region=backgroundRegion.get(key);
   if(region&&e.source.regionId&&region!==e.source.regionId)throw Error('Background regionId mismatch '+label+' '+key+' '+region+' != '+e.source.regionId);
   const inlineStill=key===v.cg && Object.hasOwn(VN_STANDALONE_CG_ART,key);
   checkArt(inlineStill?VN_STANDALONE_CG_ART[key]:'./assets/town/story-'+key+'.webp',sw,label);
  }
  if(v.cgMotion==='black')throw Error('Invalid motion CG '+label);
  for(const a of v.actors??[]){
  if(a.who==='cmd'||!Object.hasOwn(VN_STILLS,a.who)||!validExpr.has(a.expression??'normal'))throw Error('Unknown or prohibited actor/expression '+label+' '+a.who);
   if(a.motion)throw Error('Motion requires explicit delivery support '+label);
   checkArt(resolvePoseArt(a.art),sw,label);
   if(a.expression&&a.expression!=='normal'){const expressionArt=resolvePoseArt('pose:'+a.who+':'+a.expression);if(expressionArt)checkArt(expressionArt,sw,label);}
   if(a.fallbackArt)checkArt(resolvePoseArt(a.fallbackArt),sw,label);
  }
 });
 // Reserved picture places take over only once their art is an approved delivery.
 const ready=readySlots(artDelivery);
 for(const d of defs){
  const id=d.id.slice('narrative-scene:'.length),frames=applySlots(id,d.data.frames,ready);
  for(const [i,f] of frames.entries())if(f!==d.data.frames[i])checkArt('./assets/town/story-'+(f.visual.cg??f.visual.background)+'.webp',sw,id+':'+i);
  d.data.frames=frames;
 }
 // Run the same schema, typed conditions and references as the game.
 compileCatalog({schemaVersion:1,rulesVersion:1,profile:'product',definitions:[...walletDefinitions(),...rosterDefinitions(),...defs]}, {schemas:{...walletSchemas,...rosterSchemas,...narrativeContracts.schemas},variables:narrativeContracts.variables});
 return render(defs);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const output='assets/catalog/narrative-product.js',next=buildProduct();
 if(process.argv.includes('--check')){
  if(read(output)!==next)throw Error('STALE runtime narrative; run node squad/tools/build-narrative.mjs');
  console.log('PASS: MD and staged runtime catalog match');
 }else{writeFileSync(resolve(root,output),next);console.log('Generated '+output);}
}
