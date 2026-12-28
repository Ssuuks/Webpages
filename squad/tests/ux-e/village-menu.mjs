import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {villageGroups,villageMenus,recordTabs,recordTitle,pastStoryGroups,campfirePastRecords} from '../../assets/townview.js';
import {UI_OWNER_COMMANDS} from '../../assets/app/commands.js';
import {createGame,legacyView} from '../../assets/app/game.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {narrativeSceneId} from '../../assets/domain/scene.js';

test('three stable village groups; unlock adds internal tabs only',()=>{
 const d=legacyView(appCatalog,createGame(appCatalog));
 const groups=flags=>villageGroups(d,flags);
 const ids=flags=>groups(flags).map(x=>x.id);
 assert.deepEqual(ids({settled:false,guardOpen:true,petOpen:true}),[]);
 assert.deepEqual(ids({settled:true}),['operations','training','social']);
 const unlocked={settled:true,guardOpen:true,endlessMapOpen:true};
 assert.deepEqual(ids(unlocked),ids({settled:true}));
 const tabs=(id,flags)=>groups(flags).find(x=>x.id===id).tabs.map(x=>x.id);
 assert.deepEqual(tabs('operations',{settled:true}),['levels']);
 assert.deepEqual(tabs('operations',{settled:true,guardOpen:true}),['levels','guard']);
 assert.ok(!tabs('operations',unlocked).some(x=>recordTabs.some(r=>r.id===x)));
 for(const r of recordTabs)assert.equal(villageMenus(d,unlocked).filter(x=>x.id===r.id).length,1);
 assert.deepEqual(tabs('training',{settled:true}),['status','hero','upg','ammo']); // SSD7(#613): 부대 현황이 훈련소 첫 탭
 assert.deepEqual(tabs('social',{settled:true}),['daily']);
 assert.deepEqual(recordTabs.map(t=>t.id),['past','log']);
 // No radio tab for the first ending or for a boss-free search.
 d.endSeen=1;assert.ok(!tabs('operations',unlocked).includes('pet'));
 d.endSeen=2;assert.ok(!tabs('operations',unlocked).includes('pet'));
 assert.deepEqual(tabs('operations',{settled:true,guardOpen:true}).slice(-1),['guard']);
 d.endless.best=1;
 assert.deepEqual(tabs('operations',unlocked).filter(x=>['guard','pet'].includes(x)),['guard','pet']);
 assert.deepEqual(tabs('operations',{settled:true}).slice(-1),['pet']);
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

// 2026-12-26 사용자 결정: 주민의 10%가 수비대 병력이므로 주민 수를 마을 첫 화면에도 늘 보인다. 들어가는 길은 작전본부 하나.
test('the village home always shows the residents and the guard; the way in stays in operations',()=>{
 const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
 const home=html.slice(html.indexOf('<section id="scrTown"'),html.indexOf('</section>',html.indexOf('<section id="scrTown"')));
 assert.doesNotMatch(home,/btnTownDefense/);
 assert.match(home,/id="townPop"/);assert.match(home,/id="btnTownLog"/);
 assert.match(readFileSync(new URL('../../assets/townview.js',import.meta.url),'utf8'),/'주민 '\+townPop\(d\).*' · 수비대 '\+guardN\(d\)/);
 assert.match(html.slice(html.indexOf('<section id="scrRaid"')),/id="rdPop"/);
});

test('past story separates current campfire conversations without deleting campaign scenes',()=>{
 const all=appCatalog.list('narrative-scene').map(d=>({id:narrativeSceneId(d),title:d.data.title,seen:true,catalog:true}));
 const before=JSON.stringify(all), groups=pastStoryGroups(appCatalog,all);
 const flat=kind=>groups[kind].flatMap(g=>g.entries.map(e=>e.id.replace('narrative-scene:','')));
 const story=flat('story'), village=flat('village'), both=[...story,...village];
 const leaves=c=>c.children?c.children.flatMap(leaves):[c];
 const duplicates=appCatalog.list('narrative-scene').filter(d=>d.data.trigger==='event'&&leaves(d.data.condition).some(c=>c.metric?.kind==='trigger-event'&&/^(daily|bond|camp|pair):/.test(c.value)));
 assert.equal(both.length,all.length-duplicates.length);
 assert.equal(new Set(both).size,both.length);
 assert.ok(duplicates.length>0);
 for(const d of duplicates)assert.ok(!both.includes(narrativeSceneId(d).replace('narrative-scene:','')));
 assert.ok(village.includes('br_cat_daily_19'),'C2 campaign scene is not a campfire event');
 assert.ok(village.includes('br_click_pair_penguin_01'));
 assert.ok(story.includes('join_fox')&&story.includes('ending2'));
 assert.equal(JSON.stringify(all),before);
 assert.deepEqual(story.slice(0,6),['prologue','join_mungchi','p01_ep2','br_fox_discover','boss_p01_l05','join_fox']);
 assert.ok(story.indexOf('c1p02_ep2')<story.indexOf('boss_p02_l10'));
 assert.ok(story.indexOf('boss_p02_l10')<story.indexOf('join_nabi'));
 assert.ok(village.indexOf('raid_form')<village.indexOf('br_p02_chief'));
 assert.deepEqual(groups.story.map(g=>g.title),['1장 · 모래 고개','1장 · 눈보라 기지','1장 · 무너진 도시','1장 · 버섯 숲','1장 · 용암 협곡','1장 · 한밤 놀이공원','2장 · 모래 고개','2장 · 눈보라 기지','2장 · 버섯 숲','2장 · 용암 협곡','2장 · 무너진 도시','2장 · 놀이공원']);
 const partial=all.filter(e=>['prologue','join_mungchi','br_mungchi_bond_01'].includes(e.id.replace('narrative-scene:','')));
 assert.deepEqual(pastStoryGroups(appCatalog,partial).story.flatMap(g=>g.entries.map(e=>e.id.replace('narrative-scene:',''))),['prologue','join_mungchi']);
 assert.deepEqual(pastStoryGroups(appCatalog,partial).village,[]);
 assert.deepEqual(pastStoryGroups(appCatalog,[]),{story:[],village:[]});
});

test('completed special conversations remain replayable in the matching campfire',()=>{
 const defs=appCatalog.list('narrative-scene'), ids=new Set(defs.map(narrativeSceneId));
 const found=campfirePastRecords(appCatalog,ids,'mungchi');
 assert.deepEqual(found.map(d=>d.id.split(':')[1]),['br_mungchi_camp_01','br_mungchi_camp_02','br_mungchi_camp_03']);
 assert.deepEqual(campfirePastRecords(appCatalog,new Set(),'mungchi'),[]);
 const foxId=narrativeSceneId(defs.find(d=>d.id==='narrative-scene:br_fox_camp_01'));
 const fox=campfirePastRecords(appCatalog,new Set([foxId]),'fox');
 assert.equal(fox.length,1);
 assert.deepEqual(campfirePastRecords(appCatalog,new Set([foxId]),'mungchi'),[]);
});
