// Explicit pilot: product BR with a fixed greedy-gate policy, not real-player QA.
import assert from 'node:assert/strict';
import {prepareLevel,parFor,starGoals,BOSS_GAP} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../../assets/battle/campaign-session.js';
const content=await createProductBattleContent(), results=[];
for(let L=1;L<=15;L++){
  const level=prepareLevel(L,1);
  const out=[];
  for(const growthV3 of [false,true]){
    let s=createCampaignSession({content,level,runId:'cg34-p01-'+L,biome:biomeOf(L).id,bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,start:12,growthV3,
      ...(L>=2?{hero:{id:'mungchi',lv:1}}:{})});
    while(!s.result()&&s.facts().tick<11000){
      const {z}=s.view().squad;
      const row=level.rows.find(r=>r.z>=z&&r.z-z<14);
      const now=s.facts().n; const value=c=>c.op==="mul"?now*c.v:c.op==="add"?now+c.v:now+1; const cell=row&&row.cells.filter(c=>c.op==='add'||c.op==='mul'||c.op==='unit').sort((a,b)=>value(b)-value(a))[0];
      s.step({tx:cell?(cell.x0+cell.x1)/2:0,skill:true});
      if(s.facts().tick===170&&!s.result()) s=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
    }
    out.push({growthV3,outcome:s.result()?.outcome??'timeout',tick:s.facts().tick,n:s.facts().n,z:s.view().squad.z,phase:s.facts().phase,boss:s.facts().boss?.hp});
  }
  results.push({L,out});
  console.log(JSON.stringify({L,out}));
}
assert.deepEqual(results.filter(r=>r.out[1].outcome!=='won').map(r=>r.L),[], 'P01 pilot progression smoke');
