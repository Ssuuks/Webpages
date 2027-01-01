// 위키를 다루는 유일한 명령. 사용법은 work/base-remaster/wiki/contribute.md.
//   node squad/tools/wiki.mjs                만들기: 모든 생성물과 문서 속 수치를 제품 코드에서 다시 채운다
//   node squad/tools/wiki.mjs check          검사: 어긋난 곳을 한 번에 모두 보고한다(쓰지 않음)
//   node squad/tools/wiki.mjs find <말…>     찾기: 이름·별칭·ID·코드 파일로 읽을 문서를 고른다
//   node squad/tools/wiki.mjs code <이름>    코드: 함수·값 하나의 위치, 게임 사용 여부, 부르는 곳과 부르는 것(그때 계산)
//   node squad/tools/wiki.mjs impact [기준] [--strict]  영향: 기준(기본 origin/main) 이후 바뀐 파일을 근거로 삼는 손글 문서와, 설명 문서가 없는 새 코드 파일. --strict는 답하지 않은 시스템 문서가 있으면 실패한다
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {posix as path} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url)), W='squad/work/base-remaster/wiki';
// 순서가 의미를 갖는다: 문서 목록과 이미지 색인은 Git에 올린 파일을 읽으므로 마지막.
const GENERATORS=['sw-image-hashes','build-code-map','build-obsidian-objects','build-obsidian-wiki','build-obsidian-combat-wiki','build-obsidian-narrative-links','build-product-image-wiki','build-obsidian-directory'];
const read=p=>readFileSync(root+p,'utf8');
const walk=d=>readdirSync(root+d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(d+'/'+x.name):x.name.endsWith('.md')?[d+'/'+x.name]:[]);
const short=p=>p.slice(W.length+1);
const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:1<<28});
const generated=t=>/<!-- (?:Generated|GENERATED|생성)/.test(t);
const linksOf=(file,text)=>[...text.matchAll(/\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(([^()\s]+)\)/g)].filter(m=>!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(m[2]))
  .map(([,label,h])=>{const [t,a='']=h.split('#');return {label,href:h,target:t?path.normalize(path.join(path.dirname(file),decodeURIComponent(t))):file,anchor:decodeURIComponent(a)};});

/* 제목 주소: GitHub와 같은 규칙(소문자, 글자·숫자·_·- 외 제거, 공백 → -, 중복은 -1부터) */
const anchors=new Map();
function anchorsOf(p){
  if(anchors.has(p))return anchors.get(p);
  const seen=new Map(), set=new Set();let fence=false;
  for(const line of read(p).split('\n')){
    if(/^\s*```/.test(line))fence=!fence;
    for(const [,id] of line.matchAll(/<a (?:id|name)="([^"]+)"/g))set.add(id);
    const m=!fence&&line.match(/^#{1,6} (.+?)\s*$/);if(!m)continue;
    const slug=m[1].replace(/<!--.*?-->/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[`*]/g,'').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\- ]/gu,'').replace(/ /g,'-');
    const n=seen.get(slug)??0;seen.set(slug,n+1);set.add(n?slug+'-'+n:slug);
  }
  anchors.set(p,set);return set;
}

