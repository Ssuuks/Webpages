import test from 'node:test';
import assert from 'node:assert/strict';
import {bootProductApp} from '../../testlab/town.js';
import {firstSettlementComplete} from '../../assets/c1.js';

test('town lab reaches the actual settlement gate in isolated memory', async () => {
  const waiting = await bootProductApp({beforeSettlement:true});
  const open = await bootProductApp();
  const unlocked = app => firstSettlementComplete(app.view().maxL, app.game().scene);
  assert.equal(unlocked(waiting), false);
  assert.equal(unlocked(open), true);
  const purchase = {type:'owner',owner:'M02',command:{type:'raise-upgrade',id:'start'}};
  assert.equal((await waiting.dispatch(purchase)).ok, false);
  const coins = open.view().coins;
  assert.equal((await open.dispatch(purchase)).ok, true);
  assert.ok(open.view().coins < coins);
  assert.equal(unlocked(waiting), false);
});
