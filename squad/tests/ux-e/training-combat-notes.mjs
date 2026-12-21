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
  assert.match(upgraded.skill, /47\.78% 감소/);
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

test('CD-HR2 training summaries and details track the revised sortie abilities', () => {
  assert.doesNotMatch(trainingCombatNotes('fox', 10).skill, /멈|기절/);
  assert.match(trainingCombatNotes('fox', 10).skill, /70% 감소/);
  assert.match(trainingCombatNotes('mungchi', 1).skill, /멈/);
  const sprite = trainingCombatNotes('sprite', 1);
  assert.equal(sprite.cd, 16);
  assert.match(sprite.leadSummary, /범위 공격·이동 속박/);
  assert.match(sprite.skill, /20m.*3\.3m.*한 번.*일반 적.*2초.*공격은 할 수/);
  const newt = trainingCombatNotes('newt', 1);
  assert.match(newt.leadSummary, /대장·특수병/);
  assert.match(newt.skill, /대장·특수병 공격력.*대장·특수병 공격 속도/);
});
