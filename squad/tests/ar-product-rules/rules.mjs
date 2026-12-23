/* 화면에 나오는 셈과 글: 마을 주민 · 점, 방어 확률 · 셈 글, 의뢰 판정, 보스 이름 띠.
   명령(저장)은 ar-m0x · ar-n0x가, 여기서는 그 명령과 화면이 함께 쓰는 셈 함수를 본다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../../assets/core.js';
import * as S from '../../assets/store.js';
import * as T from '../../assets/town.js';
import * as G from '../../assets/guard.js';
import * as D from '../../assets/defense.js';
import { FACILITY_BP } from '../../assets/facilities.js';
import * as Q from '../../assets/quest.js';
import * as K from '../../assets/chronicle.js';
import * as P from '../../assets/playlog.js';
import * as R from '../../assets/roster.js';
import { RAID_LINES, WHO, QUEST_TEXT, QUEST_SRC, QUEST_CAUSE } from '../../assets/story.js';
import { DECOS } from '../../assets/deco.js';
import { decoRaster } from '../../assets/pix/townprops.js';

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

test('마을 단계는 capStage 그대로이고, 하루의 때는 낮 → 노을 → 밤 → 새벽 → 낮', () => {
  assert.equal(T.townStageInfo(S.defaults()).tier, 'tent');
  for (const d of [S.defaults(), cleared(1), cleared(3)]) assert.equal(T.townStageInfo(d).n, S.capStage(d));
  const d = S.defaults(); delete d.town;
  assert.equal(T.townDay(d), 0);
  const ids = [];
  for (let i = 0; i < 5; i++) { ids.push(T.dayPhase(d).id); T.bumpDay(d); }
  assert.deepEqual(ids, ['day', 'dusk', 'night', 'dawn', 'day']);
  assert.equal(T.townDay(d), 5);
});

test('새 일 점: 살 수 있는 강화 · 합류 영웅 · 호출할 부품 · 고르는 신호 · 올릴 성 · 수비대 · 방어 시설', () => {
  const d = S.defaults(); d.coins = 0;
  assert.equal(T.anyDot(T.townDots(d, {})), false);
  d.coins = 1e6;
  const dots = T.townDots(d, {});
  assert.deepEqual([dots.camp, dots.forge, dots.depot], [true, true, true]);
  assert.equal(T.townDots(S.defaults(), { newHero: true }).lodge, true);
  const radio = (o, flags = { petOpen: true }) => T.townDots(Object.assign(S.defaults(), o), flags).radio;
  assert.equal(radio({ parts: 10 }, { petOpen: false }), false);
  assert.equal(radio({ parts: 10 }), true);
  assert.equal(radio({ parts: 9 }), false);
  assert.equal(radio({ parts: 9, call: { ...S.defaults().call, pick: 5 } }), true);
  assert.equal(radio({ mates: { fox: { lv: 1, star: 2, sig: 9, res: 0 } } }), true);
  assert.equal(radio({ mates: { fox: { lv: 1, star: 2, sig: 8, res: 0 } } }), false);
  for (const [flag, id] of [['guardDot', 'guard'], ['fortDot', 'fort']]) {
    assert.equal(T.townDots(S.defaults(), { [flag]: true })[id], true);
    assert.equal(T.townDots(S.defaults(), {})[id], false);
  }
});

test('강화 상한과 영웅 상한은 진행을 따른다', () => {
  const u = T.upgState(S.defaults(), 'start');
  assert.deepEqual([u.stage, u.max], [1, 10]);
  assert.ok(u.cap <= u.max);
  assert.equal(T.upgState(cleared(1), 'start').stage, 2);
  const h = T.heroLimitOf(S.defaults());
  assert.ok(h.cap <= h.max);
});

test('강화 값: 10단계까지 1.5배씩, 11단계부터는 열 단계마다 다시 싸게 시작한다', () => {
  for (let lv = 0; lv < 10; lv++) assert.equal(S.upgCost(lv), Math.round(40 * 1.5 ** lv));
  assert.equal(S.upgCost(10), 68);
  assert.ok(S.upgCost(19) < 3000 && S.upgCost(29) < 4000, '한 회차의 벌이로 살 수 있는 값');
  for (let lv = 10; lv < 40; lv++) if (lv % 10) assert.ok(S.upgCost(lv) > S.upgCost(lv - 1), `${lv}`);
});

test('무한모드 카드 한 장: 표 레벨 1 → 3 → 5(진화) → 7 → 8 → 10(2차 진화) → 11, 화면은 Lv1 ~ 7', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 7, 8, 10, 11].map(R.lvNext), [1, 3, 3, 5, 7, 8, 10, 11, 12]);
  assert.deepEqual([1, 3, 5, 7, 8, 10, 11, 14].map(R.lvShow), [1, 2, 3, 4, 5, 6, 7, 10]);
  for (const k of ['sniper', 'rocket', 'flame', 'medic']) { assert.ok(R.SP_EVO[k].text().startsWith('Lv3')); assert.ok(R.SP_EVO2[k].text().startsWith('Lv6')); }
});

test('장식 그림은 비어 있지 않고 모르는 장식은 그림이 없다', () => {
  const drawn = DECOS.filter(({ id }) => decoRaster(id));
  assert.ok(drawn.length >= DECOS.length - 2, `그림 없는 장식 ${DECOS.length - drawn.length}개`);
  for (const { id } of drawn) { const r = decoRaster(id); assert.ok(r.count() > 0 && !r.a.includes('#FF00FF'), id); }
  assert.equal(decoRaster('unknown_item'), null);
});

/* ---------- 방어전 ---------- */
test('막을 확률: 다섯 점(0.6 → 20% · 0.8 → 45% · 1.0 → 70% · 1.2 → 90% · 1.3 → 98%) 사이는 곧게, 그 위는 98%', () => {
  for (const [R, p] of [[0, 0], [0.3, 0.1], [0.6, 0.2], [0.8, 0.45], [0.9, 0.575], [1.0, 0.7], [1.2, 0.9], [1.3, 0.98], [2, 0.98]]) assert.ok(near(D.raidOdds(R), p), `R ${R}`);
  for (let r = 0, prev = -1; r <= 1.6; r += 0.01) { const p = D.raidOdds(r); assert.ok(p >= prev); prev = p; }
});

