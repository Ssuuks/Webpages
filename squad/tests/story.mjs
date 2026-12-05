/* node --test squad/tests/story.mjs — 이야기 · 주민 명부 · 2회차 해금 시간표(PLAN.md 단계 2, STORY.md 3.4 · 6.4 · 9 · 10.4) */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../assets/roster.js';
import * as S from '../assets/store.js';
import * as T from '../assets/story.js';
import { syncRaid } from '../assets/guard.js';
import * as K from '../assets/chronicle.js';

const SRC = (f) => fs.readFileSync(new URL(`../assets/${f}`, import.meta.url), 'utf8');

/* 만드는 저장: 1회차 maxL · 2회차 maxL(없으면 2회차 없음) */
function save(maxL1, maxL2, extra = {}) {
  const d = { maxL: maxL1, cur: Math.min(60, maxL1), stars: {}, plays: 1, ...extra };
  for (let L = 1; L < Math.min(maxL1, 61); L++) d.stars[L] = 2;
  if (maxL2) {
    d.cyc = { 2: { maxL: maxL2, cur: Math.min(60, maxL2), stars: {}, best: {}, fails: {} } };
    for (let L = 1; L < Math.min(maxL2, 61); L++) d.cyc[2].stars[L] = 2;
  }
  return d;
}
const n = (o) => S.normalize(o);

test('데이터: 장면 id는 하나뿐 · 때(when)는 정해진 모양 · 말하는 이는 WHO에 있다', () => {
  const ids = T.SCENES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(T.SCENE_IDS, ids);
  for (const sc of T.SCENES) {
    const w = sc.when;
    assert.ok(sc.title && typeof sc.title === 'string' || sc.kind === 'band', sc.id);
    const shapes = [w.unlock === 'first', !!R.MATES[w.join], (w.cycle === 1 || w.cycle === 2) && Number.isInteger(w.L) && w.L >= 1 && w.L <= 60, (w.cycle === 1 || w.cycle === 2) && w.ending === true, w.guard === true && Object.keys(w).length === 1];   // guard: 수비대 결성(단계 5)
    assert.equal(shapes.filter(Boolean).length, 1, `${sc.id} when ${JSON.stringify(w)}`);
    if (sc.kind === 'band') assert.ok(sc.n >= 1 && sc.n <= 6 && T.BAND_ITEMS[sc.n], sc.id);
    for (const ln of sc.lines || []) {
      if (ln.tape) assert.ok(T.TAPES[ln.tape], `${sc.id} 녹음 ${ln.tape}`);
      else { assert.ok(T.WHO[ln.who], `${sc.id} 말하는 이 ${ln.who}`); assert.ok(ln.text && ln.text.length < 140, `${sc.id} 줄이 길다`); }
    }
  }
  // 동료 아홉 모두 합류 장면 — 고개 길 여섯(모루 · 방울 · 쪽지 · 이슬 · 영차 · 짤랑)도
  for (const id of R.MATE_IDS) assert.ok(T.SCENES.some((s) => s.when.join === id), `합류 장면 ${id}`);
  for (const id of ['fox', 'penguin', 'cat', 'sprite', 'newt', 'puppy']) assert.ok(T.SCENES.find((s) => s.when.join === id).lines.length >= 2, id);
  // 보상 띠가 가리키는 항목은 모두 UNLOCK_ITEMS에 있다
  for (const [c, items] of Object.entries(T.BAND_ITEMS)) for (const id of items || []) assert.ok(T.UNLOCK_ITEMS[id], `${c}: ${id}`);
});

test('데이터: 2회차 장 끝마다 보상 띠가 하나씩(1~6장) · 카드 한 줄은 회차마다 6장', () => {
  for (let c = 1; c <= 6; c++) assert.equal(T.SCENES.filter((s) => s.kind === 'band' && s.n === c).length, 1, `${c}장 띠`);
  for (const cyc of [1, 2]) for (let ch = 1; ch <= 6; ch++) assert.equal(typeof T.CARD_LINES[cyc][ch], 'string');
  assert.equal(K.cardLine(1, 11), T.CARD_LINES[1][2]);
  assert.equal(K.cardLine(2, 1), T.CARD_LINES[2][1]);
  assert.equal(K.cardLine(1, 12), '');     // 장의 첫 레벨만
  assert.equal(K.cardLine(3, 1), '');      // 3회차부터는 이야기가 없다
});

