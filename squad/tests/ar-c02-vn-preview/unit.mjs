import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {C02_PREVIEW_REGIONS as regions} from '../../testlab/c02-vn.generated.js';
import {compileC02Preview,renderC02Preview} from '../../tools/build-c02-vn.mjs';
import {C02_VN_PLAN} from '../../work/base-remaster/c02-vn-preview-plan.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {publishedCatalog} from '../../assets/app/catalog.js';
import {C02_REGIONS} from '../../assets/c02.js';
import {WHO} from '../../assets/story.js';

const scenes=regions.flatMap(r=>r.scenes);
const byId=id=>scenes.find(s=>s.id===id);
const text=id=>byId(id).frames.map(f=>f.text).join(' ');
test('C02 preview is sourced, region-local, and separate from the C01 shipping catalog',()=>{
  assert.deepEqual(regions.map(r=>r.mapId),['desert','snow','forest','lava','city','park']);
  assert.deepEqual(regions.map(r=>r.provisionalStageCount),[15,10,15,15,15,20]);
  assert.equal(readFileSync(new URL('../../assets/catalog/c02-vn.generated.js',import.meta.url),'utf8'),renderC02Preview());
  for(const r of regions)for(const candidate of r.rewardCandidates)assert.equal(candidate.status,'pending');
  assert.equal(productNarrativeDefinitions().length,421);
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
  assert.match(text('c02p03_memorial'),/마흔하나.*나도 같이 세고 있었다.*하루 이름은 없네.*여긴 놀러 왔던 사람들만 있어.*안전요원도 있었는데.*일하던 사람들은 어떻게 됐을까요.*‘사상자 없음’은 틀렸네/);
  assert.doesNotMatch(text('c02p03_memorial'),/안전요원 한 사람|실종/);
  assert.doesNotMatch(text('c02p03_memorial'),/지휘관님이에요/);
  // 추모비 앞에서는 이름과 ‘사상자 없음’만 맞대 본다. 발전소로 가는 까닭은 떠나는 장면에서 말한다.
  assert.doesNotMatch(text('c02p03_memorial'),/전력 이상|발전소/);
  assert.match(text('c02p04_depart'),/‘일시적인 전력 이상’으로 행사를 멈췄다고/);
  // 1장의 일지는 번져서 날짜가 없다. 사고 난 밤의 기록이라는 것은 발전소에서 날짜를 맞춰 본 뒤에만 말한다.
  assert.match(text('c02p04_depart'),/20시 41분만 남았어요.*사고 난 밤 기록인지/);
  assert.match(text('c02p04_evidence'),/20시 41분이 있어요.*날짜도 사고 난 날이에요/);
  assert.equal(byId('c02p04_depart').after,'c02p03_memorial');
  assert.match(text('c02p04_evidence'),/‘일시적인 전력 이상’이.*꽃수레에 불이 붙던.*전등이 모두 꺼지던.*제가 쳤어요.*네가.*서류를 하나도 못 버렸구나/);
  assert.match(text('deulkkak'),/실종 보고서.*마흔한 명.*안전요원 한 명.*사진.*하루야.*나였다.*이거 너잖아/);
  assert.ok(byId('deulkkak').frames.every(f=>f.visual.background==='p03-office'));
  assert.deepEqual(['c02p06_slot2','c02p06_bear','c02p06_chase','c02p06_cart','c02p06_retreat','chief56','parade','ending2'].map(id=>byId(id).after),['deulkkak','deulkkak','c02p06_bear','c02p06_chase','c02p06_cart','c02p06_retreat','chief56','parade']);
  assert.match(text('c02p01_crossing'),/내려놓았던 자리에서 멈췄다.*탈은 없었다.*바로 그 자리에 틈이 있었다/);
  assert.match(text('c02p06_cart'),/곰곰이가 줄에 매달려.*저 차에서 나와요.*안에 사람이 있어.*다 살아 있는 거야/);
  assert.match(text('ending2'),/출구를 열었다.*차 안은 비어 있었다.*늦었잖아, 뭉치.*미안. 좀 늦었지/);
  assert.match(text('ending2'),/빙글 돌았다.*곰곰이도 똑같이 돌았다.*둘만의 마지막 퍼레이드/);
  assert.match(text('parade'),/내 뒤에는 아직 못 나간 손님들이 있었다.*손님들만 두고 갈 수 없어서, 나도 남았다/);
  assert.match(text('ending2'),/1, 2, 3… 41.*둘만의 마지막 퍼레이드.*쪽지가 실종 보고서를 꺼냈다.*주민 명부에 내 이름이 적혔다/);
  assert.equal(byId('ending2').frames.filter(f=>f.who==='haru').map(f=>f.text).join(' '),'늦었잖아, 뭉치. 고마워. 이제 가.');
  assert.ok(scenes.flatMap(s=>s.frames).every(f=>!f.visual.actors?.some(a=>['haru','cmd'].includes(a.who))));
});

