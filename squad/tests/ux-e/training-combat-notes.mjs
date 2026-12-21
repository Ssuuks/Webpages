import test from 'node:test';
import assert from 'node:assert/strict';
import { trainingCombatNotes } from '../../assets/matesview.js';

test('training shows the current Moru kit with separate lead and support levels', () => {
  const base = trainingCombatNotes('fox', 1, 2);
  assert.equal(base.cd, 15);
  assert.match(base.skill, /45% 감소/);
  assert.match(base.passive, /5% 확률/);
  assert.match(base.support, /13\.5%/);
  const upgraded = trainingCombatNotes('fox', 2, 2);
  assert.match(upgraded.skill, /50% 감소/);
  assert.equal(upgraded.support, base.support);
  assert.equal(base.supportSummary, base.support);
  assert.notEqual(trainingCombatNotes('fox', 1, 4).supportSummary, base.supportSummary);
  assert.equal(base.skillName, '카운터');
});

test('published base kits describe actions, passives and support without legacy copy', () => {
  for (const id of ['mungchi', 'fox', 'bori', 'nabi', 'penguin', 'cat', 'sprite', 'newt', 'puppy']) {
    const x = trainingCombatNotes(id, 1, 1);
    assert.ok(x?.cd > 0 && x.skill && x.passive && x.support, id);
  }
  assert.match(trainingCombatNotes('nabi', 1, 1).support, /저격수 공격 속도/);
  assert.match(trainingCombatNotes('penguin', 1, 1).skill, /범위 공격 6회/);
  assert.equal(trainingCombatNotes('unrecognized', 1, 1), null);
});