test('위협은 그 행렬 기본 수비대 전투력 ÷ 1.2 — 기본 수비대는 시설 없이 90%, 뒤로 갈수록 크다', () => {
  for (const [c, k] of [[1, 1], [1, 6], [1, 9], [1, 12], [2, 4], [3, 12]]) {
    const row = C.raidRow(c, k), d = upTo(33);
    d.guard = { n: row.n, hurt: 0, heal: 0, gun: row.gun, armor: row.armor, units: row.units.map((u, i) => ({ id: 'u' + i, cls: u.cls, grade: u.grade, xp: 0, lv: 1, kit: '', hurt: 0 })), kits: {}, bp: {}, open: [], uid: 9 };
    d.fort = { fac: {}, scar: [], sleep: 0, fixed: {} };
    const a = D.autoCalc(d, c, k, {});
    assert.ok(near(a.R, D.DEF.r0) && near(a.p, 0.9) && a.T > 0, `c${c} k${k} R ${a.R}`);
  }
  const all = Array.from({ length: 12 }, (_, i) => D.threatOf(1, i + 1));
  assert.ok(all[11] > 5 * all[0], all.join(' '));
});

test('방어 시트의 셈 글에 적힌 수가 그대로 셈이다', () => {
  const d = withTower();
  d.coins = 99999;
  D.ensureFort(d).fac.barricade = 1;
  const a = D.autoCalc(d, 1, 6, { guard: 1, ammo: 1 });
  const nums = (re) => { const m = a.line.match(re); assert.ok(m, `${re} — ${a.line}`); return m.slice(1).map(Number); };
  const [n] = nums(/병력 (\d+)명/), [, gun] = nums(/총 (\d+)단계 ([\d.]+)/), [, armor] = nums(/방탄 (\d+)단계 ([\d.]+)/);
  const [fac] = nums(/시설 ([\d.]+)/), [threat, R0] = nums(/위협 (\d+) = ([\d.]+)/), [R, pct] = nums(/R ([\d.]+) → 막을 확률 (\d+)%/);
  const share = /분대 ([\d.]+)/.test(a.line) ? nums(/분대 ([\d.]+)/)[0] : 1;
  assert.equal(n, d.guard.n - G.hurtN(d));
  assert.ok(Math.abs((n * gun * armor * share + fac) / threat - R0) < 0.03, a.line);
  assert.ok(near(a.R0, (a.P + a.Q) / a.T));
  assert.deepEqual([R0, R, pct], [+a.R0.toFixed(2), +a.R.toFixed(2), Math.round(100 * a.p)]);
  assert.ok(near(a.R - a.R0, 0.15), '임시 경비 0.10 + 탄약 0.05');
  assert.match(a.line, /임시 경비 \+0\.10 · 탄약 \+0\.05/);
  assert.ok(near(a.p, D.raidOdds(a.R)));
});

