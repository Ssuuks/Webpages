// Real G02/BR boss offer must survive P01 canonical save without sanitizing the record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newEndless, SIM } from '../../assets/core.js';
import { createProductBattleContent } from '../../assets/battle/product.js';
import { makeEndlessProduct } from '../../assets/battle/endless-product.js';
import { boot } from '../ar-a01/fixtures.mjs';

test('S9-C endless boss kills preserve a serializable offer and earned boss ledger', async () => {
  const content = await createProductBattleContent();
  const screen = newEndless({ seed:471,start:60,fire:5,build:2,unl:3 });
  Object.assign(screen,{arenaZ:0.4,stopZ:0.4,speed:3,bossHp:150});
  for (const k of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds']) screen[k]=[];
  const runId='s9-c-boss-offer';
  const battle=makeEndlessProduct({content,screen,runId});
  const app=await boot();
  const active=(state=battle.checkpoint())=>({kind:'battle',runId,source:'endless',
    payload:{v:3,sim:SIM,mode:'endless',id:runId,state},rng:state.battle.rng});
  const launch=await app.dispatch({type:'run.launch',runId,source:'endless',mode:'endless',active:active()});
  assert.equal(launch.ok,true,JSON.stringify(launch));
  for(let i=0;i<1200&&!battle.screen.endless.offer?.length;i++)battle.step({tx:0});
  assert.ok(battle.screen.endless.offer?.length);
  const after=battle.checkpoint();
  assert.equal(after.mode.ledger.length,1);
  const saved=await app.checkpoint(active(after));
  assert.equal(saved.ok,true,JSON.stringify(saved));
  const death=after.mode.events.find(x=>x.t==='bossDead');
  assert.ok(Number.isFinite(death?.x)&&Number.isFinite(death?.z));
  const restored=makeEndlessProduct({content,runId,checkpoint:app.active().payload.state});
  assert.deepEqual(restored.checkpoint(),after);
  assert.equal(restored.choose(0),true);
  assert.equal(restored.checkpoint().mode.ledger.length,1);
  assert.ok(restored.screen.endless.seg>screen.endless.seg);
});
