import test from "node:test";
import assert from "node:assert/strict";
import { createOccurrences } from "../src/domain/story/triggers.ts";
import { emptyGameState, GameStateSchema } from "../src/contracts/state.ts";
import { deepFreeze } from "../src/contracts/schema.ts";
import { makeCatalog, T, fact } from "./fixtures/catalog-fixture.mjs";

const ctx = (extra={}) => ({runId:null,stageId:null,alarmId:null,outcome:null,participants:[],...extra});
const event = (kind,fields={},context=ctx()) => ({kind,...fields,context});
const win = (runId="run-1",stageId="s_one",extra={}) => event("after-win",{stageId},ctx({runId,stageId,outcome:"win",...extra}));
const scene = (id,trigger,extra={}) => ({...makeCatalog().scenes[0],id,trigger,condition:T,...extra});
const catalog = (...scenes) => deepFreeze({...makeCatalog(),scenes});
const occurrence = (g,id) => g.content.occurrences[id];
const ids = g => Object.keys(g.content.occurrences);
const variant = (id,when) => ({...makeCatalog().scenes[0].variants[0],id,when});
const history = o => ({occurrenceId:o.id,sceneId:o.sceneId,variantId:o.variantId,finishedDay:0,read:false,skipped:false,omitted:true,choices:{}});

test("U08-occ: input order, priority desc, id asc and append-only required queue",()=>{
  const m={kind:"milestone",milestoneId:"m_one"}, a={kind:"grant",actorId:"hero"};
  const c=catalog(scene("a_high",a,{priority:99}),scene("m_z",m,{priority:2}),
    scene("m_low",m,{priority:1}),scene("m_a",m,{priority:2}),
    scene("m_optional",m,{priority:3,required:false}),scene("old",a));
  const base=createOccurrences(emptyGameState(1),[event("grant",{actorId:"hero"})],catalog(scene("old",a)));
  const events=deepFreeze([event("milestone",{milestoneId:"m_one"}),event("grant",{actorId:"hero"})]);
  const out=createOccurrences(deepFreeze(base),events,c);
  assert.deepEqual(ids(out),["old","m_optional","m_a","m_z","m_low","a_high"]);
  assert.deepEqual(out.content.queue,["old","m_a","m_z","m_low","a_high"]);
  assert.deepEqual(base.content.queue,["old"]);
  assert.equal(out.counters,base.counters);
  assert.ok(GameStateSchema.safeParse(out).success);
});

test("U08-occ: all trigger kinds and exact key matching",()=>{
  const pairs=[
    [{kind:"before-stage",stageId:"s_one"},event("before-stage",{stageId:"s_one"}),"once"],
    [{kind:"after-win",stageId:"s_one"},win(),"run-1"],
    [{kind:"milestone",milestoneId:"m_one"},event("milestone",{milestoneId:"m_one"}),"once"],
    [{kind:"grant",actorId:"hero"},event("grant",{actorId:"hero"}),"once"],
    [{kind:"npc-stage",actorId:"hero",stage:"settled"},event("npc-stage",{actorId:"hero",stage:"settled"}),"once"],
    [{kind:"alarm",alarmId:"alarm",on:"resolved"},event("alarm",{alarmId:"alarm@2",alarmDefId:"alarm",on:"resolved"},ctx({alarmId:"alarm@2"})),"alarm@2"],
    [{kind:"bond-stage",actorId:"hero",stage:2},event("bond-stage",{actorId:"hero",stage:2}),"once"],
    [{kind:"camp",actorId:"hero",index:3},event("camp",{actorId:"hero",index:3}),"hero.3"],
    [{kind:"town-pool"},event("town-pool"),"d0"],
    [{kind:"feature-unlocked",featureId:"town"},event("feature-unlocked",{featureId:"town"}),"feature:town"],
  ];
  const repeatKinds=new Set(["after-win","alarm","camp","town-pool"]);
  const scenes=pairs.map(([t],i)=>scene("sc_"+i,t,{required:false,repeat:repeatKinds.has(t.kind)?"repeat":"once"}));
  const out=createOccurrences(emptyGameState(1),pairs.map(p=>p[1]),catalog(...scenes));
  assert.deepEqual(ids(out),pairs.map(([t,,key],i)=>"sc_"+i+(repeatKinds.has(t.kind)?"@"+key:"")));
  for(let i=0;i<pairs.length;i++) assert.equal(Object.values(out.content.occurrences)[i].triggerKey,pairs[i][2]);
  assert.ok(GameStateSchema.safeParse(out).success);
  assert.deepEqual(out.content.queue,[]);
  const no=[event("before-stage",{stageId:"s_two"}),win("run-2","s_two"),
    event("milestone",{milestoneId:"m_two"}),event("grant",{actorId:"other"}),
    event("npc-stage",{actorId:"hero",stage:"discovered"}),
    event("alarm",{alarmId:"alarm@3",alarmDefId:"alarm",on:"created"}),
    event("alarm",{alarmId:"other@3",alarmDefId:"other",on:"resolved"}),
    event("bond-stage",{actorId:"hero",stage:1}),event("camp",{actorId:"hero",index:2}),
    event("feature-unlocked",{featureId:"other"})];
  const g=emptyGameState(1);
  assert.equal(createOccurrences(g,no,catalog(...scenes)),g);
});

