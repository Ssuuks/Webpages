/* node --test squad/tests/mates.mjs — 동료 통합 · 호출 · 원정 신호 · 공명(PLAN.md 단계 3, STORY.md 4 · 5 · 8.3) */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from './archived-pre-e07/core.js';
import * as R from '../assets/roster.js';
import * as S from '../assets/store.js';
import * as M from '../assets/mates.js';
import { MATE_LINES } from '../assets/story.js';
import { makeBot } from './bots.mjs';

/* 1회차를 끝낸 옛 저장(단계 3 전 모양): 영웅 셋 · 펫 · 알 */
function oldSave(extra = {}) {
  const d = { maxL: 61, cur: 60, stars: {}, heroes: { sel: 'nabi', lv: { mungchi: 5, bori: 3, nabi: 2 } }, heroX: { mungchi: 2 },
    pets: { own: { fox: { lv: 7, sh: 4 }, penguin: { lv: 1, sh: 0 }, newt: { lv: 10, sh: 30 } }, team: ['fox', 'newt'], sel: 'fox', slots: 2, eggs: 3, pity: 2, got: 1 }, ...extra };
  for (let L = 1; L <= 60; L++) d.stars[L] = 2;
  return d;
}
const same = (a, b) => { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'updated') assert.deepEqual(a[k], b[k], k); };

test('데이터: 동료 아홉(id 그대로) · 성 신호 5 · 9 · 13 · 17 · 공명 값 10 + 2n · 호출 값 · 지원 칸은 펫 자리 그대로', () => {
  assert.deepEqual(R.MATE_IDS, ['mungchi', 'fox', 'bori', 'penguin', 'nabi', 'cat', 'sprite', 'newt', 'puppy']);
  for (const id of R.HERO_IDS) assert.ok(R.MATES[id].lead, id);
  for (const id of R.PET_IDS) assert.ok(R.MATES[id].sup, id);
  assert.deepEqual(R.STAR_SIG, [5, 9, 13, 17]);
  assert.equal(R.STAR_SIG.reduce((a, b) => a + b, 0), 44);
  assert.equal(R.resCost(0), 10);
  let n = 0; for (let i = 0; i < 10; i++) n += R.resCost(i);
  assert.equal(n, 190);   // 공명 10까지 190(STORY.md 4.5)
  assert.deepEqual([R.CALL.parts, R.CALL.sig, R.CALL.pity, R.CALL.pick], [10, 3, 10, 5]);
  assert.deepEqual(R.PET_SLOTS, [0, 3000, 8000]);
  for (let s = 1; s <= 5; s++) assert.equal(R.starPetLv(s), 2 * s);
  for (const id of R.MATE_IDS) assert.ok(MATE_LINES[id] && MATE_LINES[id].call && MATE_LINES[id].star5, id);
});

test('옮기기: 영웅 레벨 그대로 · 1성, 펫 Lv7 → 4성 · 조각 → 신호, 알 → 부품, 고른 것 → 덱, 5성은 공명 0', () => {
  const d = S.normalize(oldSave());
  assert.equal(d.mates.mungchi.lv, 7);   // Lv5 + heroX 2
  assert.equal(S.heroLvOf(d, 'mungchi'), 7);
  assert.deepEqual(d.mates.bori, { lv: 3, star: 1, sig: 0, res: 0 });
  assert.deepEqual(d.mates.fox, { lv: 1, star: 4, sig: 4, res: 0 });
  assert.equal(d.mates.penguin.star, 1);
  assert.deepEqual(d.mates.newt, { lv: 1, star: 5, sig: 30, res: 0 });
  assert.equal(d.parts, 30);
  assert.deepEqual(d.deck, { lead: 'nabi', sup: ['fox', 'newt'] });
  // 안 가진 펫이라도 합류 레벨을 지난 동료는 Lv1 · 1성
  for (const id of ['cat', 'sprite', 'puppy']) assert.deepEqual(d.mates[id], { lv: 1, star: 1, sig: 0, res: 0 }, id);
  // 옛 칸은 지우지 않는다
  assert.equal(d.pets.own.fox.lv, 7);
  assert.equal(d.pets.eggs, 3);
  assert.equal(d.heroes.lv.mungchi, 5);
});

