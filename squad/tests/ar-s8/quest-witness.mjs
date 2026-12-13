// Opt-in S9 witness: node --test squad/tests/ar-s8/quest-witness.mjs
// Real product battle sessions and A01/P01 owner settlement; no DOM/IndexedDB.
// Start from seeded legal progression. L17/L60 use unlocked +30 replay gear;
// this does not prove those goals on a first attempt or calibrate difficulty.
import assert from 'node:assert/strict';
import test from 'node:test';
import {prepareLevel, BOSS_GAP, START_N} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createProductBattleContent} from '../../assets/battle/product.js';
import {createCampaignSession, restoreCampaignSession} from '../../assets/battle/campaign-session.js';
import {campaignLaunchOptions} from '../../assets/mode/campaign.js';
import {newCampaignDisplay, syncCampaignView, campaignBotInput} from '../../assets/battle/campaign-view.js';
import {raidDue} from '../../assets/guard.js';
import {notesInfo} from '../../assets/quest.js';
import {createApp} from '../../assets/app/app.js';
import {createCommands} from '../../assets/app/commands.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {legacyView} from '../../assets/app/game.js';
import {createMemoryAdapter} from '../../assets/app/memory.js';
import {campaignCtx, battleActive} from '../ar-a01/fixtures.mjs';

const content=await createProductBattleContent();
const base=['mungchi',['bori','fox'],'pierce',15,'a'];
const bori=['bori',['mungchi','fox'],'pierce',20,'b'];
const frost=['mungchi',['bori','nabi'],'frost',20,'c'];
const replay17=['bori',['nabi','puppy'],'pierce',30,'h'];
const replay60=['nabi',['bori','puppy'],'rapid',30,'m'];
const presets={17:replay17,20:bori,25:frost,35:bori,50:bori,55:bori,60:replay60};
const targets={
 17:p=>p.reward?.k==='sniper',25:p=>p.reward?.k==='rocket',
 27:p=>['drum','roll'].includes(p.kind),33:p=>['wall','door','shutter'].includes(p.kind),
 35:p=>p.reward?.k==='rocket',60:p=>p.reward?.k==='sniper',
};
const levels=[4,9,13,17,20,25,27,29,30,33,34,35,39,50,52,55,57,60];
const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));return r;};
for(const L of levels)test('approved quest actual win and single settlement L'+L,async()=>{
 const [hero,pets,ammo,up,preset]=presets[L]??base;
 const level=prepareLevel(L,2),screen=newCampaignDisplay(level),runId='quest:'+L+':'+preset;
 let br=createCampaignSession({content,level,runId,biome:biomeOf(L).id,bossGap:BOSS_GAP,
   ...campaignLaunchOptions({start:START_N+2*up,fire:up,hero:{id:hero,lv:up===30?9:8,star:1},pets:pets.map(id=>({id,lv:10})),ammo},{cycle:2})});
 const adapter=createMemoryAdapter();
 const {handlers,settlers}=createCommands({catalog:appCatalog});
 const app=await createApp({adapter,handlers:{...handlers,'test.quest-progress':tx=>{
  tx.editProgress(p=>{
   const later=up===30;
   p.maxL=61;p.cur=60;p.stars=Object.fromEntries(Array.from({length:60},(_,i)=>[i+1,3]));p.endSeen=later?2:1;p.cycle=2;
   p.cyc[2]={maxL:later?61:L,cur:L,stars:Object.fromEntries(Array.from({length:later?60:L-1},(_,i)=>[i+1,later?3:1])),best:{},fails:{},roll:{}};
  });
  tx.run('M04',{type:'wallet.change',changes:[{id:'currency:coins',delta:500000}]},{internal:true});
  tx.run('M03',{type:'sync-defense'},{internal:true});
  const due=raidDue(legacyView(appCatalog,tx.game));
  if(due){
   const r=tx.run('M03',{type:'auto',c:due.c,k:due.k,rolls:Array(16).fill(0)},{internal:true});
   assert.equal(r.won,true,'fixture must clear the pre-existing horde');
  }
  return {};
 }},settlers,lock:{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}},
 channel:null,writerId:'quest-'+L,log:null});
 ok(await app.dispatch({type:'test.quest-progress'}));
 const before=notesInfo(app.view()).n;
 const active={...battleActive(runId),payload:br.checkpoint()};
 ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active,day:{expectedDay:app.view().town.day}}));
 for(let i=0;i<12000&&!br.result();i++){
  syncCampaignView(screen,br);
  const input=campaignBotInput(screen),match=targets[L],s=screen.squad;
  if(screen.phase==='run'&&match){
   const target=screen.props.find(p=>p.alive&&match(p)&&p.z>s.z+2&&p.z<s.z+42);
   if(target)input.tx=(target.x0+target.x1)/2;
  }
  if(L===4&&screen.phase==='run'&&s.z>115&&s.z<211)input.tx=3;
  if(L===17&&screen.phase==='run'&&s.z>491&&s.z<558)input.tx=4.25;
  if(L===29&&screen.phase==='run'&&level.fires.some(f=>Math.abs(f.z-s.z)<24))input.tx=4;
  br.step(input);
  if(i===749){
   const cp=JSON.parse(JSON.stringify(br.checkpoint()));
   ok(await app.checkpoint({...active,payload:cp}));
   br=restoreCampaignSession({content,checkpoint:(await adapter.read()).active.payload});
  }
 }
 const facts=br.settlementFacts();
 assert.equal(facts?.outcome,'won','production battle witness');
 const payload={type:'campaign',facts,ctx:{...campaignCtx,deck:[hero,...pets],runLead:hero},result:br.result()};
 ok(await app.settle({runId,source:'campaign',payload}));
 const persisted=await adapter.read();
 assert.equal(app.view().quest[L],1,'real M05 quest completion');
 assert.equal(notesInfo(app.view()).n,before+1);
 assert.equal(persisted.game.village.quest[L],1,'durable P01 state');
 const rev=app.revision;
 assert.equal((await app.settle({runId,source:'campaign',payload})).already,true);
 assert.equal(app.revision,rev);
 assert.equal(notesInfo(app.view()).n,before+1);
});
