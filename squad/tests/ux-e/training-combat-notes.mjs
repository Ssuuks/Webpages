import test from 'node:test';
import assert from 'node:assert/strict';
import { trainingCombatNotes } from '../../assets/matesview.js';
import { heroGrowthForPlayer,heroGrowthOf,joinCombatNotes } from '../../assets/training-guide.js';

test('training shows the current Moru kit with separate lead and support levels', () => {
  const base = trainingCombatNotes('fox', 1, 2);
  assert.equal(base.cd, 15);
  assert.match(base.skill, /잃는 병력 −45%/);
  assert.match(base.passive, /5% 확률로 피해 2배/);
  assert.match(joinCombatNotes('fox',1,2).passive,/5% 확률로 피해 2배/);
  assert.match(base.support, /13\.5%/);
  const upgraded = trainingCombatNotes('fox', 2, 2);
  assert.match(upgraded.skill, /잃는 병력 −47\.78%/);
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
  assert.match(trainingCombatNotes('fox', 10).skill, /잃는 병력 −70%/);
  assert.match(trainingCombatNotes('mungchi', 1).skill, /멈/);
  const sprite = trainingCombatNotes('sprite', 1);
  assert.equal(sprite.cd, 16);
  assert.match(sprite.leadSummary, /범위 공격·이동 속박/);
  assert.match(sprite.skill, /적이 몰린 곳을 공격.*일반 적 2초 발 묶임.*공격 가능/);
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

// 짧게 줄인 문구가 기준 · 대상 · 조건을 잃지 않는지 본다(#671 검토, 2026-12-23).
test('short effect copy keeps the reference troops, the mode, the gate kind and the repair rule',async()=>{
  const {GROWTH_PACE,WORLD_UNIT_MM,MAX_GROWTH_BONUS_PCT}=await import('../../assets/battle/growth.js');
  const {trainingCombatNotes}=await import('../../assets/training-guide.js');
  const {HEROES}=await import('../../assets/roster.js');
  const {campaign:p,default:e}=GROWTH_PACE;
  const line=(mode,step,x)=>`${mode} ${step}마다 +${x.pct}%`;
  for(const id of Object.keys(HEROES)){
    const text=heroGrowthForPlayer(id)[1], role=heroGrowthOf(id)[0];
    if(role==='공격형')assert.equal(text,[line('본편',`${p.kills}처치`,p),line('무한모드',`${e.kills}처치`,e)].join('\n'),id);
    else if(role==='방어형')assert.equal(text,[line('본편',`${p.mm/WORLD_UNIT_MM}m 전진`,p),line('무한모드',`${e.mm/WORLD_UNIT_MM}m 전진`,e)].join('\n'),id);
    if(role!=='운영형')assert.equal(heroGrowthForPlayer(id)[3],`최대 +${MAX_GROWTH_BONUS_PCT}%`,id);
    if(role==='운영형')assert.match(text,/본편·무한모드 모두 병력이 많을수록/,id);
  }
  for(const text of [HEROES.click.skill.text(1),trainingCombatNotes('click',1).skill]){
    assert.match(text,/기준 병력의 12% 합류/);assert.match(text,/출격 병력/);assert.match(text,/무한모드/);
  }
  for(const text of [HEROES.cat.skill.text(1),trainingCombatNotes('cat',1).skill])assert.match(text,/다음 사격 게이트 최대로/);
  // × 게이트에서도 붙으므로 색이나 '더하기'로 좁혀 쓰지 않는다
  assert.match(trainingCombatNotes('mungchi',1).support,/증원 게이트마다 병력/);
  const {readFile}=await import('node:fs/promises');
  const raid=await readFile(new URL('../../assets/raidview.js',import.meta.url),'utf8');
  assert.match(raid,/BROKEN'\?' · 파손 \(다음 방어전 자동 복구\)':f\.state==='INACTIVE'\?' · 고장 \(수리 필요\)'/);
  // 분대는 자동 방어 · 경비 고용으로 막아도 열린다(domain/defense.js opens)
  const guard=await readFile(new URL('../../assets/guard.js',import.meta.url),'utf8');
  for(const src of [raid,guard]){assert.match(src,/번째 밤 행렬 방어 성공 필요/);assert.doesNotMatch(src,/직접 막기 필요/);}
});
