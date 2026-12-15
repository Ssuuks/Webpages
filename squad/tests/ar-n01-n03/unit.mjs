import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgress} from '../../assets/domain/progress.js';
import {createRoster} from '../../assets/domain/roster.js';
import {createDefense} from '../../assets/domain/defense.js';
import {createVillage} from '../../assets/domain/village.js';
import {createScene,reduceScene,sceneQuery,catalogScenePresentation,scenePresentationList} from '../../assets/domain/scene.js';
import {createRelationship,reduceRelationship,relationshipQuery,relationshipLines,bondProjection} from '../../assets/domain/relationship.js';
import {createNotice,reduceNotice,noticeQuery} from '../../assets/domain/notice.js';
import {narrativeProjection} from '../../assets/domain/narrative-context.js';
import {conditionValue,narrativeFacts} from '../../assets/domain/narrative-condition.js';
import {compileCatalog} from '../../assets/catalog/compile.js';
import {narrativeContracts} from '../../assets/catalog/narrative-data.js';
import * as C from '../../assets/chronicle.js';
import * as B from '../../assets/bond.js';

function context(maxL=11,day=0,ids=['mungchi','fox']){
  const progress=structuredClone(createProgress()),roster=structuredClone(createRoster()),village=structuredClone(createVillage());
  progress.maxL=maxL;village.town.day=day;
  roster.members=Object.fromEntries(ids.map(id=>['mate:'+id,{level:1,star:1,resonance:0}]));
  roster.deck.lead=ids.length?'mate:'+ids[0]:null;
  return {progress,roster,defense:createDefense(),village,relationship:createRelationship(),scene:createScene(),
    active:null,receipt:false,internal:true,wallet:{balance:()=>0}};
}
function scene(c,cmd,catalog){
  const out=reduceScene(c.scene,c,cmd,catalog);
  assert.equal(out.ok,true,JSON.stringify(out));
  c.scene=out.scene;c.active=out.active;return out;
}
const activeCmd=(c,type,extra={})=>({type,id:c.active.occurrenceId,sessionId:c.active.sessionId,cursor:c.active.cursor,...extra});
function relation(c,cmd){
  const out=reduceRelationship(c.relationship,c,cmd);
  assert.equal(out.ok,true,JSON.stringify(out));c.relationship=out.relationship;return out;
}
const entry=(owner,event)=>({owner,event});
function notice(s,c,cmd){const x=reduceNotice(s,c,cmd);assert.equal(x.ok,true,JSON.stringify(x));return x;}
test('F26-01/02/03: legacy queue order, recall, immutable input, stale session and replay',()=>{
  const fresh=context(1,0,[]);
  assert.equal(sceneQuery(fresh.scene,fresh).firstSortie,C.firstSortie(narrativeProjection(fresh)));
  const c=context(2,1,['mungchi']);
  const expected=C.dueScenes(narrativeProjection(c),{kind:'after'}).map(s=>s.id);
  assert.ok(expected.length);
  const old=c.scene;
  scene(c,{type:'enqueue-scenes',where:{kind:'after'},continuation:{kind:'hub'}});
  assert.deepEqual(c.scene.queue.map(e=>e.sceneId),expected);
  assert.deepEqual(old,createScene());
  assert.equal(reduceScene(c.scene,c,{type:'start-scene',id:'missing',sessionId:'s0'}).ok,false);
  for(let i=0;i<expected.length;i++){
    scene(c,{type:'start-scene',id:expected[i],sessionId:'s'+i});
    assert.ok(c.scene.seen.includes(expected[i]));
    const before=JSON.stringify(c.scene);
    assert.equal(reduceScene(c.scene,c,activeCmd(c,'skip-scene',{sessionId:'stale'})).ok,false);
    assert.equal(JSON.stringify(c.scene),before);
    const out=scene(c,activeCmd(c,'skip-scene'));
    if(i===expected.length-1)assert.deepEqual(out.continuation,{kind:'hub'});
  }
  const id=sceneQuery(c.scene,c).past.find(p=>p.seen)?.id;
  assert.ok(id);const before=c.scene;
  scene(c,{type:'replay-scene',id,sessionId:'replay'});
  const out=scene(c,activeCmd(c,'skip-scene'));
  assert.deepEqual(c.scene,before);assert.deepEqual(out.steps,[]);assert.deepEqual(out.events,[]);
});
test('F26-04/05/06: recording, ending continuation, records and graves match legacy queries',()=>{
  const c=context(116,8);
  c.progress.cyc[2]={maxL:11,cur:11,stars:{},best:{},fails:{},roll:{}};
  const d=narrativeProjection(c),q=sceneQuery(c.scene,c);
  assert.deepEqual(q.records.map(x=>x.roll),q.records.map(x=>C.rollList(d,x.cycle)));
  assert.deepEqual(q.records.map(x=>x.graves),q.records.map(x=>C.gravesListed(d,x.cycle)));
  for(const {sc,open} of C.pastList(d))if(open&&sc.kind==='tape')
    assert.equal(q.past.find(x=>x.id===sc.id)?.noise,C.tapeNoisy(d,sc.tape));
  scene(c,{type:'enqueue-scenes',where:{kind:'ending',cycle:1}});
  const expected=C.dueScenes(d,{kind:'ending',cycle:1}).map(s=>s.id);
  assert.deepEqual(c.scene.queue.map(e=>e.id),expected);
  for(const id of expected){
    scene(c,{type:'start-scene',id,sessionId:'ending-'+id});
    const out=scene(c,activeCmd(c,'skip-scene'));
    assert.ok(out.steps.every(x=>x.owner!=='M04'));
    if(!c.scene.queue.length)assert.deepEqual(out.continuation,{kind:'ending-ack',cycle:1});
  }
});
test('C01: unknown condition fails closed and cleared-level uses maxL minus one',()=>{
  const c=context(11,0),read=narrativeFacts(narrativeProjection(c),{});
  const missing={kind:'fact',fact:{kind:'not-registered'}};
  assert.equal(conditionValue({kind:'not',child:missing},read),undefined);
  assert.equal(read('metric',{kind:'max-cleared-level',cycle:1}),10);
});
test('F27-01/02: sortie, quest and defense points, owner-only commands and receipt replay',()=>{
  const c=context(),d=narrativeProjection(c);
  const cmd={type:'sortie-completed',runId:'r1',mode:'campaign',lead:'mate:mungchi',supports:['mate:fox']};
  B.sortieBond(d,'mungchi',['fox']);relation(c,cmd);
  assert.deepEqual(bondProjection(c.relationship),d.bond);
  const replay=reduceRelationship(c.relationship,{...c,receipt:true},cmd);
  assert.deepEqual(replay.relationship,c.relationship);assert.deepEqual(replay.events,[]);
  assert.equal(reduceRelationship(c.relationship,{...c,internal:false},cmd).ok,false);
  assert.equal(reduceRelationship(c.relationship,c,{...cmd,supports:['mate:mungchi']}).ok,false);
  c.village.quest[1]=1;relation(c,{type:'quest-completed',runId:'r1',lead:'mate:mungchi',level:1});
  const points=c.relationship.members['mate:mungchi'].p;
  relation(c,{type:'defense-completed',runId:'d1',lead:'mate:mungchi'});
  const e=narrativeProjection(c);e.bond.mungchi.p=points;B.raidBond(e,'mungchi');
  assert.equal(c.relationship.members['mate:mungchi'].p,e.bond.mungchi.p);
  const news=[];B.syncBond(e,news);
  const synced=relation(c,{type:'sync-relationship'});
  assert.deepEqual(bondProjection(c.relationship),e.bond);
  assert.deepEqual(synced.events.filter(x=>x.type==='VillageNotice').map(x=>x.item),news);
});
test('F27-03/04: daily plaza and camp query parity, stale day and invalid answer',()=>{
  const c=context(11,0);relation(c,{type:'init-camp'});
  c.village.town.day=5;
  relation(c,{type:'village-day',runId:'r5',day:5});
  const d=narrativeProjection(c),q=relationshipQuery(c.relationship,c);
  assert.deepEqual(q.plaza,B.plazaInfo(d));assert.deepEqual(q.camp,B.campInfo(d));
  assert.equal(reduceRelationship(c.relationship,c,{type:'tap-plaza',id:'mate:mungchi',day:4}).ok,false);
  assert.ok(q.plaza.who.length);
  const visit={type:'tap-plaza',id:'mate:'+q.plaza.who[0].id,day:5};
  const legacyTap=B.tapPlaza(d,q.plaza.who[0].id);
  assert.deepEqual(relation(c,visit).outcome,legacyTap);
  assert.equal(reduceRelationship(c.relationship,c,visit).ok,false);
  assert.ok(q.campToken);
  const cmd={type:'answer-camp',...q.campToken,choice:999};
  assert.equal(reduceRelationship(c.relationship,c,cmd).ok,false);
  const beforeAnswer=narrativeProjection(c);
  const legacyAnswer=B.answerCamp(beforeAnswer,0);
  assert.deepEqual(relation(c,{...cmd,choice:0}).outcome,legacyAnswer);
  assert.equal(reduceRelationship(c.relationship,c,{...cmd,choice:0}).ok,false);
});
test('F27-05/06: pair, victory and shout read-only legacy parity',()=>{
  const c=context(),s={members:{'mate:mungchi':{p:100,s:5,t:-1,q:0},'mate:fox':{p:100,s:5,t:-1,q:0}},campDay:-1};
  const d=narrativeProjection({...c,relationship:s}),q=relationshipLines(s,c,['mate:mungchi','mate:fox']);
  assert.deepEqual(q.pair,B.pairLine(d,['mungchi','fox']));
  assert.deepEqual(q.wins['mate:mungchi'],B.winLine(d,'mungchi'));
  assert.deepEqual(q.shouts['mate:fox'],B.shoutOf(d,'fox'));
  assert.deepEqual(relationshipQuery(s,c).members['mate:mungchi'],B.bondInfo(d,'mungchi'));
});
test('F28-01/02: acquisition and settlement are separate; no reward or repeated lead selection',()=>{
  const c=context(1,0),initial=createNotice(),cmd={type:'project-events',receiptId:'r1',events:[
    entry('M02',{type:'MemberAcquired',id:'mate:mungchi',source:'progress',cycle:1,L:1,runId:'r1'}),
    entry('M01',{type:'RunEnded',runId:'r1',coins:42,won:true})]};
  const x=notice(initial,c,cmd);assert.deepEqual(x.steps,[]);assert.deepEqual(initial,createNotice());
  let s=x.notice;assert.equal(s.acquisitions.length,1);assert.equal(s.results[0].coins,42);
  assert.equal(notice(s,c,cmd).already,true);
  const token=s.acquisitions[0].token;
  assert.equal(reduceNotice(s,c,{type:'ack-settlement',token,presented:true}).ok,false);
  const ack=notice(s,c,{type:'ack-acquisition',token,chooseLead:true});s=ack.notice;
  assert.deepEqual(ack.steps,[{owner:'M02',command:{type:'set-lead',id:'mate:mungchi'}}]);
  assert.deepEqual(notice(s,c,{type:'ack-acquisition',token,chooseLead:true}).steps,[]);
  assert.equal(reduceNotice(s,c,{type:'ack-settlement',token,presented:false}).ok,false);
  s=notice(s,c,{type:'ack-settlement',token,presented:true}).notice;
  assert.equal(s.acquisitions[0].settled,true);
  assert.equal(notice(s,c,{type:'ack-settlement',token,presented:true}).already,true);
});
test('F28-03/04: ordered bounded FIFO, exact head, read-only query and duplicate event receipt',()=>{
  const c=context(1,0),cmd={type:'project-events',receiptId:'v1',events:Array.from({length:18},(_,i)=>entry('M05',{type:'VillageNotice',item:{k:'mig',n:i+1}}))};
  let s=notice(createNotice(),c,cmd).notice;
  assert.equal(s.news.length,16);assert.deepEqual(s.news.map(x=>x.n),Array.from({length:16},(_,i)=>i+3));
  const snapshot=JSON.stringify(s),q=noticeQuery(s,c);
  assert.equal(JSON.stringify(s),snapshot);assert.ok(q.head);
  assert.equal(reduceNotice(s,c,{type:'ack-news',token:'stale'}).ok,false);
  s=notice(s,c,{type:'ack-news',token:q.head.token,action:{kind:'confirm'}}).notice;
  assert.equal(s.news.length,15);assert.equal(notice(s,c,cmd).already,true);
  assert.equal(reduceNotice(s,c,{type:'project-events',receiptId:'bad',events:[entry('M05',{type:'VillageNotice',item:{k:'invalid'}})]}).ok,false);
});

