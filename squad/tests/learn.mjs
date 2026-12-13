/* 72절 — 캠페인 2회차가 무한모드(개편 판)를 가르친다: 배울 것 표(roster.LEARN) · 저장의 '배운 것'(store.learnedOf) · 무한모드에는 배운 것만(B1) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './archived-pre-e07/core.js';
import * as S from '../assets/store.js';
import * as R from '../assets/roster.js';
import { makeBot } from './bots.mjs';
import { makePicker } from '../tools/endless.mjs';

const BLD = { start: C.START_N + 60, fire: 30, hero: { id: 'mungchi', lv: 5 }, unl: 3, ammoOpen: R.AMMO_IDS2, relicsOpen: R.RELIC_IDS.slice(), flame: true, build: 2 };
const ROAD_IDS = R.LEARN_IDS.filter((id) => !R.LEARN[id].boss);
const BOSS_IDS = R.LEARN_IDS.filter((id) => R.LEARN[id].boss);
/* 2회차 레벨 L까지 깬 저장이 아는 것(learnedOf와 같은 셈) */
const upTo = (L) => R.LEARN_IDS.filter((id) => R.LEARN[id].L <= L);
/* 구간 하나를 판 안 nextSegment와 같은 옵션으로(장애물 · 화염병 · 지형 · 개편 판) */
const seg = (seed, k, learn) => C.buildSegment(seed, k, 300, 2, 0, { obs: true, flame: true, mul: C.bldThreat(k, 30), fe: C.bldFe(k, 30), bk: true, terrain: true, ...(learn ? { learn } : {}) });
/* 구간(또는 판 상태)에 나온 길의 것 */
function found(o) {
  const out = new Set();
  const elite = { shield: 'shield', bomb: 'bomb', leap: 'leap', thief: 'thief', cart: 'cart', healer: 'heal', firez: 'firez', ice: 'ice', mole: 'mole', cannon: 'cannon' };
  for (const f of o.foes || []) if (f.elite && elite[f.elite]) out.add(elite[f.elite]);
  for (const p of o.props || []) {
    if (p.kind === 'drum') out.add(p.roll ? 'roll' : 'drum');
    if (p.kind === 'door') out.add(p.shut != null ? 'shutter' : 'door');
  }
  if ((o.divs || []).length) out.add('fork');
  if ((o.divs || []).some((d) => d.hidden)) out.add('hide');
  if ((o.pads || []).length) out.add('pad');
  if ((o.saws || []).some((w) => w.trap)) out.add('gaunt');
  for (const ch of o.chunks || []) if (['gaunt', 'maze', 'luck', 'rush'].includes(ch.kind)) out.add(ch.kind);
  for (const l of o.lanes || []) if (l.k === 'maze' || l.k === 'luck') out.add(l.k);
  for (const z of o.zones || []) if (z.k === 'gaunt' || z.k === 'rush') out.add(z.k);
  for (const [k, id] of [['fires', 'fire'], ['rocks', 'rock'], ['mines', 'mine'], ['winds', 'wind']]) if ((o[k] || []).length) out.add(id);
  for (const f of o.flames || []) if (f.road && f.src === 'road' && !(f.T < 1e8)) out.add('fire');   // 판 상태: 길의 불(보스의 불 뿌리기는 T가 짧다)
  return out;
}

