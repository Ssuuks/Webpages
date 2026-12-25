import {newsHead, pendingAcquisitions} from '../assets/br.js';
import {SIM} from '../assets/core.js';
// Only main.js in the Lab document resolves the product port here.
// Exercise the actual reducers without opening product IDB, locks or channels.
export {createMarks, storageModeOf, STORAGE_CODES, FRESH_SAVE_SLOT, saveSlotStorage, createSaveSlotSelection} from '../assets/app/product.js';
// Memory profile: settlement, records and checkpoints stay in this tab. main.js opens test-only sorties (?v3=1) only here.
export const ISOLATED_PROFILE = true;
import {boot, battleActive, campaignCtx, campaignFacts} from '../tests/ar-a01/fixtures.mjs';
import {sceneNow} from '../assets/app/commands.js';
import {P01_END} from '../assets/c1.js';

export async function bootProductApp({adapter, beforeSettlement = false} = {}) {
  const app = await boot({adapter,freezeView:false});
  function check(result) {
    if (!result.ok) throw Error(result.code);
  }
  for (let L = 1; L <= P01_END; L++) {
    const runId = 'lab-' + L;
    check(await app.dispatch({type:'run.launch', runId, source:'campaign', mode:'campaign',
      active:battleActive(runId), day:{expectedDay:app.game().village.town.day}}));
    check(await app.settle({runId, source:'campaign', payload:{type:'campaign',
      facts:campaignFacts(runId,{L}), ctx:campaignCtx}}));
  }
  check(await app.dispatch({type:'scene.enqueue',where:{kind:'after'}}));
  for (let i = 0; i < 50; i++) {
    const id = sceneNow(app.catalog,app.game()).nextId;
    if (!id) break;
    if (beforeSettlement && id === 'dawn1_1') return app;
    const sessionId = 'town-' + i;
    check(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}));
    check(await app.dispatch({type:'scene.finish',id,sessionId,read:false}));
  }
  for (const {token} of pendingAcquisitions(app.view())) {
    check(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}));
  }
  check(await app.dispatch({type:'app.tips',keys:['townStory','story','endgame']}));
  check(await app.dispatch({type:'app.marks',seenSim:SIM,nagged:Date.now()}));
  for (let head; (head = newsHead(app.view())); ) {
    check(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-news',token:head.token}}));
  }
  return app;
}
