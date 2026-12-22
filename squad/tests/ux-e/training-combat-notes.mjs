import test from 'node:test';
import assert from 'node:assert/strict';
import { trainingCombatNotes } from '../../assets/matesview.js';
import { heroGrowthForPlayer,heroGrowthOf,joinCombatNotes } from '../../assets/training-guide.js';

test('training shows the current Moru kit with separate lead and support levels', () => {
  const base = trainingCombatNotes('fox', 1, 2);
  assert.equal(base.cd, 15);
  assert.match(base.skill, /45% 감소/);
  assert.match(base.passive, /5% 확률로 해당 타격 피해의 100% 추가/);
  assert.match(joinCombatNotes('fox',1,2).passive,/5% 확률로 해당 타격 피해의 100%를 추가/);
  assert.match(base.support, /13\.5%/);
  const upgraded = trainingCombatNotes('fox', 2, 2);
  assert.match(upgraded.skill, /47\.78% 감소/);
  assert.equal(upgraded.support, base.support);
  assert.equal(base.supportSummary, base.support);
  assert.notEqual(trainingCombatNotes('fox', 1, 4).supportSummary, base.supportSummary);
  assert.equal(base.skillName, '카운터');
});

test('published base kits describe actions, passives and support without legacy copy', () => {
  for (const id of ['mungchi', 'fox', 'bori', 'nabi', 'penguin', 'cat', 'sprite', 'newt', 'puppy']) {
    const x = trainingCombatNotes(id, 1, 1);
    assert.ok(x?.cd > 0 && x.skill && x.passive && x.support, id);
  }
  assert.match(trainingCombatNotes('nabi', 1, 1).support, /저격수 공격 속도/);
  assert.match(trainingCombatNotes('penguin', 1, 1).skill, /범위 공격 6회/);
  assert.equal(trainingCombatNotes('unrecognized', 1, 1), null);
});

test('CD-HR2 training summaries and details track the revised sortie abilities', () => {
  assert.doesNotMatch(trainingCombatNotes('fox', 10).skill, /멈|기절/);
  assert.match(trainingCombatNotes('fox', 10).skill, /70% 감소/);
  assert.match(trainingCombatNotes('mungchi', 1).skill, /멈/);
  const sprite = trainingCombatNotes('sprite', 1);
  assert.equal(sprite.cd, 16);
  assert.match(sprite.leadSummary, /범위 공격·이동 속박/);
  assert.match(sprite.skill, /20m.*3\.3m.*한 번.*일반 적.*2초.*공격은 할 수/);
  const newt = trainingCombatNotes('newt', 1);
  assert.match(newt.leadSummary, /대장·특수병/);
  assert.match(newt.skill, /대장·특수병 공격력.*대장·특수병 공격 속도/);
});

test('locked hero guidance follows the current M02 join data, not the legacy save schedule', async () => {
  const {MATES_DATA}=await import('../../assets/catalog/roster-legacy-data.js');
  const {MATES,HEROES}=await import('../../assets/roster.js');
  for (const {key,joinKind,joinAt} of MATES_DATA) {
    const hint=MATES[key].joinText;
    assert.ok(hint,key);
    assert.equal(HEROES[key].unlock.type,joinKind,key);
    if (joinKind==='clear') {
      assert.equal(HEROES[key].unlock.L,joinAt,key);
      if(key!=='puppy') assert.ok(hint.includes(`레벨 ${joinAt}`),key);
    } else if (joinKind==='stars') {
      assert.equal(HEROES[key].unlock.n,joinAt,key);
      assert.ok(hint.includes(`별 ${joinAt}개`),key);
    }
  }
  assert.equal(MATES.penguin.joinText,'레벨 30을 깨면 합류');
  assert.equal(MATES.nabi.joinText,'레벨 25를 깨면 합류');
  const {catalog,facts,wallet,port}=await import('../ar-m02/fixtures.mjs');
  const {createRoster,reduceRoster}=await import('../../assets/domain/roster.js');
  const joinAt=maxLevel=>reduceRoster(catalog,createRoster(),facts({maxLevel,stars:0}),
    {type:'join-progress'},port(wallet()),{revision:0});
  assert.ok(!joinAt(30).roster.members['mate:penguin']);
  assert.ok(joinAt(31).roster.members['mate:penguin']);
});

test('player-facing growth copy drops internal role/version jargon but leaves wiki taxonomy intact',()=>{
  const cases=[['mungchi','운영형','병력 비례'],['fox','공격형','처치 성장'],['bori','방어형','진군 성장']];
  for(const [id,internal,label] of cases){
    assert.equal(heroGrowthOf(id)[0],internal);
    const player=heroGrowthForPlayer(id);
    assert.equal(player[0],label);
    assert.doesNotMatch(player.join(' '),/V3|운영형|공격형|방어형|P01|P02/);
    assert.ok(player[1].length>0);
  }
});