function fixtureCatalog(){
  const def=(key,data)=>({namespace:'narrative-scene',id:'narrative-scene:'+key,source:'fixture',data});
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:[
    {namespace:'mate',id:'mate:mungchi',source:'fixture',data:{}},
    def('choice',{title:'fixture choice',trigger:'event',condition:{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'Fixture'},priority:0,
      frames:[{who:'narr',text:'fixture',options:[{id:'yes',text:'yes',points:[{id:'mate:mungchi',points:3}],next:'narrative-scene:follow'}]}]}),
    def('follow',{title:'fixture follow',trigger:'followup',condition:{kind:'always'},priority:1,frames:[{who:'narr',text:'follow'}]}),
    def('defer-a',{title:'fixture deferred A',trigger:'event',condition:{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'Deferred'},priority:0,
      stale:{kind:'compare',metric:{kind:'village-day'},op:'eq',value:1},late:'defer',frames:[{who:'narr',text:'A'}]}),
    def('defer-b',{title:'fixture runnable B',trigger:'event',condition:{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'Deferred'},priority:1,
      frames:[{who:'narr',text:'B'}]}),
    def('next-event',{title:'fixture new event',trigger:'event',condition:{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'Next'},priority:0,
      frames:[{who:'narr',text:'next'}]}),
    def('omit',{title:'fixture omit',trigger:'event',condition:{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'Stale'},priority:0,
      stale:{kind:'compare',metric:{kind:'village-day'},op:'gte',value:1},late:'omit',frames:[{who:'narr',text:'omit'}]}),
    def('recall',{title:'fixture recall',trigger:'event',condition:{kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'Stale'},priority:1,
      stale:{kind:'compare',metric:{kind:'village-day'},op:'gte',value:1},late:'recall',frames:[{who:'narr',text:'initial'}],recallFrames:[{who:'narr',text:'recall'}]})
  ]},{schemas:{mate:{fields:{}},...narrativeContracts.schemas},variables:narrativeContracts.variables});
}
test('F26-03: C01 fixture choice, mandatory stop, effect step, followup and replay',()=>{
  const c=context(),cat=fixtureCatalog(),id='narrative-scene:choice';
  scene(c,{type:'enqueue-scenes',where:{kind:'event',event:'Fixture'},continuation:{kind:'hub'}},cat);
  scene(c,{type:'start-scene',id,sessionId:'c1'},cat);
  scene(c,activeCmd(c,'skip-scene'),cat);assert.equal(c.active.cursor,0);
  assert.equal(reduceScene(c.scene,c,activeCmd(c,'advance-scene'),cat).ok,false);
  assert.equal(reduceScene(c.scene,c,activeCmd(c,'choose-scene',{option:'bad'}),cat).ok,false);
  const cmd=activeCmd(c,'choose-scene',{option:'yes'}),chosen=scene(c,cmd,cat);
  assert.deepEqual(chosen.steps,[{owner:'N02',command:{type:'scene-points',id:'mate:mungchi',points:3}}]);
  assert.equal(reduceScene(c.scene,c,cmd,cat).ok,false);
  relation(c,chosen.steps[0].command);
  scene(c,activeCmd(c,'complete-scene'),cat);
  assert.equal(c.scene.queue[0].id,'narrative-scene:follow');
  scene(c,{type:'start-scene',id:'narrative-scene:follow',sessionId:'f1'},cat);
  const end=scene(c,activeCmd(c,'skip-scene'),cat);assert.deepEqual(end.continuation,{kind:'hub'});
  const before=c.scene;
  assert.equal(reduceScene(c.scene,c,{type:'replay-scene',id:'missing',sessionId:'bad'},cat).ok,false);
  scene(c,{type:'replay-scene',id,sessionId:'c2'},cat);
  assert.equal(sceneQuery(c.scene,c,cat).active.recordedChoice,'yes');
  assert.equal(reduceScene(c.scene,c,activeCmd(c,'choose-scene',{option:'yes'}),cat).ok,false);
  scene(c,activeCmd(c,'advance-scene'),cat);
  assert.deepEqual(scene(c,activeCmd(c,'complete-scene'),cat).steps,[]);
  assert.deepEqual(c.scene,before);assert.equal(c.relationship.members['mate:mungchi'].p,3);
});
test('F26-01/03: stale omit and recall are explicit candidate transitions',()=>{
  const c=context(),cat=fixtureCatalog();
  scene(c,{type:'enqueue-scenes',where:{kind:'event',event:'Stale'},continuation:{kind:'hub'}},cat);
  c.village.town.day=1;
  assert.equal(reduceScene(c.scene,c,{type:'start-scene',id:'narrative-scene:omit',sessionId:'stale'},cat).ok,false);
  const out=scene(c,{type:'reconcile-scenes'},cat);
  assert.equal(out.scene.history['narrative-scene:omit'].omitted,true);
  assert.equal(out.scene.queue[0].recall,true);
  scene(c,{type:'start-scene',id:'narrative-scene:recall',sessionId:'recall'},cat);
  assert.equal(sceneQuery(c.scene,c,cat).active.frame.text,'recall');
  assert.deepEqual(scene(c,activeCmd(c,'skip-scene'),cat).continuation,{kind:'hub'});
});