test('옮기기는 멱등(두 번 열어도 같다) · 세기가 줄지 않는다(지원 Lv ≥ 옛 펫 Lv, 대장 Lv 그대로)', () => {
  const o = oldSave();
  const a = S.normalize(o);
  const b = S.normalize(JSON.parse(JSON.stringify(a)));
  same(a, b);
  assert.equal(b.parts, 30);   // 알을 다시 옮기지 않는다
  for (const [id, p] of Object.entries(o.pets.own)) assert.ok(M.supLv(b, id) >= p.lv, id);
  for (const id of R.HERO_IDS) assert.equal(S.heroLvOf(b, id), S.heroLvOf(S.normalize({ ...o, mates: undefined }), id));
  // 옛 탭이 그 뒤 영웅 레벨 · 펫 레벨을 올려도 받는다(줄지 않는다)
  const c = JSON.parse(JSON.stringify(b));
  c.heroes.lv.bori = 5; c.pets.own.penguin.lv = 6;
  const e = S.normalize(c);
  assert.equal(S.heroLvOf(e, 'bori'), 5);
  assert.equal(e.mates.penguin.star, 3);
});

test('새 저장 · 1회차 진행: 합류 조건대로(뭉치 L2 · 모루 L3 · 보리 L8 · 방울 L14 · 나비 별 30 …), 지원 칸은 엔딩 전 0', () => {
  const d = S.normalize({ maxL: 9, stars: { 1: 3, 2: 3, 3: 3 } });
  assert.deepEqual(Object.keys(d.mates), ['mungchi', 'fox', 'bori']);
  assert.equal(d.deck.lead, 'mungchi');
  assert.deepEqual(d.deck.sup, []);
  const e = S.normalize({ maxL: 54, stars: Object.fromEntries(Array.from({ length: 53 }, (_, i) => [i + 1, 1])) });
  assert.deepEqual(Object.keys(e.mates), R.MATE_IDS);
  assert.deepEqual(S.normalize(S.defaults()).mates, {});
});

test('한 덱에 같은 동료는 하나 · 지원은 열린 칸까지 · 대장은 대장 키트가 있는 동료만', () => {
  const d = S.normalize(oldSave());
  assert.deepEqual(d.deck, { lead: 'nabi', sup: ['fox', 'newt'] });
  assert.equal(M.toggleSup(d, 'nabi', 2), false);   // 대장은 지원 칸에 못 든다
  assert.equal(M.toggleSup(d, 'penguin', 2), false);   // 칸이 찼다
  assert.equal(M.setLead(d, 'fox'), true);   // 단계 4: 모루도 대장 — 지원 칸에서 빠진다
  assert.deepEqual(d.deck.sup, ['newt']);
  assert.equal(M.toggleSup(d, 'penguin', 2), true);
  assert.equal(M.toggleSup(d, 'nabi', 2), false);   // 칸이 찼다(나비도 지원이 되지만)
  assert.deepEqual(d.deck.sup, ['newt', 'penguin']);
  assert.equal(M.setLead(d, 'zzz'), false);
  assert.equal(M.setLead(d, 'bori'), true);
  assert.equal(d.heroes.sel, 'bori');   // 옛 칸에도 비친다
  // 저장에 같은 동료가 둘 들어 있어도 하나로
  const e = S.normalize({ ...oldSave(), mates: d.mates, deck: { lead: 'bori', sup: ['fox', 'fox', 'bori', 'zzz'] } });
  assert.deepEqual(e.deck.sup, ['fox']);
});

test('성 · 공명: 신호 5로 2성, 5성 뒤 신호는 공명(10 + 2n), 5성이 되는 걸음에 star5', () => {
  const d = S.normalize(oldSave());
  const m = d.mates.penguin;   // 1성 · 신호 0
  assert.equal(M.stepUp(d, 'penguin'), null);
  M.addSig(d, 'penguin', 44);
  const ups = [];
  let r;
  while ((r = M.stepUp(d, 'penguin'))) ups.push(r);
  assert.deepEqual(ups.map((u) => u.to), [2, 3, 4, 5]);
  assert.equal(ups[3].star5, true);
  assert.equal(m.sig, 0);
  M.addSig(d, 'penguin', 22);
  assert.deepEqual(M.stepUp(d, 'penguin'), { k: 'res', to: 1, star5: false });
  assert.deepEqual(M.stepUp(d, 'penguin'), { k: 'res', to: 2, star5: false });
  assert.equal(m.res, 2);
  assert.equal(M.sigLeft(m), 14);
});

