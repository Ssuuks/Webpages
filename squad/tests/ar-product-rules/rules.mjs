/* 화면에 나오는 셈과 글: 마을 주민 · 점, 방어 확률 · 셈 글, 의뢰 판정, 보스 이름 띠.
   명령(저장)은 ar-m0x · ar-n0x가, 여기서는 그 명령과 화면이 함께 쓰는 셈 함수를 본다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../../assets/core.js';
import * as S from '../../assets/store.js';
import * as T from '../../assets/town.js';
import { villagePlate, raidGateTile } from '../../assets/settlementart.js';
import { PRODUCT_IMAGE_ROLES } from '../../assets/product-image-art.generated.js';
import * as G from '../../assets/guard.js';
import * as D from '../../assets/defense.js';
import { FACILITY_BP } from '../../assets/facilities.js';
import * as Q from '../../assets/quest.js';
import * as K from '../../assets/chronicle.js';
import * as P from '../../assets/playlog.js';
import * as R from '../../assets/roster.js';
import { RAID_LINES, WHO, QUEST_TEXT, QUEST_SRC, QUEST_CAUSE } from '../../assets/story.js';

const src = (f) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const LAST = S.CYCLE_LEVELS;
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
/* 1회차 레벨 1 ~ L−1을 별 st로 깬 진행 */
function upTo(L, st = 2) {
  const d = S.defaults();
  d.maxL = L; d.cur = Math.min(LAST, L);
  for (let l = 1; l < L && l <= LAST; l++) d.stars[l] = st;
  return d;
}
const cleared = (st) => upTo(LAST + 1, st);
/* 첫 경보가 온 뒤, 감시탑을 받은 진행 */
function withTower() { const d = upTo(33); D.syncDefense(d); return d; }

/* ---------- 마을 ---------- */
test('구조 대상은 레벨 딱지를 따른다: 보통 5 · 어려움 10 · 매우 어려움 20', () => {
  const seen = new Set();
  for (let L = 1; L <= LAST; L++) {
    const t = C.levelTag(L).tag;
    assert.equal(T.rescueTarget(L), t === 'super' ? 20 : t === 'hard' ? 10 : 5, `L${L}`);
    seen.add(t);
  }
  assert.ok(seen.has('hard') && seen.has('super') && seen.size >= 3, [...seen].join());
});

test('별에 따른 구조 비율 0 · 60% · 80% · 100%, 이주민은 지역의 마지막 레벨에서만(별과 상관없이)', () => {
  const L = Array.from({ length: LAST }, (_, i) => i + 1).find((l) => T.rescueTarget(l) === 5);
  assert.deepEqual([0, 1, 2, 3].map((st) => T.rescueOf(L, st)), [0, 3, 4, 5]);
  const ends = Array.from({ length: LAST }, (_, i) => i + 1).filter((l) => T.migrantsOf(l, 1) > 0);
  assert.deepEqual(ends.map((l) => T.migrantsOf(l, 3)), ends.map((_, i) => 20 * (i + 1)), '지역마다 20명씩 는다');
  assert.ok(ends.length > 1 && ends.at(-1) === LAST);
  assert.equal(T.migrantsOf(ends[0], 0), 0);
});

test('주민 수는 레벨마다의 합이고 1 · 2회차만 센다', () => {
  const sum = (st) => Array.from({ length: LAST }, (_, i) => T.rescueOf(i + 1, st) + T.migrantsOf(i + 1, st)).reduce((a, b) => a + b, 0);
  assert.equal(T.townPop(S.defaults()), 0);
  assert.equal(T.townPop(cleared(3)), sum(3));
  assert.equal(T.townPop(cleared(1)), sum(1));
  const d = cleared(3), cyc = (maxL) => ({ maxL, cur: maxL - 1, stars: Object.fromEntries(Array.from({ length: maxL - 1 }, (_, i) => [i + 1, 3])), best: {}, fails: {} });
  d.cyc = { 2: cyc(LAST + 1), 3: cyc(30) };
  assert.equal(T.townPop(d), sum(3) * 2);
});

