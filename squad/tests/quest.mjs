/* node --test squad/tests/quest.mjs — 현장 의뢰 · 현장 노트(STORY.md 10.1) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../assets/roster.js';
import * as S from '../assets/store.js';
import * as T from '../assets/story.js';
import * as P from '../assets/playlog.js';
import * as G from '../assets/guard.js';
import * as Town from '../assets/town.js';
import * as Q from '../assets/quest.js';
import * as V from '../assets/village.js';
import { questLevel } from '../tools/questcheck.mjs';
import { C, makeBot, play, seedOf } from '../tools/benchlib.mjs';
import { questBot } from '../tools/questbot.mjs';
import * as Lab from '../assets/lab.js';

const n = (o) => S.normalize(o);
const state = { stats: { kb: { drum: 6 }, lostBy: { 'boss:volley': 2, wall: 0 }, flips: 1, crates: 3, treasure: 1, luck: [1, 0, 1, 0] }, squad: { n: 60, peak: 100, sp: [{}, {}, {}] } };

test('저장 모양: 기본값 · 옛 저장 · 정리 · 멱등 · 가진 노트 보존', () => {
  assert.deepEqual(n(S.defaults()).quest, {});
  const old = n({ maxL: 1, town: { day: 4 } });
  assert.deepEqual(old.quest, {});
  assert.deepEqual(old.town, { day: 4, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1, camp: -1 });
  const fixed = n({ ...S.defaults(), quest: { 0: 1, 61: 1, x: 1, 5: 0, 7: 'y', 8: true } });
  assert.deepEqual(fixed.quest, { 7: 1, 8: 1 });
  assert.deepEqual(n(fixed), fixed);
  assert.deepEqual(n({ ...fixed, quest: { ...fixed.quest, 9: 1 } }).quest, { 7: 1, 8: 1, 9: 1 });
});

test('표: 1~60 의뢰 글과 처치·손실 출처가 모두 이름표에 있다', () => {
  assert.deepEqual(Object.keys(Q.QUESTS).map(Number), Array.from({ length: 60 }, (_, i) => i + 1));
  for (const [L, q] of Object.entries(Q.QUESTS)) {
    assert.ok(T.QUEST_TEXT[q.t], `L${L} ${q.t}`);
    const text = T.QUEST_TEXT[q.t](q);
    assert.ok(text && !text.includes('undefined'), `L${L} 글`);
    if (q.t === 'kill') { assert.ok(T.QUEST_SRC[q.key], `L${L} QUEST_SRC`); assert.ok(P.SRC_NAME[q.key], `L${L} SRC_NAME`); }
    if (q.t === 'safe') for (const c of q.causes) assert.ok(T.QUEST_CAUSE[c], `L${L} ${c}`);
  }
  assert.equal(R.LEARN.drum.L, 2);
  assert.ok(Q.QUESTS[R.LEARN.drum.L]);
});

test('판정: 여덟 꼴마다 이룸·못 이룸을 가리고 boss 하위 손실도 센다', () => {
  const cases = [
    [{ t: 'kill', key: 'drum', n: 6 }, { ...state, stats: { ...state.stats, kb: { drum: 6 } } }, { ...state, stats: { ...state.stats, kb: { drum: 5 } } }],
    [{ t: 'safe', causes: ['boss'] }, { ...state, stats: { lostBy: { wall: 1 } } }, { ...state, stats: { lostBy: { 'boss:volley': 1 } } }],
    [{ t: 'flip', n: 1 }, { ...state, stats: { flips: 1 } }, { ...state, stats: { flips: 0 } }],
    [{ t: 'crate', n: 3 }, { ...state, stats: { crates: 3 } }, { ...state, stats: { crates: 2 } }],
    [{ t: 'treasure', n: 1 }, { ...state, stats: { treasure: 1 } }, { ...state, stats: { treasure: 0 } }],
    [{ t: 'luck', size: 2 }, { ...state, stats: { luck: [0, 0, 1, 0] } }, { ...state, stats: { luck: [1, 1, 0, 0] } }],
    [{ t: 'sp', n: 3 }, { ...state, squad: { sp: [{}, {}, {}] } }, { ...state, squad: { sp: [{}, {}] } }],
    [{ t: 'keep', pct: 0.5 }, { ...state, squad: { n: 50, peak: 100 } }, { ...state, squad: { n: 49, peak: 100 } }],
  ];
  for (const [q, yes, no] of cases) { assert.equal(Q.questDone(q, yes), true, q.t); assert.equal(Q.questDone(q, no), false, q.t); }
  assert.equal(Q.questDone({ t: 'unknown' }, state), false);
  assert.equal(Q.questDone({ t: 'safe', causes: ['shell'] }, { stats: { lostBy: { 'spit:shell': 1 } } }), false);
});

test('판 끝: 이긴 2회차 유료 판은 노트·알림·구조 +3·대장 인연 +2를 준다', () => {
  const d = S.defaults();
  d.maxL = 4;
  d.mates.fox = { lv: 1, star: 1, sig: 0, res: 0 };
  d.bond.fox = { p: 0, s: 1, t: -1, q: 0 };
  const beforePop = Town.townPopInfo(d).total;
  const news = [];
  const res = { mode: 'campaign', paid: true, won: true, cycle: 2, L: 2, prevStars: 0, lead: 'fox', s: { ...state, stats: { ...state.stats, flips: 2 } } };
  assert.equal(Q.judgeQuest(d, res, news), true);
  assert.deepEqual(d.quest, { 2: 1 });
  assert.deepEqual(news, [{ k: 'quest', L: 2 }]);
  assert.equal(d.bond.fox.p, 2);
  assert.equal(Town.townPopInfo(d).quest, 3);
  assert.equal(Town.townPopInfo(d).total, beforePop + 3);
  assert.equal(Q.notes(d), 1);
  const text = T.QUEST_TEXT[Q.QUESTS[2].t](Q.QUESTS[2]);
  assert.equal(V.newsText(news[0]), `의뢰 완료 — ${text} · 노트 +1 · 구조 +3명`);
  assert.equal(V.newsBand(news[0]), '의뢰 완료\n노트 +1 구조 +3');
  assert.equal(Q.questInfo(d, 2, 2).done, true);
  assert.deepEqual(Q.notesInfo(d).list[1], { L: 2, done: true });
  assert.deepEqual(Q.questInfo(d, 1, 2), { on: false });
});

test('판 끝: 1회차·패배·미정산·이미 이룸은 아무 보상도 주지 않는다', () => {
  for (const patch of [{ cycle: 1 }, { won: false }, { paid: false }]) {
    const d = S.defaults(); d.maxL = 4; d.mates.fox = { lv: 1, star: 1, sig: 0, res: 0 };
    const before = JSON.stringify([d.quest, d.bond]);
    assert.equal(Q.judgeQuest(d, { mode: 'campaign', paid: true, won: true, cycle: 2, L: 2, prevStars: 0, lead: 'fox', s: state, ...patch }), false);
    assert.equal(JSON.stringify([d.quest, d.bond]), before);
  }
  const d = S.defaults(); d.maxL = 4; d.mates.fox = { lv: 1, star: 1, sig: 0, res: 0 }; d.quest[2] = 1;
  assert.equal(Q.judgeQuest(d, { mode: 'campaign', paid: true, won: true, cycle: 2, L: 2, prevStars: 0, lead: 'fox', s: state }), false);
});

test('비상: 진행 중에는 게시판이 멈추고 그 경보를 연 판만 판정한다', () => {
  const d = S.defaults();
  d.maxL = 61; d.cycle = 2; d.cyc[2] = { maxL: 5, cur: 5, stars: {}, best: {}, fails: {} }; d.raid = { c: 2, done: {} };
  assert.deepEqual(G.raidDue(d), { c: 2, k: 1, L: 5 });
  const first = { mode: 'campaign', paid: true, won: true, cycle: 2, L: 4, prevStars: 0, lead: '', s: state };
  assert.equal(Q.boardShut(d, { ...first, L: 3 }), true);
  assert.equal(Q.boardShut(d, first), false);
  assert.equal(Q.boardShut(d, { ...first, prevStars: 1 }), true);
  assert.equal(Q.judgeQuest(d, first), true);
});

test('봇 표본: 동일 8시드 L2 의도 봇과 기존 L7 · L18 일반 봇 각각 승리·의뢰 완료', () => {
  const L=2, lv=C.prepareLevel(L,2), co=C.expectLoadout(L,2), goal=Q.QUESTS[L];
  const baseline=questLevel(L,8,'sloppy0.1');
  let wins=0,done=0;
  for(let i=0;i<8;i++){
    const seed=seedOf('sloppy0.1',L,i);
    const intent=questBot(makeBot('sloppy0.1',seed,{skill:true}),goal,{seed:C.hash('quest-intent',seed),window:30});
    const r=play(lv,intent,co,{keep:true});
    if(r.won){wins++;if(Q.questDone(goal,r.s))done++;}
  }
  assert.ok(baseline.wins > 0,'L2 일반 전투 승리');
  assert.ok(wins >= baseline.wins,'L2 의도적 목표가 승리를 막지 않는다');
  assert.ok(done > 0,'L2 새 목표의 실제 완료');
  for (const L of [7,18]) {
    const r=questLevel(L,8,'sloppy0.1');
    assert.ok(r.wins > 0,`L${L}: 이긴 판 없음`);
    assert.ok(r.done > 0,`L${L}: 이룬 판 없음`);
  }
});


test('8-E5 독립 확인된 10개 목표만 적용; 기존 실패 후보와 L1은 유지', () => {
  const expected = { 2: { t: 'flip', n: 2 }, 5: { t: 'flip', n: 2 }, 12: { t: 'flip', n: 2 }, 13: { t: 'safe', causes: ['drum'] }, 25: { t: 'safe', causes: ['slam'] }, 27: { t: 'kill', key: 'drum', n: 2 }, 30: { t: 'safe', causes: ['charge'] }, 38: { t: 'treasure', n: 1 }, 45: { t: 'treasure', n: 1 }, 55: { t: 'safe', causes: ['slam'] } };
  for (const [L, q] of Object.entries(expected)) assert.deepEqual(Q.QUESTS[L], q);
  assert.deepEqual(Q.QUESTS[1], { t: 'keep', pct: 0.5 });
  assert.deepEqual(Q.QUESTS[7], { t: 'keep', pct: 0.5 });
  assert.deepEqual(Q.QUESTS[36], { t: 'sp', n: 3 });
  assert.deepEqual(Q.QUESTS[46], { t: 'flip', n: 2 });
  assert.equal(T.QUEST_TEXT.treasure(Q.QUESTS[38]), '미로 끝 보물 상자 열기');
});

test('8-E5 옛 완료 의뢰·55노트·연구 선택·구조·인연·재정산 권리 보존', () => {
  const d = S.defaults(); d.maxL = 61; d.cycle = 2;
  d.cyc[2] = { maxL: 61, cur: 60, stars: {}, best: {}, fails: {} };
  d.quest = Object.fromEntries(Array.from({length:55},(_,i)=>[i+1,1]));
  d.lab = ['card4','crate','sp2','men','tier','coin'];
  const saved = n(d);
  assert.equal(Q.notes(saved),55);
  assert.deepEqual(saved.quest,d.quest);
  assert.equal(Lab.labOpen(saved),true);
  assert.deepEqual(Lab.labPicks(saved),d.lab);
  assert.ok(Lab.labInfo(saved).rows.every(r=>r.can));
  assert.equal(Town.townPopInfo(saved).quest,55 * 3);
  const before=JSON.stringify([saved.quest,saved.lab,saved.bond,saved.coins,saved.parts,Town.townPopInfo(saved)]);
  for (const L of [2,5,12,13,25,27,30,38,45,55]) {
    assert.equal(Q.questInfo(saved,2,L).done,true);
    assert.equal(Q.judgeQuest(saved,{mode:'campaign',paid:true,won:true,cycle:2,L,prevStars:0,lead:'fox',s:{...state,stats:{...state.stats,flips:2}}},[]),false);
  }
  assert.equal(JSON.stringify([saved.quest,saved.lab,saved.bond,saved.coins,saved.parts,Town.townPopInfo(saved)]),before);
  const short = n({...d,quest:Object.fromEntries(Array.from({length:54},(_,i)=>[i+1,1]))});
  assert.equal(Lab.labInfo(short).rows[5].can,false);
  assert.equal(Lab.labPicks(short)[5],'');
});
