import test from 'node:test';
import assert from 'node:assert/strict';
import {selectVNVisual} from '../../assets/vn-player.js';
const hero={who:'newt',slot:'left',art:'clean:newt',expression:'serious'};
const boss={who:'hareuruk',slot:'right',art:'fullbody.hareuruk.vn.king'};
const visual={background:'p05-plant',actors:[hero,boss]};
test('boss and hero use solo centered shots, without mutating authored cast',()=>{
 const before=structuredClone(visual);
 assert.deepEqual(selectVNVisual(visual,'hareuruk').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'newt').actors,[{...hero,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'narr','newt').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'cmd','newt').actors,[{...hero,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'cmd','other').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual(visual,'cmd').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(visual,before);
});
test('general boss forms and two bosses also use a single centered shot',()=>{
 const general={who:'urak',slot:'left',art:'fullbody.urak.vn.general'};
 const duo={actors:[general,boss]};
 assert.deepEqual(selectVNVisual(duo,'urak').actors,[{...general,slot:'center'}]);
 assert.deepEqual(selectVNVisual(duo,'hareuruk').actors,[{...boss,slot:'center'}]);
 assert.deepEqual(selectVNVisual({actors:[general]},'narr').actors,[{...general,slot:'center'}]);
});
test('ordinary duo, CG, empty background and missing visual are unchanged',()=>{
 const ordinary={actors:[hero,{who:'mungchi',slot:'right',art:'clean:mungchi'}]};
 const cg={...visual,cg:'approved-cg'};
 const empty={background:'camp',actors:[]};
 for(const v of [ordinary,cg,empty,undefined])assert.equal(selectVNVisual(v,'newt'),v);
});
