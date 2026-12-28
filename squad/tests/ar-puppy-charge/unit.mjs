/* 짤랑의 충전(2026-12-28 사용자 결정, CD-BAL §3.25): 시간으로는 28초, 보급 상자·철창을 부술 때마다 절반. 상자가 없는 마을 방어는 14초 그대로. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProductBattleContent } from '../../assets/battle/product.js';
import { createBattle, restoreBattle } from '../../assets/battle/runtime.js';
import { kitForMode } from '../../assets/battle/content.js';
import { HEROES } from '../../assets/roster.js';
import { trainingCombatNotes, joinCombatNotes } from '../../assets/training-guide.js';

const content = await createProductBattleContent(), kit = content.battle.require('bhero', 'bhero:puppy').data;
const crate = (z, key) => ({ def: 'bprop:reward-crate', hp: 1, x: 0, z, rewardKey: key });
const make = (hero, props = []) => createBattle({ content, config: { runId: 'puppy', seed: 7, squad: 'bsquad:main',
  stage: { speed: 0, rows: [], foes: [], props, window: { ahead: 120, back: 10 } }, mode: { win: 'none' }, loadout: { hero, specials: [], facilities: [], specialCap: 3 } } });
const run = (b, n) => { for (let i = 0; i < n; i++) b.step({}); return b; };

test('charge time: 28 s on the road, 14 s in village defence; no other captain charges from crates', () => {
  assert.equal(kit.cd, 28); assert.equal(kit.chargeOnCrate, 50); assert.equal(kitForMode(kit, 'defense').cd, 14);
  for (const id of Object.keys(HEROES)) if (id !== 'puppy') assert.equal(content.battle.require('bhero', 'bhero:' + id).data.chargeOnCrate, undefined, id);
});

test('each opened crate fills half the gauge and shortens the wait by the same share; a full gauge stays full', () => {
  const plain = run(make('bhero:puppy'), 120).state().forces.hero;
  const one = run(make('bhero:puppy', [crate(3, 'a')]), 120).state().forces.hero;
  assert.ok(Math.abs(one.charge - plain.charge - 50) < 1e-6, `${plain.charge} -> ${one.charge}`);
  const three = run(make('bhero:puppy', [crate(3, 'a'), crate(4, 'b'), crate(5, 'c')]), 180).state().forces.hero;
  assert.equal(three.charge, kit.chargeMax);
  const nabi = p => run(make('bhero:nabi', p), 120).state().forces.hero.charge;
  assert.equal(nabi([crate(3, 'a')]), nabi([]));
});

test('two crates make the skill ready long before 28 s, and a restored battle keeps the gauge', () => {
  const b = run(make('bhero:puppy', [crate(3, 'a'), crate(4, 'b')]), 180), n = b.state().squad.n;
  const copy = restoreBattle({ content, checkpoint: structuredClone(b.checkpoint()) });
  assert.equal(copy.state().forces.hero.charge, b.state().forces.hero.charge);
  b.step({ skill: true }); assert.equal(b.state().forces.hero.uses, 1); assert.ok(b.state().squad.n > n);
  const slow = run(make('bhero:puppy'), 180); slow.step({ skill: true }); assert.equal(slow.state().forces.hero.uses, 0);
});

test('the hero card, the training notes and the join card say how it charges', () => {
  assert.match(HEROES.puppy.skill.text(1), /즉시 합류\n상자·철창을 부수면 스킬 충전 \+50%$/);
  assert.match(trainingCombatNotes('puppy', 1).skill, /상자·철창을 부수면 스킬 충전 \+50% · 마을 방어에서는 충전 28초 대신 14초$/);
  assert.match(joinCombatNotes('puppy', 1).skill, /상자·철창을 부수면 스킬 충전 \+50% · 마을 방어에서는 충전 28초 대신 14초 · 스킬 충전 28초$/);
  assert.doesNotMatch(trainingCombatNotes('puppy', 1, 1, 'defense').skill, /상자·철창|마을 방어/);
  assert.equal(trainingCombatNotes('puppy', 1, 1, 'defense').cd, 14);
  assert.doesNotMatch(trainingCombatNotes('click', 1).skill, /상자|마을 방어/);
});