test('옛 저장: 지나온 장면은 본 것으로 친다 — 못 지나온 것은 그대로 나온다', () => {
  const fresh = n({});
  assert.deepEqual(fresh.story.seen, []);
  assert.equal(S.capStage(fresh), 1);
  const old = n(save(61));   // 1회차를 끝낸 옛 저장(story 필드 없음)
  for (const id of ['prologue', 'ending1', 'confession', 'dawn1_5', 'join_puppy']) assert.ok(old.story.seen.includes(id), id);
  for (const id of ['prologue2', 'tape1', 'ending2', 'deulkkak']) assert.ok(!old.story.seen.includes(id), id);
  assert.deepEqual(K.dueScenes(old, { kind: 'card', cycle: 2, L: 1 }).map((s) => s.id), ['prologue2']);
  // 2회차 35레벨 — 1 · 2 · 3장 끝은 지났다(딸깍까지)
  const mid = n(save(61, 35));
  for (const id of ['prologue2', 'tape1', 'tape2', 'deulkkak', 'band2_3']) assert.ok(mid.story.seen.includes(id), id);
  for (const id of ['tape4', 'lastline', 'ending2']) assert.ok(!mid.story.seen.includes(id), id);
  // 이미 있는 story는 그대로(줄이지 않는다)
  const had = n({ ...save(61), story: { seen: ['zzz'] } });
  assert.ok(had.story.seen.includes('zzz'));
});