test('72절 — 배울 것 표: 길의 것은 보통 레벨에 하나씩 · 보스 패턴은 보스 레벨에 하나씩 · 레벨마다 많아야 하나 · 개편 판 길의 것 · 보스 패턴을 다 덮는다', () => {
  const Ls = R.LEARN_IDS.map((id) => R.LEARN[id].L);
  assert.equal(new Set(Ls).size, Ls.length, '레벨마다 하나');
  for (const id of R.LEARN_IDS) {
    const e = R.LEARN[id], tag = C.levelTag(e.L).tag;
    assert.ok(e.L >= 2 && e.L <= S.CYCLE_LEVELS, `${id} L${e.L}`);
    assert.ok(typeof e.name === 'string' && e.name.length >= 2 && typeof e.text() === 'string' && e.text().length >= 8, `${id} 이름 · 한 줄`);
    if (e.boss) assert.ok(tag === 'hard' || tag === 'super', `${id}: 보스 패턴은 보스 레벨(L${e.L} ${tag})`);
    else assert.equal(tag, '', `${id}: 길의 것은 보통 레벨(L${e.L} — 쉼 · 어려움 · 매우 어려움 빼고)`);
    assert.equal(R.learnAtLevel(e.L), id);
  }
  assert.equal(R.learnAtLevel(1), null);
  assert.equal(R.learnAtLevel(6), null, '쉼 레벨엔 없다');
  // 덮는 것: 함정 · 적(TRAP3 — 보스의 것 둘은 패턴으로), 새 적 셋, 장애물 셋, 보스 패턴(내려찍기 빼고) · 연속 · 대왕 문턱, 지형 묶음
  const need = [...Object.keys(C.TRAP3).filter((k) => k !== 'bossRoll' && k !== 'bossFire'), ...Object.keys(C.FOE2), ...R.OBSTACLE_IDS,
    ...R.BUILD.bossPat.order.filter((k) => k !== 'slam'), 'double', 'king', 'drumroll', 'firespray', 'fork', 'gaunt', 'pad', 'rush', 'maze', 'hide', 'luck'];
  for (const id of need) assert.ok(R.LEARN[id], `${id}가 표에 있다`);
  assert.deepEqual(BOSS_IDS.map((id) => R.LEARN[id].L), [5, 10, 15, 20, 25, 30, 35, 40], '보스 레벨 L5 ~ L40에 하나씩');
  for (const [m, id] of Object.entries(R.MUT_NEED)) { assert.ok(R.MUTATIONS[m], m); assert.ok(R.LEARN[id], `${m} → ${id}`); }
  assert.ok(ROAD_IDS.length === 26 && Math.max(...ROAD_IDS.map((id) => R.LEARN[id].L)) === 43, '길의 것 26개, L43까지');
});

test('72절 — store.learnedOf: 2회차에서 깬 레벨(1..maxL−1)이 가르친 것 · 2회차를 다 깼으면 null(다 안다)', () => {
  const d = S.defaults();
  assert.deepEqual(S.learnedOf(d), {}, '처음 저장 — 아무것도');
  d.maxL = 61;   // 1회차 엔딩
  assert.deepEqual(S.learnedOf(d), {}, '2회차를 시작하기 전');
  d.cyc = { 2: { maxL: 2, cur: 2, stars: {}, best: {}, fails: {} } };
  assert.deepEqual(S.learnedOf(d), {}, 'L1만 깼다');
  d.cyc[2].maxL = 3;
  assert.deepEqual(S.learnedOf(d), { drum: true }, 'L2를 깼다 — 폭발 드럼통');
  d.cyc[2].maxL = 31;
  assert.deepEqual(Object.keys(S.learnedOf(d)), upTo(30));
  assert.ok(S.learnedOf(d).king && !S.learnedOf(d).thief);
  d.cyc[2].maxL = 61;
  assert.equal(S.learnedOf(d), null, '2회차를 다 깼다 — 예전 무한모드 그대로');
  d.cyc[2].maxL = 44;
  assert.equal(Object.keys(S.learnedOf(d)).length, ROAD_IDS.length + BOSS_IDS.length, 'L43까지 깨면 표의 것은 다 배웠다');
  assert.equal(C.learnList(S.learnedOf(d)), null, '다 배운 목록은 null(판에 필드가 없다)');
  assert.deepEqual(C.learnList({ fork: 1, nope: 1, drum: true }), ['drum', 'fork'], 'LEARN_IDS 순 · 모르는 id는 버린다');
  assert.deepEqual(C.learnList([]), []);
  assert.equal(C.learnList(null), null);
});

