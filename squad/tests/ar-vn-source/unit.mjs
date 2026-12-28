import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildProduct,sourceBlock,parseSource,fingerprint,makeDefinitions,preserveReviewedVisuals} from '../../tools/build-narrative.mjs';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {VN_STILLS,poseVisual} from '../../assets/vn-pose.js';
import {selectVNVisual} from '../../assets/vn-player.js';
import {applySlots} from '../../tools/lib/vn-art-slots.mjs';
import {C02_PREVIEW_REGIONS} from '../../assets/catalog/c02-vn.generated.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {SCENES} from '../../assets/story.js';
import {narrativeSceneId} from '../../assets/domain/scene.js';
import {RAID_AT} from '../../assets/c1.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const manifest=JSON.parse(read('work/base-remaster/narrative-intake.json'));
test('runtime definitions match approved sources + staged visuals',()=>{
 assert.equal(buildProduct(),read('assets/catalog/narrative-product.js'));
 const defs=productNarrativeDefinitions();
 assert.equal(defs.length,manifest.entries.length);
 assert.equal(defs.length,422);
 assert.ok(manifest.entries.filter(e=>e.source.kind==='cast').every(e=>['VN-I02-user-approved-C1','user-approved-2026-12-26-bond','user-approved-2026-12-26-daily','user-approved-2026-12-27-bangul','user-approved-2026-12-27-bond-repeat','pending-user-merge-2026-12-28'].includes(e.source.approval)));
 for(const d of defs){
  assert.equal(d.namespace,'narrative-scene');
  assert.ok(d.data.frames.every(f=>f.visual.background||f.visual.cg));
 }
 for(const id of ['narrative-scene:prologue','narrative-scene:c1p02_ep0','narrative-scene:br_p03_city_entry','narrative-scene:br_p04_forest_entry','narrative-scene:br_p05_volcano_entry','narrative-scene:c1p06_ep1'])
  assert.ok(defs.some(d=>d.id===id),id);
 for(const id of ['br_cat_discover','br_sprite_discover','br_puppy_discover','br_eutteum_discover'])
  assert.ok(defs.some(d=>d.id==='narrative-scene:'+id),id);
 for(const id of ['br_mungchi_discover','br_newt_discover'])
  assert.ok(!defs.some(d=>d.id==='narrative-scene:'+id),id);
 const first=manifest.entries.find(e=>e.id==='prologue'),firstDef=defs.find(d=>d.id==='narrative-scene:prologue');
 const rows=parseSource(sourceBlock(read(first.source.path),first),first,manifest.voices);
 assert.deepEqual(firstDef.data.frames.map(({who,text})=>({who,text})),rows);
 assert.deepEqual(firstDef.data.condition,{kind:'all',children:[
  {kind:'compare',metric:{kind:'max-cleared-level'},op:'eq',value:0},
  {kind:'compare',metric:{kind:'trigger-cycle'},op:'eq',value:1},
 ]});
});
test('source edits and duplicate or misaligned stage IDs fail closed',()=>{
 const readChanged=p=>read(p).replace('저도 식당을 좀 넓히고 싶어요.','수정된 대사.');
 assert.throws(()=>makeDefinitions(manifest,readChanged,()=>36,()=>{}),/Source changed/);
 const duplicate=structuredClone(manifest);duplicate.entries.push(duplicate.entries[0]);
 assert.throws(()=>makeDefinitions(duplicate,read,()=>36,()=>{}),/duplicate ID/);
 const bad=structuredClone(manifest);bad.entries[0].visuals.pop();
 assert.throws(()=>makeDefinitions(bad,read,()=>36,()=>{}),/Frame\/visual count mismatch/);
});
test('all 422 scenes use authored VN-I03 direction data in the product catalog',()=>{
 const defs=productNarrativeDefinitions();
 assert.equal(manifest.entries.length,422);
 assert.ok(manifest.entries.every(e=>e.visualDirection==='VN-I03'),manifest.entries.filter(e=>e.visualDirection!=='VN-I03').map(e=>e.id).join(', '));
 for(const e of manifest.entries){
  const def=defs.find(d=>d.id==='narrative-scene:'+e.id);
  assert.ok(def,e.id);
  const staged=applySlots(e.id,def.data.frames.map((f,i)=>({...f,visual:e.visuals[i]})));
  assert.deepEqual(def.data.frames.map(f=>f.visual),staged.map(f=>f.visual),e.id);
 }
});
test('approved spoken lines survive parsing and cmd never receives a portrait slot',()=>{
 const defs=productNarrativeDefinitions();
 const closedDoor=defs.find(d=>d.id==='narrative-scene:br_fox_discover').data.frames;
 const frames=defs.flatMap(d=>d.data.frames);
 const has=(who,text)=>assert.ok(frames.some(f=>f.who===who&&f.text.includes(text)),who+': '+text);
 assert.ok(frames.some(f=>f.who==='resident'&&f.text.includes('마을은 저희가 지킬게요.')));
 has('mungchi','오늘 안내를 맡은…');
 has('fox','안내한다면서요. 밥 파는 데부터 알려 줘요.');
 has('fox','…둘이 연습했어요?');
 has('fox','뭉치 씨, 진짜 여기서 일했던 거 아니에요?');
 has('fox','그래서요? 둘만 보낼 줄 알았어요?');
 has('fox','그래요, 가 봐요. 틀리면 뭉치 씨 고기는 이슬이 거예요.');
 assert.ok(frames.every(f=>!(f.visual.actors??[]).some(a=>a.who==='cmd')));
 assert.deepEqual(frames.filter(f=>f.visual.cg==='prologue-awakening'&&Object.hasOwn(VN_STILLS,f.who)).map(f=>f.who),['mungchi','mungchi']);
 // The night broadcast is a voice, never a person: mid-screen words, nobody standing there (2026-12-28 user decision).
 const heard=[...frames,...C02_PREVIEW_REGIONS.flatMap(r=>r.scenes.flatMap(x=>x.frames))].filter(f=>f.who==='bcast');
 assert.equal(heard.length,7);
 for(const f of heard)assert.deepEqual([f.type,f.blackout,f.visual.actors??[]],['center_text',false,[]],f.text);
 for(const f of frames)if(!closedDoor.includes(f)&&f.who!=='bcast'&&f.who!=='cmd'&&Object.hasOwn(VN_STILLS,f.who)&&!f.visual.cg)assert.ok(f.visual.actors.some(a=>a.who===f.who),f.who+': '+f.text);
});
test('scenario production notes stay out of runtime dialogue while neighboring narration remains',()=>{
 const frameText=id=>productNarrativeDefinitions().find(d=>d.id==='narrative-scene:'+id).data.frames.map(f=>f.text).join('\n');
 const cases=[
  ['dawn1_2','빙수가 길을 비켰다. 돌던 레이더가 느려졌다.'],
  ['c1p03_ep7','이번엔 먹을 거 찾으러 가자!'],
  ['c1p04_ep6','어디선가 개구리가 울었다.'],
  ['c1p04_ep8','이슬의 천이 깨끗하게 널려 있었다.'],
 ];
 const text=cases.map(([id,neighbor])=>{const content=frameText(id);assert.ok(content.includes(neighbor),id+' neighboring prose');return content;}).join('\n');
 for(const note of ['정확한 구조 인원은 판 결과와 독립적으로 단정하지 않음','판 안 대사 없음','미현장 시 생략','과거 가족 대체/입양/연애 아님','P04 인수·중복 금지'])assert.ok(!text.includes(note),note);
});
test('C1 arrival and finale scenes run only in their authored phase',()=>{
 const defs=productNarrativeDefinitions(),scene=id=>defs.find(d=>d.id==='narrative-scene:'+id).data;
 const max=(id)=>scene(id).condition.children.find(x=>x.metric?.kind==='max-cleared-level')?.value;
 const text=id=>scene(id).frames.map(f=>f.text).join('\n');
 assert.equal(scene('p01_ep2').trigger,'card');
 assert.equal(scene('p01_ep2').frames.length,6);
 assert.ok(!text('p01_ep2').includes('자발적으로 동행'));
 assert.ok(!text('p01_ep2').includes('다음엔 네가 앞장서'));
 assert.equal(scene('join_fox').trigger,'event');
 assert.ok(scene('join_fox').condition.children.some(x=>x.metric?.kind==='trigger-event'&&x.value==='join:fox'));
 const foxJoin=scene('join_fox').frames;
 assert.match(foxJoin.slice(-3,-1).map(f=>f.text).join(' '),/그럼 저도 갈게요/);
 assert.equal(foxJoin.at(-1).who,'mungchi');
 assert.equal(foxJoin.at(-1).text,'좋아! 같이 가자, 모루.');
 assert.equal(scene('p01_ep3').trigger,'card');
 assert.ok(text('p01_ep3').includes('길 좀 열어 주세요'));
 assert.ok(!text('p01_ep3').includes('부대는 고개 보건소'));
 assert.equal(scene('br_bori_discover').trigger,'after');
 assert.equal(max('br_bori_discover'),10);
 assert.deepEqual(scene('c1p02_ep2').frames.map(f=>f.text).slice(1,4),['탕!','녀석이 쓰러졌다. 우리는 아무도 쏘지 않았다.','“어? 누가 쐈어?”']);
 assert.ok(!text('c1p02_ep2').includes('승리 뒤'));
 assert.equal(scene('c1p02_ep2_after').trigger,'after');
 assert.equal(max('c1p02_ep2_after'),25);
 assert.ok(scene('join_nabi').condition.children.some(x=>x.metric?.kind==='trigger-event'&&x.value==='join:nabi'));
 assert.equal(scene('c1p03_ep4').trigger,'card');
 assert.ok(!text('c1p03_ep4').includes('금관 파괴'));
 assert.equal(scene('c1p03_ep4_after').trigger,'after');
 assert.equal(max('c1p03_ep4_after'),55);
 for(const [id,L] of [['c1p04_ep6',75],['c1p05_ep6',95]]){
  assert.equal(scene(id).trigger,'after',id);
  assert.equal(max(id),L,id);
 }
});
test('all generated frame text is free of authored production instructions',()=>{
 const frames=productNarrativeDefinitions().flatMap(d=>d.data.frames);
 assert.equal(frames.length,2310);
 const opening=productNarrativeDefinitions().find(d=>d.id==='narrative-scene:prologue').data.frames;
 assert.equal(opening.length,9);
 assert.match(opening[0].text,/서른아홉/);
 assert.equal(opening[0].visual.background,'black');
 assert.deepEqual(opening.slice(1,4).map(frame=>frame.visual),Array.from({length:3},()=>({cg:'prologue-awakening'})));
 assert.ok(opening.slice(4).every(frame=>frame.visual.background==='p01-dawn'));
 assert.deepEqual(opening.at(-1).visual.actors,[]);
 const blocked=[
  '미편성·미보유 시에도 목격 내용을 전달받아 성립하는 대안 적용',
  '정확한 구조 인원은 판 결과와 독립적으로 단정하지 않음',
  '실제 판 결과와 독립 구조 인원 단정 금지',
  '선택 미열람은 본편 진실 공개와 무관','2회차 회수는 총괄','HOLD','집필 지침','runtimeMapping','sceneID','VN-I03','C1-P01','C2 공개 가드',
 ];
 for(const note of blocked)assert.ok(!frames.some(f=>f.text.includes(note)),note);
});
test('the 17 named-boss aftermath links use general forms and six regional conclusions use king forms',()=>{
 const defs=productNarrativeDefinitions(),entries=manifest.entries;
 const expected=[
  ['boss_p01_l05','urak',5],['boss_p01_l10','urak',10],
  ['boss_p02_l05','bingsu',20],['boss_p02_l10','bingsu',25],['boss_p02_l15','bingsu',30],
  ['boss_p03_l05','jangchang',40],['boss_p03_l10','jangchang',45],['boss_p03_l15','jangchang',50],
  ['boss_p04_l05','bogeul',60],['boss_p04_l10','bogeul',65],['boss_p04_l16','bogeul',71],
  ['boss_p05_l05','hareuruk',80],['boss_p05_l10','hareuruk',85],['boss_p05_l16','hareuruk',91],
  ['boss_p06_l05','gomgom',100],['boss_p06_l11','gomgom',106],['boss_p06_l15','gomgom',110],
 ];
 const links=entries.filter(e=>e.id.startsWith('boss_p'));
 assert.equal(links.length,17);
 for(const [id,who,level] of expected){
  const entry=entries.find(e=>e.id===id),def=defs.find(d=>d.id==='narrative-scene:'+id);
  assert.ok(entry&&def,id);
  assert.equal(entry.runtime.trigger,'after',id);
  assert.equal(def.data.condition.children.find(x=>x.metric?.kind==='max-cleared-level')?.value,level,id);
  const actors=def.data.frames.flatMap(f=>f.visual.actors??[]).filter(a=>a.who===who);
  assert.ok(actors.length,id+' portrait');
  assert.ok(def.data.frames[0].visual.actors.some(a=>a.who===who),id+' first encounter frame portrait');
  assert.ok(actors.every(a=>a.art==='fullbody.'+who+'.vn.general'),id+' general form');
  assert.ok(!actors.some(a=>a.art==='fullbody.'+who+'.vn.king'),id+' must not reveal king form');
 }
 const conclusions=[['p01_boss','urak'],['dawn1_2','bingsu'],['c1p03_ep4','jangchang'],['c1p04_ep6','bogeul'],['c1p05_ep5','hareuruk'],['br_p06_empty_costume','gomgom']];
 for(const [id,who] of conclusions){
  const def=defs.find(d=>d.id==='narrative-scene:'+id),actors=def?.data.frames.flatMap(f=>f.visual.actors??[]).filter(a=>a.who===who)??[];
  assert.ok(actors.length,id+' final portrait');
  // Before the last fight the usual form turns into the king on screen, once, with a flash. After the fight it is the king throughout.
  const king=actors.map(a=>a.art==='fullbody.'+who+'.vn.king'),turn=king.indexOf(true);
  assert.ok(turn>=0&&king.slice(turn).every(Boolean),id+' final form');
  if(def.data.trigger==='card'){
   assert.ok(turn>0,id+' starts in the usual form');
   const at=def.data.frames.find(f=>(f.visual.actors??[]).some(a=>a.art==='fullbody.'+who+'.vn.king'));
   assert.match(at.text,/보랏빛/,id);assert.ok(at.effects.some(e=>e.type==='flash'),id+' flashes');
  }
 }
});
test('VN-I03 visuals follow unique speaker/text matches when frames move or change',()=>{
 const first={background:'p01-pass',actors:[{who:'mungchi',slot:'center',art:'clean:mungchi',expression:'happy'}]};
 const second={background:'p01-rest-stop',actors:[{who:'fox',slot:'center',art:'clean:fox',expression:'serious'}]};
 const prior={id:'a',source:{fingerprint:'0123456789abcdef'},visualDirection:'VN-I03',visuals:[first,second]};
 const oldDef={id:'narrative-scene:a',source:'lore/SCENARIO.md:1 #0123456789abcdef',data:{frames:[
  {who:'mungchi',text:'first line',visual:first},{who:'fox',text:'second line',visual:second},
 ]}};
 const fresh={id:'a',source:{fingerprint:'changed'},visuals:[{background:'auto-a',actors:[]},{background:'auto-inserted',actors:[]},{background:'auto-b',actors:[]}],visualRows:[
  {who:'fox',text:'second line'},{who:'mungchi',text:'edited line'},{who:'mungchi',text:'first line'},
 ]};
 const result=preserveReviewedVisuals([fresh],[prior],[oldDef])[0];
 assert.equal(result.visuals[0].background,'p01-rest-stop');
 assert.equal(result.visuals[1].background,'auto-inserted');
 assert.equal(result.visuals[2].background,'p01-pass');
 assert.equal(result.visualRows.length,3);
});
test('ambiguous repeated frames do not inherit the wrong authored visual',()=>{
 const visualA={background:'p01-pass',actors:[]},visualB={background:'p01-rest-stop',actors:[]};
 const prior={id:'a',source:{fingerprint:'0123456789abcdef'},visualDirection:'VN-I03',visuals:[visualA,visualB]};
 const oldDef={id:'narrative-scene:a',source:'lore/SCENARIO.md:1 #0123456789abcdef',data:{frames:[
  {who:'mungchi',text:'repeat',visual:visualA},{who:'mungchi',text:'repeat',visual:visualB},
 ]}};
 const fresh={id:'a',visuals:[{background:'fresh',actors:[]}],visualRows:[{who:'mungchi',text:'repeat'}]};
 assert.equal(preserveReviewedVisuals([fresh],[prior],[oldDef])[0].visuals[0].background,'fresh');
});
test('real cast YAML parses approved original lines and rejects reference-only',()=>{
 const path='work/base-remaster/cast/mungchi.md',raw=read(path);
 const e={id:'join_mungchi',source:{kind:'cast',path}};
 const block=sourceBlock(raw,e),rows=parseSource(block,e,manifest.voices);
 assert.ok(rows.length>1);assert.equal(rows[2].who,'mungchi');
 assert.equal(rows[2].text,'어? 한 명 더 있었어?');
 const other={id:'br_mungchi_discover',source:{kind:'cast',path}};
 assert.throws(()=>parseSource(sourceBlock(raw,other),other,manifest.voices),/not approved/);
 const entry={...e,publish:true,source:{...e.source,fingerprint:fingerprint(block.text)},runtime:{title:'fixture',trigger:'after',priority:0,condition:{kind:'always'}},visuals:rows.map(()=>({background:'camp',actors:[]}))};
 const defs=makeDefinitions({...manifest,entries:[entry]},read,()=>1,()=>{});
 assert.deepEqual(defs[0].data.frames.map(({who,text})=>({who,text})),rows);
});

