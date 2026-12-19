import test from 'node:test';
import assert from 'node:assert/strict';
import { recentDamageShares } from '../../assets/playlog.js';
import { bossHudModel } from '../../assets/battle/hud-status.js';

test('recent battle display never rounds two sources to 101% or discards the rest', () => {
  assert.deepEqual(recentDamageShares({body:98.5,'hero:mungchi':1.5}), [['body',99],['hero:mungchi',1]]);
  assert.deepEqual(recentDamageShares({body:40,hero:30,rocket:20,fire:10}), [['body',40],['hero',30],[null,30]]);
  assert.deepEqual(recentDamageShares({}), []);
});

test('charge warning explicitly identifies the action and the remaining interrupt damage', () => {
  const s={phase:'arena',L:5,cyc:1,t:1,boss:{hp:100,patternRoles:['slam','charge'],chargeInterrupt:{need:35,damage:10}},
    newTelegraphs:[{source:'boss',pat:0},{source:'boss',pat:1}]};
  const labels=bossHudModel(s).map(x=>x.label);
  assert.match(labels[0],/내려찍기 예고/);
  assert.match(labels[1],/돌진 예고.*25 남음/);
});
