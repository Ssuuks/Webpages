/* 밤 행렬 문구 정합(2026-12-22 사용자 결정): 구하는 것은 행렬에 홀린 생존자다.
   '물리친 적이 깨어나 주민이 된다' · '잠든 주민' 옛 설정이 방어전 글에 되살아나지 않는지 본다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAID_LINES, WHO, raidLine } from '../../assets/story.js';
import { DEF, FACS } from '../../assets/defense.js';
import { defaults } from '../../assets/store.js';
import { raidInfo, CLASSES } from '../../assets/guard.js';
import { wallResultText } from '../../assets/raidview.js';
import { midBossLabel, midBossOf } from '../../assets/c1.js';
import { BIOMES } from '../../assets/roster.js';

const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const OLD = /몽유병|변이체에서|잠든|잠에서|깨웠|깨워|깨운|깨어나|깨어났|주민이 (바로 )?깨|주민이 (바로 )?깼|옆집 사람/;
/* 주석은 빼고 화면에 나갈 글만 */
const shipped = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

test('방어전 · 복구 화면 글에 옛 수면 설정이 없다', () => {
  for (const file of ['assets/raidview.js', 'assets/defense.js', 'assets/guard.js'])
    assert.doesNotMatch(shipped(file), OLD, file);
  const lines = Object.values(RAID_LINES).flat();
  for (const line of lines) assert.doesNotMatch(line.text, OLD, line.text);
  for (const item of [...FACS, ...CLASSES]) assert.doesNotMatch(item.what ?? item.direct, OLD, item.id);
});

test('승리는 홀린 사람의 구조로 이어진다', () => {
  assert.match(RAID_LINES.won.text, /홀려/);
  assert.match(RAID_LINES.lost.text, /홀린/);
  assert.match(shipped('assets/raidview.js'), /홀린 사람을 구했어요/);
});

test('내부 셈(R · 몫 · 배율 · 위협)은 방어 화면에 나오지 않는다', () => {
  const SYSTEM = /(^|[^A-Za-z])R [\d+$]|조 몫|몫 \+|배율|위협 \d|÷/;
  for (const item of [...FACS, ...CLASSES]) assert.doesNotMatch(item.what ?? item.direct, SYSTEM, item.name);
  assert.doesNotMatch(shipped('assets/raidview.js'), /\bR \$\{|calc\.line|res\.R\b/);
});

test('행렬은 지역 보스가 아니라 그 지역 수문장이 이끈다 — 화면 이름과 정찰 글, 전투 보스가 같다', () => {
  for (const c of [1, 2]) for (let k = 1; k <= 12; k++) {
    const info = raidInfo(c, k), def = midBossOf(BIOMES[info.region].id);
    assert.match(def, /^bboss:mid-/);
    assert.equal(info.lead, midBossLabel(def));
    assert.ok(RAID_LINES.boss[info.region].text.includes(info.lead), info.lead);
  }
  for (const line of RAID_LINES.boss) assert.equal(line.who, 'folk');
  assert.match(shipped('assets/battle/raid-session.js'), /const boss=midBossOf\(biome\)/);
});

test('분대는 뭉치, 시설은 쪽지 — 쪽지가 합류하기 전에는 주민이 말한다', () => {
  assert.equal(RAID_LINES.barracks.who, 'mungchi');
  assert.equal(raidLine('fort', { mates: {} }).who, 'folk');
  assert.equal(raidLine('fort', { mates: { cat: { star: 1 } } }).who, 'cat');
  for (const line of Object.values(RAID_LINES).flat()) assert.ok(WHO[line.who] && !['goblin', 'helmet'].includes(line.who), line.text);
});

test('rescheduled third C01 alarm follows the city; C02 keeps its original snow encounter',async()=>{
 const {raidLook}=await import('../../assets/core.js');
 const {raidInfo}=await import('../../assets/guard.js');
 assert.equal(raidLook(3,1),40);
 assert.equal(raidLook(3,2),20);
 assert.notEqual(raidInfo(1,3).region,raidInfo(2,3).region);
});

test('방어 해금 안내는 실제 시점과 표준 용어를 따른다',async()=>{
 const {autoWhy}=await import('../../assets/defense.js');
 const {MAJOR_UNLOCKS}=await import('../../assets/br.js');
 assert.equal(autoWhy(defaults()),`1장 레벨 ${DEF.towerAt} 클리어 필요 (감시탑)`);
 // 감시탑은 무료로 지어져 나오므로 '지을 수 있어요' 묶음에 넣지 않는다.
 assert.ok(!MAJOR_UNLOCKS.find(x=>x.id==='watchtower').facility);
 for(const p of ['assets/raidview.js','assets/defense.js'])assert.doesNotMatch(shipped(p),/승리 후|방어 후/,p);
});

test('바리케이드 결과는 막은 병력 수 대신 실제로 소모된 내구도를 보여 준다',()=>{
 assert.equal(wallResultText(118), '길 막음 · 내구도 118 소모');
 assert.equal(wallResultText(0), '길 막음 기록 없음');
 assert.match(shipped('assets/raidview.js'), /wallResultText\(c\.saved\)/);
 assert.match(shipped('assets/raidview.js'), /f\.id === 'barricade' \? wallResultText\(f\.absorbed\)/);
});
