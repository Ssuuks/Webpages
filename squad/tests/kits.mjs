/* node --test squad/tests/kits.mjs — 단계 4(PLAN.md 3.4): 새 대장 여섯 · 새 지원 셋 · 성 특성
   - 아홉 모두 대장으로도 지원으로도 한 판이 돈다
   - 성 특성 필드가 없으면(1~2성) 해시가 같다 — 3성부터만 s.hero.star가 생긴다
   - 새 키트는 그 id가 아닐 때 옛 판 해시가 같다(옛 대장 셋 · 옛 펫으로 돈 판의 지문 = 단계 4 앞 커밋에서 잰 값) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './archived-pre-e07/core.js';
import * as R from '../assets/roster.js';

function run(lv, opt, pol, max = 9000) {
  const s = C.newGame(lv, opt);
  let x = 0;
  while ((s.phase === 'run' || s.phase === 'arena') && s.tick < max) { C.step(s, pol(s)); if (s.tick % 250 === 0) x = C.hash(x, C.stateHash(s)); }
  return { s, h: C.hash(x, C.stateHash(s), s.phase, s.squad.n) };
}

test('동료 11명: 대장 11명 · 지원 10명, 한 덱에 같은 동료는 하나', () => {
  assert.equal(R.MATE_IDS.length, 11);
  assert.deepEqual([...R.LEAD_IDS].sort(), [...R.MATE_IDS].sort());
  assert.deepEqual([...R.SUP_IDS].sort(), R.MATE_IDS.filter(id=>id!=='click').sort());
  for (const id of R.MATE_IDS) {
    assert.ok(R.HEROES[id] && R.HEROES[id].skill && R.HEROES[id].passive, `${id} 대장 키트`);
    assert.ok(id==='click' ? !R.PETS[id] : R.PETS[id] && R.PETS[id].fx, `${id} 지원 솜씨`);
    assert.equal(typeof R.HEROES[id].passive.text(1), 'string');
    assert.equal(typeof R.HEROES[id].skill.text(1), 'string');
  }
  // 옛 목록은 그대로(합류 · 알 · 옛 저장이 기대는 곳)
  assert.deepEqual(R.HERO_IDS, ['mungchi', 'bori', 'nabi']);
  assert.equal(R.PET_IDS.length, 6);
});

test('아홉 모두 대장으로 한 판이 돈다(스킬을 쓰고, 판 안에 글이 없다)', () => {
  const uses = {};
  for (const L of [5, 33, 58]) {
    const lv = C.prepareLevel(L), co = C.expectLoadout(L);
    for (const id of R.LEAD_IDS.filter(id=>id!=='click'&&id!=='eutteum')) {
      const { s } = run(lv, { ...co, hero: { id, lv: 4 } }, (st) => C.botInput(st), 12000);
      assert.ok(s.phase === 'won' || s.phase === 'lost', `L${L} ${id}: 판이 끝났다(${s.phase})`);
      assert.equal(s.hero.id, id);
      uses[id] = (uses[id] || 0) + s.stats.heroUses;
      for (const e of s.ev) for (const v of Object.values(e)) if (typeof v === 'string') assert.ok(!/[가-힣]/.test(v), `판 안 사건에 한국어 '${v}'`);
    }
  }
  for (const id of R.LEAD_IDS.filter(id=>id!=='click'&&id!=='eutteum')) assert.ok(uses[id] >= 1, `${id}: 세 판에서 스킬을 한 번은 썼다`);
});

test('아홉 모두 지원으로 한 판이 돈다(대장과 다른 동료 · 지원 셋 칸)', () => {
  for (const L of [8, 40]) {
    const lv = C.prepareLevel(L), co = C.expectLoadout(L);
    for (const id of R.SUP_IDS.filter(id=>id!=='eutteum')) {
      const lead = id === 'mungchi' ? 'bori' : 'mungchi';
      const { s } = run(lv, { ...co, hero: { id: lead, lv: 3 }, pet: { id, lv: 6 } }, (st) => C.botInput(st), 12000);
      assert.ok(s.phase === 'won' || s.phase === 'lost', `L${L} 지원 ${id}`);
      assert.equal(s.pet.id, id);
    }
    // 지원 셋(옛 셋 + 고개 길) — 판이 돌고 지원마다 제 난수 흐름
    const { s } = run(lv, { ...co, hero: { id: 'fox', lv: 3 }, pet: { id: 'mungchi', lv: 4 }, pets: [{ id: 'nabi', lv: 4 }, { id: 'bori', lv: 4 }] }, (st) => C.botInput(st), 12000);
    assert.ok(s.phase === 'won' || s.phase === 'lost');
  }
});

test('새 지원 셋은 솜씨가 터진다(응원 나팔 · 응급 키트 · 먼 저격)', () => {
  const seen = {};
  for (const L of [12, 20, 31, 45]) {
    const lv = C.prepareLevel(L), co = C.expectLoadout(L);
    for (const id of ['mungchi', 'bori', 'nabi']) {
      const s = C.newGame(lv, { ...co, hero: { id: 'cat', lv: 4 }, pet: { id, lv: 10 } });
      const pol = (st) => C.botInput(st);
      while ((s.phase === 'run' || s.phase === 'arena') && s.tick < 12000) { C.step(s, pol(s)); for (const e of s.ev) if (e.t === 'pet') seen[e.fx] = (seen[e.fx] || 0) + 1; }
    }
  }
  for (const fx of ['rally', 'kit', 'snipe']) assert.ok(seen[fx] > 0, `${fx}: ${JSON.stringify(seen)}`);
});

test('성 특성: 1~2성(또는 필드 없음)이면 s.hero.star가 없고 해시가 같다 · 3성부터 생긴다', () => {
  const L = 23, lv = C.prepareLevel(L), co = C.expectLoadout(L);
  for (const id of ['mungchi', 'fox']) {
    const base = run(lv, { ...co, hero: { id, lv: 3 } }, C.humanBot(5, 0.1, true));
    assert.equal(base.s.hero.star, undefined);
    for (const star of [0, 1, 2, '2']) {
      const r = run(lv, { ...co, hero: { id, lv: 3, star } }, C.humanBot(5, 0.1, true));
      assert.equal(r.s.hero.star, undefined, `${id} ${star}성`);
      assert.equal(r.h, base.h, `${id} ${star}성 해시`);
    }
    const s3 = C.newGame(lv, { ...co, hero: { id, lv: 3, star: 3 } });
    assert.equal(s3.hero.star, 3);
    assert.ok(s3.hero.charge >= R.STAR_TRAIT.first.charge, '3성 첫 나팔: 시작 게이지');
    assert.notEqual(C.stateHash(s3), C.stateHash(C.newGame(lv, { ...co, hero: { id, lv: 3 } })));
    const s7 = C.newGame(lv, { ...co, hero: { id, lv: 3, star: 7 } });
    assert.equal(s7.hero.star, R.STAR_TRAIT.quick.star, '5성 위는 5로');
  }
});

test('5성 손발: 스킬 게이지가 더 빨리 찬다(대기 −15%) · 3성은 대기 그대로', () => {
  const L = 14, lv = C.prepareLevel(L), co = C.expectLoadout(L);
  const fill = (star) => {
    const s = C.newGame(lv, { ...co, hero: { id: 'mungchi', lv: 2, ...(star ? { star } : {}) } });
    s.hero.charge = 0;
    for (let i = 0; i < 120; i++) C.step(s, { x: s.squad.x, skill: false });
    return s.hero.charge;
  };
  const c1 = fill(0), c3 = fill(3), c5 = fill(5);
  assert.ok(Math.abs(c3 - c1) < 1e-9, `3성 ${c3} = 1성 ${c1}`);
  assert.ok(c5 > c1 * 1.1, `5성 ${c5} > 1성 ${c1}`);
});

test('성 특성은 저장 · 복원을 거쳐도 그대로다', () => {
  const lv = C.prepareLevel(10), co = C.expectLoadout(10);
  const s = C.newGame(lv, { ...co, hero: { id: 'penguin', lv: 3, star: 5 } });
  for (let i = 0; i < 200; i++) C.step(s, { x: 0, skill: false });
  const t = C.restore(JSON.parse(JSON.stringify(C.snapshot(s))));
  assert.equal(t.hero.star, 5);
  assert.equal(C.stateHash(t), C.stateHash(s));
});

test('새 키트는 그 id가 아닐 때 옛 판 해시가 같다 — 옛 대장 셋 · 옛 펫 여섯의 지문(단계 4 앞 커밋에서 잰 값)', () => {
  const out = [];
  for (const L of [3, 14, 23, 33, 43, 53]) for (const c of [1, 2]) {
    const lv = C.prepareLevel(L, c), co = C.expectLoadout(L, c);
    R.HERO_IDS.forEach((id, i) => {
      const pet = { id: R.PET_IDS[(L + i) % R.PET_IDS.length], lv: 3 + i };
      for (const opt of [{ ...co, hero: { id, lv: 2 + i } }, { ...co, hero: { id, lv: 2 + i }, pet }]) out.push(run(lv, opt, C.humanBot(L * 13 + i, 0.1, true)).h);
    });
  }
  assert.equal(C.hash(...out), OLD_FP);
});
const OLD_FP = 3650993903;

test('parFor: 1~2성은 1성과 같은 기준(옛 판의 별 기준 그대로) · 3성은 제 기준을 따로 잰다', () => {
  const lv = C.prepareLevel(20), co = C.expectLoadout(20);
  const h = { id: 'mungchi', lv: co.hero.lv };
  assert.equal(C.parFor(lv, co.start, co.fire, { ...h, star: 2 }), C.parFor(lv, co.start, co.fire, h));
  assert.equal(C.parFor(lv, co.start, co.fire, h), lv.par, '기대 대장이면 표의 값');
  assert.ok(Number.isFinite(C.parFor(lv, co.start, co.fire, { ...h, star: 3 })));
});

test('덱 예(STORY.md 4.3) 셋을 다 짤 수 있다 — 대장 하나 + 지원 셋, 한 덱에 같은 동료는 하나', async () => {
  const S = await import('../assets/store.js');
  const M = await import('../assets/mates.js');
  const d = S.normalize(S.defaults());
  for (const id of R.MATE_IDS) d.mates[id] = { lv: 1, star: 1, sig: 0, res: 0 };
  d.pets.slots = 3;
  const decks = {
    '한 방': ['nabi', 'fox', 'newt', 'penguin'],
    '버티기': ['bori', 'sprite', 'mungchi', 'puppy'],
    '길 뚫기': ['fox', 'cat', 'bori', 'nabi'],
  };
  for (const [name, [lead, ...sup]] of Object.entries(decks)) {
    d.deck.sup = [];
    assert.ok(M.setLead(d, lead), `${name}: 대장 ${lead}`);
    for (const id of sup) assert.ok(M.toggleSup(d, id, 3), `${name}: 지원 ${id}`);
    assert.deepEqual(d.deck, { lead, sup });
    assert.equal(M.toggleSup(d, lead, 3), false, '대장은 지원 칸에 못 든다');
    const e = S.normalize(JSON.parse(JSON.stringify(d)));
    assert.deepEqual(e.deck, { lead, sup }, `${name}: 저장을 다시 열어도 그대로`);
  }
});
