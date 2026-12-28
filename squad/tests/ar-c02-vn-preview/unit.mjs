import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {C02_PREVIEW_REGIONS as regions} from '../../testlab/c02-vn.generated.js';
import {compileC02Preview,renderC02Preview} from '../../tools/build-c02-vn.mjs';
import {C02_VN_PLAN} from '../../work/base-remaster/c02-vn-preview-plan.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {publishedCatalog} from '../../assets/app/catalog.js';
import {C02_REGIONS} from '../../assets/c02.js';

const scenes=regions.flatMap(r=>r.scenes);
const byId=id=>scenes.find(s=>s.id===id);
const text=id=>byId(id).frames.map(f=>f.text).join(' ');
test('C02 preview is sourced, region-local, and separate from the C01 shipping catalog',()=>{
  assert.deepEqual(regions.map(r=>r.mapId),['desert','snow','forest','lava','city','park']);
  assert.deepEqual(regions.map(r=>r.provisionalStageCount),[15,10,15,15,15,20]);
  assert.equal(readFileSync(new URL('../../assets/catalog/c02-vn.generated.js',import.meta.url),'utf8'),renderC02Preview());
  for(const r of regions)for(const candidate of r.rewardCandidates)assert.equal(candidate.status,'pending');
  assert.equal(productNarrativeDefinitions().length,422);
  for(const s of scenes)assert.equal(!!publishedCatalog.get('narrative-scene','narrative-scene:'+s.id),true);
  assert.match(readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8'),/prepareC02CampaignLevel/);
});
test('unresolved source, duplicate scene, or out-of-order dependency fails closed',()=>{
  const duplicate=structuredClone(C02_VN_PLAN);
  duplicate['C02-P03'].scenes[0].id='dawn2_2';
  assert.throws(()=>compileC02Preview({plan:duplicate}),/Invalid C02 preview scene/);
  const bad=structuredClone(C02_VN_PLAN);
  bad['C02-P01'].scenes[0].frames[0].line='made up quote';
  assert.throws(()=>compileC02Preview({plan:bad}),/C02 preview source not unique/);
  const order=structuredClone(C02_VN_PLAN);
  order['C02-P05'].scenes[0].after='ending2';
  assert.throws(()=>compileC02Preview({plan:order}),/Invalid C02 preview scene/);
});
test('P03 asks what happened to the staff; P05 proves identity; P06 remembers own choice and closes',()=>{
  // 2026-12-26 사용자 승인: 아무도 모르는 '안전요원 한 사람'을 지문이 먼저 말하지 않는다. 뭉치가 하루를 찾고, 이슬과 쪽지가 아는 만큼만 답한다.
  assert.match(text('c02p03_memorial'),/마흔하나.*나도 같이 세고 있었다.*하루 이름은 없네.*여긴 놀러 왔던 사람들만 있어.*일하던 사람들은 어떻게 됐을까요/);
  assert.doesNotMatch(text('c02p03_memorial'),/안전요원 한 사람|실종/);
  assert.doesNotMatch(text('c02p03_memorial'),/지휘관님이에요/);
  assert.match(text('c02p03_memorial'),/직원 기록은 회사에 따로 있겠죠\.$/);
  // The grave scene ends on the names. Where to go next is said at the departure.
  assert.doesNotMatch(text('c02p03_memorial'),/발전소/);
  // 1장의 일지는 번져서 날짜가 없다. 사고 난 밤의 기록이라는 것은 발전소에서 날짜를 맞춰 본 뒤에만 말한다.
  assert.match(text('c02p04_depart'),/‘일시적인 전력 이상’으로 행사를 멈췄다고.*20시 41분만 남았어요.*사고 난 밤 기록인지/);
  assert.match(text('c02p04_evidence'),/20시 41분이 있어요.*날짜도 사고 난 날이에요/);
  assert.equal(byId('c02p04_depart').after,'c02p03_memorial');
  assert.match(text('deulkkak'),/한 장에서 멈췄다.*돌아가서 말할게요.*제가 쳤습니다.*네가\?.*서류를 하나도 못 버렸구나/);
  // The headquarters scene ends on 쪽지's confession; the meeting is one sitting and opens the park.
  assert.match(text('deulkkak'),/이번에는 빠짐없이 적겠습니다\.$/);
  assert.match(text('c02p05_records'),/^그려\. 다들 앉아\..*그 방송, 우리가 끝내자\.$/);
  assert.match(text('lastline'),/회사가 따로 보관한 실종 보고서.*안전요원 한 분.*사진 속 사람은 나였다.*이거 너잖아.*3년 전 그날 밤에 실종/);
  assert.ok(byId('lastline').frames.every(f=>f.visual.background==='town-campfire'));
  assert.deepEqual(['chief56','parade','ending2'].map(id=>byId(id).after),['lastline','chief56','parade']);
  assert.match(text('c02p01_crossing'),/내려놓았던 자리에서 멈췄다.*탈은 없었다/);
  assert.match(text('parade'),/꽃수레에 매달린 곰곰이 탈.*하루 탈이야.*수레는 내가 맡을게/);
  assert.match(text('ending2'),/늦었잖아, 뭉치.*미안. 좀 늦었지.*출구를 열었다/);
  assert.match(text('ending2'),/빙글 돌았다.*곰곰이도 똑같이 돌았다.*둘만의 마지막 퍼레이드/);
  assert.match(text('parade'),/내 뒤에 아직 사람이 있었다.*그래서 남았다/);
  assert.match(text('ending2'),/1, 2, 3… 41.*둘만의 마지막 퍼레이드.*쪽지가 실종 보고서를 꺼냈다.*주민 명부에 내 이름이 적혔다/);
  assert.equal(byId('ending2').frames.filter(f=>f.who==='haru').map(f=>f.text).join(' '),'늦었잖아, 뭉치. 고마워. 이제 가.');
  assert.ok(scenes.flatMap(s=>s.frames).every(f=>!f.visual.actors?.some(a=>['haru','cmd'].includes(a.who))));
});

// 2026-12-26 사용자 지시: 대사는 말하는 사람이 그때 아는 일만 말한다(SCENARIO '2장 후반 지식표').
test('late chapter two keeps the order in which people learn things, and Haru stays an open hope until the ending',()=>{
  const at=id=>scenes.indexOf(byId(id)), before=id=>scenes.slice(0,at(id)).flatMap(s=>s.frames).map(f=>f.text).join(' ');
  // 숫자부대는 하루의 생사를 모른다. 엔딩 전에는 죽었다거나 못 데려온다고 단정하지 않는다.
  assert.doesNotMatch(before('ending2'),/하루[^.?!]*(죽었어|죽었다\.|못 데려|못 돌아)/);
  assert.match(text('lastline'),/마흔하나까지.*그래도 넌 돌아왔잖아\. 그럼 하루도\?.*하루 이름은 없었다.*죽었다고 적힌 것도 없는.*이번엔 하루도 데려오자/);
  const haru=byId('c02p06_haru');
  assert.deepEqual([haru.after,haru.afterStage,haru.optional],['chief56',17,true]);
  assert.match(text('c02p06_haru'),/3년 만에 왔잖아.*대답하지 못했다.*데리러 갈 거야/);
  assert.match(text('parade'),/손님들도, 하루도!.*하루 탈이야.*하루 데리고 갈게/);
  // 정체는 lastline에서 처음 나온다. 쪽지는 본사에서 멈칫하기만 하고, 촌장은 고백 때 전해 들은 말로 꺼낸다.
  assert.doesNotMatch(before('lastline'),/실종 보고서|이거 너잖아|지휘관님이에요/);
  assert.match(text('chief56'),/자네도 그날 그 안에 있었다며/);
  // 문을 닫으라고 한 사람은 촌장이 직접 말하기 전까지 운영 쪽 무전으로만 안다.
  assert.match(text('c02p05_records'),/운영 쪽 무전이었어.*촌장이 잠깐 고개를 들었다/);
  assert.doesNotMatch(before('chief56'),/운영 부장이 나|출구를 닫으라 한 사람도/);
  // 사고를 맞춰 보는 장면은 설명이 아니라 방송의 결과를 처음 안 딸깍에서 끝난다.
  assert.match(text('c02p05_records'),/계속 기다린 거예요\?.*아무도 대답하지 못했다.*내가 기다리라고 했잖아.*그날부터였어요.*우리가 끝내자/);
  // 왜 남았는지는 L70에 묻고 L90에 본인이 떠올린다.
  assert.match(text('lastline'),/왜 못 나왔어\?.*그것도 생각나지 않았다/);
  assert.match(text('parade'),/그래서 남았다/);
  // 기다리는 손님은 엔딩보다 먼저 보인다. 부대는 그들이 무엇인지 모른다.
  assert.match(text('parade'),/줄지어 서 있었다.*아무도 움직이지 않았다.*아직도 기다리고 있었어/);
  assert.match(text('ending2'),/줄 서 있던 손님들이 출구로 왔다/);
  assert.doesNotMatch(scenes.flatMap(s=>s.frames).map(f=>f.text).join(' '),/영혼|성불|묶여 있|마흔한 장|표, 한 장도/);
});

// 2026-12-26 사용자 승인: 2장의 가벼운 장면. 웃음은 정해진 자리에만 두고, 마지막에 한 번 뒤집힌다.
test('light chapter-two beats set up the parade line and the ending, and stay out of the grave scenes',()=>{
  const at=id=>scenes.indexOf(byId(id));
  for(const [id,after,stage] of [['c02p03_kong','dawn2_2',10],['c02p04_half','dawn2_2',3],['c02p04_watch','c02p03_memorial',13],
    ['c02p05_guest','c02p04_evidence',7],['c02p06_bite','chief56',7],['c02p06_late','chief56',10]]){
    const s=byId(id);assert.deepEqual([s.after,s.afterStage,s.optional],[after,stage,true],id);
  }
  // 짤랑이 괴물을 손님이라고 부른 뒤에야, 진짜 손님을 먼저 알아보는 L90이 뒤집힌다.
  assert.match(text('c02p05_guest'),/그 손님.*때려눕힌 괴물.*모루 씨가 내세요/);
  assert.match(text('parade'),/손님들이 줄 서 계세요\. 짤랑, 또 괴물 보고…\. 꽃수레 앞에 정말 사람들이/);
  assert.ok(at('c02p05_guest')<at('parade'));
  // 뭉치의 지각은 엔딩의 첫마디보다 먼저 나온다.
  assert.match(text('c02p06_late'),/칼같잖아.*하루가 너 찾으러 다녔잖아/);
  assert.ok(at('c02p06_late')<at('ending2'));
  // 콩이는 끝까지 변한 모습 그대로 마을에 남고, 엔딩에는 나오지 않는다.
  assert.match(text('c02p03_kong'),/강아지예요!.*다리가 여섯 개인데요/);
  assert.match(text('c02p04_watch'),/강아지 콩이도 자고 있었다/);
  for(const id of ['lastline','chief56','c02p06_haru','ending2'])assert.doesNotMatch(text(id),/콩이|쇳조각|괴물|반값/,id);
  // 태연한 짤랑에게는 대표 표정을 쓴다.
  for(const [id,re] of [['c02p04_half',/반값/],['c02p05_guest',/내세요/],['parade',/줄 서 계세요/]]){
    const f=byId(id).frames.find(f=>f.who==='puppy'&&re.test(f.text));
    assert.equal(f.visual.actors.find(a=>a.who==='puppy').expression,'signature',id);
  }
});
test('a close shot holds through the sentences of one line',()=>{
  const f=byId('dawn2_1').frames.filter(f=>/다들 괜찮아요|우리 가게로 다 왔어요/.test(f.text));
  assert.deepEqual(f.map(x=>x.framing),['upper','upper']);
});

test('the P01 return stays on its own day; Click is glimpsed, met and settled on separate stages without a combat grant',()=>{
  const puppy=byId('br_puppy_settle'),discover=byId('br_click_discover'),settle=byId('br_click_settle');
  assert.equal(puppy.source.path,'work/base-remaster/cast/puppy.md');
  assert.equal(puppy.after,'dawn2_1');
  assert.match(text(puppy.id),/들것이 틈을 빠져나왔다.*오늘은 진짜 닫았어요\. 저도 가요/);
  assert.equal(discover.source.path,'work/base-remaster/cast/click.md');
  assert.match(text(discover.id),/내 목소리가 자꾸 들려서 와 봤어.*딸깍이라고 해요/);
  assert.equal(settle.after,discover.id);
  assert.match(text(settle.id),/여기 완전 살기 좋다.*빵을 반으로 나눴다/);
  assert.equal(byId('dawn2_2').after,'c02p01_meal','meeting Click is not a required beat of the base');
  for(const s of [puppy,discover,settle])assert.doesNotMatch(text(s.id),/전투 합류|보상 지급|편성 해금/);
});
test('Jjallang joins at L43, scene and join card together, after she has been seen in every region before it',()=>{
  const mate=publishedCatalog.require('mate','mate:puppy').data, scene=byId('join_puppy'), L=43;
  assert.deepEqual([mate.joinKind,mate.joinAt],['c02-clear',L]);
  assert.equal(scene.joins,'puppy');assert.equal(scene.after,'c02p03_memorial');
  // The user found the L15 join abrupt (2026-12-28); L43 is a proposal. She no longer enters combat on the day she leaves the gate.
  const heard=scenes.slice(0,scenes.indexOf(scene)).filter(s=>s.frames.some(f=>f.who==='puppy')).map(s=>s.id);
  assert.deepEqual(heard,['c02p01_crossing','br_puppy_settle','c02p04_half','c02p04_depart']);
  assert.match(text('join_puppy'),/네가 한 거야\?.*입구에서 기다리는 것도 너무 오래 했고.*저도 같이 갈게요/);
  const def=publishedCatalog.require('narrative-scene','narrative-scene:join_puppy').data;
  assert.equal(def.trigger,'event');
  const [receipt,village]=def.condition.children[0].children;
  assert.equal(receipt.value,'join:puppy');
  // A save that owned her before this change sees it once in the village, until the next stage is cleared.
  assert.deepEqual(village.children.map(x=>x.value??x.fact.id),['town-visit','mate:puppy',L,L+1]);
  assert.equal(village.children.at(-1).op,'lt');
});
test('one clear never carries several days: after a win only that day plays, the rest waits for later stages',()=>{
  const plays={};
  for(const s of scenes){
    const {data}=publishedCatalog.require('narrative-scene','narrative-scene:'+s.id);
    if(data.trigger!=='after')continue;
    const L=data.condition.children.find(x=>x.metric?.kind==='max-cleared-level'&&x.op==='gte').value;
    (plays[L]??=[]).push(s);
  }
  assert.deepEqual(plays[15].map(s=>s.id),['dawn2_1','br_puppy_settle']);
  for(const [L,list] of Object.entries(plays)){
    assert.ok(list.length<=2,L+': '+list.map(s=>s.id));
    assert.ok(list.reduce((n,s)=>n+s.frames.length,0)<=29,L);
  }
  const at=id=>{const c=publishedCatalog.require('narrative-scene','narrative-scene:'+id).data.condition.children;
    return (c.find(x=>x.metric?.kind==='trigger-level')??c.find(x=>x.metric?.kind==='max-cleared-level')).value;};
  assert.deepEqual(['c02p01_meal','br_click_glimpse','br_click_discover','br_click_settle','c02p04_stamp','deulkkak','c02p05_records','lastline','chief56'].map(at),[16,19,33,38,58,70,71,72,74]);
  assert.equal(publishedCatalog.require('narrative-scene','narrative-scene:c02p05_records').data.trigger,'card');
});
test('the glimpse of Click never follows the meeting: a save that already knows her skips it',async()=>{
  const {boot}=await import('../ar-a01/fixtures.mjs');
  const {scenesAhead}=await import('../../assets/app/commands.js');
  const app=await boot(),g=structuredClone(app.game()),after={kind:'after',cycle:2},id='narrative-scene:br_click_glimpse';
  Object.assign(g.progress,{maxL:116,endSeen:1,cycle:2});g.progress.cyc[2]={maxL:20,cur:20,stars:{},best:{},fails:{},roll:{}};
  g.scene.seen=['narrative-scene:c02p01_meal'];
  assert.ok(scenesAhead(app.catalog,g,after).includes(id));
  g.scene.seen.push('narrative-scene:br_click_discover');
  assert.ok(!scenesAhead(app.catalog,g,after).includes(id));
});
test('P04 current shutdown leads to the documentary clue, not the P05 answer',()=>{
  const evidence=byId('c02p04_evidence');
  assert.equal(evidence.phase,'postClear');
  assert.equal(evidence.after,'c02p04_shutdown');
  assert.match(text(evidence.id),/차단기를 끝까지 내렸다.*20시 41분.*과부하가 걸렸다.*보호 장치가 전기를 끊었다.*회사 본사/);
  assert.doesNotMatch(text(evidence.id),/지휘관님이에요|‘사상자 없음’|문을 닫으라/);
  assert.equal(byId('c02p05_hq_approach').after,evidence.id);
  assert.equal(byId('deulkkak').after,'c02p05_hq_approach');
});


import {battleBossSample,battleScenerySample} from '../../testlab/c02-battle-review.js';
import {biomeOf} from '../../assets/roster.js';
import {c1BossDef} from '../../assets/c1.js';
import {test as sceneryTest} from 'node:test';
import {strict as sceneryAssert} from 'node:assert';
sceneryTest('C02 previews select the shipped battle art by map identity, not phase number',()=>{
  const maps=['desert','snow','forest','lava','city','park'];
  const presentation=maps.map(id=>battleScenerySample(id));
  sceneryAssert.deepEqual(presentation.map(x=>biomeOf(x.level).id),maps);
  sceneryAssert.deepEqual(presentation.map(x=>x.level),[1,16,56,76,36,96]);
  sceneryAssert.ok(presentation.every(x=>x.params.get('scenario')==='empty'&&x.params.get('hold')==='1'));
  sceneryAssert.throws(()=>battleScenerySample('unregistered-mirror'));
});

sceneryTest('C02 reuses the five exact named battle assets, never Gomgom for the park finale',()=>{
  const ids=['desert','snow','forest','lava','city'];
  sceneryAssert.deepEqual(ids.map(id=>c1BossDef(battleBossSample(id).level)),ids.map(id=>'bboss:'+id));
  sceneryAssert.deepEqual(ids.map(id=>battleBossSample(id).level),[5,20,60,80,40]);
  sceneryAssert.equal(battleBossSample('park').id,'bboss:last-parade');
  sceneryAssert.equal(battleBossSample('park').params.get('c02Stage'),'C02-P06:20');
  sceneryAssert.equal(battleBossSample('park').label,'마지막 퍼레이드 차');
});

import {C02_STAGE_CANDIDATES,c02StageCandidate,c02StageParams} from '../../testlab/c02-battle-review.js';
import {launchLab,labContent} from '../../testlab/encounter.js';
import {prepareC02CampaignLevel} from '../../assets/mode/c02-campaign.js';

test('C02 reuses full, unique regional roads in the new order and never reuses Gomgom for the finale',()=>{
  assert.equal(C02_STAGE_CANDIDATES.length,90);
  assert.equal(new Set(C02_STAGE_CANDIDATES.map(s=>s.id)).size,90);
  assert.deepEqual(C02_STAGE_CANDIDATES.map(s=>s.chapterLevel),Array.from({length:90},(_,i)=>i+1));
  for(const r of regions){
    const rows=C02_STAGE_CANDIDATES.filter(s=>s.mapId===r.mapId);
    const playable=rows.filter(s=>s.status==='candidate');
    assert.equal(new Set(playable.map(s=>s.sourceLevel)).size,playable.length);
    assert.ok(rows.slice(0,-1).every(s=>s.bossId.startsWith('bboss:mid-')));
    const end=rows.at(-1);
    if(r.mapId==='park'){
      assert.equal(end.bossId,'bboss:last-parade');
      assert.equal(c02StageParams(end).get('c02Stage'),end.id);
    }else assert.equal(end.bossId,'bboss:'+r.mapId);
    for(const row of playable){
      const run=launchLab(labContent,{c02Stage:row.id,scenario:'empty',level:1});
      const product=prepareC02CampaignLevel(row.chapterLevel);
      assert.equal(run.mapId,r.mapId);
      assert.equal(run.screen.mapId,r.mapId);
      for(const k of ['foes','rows','props','arenaZ','par','bossHp','tag'])assert.deepEqual(run.level[k],product[k],row.id+' '+k);
      assert.equal(run.session.checkpoint().battle.config.mode.arena.boss,row.bossId);
    }
  }
  assert.throws(()=>c02StageCandidate('C02-P06:21'));
});

test('departure and boss approach land before their battles; the chief admits his silence after the closure',()=>{
  for(const [id,L] of [['c02p04_depart',41],['c02p04_shutdown',55],['c02p05_hq_approach',70]]){
    const {data}=publishedCatalog.require('narrative-scene','narrative-scene:'+id);
    assert.equal(data.trigger,'card');
    assert.deepEqual(data.condition.children.slice(0,2).map(x=>x.value),[2,L]);
  }
  assert.equal(publishedCatalog.require('narrative-scene','narrative-scene:deulkkak').data.trigger,'after');
  // 2026-12-26 사용자 승인: 사후 침묵도 촌장이 직접 말한다.
  assert.match(text('chief56'),/못 나왔어.*회사가 아무도 안 죽었다고 할 때도, 난 아니라고 안 했어.*용서해 달라고는 안 해/);
});

test('early field beats are chapter cards, without adding hard dependencies to later outcomes',()=>{
  for(const [id,L] of [['c02p01_roadblock',15],['c02p02_relay',16],['c02p02_rollcall',25],['c02p03_approach',26],['c02p03_trace',40]]){
    const {data}=publishedCatalog.require('narrative-scene','narrative-scene:'+id);
    assert.equal(data.trigger,'card');
    assert.deepEqual(data.condition.children.slice(0,2).map(x=>x.value),[2,L]);
  }
  assert.equal(byId('dawn2_1').after,'c02p01_crossing');
  assert.equal(byId('dawn2_2').after,'c02p01_meal');
  assert.equal(byId('c02p03_trace').after,'dawn2_2');
  // 2026-12-25 user decision: the squad now hopes Bingsu is a person too, but nobody ties that person to the captain
  // until the face shows after the battle.
  assert.match(text('c02p02_relay'),/우락이도 사람이었잖아요\. 그럼 빙수도…\?.*우리 대장님도/);
  assert.ok(byId('c02p02_relay').frames.every(f=>!(/빙수/.test(f.text)&&/대장님/.test(f.text))));
  assert.match(text('c02p02_rollcall'),/점호!! 하나!!.*저 안에 사람 있어.*이번엔 꺼내러 가자/);
  assert.doesNotMatch(text('c02p02_rollcall'),/대장님/);
  assert.match(text('c02p03_approach'),/따라와/);
  assert.doesNotMatch(text('c02p03_trace'),/따라와/);
  // 이슬 talks casually with the squad in both chapters; the one formal line is her running joke.
  const formal=[...scenes.flatMap(s=>s.frames),...publishedCatalog.require('narrative-scene','narrative-scene:c2_unlock_dispatch').data.frames].filter(f=>f.who==='sprite'&&/(요|니다|세요)[.?!]?$/.test(f.text)).map(f=>f.text);
  assert.deepEqual(formal,['……이슬은 이 일을 기억할 것입니다.']);
});

import {labOpen} from '../../assets/lab.js';
import {supportOpen} from '../../assets/mates.js';
test('P05 unlock reactions reuse authored lines and play one at a time between the confession and the parade',()=>{
  const shock=byId('br_eutteum_progress_c2_03');
  // The laboratory spends what field requests earn, so it follows the first finished one after the ending.
  for(const [endSeen,quest,open] of [[1,{1:1},false],[2,{},false],[2,{1:1},true]])assert.equal(labOpen({endSeen,quest,cyc:{2:{maxL:91}}}),open);
  assert.equal(shock.source.path,'work/base-remaster/cast/eutteum.md');
  assert.equal(shock.after,'chief56');
  assert.equal(byId('chief56').after,'lastline');
  assert.ok(shock.frames.some(f=>f.who==='fox'&&f.text.includes('이리 줘')));
  assert.ok(shock.frames.some(f=>f.who==='narr'&&f.visual.background==='black'));
  assert.equal(byId('parade').after,'chief56');
  for(const [s,L,previous] of [[shock,75,'chief56']]){
    const def=publishedCatalog.require('narrative-scene','narrative-scene:'+s.id).data;
    assert.deepEqual(def.condition.children.filter(x=>x.metric?.kind==='max-cleared-level').map(x=>x.value),[L]);
    assert.equal(def.condition.children.at(-1).fact.id,'narrative-scene:'+previous);
    assert.doesNotMatch(text(s.id),/박격포/);
  }
});

test('Eutteum introduces applicable research in the next region, after the event that inspired it, without a new combat or unlock gate',()=>{
  for(const [id,L,after,ammo] of [
    ['br_eutteum_progress_c2_01',20,'c02p01_meal','속사탄'],
    ['br_eutteum_progress_c2_02',30,'dawn2_2','빙결탄'],
    ['br_eutteum_progress_c2_04',45,'c02p03_memorial',null],
    ['br_eutteum_progress_c2_05',60,'c02p04_evidence','작렬탄'],
  ]){
    const scene=byId(id);
    assert.equal(scene.after,after);
    assert.equal(scene.source.path,'work/base-remaster/cast/eutteum.md');
    assert.ok(scene.frames.some(f=>f.who==='eutteum'&&(!ammo||f.text.includes(ammo))));
    const def=publishedCatalog.require('narrative-scene','narrative-scene:'+id).data;
    assert.equal(def.trigger,ammo?'event':'after');
    assert.deepEqual(def.condition.children.slice(0,2).map(x=>[x.metric.kind,x.value]),[ammo?['trigger-event','sortie-prep']:['trigger-cycle',2],['max-cleared-level',L]]);
    assert.equal(def.condition.children.at(-1).fact.id,'narrative-scene:'+after);
  }
  assert.equal(byId('c02p02_relay').after,'br_puppy_settle');
  assert.equal(byId('c02p03_approach').after,'dawn2_2');
  assert.equal(byId('c02p05_hq_approach').after,'c02p04_evidence');
});

test('C02 main line keeps its reasons and stages approved boss forms and effects',()=>{
  assert.match(text('c02p02_relay'),/확인 못 한 초소/);
  assert.match(text('c02p03_approach'),/사상자 없음.*못 돌아온 사람들 이름, 비석에 있는데/);
  // Chapter one no longer explains these, so chapter two has to introduce each link before it pays off.
  assert.match(text('c02p03_trace'),/‘잊어~’ 하고 도망갔어.*잊어…….*……언니\?/);
  assert.match(text('c02p04_shutdown'),/곱슬머리!.*그 말버릇.*하나 더.*잘하니까 더 주지.*본사가 미루랬어.*아니\. 도장 찍은 건 나야/);
  assert.match(text('c02p04_evidence'),/화르륵의 불도 꺼졌다\. 다시 켜지지 않았다/);
  assert.match(text('c02p05_hq_approach'),/이미 끝났어.*책임자님\?.*네 상사였어/);
  assert.doesNotMatch(text('c02p05_hq_approach'),/제가 쳤/);
  assert.match(text('c02p03_trace'),/언니랑 내가 같이 새긴 거야.*뽀글이의 잔재.*……언니\?.*언니도 돌아올 수 있지\? 기사님처럼/);
  // Discovery: nobody knows he is a person before the sand falls, and 모루 recognizes him only from his face.
  assert.doesNotMatch(scenes.slice(0,scenes.indexOf(byId('dawn2_1'))).flatMap(s=>s.frames).map(f=>f.text).join(' '),/기사님|사람이었/);
  assert.match(text('dawn2_1'),/데려가야 해!!.*다 왔다니까! 봐, 한 명도 안 빠졌어!.*그 안에서 사람이 나왔다.*사람이었어\?!.*으응\?\?.*사람들은 괜찮나.*셔틀 기사님\?.*우리 가게로 다 왔어요/);
  assert.match(text('dawn2_2'),/사람 얼굴이 있었다.*……대장님.*……점호\. 하나\..*둘\..*셋!.*내가 남으라고 했지.*교대 왔습니다.*문 앞 눈은 이제 제가.*살아 있었다/);
  assert.match(text('deulkkak'),/없던 걸로 하면 됐어/);
  assert.ok(scenes.flatMap(s=>s.frames).every(f=>f.who!=='narr'||!/지휘관|부대[가는]/.test(f.text)));
  const art=id=>byId(id).frames.flatMap(f=>f.visual.actors??[]).map(a=>a.art);
  assert.ok(art('c02p01_roadblock').includes('fullbody.urak.vn.king'));
  // Once a person appears the boss form never returns.
  for(const [id,who,person] of [['dawn2_1','urak','그 안에서 사람이 나왔다.'],['dawn2_2','bingsu','얼음이 떨어져 나간 자리에 사람 얼굴이 있었다.']]){
    const {frames}=byId(id), turn=frames.findIndex(f=>f.text===person), king=f=>(f.visual.actors??[]).some(x=>x.who===who);
    assert.ok(turn>0,id);
    assert.ok(king(frames[0]),id);
    assert.ok(frames.slice(turn).every(f=>!king(f)),id);
  }
  const shock=byId('br_eutteum_progress_c2_03').frames;
  assert.deepEqual(shock.filter(f=>/으악/.test(f.text)).map(f=>f.effects.map(e=>e.type)),[['flash','shake'],['flash','shake']]);
  const back=shock.find(f=>f.text.startsWith('다시 켜지자'));
  assert.equal(back.visual.background,'town-hq');
  assert.deepEqual(back.effects.map(e=>e.type),['brightness']);
});
test('C02 speech stays within one short thought per beat',()=>{
  const long=scenes.flatMap(s=>s.frames).filter(f=>f.who!=='narr'&&f.text.length>38).map(f=>f.text);
  assert.deepEqual(long,[]);
});
test('C02 staging rejects unshipped portraits, unknown cues and beats',()=>{
  const bad=change=>{const plan=structuredClone(C02_VN_PLAN);change(plan['C02-P01'].scenes[0].frames[0]);return ()=>compileC02Preview({plan});};
  assert.throws(bad(f=>{f.actors=['haru'];}),/Unshipped C02 portrait/);
  assert.throws(bad(f=>{f.cue={volume:1};}),/Invalid C02 cue/);
  assert.throws(bad(f=>{f.beats={9:{}};}),/Unknown C02 beat/);
});
test('star ammo opens with its sortie-prep scene once stars and progress are both met, then pops up once',async()=>{
  const {AMMO}=await import('../../assets/roster.js');
  const {c02RewardLevel,c02AmmoEvent}=await import('../../assets/c02.js');
  const {C1_LEVELS}=await import('../../assets/c1.js');
  const {MAJOR_UNLOCKS,majorNotices,prepNotices,prepNews}=await import('../../assets/br.js');
  const {defaults,ammoOpenOf,ammoEventReady,totalStars}=await import('../../assets/store.js');
  const four=['rapid','frost','burst','shock'];
  for(const id of four){
    assert.ok(AMMO[id].stars>3*C1_LEVELS&&AMMO[id].stars%10===0,id+' opens in C02 only');
    assert.ok(AMMO[id].stars<3*(C1_LEVELS+c02RewardLevel(id)),id+' is reachable at its stage');
    assert.equal(publishedCatalog.require('narrative-scene',c02AmmoEvent(id)).data.trigger,'event');
  }
  assert.equal(c02AmmoEvent('acid'),null);
  const known=new Set([...scenes.map(s=>s.id),...productNarrativeDefinitions().map(d=>d.id.slice('narrative-scene:'.length))]);
  for(const x of MAJOR_UNLOCKS){assert.ok(Number.isInteger(x.L),x.id);if(x.scene)assert.ok(known.has(x.scene),x.id);}
  const fill=(n,per)=>Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,per]));
  const save=(maxL,{seen=[],tips={},per=3}={})=>{const d=({...defaults(),maxL:C1_LEVELS+1,endSeen:1,cycle:2,stars:fill(C1_LEVELS,per),cyc:{2:{maxL,cur:maxL,stars:fill(maxL-1,per)}},tips});d.story={...d.story,seen};return d;};
  const ids=d=>{assert.deepEqual(majorNotices(d).filter(x=>x.section),[],'the village never announces sortie choices');return prepNotices(d).map(x=>x.id);}, saw=id=>[c02AmmoEvent(id)];
  // Stars early, progress late; and progress early, stars late.
  assert.ok(totalStars(save(11))>=AMMO.rapid.stars);assert.deepEqual(ammoEventReady(save(11)),[]);
  assert.deepEqual(ammoEventReady(save(21)),['rapid']);
  assert.deepEqual(ammoEventReady(save(91,{per:2})).sort(),['frost','rapid']);
  // Ready is not open: the scene is what opens it, and it stays open afterwards.
  assert.equal(ammoOpenOf(save(91),'rapid'),false);
  assert.equal(ammoOpenOf(save(21,{seen:saw('rapid')}),'rapid'),true);
  assert.deepEqual(ammoEventReady(save(21,{seen:saw('rapid')})),[]);
  // The first sortie choices come with their reasons: the gift at the party and the extra pair of hands at departure.
  const gift='narrative-scene:br_eutteum_discover',depart='narrative-scene:prologue2';
  assert.deepEqual(ids(save(1)),[]);
  assert.deepEqual(ids(save(1,{seen:[gift]})),['pierce']);
  assert.deepEqual(ids(save(1,{seen:[gift,depart]})),['pierce','slot1']);
  assert.equal(supportOpen(save(1)),false);assert.equal(supportOpen(save(1,{seen:[depart]})),true);
  assert.equal(supportOpen(save(2)),true,'a save already past the departure keeps its support');
  assert.equal(supportOpen({...defaults(),story:{...defaults().story,seen:[depart]}}),false);
  assert.deepEqual(ids(save(76)),[]);
  assert.deepEqual(ids(save(76,{seen:saw('shock')})),['shock']);
  assert.deepEqual(ids(save(88,{seen:saw('shock')})),['shock'],'late stars still announce');
  assert.deepEqual(ids(save(88,{seen:saw('shock'),tips:{'open:shock':1}})),[]);
  // Closing the notice keeps the mark until the item itself is looked at in the prep sheet.
  assert.deepEqual(prepNews(save(88,{seen:saw('shock'),tips:{'open:shock':1}})).map(x=>x.id),['shock']);
  assert.deepEqual(prepNews(save(88,{seen:saw('shock'),tips:{'open:shock':1,'new:shock':1}})),[]);
  assert.deepEqual(ids(save(51,{seen:['narrative-scene:c02p04_slot3']})),['slot3']);
});

