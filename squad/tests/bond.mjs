/* node --test squad/tests/bond.mjs — 인연 · 광장 방문(STORY.md 10.2 · PLAN.md 6a-E2) */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../assets/roster.js';
import * as S from '../assets/store.js';
import * as T from '../assets/story.js';
import * as K from '../assets/chronicle.js';
import * as B from '../assets/bond.js';
import * as V from '../assets/village.js';
import * as Send from '../assets/send.js';
import * as Deco from '../assets/deco.js';
import { isAway, setLead, toggleSup, pityOf } from '../assets/mates.js';

const SRC = (f) => fs.readFileSync(new URL(`../assets/${f}`, import.meta.url), 'utf8');
const n = (o) => S.normalize(o);
const joinedSave = (maxL = 4, extra = {}) => n({ maxL, ...extra });
const cleanBond = () => ({ p: 0, s: 0, t: -1, q: 0 });

test('저장 모양: town 알림 · 새 칸은 옛 저장에도 맞추고 bond는 합류 동료만 둔다', () => {
  const fresh = n(S.defaults());
  assert.deepEqual(fresh.bond, {});
  assert.deepEqual(fresh.town, { day: 0, news: [], place: {}, buy: {}, found: {}, mig: 0, wait: 0, fest: -1, camp: -1 });

  const old = joinedSave(4);
  assert.deepEqual(old.bond.mungchi, { ...cleanBond(), s: 1 });
  assert.deepEqual(old.bond.fox, { ...cleanBond(), s: 1 });
  assert.deepEqual(old.town.news, []);

  const current = joinedSave(4, { bond: {} });
  assert.deepEqual(current.bond.mungchi, cleanBond());
  assert.deepEqual(current.bond.fox, cleanBond());
  assert.deepEqual(current.town.news, []);
  assert.deepEqual(n(current), n(n(current)));

  const news = Array.from({ length: 17 }, (_, i) => ({ k: 'k' + i, i }));
  const normalized = n({ ...S.defaults(), town: { day: 7, news } });
  assert.deepEqual(normalized.town.news, news.slice(-16));
  assert.equal(V.newsLeft(normalized), 16);
  assert.deepEqual(n({ ...S.defaults(), town: { day: 0, news: 'bad' } }).town.news, []);

  const bad = joinedSave(4, { bond: {
    mungchi: { p: -5, s: 9, t: 'x', q: -1, future: 'kept' },
    fox: { p: 12, s: 0, t: -1, q: 0 },
    bori: { p: 50, s: 5, t: 2, q: 4 },
    unknown: { p: 9, s: 2, t: 3, q: 1 },
  } });
  assert.deepEqual(bad.bond.mungchi, { p: 0, s: 5, t: -1, q: 0, future: 'kept' });
  assert.equal(bad.bond.fox.p, 12);
  assert.equal(Object.hasOwn(bad.bond, 'bori'), false);
  assert.equal(Object.hasOwn(bad.bond, 'unknown'), false);
});

test('단계: 40 · 120 · 240 · 400점에서 오르고 5단계가 끝이다', () => {
  const d = joinedSave(4, { bond: {} });
  const m = d.bond.mungchi;
  for (const [p, lv] of [[0, 1], [39, 1], [40, 2], [239, 3], [240, 4], [400, 5], [9999, 5]]) {
    m.p = p;
    assert.equal(B.bondLv(d, 'mungchi'), lv, `p=${p}`);
  }
  assert.equal(B.bondLv(d, 'nabi'), 0);
});

test('함께 출격: 대장 +2 · 지원 +1, 중복 지원과 미합류 동료는 제외한다', () => {
  const d = joinedSave(4, { bond: {} });
  V.onFinish(d, { paid: true, lead: 'mungchi', sup: ['fox', 'fox', 'nabi'] });
  assert.equal(d.bond.mungchi.p, 2);
  assert.equal(d.bond.fox.p, 1);
  assert.equal(Object.hasOwn(d.bond, 'nabi'), false);
  const before = JSON.stringify(d.bond);
  V.onFinish(d, { paid: false, lead: 'mungchi', sup: ['fox'] });
  assert.equal(JSON.stringify(d.bond), before);
});

