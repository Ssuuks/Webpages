import test from "node:test";
import assert from "node:assert/strict";
import { startScene, startBeforeStage, advanceScene, chooseScene, skipScene, completeScene, cancelStart } from "../src/domain/story/session.ts";
import { createOccurrences } from "../src/domain/story/triggers.ts";
import { emptyGameState, GameStateSchema, ActiveSchema } from "../src/contracts/state.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, T, fact } from "./fixtures/catalog-fixture.mjs";

const trigger = {kind:"before-stage",stageId:"s_one"};
const context = {runId:null,stageId:"s_one",alarmId:null,outcome:null,participants:[]};
const choice = {kind:"choice",options:[
  {id:"yes",text:"Yes",big:true,effects:[{kind:"bond-points",actorId:"hero",points:3}]},
  {id:"no",text:"No",big:false,effects:[]}
]};
const steps = [{kind:"narrate",text:"one"},choice,{kind:"narrate",text:"two"},choice,{kind:"fade",to:"black",ms:0}];
const scene=(id,extra={})=>({...makeCatalog().scenes[0],id,trigger,condition:T,startGuard:T,
  required:true,priority:0,repeat:"once",stale:null,latePolicy:"defer",skipPolicy:"finish",
  allowFormalReread:true,variants:[{id:"main",when:T,steps}],...extra});
const catalog=(...scenes)=>deepFreeze({...makeCatalog(),scenes});
const setup=c=>{
  const g=emptyGameState(17);
  g.roster.hero={level:1,rank:1,shards:0};
  g.relationship.hero={points:0,revealed:0,campIndex:0,plazaDay:null};
  return deepFreeze(createOccurrences(g,[{...trigger,context}],c));
};
const owners={addPoints(g,id,n){return {...g,relationship:{...g.relationship,[id]:{...g.relationship[id],points:g.relationship[id].points+n}}};}};
const ok=r=>{assert.equal(r.ok,true,JSON.stringify(r));assert.ok(GameStateSchema.safeParse(r.game).success);if(r.active)assert.ok(ActiveSchema.safeParse(r.active).success);return r;};
const bad=(r,reason)=>{assert.equal(r.ok,false);assert.equal(r.reason,reason);return r;};

test("U08-session: queue head, start guard, stage continuation and cancellation",()=>{
  const c=catalog(scene("a"),scene("b"),scene("optional",{required:false}));
  const g=setup(c);
  bad(startScene(g,null,"b",c),"blocked");
  bad(startScene(g,null,"missing",c),"invalid");
  const p=ok(startBeforeStage(g,null,"s_one",context,c));
  assert.equal(p.active.occurrenceId,"a");
  assert.deepEqual(p.active.continuation,{kind:"start-stage",stageId:"s_one"});
  const cancel=ok(cancelStart(p.game,p.active));
  assert.deepEqual(cancel.active.continuation,{kind:"hub"});
  assert.equal(cancel.game,p.game);
  bad(cancelStart(cancel.game,cancel.active),"invalid");
  bad(startScene(g,p.active,"optional",c),"busy");
  const locked=catalog(scene("a",{startGuard:fact("actor-owned","missing")}),scene("b"));
  bad(startScene(setup(locked),null,"a",locked),"locked");
  const waiting=ok(startBeforeStage(setup(locked),null,"s_one",context,locked));
  assert.equal(waiting.active,null);
});

test("U08-session: stale defer/recall/omit at start, no variant reselection",()=>{
  const cases=["defer","recall","omit"];
  for(const policy of cases){
    const c=catalog(scene("a",{stale:T,latePolicy:policy,recallVariantId:"recall",
      variants:[{id:"main",when:T,steps},{id:"recall",when:T,steps:[{kind:"narrate",text:"recall"}]}]}));
    const g=setup(c), r=startScene(g,null,"a",c);
    assert.equal(g.content.occurrences.a.variantId,"main");
    if(policy==="omit"){
      bad(r,"invalid");
      assert.deepEqual(r.game.content.queue,[]);
      assert.equal(r.game.content.occurrences.a,undefined);
      assert.deepEqual(r.game.content.history.a,{occurrenceId:"a",sceneId:"a",variantId:"main",finishedDay:0,read:false,skipped:false,omitted:true,choices:{}});
    }else{
      ok(r);assert.equal(r.game.content.occurrences.a.variantId,policy==="recall"?"recall":"main");
    }
  }
});