test('P03 city entry and L45 transport follow the actual sortie and join order',()=>{
 const scenes=productNarrativeDefinitions(),get=id=>scenes.find(x=>x.id==='narrative-scene:'+id).data;
 assert.ok(get('br_p03_city_entry').frames.every(f=>f.visual.background==='town-camp-soup'));
 const pre=get('br_cat_sortie'),join=get('join_cat'),home=get('c1p03_ep2');
 assert.equal(pre.trigger,'card');assert.equal(pre.condition.children.find(x=>x.metric.kind==='trigger-level').value,45);
 assert.equal(join.trigger,'event');
 assert.ok(join.frames[0].text.includes('자재가 가득 실렸다'));
 assert.equal(home.trigger,'after');assert.equal(home.condition.children.find(x=>x.metric?.kind==='max-cleared-level').value,47);
 assert.ok(home.frames[0].text.includes('지붕이 올라갔다'));
 assert.ok(!home.frames.some(f=>f.text==='방어 장비 자재 확보.'));
});

test('P03 L15 stages the approved encounter before the battle and outcome before the return',()=>{
 const defs=productNarrativeDefinitions();
 const get=id=>defs.find(def=>def.id==='narrative-scene:'+id).data;
 const encounter=get('p03_l15_boss_encounter'),outcome=get('boss_p03_l15'),returnScene=get('c1p03_ep3');
 const eq=(kind,value)=>({kind:'compare',metric:{kind},op:'eq',value});
 const condition=(...children)=>({kind:'all',children});
 assert.equal(encounter.trigger,'card');
 assert.deepEqual(encounter.condition,condition(eq('trigger-cycle',1),eq('trigger-level',50),eq('max-cleared-level',49)));
 assert.equal(encounter.frames[0].text,'방어 장비를 실으려는데 와장창이 또 나타났다.');
 assert.equal(encounter.frames.at(-1).text,'없던 거!! 다 뽑아!! 원래대로!!');
 assert.ok(encounter.frames.some(f=>f.who==='cat'),'the quarrel is with Jjokji');
 assert.ok(encounter.frames.every(f=>f.visual.actors.some(a=>a.art==='fullbody.jangchang.vn.general')));
 for(const post of [outcome,returnScene]){
  assert.equal(post.trigger,'after');
  assert.deepEqual(post.condition,condition(eq('trigger-cycle',1),eq('max-cleared-level',50)));
 }
 assert.deepEqual(outcome.frames.map(f=>f.text),['방어 장비를 챙겼다. 와장창이 표지판을 전부 안고 달아났다.','제 표지판!!','또 만들면 되지!','…이번엔 더 깊이 박겠습니다.']);
 assert.match(returnScene.frames[0].text,/장비를 싣고 돌아왔다/);
 assert.ok(outcome.priority<returnScene.priority);
});