test('마을은 L45 · 1장 엔딩 · 2장 L53 · 2장 엔딩에 커지고, 전기는 L95에 들어오며 상한 · 칸은 따로 간다', () => {
  const at = (won, won2) => { const d = S.defaults(); d.maxL = won + 1; if (won2 != null) d.cyc = { 2: { maxL: won2 + 1, cur: 1, stars: {}, best: {}, fails: {} } }; return d; };
  const seen = (d) => { const s = T.townStageInfo(d); return [s.tier, s.lit]; };
  assert.deepEqual([0, 15, 44, 45, 94, 95, LAST - 1, LAST].map((L) => seen(at(L))),
    [['tent', false], ['tent', false], ['tent', false], ['wood', false], ['wood', false], ['wood', true], ['wood', true], ['stone', true]]);
  assert.deepEqual([0, 52, 53, S.cycLevels(2) - 1, S.cycLevels(2)].map((L) => seen(at(LAST, L))[0]), ['stone', 'stone', 'steel', 'steel', 'city']);
  // 별을 다 모아도 겉모습은 그대로고, 커진 마을이 1장의 상한과 칸을 올리지 않는다
  assert.equal(T.townStage(cleared(1)), T.townStage(cleared(3)));
  for (const L of [45, 95]) {
    assert.equal(S.capStage(at(L)), 1);
    assert.equal(G.unitSlots(at(L)), G.unitSlots(at(15)));
  }
});

test('마을 배경은 단계와 하루의 때마다 등록된 그림 한 장을 고른다', () => {
  const stages = [...T.TOWN_STAGES.filter(Boolean), { ...T.TOWN_STAGES[2], lit: true }];
  const seen = new Set();
  for (const stage of stages) for (const { id } of T.DAY_PHASES) {
    const { art, glow } = villagePlate(stage, id);
    assert.ok(PRODUCT_IMAGE_ROLES[art], `${stage.name} ${id}: ${art}`);
    assert.ok(!glow || id === 'dusk');
    seen.add(art);
  }
  assert.equal(seen.size, 15);   // 낮 6 · 밤 6 · 노을 원화 3
  assert.equal(villagePlate(stages.at(-1), 'night').art, 'product.assets.town.home-v2-power-night');
  assert.ok(T.TOWN_STAGES.filter(Boolean).every((s) => raidGateTile(s.gate)[0] < 896));
});

test('하루의 때는 낮 → 노을 → 밤 → 새벽 → 낮', () => {
  assert.equal(T.townStageInfo(S.defaults()).tier, 'tent');
  const d = S.defaults(); delete d.town;
  assert.equal(T.townDay(d), 0);
  const ids = [];
  for (let i = 0; i < 5; i++) { ids.push(T.dayPhase(d).id); T.bumpDay(d); }
  assert.deepEqual(ids, ['day', 'dusk', 'night', 'dawn', 'day']);
  assert.equal(T.townDay(d), 5);
});

test('강화 상한과 영웅 상한은 진행을 따른다', () => {
  const u = T.upgState(S.defaults(), 'start');
  assert.deepEqual([u.stage, u.max], [1, 16]);
  assert.ok(u.cap <= u.max);
  assert.equal(T.upgState(cleared(1), 'start').stage, 2);
  // 1장: 레벨 60까지 10단계, 레벨 61이 열린 뒤 10판마다 한 단계씩 16단계까지. 잠긴 칸은 무엇을 깨야 열리는지 안다.
  const at = (maxL, lv = 0) => T.upgState({ ...S.defaults(), maxL, upg: { start: Math.min(10, lv), fire: 0, coin: 0 }, upgX: { start: Math.max(0, lv - 10), fire: 0, coin: 0 } }, 'start');
  assert.deepEqual([60, 61, 70, 71, 81, 91, 101, 110, 111, LAST].map((L) => at(L).cap), [10, 11, 11, 12, 13, 14, 15, 15, 16, 16]);
  assert.deepEqual([at(55, 10), at(61, 11), at(105, 15)].map((s) => [s.locked, s.at]), [[true, 60], [true, 70], [true, 110]]);
  assert.equal(at(LAST, 16).maxed, true);
  const h = T.heroLimitOf(S.defaults());
  assert.ok(h.cap <= h.max);
});

test('강화 값: 10단계까지 1.5배씩, 11단계부터는 다시 싸지지 않고 최종 강화의 첫 값까지 천천히 오른다', () => {
  for (let lv = 0; lv < 10; lv++) assert.equal(S.upgCost(lv), Math.round(40 * 1.5 ** lv));
  assert.deepEqual([10, 19, 29].map((lv) => S.upgCost(lv)), [1600, 2740, 5000]);
  assert.equal(S.upgCost(29), R.finCost(0));
  for (let lv = 1; lv < 30; lv++) assert.ok(S.upgCost(lv) > S.upgCost(lv - 1), `${lv}`);
});

