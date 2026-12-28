// 사용자 원칙(PRINCIPLES.md)이 조용히 사라지지 않게 한다: 원칙에 연결된 시험이 지워지거나 이름이 바뀌면 실패한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const root=new URL('../../../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const rows=read('squad/PRINCIPLES.md').split('\n').filter(l=>/^\| [A-Z]\d+ \|/.test(l)).map(l=>{
  const [id,text,guard]=l.split('|').slice(1,-1).map(x=>x.trim());return {id,text,guard,cells:l.split('|').length};});

test('원칙마다 번호 · 내용 · 지키는 장치가 있고 번호가 빠지거나 겹치지 않는다',()=>{
  assert.ok(rows.length);
  const last={};
  for(const {id,text,guard,cells} of rows){
    assert.equal(cells,5,id+': 표의 칸 수');assert.ok(text,id);
    assert.match(guard,/^(검사|화면$|사람$|없음$)/,id+': 지키는 장치');
    const n=+id.slice(1);assert.equal(n,(last[id[0]]??0)+1,id+': 원칙을 지우거나 바꾸는 것은 사용자만 정한다');last[id[0]]=n;
  }
});
test('원칙에 연결된 시험이 실제로 남아 있다',()=>{
  for(const {id,guard} of rows.filter(r=>r.guard.startsWith('검사'))){
    const links=[...guard.matchAll(/\]\((tests\/[^)]+)\) “([^”]+)”/g)];
    assert.ok(links.length,id+': 시험 연결이 없다');
    for(const [,file,title] of links){
      assert.ok(existsSync(new URL('squad/'+file,root)),`${id}: ${file} 없음`);
      const named=read('squad/'+file).split('\n').some(l=>/^\s*test\(/.test(l)&&l.includes(title));
      assert.ok(named,`${id}: ${file}에 “${title}” 시험이 없다. 이 시험은 사용자 원칙을 지킨다. 지우지 말고, 바꿨으면 PRINCIPLES.md도 고친다`);
    }
  }
});
test('AGENTS.md는 짧고, 첫 링크가 사용자 원칙이다',()=>{
  const text=read('AGENTS.md');
  assert.ok([...text].length<=3000,`AGENTS.md ${[...text].length}자`);
  assert.equal(text.match(/\]\(([^)]+)\)/)[1],'squad/PRINCIPLES.md');
});