test('F28-02/04: real route acknowledgement, defer, stale target and acquisition projection',()=>{
  const c=context(1,0);
  let s=notice(createNotice(),c,{type:'project-events',receiptId:'route1',events:[
    entry('M02',{type:'MemberAcquired',id:'mate:fox',source:'call'}),
    entry('N02',{type:'VillageNotice',item:{k:'joy',lv:1}})]}).notice;
  const q=noticeQuery(s,c);
  assert.equal(q.acquisitions[0].id,'fox');
  assert.equal(q.head.action.destination,'town');
  const token=q.head.token;
  const later=notice(s,c,{type:'ack-news',token,action:{kind:'later'}});
  assert.deepEqual(later.notice,s);assert.equal(later.already,true);
  for(const action of [
    {kind:'move',opened:false,destination:'town',targetId:null},
    {kind:'move',opened:true,destination:'radio',targetId:null},
    {kind:'move',opened:true,destination:'town',targetId:'fox'}]){
    assert.equal(reduceNotice(s,c,{type:'ack-news',token,action}).ok,false);
  }
  s=notice(s,c,{type:'ack-news',token,action:{kind:'move',opened:true,destination:'town',targetId:null}}).notice;
  assert.equal(s.news.length,0);
  assert.equal(reduceNotice(s,c,{type:'ack-news',token}).ok,false);
});