test('Mungchi acquisition keeps the dialogue and uses only the transparent still',()=>{
 const defs=productNarrativeDefinitions();
 const frames=defs.find(d=>d.id==='narrative-scene:join_mungchi').data.frames;
 const frame=frames.find(f=>f.who==='mungchi'&&/여기 자리 있어/.test(f.text));
 assert.equal(frame.visual.actors[0].art,'clean:mungchi');
 assert.ok(defs.every(d=>d.data.frames.every(f=>!f.visual?.cgMotion&&!f.visual?.actors?.some(a=>a.motion))));
});

test('C01 reveals, joins, and authored camp replies obey their revised boundaries',()=>{
 const definitions=productNarrativeDefinitions();
 const s=id=>definitions.find(d=>d.id==='narrative-scene:'+id).data;
 const t=id=>s(id).frames.map(f=>f.text).join('\n');
 const value=(id,key)=>s(id).condition.children.find(x=>x.metric?.kind===key)?.value;
 const pairs=[
  [35,'c1p02_bingsu_before','dawn1_2'],
  [40,'c1p03_cat_before','br_cat_discover'],
  [95,'c1p05_ep5','c1p05_ep6'],
  [106,'c1p06_ep4','c1p06_theatre_after'],
  [110,'c1p06_memory_before','confession'],
 ];
 for(const [L,pre,post] of pairs){
  assert.equal(s(pre).trigger,'card',pre);
  assert.equal(value(pre,'trigger-level'),L,pre);
  assert.equal(s(post).trigger,'after',post);
  assert.equal(value(post,'max-cleared-level'),L,post);
 }
 assert.doesNotMatch(t('br_p06_empty_costume'),/빈 탈|안은 비어|쓰러지고 탈/);
 assert.match(t('c1p06_empty_costume_after'),/안은 비어 있(?:다|었다)/);
 assert.equal(value('c1p06_empty_costume_after','max-cleared-level'),115);
 // The mask is what the L115 win leaves behind; the ending is the feast and the gift. The days-later wrap-up waits for C02.
 assert.equal(s('c1p06_empty_costume_after').trigger,'after');assert.ok(s('ending1').priority<s('br_eutteum_discover').priority);
 assert.equal(s('c1p06_ep9').trigger,'after');assert.equal(value('c1p06_ep9','trigger-cycle'),2);assert.equal(value('c1p06_ep9','max-cleared-level'),3);
 // The pierce ammo opens with the ending, so the one who brings it must be there. Support opens at the C02 departure, not here.
 assert.equal(s('br_eutteum_discover').trigger,'ending');assert.match(t('br_eutteum_discover'),/선물이야[\s\S]*관통탄/);
 assert.doesNotMatch(t('c1p06_ep9'),/같이 나갈 수 있어/);
 // Jjallang says why she stays, and C02 picks up from the same sign.
 assert.match(t('c1p06_empty_costume_after'),/치우고 갈게[\s\S]*팻말을 뒤집었다/);
 // Bingsu's two C01 hints are the ones C02 answers. The gap in the radio log had no answer, so it stays out.
 assert.doesNotMatch(t('dawn1_2'),/무전 기록|대침식|돌아봤다/);
 assert.match(t('boss_p02_l15'),/교대 왔다!.*……교대 아니야/s);
 assert.match(t('c1p02_bingsu_before'),/점호!! 하나!!\n아무도 대답하지 않았다/);
 // Hareuruk is only a familiar habit and a nickname in C01; that the two worked together waits for C02.
 assert.match(t('c1p05_ep2'),/곱슬머리!! 하나 더!!\n……허허\. 어디서 많이 듣던 소린데/);
 assert.match(t('boss_p05_l10'),/잘했어!! 하나 더!!/);
 assert.doesNotMatch(['c1p05_ep2','boss_p05_l10','boss_p05_l16','c1p05_ep5','c1p05_ep6'].map(t).join('\n'),/저 소리 믿고|책임자|고개를 끄덕/);
 assert.match(t('c1p05_ep6'),/보랏빛이 걷혔다\.\n……벌써 끝났어\?.*20:41.*기록은 버리는 게 아니에요/s);
 // No ember character was ever introduced, so nobody may talk about one as if the boss survived small.
 assert.ok(!definitions.some(d=>d.data.frames.some(f=>/불씨/.test(f.text))));
 // Chapter one only shows that a gravestone exists; what is written on it belongs to chapter two.
 assert.ok(!definitions.some(d=>d.id==='narrative-scene:dawn1_4'));
 const forest=definitions.filter(d=>/^narrative-scene:(boss_p04_|c1p04_|br_p04_|br_sprite_discover|join_sprite)/.test(d.id));
 assert.equal(forest.length,18);
 for(const d of forest)assert.doesNotMatch(d.data.frames.map(f=>f.text).join('\n'),/이름|돌아오지 못한|퍼레이드|추모|언니|사상자/,d.id);
 // 이슬's catchphrase starts at the first meeting, after she falls for a prank and gets teased for it.
 for(const id of ['br_sprite_discover','c1p04_ep2','boss_p04_l10']){
  const fs=s(id).frames,at=fs.findIndex(f=>f.text==='……이슬은 이 일을 기억할 것입니다.');
  assert.ok(at>0&&fs[at-1].who==='mungchi'&&/푸하하/.test(fs[at-1].text),id);
 }
 assert.ok(definitions.every(d=>d.data.frames.every(f=>!f.text.includes('금관'))));
 assert.ok(s('dawn1_1').frames[1].visual.actors.some(a=>a.who==='urak'));
 assert.deepEqual(s('dawn1_1').frames[2].visual.actors,[]);
 // "Come eat" and "that way, let's go" lead straight into the next scene, so no battle may sit between them.
 for(const [mate,join,follow] of [
  ['nabi','join_nabi','c1p02_nabi_bingsu'],
  ['penguin','br_penguin_join','c1p02_ep3'],
  ['penguin','br_penguin_join','c1p02_penguin_bingsu'],
  ['sprite','join_sprite','c1p04_ep3'],
 ]){
  assert.equal(value(follow,'trigger-event'),'join:'+mate);
  assert.deepEqual(s(follow).condition,s(join).condition);
  assert.ok(s(join).priority<s(follow).priority);
 }
 // The new roof is days later, so it plays after a later win, and only once 쪽지 joined.
 for(const [mate,L,follow] of [['cat',47,'c1p03_ep2']]){
  assert.equal(s(follow).trigger,'after',follow);assert.equal(value(follow,'max-cleared-level'),L,follow);
  assert.ok(s(follow).condition.children.some(x=>x.fact?.kind==='member-owned'&&x.fact.id==='mate:'+mate),follow);
 }
 const camp=(mate,n)=>s('br_'+mate+'_camp_0'+n).camp.choices;
 for(let n=1;n<=3;n++){
  const answers=camp('penguin',n);
  assert.equal(answers.length,2);
  assert.deepEqual(answers.map(x=>x.big),[true,false]);
  assert.ok(answers.every(c=>c.reply&&!c.choice.includes('번째 답변')));
 }
 assert.equal(camp('penguin',3)[0].reply,'…약속이에요. 오버.');
 assert.doesNotMatch(t('br_cat_bond_03'),/직접 쳤|경위서는 제가|사상자 없음/);
 assert.ok(camp('cat',3).every(x=>!/경위서|사상자 없음/.test(x.reply)));
 assert.match(t('join_fox'),/글러브를 벗어 다친 주민을 받쳤다/);
 assert.doesNotMatch(t('join_fox'),/배고프죠|국밥/);
});