test('무한모드 카드 한 장: 표 레벨 1 → 3 → 5(진화) → 7 → 8 → 10(2차 진화) → 11, 화면은 Lv1 ~ 7', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 7, 8, 10, 11].map(R.lvNext), [1, 3, 3, 5, 7, 8, 10, 11, 12]);
  assert.deepEqual([1, 3, 5, 7, 8, 10, 11, 14].map(R.lvShow), [1, 2, 3, 4, 5, 6, 7, 10]);
  for (const k of ['sniper', 'rocket', 'flame', 'medic']) { assert.ok(R.SP_EVO[k].text().startsWith('Lv3')); assert.ok(R.SP_EVO2[k].text().startsWith('Lv6')); }
});

/* ---------- 방어전 ---------- */
test('막을 확률: 다섯 점(0.6 → 20% · 0.8 → 45% · 1.0 → 70% · 1.2 → 90% · 1.3 → 98%) 사이는 곧게, 그 위는 98%', () => {
  for (const [R, p] of [[0, 0], [0.3, 0.1], [0.6, 0.2], [0.8, 0.45], [0.9, 0.575], [1.0, 0.7], [1.2, 0.9], [1.3, 0.98], [2, 0.98]]) assert.ok(near(D.raidOdds(R), p), `R ${R}`);
  for (let r = 0, prev = -1; r <= 1.6; r += 0.01) { const p = D.raidOdds(r); assert.ok(p >= prev); prev = p; }
});

test('자동 방어: 기준 수비대는 시설 없이 R = r0, 시설과 유리한 분대가 확률을 올린다', () => {
  for (let c = 1; c <= 2; c++) for (let k = 1; k <= 12; k++) {
    const row = C.raidRow(c, k), P = D.powerOf(row, D.raidKinds(c, k, row.units.some((u) => u.cls === 'scout'))).P;
    assert.ok(near(P / D.threatOf(c, k), D.DEF.r0), `${c}장 ${k}번째`);
    assert.ok(row.front.wave > 0 && row.front.boss > 0, `${c}장 ${k}번째 세기`);
  }
  const all = Array.from({ length: 12 }, (_, i) => D.threatOf(1, i + 1));
  assert.ok(all[11] > 5 * all[0], all.join(' '));
  const d = withTower(), p0 = D.autoCalc(d, 1, 2);
  assert.ok(near(p0.R, (p0.P + p0.Q) / p0.T) && near(p0.p, D.raidOdds(p0.R)));
  D.ensureFort(d).fac.barricade = 1;
  const p1 = D.autoCalc(d, 1, 2); assert.ok(p1.R > p0.R);
  const good = D.powerOf({ n: 10, gun: 1, armor: 1, units: [{ cls: 'sniper', grade: 1 }] }, D.raidKinds(1, 2)), plain = D.powerOf({ n: 10, gun: 1, armor: 1, units: [{ cls: 'medic', grade: 1 }] }, D.raidKinds(1, 2));
  assert.ok(good.P > plain.P, '거구 행렬에는 저격조가 유리하다');
});

test('시설 · 정찰조 조명탄 · 확성기가 방어전 판의 옵션이 된다', () => {
  const d = withTower();
  Object.assign(d.fort.fac, { barricade: 2, lamp: 1 });
  d.guard.units = [{ id: 'a', cls: 'sniper', grade: 2, out: true }, { id: 'b', cls: 'scout', grade: 2, out: true }];
  d.guard.bp = {};
  assert.deepEqual(D.raidOpts(d), { facilities: D.getDefenseLayout(d), flare: 2 });
  d.guard.bp.megaphone = 1;
  assert.equal(D.raidOpts(d).call, 1);
  const play = (o) => C.newRaid({ k: 4, c: 1, n: 40, gun: 3, armor: 3, fixedFront: true, ...o });
  assert.ok(play({ flare: 3 }).bossHp < play({ flare: 1 }).bossHp && play({ flare: 1 }).bossHp < play({}).bossHp);
  assert.ok(play({ call: 1 }).raid.front.folkRule.reach > play({}).raid.front.folkRule.reach);
  assert.deepEqual([1, 2, 3].map((grade) => play({ units: [{ cls: 'heavy', grade }] }).squad.sp[0].lv), [1, 2, 3], '분대 등급이 특수병 레벨');
});

