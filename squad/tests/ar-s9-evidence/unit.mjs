// S9 contract witnesses. Fixed small fixtures supplement, rather than replace, generated maps.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareLevel, buildSegment} from '../../assets/core.js';
import {createProductBattleContent,productRequiredAhead} from '../../assets/battle/product.js';
import {createBattle,restoreBattle} from '../../assets/battle/runtime.js';
import {projectCampaignStage} from '../../assets/battle/campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from '../../assets/battle/campaign-view.js';
import {boot,createMemoryAdapter,battleActive,campaignFacts,campaignCtx} from '../ar-a01/fixtures.mjs';
import {learnedOf} from '../../assets/store.js';
const content=await createProductBattleContent();
const ok = r => { assert.equal(r.ok,true,JSON.stringify(r)); return r; };
function session(rows,{troops=23,cap=500,kind='campaign'}={}) {
  const stage={rows,speed:10,window:{ahead:120,back:14},props:[],foes:[]};
  return createBattle({content,config:{runId:'s9-ops-'+kind,seed:19,squad:'bsquad:main',stage,
    initial:{troops,cap},mode:{kind,win:'none'},loadout:{specials:[],facilities:[],specialCap:3}}});
}
function crossed(b,tx,expected=1) {
  const out=[];
  for(let i=0;i<300&&out.length<expected&&!b.result();i++) {
    b.step({tx});
    out.push(...b.cues().filter(x=>x.kind==='gate'));
  }
  assert.equal(out.length,expected);
  return out;
}
const single=(op,value,z=10)=>({z,cells:[{op,value,x0:-5,x1:5}]});
const layout = op => [
  Array.from({length:60},(_,i)=>prepareLevel(i+1,2)),
  Array.from({length:80},(_,i)=>buildSegment(i+1,19,200,1,0,{bk:true,terrain:true,obs:true}))
].map((list,j)=>{
  const l=list.find(l=>l.rows.some(r=>r.cells.some(c=>op==='minus'?c.op==='add'&&c.v<0:c.op===op&&c.v>0)));
  assert.ok(l, 'expected natural '+op+' in mode '+j);
  const testCell=c=>op==='minus'?c.op==='add'&&c.v<0:c.op===op&&c.v>0;
  const r=l.rows.find(r=>r.cells.some(testCell)),c=r.cells.find(testCell);
  const p=projectCampaignStage(content,l,{endless:!!j}).stage.rows.find(x=>x.z===r.z);
  assert.ok(p.cells.some(x=>x.op===(op==='minus'?'add':op)&&x.value===c.v));
  return c.v;
});
for(const [id,label,op,value,after] of [
 ['F03-01','add','add',8,31],['F03-02','minus','add',-7,16],
 ['F03-03','mul','mul',3,69],['F03-04','div','div',4,6]
]){
 test(id+' generated campaign/endless operand and exact live gate outcome',()=>{
   const natural=layout(label);
   for(const [kind,v] of [['campaign',natural[0]],['endless',natural[1]]]){
     const c=crossed(session([single(op,v)],{kind}),0)[0];
     const n=op==='div'?Math.ceil(23/v):op==='mul'?23*v:23+v;
     assert.equal(c.n,Math.max(0,Math.min(500,n)));
   }
   const c=crossed(session([single(op,value)]),0)[0];
   assert.deepEqual([c.before,c.n],[23,after]);
   if(label==='minus'){
     const b=session([single(op,-25)]);assert.equal(crossed(b,0)[0].n,0);
     assert.equal(b.result().outcome,'lost');
   }
   if(op==='mul')assert.equal(crossed(session([single(op,30)],{cap:80}),0)[0].n,80);
   if(op==='div')assert.equal(crossed(session([single(op,99)]),0)[0].n,1);
 });
}
test('F03-06 three distinct positions select one cell and resume before crossing',()=>{
 const rows=[{z:22,cells:[{op:'add',value:-7,x0:-5,x1:-2},{op:'add',value:4,x0:-2,x1:2},{op:'mul',value:2,x0:2,x1:5}]}];
 for(const [cell,x,n] of [[0,-3.8,16],[1,0,27],[2,3.8,46]]){
  const b=session(rows);
  for(let t=0;t<73;t++)b.step({tx:x});
  const r=restoreBattle({content,checkpoint:JSON.parse(JSON.stringify(b.checkpoint()))});
  const original=crossed(b,x),restored=crossed(r,x);
  assert.deepEqual(restored,original);assert.deepEqual([original[0].cell,original[0].n],[cell,n]);
  assert.equal(r.view().field.row,1);
  assert.equal(r.digest(),b.digest());
 }
});

