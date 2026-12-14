// Generate real pre-fix G02 and campaign saves from the pinned #366 source.
// Regeneration requires the original commit (not a modified current snapshot).
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
export const SOURCE='89b97769da1d54c188e6aac4c68c566949330853';
const root=fileURLToPath(new URL('../../../',import.meta.url));
export async function generateV1(){
 const dir=mkdtempSync(join(tmpdir(),'squad-s9-old-'));
 try{
   const paths=execFileSync('git',['ls-tree','-r','--name-only',SOURCE,'squad/assets'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(p=>/\.(js|mjs|json)$/.test(p));
   assert.ok(paths.includes('squad/assets/battle/endless-product.js'),'pinned old source missing');
   const bytes=execFileSync('git',['archive','--format=tar',SOURCE,'--',...paths],{cwd:root,maxBuffer:64*1024*1024});
   execFileSync('tar',['-xf','-','-C',dir],{input:bytes});
   writeFileSync(join(dir,'package.json'),'{"type":"module"}');
   const load=p=>import(pathToFileURL(join(dir,'squad/assets',p)).href);
   const {newEndless,prepareLevel,BOSS_GAP,SIM}=await load('core.js');
   const {biomeOf}=await load('roster.js');
   const {makeEndlessProduct}=await load('battle/endless-product.js');
   const {createCampaignSession}=await load('battle/campaign-session.js');
   const {createProductBattleContent}=await load('battle/product.js');
   const {createApp}=await load('app/app.js');
   const {createCommands}=await load('app/commands.js');
   const {appCatalog}=await load('app/catalog.js');
   const {createMemoryAdapter}=await load('app/memory.js');
   const {WALLET_IDS:W}=await load('catalog/wallet-data.js');
   const {walletBalance}=await load('domain/wallet.js');
   const content=await createProductBattleContent();
   const ok=(r,label)=>assert.equal(r.ok,true,label+': '+JSON.stringify(r));
   const out={source:SOURCE,sim:SIM,cases:{},terminalFacts:{}};
   for(const name of ['resonance','fog','campaign','terminal']){
     const runId='s9-compat-'+name,source=name==='campaign'?'campaign':'endless';
     const adapter=createMemoryAdapter(),c=createCommands({catalog:appCatalog});
     let n=0;
     const seed=tx=>{
       tx.editProgress(p=>{p.maxL=61;p.endSeen=1;});
       if(name==='terminal')tx.run('M02',{type:'join-progress',autoLead:true},{internal:true});
       tx.run('M04',{type:'wallet.change',changes:[{id:W.coins,delta:1000},{id:W.relicTicket,delta:1}]},{internal:true});
       return {};
     };
     const app=await createApp({adapter,channel:null,lock:{acquire:async()=>true},handlers:{...c.handlers,seed},settlers:c.settlers,writerId:'old-'+name,newId:()=>runId+'-'+(++n),clock:()=>1000,log:null});
     ok(await app.dispatch({type:'seed'}),name+' seed');
     if(name==='terminal'){assert.ok(app.game().roster.members['mate:mungchi']);assert.ok(app.game().roster.members['mate:bori']);}
     let p,record;
     if(source==='endless'){
       const opt={seed:151,start:200,build:2,unl:3,...(['resonance','terminal'].includes(name)?{hero:{id:'mungchi',lv:5},pets:[{id:'bori',lv:5}],res:{mungchi:5,bori:5}}:{})};
       const screen=newEndless(opt);
       screen.speed=0;screen.arenaZ=120;
       for(const k of ['rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds'])screen[k]=[];
       if(name==='fog')screen.endless.mut=['fog','fog'];
       if(name==='terminal'){
         screen.speed=2;
         screen.endless.mut=['fog','fog'];
         // Old coin events include undefined optional k/a fields. A later actual
         // lucky size-2 crate replaces that presentation event without changing
         // the 75 earned coins. Keep the old P01 envelope genuinely admissible.
         screen.props=[
           {id:880,kind:'crate',x0:-1,x1:1,z:4,hp:1,reward:{type:'coin',v:75}},
           {id:881,kind:'crate',x0:-1,x1:1,z:8,hp:1,reward:{type:'lucky',size:2}},
         ];
         screen.rows=[{z:12,cells:[{x0:-5,x1:5,op:'add',v:-1000}]}];
       }
       p=makeEndlessProduct({content,screen,runId});
       record=()=>({v:3,sim:SIM,mode:'endless',id:runId,at:1000,L:screen.L,seed:151,start:200,fire:0,support:0,state:p.checkpoint()});
     }else{
       const level=prepareLevel(3,1);
       p=createCampaignSession({content,level,runId,biome:biomeOf(level.L).id,bossGap:BOSS_GAP,start:200});
       record=()=>({v:2,sim:SIM,id:runId,at:1000,L:level.L,cycle:1,attempt:level.attempt,start:200,fire:0,state:p.checkpoint()});
     }
     const active=()=>{const payload=record();return {kind:'battle',runId,source,payload,rng:payload.state.battle.rng};};
     ok(await app.dispatch({type:'run.launch',runId,source,mode:source,active:active(),...(source==='endless'?{supply:{cost:300,relicFree:true}}:{})}),name+' launch');
     if(name==='terminal'){
       for(let i=0;i<1800&&!p.result();i++)p.step({tx:0});
       assert.equal(p.result()?.outcome,'lost');
       const facts=p.settlementFacts();
       assert.equal(facts.crateCoins,75);
       assert.equal(facts.kills,0);assert.equal(facts.bank,0);
       out.terminalFacts[name]=JSON.parse(JSON.stringify({facts,result:p.result()}));
     }else for(let i=0;i<120;i++)p.step({tx:name==='fog'?4.4:0});
     const savedActive=active();
     const invalid=[];const scan=(v,k)=>{if(v===undefined||typeof v==='number'&&(!Number.isFinite(v)||Object.is(v,-0)))invalid.push([k,String(v)]);else if(v&&typeof v==='object')for(const [p,x] of Object.entries(v))scan(x,k+'.'+p);};scan(savedActive,'active');
     assert.deepEqual(invalid,[],name+' noncanonical checkpoint fields');
     ok(await app.checkpoint(savedActive),name+' checkpoint');
     const saved=app.active();
     assert.equal(saved.payload.state.battle.v,6);
     if(name!=='terminal')assert.equal(saved.payload.state.battle.clock.tick,120);
     if(source==='endless'){
       assert.equal(saved.payload.state.v,1);
       assert.equal(walletBalance(appCatalog,app.game().wallet,W.coins),700);
       assert.equal(walletBalance(appCatalog,app.game().wallet,W.relicTicket),0);
       if(['resonance','terminal'].includes(name)){
         assert.deepEqual(saved.payload.state.mode.coinSupport.resonance,{mungchi:5,bori:5});
         assert.equal(saved.payload.state.battle.config.loadout.kitResonance,undefined);
       }else{
         assert.deepEqual(saved.payload.state.mode.policy.endless.mut,['fog','fog']);
         assert.equal(saved.payload.state.battle.config.stage.edgeLoss,undefined);
         assert.equal(p.view().n,200);
       }
     }
     out.cases[name]=await adapter.read();
   }
   return out;
 }finally{rmSync(dir,{recursive:true,force:true});}
}