test('값의 기준 B는 최근 캠페인 정산 다섯의 평균, 기록이 없으면 마지막으로 깬 레벨의 기대 정산', () => {
  const d = upTo(20);
  G.syncRaid(d);
  assert.equal(G.baseB(d), G.expectB(19, 1));
  for (const c of [100, 200, 300, 400, 500, 600]) G.recordSettle(d, c);
  assert.deepEqual(d.raid.coin, [200, 300, 400, 500, 600]);
  assert.equal(G.baseB(d), 400);
  G.recordSettle(d, 0);
  assert.equal(d.raid.coin.length, 5);
});

test('방어전 글: 행렬 · 병과 · 설계도 · 시설 · 대사의 이름과 말하는 사람이 모두 있다', () => {
  assert.equal(C.RAID.kinds.length, 12);
  for (const k of new Set(C.RAID.kinds)) assert.ok(G.RAID_KINDS[k], k);
  for (let k = 1; k <= 12; k++) for (const ch of C.raidPlan(k, 1)) assert.ok(G.RAID_CHUNK_NAME[ch], ch);
  assert.deepEqual(G.CLASSES.map((c) => c.id), ['sniper', 'heavy', 'engineer', 'medic', 'scout']);
  assert.equal(G.BLUEPRINTS.length, 12);
  for (const c of G.CLASSES) assert.ok(G.BP[G.SQUAD_BP[c.id]], c.id);
  for (const f of D.FACS) assert.ok(G.BP[FACILITY_BP[f.id] || f.id], f.id);
  assert.equal(RAID_LINES.boss.length, 6);
  const lines = ['sheet', 'won', 'lost', 'barracks', 'auto', 'fort'].map((id) => RAID_LINES[id]);
  for (const l of [...lines, ...RAID_LINES.boss]) assert.ok(l && WHO[l.who]?.name && l.text, JSON.stringify(l));
  for (const id of ['guard', 'fort']) assert.equal(T.BUILDINGS.find((b) => b.id === id)?.opens, 'guard', id);
});

test('설계도 안내: 이번 장에서 아직 막을 수 있는 밤만 가리키고, 지나간 밤은 다음 장이나 확률로 안내한다', () => {
  const at = (won) => { const d = S.defaults(); d.maxL = won + 1; D.syncDefense(d); return d; };
  const first = at(G.RAID_AT[0]);
  assert.deepEqual(G.raidDue(first).k, 1);
  assert.deepEqual(G.blueprintFrom(first, 'sandbag'), { c: 1, k: 1, chance: false });   // 오늘 밤
  assert.deepEqual(G.blueprintFrom(first, 'tower'), { c: 1, k: 7, chance: false });     // 아직 안 온 밤
  const seven = at(G.RAID_AT[6]);
  assert.deepEqual(G.blueprintFrom(seven, 'tower'), { c: 1, k: 7, chance: false });
  assert.deepEqual(G.blueprintFrom(seven, 'sandbag'), { c: 2, k: 1, chance: false });   // 막지 않고 지나간 밤
  seven.raid.done[C.raidL(7)] = 'auto';
  assert.deepEqual(G.blueprintFrom(seven, 'tower'), { c: 2, k: 7, chance: false });
  // 2장: 지나간 밤의 설계도는, 설계도를 이미 가진 남은 밤에서만 확률로 나온다
  const two = cleared(1);
  two.cyc = { 2: { maxL: C.raidL(3), cur: 1, stars: {}, best: {}, fails: {} } };
  two.endSeen = 1;
  D.syncDefense(two);
  assert.deepEqual([G.raidDue(two).c, G.raidDue(two).k], [2, 3]);
  assert.deepEqual(G.blueprintFrom(two, 'tower'), { c: 2, k: 7, chance: false });
  assert.deepEqual(G.blueprintFrom(two, 'sandbag'), { c: 0, k: 1, chance: false });
  two.guard.bp = { tower: 1 };
  assert.deepEqual(G.blueprintFrom(two, 'sandbag'), { c: 2, k: 7, chance: true });
  assert.equal(G.raidReward(two, 2, 7).bp, 'chance');
});

