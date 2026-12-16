import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {villageMenus} from '../../assets/townview.js';
import {UI_OWNER_COMMANDS} from '../../assets/app/commands.js';
import {createGame,legacyView} from '../../assets/app/game.js';
import {appCatalog} from '../../assets/app/catalog.js';

test('static village: no pre-settlement menus; existing unlocked services are added',()=>{
 const d=legacyView(appCatalog,createGame(appCatalog));
 const ids=flags=>villageMenus(d,flags).map(x=>x.id);
 assert.deepEqual(ids({settled:false,guardOpen:true,petOpen:true}),[]);
 assert.deepEqual(ids({settled:true}),['hq','camp','lodge','life']);
 const opened=ids({settled:true,guardOpen:true,petOpen:true});
 assert.deepEqual(opened,['hq','camp','lodge','life','guard','fort','radio']);
 assert.equal(villageMenus(d,{settled:true}).find(x=>x.id==='camp').only,'');
});
test('player object placement is not an admissible product command or menu',()=>{
 assert.ok(!UI_OWNER_COMMANDS.M05.includes('place-decor'));
 assert.ok(!UI_OWNER_COMMANDS.M05.includes('unplace-decor'));
 const source=readFileSync(new URL('../../assets/townview.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/createTownWorld|createVD04TownWorld|createFirstCamp|world\.update|setOverview/);
 const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/id="decoSlots"|id="decoPlaceTab"|id="townOverview"/);
});