// 2026-12-26 사용자 지시: 대사는 말하는 사람이 그때 아는 일만 말한다(SCENARIO '2장 후반 지식표').
test('late chapter two keeps the order in which people learn things, and Haru stays an open hope until the ending',()=>{
  const at=id=>scenes.indexOf(byId(id)), before=id=>scenes.slice(0,at(id)).flatMap(s=>s.frames).map(f=>f.text).join(' ');
  // 숫자부대는 하루의 생사를 모른다. 엔딩 전에는 죽었다거나 못 데려온다고 단정하지 않는다.
  assert.doesNotMatch(before('ending2'),/하루[^.?!]*(죽었어|죽었다\.|못 데려|못 돌아)/);
  assert.match(text('deulkkak'),/마흔하나까지.*회사도 몰랐던.*모른다고 적었어야죠.*그래도 넌 돌아왔잖아.*그럼 하루도/);
  const haru=byId('c02p06_haru');
  assert.deepEqual([haru.after,haru.afterStage,haru.optional],['chief56',17,true]);
  assert.match(text('c02p06_haru'),/3년 만에 왔잖아.*대답하지 못했다.*데리러 갈 거야/);
  assert.doesNotMatch(text('c02p06_haru'),/아무도 없었/);
  assert.match(text('parade'),/나가라는 방송은 내가 할게.*한 사람도 안 빼놓는다.*3년 전 그날, 나도 이 방송을 들었다.*문 열러 왔어/);
  // 두 사진을 찾는 순간에 처음 신원을 밝힌다.
  assert.doesNotMatch(before('deulkkak'),/실종 보고서|이거 너잖아|지휘관님이에요/);
  assert.match(text('chief56'),/왜 문을 안 열어.*내가 닫으라 했어.*운영 부장이 나.*그 문만 꼭 열어 줘.*내가 출구에 서 있을게. 마지막 사람까지 확인할 거여/);
  // 2026-12-31 사용자 지시: 엔딩을 아는 작가의 시점으로 쓰지 않는다. 결전 전의 명단은 구한 사람을 확인하려는 것이고, 배웅은 차가 빈 것을 본 뒤에만 한다.
  const park=regions.find(r=>r.mapId==='park').scenes, waiting=park.slice(0,park.indexOf(byId('ending2'))).flatMap(s=>s.frames).map(f=>f.text).join(' ');
  assert.doesNotMatch(waiting,/이름[^.?!]*(부를|불러|부르)|배웅|추모/);
  assert.equal(byId('parade').frames[0].text,'퍼레이드 차에 갇힌 사람들을 구하러, 다들 짐을 챙겨 나왔다.');
  assert.match(text('parade'),/비석 이름 적어 왔어. 다 나왔는지 촌장님이 확인할 거야/);
  assert.match(text('ending2'),/차 안은 비어 있었다.*마음만 남아.*집으로 돌아가십시오.*구한 사람을 확인하려던 명단으로, 촌장이 이름을 불렀다.*이슬이 따라 부르다 한 번 멈췄다가.*1, 2, 3… 41/);
  // 방송과 무전의 일상은 딸깍이 자책하기 전에 나온다. 퍼레이드 순서와 꽃수레 사이에는 일상 장면이 없다.
  assert.deepEqual([byId('br_click_pair_penguin_01').after,byId('br_click_pair_penguin_01').afterStage],['c02p01_return',12]);
  assert.ok(at('br_click_settle')<at('br_click_pair_penguin_01')&&at('br_click_pair_penguin_01')<at('c02p05_mic'));
  assert.equal(at('c02p06_cart'),at('c02p06_route')+1);
  // 도시로 떠날 때 촌장의 반응만 보인다.
  assert.match(text('c02p05_depart'),/옆 출구로 나눈댔거든.*촌장이 잠깐 고개를 들었다/);
  assert.doesNotMatch(before('chief56'),/운영 부장이 나|출구를 닫으라 한 사람도/);
  // 사고를 맞춰 보는 장면은 설명이 아니라 방송의 결과를 처음 안 딸깍에서 끝난다.
  assert.match(text('c02p05_depart'),/거기도 타고 있었는데.*난 몰랐어.*내가 기다리라고 했잖아/);
  // 왜 남았는지는 L90에 본인이 떠올린다.
  assert.match(text('deulkkak'),/그날도 사람들을 세고 있었다.*그다음은 떠오르지 않았다/);
  assert.match(text('parade'),/손님들만 두고 갈 수 없어서, 나도 남았다/);
  // 차를 부수기 전에는 목소리만 들린다.
  assert.doesNotMatch(before('ending2'),/줄지어 서 있었다|마음만 남아|차 안은 비어/);
  assert.match(text('ending2'),/아무도 나오지 않았다.*목소리는 들렸는데.*마음만 남아.*작은 빛.*곰곰이는 문으로 가지 않았다.*곰곰이가 보랏빛 속으로 빨려 들어갔다/);
  assert.doesNotMatch(scenes.flatMap(s=>s.frames).map(f=>f.text).join(' '),/영혼|성불|묶여 있|마흔한 장|표, 한 장도/);
});