test('호출: 부품 10 → 신호 3(아홉 가운데 고르게), 10번째마다 고르는 신호 5, 부품이 모자라면 안 된다', () => {
  const d = S.normalize(oldSave());
  d.parts = 95;
  let k = 0;
  const rnd = () => ((k++ % 9) + 0.5) / 9;   // 아홉을 차례로
  const r = M.callMany(d, 10, rnd);
  assert.equal(r.n, 9);
  assert.equal(d.parts, 5);
  assert.deepEqual(Object.keys(r.sig).sort(), R.MATE_IDS.slice().sort());
  assert.equal(r.pick, 0);
  assert.equal(d.call.pity, 9);
  d.parts = 10;
  const t = M.callOnce(d, rnd);
  assert.equal(t.pick, 5);
  assert.equal(d.call.pity, 0);
  assert.equal(d.call.pick, 5);
  assert.equal(M.callOnce(d, rnd), null);
  assert.equal(M.givePick(d, 'fox').n, 5);
  assert.equal(d.call.pick, 0);
  assert.ok(Math.abs(M.callOdds() * 9 - 1) < 1e-9);
  // 처음 받는 신호에 한 번만 first
  const e = S.normalize(oldSave());
  assert.equal(M.addSig(e, 'cat', 1).first, true);
  assert.equal(M.addSig(e, 'cat', 1).first, false);
});

test('부품 꾸러미: 코인 600 → 부품 10, 출격 하루에 두 번까지', () => {
  const d = S.normalize(oldSave());
  d.coins = 5000; d.parts = 0; d.town.day = 7;
  assert.equal(M.buyPack(d), true);
  assert.equal(M.buyPack(d), true);
  assert.equal(M.buyPack(d), false);
  assert.equal(d.parts, 20);
  assert.equal(d.coins, 3800);
  d.town.day = 8;
  assert.equal(M.packLeft(d), 2);
});

test('원정 신호: 보스마다 덱 하나씩 차례로 · 대왕은 전원 · 12구간 덱 넷 = 20 · 처음 닿는 바퀴마다 고르는 신호 5', () => {
  const deck = ['mungchi', 'fox', 'penguin', 'newt'];
  assert.deepEqual(M.bossSig(deck, 1), { mungchi: 1 });
  assert.deepEqual(M.bossSig(deck, 2), { fox: 1 });
  assert.deepEqual(M.bossSig(deck, 6), { fox: 2, mungchi: 1, penguin: 1, newt: 1 });
  const all = M.runSig(deck, 12);
  assert.equal(Object.values(all).reduce((a, b) => a + b, 0), 20);
  assert.equal(M.lapPick(0, 12), 10);
  assert.equal(M.lapPick(7, 12), 5);
  assert.equal(M.lapPick(12, 12), 0);
  const d = S.normalize(oldSave());
  const sig0 = d.mates.fox.sig;
  const g = M.grantBoss(d, deck, 6, 3);
  assert.equal(g.pick, 5);
  assert.equal(d.call.pick, 5);
  assert.equal(d.mates.fox.sig, sig0 + 2);
  assert.equal(M.grantBoss(d, deck, 12, 20).pick, 0);   // 이미 닿은 바퀴
  assert.ok(M.sigLine(d, 'fox', 3).startsWith('모루 +3'));
});

test('공명 셈: 덱 동료 가운데 공명 1 이상만 판에(resForRun)', () => {
  const d = S.normalize(oldSave());
  assert.equal(M.resForRun(d), null);
  d.mates.newt.res = 4;
  d.mates.cat.res = 9;   // 덱 밖
  assert.deepEqual(M.resForRun(d), { newt: 4 });
});

/* ---------- 판: 공명은 원정 판에만 · 없으면 해시 그대로 ---------- */
const E = { seed: 9, start: 52, fire: 20, hero: { id: 'nabi', lv: 7 }, pets: [{ id: 'fox', lv: 10 }, { id: 'newt', lv: 10 }], build: 2, unl: 3, flame: true, relicsOpen: R.RELIC_IDS.slice() };
function fp(opt, ticks = 2400) {
  const s = C.newEndless(opt);
  const pol = makeBot('sloppy0.1', 3, { skill: true });
  const hs = [];
  while (s.phase !== 'lost' && s.tick < ticks) { const of = C.offerOf(s); if (of) C.pickCard(s, 0); else C.step(s, pol(s)); if (s.tick % 200 === 0) hs.push(C.stateHash(s)); }
  hs.push(C.stateHash(s));
  return { hs, s };
}

