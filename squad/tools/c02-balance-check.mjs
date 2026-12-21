// Deterministic heads-up audit of the actual C02 battle adapter; no save writes.
// Examples: node squad/tools/c02-balance-check.mjs inherit sloppy 40,41,44,85
//           node squad/tools/c02-balance-check.mjs growth sloppy all
import {runTrial} from './combat-growth-sim.mjs';
import {prepareC02CampaignLevel,C02_LEVELS} from '../assets/mode/c02-campaign.js';
import {c02RegionAt} from '../assets/c02.js';
import {expectAt,START_N} from '../assets/core.js';
import {createProductBattleContent} from '../assets/battle/product.js';

const [gear='inherit',policy='sloppy',stages='40,41,44,85']=process.argv.slice(2);
if(!['inherit','growth'].includes(gear)||!['greedy','sloppy'].includes(policy))
  throw new Error('Usage: c02-balance-check.mjs inherit|growth greedy|sloppy all|L,L,…');
const levels=stages==='all'?Array.from({length:C02_LEVELS-1},(_,i)=>i+1):stages.split(',').map(Number);
const content=await createProductBattleContent();
const e=expectAt(115);
for(const L of levels){
  const stage=prepareC02CampaignLevel(L),region=c02RegionAt(L);
  const step=gear==='growth'?region.index*2:0;
  const loadout={start:START_N+2*(e.start+step),fire:e.fire+step,
    hero:{id:'mungchi',lv:Math.min(7,e.heroLv+Math.floor(step/4)),charge:35},weapon:'rifle',experimental:true};
  const t=await runTrial({stageId:L,policy,loadout,growthV3:false,traceFoes:false,restoreTick:0},content,stage,
    {campaignChapter:2,skillTiming:'contextual'});
  console.log(JSON.stringify({L,region:region.id,source:stage.sourceLevel,boss:stage.bossId,
    gear,policy,loadout,outcome:t.outcome,stars:t.stars,troops:t.current,bossS:t.bossS,failure:t.failure}));
}