test('F26 P1: deferred head cannot block B, hub, new trigger or replay; reactivation does not repeat route',()=>{
  const c=context(),cat=fixtureCatalog(),a='narrative-scene:defer-a',b='narrative-scene:defer-b',n='narrative-scene:next-event';
  scene(c,{type:'enqueue-scenes',where:{kind:'event',event:'Deferred'},continuation:{kind:'hub'}},cat);
  c.village.town.day=1;
  assert.equal(sceneQuery(c.scene,c,cat).nextId,b);
  assert.equal(reduceScene(c.scene,c,{type:'start-scene',id:a,sessionId:'locked'},cat).ok,false);
  const rec=scene(c,{type:'reconcile-scenes'},cat);
  assert.equal(rec.continuation,null);assert.deepEqual(rec.scene.queue.map(e=>e.id),[b,a]);
  assert.equal(rec.scene.queue[1].continuation,null);
  scene(c,{type:'start-scene',id:b,sessionId:'b'},cat);
  assert.deepEqual(scene(c,activeCmd(c,'skip-scene'),cat).continuation,{kind:'hub'});
  assert.equal(c.scene.queue.length,1);assert.equal(c.scene.queue[0].id,a);
  assert.equal(scene(c,{type:'reconcile-scenes'},cat).continuation,null);
  scene(c,{type:'replay-scene',id:b,sessionId:'rb'},cat);
  assert.equal(scene(c,activeCmd(c,'skip-scene'),cat).continuation,null);
  scene(c,{type:'enqueue-scenes',where:{kind:'event',event:'Next'},continuation:{kind:'hub'}},cat);
  assert.equal(sceneQuery(c.scene,c,cat).nextId,n);
  scene(c,{type:'start-scene',id:n,sessionId:'n'},cat);
  assert.deepEqual(scene(c,activeCmd(c,'skip-scene'),cat).continuation,{kind:'hub'});
  c.village.town.day=2;
  assert.equal(scene(c,{type:'reconcile-scenes'},cat).continuation,null);
  assert.equal(sceneQuery(c.scene,c,cat).nextId,a);
  scene(c,{type:'start-scene',id:a,sessionId:'a'},cat);
  assert.equal(scene(c,activeCmd(c,'skip-scene'),cat).continuation,null);
  assert.equal(c.scene.queue.length,0);
});
test('F26 P1: all deferred releases continuation once; completion also reconciles without explicit reconcile',()=>{
  const c=context(),cat=fixtureCatalog(),a='narrative-scene:defer-a',b='narrative-scene:defer-b';
  scene(c,{type:'enqueue-scenes',where:{kind:'event',event:'Deferred'},continuation:{kind:'hub'}},cat);
  c.village.town.day=1;
  // Direct start is allowed even before the explicit reconciliation.
  scene(c,{type:'start-scene',id:b,sessionId:'b-direct'},cat);
  assert.deepEqual(scene(c,activeCmd(c,'skip-scene'),cat).continuation,{kind:'hub'});
  assert.equal(c.scene.queue[0].id,a);
  assert.equal(scene(c,{type:'reconcile-scenes'},cat).continuation,null);
  const d=context();scene(d,{type:'enqueue-scenes',where:{kind:'event',event:'Deferred'},continuation:{kind:'hub'}},cat);
  // Simulate B already completed by an authoritative migrated checkpoint.
  d.scene={...d.scene,queue:d.scene.queue.filter(e=>e.id===a),seen:[b],history:{[b]:{sceneId:b,read:true}}};
  d.village.town.day=1;
  assert.deepEqual(scene(d,{type:'reconcile-scenes'},cat).continuation,{kind:'hub'});
  assert.equal(scene(d,{type:'reconcile-scenes'},cat).continuation,null);
  assert.equal(sceneQuery(d.scene,d,cat).nextId,null);
});
test('F26 P1: conflicting foreground continuation is not silently overwritten',()=>{
  const c=context(),cat=fixtureCatalog(),a='narrative-scene:defer-a',b='narrative-scene:defer-b';
  scene(c,{type:'enqueue-scenes',where:{kind:'event',event:'Deferred'},continuation:{kind:'hub'}},cat);
  c.scene={...c.scene,queue:c.scene.queue.filter(e=>e.id===a),seen:[b],history:{[b]:{sceneId:b,read:true}}};
  c.village.town.day=1;
  const cmd={type:'enqueue-scenes',where:{kind:'event',event:'Next'},continuation:{kind:'card',cycle:1,L:1}};
  const before=JSON.stringify(c.scene);
  assert.equal(reduceScene(c.scene,c,cmd,cat).ok,false);
  assert.equal(JSON.stringify(c.scene),before);
  assert.deepEqual(scene(c,{type:'reconcile-scenes'},cat).continuation,{kind:'hub'});
  scene(c,cmd,cat);
  scene(c,{type:'start-scene',id:'narrative-scene:next-event',sessionId:'next'},cat);
  assert.deepEqual(scene(c,activeCmd(c,'skip-scene'),cat).continuation,cmd.continuation);
});