test('the removed healing ammo never comes back in product text',async()=>{
  const R=await import('../../assets/roster.js'),{UNLOCK_ITEMS}=await import('../../assets/story.js');
  assert.equal(R.AMMO.cure.name,'소멸탄');
  assert.equal(UNLOCK_ITEMS.cure.name,'소멸탄');
  const shown=[R.AMMO.cure.name,R.ammoText('cure').good,R.comboText('cureMedic',true),R.ENH.cure.rare.name,R.ENH.cure.legend.name].join(' ');
  assert.doesNotMatch(shown,/치료|회복|백신|돌아와|구조대/);
  for(const f of ['roster.js','story.js','main.js','patch.js'])
    assert.doesNotMatch(readFileSync(new URL('../../assets/'+f,import.meta.url),'utf8'),/'치료탄'/,f);
});

test('the sortie card plays the star scenes, the village does not, and the unlock follows the finished scene',async()=>{
  const {boot}=await import('../ar-a01/fixtures.mjs');
  const {sceneUpcoming}=await import('../../assets/app/commands.js');
  const app=await boot(),g=structuredClone(app.game());
  const fill=n=>Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,3]));
  Object.assign(g.progress,{maxL:116,endSeen:1,cycle:2,stars:fill(115)});
  g.progress.cyc[2]={maxL:21,cur:21,stars:fill(20),best:{},fails:{},roll:{}};
  const visit={kind:'event',event:'sortie-prep'};
  assert.equal(sceneUpcoming(app.catalog,g,visit),false,'the main line comes first');
  g.scene.seen=['narrative-scene:c02p01_meal'];
  assert.equal(sceneUpcoming(app.catalog,g,visit),true);
  assert.equal(sceneUpcoming(app.catalog,g,{kind:'event',event:'town-visit'}),false);
  g.progress.cyc[2].maxL=20;assert.equal(sceneUpcoming(app.catalog,g,visit),false);
  g.progress.cyc[2].maxL=21;g.progress.stars=fill(80);assert.equal(sceneUpcoming(app.catalog,g,visit),false);
});