test('72절 — 무한모드 구간: 안 배운 길의 것은 안 나온다 · 배운 것은 나온다 · 다 배우면(또는 learn 없음) 예전 구간과 바이트까지 같다', () => {
  const seeds = [3, 11, 29, 47];
  const all = new Set(), none = new Set();
  for (const sd of seeds) for (let k = 2; k <= 30; k++) {
    const a = seg(sd, k), b = seg(sd, k, R.LEARN_IDS.slice());
    assert.deepEqual(b, a, `시드 ${sd} 구간 ${k}: 다 배운 목록 = learn 없음`);
    for (const id of found(a)) all.add(id);
    for (const id of found(seg(sd, k, []))) none.add(id);
  }
  for (const id of ROAD_IDS.filter((x) => x !== 'overlap')) assert.ok(all.has(id), `다 아는 판에는 ${id}가 나온다(시험이 그것을 볼 줄 안다)`);
  assert.deepEqual([...none], [], '아무것도 안 배운 판 — 1회차가 가르친 것만');
  // 배운 데까지(2회차 L19 — 칸막이 미로까지): 그 뒤 것은 안 나온다
  const part = upTo(19), got = new Set();
  for (const sd of seeds) for (let k = 2; k <= 30; k++) for (const id of found(seg(sd, k, part))) got.add(id);
  for (const id of got) assert.ok(part.includes(id), `L19까지 배운 판에 ${id}(L${R.LEARN[id].L})`);
  for (const id of ['drum', 'fork', 'door', 'gaunt', 'pad', 'bomb', 'shield', 'roll', 'rush', 'cart', 'fire', 'maze']) assert.ok(got.has(id), `L19까지 배운 판에 ${id}가 나온다`);
  // 가속 발판을 안 배웠으면 함정 길에 가속 톱날 · 톱날 문지기가 없다(발판 없음 — 가속 몰이는 발판 위를 달리니 몰이도 뺀 판)
  const noPad = R.LEARN_IDS.filter((id) => id !== 'pad' && id !== 'rush');
  for (const sd of seeds) for (let k = 10; k <= 30; k++) assert.equal((seg(sd, k, noPad).pads || []).length, 0, `발판을 안 배운 판 시드 ${sd} 구간 ${k}`);
  // 한 가지만 안 배웠으면 굴림은 그대로라 그것만 빠진다(함정 · 적의 굴림 — 낙석)
  const noRock = R.LEARN_IDS.filter((id) => id !== 'rock');
  let rocks = 0;
  for (const sd of seeds) for (let k = 13; k <= 30; k++) {
    const a = seg(sd, k), b = seg(sd, k, noRock);
    rocks += (a.rocks || []).filter((r) => !r.thief).length;
    assert.ok(!(b.rocks || []).some((r) => !r.thief), '낙석이 없다');
    assert.deepEqual(b.foes.map((f) => [f.id, f.elite || '']), a.foes.map((f) => [f.id, f.elite || '']), '좀비는 그대로');
    assert.deepEqual(b.rows.map((r) => r.cells.map((c) => c.v)), a.rows.map((r) => r.cells.map((c) => c.v)), '게이트는 그대로');
  }
  assert.ok(rocks > 0, `낙석 ${rocks}`);
});

test('72절 — 판 안: 보스 패턴은 배운 것만(안 배운 자리는 내려찍기 · 연속은 비트 · 대왕 문턱을 안 배우면 대왕 자리는 가장 나중에 배운 패턴 하나) · 변이도 배운 것만', () => {
  const pats = (learn, k) => { const s = C.newEndless({ seed: 5, ...BLD, ...(learn ? { learn } : {}) }); return C.bossPatsAt(s, k).map((o) => o.k + (o.up ? '+' + o.up : '')); };
  const full = [];
  for (let k = 1; k <= 12; k++) full.push(pats(null, k).join(','));
  assert.deepEqual(full.slice(0, 6), ['slam', 'volley', 'line', 'charge', 'wide', 'slam,volley,line,charge,wide'], '1바퀴(예전 그대로)');
  for (let k = 1; k <= 12; k++) assert.equal(pats(R.LEARN_IDS.slice(), k).join(','), full[k - 1], `다 배우면 그대로(구간 ${k})`);
  for (let k = 1; k <= 12; k++) for (const p of pats([], k)) assert.equal(p, 'slam', `아무것도 안 배웠으면 내려찍기만(연속 비트도 없다 — 구간 ${k} ${p})`);
  assert.deepEqual(pats(['volley'], 2), ['volley']);
  assert.deepEqual(pats(['volley'], 3), ['slam'], '좀비 장벽을 안 배웠다');
  assert.deepEqual(pats(['volley', 'charge'], 6), ['charge'], '대왕 문턱 전 — 가장 나중에 배운 돌진 하나');
  assert.deepEqual(pats(['volley', 'charge', 'king'], 6), ['slam', 'volley', 'charge'], '대왕 문턱을 배우면 배운 것 다(문턱마다)');
  assert.equal(pats(upTo(24), 7).join(','), 'slam', '연속(L25) 전 — 2바퀴 내려찍기는 간격 강화 비트가 없다');
  assert.equal(pats(upTo(25), 7).join(','), 'slam+1', '연속을 배우면 2바퀴 내려찍기는 연속');
  // 변이: 쓰는 것을 배운 것만
  const seen = new Set();
  for (let x = 1; x <= 300; x++) {
    const s = C.newEndless({ seed: x, ...BLD, learn: [] });
    s.endless.seg = 6 * (1 + (x % 5));
    C.mutRoll(s);
    seen.add(s.endless.mut[0]);
  }
  assert.deepEqual([...seen].sort(), R.MUT_IDS.filter((m) => !R.MUT_NEED[m]).sort(), '아무것도 안 배웠으면 무리 · 독안개 · 겹벽 · 톱날 길만');
});

