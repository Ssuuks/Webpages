// UX-13: 화면 문구는 lore/GLOSSARY.md '화면 표준 용어'만 쓴다. 금지어의 원본은 그 표의 셋째 칸(백틱)이다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const ROOT=new URL('../../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,ROOT),'utf8');
export function bannedTerms(md){
  const part=md.split('### 화면 표준 용어')[1]?.split(/\n(?:#|\*\*대사)/)[0]??'';
  return part.split('\n').filter(l=>l.startsWith('|')).flatMap(l=>{
    const cell=l.split('|')[3]??'';
    return [...cell.matchAll(/`([^`]+)`/g)].map(m=>({bad:m[1],use:l.split('|')[1].trim()}));
  });
}
// 'L46'은 숫자만 다른 모든 꼴(L12, L${n})을 뜻한다
const pattern=bad=>/^L\d+$/.test(bad)?/(?<![A-Za-z0-9_$.'"-])L(?:\d+|\$\{)(?=[^'"`<]*[가-힣])/:new RegExp(bad.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
// 주석은 화면에 나오지 않는다. 줄 수는 지킨다
const code=s=>s.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,' ')).replace(/<!--[\s\S]*?-->/g,m=>m.replace(/[^\n]/g,' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g,'$1');
// 대사 · 이야기 원고와 지난 패치 노트는 용어집이 따로 다룬다
const STORY=/(^|\/)(patch|story)\.js$|^assets\/catalog\/|\.generated\.js$|^assets\/pix\//;
function files(dir='assets/'){
  return fs.readdirSync(new URL(dir,ROOT),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(dir+e.name+'/'):/\.js$/.test(e.name)&&!STORY.test(dir+e.name)?[dir+e.name]:[]);
}
export function findOldTerms(name,source,terms){
  return code(source).split('\n').flatMap((line,i)=>/[가-힣]/.test(line)?terms.filter(t=>pattern(t.bad).test(line)).map(t=>`${name}:${i+1} '${t.bad}' → '${t.use}'`):[]);
}
const terms=bannedTerms(read('lore/GLOSSARY.md'));

test('the glossary table supplies the banned terms',()=>{
  assert.ok(terms.length>=20,`용어표를 읽지 못했어요 (${terms.length}개)`);
  for(const bad of ['회차','병과 조','복구 의뢰','완전 위임'])assert.ok(terms.some(t=>t.bad===bad),bad);
});
test('an old term on screen is caught, comments and dialogue names are not',()=>{
  assert.equal(findOldTerms('x.js',"a.textContent='병과 조를 골라요';",terms).length,1);
  assert.equal(findOldTerms('x.js','t=`L${n} 클리어 필요`;',terms).length,1);
  assert.equal(findOldTerms('x.js',"// 병과 조는 옛말\n/* 회차 */ a='분대를 골라요';",terms).length,0);
});
test('screens use only the standard terms',()=>{
  const found=[...files(),'index.html'].flatMap(f=>findOldTerms(f,read(f),terms));
  assert.deepEqual(found,[],'용어집의 화면 표준 용어로 바꿔 주세요:\n'+found.join('\n'));
});
