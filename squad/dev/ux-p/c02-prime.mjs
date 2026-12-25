// Generate isolated test saves via the same launch, settlement and scene owners.
import {writeFileSync} from 'node:fs';
import {boot,battleActive,campaignFacts,campaignCtx} from '../../tests/ar-a01/fixtures.mjs';
import {sceneNow} from '../../assets/app/commands.js';
import {pendingAcquisitions} from '../../assets/br.js';
import {c02StageTag} from '../../assets/mode/c02-campaign.js';
import {levelTag} from '../../assets/core.js';
const app=await boot();
const ok=r=>{if(!r.ok)throw Error(JSON.stringify(r));return r};
const send=async cmd=>ok(await app.dispatch(cmd));
let seq=0;
async function scenes(where){
  await send({type:'scene.enqueue',where});
  const next=app.game().app.sceneRoute;
  if(next)await send({type:'scene.route.ack',id:next.id});
  for(let i=0;i<500;i++){
    const id=sceneNow(app.catalog,app.game()).nextId;
    if(!id)return;
    const sessionId='c02-ux-'+(++seq);
    await send({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}});
    await send({type:'scene.finish',id,sessionId,read:false});
    const route=app.game().app.sceneRoute;
    if(route)await send({type:'scene.route.ack',id:route.id});
  }
  throw Error('scene queue did not drain');
}
async function save(L){
  await scenes({kind:'after'});
  for(const {token} of pendingAcquisitions(app.view()))
    await send({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}});
  const d=app.view();
  console.log(L,d.cycle,d.endSeen,d.cyc[2]?.maxL,d.pets.slots,Object.keys(d.heroes.lv),d.coins);
  writeFileSync(process.argv[2]+'/stage-'+L+'.json',ok(await app.exportBackup()).backup);
}
for(const cycle of [1,2]){
  for(let L=1;L<=(cycle===1?115:90);L++){
    if(cycle===2&&[10,42,70,75,80,90].includes(L))await save(L);
    if(cycle===2)await scenes({kind:'card',cycle,L});
    const runId='check-'+cycle+'-'+L;
    await send({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),day:{expectedDay:app.game().village.town.day}});
    const facts=campaignFacts(runId,{cycle,L,end:200,peak:210});
    facts.tag=(cycle===2?c02StageTag(L):levelTag(L)).tag;
    facts.questFacts={rocketCrates:0,heroUses:2,specialKills:0,specialBossDamage:0,companionBossDamage:0,teamBossShare:0,drums:0,walls:0,specialUp:0,healed:0,gateGain:0,lossesByCause:{},peak:210,end:200,specials:1,kills:12,flips:1,crates:0,luck:[0,0,0,0],treasure:0};
    const result=ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts,ctx:campaignCtx}}));
    if(result.value.stars!==3)throw Error('missing stars '+L);
    if(cycle===2||L===15)await scenes({kind:'after'});
    // Leave the L75 star event for the smoke test to play on screen.
    if(cycle===2&&L!==74)for(const event of ['town-visit','sortie-prep'])await scenes({kind:'event',event});
  }
  await scenes({kind:'ending',cycle});
  await send({type:'campaign.ending',cycle});
  if(cycle===1)await send({type:'owner',owner:'M01',command:{type:'select-cycle',cycle:2}});
  if(cycle===1){
    for(let i=0;i<20;i++)for(const id of ['start','fire'])
      await app.dispatch({type:'owner',owner:'M02',command:{type:'raise-upgrade',id}});
    await send({type:'owner',owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}});
  }
}
await save(91);
