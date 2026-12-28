// 사용자 원칙(PRINCIPLES.md)이 조용히 사라지지 않게 한다: 원칙에 연결된 시험이 지워지거나 이름이 바뀌면 실패한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const root=new URL('../../../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const rows=read('squad/PRINCIPLES.md').split('\n').filter(l=>/^\| [A-Z]\d+ \|/.test(l)).map(l=>{
  const [id,text,guard]=l.split('|').slice(1,-1).map(x=>x.trim());return {id,text,guard,cells:l.split('|').length};});

test('원칙마다 번호 · 내용 · 지키는 장치가 있고 번호가 빠지거나 겹치지 않는다',()=>{
  assert.ok(rows.length);
  // 이 번호들은 사용자 지시로 확정된 최소 목록이다. 마지막 행/절 통째 삭제도 실패시킨다.
  const required={A:7,B:14,C:10,D:10,E:10,F:5};
  const last={};
  for(const {id,text,guard,cells} of rows){
    assert.equal(cells,5,id+': 표의 칸 수');assert.ok(text,id);
    assert.match(guard,/^(검사|화면$|사람$|없음$)/,id+': 지키는 장치');
    assert.ok(Object.hasOwn(required,id[0]),id+': 승인된 원칙 절');
    const n=+id.slice(1);assert.equal(n,(last[id[0]]??0)+1,id+': 원칙을 지우거나 바꾸는 것은 사용자만 정한다');last[id[0]]=n;
  }
  for(const [section,min] of Object.entries(required))assert.ok((last[section]??0)>=min,section+': 확정된 마지막 원칙 '+section+min+'이 사라졌다');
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
test('AGENTS.md의 첫 링크는 사용자 원칙이다',()=>{
  assert.equal(read('AGENTS.md').match(/\]\(([^)]+)\)/)[1],'squad/PRINCIPLES.md');
});

test('road check distinguishes seen but silent enemies, queue proximity and actual losses',async()=>{
  const {createRoadObserver}=await import('../../tools/road-check.mjs'),o=createRoadObserver();
  const entities=[{id:1,team:'enemy',targetMeta:{definitionId:'bfoe:cannon'}},{id:2,team:'enemy',targetMeta:{definitionId:'bfoe:spit'}}];
  const tick=(queue=[],z=4,phase='run',foes=entities)=>o.onTick({phase,foes,squad:{z}},{checkpoint:()=>({battle:{l2:{entities:foes,queue,acts:{a:{src:1},b:{src:1}}}}})});
  tick();
  assert.equal(o.facts().shots['bfoe:cannon'].seen,1);
  assert.equal(o.facts().shots['bfoe:spit'].shots,0);
  tick([{act:'a',kind:'pulse',fixed:true,oz:4}]);tick([{act:'a',kind:'pulse',fixed:true,oz:4}]);
  tick([],4); // 대기열에서 사라져도 실제 명중으로 간주하지 않는다.
  assert.deepEqual(o.facts().shots['bfoe:cannon'],{seen:1,shots:1,near:1,resolved:1,pending:0,troops:0});
  o.onCue({kind:'loss',role:'foe:cannon',amount:2});
  tick([{act:'b',kind:'pulse',fixed:true,oz:4}]);tick([],4,'arena');
  o.onCue({kind:'loss',role:'foe:cannon',amount:9}); // 길 이외의 손실 제외
  assert.deepEqual(o.facts().shots['bfoe:cannon'],{seen:1,shots:2,near:1,resolved:1,pending:1,troops:2});
});