// 2026-12-26 사용자 승인: 2장의 가벼운 장면. 웃음은 정해진 자리에만 두고, 마지막에 한 번 뒤집힌다.
test('light chapter-two beats set up the parade line and the ending, and stay out of the grave scenes',()=>{
  const at=id=>scenes.indexOf(byId(id));
  for(const [id,after,stage] of [['c02p03_kong','dawn2_2',10],['c02p04_half','c02p04_park',9],['c02p04_watch','c02p03_memorial',13],
    ['c02p05_guest','c02p04_evidence',5],['c02p06_bite','deulkkak',3],['c02p06_late','deulkkak',8]]){
    const s=byId(id);assert.deepEqual([s.after,s.afterStage,s.optional],[after,stage,true],id);
  }
  // 짤랑이 괴물을 손님이라고 부른 뒤에야, L90에는 손님을 내보내려고 표를 팔지 않는다.
  assert.match(text('c02p05_guest'),/그 손님.*때려눕힌 괴물.*모루 씨가 내세요/);
  assert.match(text('parade'),/오늘은 표 안 팔아요. 다들 나가는 날이니까/);
  assert.ok(at('c02p05_guest')<at('parade'));
  // 뭉치의 지각은 엔딩의 첫마디보다 먼저 나온다.
  assert.match(text('c02p06_late'),/칼같잖아.*하루가 너 찾으러 다녔잖아/);
  assert.ok(at('c02p06_late')<at('ending2'));
  // 콩이는 끝까지 변한 모습 그대로 마을에 남고, 엔딩에는 나오지 않는다.
  assert.match(text('c02p03_kong'),/강아지예요!.*다리가 여섯 개인데요/);
  assert.match(text('c02p04_watch'),/강아지 콩이도 자고 있었다/);
  for(const id of ['deulkkak','chief56','c02p06_haru','ending2'])assert.doesNotMatch(text(id),/콩이|쇳조각|괴물|반값/,id);
  // 태연한 짤랑에게는 대표 표정을 쓴다.
  for(const [id,re] of [['c02p04_half',/반값/],['c02p05_guest',/내세요/],['parade',/표 안 팔아요/]]){
    const f=byId(id).frames.find(f=>f.who==='puppy'&&re.test(f.text));
    assert.equal(f.visual.actors.find(a=>a.who==='puppy').expression,'signature',id);
  }
});
// 2026-12-30 사용자 지적: '설정은 있는데 진행에서 대사로 충분히 풀리지 못했고, 마지막에 빨리 설정만 뱉어내고 끝낸 느낌'.
test('chapter two plants each answer in the stages before it, and rescue scenes keep recognition, answer and handover apart',()=>{
  const at=id=>scenes.indexOf(byId(id));
  // [단서 장면, 단서, 답이 나오는 장면, 답]
  for(const [clue,seen,answer,told] of [
    ['c02p01_count',/다 온 거 보고/,'dawn2_1',/한 분도 안 빠지고요/],
    ['c02p02_roster',/대장님 글씨.*남으라고 했어.*교대가 온다고/,'dawn2_2',/내가 남으라고 했지.*교대가 바로 올 줄/],
    ['c02p02_snow',/문 앞 눈.*담요 두 장.*순찰 도는 길/,'dawn2_2',/순찰이 남았다/],
    ['c02p03_mark',/나보다 잘하는 사람.*표식 있는 데만/,'c02p03_trace',/언니랑 내가 같이 새긴/],
    ['c02p03_tail',/지금까진 그랬어.*하나씩은 남아 있었어/,'ending2',/덮어 주는 것만 남아.*기다리던 마음만 남아/],
    ['c02p04_line',/한 줄이요/,'c02p04_evidence',/‘사상자 없음.’ 이 문장, 제가 쳤어요/],
    ['c02p05_mic',/그다음 말이 안 나와/,'ending2',/이제 집으로 돌아가십시오/],
    ['c02p05_soup',/사진만 내미셨어요/,'deulkkak',/사진 들고 가족 찾으러 오신 분들/],
    ['c02p06_route',/공연하는 거야, 혼자서/,'ending2',/둘만의 마지막 퍼레이드/],
  ]){
    assert.match(text(clue),seen,clue);assert.match(text(answer),told,answer);
    assert.ok(at(clue)<at(answer),clue+' → '+answer);assert.equal(byId(clue).optional,true,clue);
  }
  // 플레이어가 먼저 짐작하게 두고, 아무도 답을 앞질러 말하지 않는다.
  for(const id of ['c02p02_roster','c02p02_snow'])assert.doesNotMatch(text(id),/빙수[^.?!]*대장/,id);
  assert.doesNotMatch(text('c02p03_mark')+text('c02p03_tail'),/언니|침식/);
  assert.doesNotMatch(text('c02p04_line'),/사상자|제가 쳤/);
  // L25: 알아봄 → 점호에 대답 → 사과 → 임무 교대 → 치료 → 두 사람만 남는 순간
  assert.match(text('dawn2_2'),/사람 얼굴이 있었다.*대장님.*점호. 하나.*둘..*셋!.*다 있군.*미안하다.*교대 왔습니다.*인계한다.*살아 있었다.*보건소.*울어도 돼요/);
  // 끊긴 마지막 안내는 사고 정본의 말 그대로다. 나가라는 안내는 엔딩에서 처음 온전히 한다.
  const cutOff='아직 나가지 못한 손님이 계십니다… 돌아오—';
  assert.ok(readFileSync(new URL('../../work/base-remaster/world-rules/accident.md',import.meta.url),'utf8').includes(cutOff));
  assert.ok(byId('c02p05_depart').frames.some(f=>f.who==='click'&&f.text.includes(cutOff)));
  // 빙수 그림은 알아봄 · 점호 · 인계의 세 대목에만 뜨고, 대목 안에서는 끊기지 않는다(2026-12-30 독립 검증 의견).
  const relief=byId('dawn2_2').frames,on=f=>f?.visual.cg==='c02-p02-captain-relief';
  assert.deepEqual(relief.filter((f,i)=>on(f)&&!on(relief[i-1])).map(f=>f.text),['얼음이 떨어져 나간 자리에 사람 얼굴이 있었다.','눈은 떴는데 아무도 보고 있지 않았다.','대장님, 교대 왔습니다.']);
  // 단서 장면은 짧다. 첫 안(12~19컷)은 사용자가 '너무 길어진거같음'이라고 했다.
  for(const id of ['c02p01_count','c02p02_roster','c02p02_snow','c02p03_report','c02p03_mark','c02p03_tail','c02p04_line','c02p05_mic','c02p05_soup','c02p06_route'])assert.ok(byId(id).frames.length<=11,id);
  // L71은 사진을 본 다음 날의 출발이다.
  assert.match(text('c02p06_slot2'),/내 사진이 놓여.*내가 찾았잖아.*촌장이 뭔가 말하려다 말았다.*셋이 가요/);
});
test('a close shot holds through the sentences of one line',()=>{
  const f=byId('dawn2_1').frames.filter(f=>/다들 괜찮아요|우리 가게로 다 왔어요/.test(f.text));
  assert.deepEqual(f.map(x=>x.framing),['upper','upper']);
});

