// 전 화면 공통 상단: 뒤로가 있는 메뉴 화면은 모두 topbar.js 하나를 쓰고, 화면마다 따로 만든 자원 칸이 되살아나지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const html=read('index.html'),main=read('assets/main.js');
const mounted=new Set(main.match(/const TOPBAR_SCREENS = new Set\(\[([^\]]+)\]/)[1].match(/scr\w+/g));
const sections=html.split(/(?=<section id="scr\w+")/).slice(1).map(text=>({id:text.match(/scr\w+/)[0],text}));
// 출격 카드는 전투 직전 카드라 상단이 없고, 생활 시설·주민 명부는 제품 메뉴에서 뺀 화면이다.
const EXEMPT=new Set(['scrCard','scrDeco','scrRoll']);
test('every menu screen with a way back uses the shared top bar',()=>{
  for(const {id,text} of sections)if(text.includes('data-back')&&!EXEMPT.has(id)){
    assert.ok(mounted.has(id),id);
    assert.match(text,/<div class="sheet/,id);assert.match(text,/<h2/,id);
  }
  for(const id of mounted)assert.ok(sections.some(s=>s.id===id&&s.text.includes('data-back')),id);
});
test('menu screens carry no wallet of their own; the village and the shared bar are the only two',()=>{
  for(const {id,text} of sections)if(mounted.has(id))assert.doesNotMatch(text,/data-resource|coinchip|partchip/,id);
  assert.equal((html.match(/data-resource="stars"/g)||[]).length,1);
});
test('news is read in the one place every screen change passes, not per button',()=>{
  const show=main.slice(main.indexOf('function show(id) {'),main.indexOf('// Legacy internal'));
  assert.match(show,/\n  readNewsAt\(id\);/);
  assert.doesNotMatch(main.slice(main.indexOf('function openBuilding(b)'),main.indexOf('const markTownDot')),/readNewsAt/);
});
test('the village home has its own way to the title, outside the settings menu',()=>{
  const town=sections.find(s=>s.id==='scrTown').text;
  assert.match(town,/<header class="town-head">\s*<button id="btnLanding"[^>]*aria-label="타이틀로"/);
});