test('단계 알림: 닫힌 대사 앞에서 멈추고 장면을 본 뒤 이어서 내며 반복 호출은 멱등이다', () => {
  const d = joinedSave(4, { bond: { mungchi: { p: 39, s: 1, t: -1, q: 0 }, fox: { p: 0, s: 1, t: -1, q: 0 } } });
  const out = V.onFinish(d, { paid: true, lead: 'mungchi', sup: [] });
  assert.deepEqual(out.news, [{ k: 'bond', id: 'mungchi', lv: 2 }]);
  assert.equal(d.bond.mungchi.s, 2);

  d.bond.mungchi.p = 400;
  let news = [];
  assert.equal(B.syncBond(d, news), true);
  assert.deepEqual(news, [{ k: 'bond', id: 'mungchi', lv: 3 }]);
  assert.equal(d.bond.mungchi.s, 3);
  K.markSeen(d, 'confession');
  news = [];
  assert.equal(B.syncBond(d, news), true);
  assert.deepEqual(news, [
    { k: 'bond', id: 'mungchi', lv: 4 },
    { k: 'bond', id: 'mungchi', lv: 5 },
  ]);
  assert.equal(d.bond.mungchi.s, 5);
  news = [];
  assert.equal(B.syncBond(d, news), false);
  assert.deepEqual(news, []);
});

test('광장: L2 뒤에 열리고 방문자는 날짜에 따라 결정되며 자리가 있다', () => {
  const closed = joinedSave(2, { bond: {} });
  assert.deepEqual(B.plazaInfo(closed), { open: false, day: 0, who: [] });

  const two = joinedSave(4, { bond: {} });
  assert.equal(B.plazaInfo(two).open, true);
  assert.equal(B.plazaInfo(two).who.length, 1);
  const many = joinedSave(15, { bond: {} });
  const first = B.plazaInfo(many);
  assert.equal(first.who.length, 2);
  assert.notEqual(first.who[0].id, first.who[1].id);
  assert.deepEqual(B.plazaInfo(many), first);
  for (const visitor of first.who) {
    assert.ok(T.PLAZA_SPOTS.includes(visitor.spot));
    assert.ok(T.PLAZA_LINES[visitor.id].some((line) => line.text === visitor.line));
  }
  const ids = new Set();
  for (let day = 0; day < 40; day++) {
    many.town.day = day;
    for (const who of B.plazaInfo(many).who) ids.add(who.id);
  }
  assert.ok(ids.size > 1, '방문자가 한 동료로만 고정되지 않는다');
});

test('광장 누르기: 하루 한 번만 점수를 얻고 다음 날 다시 누를 수 있다', () => {
  const d = joinedSave(4, { bond: {} });
  const id = B.plazaInfo(d).who[0].id;
  const before = d.bond[id].p;
  const tapped = B.tapPlaza(d, id);
  assert.equal(tapped.ok, true);
  assert.equal(d.bond[id].p, before + 2);
  assert.equal(B.plazaInfo(d).who.find((x) => x.id === id).tapped, true);
  assert.deepEqual(B.tapPlaza(d, id), { ok: false, why: '오늘은 벌써 이야기했어요' });
  const absent = R.MATE_IDS.find((mate) => !B.plazaInfo(d).who.some((x) => x.id === mate));
  const unchanged = JSON.stringify(d.bond);
  assert.equal(B.tapPlaza(d, absent).ok, false);
  assert.equal(JSON.stringify(d.bond), unchanged);

  let nextId = '';
  for (let day = 1; day < 100 && !nextId; day++) {
    d.town.day = day;
    nextId = B.plazaInfo(d).who.find((x) => x.id === id)?.id || '';
  }
  assert.equal(nextId, id, '테스트 기간 안에 다음 방문 날을 찾는다');
  assert.equal(B.tapPlaza(d, id).ok, true);
});

test('광장 대사 조건: 짤랑이가 합류하기 전에는 뭉치의 짝 대사가 나오지 않는다', () => {
  const d = joinedSave(53, { bond: {} });
  for (let day = 0; day < 60; day++) {
    d.town.day = day;
    const who = B.plazaInfo(d).who.find((x) => x.id === 'mungchi');
    if (who) assert.ok(!T.PLAZA_LINES.mungchi.some((line) => line.mate === 'puppy' && line.text === who.line));
  }
});

test('글: 동료 아홉의 단계 · 광장 대사 조건이 유효하고 화면 문구가 이름과 단계를 쓴다', () => {
  const sceneIds = new Set(T.SCENES.map((scene) => scene.id));
  for (const id of R.MATE_IDS) {
    assert.equal(T.BOND_LINES[id].length, 5, id);
    assert.ok(T.PLAZA_LINES[id].length >= 3, id);
    for (const line of [...T.BOND_LINES[id], ...T.PLAZA_LINES[id]]) {
      if (line.need) assert.ok(sceneIds.has(line.need), `${id} need=${line.need}`);
      if (line.mate) assert.ok(R.MATES[line.mate], `${id} mate=${line.mate}`);
    }
  }
  const text = B.newsText({ k: 'bond', id: 'bori', lv: 2 });
  assert.match(text, /보리/);
  assert.match(text, /믿는 동료/);
  assert.equal(B.newsText({ k: 'unknown' }), '');
});