test('opt.res가 없거나 비었거나 0이거나 덱 밖 동료뿐이면 원정 판에 s.res가 없고 해시가 같다', () => {
  const a = fp(E);
  assert.equal(a.s.res, undefined);
  for (const res of [undefined, null, {}, { fox: 0 }, { cat: 7, mungchi: 3 }]) {
    const b = fp({ ...E, res });
    assert.equal(b.s.res, undefined, JSON.stringify(res));
    assert.deepEqual(b.hs, a.hs, JSON.stringify(res));
  }
});

test('공명이 있으면 원정 판에 s.res가 생기고 판이 달라진다 — 대장 수치 · 지원 확률이 오른다', () => {
  const b = fp({ ...E, res: { nabi: 10, fox: 10, newt: 10 } });
  assert.deepEqual(b.s.res, { nabi: 10, fox: 10, newt: 10 });
  assert.notDeepEqual(b.hs, fp(E).hs);
  const s = C.newEndless({ ...E, res: { nabi: 10 } });
  assert.ok(C.heroV(s, 'nabi', 'snipe', 7) > R.heroVal('nabi', 'snipe', 7));
  const t = C.newEndless(E);
  assert.equal(C.heroV(t, 'nabi', 'snipe', 7), R.heroVal('nabi', 'snipe', 7));
  // 보리 '괜찮아 주사'의 남는 몫은 줄고(덜 잃는다) 끝이 있다
  const sb = C.newEndless({ ...E, hero: { id: 'bori', lv: 7 }, res: { bori: 1000 } });
  assert.ok(C.heroV(sb, 'bori', 'guard', 7) >= 1 - R.RES.cut - 1e-9);
  assert.ok(C.heroV(sb, 'bori', 'shareB', 7) <= R.RES.cut + 1e-9);
});

test('캠페인 판에는 opt.res를 줘도 s.res가 생기지 않는다(해시 그대로)', () => {
  const lv = C.prepareLevel(23);
  const o = { start: 30, fire: 8, hero: { id: 'mungchi', lv: 4 }, pets: [{ id: 'fox', lv: 6 }] };
  const a = C.newGame(lv, o), b = C.newGame(lv, { ...o, res: { mungchi: 9, fox: 9 } });
  assert.equal(b.res, undefined);
  const pol = makeBot('sloppy0.1', 1, { skill: true }), pol2 = makeBot('sloppy0.1', 1, { skill: true });
  for (let i = 0; i < 1500 && a.phase === 'run'; i++) { C.step(a, pol(a)); C.step(b, pol2(b)); }
  assert.equal(C.stateHash(a), C.stateHash(b));
});

test('이어하기: 공명이 든 원정 판도 스냅숏 왕복 뒤 같은 판', () => {
  const s = C.newEndless({ ...E, res: { fox: 5 } });
  const pol = makeBot('sloppy0.1', 4, { skill: true });
  for (let i = 0; i < 600; i++) { if (C.offerOf(s)) C.pickCard(s, 0); else C.step(s, pol(s)); }
  const t = C.restore(C.snapshot(s));
  assert.deepEqual(t.res, { fox: 5 });
  assert.equal(C.stateHash(t), C.stateHash(s));
});