test('F04-25 generated wave-front saw motion and HUD projection stay on the authored half',()=>{
  const witnesses=new Map();
  for(const seed of [3,31]){
    const l=buildSegment(seed,7,200,1,0,{bk:true,terrain:true,obs:true});
    for(const s of l.saws??[]) {
      if(s.trap&&s.xa*s.xb>0&&l.chunks.some(c=>c.kind==='wave'&&Math.abs(s.z-c.z-20)<1e-8))
        witnesses.set(Math.sign(s.xa),{l,s});
    }
  }
  assert.deepEqual([...witnesses.keys()].sort(),[-1,1]);
  for(const [sign,{l,s}] of witnesses){
    const stage=projectCampaignStage(content,l,{endless:true}).stage;
    const row=stage.props.find(x=>x.def==='bprop:saw'&&x.z===s.z&&x.x===s.x);
    assert.deepEqual(row.sweep,{min:s.xa,max:s.xb,speed:s.spd,dir:s.dir});
    // Keep the original road, props and waves. Locate the authored saw when its real stage window activates it.
    stage.window={ahead:Math.max(96,productRequiredAhead(content,stage)),back:14};
    const b=createBattle({content,config:{runId:'half-saw-'+sign,seed:l.seed>>>0,squad:'bsquad:main',
      stage,initial:{troops:900,attackMul:3},mode:{kind:'endless',win:'none'},loadout:{specialCap:4,specials:[],facilities:[]}}});
    const view=newCampaignDisplay(l); const checked=[];
    const adapter={...b,rewardInfo:()=>null,settlementFacts:()=>null};
    for(let i=0;i<2600&&!b.result()&&checked.length<125;i++){
      b.step({tx:sign*-3.5});
      const saw=b.view().field.props.find(x=>x.def==='bprop:saw'&&x.z===s.z);
      if(!saw)continue;
      syncCampaignView(view,adapter);
      const projected=view.saws.find(x=>x.id===saw.id);
      assert.equal(projected.x,saw.x);
      assert.ok(saw.x>=s.xa-1e-6&&saw.x<=s.xb+1e-6);
      checked.push(saw.x);
    }
    assert.equal(checked.length,125);
    assert.ok(Math.max(...checked)-Math.min(...checked)>(s.xb-s.xa)/2);
  }
});

async function settleAt(app,L,runId){
 ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),
  day:{expectedDay:app.view().town.day}}));
 return ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L}),ctx:campaignCtx}}));
}
test('F12-06 unresolved first alert becomes a single passed notice on the next progression boundary',async()=>{
 const adapter=createMemoryAdapter(),app=await boot({adapter});
 for(let L=1;L<=5;L++)await settleAt(app,L,'evidence-level-'+L);
 assert.equal(app.game().defense.raid.done[5],undefined);
 const before=app.game().defense.raid.news.length;
 for(let L=6;L<=10;L++)await settleAt(app,L,'evidence-level-'+L);
 const d=app.game().defense;
 assert.ok(['pass','lost'].includes(d.raid.done[5]));
 assert.equal(d.raid.news.filter(x=>x.k===1&&x.how==='pass').length,1);
 assert.ok(d.raid.news.length>=before);
 const reopened=await boot({adapter});
 ok(await reopened.dispatch({type:'app.boot'}));
 assert.deepEqual(reopened.game().defense,d);
});
test('F15-13 L30 campaign settlement installs the first tower for free; replay/reopen does not mint another',async()=>{
 const adapter=createMemoryAdapter(),app=await boot({adapter});
 for(let L=1;L<=29;L++)await settleAt(app,L,'evidence-level-'+L);
 assert.equal(app.game().defense.fort.fac.tower??0,0);
 const parts=app.view().parts;
 const before=app.view().coins;
 await settleAt(app,30,'evidence-level-30');
 assert.equal(app.game().defense.fort.fac.tower,1);
 assert.equal(app.game().defense.fort.gift,1);
 assert.ok(app.view().coins>before && app.view().parts>=parts);
 const stored=await adapter.read();
 const reopened=await boot({adapter});ok(await reopened.dispatch({type:'app.boot'}));
 assert.equal(reopened.game().defense.fort.fac.tower,1);
 assert.deepEqual(reopened.game().wallet,stored.game.wallet);
 const dup=await reopened.settle({runId:'evidence-level-30',source:'campaign',payload:{type:'campaign',
     facts:campaignFacts('evidence-level-30',{L:30}),ctx:campaignCtx}});
 assert.equal(dup.already,true);assert.deepEqual(reopened.game().wallet,stored.game.wallet);
});

