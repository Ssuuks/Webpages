// Actual cross-build P01 envelopes, not current snapshots with forged version numbers.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {SOURCE} from './generate-v1.mjs';
import {boot,createMemoryAdapter} from '../ar-a01/fixtures.mjs';
import {usableSavedRun} from '../../assets/app/product.js';
import {ENDLESS_SESSION_VERSION} from '../../assets/battle/endless-session.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {makeEndlessProduct} from '../../assets/battle/endless-product.js';
import {restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {newEndless,SIM} from '../../assets/core.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {WALLET_IDS as W} from '../../assets/catalog/wallet-data.js';
import {walletBalance} from '../../assets/domain/wallet.js';
const fixture=new URL('./v1-saves.json.gz.b64',import.meta.url);
// Frozen from exact-head CI 49191365018 using generate-v1.mjs against SOURCE.
// No old git object or network is needed for ordinary regression runs.
const old=JSON.parse(gunzipSync(Buffer.from(readFileSync(fixture,'utf8').trim(),'base64')).toString());
assert.equal(old.source,SOURCE);
assert.equal(old.sim,SIM);
const content=await createProductBattleContent();
const usable=a=>usableSavedRun(a,{sim:SIM,endlessVersion:ENDLESS_SESSION_VERSION});
const ok=r=>assert.equal(r.ok,true,JSON.stringify(r));
for(const name of ['resonance','fog'])test('S9-B1-R old real '+name+' save: same explicit restart, atomic clear, no permanent settlement or second debit',async()=>{
 let fault=null;
 const adapter=createMemoryAdapter({fault:()=>{const x=fault;fault=null;return x;}});
 adapter.raw(()=>structuredClone(old.cases[name]));
 const app=await boot({adapter});
 assert.equal(app.status,'ready');
 const active=structuredClone(app.active()),before=structuredClone(app.game());
 assert.equal(active.payload.state.v,1);
 assert.equal(active.payload.state.battle.v,6);
 assert.equal(active.payload.state.battle.clock.tick,120);
 assert.equal(walletBalance(appCatalog,before.wallet,W.coins),700);
 assert.equal(walletBalance(appCatalog,before.wallet,W.relicTicket),0);
 if(name==='resonance')assert.deepEqual(active.payload.state.mode.coinSupport.resonance,{mungchi:5,bori:5});
 else assert.deepEqual(active.payload.state.mode.policy.endless.mut,['fog','fog']);
 // Product title admission rejects before attempting restore; lower boundary independently rejects.
 assert.equal(usable(active),null);
 assert.throws(()=>makeEndlessProduct({content,checkpoint:active.payload.state}),/Invalid endless active run/);
 const cmd={type:'run.discard',runId:active.runId,source:active.source,cmdId:'reset-'+name};
 fault='QuotaExceededError';
 const rejected=await app.dispatch(cmd);
 assert.equal(rejected.ok,false);
 assert.deepEqual(app.active(),active);
 assert.deepEqual(app.game(),before);
 ok(await app.dispatch(cmd));
 assert.equal(app.active(),null);
 assert.deepEqual(app.game(),before);
 const reopened=await boot({adapter});
 assert.equal(reopened.active(),null);
 assert.deepEqual(reopened.game(),before);
 assert.equal((await reopened.dispatch(cmd)).duplicate,true);
 assert.deepEqual(reopened.game(),before);
 // A new explicit launch has the corrected version and can be saved/restored.
 const runId='fresh-'+name;
 const screen=newEndless({seed:151,start:200,build:2,unl:3,...(name==='resonance'?{hero:{id:'mungchi',lv:5},pets:[{id:'bori',lv:5}],res:{mungchi:5,bori:5}}:{})});
 screen.speed=0;screen.arenaZ=120;
 for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds'])screen[k]=[];
 if(name==='fog')screen.endless.mut=['fog','fog'];
 const p=makeEndlessProduct({content,screen,runId});
 const live=()=>{const state=p.checkpoint();return {kind:'battle',runId,source:'endless',payload:{v:3,sim:SIM,mode:'endless',id:runId,state},rng:state.battle.rng};};
 ok(await reopened.dispatch({type:'run.launch',runId,source:'endless',mode:'endless',active:live()}));
 for(let i=0;i<120;i++)p.step({tx:name==='fog'?4.4:0});
 ok(await reopened.checkpoint(live()));
 const reopened2=await boot({adapter});
 const accepted=usable(reopened2.active());assert.ok(accepted);assert.equal(accepted.state.v,2);
 const resumed=makeEndlessProduct({content,checkpoint:JSON.parse(JSON.stringify(accepted.state))});
 if(name==='fog')assert.ok(p.view().n<200);
 else assert.equal(accepted.state.battle.config.loadout.kitResonance['bhero:mungchi'].factor,1.5);
 for(let i=0;i<120;i++){p.step({tx:name==='fog'?4.4:0});resumed.step({tx:name==='fog'?4.4:0});}
 assert.deepEqual(p.checkpoint(),resumed.checkpoint());
 assert.equal(walletBalance(appCatalog,reopened2.game().wallet,W.coins),700);
 assert.equal(walletBalance(appCatalog,reopened2.game().wallet,W.relicTicket),0);
});
test('S9-B1-R old real campaign checkpoint stays usable; pending settlement is not an incompatible battle',async()=>{
 const adapter=createMemoryAdapter();
 adapter.raw(()=>structuredClone(old.cases.campaign));
 const app=await boot({adapter});
 assert.equal(app.status,'ready');
 const active=app.active(),record=usable(active);
 assert.ok(record);
 const a=restoreCampaignSession({content,checkpoint:record.state});
 const b=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(a.checkpoint()))});
 for(let i=0;i<90;i++){a.step({tx:0});b.step({tx:0});}
 assert.deepEqual(a.checkpoint(),b.checkpoint());
 assert.equal(usable({...active,kind:'pending-settlement'}),null);
 assert.deepEqual(app.active(),active);
});