test('연결: main.js가 마을 흐름을 부르고 새 모듈을 내보낸다', () => {
  const main = SRC('main.js');
  // AR-I-A01: main no longer calls the village writers. Boot = app.boot (M05 boot-village), sortie day = run.launch
  // (M05 advance-day), campaign/endless finish = settlement M05 steps, news = N03 ack-news.
  const cmds = SRC('app/commands.js'), settle = SRC('domain/settlement.js');
  assert.match(main, /type: 'app\.boot'/);
  assert.match(cmds, /tx\.run\('M05',\{type:'boot-village'\}/);
  assert.match(main, /type:'run\.launch'/);
  assert.match(cmds, /tx\.run\('M05',\{type:'advance-day'/);
  assert.match(settle, /type:'campaign-finished'/);
  assert.match(settle, /type:'endless-finished'/);
  assert.match(main, /brActions\.confirmNews\(head\.token\)/);
  assert.match(main, /type: 'ack-news'/);
  assert.doesNotMatch(main, /\bon(Boot|Begin|Finish|Endless)\(data/, 'no direct village writer left in main');
  assert.match(main, /village: \{ plaza:/);
  assert.equal(typeof V.onBoot, 'function');
});

test('파견 저장 모양: 빈 저장 · 옛 저장 · 중복 · 범위 · 모르는 동료 · 셋 제한', () => {
  const fresh = n(S.defaults());
  assert.deepEqual(fresh.send, []);
  assert.equal(fresh.town.camp, -1);
  const old = n({ maxL: 4, town: { day: 8 } });
  assert.equal(old.town.day, 8);
  assert.deepEqual(old.send, []);
  const d = n({ ...S.defaults(), maxL: 61, send: [
    { id: 'fox', to: 9, back: -1, at: -2, future: 'kept' },
    { id: 'fox', to: 1, back: 2, at: 1 },
    { id: 'mungchi', to: 0, back: 3, at: 1 },
    { id: 'bori', to: 2, back: 4, at: 1 },
    { id: 'nabi', to: 3, back: 5, at: 1 },
    { id: 'unknown', to: 2, back: 3, at: 1 },
    null,
  ] });
  assert.equal(d.send.length, 3);
  assert.deepEqual(d.send[0], { id: 'fox', to: 5, back: 0, at: 0, future: 'kept' });
  assert.deepEqual(n(d), d);
});

test('모닥불 첫 주기: L10 정산 때 기준일을 잡고 day 4/5 경계에서 열린다', () => {
  const d = joinedSave(10, { town: { day: 0, camp: -1 }, bond: {} });
  V.onBoot(d);
  assert.equal(B.campInfo(d).open, false);
  assert.equal(d.town.camp, -1, '해금 전에는 첫 기준일을 잡지 않는다');
  d.maxL = 11;
  V.onFinish(d, { paid: true, mode: 'campaign', lead: '', sup: [] });
  assert.equal(d.town.camp, 0, 'L10 해금 정산 날짜가 첫 기준일이다');
  d.town.day = 4;
  assert.equal(B.campInfo(d).due, false);
  assert.equal(B.campInfo(d).left, 1);
  d.town.day = 5;
  const first = B.campInfo(d);
  assert.equal(first.open, true);
  assert.equal(first.due, true);
  assert.equal(first.q, T.CAMP_LINES[first.id][0].q);
  assert.deepEqual(first.a, T.CAMP_LINES[first.id][0].a.map((x) => x[0]));
  const answer = B.answerCamp(d, 0);
  assert.equal(answer.ok, true);
  assert.equal(d.bond[first.id].q, 1);
  assert.equal(d.town.camp, 5);
  assert.equal(B.campInfo(d).due, false);
  assert.equal(B.campInfo(d).left, 5);
  d.town.day = 9;
  assert.equal(B.campInfo(d).due, false);
  assert.equal(B.campInfo(d).left, 1);
  d.town.day = 10;
  const next = B.campInfo(d);
  assert.equal(next.due, true);
  assert.notEqual(next.id, first.id, '다른 동료의 첫 질문을 먼저 듣는다');
});

test('모닥불 해금 직후와 열린 옛 저장: 현재 날짜부터 5회 출격을 센다', () => {
  const unlock = joinedSave(10, { town: { day: 10, camp: -1 }, bond: {} });
  V.onBoot(unlock);
  assert.equal(unlock.town.camp, -1, '해금 전에는 기준일이 없다');
  unlock.maxL = 11;
  V.onFinish(unlock, { paid: true, mode: 'campaign', lead: '', sup: [] });
  assert.equal(unlock.town.camp, 10);
  assert.equal(B.campInfo(unlock).due, false, 'L10을 막 깬 직후에는 뜨지 않는다');
  assert.equal(B.campInfo(unlock).left, 5);
  unlock.town.day = 14;
  assert.equal(B.campInfo(unlock).due, false);
  unlock.town.day = 15;
  assert.equal(B.campInfo(unlock).due, true);

  const old = joinedSave(11, { town: { day: 10, camp: -1 }, bond: {} });
  V.onBoot(old);
  assert.equal(old.town.camp, 10, '이미 열린 저장은 부팅 날짜부터 첫 주기를 센다');
  assert.equal(B.campInfo(old).due, false);
  old.town.day = 15;
  assert.equal(B.campInfo(old).due, true);
});

test('모닥불 점수: 큰 답 +8 · 작은 답 +4 · 잘못된 차례는 그대로', () => {
  const big = joinedSave(11, { town: { day: 5, camp: 0 }, bond: {} });
  let info = B.campInfo(big), line = T.CAMP_LINES[info.id][0], before = big.bond[info.id].p;
  const a = B.answerCamp(big, line.big);
  assert.equal(a.big, true);
  assert.equal(big.bond[info.id].p, before + 8);
  const small = joinedSave(11, { town: { day: 5, camp: 0 }, bond: {} });
  info = B.campInfo(small); line = T.CAMP_LINES[info.id][0]; before = small.bond[info.id].p;
  const b = B.answerCamp(small, 1 - line.big);
  assert.equal(b.big, false);
  assert.equal(small.bond[info.id].p, before + 4);
  const invalid = joinedSave(11, { town: { day: 5, camp: 0 }, bond: {} });
  const beforeInvalid = JSON.stringify(invalid);
  assert.deepEqual(B.answerCamp(invalid, 2), { ok: false, why: '' });
  assert.equal(JSON.stringify(invalid), beforeInvalid);
});

test('그늘 질문: 본 장면 전에는 후보에서 빠지고 본 뒤 나타난다', () => {
  const d = joinedSave(11, { town: { day: 5, camp: -1 }, bond: {} });
  for (const id of Object.keys(d.bond)) d.bond[id].q = 3;
  d.bond.mungchi.q = 2;
  assert.equal(B.campWho(d), '');
  K.markSeen(d, 'confession');
  assert.equal(B.campWho(d), 'mungchi');
  d.bond.fox.q = 2;
  assert.equal(B.campWho(d), 'fox', '모루의 셋째 질문은 장면 조건 없이 열린다');
});

test('인연 보상: 알린 단계 s로 짝 · 승리 · 외침을 열고 점수만으로 열지 않는다', () => {
  const d = joinedSave(61, { bond: {} });
  d.bond.mungchi.s = 3; d.bond.puppy.s = 3;
  assert.deepEqual(B.pairLine(d, ['mungchi', 'puppy', 'fox']), T.PAIR_LINES[0]);
  d.bond.puppy.s = 2;
  assert.equal(B.pairLine(d, ['mungchi', 'puppy']), null);
  d.bond.mungchi.p = 100; d.bond.mungchi.s = 3;
  assert.equal(B.winLine(d, 'mungchi'), '');
  assert.deepEqual(B.bondInfo(d, 'mungchi').perks, { deco: 'mate_mungchi', pair: true, win: false, shout: false });
  d.bond.mungchi.s = 4;
  assert.equal(B.winLine(d, 'mungchi'), T.WIN_LINES.mungchi);
  d.bond.mungchi.s = 5;
  assert.equal(B.shoutOf(d, 'mungchi'), T.SHOUT_LINES.mungchi);
});

test('방어전 대장 인연: 이긴 대장만 +2를 받고 패배와 미합류는 그대로', () => {
  const d = joinedSave(4, { bond: {} });
  V.onRaid(d, { won: true, lead: 'mungchi' });
  assert.equal(d.bond.mungchi.p, 2);
  const before = JSON.stringify(d.bond);
  V.onRaid(d, { won: false, lead: 'mungchi' });
  V.onRaid(d, { won: true, lead: 'not_joined' });
  assert.equal(JSON.stringify(d.bond), before);
});

test('파견 열림과 막힘: 2회차 2장 · 새벽 땅 · 덱 · 중복 · 자리 · 무전탑 추가 칸', () => {
  const shut = joinedSave(116, { cyc: { 2: { maxL: 28 } }, endless: { best: 0 }, bond: {} });
  assert.equal(Send.sendInfo(shut).open, false);
  assert.equal(Send.dispatch(shut, 'fox', 0).why, '2장 레벨 28을 이기면 열려요');
  const d = joinedSave(116, { cyc: { 2: { maxL: 29 } }, endless: { best: 0 }, bond: {} });
  assert.equal(Send.sendInfo(d).why, '원정에서 빛을 되찾은 땅이 없어요');
  d.endless.best = 1;
  const lead = d.deck.lead, before = JSON.stringify(d);
  assert.equal(Send.dispatch(d, lead, 0).why, '덱에 있는 동료는 보낼 수 없어요');
  assert.equal(JSON.stringify(d), before);
  assert.equal(Send.dispatch(d, 'fox', 0).ok, true);
  const already = JSON.stringify(d);
  assert.equal(Send.dispatch(d, 'fox', 0).why, '벌써 나가 있어요');
  assert.equal(JSON.stringify(d), already);
  d.send.push({ id: 'bori', to: 0, back: 3, at: 0 });
  const freeMate = R.MATE_IDS.find((id) => id !== d.deck.lead && !d.deck.sup.includes(id) && !d.send.some((x) => x.id === id));
  assert.equal(Send.dispatch(d, freeMate, 0).why, '파견 칸이 다 찼어요');
  d.town.place.radio = ['shop_bench', 'shop_flower', 'shop_fence'];
  assert.equal(Send.slotsOf(d), 3);
  assert.equal(Send.sendInfo(d).slots, 3);
});

test('덱 막기: 나간 동료는 대장 · 지원에 못 넣고, 지원에서 빼기는 된다', () => {
  const d = joinedSave(61, { bond: {} });
  d.send = [{ id: 'fox', to: 0, back: 3, at: 0 }];
  assert.equal(isAway(d, 'fox'), true);
  assert.equal(setLead(d, 'fox'), false);
  assert.equal(toggleSup(d, 'fox', 3), false);
  d.deck.sup.push('fox');
  assert.equal(toggleSup(d, 'fox', 3), true);
  assert.equal(d.deck.sup.includes('fox'), false);
  d.send = [];
  assert.equal(toggleSup(d, 'fox', 3), true);
  assert.equal(d.deck.sup.includes('fox'), true);
});

test('돌아오기: 3일째 보상은 고정되고 찾은 꾸미기를 같은 날 알린다', () => {
  let at = 0;
  while (at < 10000 && !(Send.roll('fox', 0, at, 'parts') < 0.3 && Send.roll('fox', 0, at, 'deco') < 0.2)) at++;
  assert.ok(at < 10000, '표본에서 두 보상이 함께 나오는 날을 찾는다');
  const make = () => {
    const d = joinedSave(61, { cyc: { 2: { maxL: 21 } }, endless: { best: 1 }, bond: {} });
    Deco.syncDeco(d, []);
    d.town.day = 2;
    d.send = [{ id: 'fox', to: 0, back: 3, at }];
    return d;
  };
  const early = make();
  V.onBegin(early, null);
  assert.equal(early.send.length, 1);
  const a = make(), b = structuredClone(a);
  a.town.day = 3; b.town.day = 3;
  const outA = V.onBegin(a, null), outB = V.onBegin(b, null);
  assert.deepEqual(a, b);
  assert.equal(a.send.length, 0);
  assert.equal(a.coins, 300);
  assert.equal(a.mates.fox.sig, 2);
  assert.equal(a.parts, 5);
  assert.equal(a.town.found.desert_s1, 1);
  assert.ok(outA.news.some((x) => x.k === 'send'));
  assert.ok(outA.news.some((x) => x.k === 'deco' && x.id === 'desert_s1'));
  assert.deepEqual(outA.news, outB.news);
});

test('확률 표: 각 바퀴 설정과 600회 부품 굴림이 확률 범위에 든다', () => {
  const d = joinedSave(61, { cyc: { 2: { maxL: 21 } }, endless: { best: 8 }, bond: {} });
  const rows = Send.sendInfo(d).lands;
  assert.ok(rows.length > 0);
  for (const land of rows) {
    assert.equal(land.parts, Send.SEND.pParts[land.loops - 1]);
    assert.equal(land.deco, Send.SEND.pDeco[land.loops - 1]);
  }
  const land = rows[0], N = 600;
  let got = 0;
  for (let at = 0; at < N; at++) if (Send.roll('fox', land.to, at, 'parts') < land.parts) got++;
  assert.ok(Math.abs(got / N - land.parts) <= 0.06, `p=${land.parts}, got=${got / N}`);
});

test('연결: main.js는 복구 의뢰가 아닌 방어전 정산 뒤 onRaid를 부른다', () => {
  const main = SRC('main.js');
  assert.match(main, /onRaid\(data, \{/);
  assert.match(main, /if \(!\(s\.raid && s\.raid\.fix\)\)/);
  assert.match(main, /sendInfo, dispatch/);
  assert.match(main, /bonusCoins, tapPlaza, answerCamp } from '\.\/village\.js'/);
  assert.doesNotMatch(main, /tapPlaza, answerCamp[^\n]*from '\.\/bond\.js'/);
});

test('읽기 함수: 인연 칸이 비어 있어도 저장을 만들거나 바꾸지 않는다', () => {
  const d = joinedSave(61, { bond: {} });
  d.bond = {};
  const before = JSON.stringify(d);
  Deco.decoInfo(d);
  Deco.joyInfo(d);
  Send.sendInfo(d);
  B.plazaInfo(d);
  B.campInfo(d);
  B.bondInfo(d, 'mungchi');
  B.pairLine(d, ['mungchi', 'bori']);
  V.bonusCoins(d, 100);
  assert.deepEqual(B.peekBond(d, 'mungchi'), cleanBond());
  assert.equal(B.peekBond(d, 'not_joined'), null);
  assert.equal(JSON.stringify(d), before);
});

test('단계 이름과 보상: 점수는 찼지만 장면 전이면 알린 단계에서 기다린다', () => {
  const d = joinedSave(61, { bond: {} });
  d.mates.nabi = { lv: 1, star: 1, sig: 0, res: 0 };
  d.bond.nabi = cleanBond();
  const index = T.BOND_LINES.nabi.findIndex((line) => line.need);
  assert.ok(index >= 0, '나비에게 장면 조건이 있는 단계가 있다');
  const blocked = T.BOND_LINES.nabi[index];
  d.bond.nabi.p = 400;
  d.bond.nabi.s = index;
  assert.equal(B.bondLv(d, 'nabi'), 5);
  B.syncBond(d, []);
  let info = B.bondInfo(d, 'nabi');
  assert.equal(info.lv, index);
  assert.equal(info.ready, true);
  assert.equal(info.wait, blocked.need);
  assert.equal(info.perks.win, false);
  assert.equal(info.lines.length, info.lv);

  K.markSeen(d, blocked.need);
  B.syncBond(d, []);
  info = B.bondInfo(d, 'nabi');
  assert.ok(info.lv > index);
  assert.equal(info.ready, false);
});

test('광장 뒤 바로 알림: 실제 오른 점수와 꾸미기 보너스를 돌려준다', () => {
  const d = joinedSave(4, { bond: {} });
  for (const mate of Object.values(d.bond)) mate.s = 1;
  d.town.place.lodge = ['shop_bench', 'shop_flower'];
  const id = B.plazaInfo(d).who[0].id;
  d.bond[id].p = B.BOND.need[1] - B.BOND.plaza - 1;
  const r = V.tapPlaza(d, id);
  assert.equal(r.ok, true);
  assert.equal(r.gain, B.BOND.plaza + 1);
  assert.ok(r.news.some((x) => x.k === 'bond' && x.id === id));
  assert.ok(d.town.news.some((x) => x.k === 'bond' && x.id === id));
  const points = d.bond[id].p;
  assert.equal(V.tapPlaza(d, id).ok, false);
  assert.equal(d.bond[id].p, points);
});

test('모닥불 뒤 바로 알림: 큰 답과 작은 답의 실제 오른 점수를 돌려준다', () => {
  for (const big of [true, false]) {
    const d = joinedSave(11, { town: { day: 5, camp: 0 }, bond: {} });
    for (const mate of Object.values(d.bond)) mate.s = 1;
    const info = B.campInfo(d), line = T.CAMP_LINES[info.id][0];
    const gain = B.BOND.camp[big ? 1 : 0];
    d.bond[info.id].p = B.BOND.need[1] - gain;
    const answer = big ? line.big : 1 - line.big;
    const r = V.answerCamp(d, answer);
    assert.equal(r.ok, true);
    assert.equal(r.big, big);
    assert.equal(r.gain, gain);
    assert.ok(r.news.some((x) => x.k === 'bond' && x.id === info.id));
    assert.ok(d.town.news.some((x) => x.k === 'bond' && x.id === info.id));
  }
});

test('출격 시작: 인연 단계 알림이 동료 꾸미기 알림보다 먼저 쌓인다', () => {
  const d = joinedSave(11, { town: { day: 5, camp: 0 }, bond: {} });
  for (const mate of Object.values(d.bond)) mate.s = 1;
  Deco.syncDeco(d, []);
  const info = B.campInfo(d), line = T.CAMP_LINES[info.id][0];
  d.bond[info.id].p = B.BOND.need[1] - B.BOND.camp[1];
  B.answerCamp(d, line.big);
  const out = V.onBegin(d, null);
  const bondAt = out.news.findIndex((x) => x.k === 'bond' && x.id === info.id);
  const decoAt = out.news.findIndex((x) => x.k === 'deco' && x.id === `mate_${info.id}`);
  assert.ok(bondAt >= 0);
  assert.ok(decoAt >= 0);
  assert.ok(bondAt < decoAt);
});

test('방어전 뒤: 대장이 없어도 꾸미기와 기다린 이주민을 맞춘다', () => {
  const d = joinedSave(4, { town: { wait: 2 }, bond: {} });
  V.onRaid(d, { won: true, lead: '' });
  assert.equal(d.town.wait, 0);
  assert.equal(d.town.mig, 2);
});

test('잠긴 건물: radio · guard · fort 칸을 막되 이미 놓은 꾸미기는 보존한다', () => {
  const d = joinedSave(10, { town: { place: { radio: ['shop_bench', 'shop_flower'] } }, bond: {} });
  assert.equal(Deco.slotsOf(d, 'radio'), 0);
  assert.deepEqual(Deco.place(d, 'radio', 'shop_bench'), { ok: false, why: '아직 열리지 않은 건물이에요' });
  assert.equal(pityOf(d), R.CALL.pity);
  assert.equal(Deco.slotsOf(d, 'guard'), 0);
  assert.equal(Deco.slotsOf(d, 'fort'), 0);
  assert.deepEqual(n(d).town.place.radio, ['shop_bench', 'shop_flower']);
});

test('장 끝 띠: 2장에 파견, 3장에 연구소가 보인다', () => {
  assert.ok(K.bandOf({ n: 2 }).items.some((item) => item.id === 'send'));
  assert.ok(K.bandOf({ n: 3 }).items.some((item) => item.id === 'lab'));
});

test('건물 점: 놓을 꾸미기와 칸, 아직 읽지 않은 파견 귀환을 알린다', () => {
  const d = joinedSave(11, { bond: {} });
  assert.equal(Deco.decoDot(d), true);
  const owned = Deco.decoOwned(d);
  d.town.place.plaza = Object.entries(owned).flatMap(([id, count]) => Array.from({ length: count }, () => id));
  assert.equal(Deco.decoDot(d), false);
  d.town.news = [{ k: 'send', id: 'fox' }];
  assert.equal(Send.sendDot(d), true);
});


// BR6: sidecar identity preserves the original FIFO payload and old consumer.
import * as BR from '../assets/br.js';
import { appendNews, newsHead } from '../assets/brstate.js';
test('BR6 FIFO 16, duplicate payload distinct, legacy normalize, later/failed move/stale head',()=>{
  const d=n(S.defaults());
  appendNews(d.town,Array.from({length:20},()=>({k:'mig',n:1})));
  assert.equal(V.newsLeft(d),16);
  const head=newsHead(d);
  assert.equal(newsHead(n(d)).token,head.token);
  const prior=JSON.stringify(d);
  assert.equal(BR.newsAction(d).destination,null);
  assert.equal(BR.acknowledgeNews(d,head.token,{kind:'later'}).changed,false);
  assert.equal(BR.acknowledgeNews(d,head.token,{kind:'move',opened:false,destination:'town',targetId:null}).ok,false);
  assert.equal(JSON.stringify(d),prior);
  assert.equal(BR.acknowledgeNews(d,head.token).changed,true);
  assert.notEqual(newsHead(d).token,head.token);
  assert.equal(BR.acknowledgeNews(d,head.token).ok,false);
  assert.equal(V.newsLeft(d),15);
  V.townNews(d,15);appendNews(d.town,[{k:'mig',n:1}]);
  assert.notEqual(newsHead(d).token,head.token);
  const old=n({...S.defaults(),town:{day:0,news:[{k:'unknown'},{k:'joy',lv:2}]}});
  assert.equal(BR.newsAction(old).kind,'unknown');
  assert.equal(BR.acknowledgeNews(old,newsHead(old).token).ok,true);
  const joy=BR.newsAction(old);assert.equal(joy.destination,'town');
  assert.equal(BR.acknowledgeNews(old,joy.token,{kind:'move',opened:true,destination:'lab',targetId:null}).ok,false);
  assert.equal(BR.acknowledgeNews(old,joy.token,{kind:'move',opened:true,destination:'town',targetId:null}).ok,true);
  assert.equal(V.newsLeft(old),0);
});
test('BR6 all kinds route to existing destinations with current lock/ownership/away gates; no reward effects',()=>{
  const d=n({...S.defaults(),maxL:61,cyc:{2:{maxL:32}},raid:{c:2,done:{30:'direct'}},quest:{1:1},bond:{fox:{p:0,s:1,q:0,t:-1}},town:{day:20,found:{desert_base:1}}});
  const action=(payload)=>{
    V.townNews(d,16);appendNews(d.town,[payload]);
    const before=JSON.stringify(d),desc=BR.newsAction(d);
    assert.equal(JSON.stringify(d),before);
    assert.ok(desc.destination===null||BR.DESTINATIONS.includes(desc.destination));
    return desc;
  };
  assert.equal(action({k:'bond',id:'fox',lv:1}).destination,'mate');
  assert.equal(action({k:'bond',id:'missing',lv:1}).destination,null);
  assert.equal(action({k:'quest',L:1}).destination,'quests');
  d.fort={...(d.fort||{}),scar:['quests']};
  assert.equal(action({k:'quest',L:1}).destination,'town');
  d.fort.scar=[];
  delete d.raid.done[30];
  assert.equal(action({k:'quest',L:1}).reason,'alarm');
  d.raid.done[30]='direct';
  assert.equal(action({k:'quest',L:999}).destination,null);
  assert.equal(action({k:'send',id:'fox',to:0}).destination,'radio');
  d.send=[{id:'fox',to:0,back:30}];
  assert.equal(action({k:'send',id:'fox',to:0}).destination,'mate');
  assert.equal(BR.lifeSnapshot(d).mates.find(x=>x.id==='fox').present,false);
  d.send=[];
  assert.equal(action({k:'lab',coin:1}).destination,'lab');
  assert.equal(action({k:'deco',id:'desert_base'}).destination,'deco');
  assert.equal(action({k:'deco',id:'missing'}).destination,null);
  assert.equal(action({k:'joy',lv:2}).destination,'town');
  assert.equal(action({k:'mig',n:2}).destination,null);
  assert.equal(action({k:'fest',parts:10}).destination,null);
  const snapshot=JSON.stringify({coins:d.coins,parts:d.parts,mates:d.mates,bond:d.bond,quest:d.quest,townDay:d.town.day});
  BR.acknowledgeNews(d,newsHead(d).token);
  assert.equal(JSON.stringify({coins:d.coins,parts:d.parts,mates:d.mates,bond:d.bond,quest:d.quest,townDay:d.town.day}),snapshot);
  const early=n({...S.defaults(),maxL:4});
  appendNews(early.town,[{k:'lab',coin:1}]);
  assert.equal(BR.newsAction(early).destination,'town');
  assert.equal(BR.alarmAction(early),null);
});
test('BR5/7 bond episode is optional, read-only, guarded and mutually exclusive',()=>{
  const d=n({...S.defaults(),maxL:4,bond:{fox:{p:30,s:3,q:0,t:-1}}});
  const before=JSON.stringify(d);
  const example={gate:{mate:'mungchi'},lines:[{who:'fox',text:'test only'},{who:'narr',text:'test only'}],compactFallback:[{who:'fox',text:'compact only'}]};
  assert.equal(BR.bondEpisode(d,'fox',1,example).kind,'expanded');
  assert.equal(BR.bondEpisode(d,'fox',1,{...example,gate:{mate:'puppy'}}).kind,'original');
  assert.equal(BR.bondEpisode(d,'fox',4,example),null);
  assert.equal(BR.storyGuard(d,{need:'ending2'}),false);
  assert.equal(JSON.stringify(d),before);
});