test('P01 hides Moru behind the closed door and uses action-appropriate portraits',()=>{
 const scene=id=>productNarrativeDefinitions().find(d=>d.id==='narrative-scene:'+id).data.frames;
 const door=scene('br_fox_discover');
 // Before the door opens the commander only hears a voice: no portrait and no name.
 assert.ok(door.some(f=>/거기 사람 있어요/.test(f.text)));
 assert.ok(door.every(f=>f.who==='narr'&&f.visual.actors.length===0&&!f.text.includes('모루')));
 assert.equal(scene('join_fox')[0].visual.actors[0].who,'fox');
 const after=scene('boss_p01_l10')[0];
 assert.match(after.text,/전투가 끝나자/);
 const care=scene('br_bori_discover').find(f=>f.text.includes('팔 좀 보여'));
 assert.equal(care.visual.actors.find(a=>a.who==='bori').art,'fullbody.bori.vn.base');
 const standoff=scene('p01_boss');
 assert.equal(standoff[0].visual.background,'p01-shuttle');
 assert.deepEqual(standoff[0].visual.actors,[]);
 const threat=standoff.find(f=>f.text.includes('방망이가 치켜올라갔다'));
 assert.deepEqual(threat.visual.actors.map(x=>[x.who,x.art]),[['urak','fullbody.urak.vn.king']]);
});

test('P01 cues preserve the speaker, still rescue impact and dawn transition',()=>{
 const frames=id=>productNarrativeDefinitions().find(d=>d.id==='narrative-scene:'+id).data.frames;
 const knock=frames('p01_ep2').find(f=>f.text.includes('쾅, 쾅'));
 assert.equal(knock.type,'center_text');
 assert.equal(knock.blackout,false);
 assert.deepEqual(knock.effects.map(f=>f.type),['shake']);
 assert.deepEqual(frames('br_fox_discover').find(f=>/쾅, 울렸다/.test(f.text)).effects.map(f=>f.type),['shake']);
 const hit=frames('join_fox')[1];
 assert.deepEqual(hit.visual,{background:'p01-rest-stop',cg:'moru-p01-rescue',actors:[]});
 assert.deepEqual(hit.effects.map(f=>f.type),['shake','flash']);
 const threat=frames('p01_boss')[1];
 assert.equal(threat.who,'urak');
 assert.deepEqual(threat.effects.map(f=>f.target),['scene','speaker']);
 assert.equal(frames('dawn1_1')[3].visual.background,'p01-dawn');
});

test('daily continuations use the published save identity and keep their gameplay guards',()=>{
 const defs=productNarrativeDefinitions(),byId=new Map(defs.map(def=>[def.id,def]));
 const facts=(c)=>[...(c.kind==='fact'?[c.fact]:[]),...(c.children??[]).flatMap(facts),...(c.child?facts(c.child):[])];
 const daily=defs.filter(d=>/^narrative-scene:br_[a-z]+_daily_\d+$/.test(d.id));
 const edges=daily.flatMap(d=>facts(d.data.condition).filter(f=>f.kind==='scene-seen'&&/_daily_\d+$/.test(f.id)));
 assert.equal(edges.length,109);
 assert.ok(edges.every(f=>f.id.startsWith('narrative-scene:')&&byId.has(f.id)));
 const second=byId.get('narrative-scene:br_mungchi_daily_02').data;
 assert.ok(facts(second.condition).some(f=>f.id==='narrative-scene:br_mungchi_daily_01'));
 assert.ok(second.condition.children.some(c=>c.metric?.kind==='max-cleared-level'&&c.op==='gte'&&c.value===15));
 const third=byId.get('narrative-scene:br_mungchi_daily_03').data;
 assert.ok(facts(third.condition).some(f=>f.kind==='guard-formed'));
});

test('P01 optional episode repairs preserve the established reveal and event contracts',()=>{
 const byId=new Map(productNarrativeDefinitions().map(def=>[def.id.slice(16),def.data]));
 const text=id=>byId.get(id).frames.map(x=>x.text).join('\n');
 assert.match(text('br_mungchi_bond_02'),/이게 언제였는진 모르겠어/);
 assert.match(text('br_mungchi_bond_02'),/사진을 흘끗 보더니[^\n]*한 손으로 브이/);
 assert.match(text('br_mungchi_bond_02'),/특별히 사인/);
 assert.doesNotMatch(text('br_mungchi_bond_02'),/오랜만에 하니까|하루/);
 for(const id of ['br_mungchi_bond_04','br_mungchi_bond_05'])
   assert.ok(byId.get(id).condition.children.some(c=>c.fact?.kind==='scene-seen'&&c.fact.id==='confession'),id);
 for(const [id,bg] of [['br_bori_bond_01','town-plaza'],['br_bori_bond_05','town-plaza-bench']])
   assert.ok(byId.get(id).frames.every(f=>f.visual.background===bg),id);
 assert.match(text('br_fox_daily_13'),/내기에서 지면/);
 assert.doesNotMatch(text('br_fox_daily_13'),/오늘은 내가 졌어요/);
});

