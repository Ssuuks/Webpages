import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeFoeIdleFrame,bossIdleBreath} from '../../assets/render.js';
import {bossBand} from '../../assets/chronicle.js';
import {BIOMES} from '../../assets/roster.js';
import {BOSS_TEXT} from '../../assets/pix/bosses.js';

test('Bingsu introduction follows the sentries story in both chapters, not the retired furry look',()=>{
 const title='교대를 기다리는 수문장';
 assert.equal(BIOMES.find(v=>v.id==='snow').boss.title,title);
 assert.equal(BOSS_TEXT.snow.title,title);
 assert.equal(bossBand(1,20,'hard','bboss:snow').title,title);
 assert.equal(bossBand(2,25,'hard','bboss:snow').title,title);
});
test('stationary foes cycle safe resting cells, walk-only bodies step in place at a restrained pace',()=>{
 const seq=Array.from({length:8},(_,i)=>nativeFoeIdleFrame(i/4,0));
 assert.deepEqual(seq,[0,1,2,1,0,1,2,1]);
 assert.deepEqual(Array.from({length:8},(_,i)=>nativeFoeIdleFrame((i+.1)/6,0,true)),[0,1,2,3,4,5,6,7]);
 assert.notEqual(nativeFoeIdleFrame(0,1),nativeFoeIdleFrame(0,2));
 assert.equal(nativeFoeIdleFrame(1,5,false,true),0);
 assert.equal(nativeFoeIdleFrame(1,5,true,true),0);
});
test('held boss poses breathe around their foot, but stun, recovery, charge, air and paused play remain held',()=>{
 const b={hp:100,rest:0,air:null,stun:0};
 const q=Array.from({length:30},(_,i)=>bossIdleBreath(i/30,b));
 assert.ok(Math.max(...q)>.05&&Math.min(...q)<-.05);
 assert.ok(q.every(x=>Math.abs(x)<=.055));
 for(const extra of [{hp:0},{dead:true},{decoy:true},{stun:.1},{rest:1},{air:.1},{dash:{go:true}}])assert.equal(bossIdleBreath(.2,{...b,...extra}),0);
 for(const extra of [{active:false},{reduced:true},{charge:true}])assert.equal(bossIdleBreath(.2,b,extra),0);
});
