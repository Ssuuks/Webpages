import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {villageGroups,villageMenus} from '../../assets/townview.js';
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
 assert.deepEqual(tabs('operations',{settled:true}),['levels','past','log']);
 assert.deepEqual(tabs('training',{settled:true}),['status','hero','upg','ammo']); // SSD7(#613): 부대 현황이 훈련소 첫 탭
 assert.deepEqual(tabs('social',{settled:true}),['bond','daily']);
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
