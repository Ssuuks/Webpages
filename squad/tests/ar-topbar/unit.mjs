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
test('home sits first in the one shared bottom row, in the village and on every group screen',()=>{
  const town=read('assets/townview.js'),css=['assets/ssd7.css','assets/ux-r.css','assets/settlement.css','index.html'].map(read).join('\n');
  assert.match(town,/fillBottomNav\(list,\[HOME,\.\.\.groups\]/);
  assert.match(main,/fillBottomNav\(groupsNav,\[HOME,\.\.\.villageGroups\(data,townFlags\(\)\)\]/);
  // 크기 · 칸 수는 한 곳에서만 정한다: 화면별 규칙이 되살아나면 홈과 다른 화면의 크기가 다시 갈라진다.
  assert.equal((css.match(/\.village-groups:not\(\[hidden\]\)\{/g)||[]).length,1);
  assert.doesNotMatch(css,/town-nav-icon|town-service-button|#townFacilityList/);
});
test('level-up lives in the campfire only; the lineup screen just leads there',()=>{
  const view=read('assets/trainingview.js'),lineup=view.slice(view.indexOf('function formation(box)'));
  assert.equal((view.match(/type: 'raise-lead'/g)||[]).length,1);
  assert.doesNotMatch(lineup,/raise-lead/);
  assert.match(lineup,/ctx\.openGrowth\(id\)/);
});