test('72절 — 판 안(끝에서 끝까지): learn을 준 무한모드는 s.learn을 싣고(다 알면 필드가 없다) 이어 붙인 구간에도 배운 것만 · 이어하기에도 남는다 · 대왕 문턱', () => {
  assert.equal(C.newEndless({ seed: 5, ...BLD }).learn, undefined);
  assert.equal(C.newEndless({ seed: 5, ...BLD, learn: R.LEARN_IDS.slice() }).learn, undefined, '다 배운 목록은 필드 없음');
  assert.equal(C.newEndless({ seed: 5, ...BLD, build: undefined, learn: [] }).learn, undefined, '앞 단계 판에는 없다(개편 판만)');
  const learn = upTo(13);   // L13까지: 드럼통 · 갈림길 · 장갑문 · 함정 길 · 발판 · 자폭 · 방패 · 굴러오는 드럼통 · 독침 세례 · 돌진
  let kings = 0, segs = 0;
  for (const seed of [19, 1]) {   // 이 봇이 14구간까지 가는 시드(시드 7은 다 아는 판에서도 첫 보스에서 진다 · 93절 정비 뒤 시드 3은 4구간에서 진다)
    const s = C.newEndless({ seed, ...BLD, learn });
    assert.deepEqual(s.learn, learn);
    const pol = makeBot('sloppy0.1', seed * 7 + 1, { skill: true });
    const pick = makePicker('think', seed);
    const bad = new Set();
    let restored = false;
    while (s.phase !== 'lost' && s.endless.seg < 14 && s.tick < 150000) {
      const of = C.offerOf(s);
      if (of) C.pickCard(s, pick(s, of, pol));
      else C.step(s, pol(s));
      for (const e of s.ev) if (e.t === 'segStart') for (const id of found(s)) if (!learn.includes(id)) bad.add(`${id}@${e.seg}`);
      if (s.phase === 'arena' && s.boss && s.boss.all && s.boss.t < 0.02) {
        for (const k of s.boss.all) assert.ok(k === 'slam' || learn.includes(k), `보스 패턴 ${k}`);
        if (C.segInfo(s.endless.seg).tag === 'super') { kings++; assert.ok(!s.boss.king && s.boss.all.length === 1, '대왕 문턱 전 — 문턱 없음 · 패턴 하나'); }
      }
      if (!restored && s.endless.seg === 8 && s.phase === 'run') { const t = C.restore(C.snapshot(s)); assert.deepEqual(t.learn, learn, '이어하기'); restored = true; }
    }
    segs += s.endless.seg;
    assert.deepEqual([...bad], [], `시드 ${seed}: 안 배운 것`);
    for (const m of s.endless.mut || []) assert.ok(!R.MUT_NEED[m] || learn.includes(R.MUT_NEED[m]), `변이 ${m}`);
  }
  assert.ok(segs >= 20 && kings >= 2, `구간 ${segs} · 대왕 ${kings}`);
  // 대왕 문턱을 배운 판의 대왕은 문턱이 있다
  const s = C.newEndless({ seed: 19, ...BLD, learn: upTo(30) });
  const pol = makeBot('sloppy0.1', 19 * 7 + 1, { skill: true });
  const pick = makePicker('think', 19);
  let king = null;
  while (s.phase !== 'lost' && !king && s.tick < 90000) {
    const of = C.offerOf(s);
    if (of) C.pickCard(s, pick(s, of, pol));
    else C.step(s, pol(s));
    if (s.phase === 'arena' && s.boss && C.segInfo(s.endless.seg).tag === 'super') king = s.boss;
  }
  assert.ok(king && king.king === 1 && king.all.length >= 4, `대왕 ${king && king.all}`);
  // 시험 주소 · 다 깬 저장 쪽(learn 없음)과 다 배운 목록은 같은 판
  const h = (learn2) => { const t = C.newEndless({ seed: 31, ...BLD, ...(learn2 ? { learn: learn2 } : {}) }); const p2 = makeBot('sloppy0.1', 9, { skill: true }); const pk = makePicker('think', 31); let x = 0; while (t.phase !== 'lost' && t.endless.seg < 4 && t.tick < 40000) { const of = C.offerOf(t); if (of) C.pickCard(t, pk(t, of, p2)); else C.step(t, p2(t)); if (t.tick % 200 === 0) x = C.hash(x, C.stateHash(t)); } return x; };
  assert.equal(h(R.LEARN_IDS.slice()), h(null));
});