test('P01 opening uses the witnessed clues and resolves the loop before settlement',()=>{
 const scenes=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
 const frame=(id,i)=>scenes.get(id).frames[i];
 const text=id=>scenes.get(id).frames.map(f=>f.text).join('\n');
 assert.match(frame('join_mungchi',0).text,/뭉치가 출발하려기에 손을 들었다/);
 assert.match(frame('join_mungchi',4).text,/마지막 한 명이 줄에 섰다/);
 assert.match(frame('p01_ep2',4).text,/쾅, 쾅/);
 assert.match(frame('p01_ep2',5).text,/휴게소에서 나는 소리/);
 assert.equal(frame('p01_ep2',4).visual.background,'p01-pass');
 assert.match(text('br_fox_discover'),/닫힌 문이 안쪽에서[\s\S]*거기 사람 있어요[\s\S]*발소리가 문 안쪽으로 멀어졌다/);
 assert.match(frame('join_fox',5).text,/전 모루예요/);
 assert.match(frame('br_bori_discover',2).text,/다친 주민의 팔/);
 assert.match(frame('p01_ep3',0).text,/뭉치가 그은 금/);
 assert.match(frame('p01_boss',0).text,/표지판에 뭉치가 그은 금/);
 assert.match(text('dawn1_1'),/길옆으로 물러섰다[\s\S]*표지판은 다시 나오지 않았다[\s\S]*놀이공원 앞[\s\S]*흩어진 주민들부터 모았다/);
 assert.ok(frame('p01_settlement',15).visual.actors.some(a=>a.who==='p01Elder'));
 // Nobody decides to settle: they walk on past Urak, stop at the meadow for one meal, and stay until the leeks grow.
 assert.match(text('p01_settlement'),/풀밭이 나왔다[\s\S]*밥만 먹고 출발[\s\S]*보따리를 내려놓고[\s\S]*내일 하자[\s\S]*파 심었다[\s\S]*파 클 때까지만/);
 assert.doesNotMatch(text('p01_settlement'),/우리 마을|우리 집|여기서 살/);
 assert.match(text('c1p02_ep0'),/파 클 때까지 있는다면서요/);
 // The campfire backdrop shows the park lit up, which only happens at the end of P05.
 for(const id of ['p01_settlement','c1p02_ep0'])assert.ok(productNarrativeDefinitions().find(d=>d.id==='narrative-scene:'+id).data.frames.every(f=>f.visual.background!=='town-campfire'),id);
});

test('P01 settlement, optional dialogue and combat joining communicate distinct states',()=>{
 const defs=Object.fromEntries(productNarrativeDefinitions().map(x=>[x.id.slice('narrative-scene:'.length),x.data]));
 const says=(id,who,pattern)=>assert.ok(defs[id].frames.some(f=>f.who===who&&pattern.test(f.text)),id);
 says('p01_settlement','p01Elder',/파 심었다/);
 assert.ok(defs.p01_settlement.frames.every(f=>f.who!=='chief'));
 says('br_fox_bond_05','fox',/한 대 맞히면 소원 하나.*내기/);
 assert.doesNotMatch(JSON.stringify(defs.br_fox_bond_05.condition),/br_fox_bond_03/);
 says('br_mungchi_daily_02','mungchi',/이거 봐.*확성기 건전지/);
 says('br_mungchi_camp_02','mungchi',/이 확성기 끄면/);
 says('join_bori','bori',/부대에 들어가고 싶어요/);
 assert.equal(defs.br_bori_discover.trigger,'after');
 assert.equal(defs.join_bori.trigger,'event');
 const daily=JSON.stringify(defs.br_mungchi_daily_04.condition);
 assert.match(daily,/narrative-scene:br_mungchi_daily_03/);
 assert.match(daily,/mate:puppy/);
 assert.match(daily,/"value":115/);
 // Puppy joins in C02, so the rest of the chain may not wait for her line.
 const next=JSON.stringify(defs.br_mungchi_daily_05.condition);
 // Talks that open earlier never wait behind one that opens later; order comes from priority.
 assert.doesNotMatch(next,/br_mungchi_daily_0/);
});

test('editorial key beats reuse admitted portrait/background keys and keep story conditions',()=>{
 const d=new Map(productNarrativeDefinitions().map(x=>[x.id.slice('narrative-scene:'.length),x.data]));
 const fox=d.get('join_fox'),photo=d.get('br_mungchi_bond_02'),empty=d.get('c1p06_empty_costume_after'),ending=d.get('ending1');
 assert.ok(fox.frames.every(f=>!f.visual.cgMotion));
 assert.equal(fox.frames[1].visual.cg,'moru-p01-rescue');
 assert.ok(fox.frames[1].effects.some(x=>x.type==='shake'));
 assert.equal(fox.frames[2].visual.actors[0].art,'clean:fox');
 assert.equal(photo.frames[1].type,'center_text');
 assert.equal(photo.frames[1].visual.background,'town-plaza-open');
 assert.ok(photo.frames.slice(0,2).every(f=>f.visual.cg==='mungchi-bond02-old-photo'&&!f.visual.actors.length));
 assert.match(photo.frames[2].text,/언제였는진 모르겠어/);
 assert.equal(empty.frames[0].type,'center_text');
 assert.deepEqual(empty.frames[0].visual.actors,[]);
 assert.equal(empty.frames[0].visual.cg,'p06-empty-costume');
 assert.equal(empty.frames[0].visual.background,'p06-plaza');
 assert.ok(empty.frames.slice(0,3).every(x=>!x.effects?.length));
 assert.equal(ending.frames[17].type,'center_text');
 assert.deepEqual(ending.frames[17].visual.actors,[]);
 assert.equal(ending.frames[17].visual.cg,'p06-empty-chair');
 assert.equal(ending.frames[17].visual.background,'town-lit');
 assert.deepEqual(ending.frames.flatMap((f,i)=>f.visual?.cg==='p06-empty-chair'?[i]:[]),[16,17,18,19]);
 for(const [id,s] of [['join_fox',fox],['br_mungchi_bond_02',photo],['c1p06_empty_costume_after',empty],['ending1',ending]]){
   const current=manifest.entries.find(x=>x.id===id).runtime;
   assert.deepEqual(s.condition,current.condition,id);
   assert.equal(s.trigger,current.trigger,id);
 }
});

test('approved narrative CGs resolve from the delivery ledger to their witnessed beats',()=>{
 const ledger=JSON.parse(read('art-concepts/ART-DELIVERY.json'));
 const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.replace(/^narrative-scene:/,''),d.data]));
 const cases=[["p01_settlement", 5, "p01-settlement-bag", "town-first-site", "scene.c1-p01.settlement-bag.cg.main", "보따리를 내려놓고"], ["br_fox_bond_05", 8, "moru-bond05-carry", "town-training-dusk", "scene.br_fox_bond_05.cg.main", "모루 어깨에 기댔다"], ["c1p04_ep8", 0, "p04-drying-cloth", "p04-memorial", "scene.c1-p04.memorial-cloth.cg.main", "이슬의 천이 깨끗하게 널려 있었다"], ["raid_form", 22, "p02-village-volunteers", "town-yard-fire", "scene.c1-p02.raid-form.village-volunteers.cg.main", "먼저 길목에 설 사람을 셌다"], ["br_mungchi_bond_02", 8, "mungchi-bond02-pose", "town-plaza-open", "scene.br-mungchi-bond-02.cg.main", "박수가 터졌다"], ["br_bori_bond_02", 6, "bori-bond02-record", "town-infirmary-window", "scene.br-bori-bond-02.cg.main", "시선이 낡은 기록"], ["br_bori_bond_05", 8, "bori-bond05-doodles", "town-plaza-bench", "scene.br_bori_bond_05.cg.main", "보리의 눈이 점점 반짝였다"]];
 for(const [id,frame,slug,bg,key,text] of cases){
   const def=defs.get(id), picked=def.frames[frame];
   assert.match(picked.text,new RegExp(text),id);
   assert.deepEqual(picked.visual,{background:bg,cg:slug,actors:[]},id);
   assert.ok(def.frames.some(f=>f.visual.cg===slug),id);
   if(id==='raid_form'){
     assert.match(def.frames[20].text,/출격을 말렸던 주민이 먼저 손을 들었다/);
     assert.equal(def.frames[20].visual.cg,undefined);
     assert.equal(def.frames[21].visual.cg,undefined);
     assert.match(defs.get('c1p02_ep0').frames[7].text,/그사이에 뭐라도 오면요/);
     assert.match(def.frames[21].text,/여긴 제 집/);
     assert.match(def.frames[frame+1].text,/여덟, 아홉, 열/);
     assert.deepEqual(def.frames[frame+1].visual,picked.visual);
   }
   const binding=ledger.bindings.find(b=>b.assetKey===key);
   assert.equal(binding.status,'APPROVED_ASSET',id);
   assert.equal(binding.visibilityRef,'scene:'+id,id);
   const asset=ledger.assets.find(a=>a.assetId===binding.assetId);
   assert.equal(asset.semantic.sceneId,id);
   assert.equal(asset.file.path,'squad/assets/town/story-'+slug+'.webp',id);
   assert.deepEqual([asset.file.width,asset.file.height],[900,1600],id);
   assert.equal(ledger.runtimeImages.find(v=>v.id==='product.assets.town.story-'+slug).source,'delivery:'+asset.assetId,id);
 }
});

