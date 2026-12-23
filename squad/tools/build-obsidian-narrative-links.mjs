// C01 서사 조회표 생성. 표와 집계만 소유하고, 표 밖의 손글(검수 기록·설명)은 그대로 둔다.
// 줄 번호와 제목 속 개수는 적지 않는다(개수가 바뀌면 제목 링크가 끊긴다. 집계는 narrative-links.md 위쪽). 장면 ID와 원고 제목으로 찾는다(다른 장면이 바뀌어도 행이 변하지 않게).
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,basename,posix as path} from 'node:path';
import {fileURLToPath} from 'node:url';
import {productNarrativeDefinitions} from '../assets/catalog/narrative-product.js';
import {c02NarrativeDefinitions} from '../assets/c02-scenes.js';
const root=fileURLToPath(new URL('../../',import.meta.url)), wiki='squad/work/base-remaster/wiki';
const catalog='squad/assets/catalog/narrative-product.js';
const read=p=>readFileSync(root+p,'utf8');
const required=(x,m)=>{if(!x)throw Error(m)};
const defs=productNarrativeDefinitions().filter(d=>d.namespace==='narrative-scene');
const c02=c02NarrativeDefinitions();
const byId=new Map(defs.map(d=>[d.id.slice('narrative-scene:'.length),d]));
const intake=JSON.parse(read('squad/work/base-remaster/narrative-intake.json')).entries.filter(e=>e.publish);
required(byId.size===defs.length && intake.length===defs.length && intake.every(e=>byId.has(e.id)),'C01 intake/product mismatch: node squad/tools/build-narrative.mjs를 먼저 실행하세요.');
const code=x=>String.fromCharCode(96)+String(x).replaceAll('|','&#124;')+String.fromCharCode(96);
const uniq=a=>[...new Set(a.filter(Boolean))];
const inline=a=>a.length?a.map(code).join(' · '):'—';
const cmp={eq:'=',ne:'≠',gte:'≥',gt:'>',lte:'≤',lt:'<'};
const metric={ 'trigger-cycle':'회차','trigger-level':'진입','max-cleared-level':'클리어','total-stars':'별','trigger-event':'이벤트','member-owned':'소유'};
function conditionText(c){
 if(!c)return '—';
 if(c.children)return '('+c.children.map(conditionText).join(c.kind==='any'?' 또는 ':' 그리고 ')+')';
 if(c.kind==='not')return 'NOT '+conditionText(c.child);
 if(c.kind==='compare')return (metric[c.metric.kind]??c.metric.kind)+(c.metric.id?':'+c.metric.id:'')+(c.metric.cycle?'['+c.metric.cycle+'장]':'')+' '+(cmp[c.op]??c.op)+' '+c.value;
 if(c.kind==='fact'){const {kind,id,...rest}=c.fact;return kind+(id?':'+id:'')+(Object.keys(rest).length?' '+JSON.stringify(rest):'');}
 return JSON.stringify(c);
}
// 장면이 속할 표는 발동 이벤트로 정한다. 새 이벤트 종류도 자기 표가 자동으로 생긴다.
const eventGroup={join:'합류','town-talk':'마을 귀환','town-unlock':'해금 장면',bond:'인연',camp:'모닥불',daily:'일상'};
// 원고 표제 AP-MEET-*는 지역 대장이 동료와 엮이는 장면이다. 지역 표가 아니라 한 표에 모은다.
const MEET='대장과 동료';
const files={'narrative-links.md':null,'narrative-optional.md':['인연','모닥불'],'narrative-daily.md':['일상']};
const eventOf=c=>c?.kind==='compare'&&c.metric.kind==='trigger-event'?String(c.value):(c?.children??[]).map(eventOf).find(Boolean);
function groupOf(e,d){
 if(/^#+ AP-MEET-/.test(e.source.heading??''))return MEET;
 const event=eventOf(d.data.condition);
 if(d.data.trigger==='event'){const kind=(event??'기타').split(':')[0];return eventGroup[kind]??'이벤트 '+kind;}
 required(e.source.regionId,'지역 없는 장면: '+e.id);return e.source.regionId;
}
const groups=new Map();
for(const e of intake){const g=groupOf(e,byId.get(e.id));if(!groups.has(g))groups.set(g,[]);groups.get(g).push(e);}
const fileOf=g=>Object.entries(files).find(([,own])=>own?.includes(g))?.[0]??'narrative-links.md';
const head=['| 장면 ID → 제품 | 승인 원고 · 찾을 제목 | 트리거 · 주요 조건 | 프레임 | 배경 키 | 배우 아트 키 |','| --- | --- | --- | ---: | --- | --- |'];
// 원고 제목이 본문까지 이어지는 굵은 글이면 앞부분만 적는다. 본문을 위키로 복제하지 않는다.
const anchorText=e=>{const h=e.source.heading;if(!h)return '### '+e.id;const cut=h.length>48?h.slice(0,48).replace(/\s+\S*$/,''):h;return cut.replace(/`/g,'');};
function row(file,e){
 const d=byId.get(e.id), rel=p=>path.relative(dirname(file),p);
 const bg=uniq(d.data.frames.map(f=>f.visual?.background)), actors=uniq(d.data.frames.flatMap(f=>(f.visual?.actors??[]).map(a=>a.art)));
 return '| ['+code(e.id)+']('+rel(catalog)+') | ['+basename(e.source.path)+']('+rel('squad/'+e.source.path)+') · '+code(anchorText(e))+' | '+code(d.data.trigger)+' '+code(conditionText(d.data.condition))+' | '+d.data.frames.length+' | '+inline(bg)+' | '+inline(actors)+' |';
}
const outputs=new Map(), order=[];
for(const name of Object.keys(files)){
 const file=wiki+'/'+name, lines=read(file).split('\n'), out=[], done=new Set();
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(/^## (.+?)(?: · \d+개)?$/);
  if(!m||!(/^C1-P\d+$|^이벤트 /.test(m[1])||m[1]===MEET||Object.values(eventGroup).includes(m[1]))){out.push(lines[i]);continue;}
  // 이 제목 아래에서 장면 표만 새로 만든다. 표 앞뒤의 손글은 그 자리에 둔다.
  let end=i+1;while(end<lines.length&&!/^#{1,2} /.test(lines[end]))end++;
  const body=lines.slice(i+1,end), at=body.findIndex(l=>l.startsWith('| 장면 ID → 제품 |'));
  let stop=at;while(stop>=0&&stop<body.length&&body[stop].startsWith('|'))stop++;
  const trim=a=>a.join('\n').replace(/^\n+|\n+$/g,'');
  const before=at<0?trim(body):trim(body.slice(0,at)), after=at<0?'':trim(body.slice(stop));
  const g=m[1], list=groups.get(g);
  required(!done.has(g),name+': 같은 표가 두 번 있습니다: '+g);
  required(!list||fileOf(g)===name,g+' 표는 '+fileOf(g)+'에 있어야 합니다.');
  done.add(g);
  // 장면이 모두 사라진 묶음은 제목과 표를 지우되, 손글이 남아 있으면 조용히 버리지 않고 알린다.
  required(list||!(before+after),name+': 장면이 없는 ‘'+g+'’ 아래에 설명글이 남아 있습니다. 옮기거나 지우세요.');
  if(list){out.push('## '+g,'',...(before?[before,'']:[]),...head,...list.map(e=>row(file,e)),'',...(after?[after,'']:[]));order.push(g);}
  i=end-1;
 }
 for(const [g,list] of groups)if(fileOf(g)===name&&!done.has(g)){
  while(out.at(-1)==='')out.pop();
  out.push('','## '+g,'',...head,...list.map(e=>row(file,e)),'');order.push(g);
 }
 outputs.set(file,out.join('\n').replace(/\n+$/,'\n'));
}
required(order.length===groups.size,'표에 들어가지 않은 장면 묶음이 있습니다.');
const frames=defs.flatMap(d=>d.data.frames);
const summary='현재 C01 제품 등록: **'+defs.length+'개 장면 · '+frames.length+'프레임 · 배경 키 '+uniq(frames.map(f=>f.visual?.background)).length+'개 · 배우 아트 키 '+uniq(frames.flatMap(f=>(f.visual?.actors??[]).map(a=>a.art))).length+'개.** C02 별도 실제 등록: **'+c02.length+'개 장면** ([C02 P별 조회](objects/chapters/c02.md)).';
const primary=wiki+'/narrative-links.md', begin='<!-- narrative-summary:begin -->', end='<!-- narrative-summary:end -->';
const main=outputs.get(primary), a=main.indexOf(begin), b=main.indexOf(end);
required(a>=0&&b>a,'narrative-links.md의 집계 자리(narrative-summary)가 없습니다.');
outputs.set(primary,main.slice(0,a)+begin+'\n'+summary+'\n\n'+order.map(g=>g+' '+groups.get(g).length).join(' · ')+'\n'+main.slice(b));
const check=process.argv.includes('--check');
for(const [f,value] of outputs){if(check)required(read(f)===value,'Stale narrative lookup '+f);else writeFileSync(root+f,value);}
console.log((check?'CHECKED':'GENERATED')+': '+defs.length+' C01 scene rows, '+c02.length+' separate C02 scene definitions, '+frames.length+' C01 frames.');