test('72절 — 2회차 레벨(72.2 C): 그 레벨까지 배운 것만 나온다 · 가르치는 것은 배치마다 늘 나오고 그 첫 자리에 안내 표시(learn) 하나 · 못 넣은 것 없음 · lv.learn은 아는 것', () => {
  for (let L = 1; L <= S.CYCLE_LEVELS; L++) {
    const t = C.campOf(L, 2), known = new Set(upTo(L));
    assert.ok(t && t.k >= C.CAMP.kMin, `L${L} k`);
    if (t.teach) assert.ok(C.LEARN_FIRST[t.teach] <= t.k, `L${L}: ${t.teach}가 나올 수 있는 세기(k ${t.k})`);
    const check = (lv, nm) => {
      assert.deepEqual(lv.missing, [], `${nm} 못 넣은 것`);
      const got = found(lv);
      for (const id of got) assert.ok(known.has(id), `${nm}: 안 배운 ${id}`);
      const marks = lv.marks.filter((m) => m.t === 'learn');
      if (t.teach) {
        const z = C.learnZ(lv, t.teach);
        assert.ok(z != null && (t.teach === 'overlap' || got.has(t.teach)), `${nm}: 가르치는 ${t.teach}`);
        assert.equal(marks.length, 1, `${nm} 안내 하나`);
        assert.equal(marks[0].id, t.teach);
        assert.equal(marks[0].z, z, '그 판에서 처음 나오는 자리');
        if (['roll', 'fire', 'rock', 'cannon', 'mine', 'wind', 'shutter', 'overlap'].includes(t.teach)) assert.ok(z < lv.chunks.at(-2).z, `${nm}: ${t.teach}는 보스 앞 두 청크 밖`);
      } else assert.equal(marks.length, 0, `${nm}: 가르칠 것 없는 레벨`);
      if (known.size === R.LEARN_IDS.length) assert.equal(lv.learn, undefined, `L${L} 다 앎`);
      else assert.deepEqual(lv.learn, upTo(L), `L${L} lv.learn`);
      assert.equal(lv.cycle, 2);
    };
    for (let a = 0; a < 4; a++) check(C.buildLevel(L, a, false, 2), `L${L}#${a}`);
    // 2회차 표(cyctable.js)가 고른 배치(4번째 뒤의 배치 · bare)에서도 같다 — 게임이 실제로 여는 레벨
    const pv = C.prepareLevel(L, 2);
    check(pv, `L${L} 표 배치#${pv.attempt}${pv.bare ? ' bare' : ''}`);
  }
  // 세기 k는 레벨을 따라 줄지 않고, 마지막 가르침(L43 얼음 좀비)에서 무한모드 23구간
  for (let L = 2; L <= S.CYCLE_LEVELS; L++) assert.ok(C.campOf(L, 2).k >= C.campOf(L - 1, 2).k);
  assert.equal(C.campOf(43, 2).k, C.TRAP3.ice.from);
  assert.equal(C.campOf(60, 2).k, C.TRAP3.ice.from);
});