test('first defense restores the established night backdrop and preserves the revised story',()=>{
 const defs=productNarrativeDefinitions();
 const raid=defs.find(d=>d.id==='narrative-scene:raid_form');
 const before=defs.find(d=>d.id==='narrative-scene:dawn1_1');
 const later=defs.find(d=>d.id==='narrative-scene:ending1');
 assert.equal(raid.data.frames.length,26);
 // The night broadcast always comes first and the drums follow, so players learn that one brings the other.
 const order=(id,...re)=>{const f=defs.find(d=>d.id==='narrative-scene:'+id).data.frames,at=re.map(r=>f.findIndex(x=>r.test(x.text)));assert.ok(at.every((n,i)=>n>=0&&(!i||n>at[i-1])),id+' '+at);};
 order('raid_form',/모시러 갑니다/,/북소리/,/줄지어 올라왔다/);order('c1p03_broadcast_first',/모시러 가겠습니다/,/이게 먼저였어/,/북소리/);
 assert.equal(defs.find(d=>d.id==='narrative-scene:c1p03_broadcast_first').data.condition.children[1].value,RAID_AT[2],'it plays on the return that brings the third raid');
 const woods=defs.find(d=>d.id==='narrative-scene:c1p04_ep6');
 assert.equal(woods.data.frames.length,5);
 assert.ok(woods.data.frames.every(f=>f.who!=='bogeul'));
 assert.match(raid.data.frames.at(-1).text,/마을은 저희가 지킬게요/);
 assert.ok(raid.data.frames.every(f=>f.visual.background==='town-yard-fire'));   // 같은 밤, 같은 모닥불 앞
 assert.ok(before.data.frames.some(f=>f.visual.background==='p01-dawn'));
 assert.ok(later.data.frames.every(f=>f.visual.background==='town-lit'));
});

test('마을 배경은 그 장면 때의 발전 단계를 따른다',()=>{
 const defs=[...productNarrativeDefinitions(),...C02_PREVIEW_REGIONS.flatMap(r=>r.scenes.map(s=>({id:'narrative-scene:'+s.id,data:s})))];
 const used=(id,from=0,to)=>[...new Set(defs.find(d=>d.id==='narrative-scene:'+id).data.frames.slice(from,to).map(f=>f.visual.background))];
 for(const [ids,key] of [
  [['c1p01_town_soup','c1p02_town_bell'],'town-camp-soup'],
  [['br_p02_roof','br_p02_chief','br_p02_familiar_face'],'town-yard'],
  [['c1p02_town_lamp'],'town-yard-fire'],[['c1p02_nabi_training'],'town-range'],[['c1_unlock_medic'],'town-clinic-front'],
  [['c1p03_ep3','c1p03_ep7'],'town-lane'],[['br_cat_bond_03'],'town-office'],
  [['c1p05_ep3','c1p05_ep3_l15','br_newt_bond_02'],'town-garage'],[['c02p04_watch'],'town-gate'],
 ])for(const id of ids)assert.deepEqual(used(id),[key],id);
 assert.deepEqual(used('c1p02_ep0',0,14),['town-camp-soup']);
 assert.deepEqual(used('br_p05_volcano_entry'),['town-lit','town-lane-outage']);   // 전등이 꺼진 다음 줄부터 어둡다
 assert.deepEqual(used('c1p02_town_crater'),['town-training']);   // 과녁이 사라진 장면이라 과녁이 그려진 빈터를 쓰지 않는다
 assert.deepEqual(used('ending2',38,43),['town-memorial','town-square']);
});

test('power return and P06 restore the established lit village backdrop',()=>{
 const defs=productNarrativeDefinitions();
 const frames=id=>defs.find(d=>d.id==='narrative-scene:'+id).data.frames;
 for(const id of ['dawn1_5','dawn1_5_windows'])assert.ok(frames(id).every(f=>f.visual.background==='town-lit'));
 // The park lights close the L95 night, because the next sortie opens with "어제 불 켜진 곳".
 assert.match(frames('dawn1_5').map(f=>f.text).join('\n'),/대관람차[\s\S]*눈을 떼지 못했다/);
 // The village grows on screen: a dirt lane when the newcomers arrive, the paved lit street once their houses stand.
 assert.deepEqual([...new Set(frames('c1p06_ep9').map(f=>f.visual.background))],['town-lane','town-lit']);
 assert.match(frames('c1p06_ep9').find(f=>f.visual.background==='town-lit').text,/집이 올라갔다/);
 // The morning talk happens in the village; the park only appears once the squad arrives.
 assert.ok(frames('c1p06_ep1').slice(0,16).every(f=>f.visual.background==='town-plaza'));
 assert.ok(frames('c1p06_ep1').slice(16).every(f=>f.visual.background==='p06-entrance'));
});

test('Mungchi autograph beat keeps her portrait and the old photo stays in its reveal',()=>{
 const defs=productNarrativeDefinitions();
 const d=defs.find(a=>a.id==='narrative-scene:br_mungchi_bond_02').data;
 assert.match(d.frames[13].text,/사인이 큼직하게 남았다/);
 assert.equal(d.frames[13].visual.cg,undefined);
 assert.equal(d.frames[13].visual.actors[0].who,'mungchi');
 assert.ok(d.frames.slice(0,2).every(f=>f.visual.cg==='mungchi-bond02-old-photo'));
});

test('C01 main line introduces each companion by name, in the commander\'s own view',()=>{
 const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
 const line=(id,who,re)=>{const f=defs.get(id).frames,i=f.findIndex(x=>x.who===who&&re.test(x.text));assert.ok(i>=0,id);return [f,i];};
 for(const [id,who,name,re] of [
  ['join_fox','fox','모루',/전 모루예요/],['br_bori_discover','bori','보리',/간호사 보리예요/],['join_nabi','nabi','나비',/난 나비/],
  ['br_penguin_join','penguin','방울',/방울이라고 해요/],['c1p03_cat_before','cat','쪽지',/쪽지입니다/],
  ['br_sprite_discover','sprite','이슬',/난 이슬/],['join_newt','newt','영차',/난 영차일세/]]){
  const [frames,at]=line(id,who,re);
  assert.ok(frames.slice(0,at).every(f=>f.who!=='narr'||!f.text.includes(name)),id+' names '+name+' too early');
 }
 const main=[...defs].filter(([id])=>/^(c1p0|boss_p0|dawn1_|raid_form|confession|ending1|join_|p01_|br_p0)/.test(id));
 for(const [id,s] of main)for(const f of s.frames)if(f.who==='narr')assert.doesNotMatch(f.text,/지휘관[이은도의을 ]|가상의|현행|월드 내내/,id);
});

test('region endings play in story order: road out before home, inscription before leaving',()=>{
 const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
 // plays after the departure: equal priorities would fall back to catalog order.
 for(const chain of [['c1p03_ep4_after','dawn1_3'],['c1p03_ep5','dawn1_3'],['c1p04_ep6','c1p04_ep8']])
  for(let i=1;i<chain.length;i++)assert.ok(defs.get(chain[i-1]).priority<defs.get(chain[i]).priority,chain[i]);
 // The empty pot is why they leave for the forest, so it opens the next region instead of closing a 32-beat city finale.
 const pot=defs.get('c1p03_ep7'),forest=defs.get('br_p04_forest_entry');
 assert.deepEqual([pot.trigger,forest.trigger],['card','card']);
 assert.ok(pot.priority<forest.priority);
});

