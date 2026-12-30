import test from 'node:test';
import assert from 'node:assert/strict';
import { trainingCombatNotes } from '../../assets/matesview.js';
import { heroGrowthForPlayer,heroGrowthOf,joinCombatNotes } from '../../assets/training-guide.js';

test('support previews name the affected skill and scale with the support level', () => {
  assert.equal(trainingCombatNotes('penguin', 1, 2).supportSummary, '대장 스킬 충전 속도 +19.5%');
  const cat = trainingCombatNotes('cat', 1, 2);
  assert.equal(cat.supportSummary, '다른 동료의 지원 스킬 +40% 강화');
  assert.ok(cat.support.includes(cat.supportSummary));
  assert.notEqual(trainingCombatNotes('cat', 1, 4).supportSummary, cat.supportSummary);
});

test('training shows the current Moru kit with separate lead and support levels', () => {
  const base = trainingCombatNotes('fox', 1, 2);
  assert.equal(base.cd, 15);
  assert.match(base.skill, /잃는 병력 −45%/);
  assert.match(base.passive, /5% 확률로 피해 2배/);
  assert.match(joinCombatNotes('fox',1,2).passive,/5% 확률로 피해 2배/);
  assert.match(base.support, /13\.5%/);
  const upgraded = trainingCombatNotes('fox', 2, 2);
  assert.match(upgraded.skill, /잃는 병력 −47\.8%/);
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
test('short effect copy keeps the reference troops, the mode, the gate kind and the broken-wall rule',async()=>{
  const {GROWTH_PACE,WORLD_UNIT_MM,MAX_GROWTH_BONUS_PCT}=await import('../../assets/battle/growth.js');
  const {trainingCombatNotes}=await import('../../assets/training-guide.js');
  const {HEROES}=await import('../../assets/roster.js');
  const {campaign:p,default:e}=GROWTH_PACE;
  const line=(mode,step,x)=>`${mode} ${step}마다 +${x.pct}%`;
  for(const id of Object.keys(HEROES)){
    const text=heroGrowthForPlayer(id)[1], role=heroGrowthOf(id)[0];
    if(role==='공격형')assert.equal(text,[line('본편',`${p.kills}처치`,p),line('침식 수색',`${e.kills}처치`,e)].join('\n'),id);
    else if(role==='방어형')assert.equal(text,[line('본편',`${p.mm/WORLD_UNIT_MM}m 전진`,p),line('침식 수색',`${e.mm/WORLD_UNIT_MM}m 전진`,e)].join('\n'),id);
    if(role!=='운영형')assert.equal(heroGrowthForPlayer(id)[3],`최대 +${MAX_GROWTH_BONUS_PCT}%`,id);
    if(role==='운영형')assert.match(text,/본편·침식 수색 모두 병력이 많을수록/,id);
  }
  for(const text of [HEROES.click.skill.text(1),trainingCombatNotes('click',1).skill]){
    assert.match(text,/지금 병력의 8% 즉시 합류/);   // v2.133.0: 모든 모드가 지금 병력 기준
  }
  for(const text of [HEROES.cat.skill.text(1),trainingCombatNotes('cat',1).skill])assert.match(text,/다음 사격 게이트 최대로/);
  // × 게이트에서도 붙으므로 색이나 '더하기'로 좁혀 쓰지 않는다
  assert.match(trainingCombatNotes('mungchi',1).support,/증원 게이트로 얻는 병력/);
  const {readFile}=await import('node:fs/promises');
  const raid=await readFile(new URL('../../assets/raidview.js',import.meta.url),'utf8');
  assert.match(raid,/BROKEN' \? ' · 파손 \(다음 방어전 자동 복구\)'/);
  // 분대는 자동 방어로 막아도 열린다(domain/defense.js opens)
  assert.match(raid,/번째 밤 행렬 방어 성공 필요/);
  for(const f of ['raidview.js','guard.js','domain/defense.js'])assert.doesNotMatch(await readFile(new URL('../../assets/'+f,import.meta.url),'utf8'),/직접 막기 필요/,f);
});

test('join and formation use the same current and next levels for every captain and support', async () => {
  const {MATE_IDS, starPetLv, STAR_MAX} = await import('../../assets/roster.js');
  for (const id of MATE_IDS) for (let star=1; star<=STAR_MAX; star++) for (const lv of [1, 2, 10]) {
    const notes=trainingCombatNotes(id, lv, starPetLv(star));
    const joined=joinCombatNotes(id, lv, starPetLv(star));
    assert.equal(joined.skill, notes.skill+' · 스킬 충전 '+notes.cd+'초', id);
    assert.equal(joined.passive, notes.passive, id);
    assert.equal(joined.support, notes.support, id);
    assert.equal(joined.supportName, notes.supportName, id);
    for(const line of [notes.skill,notes.passive,notes.support]){
      assert.ok(line, id);
      assert.doesNotMatch(line,/NaN|undefined/,id);
    }
  }
});

test('ability descriptions use the catalog for distances, timing, recovery and defense mode', async () => {
  const {l2,battle}=await import('../../assets/catalog/battle-allies.js');
  const get=id=>l2.find(row=>row.id===id).data;
  const blast=get('l2ability:ally-hero-penguin');
  const shell=trainingCombatNotes('penguin',1).skill;
  assert.ok(shell.includes(blast.delivery.delay.value+'초 뒤'));
  assert.ok(shell.includes(blast.shape.radius.value+'m'));
  assert.ok(shell.includes(blast.delivery.pulses+'회'));
  const horn=trainingCombatNotes('mungchi',1).skill;
  assert.ok(horn.includes(get('l2effect:ally-horn-push').op.distance.value+'m'));
  assert.ok(horn.includes(get('l2effect:ally-horn-stun').duration.value+'초'));
  const heal=battle.find(x=>x.id==='bhero:bori').data.actions.find(x=>x.peakHeal).peakHeal;
  const healNote=trainingCombatNotes('bori',1).skill;
  assert.ok(healNote.includes('구간 최고 병력의 '+heal.fraction*100+'% 즉시 회복'));
  assert.ok(healNote.includes('최소 '+heal.minimum+'명'));
  assert.match(healNote,/전투 손실만/);
  assert.doesNotMatch(healNote,/공격력 ×/);
  assert.match(trainingCombatNotes('cat',1).skill,/게이트/);
  const def=battle.find(x=>x.id==='bhero:cat').data.defense.actions[0];
  const siege=battle.find(x=>x.id===def.mod).data.effects[0];
  for (const lv of [1,2,10]) {
    const text=trainingCombatNotes('cat',lv,2,'defense').skill;
    assert.ok(text.includes(def.duration+'초간 시설 공격력 +'+Number(((siege.value[lv-1]-1)*100).toFixed(1))+'%'));
    assert.doesNotMatch(text,/게이트/);
  }
});

test('basic effects and end-of-run support use their own game data', async () => {
  const { BUILD, PETS, petP, starPetLv } = await import('../../assets/roster.js');
  for (let star=1;star<=5;star++) {
    const lv=starPetLv(star);
    const keep=BUILD.trim.keep*100+PETS.click.stay[lv-1];
    assert.ok(trainingCombatNotes('click',1,lv).support.includes(keep+'%'));
    const chance=Math.round(petP('puppy',lv)*1000)/10;
    assert.ok(trainingCombatNotes('puppy',1,lv).support.includes('코인 2배 확률 '+chance+'%'));
  }
  for (const id of ['fox','newt','eutteum','click']) assert.match(trainingCombatNotes(id,1).passive,/일반 적 밀치기/);
  assert.match(trainingCombatNotes('puppy',1).passive,/일반 적 끌어당기기/);
  // APPROVED-DIFF #749: Moru's basic attack now pushes ordinary foes.
  assert.match(trainingCombatNotes('fox',1).passive,/일반 적 밀치기/);
});
