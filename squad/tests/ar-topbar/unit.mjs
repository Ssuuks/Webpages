// 전 화면 공통 상단: 뒤로가 있는 메뉴 화면은 모두 topbar.js 하나를 쓰고, 화면마다 따로 만든 자원 칸이 되살아나지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const html=read('index.html'),main=read('assets/main.js');
const mounted=new Set(main.match(/const TOPBAR_SCREENS = new Set\(\[([^\]]+)\]/)[1].match(/scr\w+/g));
const sections=html.split(/(?=<section id="scr\w+")/).slice(1).map(text=>({id:text.match(/scr\w+/)[0],text}));
// 출격 카드는 전투 직전 카드라 상단이 없고, 생활 시설·주민 명부는 제품 메뉴에서 뺀 화면이다.
const EXEMPT=new Set(['scrCard','scrRoll']);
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
  // 홈의 넓은 배경이나 기능군의 제한된 셸을 기준으로 계산하지 않는다.
  const nav=css.match(/\.village-groups:not\(\[hidden\]\)\{([^}]+)\}/)[1];
  assert.match(town,/HOME = \{id:'home',name:'마을'\}/);
  assert.match(nav,/display:flex!important;flex-flow:row nowrap;gap:4px!important/);
  assert.match(css,/gap:2px;flex:1 1 0;width:0;min-width:0;height:62px/);
  assert.match(nav,/--ssd-nav-width:min\(100vw,var\(--ssd-menu-width\)\)/);
  assert.match(nav,/width:var\(--ssd-nav-width\);margin:auto calc\(\(100% - var\(--ssd-nav-width\)\) \/ 2\) 0/);
  assert.match(nav,/padding:8px calc\(var\(--ssd-nav-width\) \* \.0528\)/);
  assert.match(css,/:root\{--ssd-menu-width:520px\}/);
  assert.match(css,/max-width:var\(--ssd-menu-width\)/);
});
test('level-up lives in the campfire only; the lineup screen just leads there',()=>{
  const view=read('assets/trainingview.js'),lineup=view.slice(view.indexOf('function formation(box)'));
  assert.equal((view.match(/type: 'raise-lead'/g)||[]).length,1);
  assert.doesNotMatch(lineup,/raise-lead/);
  assert.match(lineup,/ctx\.openGrowth\(id\)/);
});