test('lights, shots and blows react on their own beat',()=>{
 const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
 for(const [id,re,type] of [['c1p02_ep2',/^탕!$/,'flash'],['c1p02_town_crater',/^콰앙!$/,'shake'],['c1p02_town_lamp',/^쿵!$/,'shake'],['dawn1_3',/송신탑에 불이/,'brightness'],
  ['br_p05_volcano_entry',/전등이 깜빡이다 꺼졌다/,'fade'],['join_newt',/작은 전등이 켜졌다/,'brightness'],['dawn1_5',/불이 하나씩 켜졌다/,'brightness'],
  ['c1p03_ep4',/우지끈/,'shake'],['c1p05_ep5',/용암이 길을 막았다/,'shake']]){
  const hit=defs.get(id).frames.filter(f=>re.test(f.text));
  assert.ok(hit.length&&hit.every(f=>f.effects?.some(e=>e.type===type)),id);
 }
});

test('main-line speech reads at a glance: one short thought per beat',()=>{
 const main=/^(prologue|p01_|p03_l15|boss_p0|c1p0|dawn1_|raid_form|confession|ending1|join_|br_p0|br_(fox|bori|penguin|cat|sprite|puppy)_discover|br_cat_sortie|br_penguin_join)/;
 const long=productNarrativeDefinitions().filter(d=>main.test(d.id.slice(16))).flatMap(d=>d.data.frames.filter(f=>f.who!=='narr'&&f.text.replace(/[“”]/g,'').length>38).map(f=>d.id.slice(16)+': '+f.text));
 assert.deepEqual(long,[]);
});
test('a visible person keeps one side while speakers change, and close framing is solo only',()=>{
 const scenes=[...productNarrativeDefinitions().map(d=>[d.id,d.data.frames]),
  ...C02_PREVIEW_REGIONS.flatMap(r=>r.scenes.map(s=>[s.id,s.frames]))];
 for(const [id,frames] of scenes){
  let before=null,previousActor=null;
  frames.forEach((frame,i)=>{
   const shown=selectVNVisual(poseVisual(frame.visual,frame),frame.who,previousActor);
   const cast=shown?.cg?[]:shown?.actors??[];
   if(before&&before.background===shown?.background)for(const actor of cast){
    const last=before.cast.find(a=>a.who===actor.who);
    assert.ok(!last||last.slot===actor.slot||[last.slot,actor.slot].includes('center'),`${id} ${i} ${actor.who} changed sides`);
   }
   if(['thigh','upper'].includes(frame.framing))assert.equal(cast.length,1,`${id} ${i} framing needs one person`);
   before={background:shown?.background,cast};
   previousActor=cast.find(a=>a.who===frame.who)?.who??(cast.length===1?cast[0].who:cast.find(a=>a.who===previousActor)?.who)??null;
  });
 }
});

test('all 55 bonds show their own delivered illustrations across adjacent story beats, with a background if the download fails',()=>{
 const ledger=JSON.parse(read('art-concepts/ART-DELIVERY.json'));
 const lazy=read('sw.js').split('const TOWN_PLATES =')[1].split('].map')[0];
 const bonds=productNarrativeDefinitions().filter(d=>/^narrative-scene:br_\w+_bond_0[1-5]$/.test(d.id));
 assert.equal(bonds.length,55);
 const seen=new Set();
 for(const {id,data:{frames}} of bonds){
  const scene=id.slice('narrative-scene:'.length);
  const illustrations=frames.filter(f=>f.visual.cg);
  const keys=new Set(illustrations.map(f=>f.visual.cg));
  assert.equal(keys.size,['br_mungchi_bond_02','br_bori_bond_05'].includes(scene)?2:1,scene);
  for(const {visual} of illustrations){
   assert.deepEqual(visual.actors,[],scene);
   assert.ok(visual.background&&visual.background!=='black',scene);
  }
  for(const key of keys){
   assert.ok(!seen.has(key),key);
   seen.add(key);
   const role=ledger.runtimeImages.find(r=>r.id==='product.assets.town.story-'+key);
   const asset=ledger.assets.find(a=>'delivery:'+a.assetId===role?.source);
   assert.equal(asset?.semantic.sceneId,scene,key);
   const binding=ledger.bindings.find(b=>b.assetId===asset.assetId);
   assert.equal(binding.status,'APPROVED_ASSET',key);
   assert.equal(binding.visibilityRef,'scene:'+scene,key);
   assert.deepEqual([asset.file.width,asset.file.height],[900,1600],key);
   assert.equal(asset.file.path,'squad/assets/town/story-'+key+'.webp');
   assert.ok(lazy.includes("'./assets/town/story-"+key+".webp'"),key);
  }
 }
});

test('all 55 bond episodes are published, titled, told by the commander and gated without early reveals',()=>{
 const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
 const mates=['mungchi','fox','bori','penguin','nabi','cat','sprite','newt','puppy','eutteum','click'];
 for(const mate of mates)for(let n=1;n<=5;n++){
  const id=`br_${mate}_bond_0${n}`,d=defs.get(id);
  assert.ok(d,id);assert.doesNotMatch(d.title,/^br_/,id);
  // The commander tells the story: no narration names them as a third person.
  for(const f of d.frames)if(f.who==='narr'&&!/^‘/.test(f.text))assert.doesNotMatch(f.text,/지휘관(이|은|을|의|에게|과|도)(?=\s|$)|두 사람/,id+': '+f.text);
  assert.ok(d.condition.children.some(c=>c.metric?.kind==='bond-stage'&&c.metric.id==='mate:'+mate&&c.value===n),id);
 }
 const seen=id=>defs.get(id).condition.children.filter(c=>c.fact?.kind==='scene-seen').map(c=>c.fact.id);
 assert.deepEqual(seen('br_cat_bond_03'),['narrative-scene:deulkkak']);
 assert.deepEqual(seen('br_newt_bond_04'),['narrative-scene:c02p04_evidence']);
 assert.deepEqual(seen('br_puppy_bond_04'),['narrative-scene:lastline']);
 const text=id=>defs.get(id).frames.map(f=>f.text).join('\n');
 // How long Bangul was alone is never counted, and her answer finally comes from the commander.
 assert.doesNotMatch(text('br_penguin_bond_03'),/사흘|\d+일/);
 assert.match(text('br_penguin_bond_03'),/기지에 혼자 있을 때[\s\S]*수신 양호/);
 // Later episodes pay off earlier ones: the photo from the first Ttalkkak bond, the flower from the third Yeongcha bond, a shift partner for Nabi.
 assert.match(text('br_click_bond_01'),/하필 그때 셔터가 눌렸다/);assert.match(text('br_click_bond_05'),/뒤집힌 내 손[\s\S]*하필 그때 셔터가 눌렸다/);
 assert.match(text('br_newt_bond_05'),/내가 준 꽃/);assert.match(text('br_nabi_bond_05'),/교대할 사람이 없었거든[\s\S]*십 분만/);
 for(const id of ['br_click_bond_03','br_click_bond_04','br_click_bond_05'])assert.doesNotMatch(text(id),/빵|간식/);
 // The three-press signal stays a secret until the last episode explains it.
 assert.match(text('br_penguin_bond_04'),/버튼 세 번! 뜻은요…….[\s\S]*귓속말/);
 for(const n of [1,2,3,4])assert.doesNotMatch(text('br_penguin_bond_0'+n),/보고 싶어요/);
 assert.match(text('br_penguin_bond_05'),/치직, 치직, 치직[\s\S]*보고 싶어요/);
 for(const [id,line] of [['br_mungchi_bond_05',/너랑 같이하길 잘했다/],['br_fox_bond_02',/내 거예요/],['br_bori_bond_02',/다들 이름이 있었고/],['br_nabi_bond_05',/그냥 네 옆에 있고 싶어서/],
  ['br_cat_bond_03',/한마디라도 했어야/],['br_cat_bond_05',/회의가 없어도 만나러/],['br_sprite_bond_04',/혼자 할 때보다 훨씬 좋다/],['br_sprite_bond_05',/넌 이제 가족이야/],
  ['br_newt_bond_04',/마음 놓고 쉬어도 되겠군/],['br_puppy_bond_04',/무사히 집에 돌아갔으면/],['br_eutteum_bond_04',/그게 분해/],['br_click_bond_01',/우리 좀 귀엽지 않아/]])assert.match(text(id),line,id);
 // The memorial scene keeps Iseul's running joke out.
 assert.doesNotMatch(text('br_sprite_bond_04'),/기억할 것/);
});
test('every daily and campfire manuscript reaches the product, and a talk that opens later never holds back the rest',()=>{
 const defs=new Map(productNarrativeDefinitions().map(d=>[d.id.slice(16),d.data]));
 const mates=['mungchi','fox','bori','penguin','nabi','cat','sprite','newt','puppy','eutteum','click'];
 for(const mate of mates){
  const ids=[...read(`work/base-remaster/cast/${mate}.md`).matchAll(new RegExp(`^### (br_${mate}_(?:daily|camp)_\\w+)`,'gm'))].map(m=>m[1]);
  // Chapter 2 plays this one on the main line, so it is not repeated at the campfire.
  for(const id of ids)assert.equal(defs.has(id),id!=='br_cat_daily_19',id);
  assert.equal(ids.filter(id=>id.includes('_camp_')).length,3,mate);
 }
 const leaves=c=>c.children?c.children.flatMap(leaves):[c];
 const gate=d=>{let level=0;const more=new Set();
  for(const c of leaves(d.condition)){
   if(c.metric?.kind==='max-cleared-level')level=Math.max(level,c.value+(c.metric.cycle===2?115:0));
   else if(c.metric?.kind==='bond-stage')more.add('bond:'+c.value);
   else if(c.fact?.kind==='member-owned')more.add(c.fact.id);
   else if(c.fact?.kind==='scene-seen'&&!/_daily_/.test(c.fact.id))more.add(c.fact.id);
  }return {level,more};};
 for(const [id,d] of defs)if(/_daily_/.test(id))for(const c of leaves(d.condition))if(c.fact?.kind==='scene-seen'&&/_daily_/.test(c.fact.id)){
  const before=gate(defs.get(c.fact.id.slice(16))),self=gate(d);
  // The village guard forms at L20, so guard-only talks may follow anything open by then.
  assert.ok(before.level<=Math.max(self.level,20)&&[...before.more].every(x=>self.more.has(x)),`${id} waits behind ${c.fact.id}`);
 }
});
test('no condition waits for a scene that does not exist',()=>{
 const defs=appCatalog.list('narrative-scene'),known=new Set([...SCENES.map(s=>s.id),...defs.map(d=>d.id),...defs.map(narrativeSceneId)]);
 const leaves=c=>c?.children?c.children.flatMap(leaves):c?.child?leaves(c.child):[c];
 for(const d of defs)for(const c of leaves(d.data.condition))if(c?.fact?.kind==='scene-seen')assert.ok(known.has(c.fact.id),`${d.id} waits for ${c.fact.id}`);
});