test('멱등: 한 번 더 normalize해도 같다 · core.js · render.js는 이야기를 모른다', () => {
  for (const d of [save(1), save(61), save(61, 35), save(61, 61)]) {
    const a = n(d), b = n(JSON.parse(JSON.stringify(a)));
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'updated') assert.deepEqual(a[k], b[k], k);
  }
  assert.ok(!/story|chronicle/.test(SRC('core.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
  assert.ok(!/from '\.\/story|from '\.\/chronicle/.test(SRC('render.js')));
});

test('장면의 때: 처음 · 합류 · 깬 직후 · 레벨 카드 앞 · 엔딩', () => {
  const d = n({});
  assert.deepEqual(K.dueScenes(d, { kind: 'first' }), []);   // 첫 출격(3.6a): 처음 실행에는 장면이 없다 — 프롤로그는 L1을 깬 뒤
  assert.deepEqual(K.dueScenes(d, { kind: 'after' }), []);
  d.maxL = 2; d.stars[1] = 1; d.plays = 1;
  assert.deepEqual(K.dueScenes(d, { kind: 'after' }).map((s) => s.id), ['prologue']);
  K.markSeen(d, 'prologue');
  assert.deepEqual(K.dueScenes(d, { kind: 'after' }), []);
  // 1회차 10레벨 깬 직후
  const e = n(save(11));
  e.story.seen = [];
  const after = K.dueScenes(e, { kind: 'after' }).map((s) => s.id);
  assert.ok(after.includes('dawn1_1') && after.includes('join_mungchi') && after.includes('join_fox'));
  assert.ok(!after.includes('dawn1_2'));
  // 합류 장면은 그 동료가 합류했을 때만
  assert.ok(!K.dueScenes(n(save(1)), { kind: 'after' }).some((s) => s.when.join));
  // 엔딩 앞
  const f = n(save(61));
  f.story.seen = [];
  assert.deepEqual(K.dueScenes(f, { kind: 'ending', cycle: 1 }).map((s) => s.id), ['ending1']);
  assert.deepEqual(K.dueScenes(f, { kind: 'ending', cycle: 2 }).map((x) => x.id), ['ending2', 'band2_6']);   // 엔딩 2 앞에서만 부른다(main.openEnding)
  // 같은 장면은 두 번 나오지 않는다
  K.markSeen(f, 'ending1'); K.markSeen(f, 'ending1');
  assert.equal(f.story.seen.filter((x) => x === 'ending1').length, 1);
});

test('첫 출격(3.6a): 새 진행만 L1로 바로 — 진 판 · 판 중 저장 · 옛 저장은 마을부터, 첫 승리 뒤 회상 프롤로그 한 번', () => {
  const pro = T.SCENES.find((s) => s.id === 'prologue');
  assert.equal(T.SCENES[0], pro, '프롤로그가 이야기의 맨 앞');
  assert.deepEqual(pro.when, { cycle: 1, L: 1, clear: true });
  assert.equal(pro.recall, true);
  assert.ok(pro.lines[0].text.includes('회상') && pro.lines.at(-1).who === 'narr', '회상으로 열고 지금으로 닫는다');
  // 새 저장: 바로 L1, 아직 회상은 없다
  const d = n({});
  assert.ok(K.firstSortie(d));
  assert.ok(!K.recallDue(d));
  // 출격 한 번(begin이 plays를 센다) — 판 중 저장이든 진 판이든 다음 실행은 마을부터
  d.plays = 1;
  assert.ok(!K.firstSortie(d));
  assert.ok(!K.recallDue(d), '진 판 뒤에는 프롤로그가 없다');
  assert.ok(!K.firstSortie(n(JSON.parse(JSON.stringify(d)))));
  // 첫 승리: 결과 뒤 회상 한 번 → 본 뒤에는 다시 없다
  d.maxL = 2; d.stars[1] = 2;
  assert.ok(K.recallDue(d));
  assert.deepEqual(K.dueScenes(d, { kind: 'after' }).map((s) => s.id), ['prologue']);
  K.markSeen(d, 'prologue');
  assert.ok(!K.recallDue(d) && !K.firstSortie(d));
  // 옛 저장: story 필드가 없으면 지나온 프롤로그는 본 것 — 다시 강제하지 않는다
  for (const old of [n(save(2)), n(save(61)), n(save(61, 35))]) {
    assert.ok(old.story.seen.includes('prologue'));
    assert.ok(!K.firstSortie(old) && !K.recallDue(old));
  }
  // 옛 저장(story 있음) · 이미 프롤로그를 본 새 저장 · 별만 있는 저장도 L1로 끌어가지 않는다
  assert.ok(!K.firstSortie(n({ story: { seen: ['prologue'] } })));
  assert.ok(!K.firstSortie(n({ stars: { 1: 1 } })));
  // 2회차 엔딩까지 간 저장 · 3회차는 프롤로그를 다시 부르지 않는다
  assert.ok(!K.recallDue(n(save(61, 61))));
  // main.js: 시작은 firstSortie로 L1(quick — 카드 없이), 결과 뒤는 recallDue면 마을로
  const M = SRC('main.js');
  assert.match(M, /firstSortie\(data\)\) \{ beginFirstSortie\(data\); startLevel\(1, \{ quick: true, cycle: 1 \}\); \}/);
  // 옛 저장용 한 번 안내(마을과 이야기가 생겼다 · 끝이 생겼다)는 새 진행에 뜨지 않는다
  const f = n({});
  K.beginFirstSortie(f);
  assert.ok(f.tips.townStory && f.tips.endgame);
  assert.ok(K.firstSortie(f), '안내 표시만 — 첫 출격 판단은 그대로');
  assert.match(M, /if \(recallDue\(data\)\) fn = goTitle;/);
  // 결과의 '마을로'와 뒤로 가기도 회상을 건너뛰지 않는다(#59 검토)
  assert.match(M, /on\('resMenu', \(\) => \{ sfx\.click\(\); resultToTown\(\); \}\);/);
  assert.match(M, /if \(mode === 'result'\) \{ resultToTown\(\); return; \}/);
  assert.match(M, /function resultToTown\(\) \{\n  if \(!recallDue\(data\)\) \{ goTitle\(\); return; \}[\s\S]{0,80}afterStory\(goTitle\);/);
  assert.ok(!/on\('res\w+', \(\) => \{[^\n]*goTitle\(\)/.test(M), '결과 버튼이 goTitle()로 바로 나가지 않는다');
  assert.ok(/!pendingRun\(\) && firstSortie/.test(M), '하던 판이 있으면 마을(이어 하기)부터');
});

test('녹음 조각 1 · 2는 2회차 3장 끝까지 잡음 — 딸깍 장면은 깨끗이 다시 튼다', () => {
  assert.ok(K.tapeNoisy(n(save(61, 21)), 1) && K.tapeNoisy(n(save(61, 21)), 2));
  assert.ok(!K.tapeNoisy(n(save(61, 31)), 1) && !K.tapeNoisy(n(save(61, 31)), 2));
  assert.ok(!K.tapeNoisy(n(save(61, 21)), 4));
  const deul = T.SCENES.find((s) => s.id === 'deulkkak');
  assert.ok(deul.lines.some((l) => l.tape));
  const flat = K.linesOf(deul);
  assert.ok(flat.some((l) => l.head) && flat.length > deul.lines.length);
});

test('2회차 장 끝 해금: chapterEnds · 장마다 열리는 것 · 엔딩이면 전부', () => {
  const ends = (m) => S.chapterEnds(n(save(61, m)));
  assert.deepEqual([1, 10, 11, 20, 21, 31, 41, 51, 60, 61].map(ends), [0, 0, 1, 1, 2, 3, 4, 5, 5, 6]);
  assert.equal(S.chapterEnds(n(save(61))), 0);
  assert.equal(S.chapterEnds(n(save(30))), 0);   // 1회차만 했다면 2회차 장 끝은 없다
  const u = (m) => S.chapterUnlocks(n(save(61, m)));
  assert.deepEqual(u(11), { unl: 2, slots: 2, ammo: [] });
  assert.deepEqual(u(21), { unl: 2, slots: 2, ammo: ['shock'] });
  assert.equal(u(31).unl, 3);
  assert.deepEqual(u(41).ammo, ['shock', 'acid']);
  assert.deepEqual(u(51).ammo, ['shock', 'acid', 'cure']);
  assert.equal(u(51).slots, 3);
  assert.equal(S.slotFloor(n(save(61, 11))), 2);
  // 지원 칸: 정상화로 올라가되 코인으로 산 칸이 더 많으면 줄지 않는다
  assert.equal(n(save(61, 11, { pets: { slots: 1 } })).pets.slots, 2);
  assert.equal(n(save(61, 51, { pets: { slots: 2 } })).pets.slots, 3);
  assert.equal(n(save(61, 11, { pets: { slots: 3 } })).pets.slots, 3);
});

test('먼저 닿는 쪽: 장 끝 해금은 지금 조건보다 늦지 않다 — 이미 연 것은 줄지 않는다', () => {
  // 무한모드 단계: 옛 조건(best)이 더 높으면 그쪽
  const hi = n({ ...save(61, 11), endless: { best: 6, kings: 0 } });
  assert.equal(S.endlessUnlocks(hi, 3).unl, 3);
  assert.equal(S.endlessUnlocks(n(save(61, 11)), 3).unl, 2);
  assert.equal(S.endlessUnlocks(n(save(61)), 3).unl, 1);
  assert.equal(S.endlessUnlocks(n(save(61, 31)), 3).unl, 3);
  assert.equal(S.endlessUnlocks(n(save(30)), 3).unl, 0);
  // 2회차 엔딩 = 유물 전부 · 최종 상한(올 별3 없이)
  const end = n(save(61, 61));
  assert.deepEqual(S.endlessUnlocks(end, 3).relics, R.RELIC_IDS);
  assert.equal(S.capStage(end), 4);
  assert.ok(S.finalOpen(end));
  assert.equal(S.capStage(n(save(61, 40))), 2);
  assert.ok(!S.finalOpen(n(save(61, 40))));
  // 탄종: 별 문턱 또는 장 끝(먼저 닿는 쪽)
  const none = n(save(61));
  assert.ok(!S.ammoOpenOf(none, 'shock') || S.totalStars(none) >= R.AMMO.shock.stars);
  const ch2 = n(save(61, 21));
  assert.ok(S.ammoOpenOf(ch2, 'shock'));
  assert.ok(!S.ammoOpenOf(ch2, 'acid') || S.totalStars(ch2) >= R.AMMO.acid.stars);
  for (const id of R.AMMO_IDS2) { const o = S.totalStars(none) >= R.AMMO[id].stars; if (o) assert.ok(S.ammoOpenOf(none, id), id); }   // 별로 열린 것은 그대로
  assert.equal(S.ammoChapter('shock'), 2);
  assert.equal(S.ammoChapter('acid'), 4);
  assert.equal(S.ammoChapter('pierce'), 0);
  // 올 별3은 중간 단계 그대로(단계 7 전까지)
  const all = n(save(61));
  for (let L = 1; L <= 60; L++) all.stars[L] = 3;
  assert.equal(S.capStage(all), 3);
});

test('주민 명부: 같은 저장은 늘 같다 · 회차 안에서 이름이 겹치지 않는다 · 옛 저장은 뭉치로 친다', () => {
  const d = n(save(61, 31));
  d.roll[5] = 'bori';
  const a = K.rollList(d, 1), b = K.rollList(d, 1);
  assert.deepEqual(a, b);
  assert.equal(a.length, 60);
  assert.equal(new Set(a.map((x) => x.name)).size, 60);
  assert.equal(a[4].lead, 'bori');
  assert.equal(a[4].old, false);
  assert.equal(a[0].lead, 'mungchi');
  assert.equal(a[0].old, true);
  const c2 = K.rollList(d, 2);
  assert.equal(c2.length, 30);
  assert.equal(new Set(c2.map((x) => x.name)).size, 30);
  assert.ok(K.rollOf(d, 1, 61) === null && K.rollOf(d, 3, 1) === null && K.rollOf(d, 2, 31) === null);
  assert.equal(new Set(T.ROLL.names).size, T.ROLL.names.length);
  assert.ok(T.ROLL.names.length + T.ROLL.nicks.length >= 60);
  for (const x of a.concat(c2)) assert.ok(x.name && x.place && x.job && x.line && x.way && x.state, `${x.cycle}-${x.L}`);
  // 깨우는 길은 대장의 결이 정한다 — 같은 레벨도 대장이 다르면 길이 다를 수 있고 이름은 같다
  const e = n(save(61, 31));
  e.roll[5] = 'nabi';
  assert.equal(K.rollOf(e, 1, 5).name, K.rollOf(d, 1, 5).name);
  assert.notEqual(K.rollOf(e, 1, 5).way, K.rollOf(d, 1, 5).way);
});

test('주민 명부: recordRoll은 처음 깬 대장만 적는다 · 2회차는 cyc[2].roll · 3회차부터는 적지 않는다', () => {
  const d = n(save(61));
  K.recordRoll(d, 1, 3, 'bori');
  K.recordRoll(d, 1, 3, 'nabi');
  assert.equal(d.roll[3], 'bori');
  K.recordRoll(d, 1, 4, 'nope');
  assert.equal(d.roll[4], 'mungchi');
  K.recordRoll(d, 2, 7, 'nabi');
  assert.equal(d.cyc[2].roll[7], 'nabi');
  assert.equal(d.roll[7], undefined);
  K.recordRoll(d, 3, 1, 'bori');
  assert.ok(!d.cyc || !d.cyc[3]);
  K.recordRoll(d, 1, 0, 'bori'); K.recordRoll(d, 1, 61, 'bori');
  assert.ok(!d.roll[0] && !d.roll[61]);
  // 저장 · 다시 읽기를 지나도 남는다
  const back = n(JSON.parse(JSON.stringify(d)));
  assert.equal(back.roll[3], 'bori');
  assert.equal(back.cyc[2].roll[7], 'nabi');
  // 못 알아보는 값은 걸러진다
  const bad = n({ ...save(10), roll: { 3: 'zzz', 4: 'fox', x: 'bori', 99: 'fox' } });
  assert.deepEqual(bad.roll, { 4: 'fox' });
});

test('기억할 이름: 2회차 마흔하나 + 못 찾은 한 줄 · 이름이 겹치지 않는다 · 장이 지나야 적힌다', () => {
  assert.equal(K.gravesTotal(2), 41);
  const names = [];
  for (const cyc of Object.keys(T.GRAVES)) for (const list of T.GRAVES[cyc]) for (const g of list || []) if (g.name) names.push(g.name);
  assert.equal(new Set(names).size, names.length);
  assert.equal(K.gravesListed(n(save(61, 1)), 2).length, 0);
  assert.equal(K.gravesListed(n(save(61, 11)), 2).length, T.GRAVES[2][1].length);
  assert.equal(K.gravesListed(n(save(61, 61)), 2).length, [1, 2, 3, 4, 5, 6].reduce((a, ch) => a + T.GRAVES[2][ch].length, 0));
  assert.equal(K.lastLine(n(save(61, 31))), null);
  assert.equal(K.lastLine(n(save(61, 41))).state, 'open');
  assert.equal(K.lastLine(n(save(61, 61))).state, 'done');
  assert.ok(K.lastLine(n(save(61, 61))).text.length > 0);
});

test('지난 이야기 · 보상 띠: 지금 열린 것만 · 띠는 열린 항목을 보여 준다', () => {
  const open = (d) => K.pastList(d).filter((x) => x.open).map((x) => x.sc.id);
  assert.ok(!open(n(save(1))).includes('prologue2'));
  assert.ok(open(n(save(61, 35))).includes('deulkkak'));
  assert.ok(!K.pastList(n(save(1))).some((x) => x.sc.kind === 'band'));
  const b = K.bandOf(T.SCENES.find((s) => s.id === 'band2_2'));
  assert.equal(b.n, 2);
  assert.ok(b.items.length >= 1 && b.items.every((it) => it.id && it.text !== undefined || it.name));
  assert.ok(K.bandOf(T.SCENES.find((s) => s.id === 'band2_6')).items.length >= 3);
});

test('한국어는 DOM에서만: 판(core · render · sim 모듈)에 새 한글이 없다 · 이야기 글은 story.js에', () => {
  const kr = /[가-힣]/;
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!kr.test(strip(SRC('render.js'))), 'render.js');
  assert.ok(!kr.test(strip(SRC('chronicle.js'))) || /[가-힣]/.test(SRC('story.js')));
  for (const sc of T.SCENES) for (const ln of sc.lines || []) if (ln.text) assert.ok(/[가-힣0-9]/.test(ln.text) || /^[.…\s]+$/.test(ln.text), sc.id);
});

test('끝까지: 어떤 장면도 놓치지 않는다 — 1 · 2회차를 지나며 모든 장면이 정해진 자리에서 한 번씩 나온다', () => {
  // 가상의 플레이: 레벨을 하나씩 깨며(결과 화면 뒤 → 다음 레벨 카드 앞 → 엔딩 앞) 나올 차례인 장면을 모두 보여 준다
  const d = n({});
  const played = [];
  const play = (where) => { for (const sc of K.dueScenes(d, where)) { played.push(sc.id); K.markSeen(d, sc.id); } };
  const clear = (c, L) => {
    const P = c === 1 ? d : (d.cyc || (d.cyc = {}))[c] || (d.cyc[c] = { maxL: 1, cur: 1, stars: {}, best: {}, fails: {} });
    P.stars[L] = Math.max(P.stars[L] | 0, 2);
    P.maxL = Math.max(P.maxL, L + 1);
    d.plays = (d.plays | 0) + 1;
    syncRaid(d);   // main.js finish: 새 경보 · 수비대 결성(단계 5)
  };
  play({ kind: 'first' });
  for (const c of [1, 2]) {
    for (let L = 1; L <= 60; L++) {
      play({ kind: 'card', cycle: c, L });
      clear(c, L);
      if (c === 1) for (const id of R.MATE_IDS) { const j = R.MATES[id].join; if (j.type === 'clear' && j.L === L && !d.mates[id]) d.mates[id] = { lv: 1, star: 1, sig: 0, res: 0 }; if (j.type === 'stars' && S.totalStars(d) >= j.n && !d.mates[id]) d.mates[id] = { lv: 1, star: 1, sig: 0, res: 0 }; }
      play({ kind: 'after' });
      if (c === 1 && L <= 4) assert.equal(played.includes('raid_form'), L === 4, `결성 장면은 L4를 깬 결과 뒤(첫 경보 — L${L})`);
    }
    if (c === 1) d.maxL = 61; else d.cyc[2].maxL = 61;
    play({ kind: 'ending', cycle: c });
    play({ kind: 'after' });
  }
  const want = T.SCENES.map((s) => s.id);
  assert.deepEqual(played.slice().sort(), want.slice().sort(), '모든 장면이 나왔다');
  assert.equal(new Set(played).size, played.length, '한 번씩만');
  // 순서의 큰 줄기: 프롤로그 → … → 1회차 엔딩 → 2회차 프롤로그 → … → 2회차 엔딩
  const at = (id) => played.indexOf(id);
  assert.equal(at('prologue'), 0);
  assert.ok(at('confession') < at('ending1') && at('ending1') < at('prologue2') && at('prologue2') < at('deulkkak') && at('deulkkak') < at('chief56') && at('chief56') < at('ending2'));
  assert.ok(at('tape1') < at('tape2') && at('tape2') < at('deulkkak') && at('tape4') < at('tape5') && at('tape5') < at('tape6'));
  assert.ok(at('join_fox') < at('raid_form'), '여우 합류(L3) 뒤에 첫 밤 행렬(L4)');
  // 한 번 다 본 저장은 더 나올 것이 없다
  for (const where of [{ kind: 'first' }, { kind: 'after' }, { kind: 'ending', cycle: 1 }, { kind: 'ending', cycle: 2 }]) assert.deepEqual(K.dueScenes(d, where), []);
});
