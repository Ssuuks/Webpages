import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {villageGroups,villageMenus,recordTabs,recordTitle} from '../../assets/townview.js';
import {UI_OWNER_COMMANDS} from '../../assets/app/commands.js';
import {createGame,legacyView} from '../../assets/app/game.js';
import {appCatalog} from '../../assets/app/catalog.js';

test('three stable village groups; unlock adds internal tabs only',()=>{
 const d=legacyView(appCatalog,createGame(appCatalog));
 const groups=flags=>villageGroups(d,flags);
 const ids=flags=>groups(flags).map(x=>x.id);
 assert.deepEqual(ids({settled:false,guardOpen:true,petOpen:true}),[]);
 assert.deepEqual(ids({settled:true}),['operations','training','social']);
 const unlocked={settled:true,guardOpen:true,petOpen:true,endlessMapOpen:true};
 assert.deepEqual(ids(unlocked),ids({settled:true}));
 const tabs=(id,flags)=>groups(flags).find(x=>x.id===id).tabs.map(x=>x.id);
 assert.deepEqual(tabs('operations',{settled:true}),['levels']);
 assert.deepEqual(tabs('operations',{settled:true,guardOpen:true}),['levels','guard','fort']);
 assert.ok(!tabs('operations',unlocked).some(x=>recordTabs.some(r=>r.id===x)));
 for(const r of recordTabs)assert.equal(villageMenus(d,unlocked).filter(x=>x.id===r.id).length,1);
 assert.deepEqual(tabs('training',{settled:true}),['status','hero','upg','ammo']); // SSD7(#613): 부대 현황이 훈련소 첫 탭
 assert.deepEqual(tabs('social',{settled:true}),['daily']);
 assert.deepEqual(recordTabs.map(t=>t.id),['past','log']);
 assert.deepEqual(tabs('operations',unlocked).filter(x=>['guard','fort','pet'].includes(x)),['guard','fort','pet']);
 assert.deepEqual(tabs('operations',{settled:true,guardOpen:true}).slice(-2),['guard','fort']);
 assert.deepEqual(tabs('operations',{settled:true,petOpen:true}).slice(-1),['pet']);
 assert.ok(!villageMenus(d,unlocked).some(x=>['deco','roll'].includes(x.id)));
 assert.ok(tabs('operations',unlocked).includes('dawn'));
 assert.equal(villageMenus(d,{settled:true}).find(x=>x.id==='ammo').only,'ammo');
});
test('player object placement is not an admissible product command or menu',()=>{
 assert.ok(!UI_OWNER_COMMANDS.M05.includes('place-decor'));
 assert.ok(!UI_OWNER_COMMANDS.M05.includes('unplace-decor'));
 const source=readFileSync(new URL('../../assets/townview.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/createTownWorld|createVD04TownWorld|createFirstCamp|world\.update|setOverview/);
 const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/id="decoSlots"|id="decoPlaceTab"|id="townOverview"|id="btnTownDecor"|id="btnRoll"/);
});

test('record labels keep authored titles and resolve manuscript keys for the full catalog',()=>{
 for(const def of appCatalog.list('narrative-scene')){
   const title=def.data.title;
   assert.doesNotMatch(recordTitle(title),/^[a-z0-9_]+$/);
   if(/[가-힣]/.test(title))assert.equal(recordTitle(title),title);
 }
 assert.equal(recordTitle('br_mungchi_daily_02'),'뭉치 · 일상 대화 2');
 assert.deepEqual(villageMenus({}, {settled:false}),[]);
});

// 2026-12-25 사용자 결정: 수비대는 작전본부에만, 주민 수는 방어 화면에만 둔다.
test('the village home repeats neither the guard tab nor the resident count',()=>{
 const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
 const home=html.slice(html.indexOf('<section id="scrTown"'),html.indexOf('</section>',html.indexOf('<section id="scrTown"')));
 assert.doesNotMatch(home,/btnTownDefense|townPop|주민 /);
 assert.match(home,/id="btnTownLog"/);
 assert.match(html.slice(html.indexOf('<section id="scrRaid"')),/id="rdPop"/);
});