test("U08-occ: once/repeat dedup across pending and any terminal history; distinct run/day keys",()=>{
  const t={kind:"after-win",stageId:"s_one"};
  const c=catalog(scene("once",t),scene("repeat",t,{repeat:"repeat",required:false}),
    scene("daily",{kind:"town-pool"},{repeat:"repeat",required:false}));
  const events=[win(),win(),event("town-pool")];
  const one=createOccurrences(emptyGameState(1),events,c);
  assert.equal(createOccurrences(deepFreeze(one),events,c),one);
  const old=occurrence(one,"once"), repeated=occurrence(one,"repeat@run-1");
  const g={...one,counters:{...one.counters,day:1},content:{...one.content,queue:[],
    occurrences:{"daily@d0":occurrence(one,"daily@d0")},history:{once:history(old),"repeat@run-1":history(repeated)}}};
  const out=createOccurrences(deepFreeze(g),[win(),win("run-2"),event("town-pool")],c);
  assert.deepEqual(ids(out),["daily@d0","repeat@run-2","daily@d1"]);
  assert.deepEqual(out.content.queue,[]);
  assert.equal(out.content.history,g.content.history);
  assert.equal(occurrence(out,"daily@d1").createdDay,1);
});

test("U08-occ: condition fail closed, ordered variant selection and copied context",()=>{
  const t={kind:"after-win",stageId:"s_one"};
  const cond=fact("context-participant","hero");
  const unknown={kind:"not",child:fact("actor-owned","unknown")};
  const c=catalog(scene("closed",t,{condition:unknown}),scene("conditional",t,{condition:cond,
    variants:[variant("first",cond),variant("second",T),variant("main",T)]}),
    scene("fallback",t,{variants:[variant("no",unknown),variant("main",T)]}));
  const base=emptyGameState(1);
  const missing=createOccurrences(base,[win()],c);
  assert.deepEqual(ids(missing),["fallback"]);
  const ev=win("run-2","s_one",{participants:["hero"]});
  const out=createOccurrences(deepFreeze(missing),[ev],c);
  assert.equal(occurrence(out,"conditional").variantId,"first");
  assert.equal(occurrence(out,"fallback").variantId,"main");
  ev.context.participants.push("other");
  ev.context.runId="run-3";
  assert.deepEqual(occurrence(out,"conditional").context,ctx({runId:"run-2",stageId:"s_one",outcome:"win",participants:["hero"]}));
  assert.equal(createOccurrences(out,[win("run-4")],c),out);
});

test("U08-occ: only wins generate after-win; stale/startGuard handled elsewhere",()=>{
  const t={kind:"after-win",stageId:"s_one"};
  const blocked={kind:"not",child:T};
  const c=catalog(scene("defer",t,{startGuard:blocked,stale:T,latePolicy:"defer"}),
    scene("recall",t,{stale:T,latePolicy:"recall",recallVariantId:"recall_v",
      variants:[variant("recall_v",blocked),variant("main",T)]}),
    scene("omit",t,{stale:T,latePolicy:"omit"}));
  const g=emptyGameState(1);
  assert.equal(createOccurrences(g,[win("run-1","s_one",{outcome:"loss"}),win("run-2","s_one",{outcome:"aborted"})],c),g);
  const out=createOccurrences(g,[win()],c);
  assert.deepEqual(out.content.queue,["defer","omit","recall"]);
  assert.equal(occurrence(out,"recall").variantId,"main");
  assert.deepEqual(out.content.history,{});
});
