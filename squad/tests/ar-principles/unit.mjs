// 사용자 원칙(PRINCIPLES.md)이 조용히 사라지지 않게 한다: 원칙에 연결된 시험이 지워지거나 이름이 바뀌면 실패한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {answers,drift,entries,isOff,linkedTests,testBlock} from '../../tools/principles.mjs';
const root=new URL('../../../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const rows=read('squad/PRINCIPLES.md').split('\n').filter(l=>/^\| [A-Z]\d+ \|/.test(l)).map(l=>{
  const [id,text,guard]=l.split('|').slice(1,-1).map(x=>x.trim());return {id,text,guard,cells:l.split('|').length};});

test('원칙마다 번호 · 내용 · 지키는 장치가 있고 번호가 빠지거나 겹치지 않는다',()=>{
  assert.ok(rows.length);
  // 확정된 최소 목록. 마지막 줄이나 절을 통째로 지워도 실패한다.
  const required={A:4,B:11,C:6,D:7,E:8,F:3};
  const last={};
  for(const {id,text,guard,cells} of rows){
    assert.equal(cells,5,id+': 표의 칸 수');assert.ok(text,id);
    assert.match(guard,/^(검사|화면$|사람$|없음$)/,id+': 지키는 장치');
    assert.ok(Object.hasOwn(required,id[0]),id+': 승인된 원칙 절');
    const n=+id.slice(1);assert.equal(n,(last[id[0]]??0)+1,id+': 원칙을 지우거나 바꾸는 것은 사용자만 정한다');last[id[0]]=n;
  }
  for(const [section,min] of Object.entries(required))assert.ok((last[section]??0)>=min,section+': 확정된 마지막 원칙 '+section+min+'이 사라졌다');
});
test('원칙과 판단 기준에 연결된 시험이 남아 있고, 켜져 있고, CI가 돌린다',()=>{
  const all=entries(read('squad/PRINCIPLES.md'));
  assert.ok(all.size-rows.length>=17,'확정된 판단 기준이 사라졌다');
  for(const {id,guard} of rows)assert.equal(guard.startsWith('검사'),linkedTests(guard).length>0,id+': 검사라고 적었으면 시험을 연결한다');
  for(const [key,line] of all)for(const {file,title} of linkedTests(line)){
    assert.ok(existsSync(new URL(file,root)),`${key}: ${file} 없음`);
    const block=testBlock(read(file),title);
    assert.ok(block,`${key}: ${file}에 “${title}” 시험이 없다. 이 시험은 사용자 원칙을 지킨다. 지우지 말고, 바꿨으면 PRINCIPLES.md도 고친다`);
    assert.ok(!isOff(block),`${key}: “${title}” 시험이 꺼져 있다`);
    const [,dir,name]=file.match(/^(.+)\/([^/]+)$/);
    assert.ok(name==='unit.mjs'||/\/ux-e$/.test(dir)||read(dir+'/unit.mjs').includes(`'./${name}'`),`${key}: ${file}을 CI가 돌리지 않는다`);
  }
});
test('원칙을 뒤집거나 장치를 낮추거나 시험을 약하게 만들면 잡고, 사용자 결정을 적어야 풀린다',()=>{
  const P='squad/PRINCIPLES.md',T='squad/tests/ar-x/unit.mjs';
  const md="- **시인성:** 바로 읽힌다\n| B2 | 평평하게 맞추지 않는다 | 없음 |\n| C1 | 계속 걷는다 | 검사: [ar-x](tests/ar-x/unit.mjs) “marches” |";
  const src="test('marches',()=>{\n  assert.ok(walk());\n});\ntest('other',()=>{});",base={[P]:md,[T]:src};
  const run=change=>drift(p=>base[p]??null,p=>({...base,...change})[p]??null).map(c=>c.kind+':'+c.key);
  assert.deepEqual(run({}),[]);
  assert.deepEqual(run({[P]:md.replace('맞추지 않는다','맞춘다')}),['변경:B2']);
  assert.deepEqual(run({[P]:md.replace('바로 읽힌다','꾸민다')}),['변경:시인성']);
  assert.deepEqual(run({[P]:md.replace(/\| 검사: .*/,'| 화면 |'),[T]:src.replace('marches','x')}),['변경:C1','시험:C1']);
  assert.deepEqual(run({[T]:src.replace('assert.ok(walk())','')}),['시험:C1']);
  assert.deepEqual(run({[T]:src.replace("'other',()=>{}","'other',()=>{assert.ok(1);}")}),[],'다른 시험은 상관없다');
  assert.deepEqual(run({[P]:md+'\n| B3 | 새 원칙 | 사람 |'}),['변경:B3'],'에이전트가 원칙을 더하는 것도 잡는다');
  assert.deepEqual(drift(()=>null,p=>base[p]??null),[],'처음 넣는 PR');
  assert.deepEqual([...answers('고침\n\n원칙 변경: B2 — 2026-12-29 사용자 결정\n원칙 시험: C1 —\n원칙 변경: 화면 안정성 — 사용자 결정')],['변경:B2','변경:화면 안정성'],'이유가 없으면 답이 아니다');
  assert.throws(()=>entries('| A1 | 가 | 사람 |\n| A1 | 나 | 사람 |'));
  for(const off of ["test('m',{skip:true},()=>{});","test('m', { todo: 'later' }, async()=>{});","test('m',t=>{\n  t.skip('x');\n});"])assert.ok(isOff(off),off);
  assert.ok(!isOff("test('m',()=>{\n  const o={skip:1};\n});"));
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