test('F18-02 F18-03 F18-05 campaign wallet, incremental stars, loss and best record agree through real settlement and reopen',async()=>{
 const adapter=createMemoryAdapter(),app=await boot({adapter});
 // Fixed terminal facts model support, ordinary win, failed retry and a lower repeat.
 // L1 coin law: win 12 + 5*stars + 1 kill-credit + 5 crates + 3 special; loss 3 + 1 + 5.
 const rows=[
  {id:'first',outcome:'won',end:60,expectedStars:1,newStars:1,coin:46,support:true,fail:0,best:60},
  {id:'lost',outcome:'lost',end:0,expectedStars:0,newStars:0,coin:9,support:false,fail:1,best:60},
  {id:'highest',outcome:'won',end:500,expectedStars:3,newStars:2,coin:76,support:false,fail:0,best:500},
  {id:'lower',outcome:'won',end:75,expectedStars:1,newStars:0,coin:26,support:true,fail:0,best:500}
 ];
 for(const n of rows){
  const runId='coin-'+n.id, before=app.view().coins;
  const send={runId,source:'campaign',payload:{type:'campaign',
     facts:campaignFacts(runId,{L:1,outcome:n.outcome,end:n.end,peak:Math.max(n.end,70)}),
     ctx:{...campaignCtx,support:n.support}}};
  ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',active:battleActive(runId),
    day:{expectedDay:app.view().town.day}}));
  const r=ok(await app.settle(send));
  assert.deepEqual([r.value.stars,r.value.newStars,app.view().coins-before],[n.expectedStars,n.newStars,n.coin]);
  const p=app.game().progress;
  assert.deepEqual([p.maxL,p.cur,p.best[1],p.fails[1]],[2,2,n.best,n.fail]);
  assert.equal(p.stars[1],n.best===60?1:3);
  assert.equal(app.hasReceipt(runId,'campaign'),true);
  const rev=app.revision;
  assert.equal(ok(await app.settle(send)).already,true);assert.equal(app.revision,rev);
 }
 const reopened=await boot({adapter});
 assert.deepEqual(reopened.game().progress,app.game().progress);
 assert.deepEqual(reopened.game().wallet,app.game().wallet);
});

test('F05-11 learned enemy is admitted into natural endless layouts and existing death area still hurts',()=>{
 const before=learnedOf({maxL:61,cyc:{2:{maxL:1}}});
 const after=learnedOf({maxL:61,cyc:{2:{maxL:36}}});
 assert.equal(!!before.firez,false);assert.equal(after.firez,true);
 const gen=(seed,learn)=>buildSegment(seed,19,200,1,0,{bk:true,terrain:true,obs:true,learn:Object.keys(learn)});
 let witness;
 for(let seed=1;seed<=80;seed++){
  assert.ok(!gen(seed,before).foes.some(x=>x.elite==='firez'));
  const a=gen(seed,after), foe=a.foes.find(x=>x.elite==='firez');
  if(foe){witness={seed,a,foe};break;}
 }
 assert.ok(witness,'natural endless fire enemy after learning');
 const p=projectCampaignStage(content,witness.a,{endless:true}).stage;
 assert.ok(p.foes.some(x=>x.def==='bfoe:firez'&&x.z===witness.foe.z));
 const b=createBattle({content,config:{runId:'fire-death',seed:88,squad:'bsquad:main',
  stage:{rows:[],props:[],foes:[{def:'bfoe:firez',x:0,z:5,hp:1,speed:0}],speed:8,window:{ahead:100,back:14}},
  mode:{kind:'endless',win:'none'},initial:{troops:130,attackMul:10},loadout:{specialCap:3,specials:[],facilities:[]}}});
 let death=false,life=false,damage=false;
 for(let i=0;i<130;i++){
   b.step({tx:0});
   death ||= b.cues().some(x=>x.kind==='kill'&&x.def==='bfoe:firez');
   life ||= b.view().telegraphs.some(x=>x.kind==='floorFire'&&x.radius===1.2);
   damage ||= b.cues().some(x=>x.kind==='loss'&&x.cause==='fire');
 }
 assert.deepEqual([death,life,damage],[true,true,true]);
});
