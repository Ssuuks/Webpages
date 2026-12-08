/* CI-only paired exploration, existing runEndless/makePicker/makeBot.
 * 128 new pairs, i=128..255, not final TOST. */
import * as C from '../assets/core.js';
import * as R from '../assets/roster.js';
import { runEndless,makePicker } from '../tools/endless.mjs';
import { makeBot } from './bots.mjs';
const shard=Number(process.env.SHARD);
if(!Number.isInteger(shard)||shard<0||shard>3)throw new Error('bad shard');
for(let i=128+32*shard;i<160+32*shard;i++){
  const o={seed:77+13*i,start:C.START_N+40,fire:20,hero:{id:'mungchi',lv:5},pets:['fox','penguin','cat'].map(id=>({id,lv:2})),build:2,unl:3,ammoOpen:R.AMMO_IDS.slice(),relicsOpen:R.RELIC_IDS.slice(),relics:[]};
  function one(dawn){
    const p=makePicker('think',2000+i),offers=[];
    const run=runEndless(dawn?{...o,dawn:1}:o,makeBot('sloppy0.1',1000+i,{skill:true}),30,undefined,(s,of,pol)=>{const idx=p(s,of,pol);offers.push({seg:s.endless.seg,offer:structuredClone(of),idx});return idx;});
    const s=run.s;
    if((dawn?1:undefined)!==s.endless.dawn)throw new Error('dawn option mismatch');
    return {bosses:run.bosses,coins:run.coins,t:run.t,tick:s.tick,phase:s.phase,cause:run.cause,cap:run.bosses>=30||s.tick>=108000,offers,picks:run.picks||[],dawn:s.endless.dawn??0};
  }
  const a=one(false),b=one(true);console.log(JSON.stringify({i,seed:o.seed,move:1000+i,picker:2000+i,a,b,diff:b.bosses-a.bosses}));
}