test('72절 — 2회차 레벨의 길이: 끼우는 청크(갈림길 · 함정 길 · 칸막이 · 행운 길 · 몰이)마다 보통 청크 하나를 덜어 보통 · 쉼 레벨은 1회차와 청크 수가 같다', () => {
  for (let L = 1; L <= S.CYCLE_LEVELS; L++) {
    const tag = C.levelTag(L).tag;
    if (tag !== '' && tag !== 'rest') continue;
    for (let a = 0; a < 4; a++) assert.equal(C.buildLevel(L, a, false, 2).plan.length, C.buildLevel(L, a, false, 1).plan.length, `L${L}#${a}`);
  }
});

test('72절 — 1회차 레벨은 예전 그대로(무한모드의 길의 것 · 안내 · lv.learn 없음), 3회차부터는 다 알고(가르칠 것 · lv.learn 없음) 세기는 2회차와 같다', () => {
  for (let L = 1; L <= S.CYCLE_LEVELS; L++) {
    assert.equal(C.campOf(L, 1), null);
    for (let a = 0; a < 2; a++) {
      const lv = C.buildLevel(L, a, false, 1);
      assert.equal(found(lv).size, 0, `1회차 L${L}#${a}: ${[...found(lv)]}`);
      for (const k of ['divs', 'pads', 'zones', 'lanes', 'fires', 'rocks', 'mines', 'winds', 'learn', 'cycle']) assert.equal(lv[k], undefined, `1회차 L${L} ${k}`);
      assert.ok(!lv.marks.some((m) => m.t === 'learn'));
    }
    const t3 = C.campOf(L, 3);
    assert.equal(t3.known, null);
    assert.equal(t3.teach, null);
    assert.equal(t3.k, C.campOf(L, 2).k, `L${L} 3회차 세기는 2회차와 같다`);
    const lv3 = C.buildLevel(L, 0, false, 3);
    assert.deepEqual(lv3.missing, []);
    assert.equal(lv3.learn, undefined);
    assert.ok(!lv3.marks.some((m) => m.t === 'learn'));
  }
});

test('72절 — 판 안: 2회차 레벨의 안내 표시는 45m 앞에서 한 번 learn { id, z } 이벤트로 온다(화면이 처음 한 번 멈추고 알린다)', () => {
  for (const L of [3, 13, 28]) {
    const lv = C.buildLevel(L, 0, false, 2), m = lv.marks.find((x) => x.t === 'learn');
    const s = C.newGame(lv, { ...C.expectLoadout(L, 2), seed: 5 });
    const pol = makeBot('sloppy0.1', 11, { skill: true });
    const got = [];
    while (s.phase !== 'won' && s.phase !== 'lost' && s.squad.z < m.z) {
      C.step(s, pol(s));
      for (const e of s.ev) if (e.t === 'learn') got.push({ e, qz: s.squad.z });
    }
    assert.equal(got.length, 1, `L${L} 한 번`);
    assert.equal(got[0].e.id, R.learnAtLevel(L));
    assert.equal(got[0].e.z, m.z);
    assert.ok(got[0].qz >= m.z - C.MARK_AHEAD && got[0].qz < m.z - C.MARK_AHEAD + 1, `L${L}: 45m 앞(${got[0].qz} / ${m.z})`);
    assert.equal(s.cyc, 2);
    assert.deepEqual(s.learn, upTo(L));
  }
});