test('지면 R에 따라 잃는다: 0.9 이상은 잠든 주민만, 아래는 시설 흔적(바리케이드 먼저 · 감시탑 마지막)과 부상', () => {
  const d = withTower();
  Object.assign(D.ensureFort(d).fac, { barricade: 1, lamp: 1 });
  const soft = D.applyLoss(d, 1, 6, 0.95, () => 0);
  assert.deepEqual([soft.sleep, soft.scar, d.fort.sleep, d.fort.scar], [9, '', 9, []]);
  const hurt = d.guard.hurt | 0;
  assert.equal(D.applyLoss(d, 1, 6, 0.5, () => 0).scar, 'barricade');
  assert.ok((d.guard.hurt | 0) > hurt);
  assert.equal(D.facOn(d, 'barricade'), 0, '침식된 시설은 멈춘다');
  assert.equal(D.applyLoss(d, 1, 6, 0.5, () => 0).scar, 'lamp');
  assert.equal(D.applyLoss(d, 1, 6, 0.5, () => 0).scar, 'tower');
  const e = withTower();
  e.guard.units.push({ id: 'e1', cls: 'engineer', grade: 1, xp: 0, lv: 1, kit: '', hurt: 0 });
  assert.equal(D.applyLoss(e, 1, 6, 0.5, () => 0).blocked, 'engineer');
  assert.deepEqual(e.fort.scar, []);
  const f = withTower();
  f.fort.fac.bell = 1;
  assert.equal(D.applyLoss(f, 1, 6, 0.95).woke, 'bell');
  assert.equal(f.fort.sleep, 0);
});

test('시설 · 소모품 · 단 장비가 방어전 판의 옵션이 되고 침식된 시설은 빠진다', () => {
  const d = withTower();
  Object.assign(d.fort.fac, { barricade: 2, lamp: 1, magazine: 1, infirmary: 1 });
  d.guard.units = [{ id: 'a', cls: 'sniper', grade: 1, xp: 0, lv: 1, kit: 'scope', hurt: 0 }, { id: 'b', cls: 'heavy', grade: 1, xp: 0, lv: 1, kit: 'sandbag', hurt: 0 }];
  const { opt, cons } = D.raidOpts(d, 1, 6, { guard: 1, ammo: 2, flare: 1 });
  assert.deepEqual(cons, { guard: 1, ammo: 2 }, '조명탄은 정예 · 대왕만, 탄약고가 있으면 탄약 2개');
  const { facilities, facilityAmmo, ...rest } = opt;
  assert.deepEqual(rest, { fire: 3, wall: 2, lamp: 1, medic: 1, guardN: 1, armorUp: 1, spUp: { sniper: 1 } });
  assert.deepEqual(facilities, D.getDefenseLayout(d));
  assert.equal(facilityAmmo, 2);
  d.fort.scar.push('barricade');
  assert.equal(D.raidOpts(d, 1, 6).opt.wall, undefined);
  d.fort.scar = [];
  assert.deepEqual(D.consFix(d, 1, 4, { guard: 1, ammo: 2, flare: 1 }), { guard: 1, ammo: 2 }, '소모품은 3개까지');
  assert.deepEqual(D.consFix(d, 1, 4, { guard: 1, ammo: 1, flare: 1 }), { guard: 1, ammo: 1, flare: 1 });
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
  for (const k of D.KITS) assert.ok(G.BLUEPRINTS.some((x) => x.id === k.id), k.id);
  for (const f of D.FACS) assert.ok(G.BP[FACILITY_BP[f.id] || f.id], f.id);
  assert.equal(RAID_LINES.boss.length, 6);
  const lines = ['sheet', 'won', 'lost', 'hurt', 'barracks', 'recruit', 'auto', 'hire', 'hired', 'scar', 'fixed', 'fort', 'tower'].map((id) => RAID_LINES[id]);
  for (const l of [...lines, ...RAID_LINES.boss]) assert.ok(l && WHO[l.who]?.name && l.text, JSON.stringify(l));
  for (const id of ['guard', 'fort']) assert.equal(T.BUILDINGS.find((b) => b.id === id)?.opens, id);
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
  assert.equal(K.patName(1, 5, 'slam'), '내려찍기');
  const main = src('assets/main.js');
  assert.ok(main.includes('bossBand(') && main.includes('patName('));
});

/* ---------- 배포 묶음 ---------- */
test('sw.js 버전은 patch.js와 같고, 게임이 불러오는 모든 모듈이 오프라인 목록에 있다', () => {
  const sw = src('sw.js');
  assert.equal(/ver: '([\d.]+)'/.exec(src('assets/patch.js'))[1], /VERSION = 'squad-v([\d.]+)'/.exec(sw)[1]);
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
