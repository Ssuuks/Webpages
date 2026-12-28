// 사용자 원칙(PRINCIPLES.md)이 말없이 바뀌는 것을 막는다.
//   node squad/tools/principles.mjs [기준]     기준(기본 origin/main)과 견줘 바뀐 원칙·판단 기준, 바뀐 원칙 시험을 보이고, 답이 없으면 실패한다
// 답은 커밋 메시지에 한 줄씩 남긴다.
//   원칙 변경: B2 — <사용자가 언제 무엇을 정했는지>
//   원칙 시험: C1 — <시험을 왜 고쳤고, 원칙을 여전히 지키는 까닭>
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url)),FILE='squad/PRINCIPLES.md';

/** 원칙 표의 줄(번호)과 판단 기준의 줄(이름)을 이름표 → 줄로 읽는다. 같은 이름표가 둘이면 거절한다. */
export function entries(md){
  const out=new Map();
  for(const raw of md.split('\n')){
    const line=raw.trim(),key=line.match(/^\| ([A-Z]\d+) \|/)?.[1]??line.match(/^- \*\*([^*:]+):\*\* \S/)?.[1];
    if(!key)continue;
    if(out.has(key))throw new Error('겹친 원칙: '+key);
    out.set(key,line);
  }
  return out;
}
/** 한 줄에 연결된 시험들. */
export const linkedTests=line=>[...line.matchAll(/\]\((tests\/[^)]+)\) “([^”]+)”/g)].map(([,file,title])=>({file:'squad/'+file,title}));
/** 시험 파일에서 제목이 맞는 시험 하나의 전체 글. 없으면 null. */
export function testBlock(source,title){
  const lines=source.split('\n'),i=lines.findIndex(l=>/^\s*test\(/.test(l)&&l.includes(title));
  if(i<0)return null;
  if(/\}\)*\);\s*$/.test(lines[i]))return lines[i];
  const pad=lines[i].match(/^\s*/)[0],end=lines.findIndex((l,j)=>j>i&&l.startsWith(pad+'})'));
  return lines.slice(i,end<0?lines.length:end+1).join('\n');
}
/** 시험이 꺼져 있나(skip · todo). */
export const isOff=block=>/\{[^{}]*\b(?:skip|todo)\b[^{}]*\}\s*,/.test(block.split('=>')[0])||/\bt\.(?:skip|todo)\(/.test(block);

/** 바뀐 원칙과 바뀐 원칙 시험. before·after는 경로를 받아 글이나 null을 준다. */
export function drift(before,after){
  const old=before(FILE);if(old===null)return [];
  const was=entries(old),now=entries(after(FILE)??''),out=[];
  for(const key of new Set([...was.keys(),...now.keys()])){
    const a=was.get(key)??null,b=now.get(key)??null;
    if(a!==b)out.push({kind:'변경',key,before:a,after:b});
    // 지금 연결만 보면 연결을 떼면서 시험을 약하게 만드는 것을 놓친다
    for(const {file,title} of linkedTests(a??'')){
      const x=testBlock(before(file)??'',title),y=testBlock(after(file)??'',title);
      if(x!==y)out.push({kind:'시험',key,before:title,after:y===null?null:title,file});
    }
  }
  return out;
}
/** 커밋 메시지에서 이유까지 적어 답한 것. */
export const answers=log=>new Set([...log.matchAll(/^원칙 (변경|시험): *([^—\n]+?) *— *(\S.*)$/gm)].map(m=>m[1]+':'+m[2]));

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  const git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:1<<28,stdio:['ignore','pipe','pipe']});
  const base=git('merge-base',process.argv[2]??'origin/main','HEAD').trim();
  const before=p=>{try{return git('show',base+':'+p);}catch{return null;}},after=p=>existsSync(root+p)?readFileSync(root+p,'utf8'):null;
  if(before(FILE)===null)console.log('기준에 원칙 표가 없다. 처음 넣는 PR이라 견줄 것이 없다.');
  else{
    const changed=drift(before,after),ok=answers(git('log','--format=%B',base+'..HEAD')),left=changed.filter(c=>!ok.has(c.kind+':'+c.key));
    if(!changed.length)console.log('바뀐 원칙 없음.');
    for(const c of changed){
      console.log(`\n${left.includes(c)?'✗':'확인됨'} 원칙 ${c.kind}: ${c.key}${c.file?' ('+c.file+')':''}`);
      console.log('  전: '+(c.before??'(없음)')+'\n  후: '+(c.after??'(사라짐)'));
    }
    if(left.length){
      console.log('\n막음: 사용자 원칙은 사용자만 바꾼다. 사용자가 정한 것이면 커밋 메시지에 한 줄씩 남긴다. 아니면 되돌린다.\n'+[...new Set(left.map(c=>`  원칙 ${c.kind}: ${c.key} — `+(c.kind==='변경'?'<사용자가 언제 무엇을 정했는지>':'<왜 고쳤고, 원칙을 여전히 지키는 까닭>')))].join('\n'));
      process.exitCode=1;
    }
  }
}
