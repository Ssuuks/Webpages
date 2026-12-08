/* 10-E4: D4 state transition regression; does not assert an unapproved odds floor. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture,status,firstAuto,paidRecovery } from '../tools/recovery.mjs';
import * as G from '../assets/guard.js';
import * as D from '../assets/defense.js';
import * as S from '../assets/store.js';

test('same-save auto win/loss preserve direct economic advantage and resolve alarm',()=>{
  for(const cycle of [1,2]){
    const d=fixture(cycle), snap=structuredClone(d);
    const w=firstAuto(d,true),l=firstAuto(d,false);
    assert.deepEqual(d,snap);
    assert.equal(w.report.result.ok,true);assert.equal(w.report.result.won,true);
    assert.equal(l.report.result.ok,true);assert.equal(l.report.result.won,false);
    assert.equal(w.report.after.due,null);assert.equal(l.report.after.due,null);
    assert.equal(w.report.delta.coin,-D.autoCost(d)+D.sideReward(d,cycle,7,'auto').coin);
    assert.equal(l.report.delta.coin,-D.autoCost(d));
    assert.equal(w.report.delta.parts,D.DEF.reward.auto.parts);
    assert.equal(l.report.delta.parts,0);
    assert.ok(G.raidReward(d,cycle,7).coin>w.report.delta.coin);
    assert.ok(G.raidReward(d,cycle,7).parts>w.report.delta.parts);
    assert.equal(l.report.after.boardShut,false);
    assert.deepEqual(l.d.fort.mark,undefined);
  }
});
test('cashless auto/hire refusal leaves save intact; legacy mark does not create recovery debt',()=>{
  const d=fixture(2,'weak',0);d.fort.mark=['shop','quests','diner'];
  const snap=structuredClone(d);
  assert.equal(D.autoDefend(d,{},()=>0).ok,false);
  assert.equal(D.hireDefend(d).ok,false);
  assert.deepEqual(d,snap);
  assert.equal(D.needRepair(d),false);
  assert.equal(D.repair(d,'pay').ok,false);
  assert.deepEqual(d,snap);
  const old=S.normalize(d);
  assert.deepEqual(old.fort.mark,d.fort.mark);
  assert.equal(D.needRepair(old),false);
});
test('failed auto with no money retains free recovery contract and ordinary sortie healing',()=>{
  const d=firstAuto(fixture(),false).d;
  assert.equal(D.needRepair(d),true);
  d.coins=0;d.parts=0;d.fort.mark=['quests'];
  const paid=paidRecovery(d);
  assert.equal(paid.attempts[0].ok,false);
  assert.equal(paid.delta.coin,0);assert.equal(paid.delta.parts,0);
  const fix=D.repairRun(d);assert.equal(fix.fix,1);
  // Test settlement API for an already won free repair, not claim of actual victory.
  for(let i=0;i<6&&D.needRepair(d);i++)assert.equal(D.repair(d,'run').ok,true);
  assert.equal(D.needRepair(d),false);assert.equal(d.coins,0);assert.equal(d.parts,0);
  assert.deepEqual(d.fort.mark,['quests']);
  for(let i=0;i<G.GUARD.hurt.sorties;i++)G.healSortie(d);
  assert.equal(G.hurtN(d),0);assert.ok(d.guard.units.every(u=>!u.hurt));
  assert.equal(status(d).boardShut,false);
});
test('hire unlock unchanged, direct loss leaves alarm, direct success resolves it',()=>{
  const early=fixture(1);assert.equal(D.hireDefend(early).ok,false);
  G.loseRaid(early,D.hurtLess(early));assert.ok(G.raidDue(early));
  G.winRaid(early,1,7,{},()=>0.5);assert.equal(G.raidDue(early),null);
  const late=fixture(2);const before=status(late),r=D.hireDefend(late);
  assert.ok(r.ok&&r.won);assert.equal(G.raidDue(late),null);
  assert.equal(late.parts,before.parts);
  assert.equal(late.coins,before.coins-D.hireCost(late,7,before.B)+r.coin);
});
