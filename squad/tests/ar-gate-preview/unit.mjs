import test from 'node:test';
import assert from 'node:assert/strict';
import {battle,run,kinds,restore} from '../ar-cd-e05bc/helpers.mjs';
import {contentOf} from '../ar-cd-e05bc/content.mjs';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
const modifier=(key,effects)=>({namespace:'bmod',id:'bmod:'+key,source:'test',data:{label:key,maxLv:1,effects}});
const content=await contentOf({battle:[
  modifier('previewshare',[{kind:'gate.bonus',of:'gain',value:[.1]}]),
  modifier('previewreduce',[{kind:'gate.reduce',value:[.5]}]),
  modifier('previewgain',[{kind:'gain.mul',causes:['rally'],value:[2]}]),
  modifier('previewignored',[{kind:'gain.mul',causes:['skill'],value:[100]}]),
]});
const row=(op,value,extra={})=>({z:6,cells:[{x0:-5,x1:5,op,value,...extra}]});
const mods=(bt,keys)=>assert.ok(bt.command({kind:'setMods',add:keys.map(mod=>({mod:'bmod:'+mod,src:'test:preview'}))}).ok);
function compare(op,value,keys,expect){
  const bt=battle({content,stage:{speed:3,rows:[row(op,value)]}});
  if(keys.length)mods(bt,keys);
  const d=bt.digest(), cp=bt.checkpoint();
  const forecast=bt.view().gatePreviews;
  assert.equal(forecast.length,1);assert.equal(forecast[0].n,expect);
  assert.equal(bt.digest(),d);assert.deepEqual(bt.checkpoint(),cp);assert.ok(Object.isFrozen(forecast[0]));
  const again=restore(cp,content);assert.deepEqual(again.view().gatePreviews,forecast);
  const [gate]=kinds(run(bt,160),'gate');assert.equal(gate.n,expect);assert.equal(bt.view().gatePreviews.length,0);
}
test('near gate previews match runtime flat/share rally bonuses, cause filters, cap, loss reductions and divisors',()=>{
  compare('add',100,['previewshare'],120);
  compare('add',2,['xbonus','previewshare','previewgain','previewignored'],20);
  compare('mul',2,['xbonus','previewshare','previewgain'],28);
  compare('add',290,['xbonus','previewgain'],300);
  compare('add',-9,['xbonus','previewreduce'],5);
  compare('div',3,['previewreduce'],7);
  compare('add',-10,['xbonus'],0);
  compare('add',0,['xbonus'],10);
});
test('preview reflects actual static drain, remains independent for each lane, and reaches the display state',()=>{
  const cells=[{x0:-5,x1:0,op:'add',value:4},{x0:.01,x1:5,op:'mul',value:2}];
  const bt=battle({content,squad:'bsquad:still',stage:{speed:0,rows:[{z:8,cells}],foes:[{z:9,x:-2,def:'bfoe:thief'}]}});
  mods(bt,['previewreduce','previewshare']);
  run(bt,180);
  const v=bt.view(),left=v.gatePreviews[0],right=v.gatePreviews[1];
  assert.equal(left.value,-2);assert.equal(left.n,v.n-1);
  assert.equal(right.n,v.n*2+Math.ceil(v.n*.1));
  const level={L:1,speed:0,rows:[{z:8,cells:cells.map(c=>({...c,v:c.value}))}]};
  const screen=newCampaignDisplay(level);syncCampaignView(screen,bt);
  assert.equal(screen.rows[0].cells[0].v,-2);assert.equal(screen.rows[0].cells[0].previewN,left.n);
  assert.equal(screen.rows[0].cells[1].previewN,right.n);
  assert.equal(screen.rows[0].cells[1].previewTick,v.tick);
});
test('preview tracks shot-gate live values up to the crossing without changing the gate state',()=>{
  const bt=battle({squad:'bsquad:main',content,stage:{speed:2,rows:[{...row('add',2,{shot:{per:3,step:1,cap:8}}),z:14}]}});
  mods(bt,['previewshare']);let last=null,cross=null,raised=false;
  for(let i=0;i<500&&!cross;i++){
    const p=bt.view(),g=p.gatePreviews[0];
    if(g){last=g;assert.equal(g.value,p.gates[0]?.value??2);if(g.value>2)raised=true;}
    bt.step();cross=bt.cues().find(c=>c.kind==='gate');
  }
  assert.ok(raised);assert.equal(last.value,cross.value);assert.equal(last.n,cross.n);
});

test('Mungchi campaign preview includes the actual +1 passive on a +10 gate',async()=>{
  const {createProductBattleContent}=await import('../../assets/battle/product.js');
  const {createCampaignSession}=await import('../../assets/battle/campaign-session.js');
  const {prepareC01CampaignLevel}=await import('../../assets/mode/c01-campaign.js');
  const {BOSS_GAP}=await import('../../assets/core.js');
  const content=await createProductBattleContent();
  const level=structuredClone(prepareC01CampaignLevel(60));
  for(const key of ['rows','foes','props','saws','rocks','mines','fires','winds','divs'])level[key]=[];
  level.rows=[{id:1,z:8,done:false,chosen:-1,ng:100,src:'gate',kind:'plain',cells:[{op:'add',acc:0,hitT:-9,x0:-5,x1:5,v:10,v0:10,cap:10,step:0}]}];
  const bt=createCampaignSession({content,level,runId:'preview-mungchi',biome:'forest',bossGap:BOSS_GAP,start:100,hero:{id:'mungchi',lv:1},growthV3:true});
  const screen=newCampaignDisplay(level);syncCampaignView(screen,bt);
  assert.equal(screen.rows[0].cells[0].previewN,111);
  const [gate]=kinds(run(bt,500),'gate');assert.equal(gate.n,111);
});

test('endless road uses the same projection and does not carry preview results across a row',()=>{
  const bt=battle({content,mode:{win:'none',kind:'endless'},stage:{speed:3,rows:[row('add',2),{...row('div',3),z:9}]}});
  mods(bt,['xbonus','previewreduce']);
  assert.deepEqual(bt.view().gatePreviews.map(g=>g.n),[15,7]);
  let first=null;
  for(let i=0;i<160&&!first;i++){bt.step();first=bt.cues().find(c=>c.kind==='gate');}
  assert.equal(first.n,15);
  assert.deepEqual(bt.view().gatePreviews.map(g=>g.n),[10]);
  const [second]=kinds(run(bt,160),'gate');assert.equal(second.n,10);
});