test('Click hears her voice at the crack and returns after L1, before any rescue is known',()=>{
  assert.match(text('c02p01_crossing'),/내 목소린데.*누가 틀고.*난 여기 있는데/);
  const first=byId('c02p01_return'),settle=byId('br_click_settle');
  assert.equal(first.after,'c02p01_crossing');assert.equal(first.afterStage,1);
  assert.match(text(first.id),/마을로 같이 가자.*뭐가 있었어.*모래 고개.*우리가 알던 모래 고개랑 좀 달라.*마을로 돌아왔다/);
  assert.doesNotMatch(text(first.id),/사람|우락|기사님/);
  assert.equal(settle.after,first.id);assert.equal(settle.afterStage,10);
  assert.match(text(settle.id),/여기 완전 살기 좋다.*빵을 반으로 나눴다/);
  assert.equal(byId('c02p01_meal').after,'dawn2_1');
  for(const s of [first,settle])assert.doesNotMatch(text(s.id),/전투 합류|보상 지급|편성 해금/);
});
test('Jjallang returns at L47 and joins at L63 on the receipt, independent of optional reads',async()=>{
  const park=byId('c02p04_park');
  assert.equal(park.afterStage,7);assert.equal(park.after,'c02p04_depart');
  assert.match(text(park.id),/마을로 온다며.*방송이 나오니까.*나도 그게 궁금해/);
  for(const s of scenes.slice(0,scenes.indexOf(park)))assert.doesNotMatch(JSON.stringify(s.frames),/puppy|짤랑/,s.id);
  for(const [id,stage] of [['c02p04_half',9],['br_click_pair_puppy_01',11]]){
    assert.equal(byId(id).after,park.id);assert.equal(byId(id).afterStage,stage);
  }
  const mate=publishedCatalog.require('mate','mate:puppy').data, scene=byId('join_puppy');
  const city=C02_REGIONS.find(r=>r.id==='C02-P05');
  assert.deepEqual([mate.joinKind,mate.joinAt],['c02-clear',63]);
  assert.equal(city.start+scene.afterStage-1,mate.joinAt);
  assert.equal(scene.joins,'puppy');assert.equal(scene.after,park.id);
  const def=publishedCatalog.require('narrative-scene','narrative-scene:join_puppy').data;
  assert.equal(def.trigger,'event');
  const [receipt,village]=def.condition.children[0].children;
  assert.equal(receipt.value,'join:puppy');
  // A save that owned her before this change sees it once in the village, until L64 is cleared.
  assert.deepEqual(village.children.map(x=>x.value??x.fact.id),['town-visit','mate:puppy',63,64]);
  assert.equal(village.children.at(-1).op,'lt');
  const {boot}=await import('../ar-a01/fixtures.mjs');
  const {sceneUpcoming}=await import('../../assets/app/commands.js');
  const app=await boot(),g=structuredClone(app.game());
  Object.assign(g.progress,{maxL:116,endSeen:1,cycle:2});
  const c2=g.progress.cyc[2]={maxL:63,cur:63,stars:{},best:{},fails:{},roll:{}};
  g.roster.members['mate:puppy']={level:1,star:1,resonance:0};
  const eligible=event=>sceneUpcoming(app.catalog,g,{kind:'event',event,only:'join_puppy'});
  assert.equal(eligible('join:puppy'),false,'the park encounter must be seen or skipped');
  g.scene.seen=['narrative-scene:c02p04_park'];
  assert.equal(eligible('town-visit'),false);
  c2.maxL=64;
  assert.equal(eligible('join:puppy'),true);
  assert.equal(eligible('town-visit'),true);
  c2.maxL=65;
  assert.equal(eligible('town-visit'),false);
  g.scene.seen.push('join_puppy');
  assert.equal(eligible('join:puppy'),false);
});
test('P04 current shutdown leads to the documentary clue, not the P05 answer',()=>{
  const evidence=byId('c02p04_evidence');
  assert.equal(evidence.phase,'postClear');
  assert.equal(evidence.after,'c02p04_shutdown');
  assert.match(text(evidence.id),/차단기를 끝까지 내렸다.*20시 41분.*과부하가 걸렸다.*보호 장치가 전기를 끊었다.*제가 쳤어요.*보고서가 더/);
  assert.doesNotMatch(text(evidence.id),/지휘관님이에요|실종 보고서|문을 닫으라/);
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
  assert.ok(rows.slice(0,-1).every(s=>s.mapId==='park'&&[5,15].includes(s.local)?s.bossId===(s.local===5?'bboss:park':'bboss:parade'):s.bossId.startsWith('bboss:mid-')));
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
  for(const [id,L] of [['c02p04_depart',41],['c02p04_shutdown',55],['c02p05_hq_approach',70],['c02p06_bear',75],['c02p06_cart',85]]){
    const {data}=publishedCatalog.require('narrative-scene','narrative-scene:'+id);
    assert.equal(data.trigger,'card');
    assert.deepEqual(data.condition.children.slice(0,2).map(x=>x.value),[2,L]);
  }
  assert.equal(publishedCatalog.require('narrative-scene','narrative-scene:deulkkak').data.trigger,'after');
  // 2026-12-26 사용자 승인: 사후 침묵도 촌장이 직접 말한다.
  assert.match(text('chief56'),/맞다고 믿었어.*회사가 아무 일 없었다고 할 때도, 난 가만있었어.*용서해 달라고는 안 해/);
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
  assert.match(text('c02p02_relay'),/달구 아저씨도 돌아오셨잖아요\. 그럼 빙수도…\?.*우리 대장님도/);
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
test('shock follows the report without waiting for the later confession',()=>{
  const shock=byId('br_eutteum_progress_c2_03');
  // The laboratory spends what field requests earn, so it follows the first finished one after the ending.
  for(const [endSeen,quest,open] of [[1,{1:1},false],[2,{},false],[2,{1:1},true]])assert.equal(labOpen({endSeen,quest,cyc:{2:{maxL:91}}}),open);
  assert.equal(shock.source.path,'work/base-remaster/cast/eutteum.md');
  assert.equal(shock.after,'deulkkak');
  assert.equal(byId('chief56').after,'c02p06_retreat');
  assert.ok(shock.frames.some(f=>f.who==='fox'&&f.text.includes('이리 줘')));
  assert.ok(shock.frames.some(f=>f.who==='narr'&&f.visual.background==='black'));
  assert.equal(byId('parade').after,'chief56');
  for(const [s,L,previous] of [[shock,75,'deulkkak']]){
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
  assert.equal(byId('c02p02_relay').after,'c02p01_meal');
  assert.equal(byId('c02p03_approach').after,'dawn2_2');
  assert.equal(byId('c02p05_hq_approach').after,'c02p04_evidence');
});

test('C02 main line keeps its reasons and stages approved boss forms and effects',()=>{
  assert.match(text('c02p02_relay'),/확인 못 한 초소/);
  assert.match(text('c02p03_approach'),/사상자 없음.*못 돌아온 사람들 이름, 비석에 있는데/);
  // Chapter one no longer explains these, so chapter two has to introduce each link before it pays off.
  assert.match(text('c02p03_trace'),/‘잊어~’ 하고 도망갔어.*잊어…….*……산들 언니\?/);
  assert.match(text('c02p04_shutdown'),/곱슬머리!.*그 말버릇.*하나 더.*잘하니까 더 주지.*본사가 미루랬어.*아니\. 도장 찍은 건 나야/);
  assert.match(text('c02p04_evidence'),/화르륵의 불도 꺼졌다\. 다시 켜지지 않았다/);
  assert.match(text('c02p05_hq_approach'),/이미 끝났어.*책임자님\?.*네 상사였어/);
  assert.doesNotMatch(text('c02p05_hq_approach'),/제가 쳤/);
  assert.match(text('c02p03_trace'),/언니랑 내가 같이 새긴 거야.*뽀글이가 비석 글자 위를 덮고.*……산들 언니\?.*언니도 돌아올 수 있지\? 기사님처럼/);
  // Discovery: nobody knows he is a person before the sand falls, and 모루 recognizes him only from his face.
  assert.doesNotMatch(scenes.slice(0,scenes.indexOf(byId('dawn2_1'))).flatMap(s=>s.frames).map(f=>f.text).join(' '),/기사님|사람이었/);
  assert.match(text('dawn2_1'),/데려가야 해!!.*다 왔다니까! 봐, 한 명도 안 빠졌어!.*그 안에서 사람이 나왔다.*사람이었어\?!.*으응\?\?.*사람들은 괜찮나.*달구 아저씨\?.*셔틀 기사님이에요.*우리 가게로 다 왔어요/);
  assert.match(text('dawn2_2'),/사람 얼굴이 있었다.*……서리 대장님.*……점호\. 하나\..*둘\..*셋!.*내가 남으라고 했지.*교대 왔습니다.*문 앞 눈은 이제 제가.*살아 있었다/);
  assert.match(text('deulkkak'),/모르니까… 없던 걸로 했지/);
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
test('human names first appear in the recognition dialogue and human nameplates follow it',()=>{
  const c01=productNarrativeDefinitions().map(d=>d.data);
  assert.doesNotMatch(JSON.stringify(c01),/달구|서리|산들/);
  for(const [id,name,who] of [['dawn2_1','달구','fox'],['dawn2_2','서리','nabi'],['c02p03_trace','산들','sprite']]){
    const scene=byId(id);
    const captions=({title,frames})=>[title,...frames.flatMap(f=>[WHO[f.who].name,f.text])];
    assert.ok(!scenes.slice(0,scenes.indexOf(scene)).flatMap(captions).some(s=>s.includes(name)),id);
    assert.ok(!scene.title.includes(name),id);
    const first=scene.frames.find(f=>f.text.includes(name)||WHO[f.who].name.includes(name));
    assert.equal(first.who,who,id);
    assert.ok(first.text.includes(name),id);
  }
  const rescue=byId('dawn2_1').frames;
  assert.equal(WHO[rescue.find(f=>f.text.startsWith('사람들은?')).who].name,'남자');
  assert.equal(WHO[rescue.find(f=>f.text==='……다?').who].name,'달구');
  assert.equal(WHO[byId('dawn2_2').frames.find(f=>f.text==='……점호. 하나.').who].name,'서리');
  const meal=byId('c02p01_meal').frames.find(f=>f.text==='배고파서 못 눕겠어.');
  assert.deepEqual(meal.visual.actors,[{who:meal.who,art:'fullbody.urak.vn.human',slot:'center'}]);
  assert.equal(WHO[meal.who].name,'달구');
  assert.match(text('c02p03_memorial'),/사람은 없었다.*덮여 있던 이름만 멀쩡하고요.*안 잊을게, 언니/);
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
  const save=(maxL,{seen=[],tips={},per=3}={})=>{const d=({...defaults(),maxL:C1_LEVELS+1,endSeen:1,cycle:2,stars:fill(C1_LEVELS,per),cyc:{2:{maxL,cur:maxL,stars:fill(maxL-1,per)}},tips:{'open:cap1':1,'new:cap1':1,...tips}});d.story={...d.story,seen};return d;};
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
  assert.deepEqual(ids(save(51)),[]);
  assert.deepEqual(ids(save(71,{seen:['narrative-scene:c02p06_slot2']})),['slot2']);
  const end=save(91,{seen:['narrative-scene:c02p06_slot3']});
  assert.deepEqual(prepNotices(end,true),[]);
  end.endSeen=2;
  assert.deepEqual(ids(end),['cap2']);
  assert.deepEqual(prepNotices(end,true).map(x=>x.id),['cap2','slot3']);
  assert.match(prepNotices(end)[0].text,/30단계.*Lv9/);
  for(const per of [2,3]){
    const first=save(1,{per});first.tips={};
    assert.match(prepNotices(first)[0].text,per===3?/25단계.*Lv8/:/20단계.*Lv7/);
  }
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
  assert.equal(sceneUpcoming(app.catalog,g,visit),false,'the meal comes first');
  g.scene.seen=['narrative-scene:c02p01_meal'];
  assert.equal(sceneUpcoming(app.catalog,g,visit),true);
  assert.equal(sceneUpcoming(app.catalog,g,{kind:'event',event:'town-visit'}),false);
  g.progress.cyc[2].maxL=20;assert.equal(sceneUpcoming(app.catalog,g,visit),false);
  g.progress.cyc[2].maxL=21;g.progress.stars=fill(80);assert.equal(sceneUpcoming(app.catalog,g,visit),false);
});

test('town talk is optional, never a required beat, and is not replayed once its region is over',()=>{
  const daily=scenes.filter(s=>s.optional);
  assert.deepEqual(daily.map(s=>s.id),['c02p01_count','br_eutteum_pair_mungchi_01','br_click_settle','br_click_pair_penguin_01','c02p02_roster','br_penguin_pair_nabi_02','c02p02_snow',
    'c02p03_report','br_sprite_pair_bori_01','c02p03_mark','c02p03_kong','c02p03_tail',
    'c02p04_line','c02p04_half','br_click_pair_puppy_01','c02p04_watch','c02p05_mic','c02p05_guest','br_cat_daily_19','c02p05_soup',
    'c02p06_bite','c02p06_late','c02p06_route','c02p06_haru']);
  for(const s of daily){
    assert.ok(!scenes.some(x=>x.after===s.id),s.id);
    const region=regions.find(r=>r.scenes.includes(s)), end=regions.slice(0,regions.indexOf(region)+1).reduce((n,r)=>n+r.provisionalStageCount,0);
    const rules=publishedCatalog.require('narrative-scene','narrative-scene:'+s.id).data.condition.children;
    assert.deepEqual(rules.filter(x=>x.op==='lt').map(x=>x.value),[end===90&&s.afterStage<15?84:end]);
    assert.ok(rules.find(x=>x.op==='gte').value<end);
  }
  const bad=structuredClone(C02_VN_PLAN);
  bad['C02-P02'].scenes.at(-1).after='br_click_settle';
  assert.throws(()=>compileC02Preview({plan:bad}),/optional/);
});

test('C02 opens something or tells something every five stages',()=>{
  let start=1;const at=new Set();
  for(const r of regions){
    const end=start+r.provisionalStageCount-1;
    for(const s of r.scenes)at.add(s.afterStage?start+s.afterStage-1:s.phase==='entry'?start:end);
    start=end+1;
  }
  const list=[...at].sort((a,b)=>a-b);
  // Optional town life at L10 now fills the former support slot.
  list.slice(1).forEach((L,i)=>assert.ok(L-list[i]<=5, list[i]+' → '+L));
});

test('story gaps exclude star unlocks, and skipped park encounters stay cleared on retries',async()=>{
  const {boot}=await import('../ar-a01/fixtures.mjs');
  const {sceneUpcoming}=await import('../../assets/app/commands.js');
  const app=await boot(),g=structuredClone(app.game());
  Object.assign(g.progress,{maxL:116,endSeen:1,cycle:2});
  const c2=g.progress.cyc[2]={maxL:1,cur:1,stars:{},best:{},fails:{},roll:{}};
  const points=new Set();
  for(const [i,r] of regions.entries())for(const s of r.scenes){
    if(s.opens||s.joins||s.phase==='endlessPrep')continue;
    const {start,end}=C02_REGIONS[i];
    const level=s.afterStage?start+s.afterStage-1:s.phase==='entry'?start:end;
    points.add(level-Number(['entry','preBoss'].includes(s.phase)));
  }
  for(let L=1;L<=86;L++)assert.ok(Array.from({length:5},(_,i)=>L+i).some(n=>points.has(n)),'empty after '+L);
  const seen=id=>g.scene.seen.push('narrative-scene:'+id);
  seen('deulkkak');
  for(const [L,card,after] of [[75,'c02p06_bear',['c02p06_chase']],[85,'c02p06_cart',['c02p06_retreat','chief56']]]){
    Object.assign(c2,{maxL:L,cur:L});
    const due=(kind,id)=>sceneUpcoming(app.catalog,g,{kind,cycle:2,L,only:'narrative-scene:'+id});
    assert.ok(due('card',card),card);
    seen(card);
    c2.maxL++;
    for(const id of after){assert.ok(due('after',id),id);seen(id);}
    assert.equal(due('card',card),false);
    for(const id of after)assert.equal(due('after',id),false);
  }
});

test('pre-park saves catch up on the next card and replay acknowledged joins without rewards',async()=>{
  const {boot}=await import('../ar-a01/fixtures.mjs');
  const {narrativeCtx}=await import('../../assets/app/owners.js');
  const {reduceScene,sceneQuery}=await import('../../assets/domain/scene.js');
  const app=await boot(),ns=id=>'narrative-scene:'+id;
  const beats=['c02p06_bear','c02p06_chase','c02p06_cart','c02p06_retreat','parade'].map(ns);
  for(const cleared of [74,75,76,84,85,86,89,90]){
    const g=structuredClone(app.game()),L=cleared+1;
    Object.assign(g.progress,{maxL:116,endSeen:cleared===90?2:1,cycle:2});
    g.progress.cyc[2]={maxL:L,cur:L,stars:{},best:{},fails:{},roll:{}};
    let active=null;
    const ctx=()=>narrativeCtx(app.catalog,g,{internal:true,active});
    const view=()=>sceneQuery(g.scene,ctx(),app.catalog);
    const past=()=>view().past.map(x=>x.id);
    const send=cmd=>{
      const r=reduceScene(g.scene,ctx(),{sessionId:'compat',...cmd},app.catalog);
      assert.ok(r.ok,JSON.stringify([cleared,cmd,r]));
      g.scene=structuredClone(r.scene);active=r.active;
      return r.continuation;
    };
    g.scene.seen.push(ns('deulkkak'));
    assert.deepEqual(past().filter(id=>beats.includes(id)),[]);
    g.scene.seen.push(ns('lastline'),ns('chief56'));
    g.scene.history[ns('chief56')]={read:true,omitted:false};
    assert.equal(past().includes(ns('chief56')),cleared>=85);
    assert.deepEqual(past().filter(id=>beats.includes(id)).sort(),beats.slice(0,cleared>=85?4:cleared>=75?2:0).sort());
    if(cleared===90){
      g.scene.seen.push(ns('ending2'));
      for(const mate of ['eutteum','click']){
        const id=ns('br_'+mate+'_join');
        g.roster.members['mate:'+mate]={level:7,star:1,resonance:0};
        g.notice.acquisitions.push({id:mate,acknowledged:false});
        assert.ok(!past().includes(id));
        g.notice.acquisitions.at(-1).acknowledged=true;
        assert.ok(past().includes(id));
        const before=structuredClone(g);
        send({type:'replay-scene',id});
        send({type:'skip-scene',id,cursor:0});
        assert.deepEqual(g,before);
      }
      const {pastStoryGroups}=await import('../../assets/townview.js');
      const order=['ending2','br_eutteum_join','br_click_join'].map(ns);
      const groups=pastStoryGroups(app.catalog,order.toReversed().map(id=>({id})));
      assert.deepEqual(groups.story.flatMap(g=>g.entries.map(x=>x.id)),order);
      continue;
    }
    const where={kind:'card',cycle:2,L},enqueue={type:'enqueue-scenes',where,continuation:where};
    send(enqueue);
    const played=[];
    let route;
    while(view().nextId){
      const id=view().nextId;
      played.push(id);
      send({type:'start-scene',id});
      route=send({type:'skip-scene',id,cursor:0});
    }
    assert.deepEqual(played,beats.slice(0,cleared===89?5:cleared>=85?4:cleared===84?3:cleared>=75?2:1),String(cleared));
    assert.deepEqual(route,where);
    send(enqueue);
    assert.equal(view().nextId,null);
  }
});
