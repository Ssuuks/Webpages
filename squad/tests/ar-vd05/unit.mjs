import assert from 'node:assert/strict';
import { villageAppearance, settlementComplete, FIRST_SETTLEMENT_SCENE, VD2_AT, VD3_AT } from '../../assets/vd05progress.js';
const game=(maxL,record,seen=[])=>({progress:{maxL},scene:{seen,history:record?{[FIRST_SETTLEMENT_SCENE]:record}:{}}});
const read={read:true,skipped:false,omitted:false},skip={read:false,skipped:true,omitted:false};
assert.equal(VD2_AT,45);assert.equal(VD3_AT,95);
for(const max of [1,15])assert.equal(villageAppearance(game(max,read)),0);
assert.equal(villageAppearance(game(16,null,[FIRST_SETTLEMENT_SCENE])),0);
assert.equal(villageAppearance(game(16,{omitted:true,read:false,skipped:false})),0);
assert.equal(settlementComplete(game(16,skip)),true);
for(const [max,stage] of [[16,1],[45,1],[46,2],[95,2],[96,3],[115,3],[116,3]]) {
  const saved=game(max,read);assert.equal(villageAppearance(saved),stage);
  assert.equal(villageAppearance(JSON.parse(JSON.stringify(saved))),stage);
}
console.log('VD05: settlement completion, clear boundaries, restored projection, V4 deferred PASS');
