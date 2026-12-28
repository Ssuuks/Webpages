import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgress} from '../../assets/domain/progress.js';
import {createRoster} from '../../assets/domain/roster.js';
import {createDefense} from '../../assets/domain/defense.js';
import {createVillage} from '../../assets/domain/village.js';
import {createScene,reduceScene,sceneQuery,catalogScenePresentation} from '../../assets/domain/scene.js';
import {createRelationship,reduceRelationship,bondProjection} from '../../assets/domain/relationship.js';
import {createNotice,reduceNotice} from '../../assets/domain/notice.js';
import {narrativeProjection} from '../../assets/domain/narrative-context.js';
import {conditionValue,narrativeFacts} from '../../assets/domain/narrative-condition.js';
import {compileCatalog} from '../../assets/catalog/compile.js';
import {narrativeContracts} from '../../assets/catalog/narrative-data.js';
import * as C from '../../assets/chronicle.js';
import * as B from '../../assets/bond.js';
import {BOND_LINES,BOND_MEET,CAMP_LINES,SCENES} from '../../assets/story.js';
import {narrativeSceneId} from '../../assets/domain/scene.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {newsRows,newsHead,newsAction,inboxRows} from '../../assets/br.js';
import {newsFeed,newsSeenAt,newsReadByList} from '../../assets/newsview.js';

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
// The first unread village news as the town screen reads it.
function headOf(s){const d={...narrativeProjection(context(1,0)),town:{news:s.news,newsIds:s.newsIds,newsSerial:s.newsSerial}};const head=newsHead(d);return {...head,action:newsAction(d)};}
function notice(s,c,cmd){const x=reduceNotice(s,c,cmd);assert.equal(x.ok,true,JSON.stringify(x));return x;}
test('F26-01/02/03: no catalog-less legacy dialogue queue; state stays immutable',()=>{
  const fresh=context(1,0,[]);
  assert.equal(sceneQuery(fresh.scene,fresh).firstSortie,C.firstSortie(narrativeProjection(fresh)));
  const c=context(2,1,['mungchi']);
  const old=c.scene;
  scene(c,{type:'enqueue-scenes',where:{kind:'after'},continuation:{kind:'hub'}});
  assert.deepEqual(c.scene.queue,[]);
  assert.deepEqual(old,createScene());
  assert.equal(reduceScene(c.scene,c,{type:'start-scene',id:'missing',sessionId:'s0'}).ok,false);
  assert.deepEqual(c.scene,old);
});
test('F26-04/05/06: recording text is retired while records and graves stay queryable',()=>{
  const c=context(116,8);
  c.progress.cyc[2]={maxL:11,cur:11,stars:{},best:{},fails:{},roll:{}};
  const d=narrativeProjection(c),q=sceneQuery(c.scene,c);
  assert.deepEqual(q.records.map(x=>x.roll),q.records.map(x=>C.rollList(d,x.cycle)));
  assert.deepEqual(q.records.map(x=>x.graves),q.records.map(x=>C.gravesListed(d,x.cycle)));
  scene(c,{type:'enqueue-scenes',where:{kind:'ending',cycle:1}});
  assert.deepEqual(c.scene.queue,[]);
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
test('F27-03/04: daily plaza and camp answer score once; stale day, repeat and invalid answer are refused',()=>{
  const c=context(11,0);relation(c,{type:'init-camp'});
  c.village.town.day=5;
  relation(c,{type:'village-day',runId:'r5',day:5});
  const d=narrativeProjection(c),plaza=B.plazaInfo(d),camp=B.campInfo(d);
  assert.equal(reduceRelationship(c.relationship,c,{type:'tap-plaza',id:'mate:mungchi',day:4}).ok,false);
  assert.ok(plaza.who.length);
  const who=plaza.who[0].id,visit={type:'tap-plaza',id:'mate:'+who,day:5},before=B.peekBond(d,who).p;
  assert.equal(relation(c,visit).ok,true);
  assert.equal(B.peekBond(narrativeProjection(c),who).p,before+B.BOND.plaza);
  assert.equal(reduceRelationship(c.relationship,c,visit).ok,false);
  assert.ok(camp.due);
  const cmd={type:'answer-camp',day:5,id:'mate:'+camp.id,index:B.peekBond(narrativeProjection(c),camp.id).q,choice:999};
  assert.equal(reduceRelationship(c.relationship,c,cmd).ok,false);
  const asked=B.peekBond(narrativeProjection(c),camp.id);
  assert.equal(relation(c,{...cmd,choice:0}).ok,true);
  const told=B.peekBond(narrativeProjection(c),camp.id);
  assert.ok(B.BOND.camp.includes(told.p-asked.p));assert.equal(told.q,asked.q+1);
  assert.equal(reduceRelationship(c.relationship,c,{...cmd,choice:0}).ok,false);
});
test('bond pace: thresholds, talk weight, support point and stages opened under the old thresholds stay open',()=>{
  const c=context(),d=narrativeProjection(c);
  d.bond={mungchi:{p:0,s:1,t:-1,q:0},fox:{p:0,s:1,t:-1,q:0}};
  const m=d.bond.mungchi;
  for(const [p,lv] of [[39,1],[40,2],[119,2],[120,3],[239,3],[240,4],[399,4],[400,5]]){m.p=p;assert.equal(B.bondLv(d,'mungchi'),lv,`p=${p}`);}
  m.p=0;B.sortieBond(d,'mungchi',['fox']);
  assert.deepEqual([m.p,d.bond.fox.p],[2,1]);
  assert.equal(B.BOND.plaza,2);assert.deepEqual(B.BOND.camp,[4,8]);
  Object.assign(m,{p:32,s:3});
  assert.equal(B.bondLv(d,'mungchi'),3);
  const news=[];B.syncBond(d,news);
  assert.equal(m.s,3);assert.ok(!news.some(n=>n.id==='mungchi'));
  const info=B.bondInfo(d,'mungchi');
  assert.deepEqual([info.lv,info.next,info.ready,info.perks.deco],[3,240,false,'mate_mungchi']);
});
test('bond spoiler gates: points alone never open them, and every gate is a scene the product can show',()=>{
  const ids=new Set([...SCENES.map(x=>x.id),...appCatalog.list('narrative-scene').map(narrativeSceneId)]);
  const gates=[['cat',3,'narrative-scene:deulkkak'],['newt',4,'narrative-scene:c02p04_evidence'],['puppy',4,'narrative-scene:lastline'],['mungchi',4,'confession'],['sprite',4,'narrative-scene:c02p03_memorial'],['nabi',4,'narrative-scene:dawn2_2']];
  for(const [id,lv,need] of gates){
    assert.ok(ids.has(need),need);assert.equal(BOND_LINES[id][lv-1].need,need);
    const d={mates:{[id]:{lv:1,star:1,sig:0,res:0}},bond:{[id]:{p:9999,s:0,t:-1,q:0}},town:{place:{}},story:{seen:[]},maxL:116,cyc:{},endSeen:1};
    B.syncBond(d,[]);assert.equal(d.bond[id].s,lv-1,id);
    assert.equal(B.bondInfo(d,id).wait,need);
    d.story.seen.push(need);B.syncBond(d,[]);assert.equal(d.bond[id].s,5,id);
    // Points stay required once the scene has been seen.
    d.bond[id]={p:B.BOND.need[lv-1]-1,s:0,t:-1,q:0};B.syncBond(d,[]);assert.equal(d.bond[id].s,lv-1,id);
    // A stage that was already open is never taken back.
    d.story.seen=[];d.bond[id]={p:0,s:lv,t:-1,q:0};assert.equal(B.bondInfo(d,id).lv,lv);
  }
  for(const id of ['fox','penguin'])assert.ok(BOND_LINES[id].every(x=>!x.need),id);
  for(const [id,lines] of Object.entries(BOND_LINES))for(const x of lines)if(x.need)assert.ok(ids.has(x.need),id+' '+x.need);
});
test('Ttalkkak builds a bond by talking once settled, before joining the squad',()=>{
  const settled=BOND_MEET.click;
  assert.ok(appCatalog.get('narrative-scene',settled));
  const c=context(),d=narrativeProjection(c);
  assert.equal(B.bonding(d,'click'),false);assert.equal(B.peekBond(d,'click'),null);
  const guest={...c,scene:{...c.scene,seen:[...c.scene.seen,settled]}};
  const g=narrativeProjection(guest);
  assert.equal(Object.hasOwn(g.mates,'click'),false);
  assert.equal(B.bonding(g,'click'),true);assert.equal(B.bonding(g,'eutteum'),false);
  B.syncBond(g,[]);
  assert.equal(B.bondInfo(g,'click').lv,1);
  assert.deepEqual(B.bondInfo(g,'click').gains,{lead:0,sup:0,talk:2,camp:B.bondGains(g).camp});
  let day=0,who;
  for(;day<200;day++){guest.village.town.day=day;who=B.plazaInfo(narrativeProjection(guest)).who.find(x=>x.id==='click');if(who)break;}
  assert.ok(who,'Ttalkkak visits the campfire');
  const r=reduceRelationship(guest.relationship,guest,{type:'tap-plaza',id:'mate:click',day});
  assert.equal(r.ok,true);assert.equal(r.relationship.members['mate:click'].p,2);
  // Someone who has neither joined nor settled still cannot be talked to.
  assert.equal(reduceRelationship(c.relationship,{...c,village:guest.village},{type:'tap-plaza',id:'mate:eutteum',day}).ok,false);
});
test('campfire questions: all eleven have three, every gate exists, and settled Ttalkkak takes her turn before joining',()=>{
  const ids=new Set([...SCENES.map(x=>x.id),...appCatalog.list('narrative-scene').map(narrativeSceneId)]);
  assert.equal(Object.keys(CAMP_LINES).length,11);
  for(const [id,lines] of Object.entries(CAMP_LINES)){
    assert.equal(lines.length,3,id);
    for(const [q,line] of lines.entries()){
      if(line.need)assert.ok(ids.has(line.need),id+' '+line.need);
      const def=appCatalog.get('narrative-scene',`narrative-scene:br_${id}_camp_0${q+1}`);
      assert.equal(def.data.camp.choices.length,2,id);
      assert.equal(def.data.camp.choices.findIndex(x=>x.big),line.big,id+q);
    }
  }
  const c=context(20,5,['mungchi']);c.scene={...c.scene,seen:[BOND_MEET.click]};
  c.relationship={members:{'mate:mungchi':{p:0,s:1,t:-1,q:1}},campDay:0};
  const info=B.campInfo(narrativeProjection(c));
  assert.equal(info.due,true);assert.equal(info.id,'click');
  const r=reduceRelationship(c.relationship,c,{type:'answer-camp',id:'mate:click',day:5,index:0,choice:0});
  assert.equal(r.ok,true);assert.equal(r.relationship.members['mate:click'].p,8);assert.equal(r.relationship.members['mate:click'].q,1);
});
test('one talk opens one new daily scene, in order',()=>{
  const c=context(20,1),where={kind:'event',event:'daily:mungchi',limit:1};
  const r=reduceScene(c.scene,c,{type:'enqueue-scenes',where},appCatalog);
  assert.equal(r.ok,true);assert.deepEqual(r.scene.queue.map(x=>x.id),['narrative-scene:br_mungchi_daily_01']);
});
test('bond pace: support and campfire gains are shown only once they are open',()=>{
  const d={maxL:6,cyc:{},endSeen:0,town:{place:{}}};
  assert.deepEqual(B.bondGains(d),{lead:2,sup:0,talk:2,camp:null});
  assert.deepEqual(B.bondGains({...d,maxL:16}).camp,[4,8]);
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
test('F28-03/04: ordered bounded FIFO, exact head and duplicate event receipt',()=>{
  const c=context(1,0),cmd={type:'project-events',receiptId:'v1',events:Array.from({length:18},(_,i)=>entry('M05',{type:'VillageNotice',item:{k:'mig',n:i+1}}))};
  let s=notice(createNotice(),c,cmd).notice;
  assert.equal(s.news.length,16);assert.deepEqual(s.news.map(x=>x.n),Array.from({length:16},(_,i)=>i+3));
  const token=headOf(s).token;
  assert.equal(reduceNotice(s,c,{type:'ack-news',token:'stale'}).ok,false);
  s=notice(s,c,{type:'ack-news',token,action:{kind:'confirm'}}).notice;
  assert.equal(s.news.length,15);assert.equal(notice(s,c,cmd).already,true);
  assert.equal(reduceNotice(s,c,{type:'project-events',receiptId:'bad',events:[entry('M05',{type:'VillageNotice',item:{k:'invalid'}})]}).ok,false);
});

test('N03 news list: any shown row can be read, and confirm-rows leaves later news unread',()=>{
  const c=context(1,0),add=(id,list)=>({type:'project-events',receiptId:id,events:list.map(item=>entry('M05',{type:'VillageNotice',item}))});
  let s=notice(createNotice(),c,add('l1',[{k:'mig',n:1},{k:'joy',lv:1},{k:'mig',n:3}])).notice;
  const tokens=()=>newsRows({town:{news:s.news,newsIds:s.newsIds,newsSerial:s.newsSerial}}).map(x=>x.token);
  const [first,middle,last]=tokens();
  assert.equal(headOf(s).token,first);
  s=notice(s,c,{type:'ack-news',token:middle,action:{kind:'move',opened:true,destination:'town',targetId:null}}).notice;
  assert.deepEqual(tokens(),[first,last]);
  assert.equal(reduceNotice(s,c,{type:'ack-news',token:middle}).ok,false);
  s=notice(s,c,add('l2',[{k:'mig',n:4}])).notice;
  const shown={type:'ack-news',token:last,action:{kind:'confirm-rows',tokens:[first,middle,last]}};   // middle은 이미 읽었다
  s=notice(s,c,shown).notice;
  assert.deepEqual(s.news,[{k:'mig',n:4}]);
  assert.equal(reduceNotice(s,c,shown).ok,false);
  assert.equal(reduceNotice(s,c,{type:'ack-news',token:tokens()[0],action:{kind:'confirm-rows'}}).ok,false);
});
test('news of the removed decoration feature disappears from a save that already queued it',()=>{
  const c=context(1,0),s={...createNotice(),news:[{k:'deco',id:'desert_s1'},{k:'mig',n:2},{k:'deco',id:'desert_s2'}],newsIds:[1,2,3],newsSerial:3};
  const head=headOf(s);
  assert.deepEqual([head.news,head.remaining],[{k:'mig',n:2},0]);
  assert.deepEqual(notice(s,c,{type:'ack-news',token:head.token}).notice.news,[]);
});
test('opening a screen reads its own news only; bond news stays until its story is watched',()=>{
  const rows=[{k:'quest',L:4},{k:'bond',id:'fox',lv:1},{k:'bond',id:'bori',lv:1},{k:'send',id:'fox',to:0},{k:'lab',coin:3},{k:'mig',n:1}].map((news,i)=>({token:'t'+i,news}));
  assert.deepEqual(newsSeenAt(rows,'scrQuests'),['t0']);
  assert.deepEqual(newsSeenAt(rows,'scrSocial'),[],'opening the campfire is not watching the story');
  assert.deepEqual(newsSeenAt(rows,'scrSocial',id=>id!=='fox'),['t1']);
  assert.deepEqual(newsSeenAt(rows,'scrPet'),['t3']);
  assert.deepEqual(newsSeenAt(rows,'scrLab'),['t4']);
  assert.deepEqual(newsSeenAt(rows,'scrHero',()=>false),[]);
});
test('opening the news list reads only the rows that lead nowhere',()=>{
  const rows=[{k:'quest',L:4},{k:'fest',parts:10},{k:'gone'},{k:'fest',parts:10},{k:'bond',id:'fox',lv:1}].map((news,i)=>({token:'t'+i,news}));
  const feed=newsFeed(rows,t=>({destination:{t0:'quests',t4:'mate'}[t]??null}),()=>true);
  assert.deepEqual(newsReadByList(rows,feed),['t1','t2','t3']);
});
test('news list rows: newest first, repeats folded with totals, only open screens are buttons',()=>{
  const rows=[{k:'quest',L:4},{k:'fest',parts:10},{k:'mig',n:2},{k:'bond',id:'fox',lv:1},{k:'gone'},
    {k:'fest',parts:10},{k:'mig',n:3},{k:'lab',coin:3}].map((news,i)=>({token:'t'+i,news}));
  const to={t0:'quests',t3:'mate',t7:'lab'};   // t7: 연구소가 아직 메뉴에 없다
  const feed=newsFeed(rows,t=>({destination:to[t]??null}),opens=>opens!=='lab');
  assert.deepEqual(feed.map(x=>[x.token,x.kind,x.route?.opens??null]),
    [['t7','lab',null],['t6','mig',null],['t5','fest',null],['t3','bond','daily'],['t0','quest','quests']]);
  assert.deepEqual([feed[1].title,feed[1].desc],['새 이주민','5명이 마을에 왔어요']);
  assert.deepEqual([feed[2].title,feed[2].desc],['마을 축제 2번','부품 +20']);
  assert.match(feed[3].title,/인연 1단계$/);assert.equal(feed[3].mate,'fox');
  assert.equal(newsFeed(rows.slice(0,1),()=>({destination:'town',reason:'alarm'}),()=>true)[0].route.opens,'quests');
  assert.ok(feed.every(x=>x.title&&!x.title.includes(' — ')));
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

test('a scene left waiting under a trigger it no longer uses still opens where it plays now',()=>{
  // 20시 41분 moved from the L70 win to the L71 sortie. A save stopped between the two scenes holds the old entry.
  const id='narrative-scene:c02p05_records',c=context(116);
  Object.assign(c.progress,{endSeen:1,cycle:2,cyc:{2:{...structuredClone(createProgress()),maxL:71,cur:71}}});
  c.scene=structuredClone(c.scene);c.scene.seen=['narrative-scene:deulkkak'];
  c.scene.queue=[{id,sceneId:id,where:{kind:'after'},priority:0,recall:false,continuation:null}];
  assert.equal(sceneQuery(c.scene,c,appCatalog).nextId,null);
  scene(c,{type:'enqueue-scenes',where:{kind:'card',cycle:2,L:71},continuation:{kind:'card',cycle:2,L:71}},appCatalog);
  assert.deepEqual(c.scene.queue.filter(e=>e.id===id).map(e=>e.where.kind),['card']);
  assert.equal(sceneQuery(c.scene,c,appCatalog).nextId,id);
});

test('F28-02/04: real route acknowledgement, defer, stale target and acquisition projection',()=>{
  const c=context(1,0);
  let s=notice(createNotice(),c,{type:'project-events',receiptId:'route1',events:[
    entry('M02',{type:'MemberAcquired',id:'mate:fox',source:'call'}),
    entry('N02',{type:'VillageNotice',item:{k:'joy',lv:1}})]}).notice;
  assert.equal(s.acquisitions[0].id,'fox');
  const {token,action}=headOf(s);
  assert.equal(action.destination,'town');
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
  assert.deepEqual(catalog.list('narrative-scene').map(narrativeSceneId),[id]);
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

test('알림함: 확인한 소식은 지워지지 않고 끝난 것으로 남고, 합쳐서 20개를 넘으면 오래된 것부터 빠진다',()=>{
  const c=context(1,0),add=(id,from,n)=>({type:'project-events',receiptId:id,events:Array.from({length:n},(_,i)=>entry('M05',{type:'VillageNotice',item:{k:'mig',n:from+i}}))});
  const box=s=>inboxRows({town:{news:s.news,newsIds:s.newsIds,newsSerial:s.newsSerial,newsLog:s.newsLog,newsSeen:s.newsSeen}});
  let s=notice(createNotice(),c,add('a1',1,3)).notice;
  assert.deepEqual(box(s).map(x=>[x.news.n,x.unread,x.done]),[[3,true,false],[2,true,false],[1,true,false]]);
  s=notice(s,c,{type:'see-news',ids:[box(s)[0].id]}).notice;
  assert.deepEqual(box(s).map(x=>x.unread),[false,true,true]);
  s=notice(s,c,{type:'ack-news',token:headOf(s).token,action:{kind:'confirm'}}).notice;
  assert.deepEqual(box(s).map(x=>[x.news.n,x.unread,x.done]),[[3,false,false],[2,true,false],[1,false,true]]);
  s=notice(s,c,add('a2',4,30)).notice;
  assert.equal(box(s).length,20);
  assert.deepEqual([box(s)[0].news.n,box(s).at(-1).news.n],[33,14]);
  assert.equal(s.news.length,16);
});
test('알림함: 창으로 보여 준 해금 안내는 본 것으로 한 번만 남는다',()=>{
  const c=context(1,0),cmd={type:'log-notice',items:['class-engineer']};
  let s=notice(createNotice(),c,cmd).notice;
  s=notice(s,c,cmd).notice;
  assert.equal(s.newsLog.length,1);
  assert.equal(s.newsLog[0].n.k,'unlock');
  assert.deepEqual(s.newsSeen,[s.newsLog[0].id]);
  assert.equal(reduceNotice(s,c,{type:'log-notice',items:['nope']}).ok,false);
});

test('all camp answers are archived atomically, replay the selected reply, and do not pay twice',async()=>{
  const {createGame}=await import('../../assets/app/game.js');
  const {execute,narrativeCtx}=await import('../../assets/app/owners.js');
  const {campfirePastRecords}=await import('../../assets/townview.js');
  for(const [mate,questions] of Object.entries(CAMP_LINES))for(const [index,line] of questions.entries())for(const choice of [0,1]){
    // A single available talker; Click is deliberately only settled, not owned.
    const ctx=context(116,5,mate==='click'?[]:[mate]);
    ctx.progress.endSeen=1;
    ctx.scene={...ctx.scene,seen:[...new Set([...(line.need?[line.need]:[]),...(mate==='click'?[BOND_MEET.click]:[])])]};
    ctx.relationship={members:{['mate:'+mate]:{p:0,s:1,t:-1,q:index}},campDay:0};
    const base=structuredClone(createGame(appCatalog));
    for(const key of ['progress','roster','defense','village','relationship','scene'])base[key]=ctx[key];
    const cmd={type:'answer-camp',id:'mate:'+mate,day:5,index,choice};
    const id='narrative-scene:br_'+mate+'_camp_'+String(index+1).padStart(2,'0');
    const old=structuredClone(base),r=execute(appCatalog,base,'N02',cmd);
    assert.deepEqual(base,old,id);
    assert.equal(r.game.relationship.members[cmd.id].p,B.BOND.camp[choice===line.big?1:0],id);
    assert.equal(r.game.relationship.members[cmd.id].q,index+1,id);
    const saved=JSON.parse(JSON.stringify(r.game)), history=saved.scene.history[id];
    assert.equal(history.choices['0'],String(choice));
    assert.ok(saved.scene.seen.includes(id));
    const q=sceneQuery(saved.scene,narrativeCtx(appCatalog,saved,{active:null}),appCatalog);
    assert.ok(campfirePastRecords(appCatalog,new Set(q.past.map(x=>x.id)),mate).some(x=>narrativeSceneId(x)===id));
    const def=appCatalog.get('narrative-scene',id).data;
    const frames=catalogScenePresentation(id,appCatalog,history).lines;
    assert.equal(frames.at(-2).text,def.camp.choices[choice].choice);
    assert.equal(frames.at(-1).text,def.camp.choices[choice].reply);
    const replay=execute(appCatalog,saved,'N01',{type:'replay-scene',id,sessionId:'camp-replay'});
    assert.deepEqual(replay.game.app.sceneSession.frames,frames);
    const before=structuredClone(replay.game.relationship);
    let game=replay.game;
    for(let cursor=0;cursor<frames.length;cursor++)game=execute(appCatalog,game,'N01',{type:'advance-scene',id,sessionId:'camp-replay',cursor}).game;
    game=execute(appCatalog,game,'N01',{type:'complete-scene',id,sessionId:'camp-replay',cursor:frames.length}).game;
    assert.deepEqual(game.relationship,before);
    assert.deepEqual(game.scene,saved.scene);
    assert.throws(()=>execute(appCatalog,saved,'N02',cmd));
    assert.throws(()=>execute(appCatalog,saved,'N01',{type:'record-camp-answer',id:cmd.id,index,choice:1-choice}));
  }
});