test("U08-session: choice identity, atomic answer/effect, skip stops at each unanswered choice",()=>{
  const c=catalog(scene("a")), g=setup(c), s=ok(startScene(g,null,"a",c));
  bad(advanceScene(g,s.active,"a",1,c),"invalid");
  bad(chooseScene(g,s.active,"a",0,"yes",c,owners),"invalid");
  const a=ok(advanceScene(g,s.active,"a",0,c));
  bad(advanceScene(g,a.active,"a",1,c),"invalid");
  bad(chooseScene(g,a.active,"a",1,"missing",c,owners),"invalid");
  bad(chooseScene(g,a.active,"a",1,"yes",c),"unsupported");
  const b=ok(chooseScene(g,deepFreeze(a.active),"a",1,"yes",c,owners));
  assert.equal(b.game.relationship.hero.points,3);
  assert.deepEqual(b.active.choices,{"1":"yes"});
  assert.equal(b.active.beat,2);
  assert.equal(g.relationship.hero.points,0);
  bad(chooseScene(b.game,b.active,"a",1,"yes",c,owners),"invalid");
  const stop=ok(skipScene(b.game,b.active,"a",2,c));
  assert.equal(stop.active.beat,3);
  const picked=ok(chooseScene(stop.game,stop.active,"a",3,"no",c,owners));
  const end=ok(skipScene(picked.game,picked.active,"a",4,c));
  assert.equal(end.active,null);
  assert.deepEqual(end.continuation,{kind:"hub"});
  assert.deepEqual(end.game.content.queue,[]);
  assert.deepEqual(end.game.content.history.a,{occurrenceId:"a",sceneId:"a",variantId:"main",finishedDay:0,read:false,skipped:true,omitted:false,choices:{"1":"yes","3":"no"}});
  assert.equal(end.game.relationship.hero.points,3);
});

test("U08-session: formal reread traverses recorded answers, new choices have no effect, skip preserves history",()=>{
  const c=catalog(scene("a")),g=setup(c);
  const h={occurrenceId:"a",sceneId:"a",variantId:"main",finishedDay:0,read:false,skipped:true,omitted:false,choices:{"1":"yes"}};
  const old=deepFreeze({...g,content:{...g.content,queue:[],occurrences:{},history:{a:h}}});
  let r=ok(startScene(old,null,"a",c));
  assert.equal(r.active.formal,"reread");assert.deepEqual(r.active.choices,{"1":"yes"});
  r=ok(advanceScene(r.game,r.active,"a",0,c));
  bad(chooseScene(r.game,r.active,"a",1,"yes",c,owners),"invalid");
  r=ok(advanceScene(r.game,r.active,"a",1,c));
  r=ok(skipScene(r.game,r.active,"a",2,c));assert.equal(r.active.beat,3);
  r=ok(chooseScene(r.game,r.active,"a",3,"yes",c,owners));
  assert.equal(r.game.relationship.hero.points,0);
  const skipped=ok(skipScene(r.game,r.active,"a",4,c));
  assert.equal(skipped.game.content.history.a,h);
  r=ok(advanceScene(r.game,r.active,"a",4,c));
  const read=ok(completeScene(r.game,r.active,"a",c));
  assert.equal(read.game.content.history.a.read,true);
  assert.equal(read.game.content.history.a.skipped,true);
  assert.deepEqual(read.game.content.history.a.choices,{"1":"yes","3":"yes"});
  bad(startScene(read.game,null,"a",c),"invalid");
});

test("U08-session: natural completion only after last beat, continuation is returned not executed, forbid skip",()=>{
  const c=catalog(scene("a",{skipPolicy:"forbid",variants:[{id:"main",when:T,steps:[{kind:"narrate",text:"done"}]}]}),scene("b"));
  const g=setup(c),s=ok(startBeforeStage(g,null,"s_one",context,c));
  bad(completeScene(s.game,s.active,"a",c),"invalid");
  bad(skipScene(s.game,s.active,"a",0,c),"locked");
  const p=ok(advanceScene(s.game,s.active,"a",0,c));
  const end=ok(completeScene(p.game,p.active,"a",c));
  assert.equal(end.active,null);
  assert.deepEqual(end.continuation,{kind:"start-stage",stageId:"s_one"});
  assert.deepEqual(end.game.content.queue,["b"]);
  assert.equal(end.game.content.history.a.read,true);
  assert.equal(end.game.content.history.a.skipped,false);
  assert.equal(end.game.counters,g.counters);
});