test('catalog replacement owns trigger, text and replay identity; no legacy duplicate',()=>{
  const id='prologue',fresh=context(1,0,[]);
  const catalog=compileCatalog({schemaVersion:1,rulesVersion:1,profile:'product',definitions:[
    {namespace:'narrative-scene',id:'narrative-scene:'+id,source:'replacement fixture',data:{
      title:'NEW',trigger:'event',priority:0,condition:{kind:'always'},frames:[{who:'mungchi',text:'NEW',expression:'happy',visual:{background:'camp',actors:[{who:'mungchi',slot:'center',art:'clean:mungchi',expression:'happy'}]}}]
    }}]},narrativeContracts);
  assert.equal(catalogScenePresentation(id,catalog).lines[0].text,'NEW');
  assert.equal(scenePresentationList(catalog).filter(x=>x.id===id).length,1);
  scene(fresh,{type:'enqueue-scenes',where:{kind:'first'}},catalog);
  assert.ok(!fresh.scene.queue.some(x=>x.id===id));
  scene(fresh,{type:'enqueue-scenes',where:{kind:'event',event:'fixture'}},catalog);
  assert.deepEqual(fresh.scene.queue.map(x=>x.id),[id]);
  scene(fresh,{type:'start-scene',id,sessionId:'new'},catalog);
  assert.equal(fresh.active.frames[0].text,'NEW');
  scene(fresh,activeCmd(fresh,'advance-scene'),catalog);
  scene(fresh,activeCmd(fresh,'complete-scene'),catalog);
  const past=sceneQuery(fresh.scene,fresh,catalog).past.filter(x=>x.id===id);
  assert.equal(past.length,1);assert.equal(past[0].title,'NEW');
  scene(fresh,{type:'replay-scene',id,sessionId:'replay-new'},catalog);
  assert.equal(fresh.active.frames[0].text,'NEW');
});