const codeText=new Map(), code=p=>codeText.get(p)??codeText.set(p,read(p)+' '+path.basename(p)).get(p);
/** 문서 규칙. 시간이 지나면 저절로 틀리는 표현과 끊긴 연결을 막는다. */
export function lint(file,text){
  const bad=[];
  for(const {label,href,target,anchor} of linksOf(file,text)){
    if(!existsSync(root+target)){bad.push('없는 파일로 가는 링크: '+href);continue;}
    if(/^L\d+/.test(anchor))bad.push('줄 번호 링크: '+href+' → 함수·장면 ID나 제목으로 가리키세요');
    const names=/\.m?js$/.test(target)?[...label.matchAll(/`([^`]+)`/g)].flatMap(m=>m[1].match(/[A-Za-z_$][\w$]{3,}/g)??[]):[];
    if(names.length&&!names.some(n=>code(target).includes(n)))bad.push('코드에서 사라진 이름: '+names.join(', ')+' ← '+href);
    if(anchor&&!/^L\d+/.test(anchor)&&target.endsWith('.md')&&!anchorsOf(target).has(anchor))bad.push('없는 제목으로 가는 링크: '+href);
  }
  // 객체 문서는 '지금 제품'만 말한다. 열린 PR·기준 커밋은 GitHub가 답한다.
  if(file.startsWith(W+'/objects/'))for(const m of text.matchAll(/미머지|아직 후보|기준 (?:main|커밋)|이 기준|#\d{3,}|v2\.\d+\.\d+/g))
    bad.push('시점이 박힌 표현: “'+m[0]+'” → 지금 상태만 적고 이력은 Git에 맡기세요');
  return bad;
}

function page(file){
  const text=read(file), fm=text.match(/^---\n([\s\S]*?)\n---\n/)?.[1]??'';
  const field=k=>fm.match(new RegExp('^'+k+': (.+)$','m'))?.[1];
  const aliases=field('aliases'), id=[field('object_id'),field('battle_id'),field('hero_id')&&'"bhero:'+JSON.parse(field('hero_id'))+'"'].filter(Boolean).map(x=>JSON.parse(x))[0];
  const title=(text.match(/^# (.+)$/m)?.[1]??short(file)).replace(/ · .*$/,'');
  const body=text.slice(fm?text.indexOf('\n---\n')+5:0).split('\n').filter(l=>l&&!/^(#|<!--|---|\[|\|)/.test(l)&&!l.startsWith('현행 제품 정의')&&!l.startsWith('제품 조회'));
  const names=[title,...(aliases?JSON.parse(aliases):[]),...(id?[id,id.split(':').at(-1)]:[]),...(field('hero_id')?[JSON.parse(field('hero_id'))]:[])];
  return {file,text,id,title,names,line:(body[0]??'').replace(/<!--.*?-->/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/^- /,'').slice(0,110)};
}
const norm=s=>s.toLowerCase().replace(/[\s·_-]+/g,'');
/** 이름 → 부분 이름 → 근거 코드 → 제목 → 본문 순으로 점수를 매긴다. */
export function find(query,limit=5){
  const words=query.split(/\s+/).map(norm).filter(Boolean), whole=norm(query), out=[];
  for(const file of walk(W)){
    if(/\/directory(?:-index\.md|\/)|\/wiki\/code(?:-index\.md|-unused\.md|\/)/.test(file))continue;
    const p=page(file), names=p.names.map(norm), body=norm(p.text);
    const headings=[...p.text.matchAll(/^#{2,4} (.+)$/gm)].map(m=>m[1]);
    let score=names.includes(whole)?100:0;
    for(const w of words)score+=names.includes(w)?40:names.some(n=>n.length>1&&(n.includes(w)||w.includes(n)))?20:0;
    if(/\.(?:js|mjs|md|json)$/.test(query.trim())&&linksOf(file,p.text).some(l=>l.target.endsWith('/'+query.trim().replace(/^squad\//,''))))score+=file.includes('/objects/systems/')?60:25;
    const h=headings.find(x=>words.every(w=>norm(x).includes(w)));if(h)score+=30;
    if(p.text.includes('| [`'+query.trim()+'`]('))score+=60;   // 조회표에 자기 행이 있는 장면 ID
    if(words.every(w=>body.includes(w)))score+=6;
    if(score>5)out.push({...p,score,heading:h});
  }
  return out.sort((a,b)=>b.score-a.score||a.text.length-b.text.length).slice(0,limit);
}
/** 바뀐 파일을 근거로 드는 손글 문서. 생성물은 만들기 명령이 맡으므로 뺀다. */
export function impact(changed){
  const edited=new Set(changed), set=new Set(changed.filter(p=>!p.startsWith(W+'/'))), out=[];
  for(const file of walk(W)){
    const text=read(file);if(generated(text)||edited.has(file))continue;
    const hit=[...new Set(linksOf(file,text).map(l=>l.target).filter(t=>set.has(t)))];
    if(hit.length)out.push({file,hit});
  }
  return out.sort((a,b)=>Number(b.file.includes('/objects/'))-Number(a.file.includes('/objects/'))||b.hit.length-a.hit.length);
}

/** PR이 바꾼 전용 코드를 '원본'으로 드는 시스템 문서 중, 고치지도 확인했다고 남기지도 않은 것. 거의 모든 PR이 건드리는 공용 파일은 부르지 않는다. */
const HUB=/\/(?:main|core|render|patch|story|store|roster|storyview|vn-player)\.js$|generated|\/pix\//;
export function unanswered(changed,log){
  const own=changed.filter(p=>/^squad\/assets\/.+\.js$/.test(p)&&!HUB.test(p));
  const ok=new Set([...log.matchAll(/^위키 확인: *([\w-]+) *[—:-] *(\S.*)$/gm)].map(m=>m[1]));
  return impact([...own,...changed.filter(p=>p.startsWith(W+'/'))]).filter(r=>r.file.startsWith(W+'/objects/systems/')&&!ok.has(path.basename(r.file,'.md')));
}

async function build(check){
  const failures=[];
  await import('./code-map.mjs').then(({analyze})=>analyze()).catch(e=>failures.push('코드 분석: '+e.message));
  const {fillFacts}=await import('./wiki-facts.mjs').catch(e=>{failures.push('수치 읽기: '+e.message);return {};});
  if(fillFacts)for(const file of walk(W)){
    const text=read(file);if(!text.includes('<!--fact:'))continue;
    try{const next=fillFacts(text,short(file));if(next!==text){if(check)failures.push(short(file)+': 문서 속 수치가 제품과 다릅니다');else writeFileSync(root+file,next);}}
    catch(e){failures.push(e.message);}
  }
  for(const g of GENERATORS)try{
    const out=execFileSync(process.execPath,['squad/tools/'+g+'.mjs',...(check?['--check']:[])],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']});
    if(!check)console.log(out.trim().split('\n').at(-1));
  }catch(e){failures.push(g+': '+(String(e.stderr).match(/^\w*Error: (.+)$/m)?.[1]??e.message.split('\n')[0]));}
  for(const file of walk(W)){
    const bad=lint(file,read(file)).map(b=>short(file)+': '+b);
    failures.push(...bad.slice(0,5),...(bad.length>5?[short(file)+': 외 '+(bad.length-5)+'건']:[]));
  }
  return failures;
}

const inBase=(base,p)=>{try{execFileSync('git',['cat-file','-e',base+':'+p],{cwd:root,stdio:'ignore'});return true;}catch{return false;}};

/** 함수·값·파일 하나를 지금 코드에서 바로 분석해 보여 준다. brief면 요약만. */
async function showCode(query,brief=false){
  const {analyze}=await import('./code-map.mjs'), {items,by,mods}=analyze();
  const q=query.trim().replace(/^squad\//,''), nm=f=>f.replace(/^assets\//,'');
  const doc=f=>W+'/code/'+nm(f).replace(/\.m?js$/,'.md'), warn={'사용':'게임에서 사용','시험·도구':'⚠ 게임은 쓰지 않음(시험·도구만)','미사용':'⚠ 아무 데서도 안 씀'};
  const files=[...mods.keys()].filter(f=>f===q||nm(f)===q||/\.m?js$/.test(q)&&f.endsWith('/'+q));
  for(const f of files){
    const bad=items.filter(i=>i.file===f&&i.use!=='사용').length;
    console.log('[파일] squad/'+f+(mods.get(f).role?' — '+mods.get(f).role:'')+'\n  함수 목록: '+doc(f)+(bad?'\n  ⚠ 게임이 쓰지 않는 이름 '+bad+'개':''));
  }
  const [n,hint]=q.split('#').reverse(), found=items.filter(i=>i.name===n&&(!hint||i.file.endsWith(hint)));
  // 게임이 실제로 쓰는 것부터 보여 준다. 같은 이름이 여러 파일에 있을 수 있다.
  for(const i of found.sort((a,b)=>Number(b.use==='사용')-Number(a.use==='사용')||a.key.localeCompare(b.key)).slice(0,brief?4:20)){
    console.log('['+i.kind+'] '+i.name+' — squad/'+i.file+':'+i.line+'\n  '+warn[i.use]+(i.doc?' · '+i.doc:''));
    if(i.replaced)console.log('  ⚠ '+i.replaced.why+' → '+i.replaced.to.replace('assets/',''));
    if(brief)continue;
    const list=(label,keys)=>keys.length&&console.log('  '+label+': '+keys.slice(0,25).map(k=>nm(k)+(by.get(k)&&by.get(k).use!=='사용'?'(⚠)':'')).join(', ')+(keys.length>25?' 외 '+(keys.length-25)+'곳':''));
    list('부르는 곳',i.callers);list('쓰는 것',i.calls);if(i.helpers.length)console.log('  시험·도구에서 같은 이름: '+i.helpers.slice(0,6).join(', ')+(i.helpers.length>6?' 외 '+(i.helpers.length-6)+'개':''));
  }
  return files.length+found.length>0;
}

async function main([cmd='build',...args]){
  if(cmd==='build'||cmd==='check'){
    const failures=await build(cmd==='check');
    for(const f of failures)console.error('✗ '+f);
    if(failures.length){console.error('\n'+failures.length+'건. 생성물·수치는 `node squad/tools/wiki.mjs`로 고치고, 나머지는 문서를 고친 뒤 다시 실행하세요.');process.exitCode=1;}
    else console.log(cmd==='check'?'WIKI OK':'위키 갱신 완료. 새 파일은 git add 뒤 한 번 더 실행하세요.');
  }else if(cmd==='code'){
    if(!await showCode(args.join(' '))){console.log('그런 이름의 함수·값·파일이 없습니다: '+args.join(' '));process.exitCode=1;}
  }else if(cmd==='find'){
    const query=args.join(' '), code=/^[\w$./-]+$/.test(query)&&await showCode(query,true), hits=find(query,code?3:5);
    if(!hits.length&&code)return;
    if(!hits.length){console.log('일치 문서 없음. '+W+'/index.md의 질문 표에서 시작하세요.');process.exitCode=1;return;}
    for(const h of hits)console.log(h.title+(h.id?' ('+h.id+')':'')+'\n  '+h.file+(h.heading?' → “'+h.heading.replace(/<!--.*?-->/g,'')+'”':'')+'\n  '+h.line);
  }else if(cmd==='impact'){
    const strict=args.includes('--strict'), base=args.find(a=>!a.startsWith('--'))??'origin/main';
    const changed=git('diff','--name-only','-z',git('merge-base',base,'HEAD').trim()).split('\0').filter(Boolean);
    const rows=impact(changed);
    console.log(rows.length?'이 변경의 파일을 근거로 드는 손글 위키 '+rows.length+'개. 설명이 여전히 맞는지 읽고, 틀리면 같은 PR에서 고친다.':'영향받는 손글 위키 없음.');
    for(const r of rows)console.log('- '+short(r.file)+' ← '+r.hit.map(p=>p.replace(/^squad\/(?:assets\/)?/,'')).join(', '));
    const cited=new Set(walk(W).filter(f=>!f.includes('/wiki/code')).flatMap(f=>linksOf(f,read(f)).map(l=>l.target)));
    const fresh=changed.filter(p=>/^squad\/assets\/(?!pix\/).+\.js$/.test(p)&&!/generated/.test(p)&&existsSync(root+p)&&!cited.has(p)&&!inBase(base,p));
    const left=strict?unanswered(changed,git('log','--format=%B',base+'..HEAD')):[];
    if(left.length){
      console.log('\n막음: 이 PR이 바꾼 코드를 설명하는 문서 '+left.length+'개를 아직 답하지 않았다. 읽고 틀렸으면 고친다. 여전히 맞으면 커밋 메시지에 한 줄씩 남긴다.\n'+left.map(r=>'  위키 확인: '+path.basename(r.file,'.md')+' — <왜 그대로 맞는지>   ('+r.hit.map(x=>path.basename(x)).join(', ')+')').join('\n'));
      process.exitCode=1;
    }
    if(fresh.length)console.log('\n새 코드 파일인데 이를 설명하는 시스템 문서가 없음. 해당 시스템 문서의 ‘원본’에 추가한다.\n'+fresh.map(p=>'- '+p).join('\n'));
  }else{console.error('사용법: node squad/tools/wiki.mjs [build|check|find <말>|code <이름>|impact [기준]]');process.exitCode=2;}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===(await import('node:fs')).realpathSync(process.argv[1]))await main(process.argv.slice(2));