// Reviewed inclusive frame windows. A still can persist through dialogue, but
// must not survive a framing cue, scene transition or its depicted action.
const reviewedCgSpans={
 'prologue-awakening':['prologue',1,3],
 'p01-settlement-bag':['p01_settlement',5,7],
 'p02-village-volunteers':['raid_form',22,25],
 'p04-drying-cloth':['c1p04_ep8',0,0],
 'p06-empty-costume':['c1p06_empty_costume_after',0,0],
 'p06-empty-chair':['ending1',16,19],
 'mungchi-bond01':['br_mungchi_bond_01',6,8],
 'mungchi-bond02-old-photo':['br_mungchi_bond_02',0,1],
 'mungchi-bond02-pose':['br_mungchi_bond_02',8,9],
 'mungchi-bond03':['br_mungchi_bond_03',9,13],
 'mungchi-bond04':['br_mungchi_bond_04',16,20],
 'mungchi-bond05':['br_mungchi_bond_05',11,14],
 'moru-p01-rescue':['join_fox',1,1],
 'fox-bond01':['br_fox_bond_01',2,3],
 'fox-bond02':['br_fox_bond_02',7,9],
 'fox-bond03':['br_fox_bond_03',6,7],
 'fox-bond04':['br_fox_bond_04',6,10],
 'moru-bond05-carry':['br_fox_bond_05',6,11],
 'bori-bond01':['br_bori_bond_01',0,6],
 'bori-bond02-record':['br_bori_bond_02',6,9],
 'bori-bond03':['br_bori_bond_03',2,7],
 'bori-bond04':['br_bori_bond_04',7,12],
 'bori-bond05':['br_bori_bond_05',3,7],
 'bori-bond05-doodles':['br_bori_bond_05',8,11],
 'nabi-bond01':['br_nabi_bond_01',1,6],
 'nabi-bond02':['br_nabi_bond_02',4,5],
 'nabi-bond03':['br_nabi_bond_03',1,5],
 'nabi-bond04':['br_nabi_bond_04',4,7],
 'nabi-bond05':['br_nabi_bond_05',12,13],
 'penguin-bond01':['br_penguin_bond_01',4,8],
 'penguin-bond02':['br_penguin_bond_02',8,13],
 'penguin-bond03':['br_penguin_bond_03',8,15],
 'penguin-bond04':['br_penguin_bond_04',13,16],
 'penguin-bond05':['br_penguin_bond_05',8,13],
 'cat-bond01':['br_cat_bond_01',3,5],
 'cat-bond02':['br_cat_bond_02',7,11],
 'cat-bond03':['br_cat_bond_03',2,5],
 'cat-bond04':['br_cat_bond_04',6,10],
 'cat-bond05':['br_cat_bond_05',6,12],
 'sprite-bond01':['br_sprite_bond_01',1,5],
 'sprite-bond02':['br_sprite_bond_02',2,12],
 'sprite-bond03':['br_sprite_bond_03',3,7],
 'sprite-bond04':['br_sprite_bond_04',2,8],
 'sprite-bond05':['br_sprite_bond_05',8,13],
 'newt-bond01':['br_newt_bond_01',5,6],
 'newt-bond02':['br_newt_bond_02',3,5],
 'newt-bond03':['br_newt_bond_03',2,5],
 'newt-bond04':['br_newt_bond_04',9,14],
 'newt-bond05':['br_newt_bond_05',10,12],
 'puppy-bond01':['br_puppy_bond_01',3,5],
 'puppy-bond02':['br_puppy_bond_02',3,5],
 'puppy-bond03':['br_puppy_bond_03',4,7],
 'puppy-bond04':['br_puppy_bond_04',5,10],
 'puppy-bond05':['br_puppy_bond_05',6,9],
 'eutteum-bond01':['br_eutteum_bond_01',6,8],
 'eutteum-bond02':['br_eutteum_bond_02',9,12],
 'eutteum-bond03':['br_eutteum_bond_03',6,9],
 'eutteum-bond04':['br_eutteum_bond_04',8,10],
 'eutteum-bond05':['br_eutteum_bond_05',0,7],
 'click-bond01':['br_click_bond_01',8,12],
 'click-bond02':['br_click_bond_02',8,10],
 'click-bond03':['br_click_bond_03',7,10],
 'click-bond04':['br_click_bond_04',7,11],
 'click-bond05':['br_click_bond_05',10,13],
};

test('reviewed still CG windows are contiguous and never repeat a motion or hide a framing/actor cue',()=>{
 const seen=new Set();
 for(const {id,data:{frames}} of productNarrativeDefinitions()){
  for(const key of new Set(frames.map(f=>f.visual.cg).filter(Boolean))){
   const [scene,first,last]=reviewedCgSpans[key]??[];
   assert.equal(id,'narrative-scene:'+scene,key);
   assert.deepEqual(frames.flatMap((f,i)=>f.visual.cg===key?[i]:[]),Array.from({length:last-first+1},(_,j)=>first+j),key);
   assert.ok(!seen.has(key),key);seen.add(key);
   const cut=frames.slice(first,last+1);
   assert.ok(cut.every(f=>!f.visual.cgMotion&&!f.framing),key);
   assert.ok(cut.every(f=>f.visual.background===cut[0].visual.background),key);
   assert.ok(cut.some(f=>f.who==='narr'),key);
  }
 }
 assert.deepEqual(seen,new Set(Object.keys(reviewedCgSpans)));
});
