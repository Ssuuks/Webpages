import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=process.argv[2]??process.cwd();
const get=p=>import(pathToFileURL(root+'/squad/assets/'+p+'.js'));
const [core,{biomeOf},{createProductBattleContent},{createCampaignSession,restoreCampaignSession},{newCampaignDisplay,syncCampaignView,campaignBotInput},{createRaidSession},{makeEndlessProduct}]=await Promise.all(['core','roster','battle/product','battle/campaign-session','battle/campaign-view','battle/raid-session','battle/endless-product'].map(get));
const content=await createProductBattleContent();
function run(name,b,steps,step){
 const h=createHash('sha256');let i=0,run=b;
 for(;i<steps&&!run.result();i++){
  const next=step(run,i);if(next)run=next;
  h.update(JSON.stringify(run.cues()));
  if(i%97===0)h.update(JSON.stringify([run.facts(),run.view()]));
 }
 console.log(JSON.stringify({name,steps:i,hash:h.digest('hex'),result:run.result(),state:run.checkpoint?.()} , (k,v)=> k==='state'?createHash('sha256').update(JSON.stringify(v)??'').digest('hex'):v));
}
for(const [L,c] of [[9,1],[60,2],[20,3]]){
 const level=core.prepareLevel(L,c), id='camp:'+L+':'+c;
 const b=createCampaignSession({content,level,runId:id,kind:['campaign','learning','patrol'][c-1],biome:biomeOf(L).id,bossGap:core.BOSS_GAP,start:L===60?72:300,fire:20,hero:{id:'bori',lv:8,charge:100},supports:[{id:'fox',lv:9},{id:'puppy',lv:9},{id:'nabi',lv:9}],ammo:[{id:'pierce'}]});
 const screen=newCampaignDisplay(level);
 run(id,b,11000,(x,i)=>{syncCampaignView(screen,x);x.step(campaignBotInput(screen));if(i===749)return restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(x.checkpoint()))});});
}
for(const fix of [false,true]){
 const level=core.buildRaid(1,1,{fix}), screen=core.newRaid({k:1,c:1,n:120,gun:3,armor:3,fix,fixedFront:!fix,facilities:['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar'].map((id,i)=>({id,level:2,active:i!==7}))});
 const b=createRaidSession({content,level,screen,runId:'raid:'+fix,biome:biomeOf(level.L).id,bossGap:core.BOSS_GAP,armorPerLevel:core.RAID.armor});
 run('raid:'+fix,b,4300,(x)=>x.step({dir:0,skill:true}));
}
const p=makeEndlessProduct({content,screen:core.newEndless({seed:531,start:300,fire:20,build:2,unl:3,gun:'rifle',ammoOpen:['pierce','rapid','frost']}),runId:'endless'});
const h=createHash('sha256');let offers=0,ticks=0,runE=p;
for(;ticks<15000&&!runE.session.result()&&offers<2;ticks++){
 runE.step(campaignBotInput(runE.screen));h.update(JSON.stringify(runE.session.cues()));
 if(ticks%97===0)h.update(JSON.stringify(runE.checkpoint()));
 if(runE.facts().phase==='offer'){
  runE=makeEndlessProduct({content,checkpoint:JSON.parse(JSON.stringify(runE.checkpoint())),runId:'endless'});
  assert.ok(runE.choose(0));offers++;
 }
}
console.log(JSON.stringify({name:'endless',ticks,offers,hash:h.digest('hex'),final:createHash('sha256').update(JSON.stringify(runE.checkpoint())).digest('hex')}));