// BR5: acquisition rights and presentation are independent. The existing
// first-signal return value, growth and join criteria remain unchanged.
import * as BR from '../assets/br.js';
import { encodeBackup, decodeBackup } from '../assets/save.js';
import { markSeen, dueScenes } from '../assets/chronicle.js';
test('BR5 all nine progression receipts, variable Nabi order, one paid batch, no duplicate', () => {
  for (const star of [1,3]) {
    const d=S.normalize(S.defaults()), found=[];
    for(let L=1;L<=60;L++){
      d.maxL=L+1;d.stars[L]=star;
      const ids=M.joinByProgress(d,{runId:'run-'+L,cycle:1,L});
      found.push(...ids);
      assert.deepEqual(M.joinByProgress(d,{runId:'run-'+L,cycle:1,L}),[]);
      for(const id of ids){
        assert.deepEqual(d.mates[id],{lv:1,star:1,sig:0,res:0});
        const card=BR.acquisitionCards(d).find(x=>x.id===id);
        assert.equal(card.source,'progress');assert.equal(card.L,L);
        assert.equal(card.runId,'run-'+L);assert.equal(card.mate.lv,1);
      }
    }
    assert.equal(found.length,9);assert.equal(new Set(found).size,9);
    assert.equal(BR.acquisitionCards(d).length,9);
    const idx=found.indexOf('nabi'), radio=found.indexOf('penguin');
    assert.equal(idx<radio,star===3);
    assert.deepEqual(BR.acquisitions(S.normalize(d)),BR.acquisitions(d));
  }
  const batch=S.normalize(S.defaults());batch.maxL=15;
  for(let i=1;i<=10;i++)batch.stars[i]=3;
  const ids=M.joinByProgress(batch,{runId:'batch',cycle:1,L:14});
  assert.equal(ids.length,5);assert.equal(new Set(BR.acquisitions(batch).map(x=>x.token)).size,5);
});
test('BR5 receipt/source, legacy ownership, read-only story/replay, later, exact idempotent ack, backup', async () => {
  const old=S.normalize({...S.defaults(),maxL:61,stars:Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,3]))});
  assert.equal(Object.keys(old.mates).length,9);assert.deepEqual(BR.acquisitions(old),[]);
  const d=S.normalize(S.defaults());d.maxL=4;
  M.joinByProgress(d,{runId:'paid-1',cycle:1,L:3});
  const [first,second]=BR.acquisitionCards(d);assert.equal(first.id,'mungchi');assert.equal(second.id,'fox');
  const before=JSON.stringify(d);first.mate.bond.p=999;first.acknowledged=true;
  assert.equal(JSON.stringify(d),before);
  markSeen(d,'join_mungchi');dueScenes(d,{kind:'after'});
  assert.equal(BR.acquisitionCards(d).length,2);
  const backup=await decodeBackup(await encodeBackup(d));
  const loaded=S.normalize(backup.data);
  assert.equal(BR.acquisitionCards(loaded)[0].token,first.token);
  const ownership=JSON.stringify({mates:loaded.mates,deck:loaded.deck,coins:loaded.coins,bond:loaded.bond,seen:loaded.story.seen});
  assert.equal(BR.acknowledgeAcquisition(loaded,'wrong').ok,false);
  assert.equal(BR.confirmSettlement(loaded,second.token).ok,false);
  assert.equal(BR.acknowledgeAcquisition(loaded,second.token).changed,true);
  assert.equal(BR.acknowledgeAcquisition(loaded,second.token).changed,false);
  assert.deepEqual(BR.acquisitionCards(loaded).map(x=>x.id),['mungchi']);
  assert.equal(BR.settlementCards(loaded)[0].id,'fox');
  loaded.send=[{id:'fox',to:0,back:10}];assert.equal(BR.confirmSettlement(loaded,second.token).ok,false);
  loaded.send=[];assert.equal(BR.confirmSettlement(loaded,second.token).changed,true);
  assert.equal(BR.confirmSettlement(loaded,second.token).changed,false);
  assert.equal(JSON.stringify({mates:loaded.mates,deck:loaded.deck,coins:loaded.coins,bond:loaded.bond,seen:loaded.story.seen}),ownership);
  assert.equal(BR.acquisitionCards(S.normalize(loaded))[0].token,first.token);
  // Actual new signal ownership is distinct from an existing mate's first signal.
  const sig=S.normalize(S.defaults());sig.parts=R.CALL.parts;
  M.callOnce(sig,()=>0);sig.call.pick=5;M.givePick(sig,'fox');M.addSig(sig,'bori',2);M.grantBoss(sig,['penguin'],1,0);
  assert.deepEqual(BR.acquisitions(sig).map(x=>[x.id,x.source]),[['mungchi','call'],['fox','pick'],['bori','signal'],['penguin','boss']]);
  M.addSig(sig,'bori',2);assert.equal(BR.acquisitions(sig).length,4);
  assert.deepEqual(BR.acquisitions(S.normalize({...sig,acquisitions:[...sig.acquisitions,{id:'unknown',token:'fake',source:'progress'},sig.acquisitions[0]]})),BR.acquisitions(sig));
});