test('town talk is optional, never a required beat, and is not replayed once its region is over',()=>{
  const daily=scenes.filter(s=>s.optional);
  assert.deepEqual(daily.map(s=>s.id),['br_eutteum_pair_mungchi_01','c02p01_slot2','br_click_glimpse','c02p04_half','c02p03_kong','br_click_settle',
    'br_click_pair_puppy_01','c02p04_slot3','c02p04_watch','c02p04_stamp','c02p05_guest','br_cat_daily_19',
    'c02p06_bite','c02p06_late','br_click_pair_penguin_01','c02p06_haru']);
  for(const s of daily){
    assert.ok(!scenes.some(x=>x.after===s.id),s.id);
    const region=regions.find(r=>r.scenes.includes(s)), end=regions.slice(0,regions.indexOf(region)+1).reduce((n,r)=>n+r.provisionalStageCount,0);
    const rules=publishedCatalog.require('narrative-scene','narrative-scene:'+s.id).data.condition.children;
    assert.deepEqual(rules.filter(x=>x.op==='lt').map(x=>x.value),[end]);
    assert.ok(rules.find(x=>x.op==='gte').value<end);
  }
  const bad=structuredClone(C02_VN_PLAN);
  bad['C02-P02'].scenes.at(-1).after='br_click_glimpse';
  assert.throws(()=>compileC02Preview({plan:bad}),/optional/);
});

test('C02 opens something or tells something at least every five stages',()=>{
  let start=1;const at=new Set();
  for(const r of regions){
    const end=start+r.provisionalStageCount-1;
    for(const s of r.scenes)at.add(s.afterStage?start+s.afterStage-1:s.phase==='entry'?start:end);
    start=end+1;
  }
  const list=[...at].sort((a,b)=>a-b);
  list.slice(1).forEach((L,i)=>assert.ok(L-list[i]<=5,list[i]+' -> '+L));
});