test('72절 — 2회차부터의 판은 개편 판 세계 규칙(physOf — 폭발 · 불 · 톱날 · 좁은 몸), 1회차 판은 예전 규칙. 레벨도 제 회차의 몸으로 만든다', () => {
  for (const L of [2, 13, 40]) {
    const s1 = C.newGame(C.buildLevel(L, 0, false, 1), C.expectLoadout(L, 1)), s2 = C.newGame(C.buildLevel(L, 0, false, 2), C.expectLoadout(L, 2)), s3 = C.newGame(C.buildLevel(L, 0, false, 3), C.expectLoadout(L, 3));
    assert.equal(C.physOf(s1), false);
    assert.equal(s1.cyc, undefined, '1회차 판에는 필드가 없다(stateHash 그대로)');
    assert.equal(C.physOf(s2), true);
    assert.equal(C.physOf(s3), true);
    C.step(s2, { dir: 0 });
    assert.equal(C.radiusCap(), R.BUILD.narrow, '2회차 판의 몸');
    C.step(s1, { dir: 0 });
    assert.ok(C.radiusCap() > R.BUILD.narrow, '1회차 판의 몸');
    // 앞서 돈 판의 몸과 상관없이 레벨은 제 회차의 몸으로(같은 배치)
    C.step(s2, { dir: 0 });
    assert.deepEqual(C.buildLevel(L, 1, false, 1).golden, (C.step(s1, { dir: 0 }), C.buildLevel(L, 1, false, 1).golden));
  }
});

test('72절 — 2회차 보스(cycBoss): 보통 · 쉼 레벨은 패턴 없음, 가르치는 보스 레벨은 그 패턴 하나, L30부터 매우 어려움은 대왕 문턱(아는 패턴 모두), 나머지 보스 레벨은 아는 패턴 돌려 쓰기. 1회차 · 무한모드는 없음', () => {
  const at = (L, c = 2) => C.cycBoss({ cyc: c, L, ...(c === 2 && upTo(L).length < R.LEARN_IDS.length ? { learn: upTo(L) } : {}) });
  for (let L = 1; L <= S.CYCLE_LEVELS; L++) {
    const tag = C.levelTag(L).tag, b = at(L);
    assert.deepEqual(C.cycBoss({ L }), { pats: [], king: false }, `1회차 L${L}`);
    if (tag !== 'hard' && tag !== 'super') { assert.deepEqual(b, { pats: [], king: false }, `L${L} ${tag}`); continue; }
    const teach = R.learnAtLevel(L);
    for (const p of b.pats) assert.ok(p.k === 'slam' || upTo(L).includes(p.k), `L${L}: 안 배운 ${p.k}`);
    if (teach && teach !== 'king') assert.deepEqual(b, { pats: [{ k: teach, up: 0 }], king: false }, `L${L} 가르치는 ${teach}`);
    else if (tag === 'super' && L >= R.LEARN.king.L) {
      assert.equal(b.king, true, `L${L} 대왕`);
      assert.equal(b.pats[0].k, 'slam');
      assert.equal(b.pats[0].up, 1, '연속 내려찍기(L25에 배웠다)');
      assert.ok(b.pats.length >= 4, `L${L} 문턱마다 꺼낼 패턴`);
    } else { assert.equal(b.king, false); assert.equal(b.pats.length, 1, `L${L} 하나`); }
  }
  assert.deepEqual(at(10).pats, [{ k: 'charge', up: 0 }]);
  assert.equal(at(20, 2).king, false, 'L20은 대왕 문턱을 아직 안 배웠다');
  assert.equal(at(20, 3).king, true, '3회차 매우 어려움은 대왕');
  assert.deepEqual(C.cycBoss({ cyc: 2, L: 10, endless: {} }), { pats: [], king: false }, '무한모드 판은 bossPatsAt');
});

test('72절 — 판 안(2회차 보스): 가르치는 보스 패턴이 실제로 나온다(bossPat 이벤트 — 화면이 처음 한 번 알린다)', () => {
  for (const L of [5, 10]) {
    const lv = C.prepareLevel(L, 2);
    const s = C.newGame(lv, { ...C.expectLoadout(L, 2), seed: 3 });
    const pol = makeBot('sloppy0.1', 21, { skill: true });
    const pats = new Set();
    while (s.phase !== 'won' && s.phase !== 'lost' && s.tick < 60000) { C.step(s, pol(s)); for (const e of s.ev) if (e.t === 'bossPat') pats.add(e.k); }
    assert.ok(pats.has(R.learnAtLevel(L)), `L${L}: ${[...pats]}`);
  }
});