/* ---------- 의뢰 ---------- */
test('의뢰 표: 레벨마다 글이 있고 처치 · 손실 이름이 모두 있다', () => {
  assert.deepEqual(Object.keys(Q.QUESTS).map(Number), Array.from({ length: Object.keys(Q.QUESTS).length }, (_, i) => i + 1));
  for (const [L, q] of Object.entries(Q.QUESTS)) {
    const text = QUEST_TEXT[q.t]?.(q);
    assert.ok(text && !text.includes('undefined'), `L${L} ${q.t}`);
    if (q.t === 'kill') assert.ok(QUEST_SRC[q.key] && P.SRC_NAME[q.key], `L${L} ${q.key}`);
    if (q.t === 'safe') for (const c of q.causes) assert.ok(QUEST_CAUSE[c], `L${L} ${c}`);
  }
  assert.ok(Q.QUESTS[R.LEARN.drum.L]);
});

test('의뢰 판정: 여덟 꼴마다 이룸 · 못 이룸을 가리고 보스의 하위 손실도 센다', () => {
  const st = (stats, squad = {}) => ({ stats, squad: { n: 60, peak: 100, sp: [], ...squad } });
  const cases = [
    [{ t: 'kill', key: 'drum', n: 6 }, st({ kb: { drum: 6 } }), st({ kb: { drum: 5 } })],
    [{ t: 'safe', causes: ['boss'] }, st({ lostBy: { wall: 1 } }), st({ lostBy: { 'boss:volley': 1 } })],
    [{ t: 'flip', n: 1 }, st({ flips: 1 }), st({ flips: 0 })],
    [{ t: 'crate', n: 3 }, st({ crates: 3 }), st({ crates: 2 })],
    [{ t: 'treasure', n: 1 }, st({ treasure: 1 }), st({ treasure: 0 })],
    [{ t: 'luck', size: 2 }, st({ luck: [0, 0, 1, 0] }), st({ luck: [1, 1, 0, 0] })],
    [{ t: 'sp', n: 3 }, st({}, { sp: [{}, {}, {}] }), st({}, { sp: [{}, {}] })],
    [{ t: 'keep', pct: 0.5 }, st({}, { n: 50 }), st({}, { n: 49 })],
  ];
  for (const [q, yes, no] of cases) assert.deepEqual([Q.questDone(q, yes), Q.questDone(q, no)], [true, false], q.t);
  assert.equal(Q.questDone({ t: 'unknown' }, st({})), false);
  assert.equal(Q.questDone({ t: 'safe', causes: ['shell'] }, st({ lostBy: { 'spit:shell': 1 } })), false);
});

/* ---------- 보스 이름 ---------- */
test('보스 이름 띠: 회차와 지역에 맞는 이름 · 칭호가 있고 같은 이름이 카드 · 전투 · 렌더러에 쓰인다', () => {
  assert.equal(K.bossBand(1, 5, 'hard').name, '우락이');
  assert.equal(K.bossBand(2, 5).kind, '중간보스');
  assert.match(K.bossBand(3, 60, 'super').name, /^대왕 /);
  for (let L = 1; L <= LAST; L++) { const b = K.bossBand(1, L, C.levelTag(L).tag); if (b) assert.ok(b.name && b.title, `L${L}`); }
  assert.equal(K.patName('slam'), '내려찍기');
  const main = src('assets/main.js');
  assert.ok(main.includes('bossBand(') && main.includes('patName('));
});

/* ---------- 배포 묶음 ---------- */
test('sw.js · RULES.md 버전은 patch.js와 같고, 게임이 불러오는 모든 모듈이 오프라인 목록에 있다', () => {
  const sw = src('sw.js');
  const ver = /ver: '([\d.]+)'/.exec(src('assets/patch.js'))[1];
  assert.equal(/VERSION = 'squad-v([\d.]+)'/.exec(sw)[1], ver);
  assert.ok(src('RULES.md').slice(0, 1500).includes(ver), 'RULES.md 머리의 버전');
  const seen = new Set(), todo = [...src('index.html').matchAll(/(?:src|href)="\.\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]);
  assert.ok(todo.length, 'index.html이 모듈을 부른다');
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    for (const m of src(f).matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g)) todo.push(new URL(m[1], 'http://x/' + f).pathname.slice(1));
  }
  assert.ok(seen.size > 100, `${seen.size}개`);
  assert.deepEqual([...seen].filter((f) => !sw.includes(`'./${f}'`)), []);
});

 test('patch note groups contain no sparse slots after branch integration',async()=>{
 const {PATCH}=await import('../../assets/patch.js');
 for(const g of PATCH.groups){assert.ok(g?.title); assert.ok(Array.isArray(g.items)&&g.items.length>0);}
 });
