// Existing C1 settlement authority + current main.js navigation, isolated DOM/route port.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {firstSettlementComplete,settledBy,P01_END} from '../../assets/c1.js';
const source=readFileSync(new URL('../../assets/main.js',import.meta.url),'utf8');
function segment(from,to){
 const start=source.indexOf(from),end=source.indexOf(to,start+from.length);
 assert.ok(start>=0&&end>start);
 return source.slice(start,end);
}
function fixture(maxL,history={}){
 const data={maxL},scene={history},calls=[];
 let callback,canPlay=true,route=false,routeKind=null,routeAfter=null;
 const joins=[];
 const env={data,joinAfter:null,newlyEarned:()=>joins,openJoin:id=>{calls.push(['join',id]);return true;},app:{game:()=>({scene,app:{sceneRoute:routeKind ? {route:{kind:routeKind}} : null}})},firstSettlementComplete,settledBy,
 continueSceneRoute:fn=>{routeAfter=fn;return route;},goTitle:(...args)=>calls.push(['title',...args]),
 townView:{showFirstReturn:()=>calls.push(['firstReturn'])},toast:t=>calls.push(['toast',t]),
 story:{playAfter:fn=>{calls.push(['story']);if(!canPlay)return false;callback=fn;return true;}}};
 const code=segment('function firstVillageUnlocked()','function renderTitle()')+
   segment('function playDueStory(fn) {','/* 이야기는 결과 화면 앞에서')+
   '\nreturn {firstVillageUnlocked,settlementPending,afterStory,storyBeforeResult,confirm:()=>{const fn=joinAfter;joinAfter=null;fn();}};';
 const api=new Function(...Object.keys(env),code)(...Object.values(env));
 return {api,data,scene,calls,joins,finish:()=>callback(),disableStory:()=>{canPlay=false;},setRoute:(kind=null)=>{route=true;routeKind=kind;},ackRoute:()=>{route=false;routeKind=null;routeAfter?.();}};
}
test('P01 battle progress and completed N01 scene are both required',()=>{
 for(const h of [{},{dawn1_1:{read:true}},{dawn1_1:{skipped:true}}])assert.equal(firstSettlementComplete(P01_END,{history:h}),false);
 const max=P01_END+1;
 assert.equal(firstSettlementComplete(max,{history:{}}),false);
 assert.equal(firstSettlementComplete(max,{history:{dawn1_1:{read:false,skipped:false}}}),false);
 assert.equal(firstSettlementComplete(max,{history:{dawn1_1:{read:true,omitted:true}}}),false);
 assert.equal(firstSettlementComplete(max,{history:{dawn1_1:{read:true}}}),true);
 assert.equal(firstSettlementComplete(max,{history:{dawn1_1:{skipped:true}}}),true);
});
test('settlement return waits for durable scene completion and does not start the next battle',()=>{
 const f=fixture(P01_END+1);
 assert.equal(f.api.settlementPending(),true);
 f.api.afterStory(()=>f.calls.push(['nextBattle']));
 assert.deepEqual(f.calls,[['story']]);
 f.scene.history.dawn1_1={read:true};
 f.finish();
 assert.deepEqual(f.calls,[['story'],['title',true],['firstReturn']]);
 assert.equal(f.api.settlementPending(),false);
});
test('no false village success if story is unavailable or not committed',()=>{
 const f=fixture(P01_END+1);f.disableStory();
 f.api.afterStory(()=>f.calls.push(['nextBattle']));
 assert.deepEqual(f.calls,[['story'],['title',true],['toast','정착 시나리오 완료 필요']]);
 const g=fixture(P01_END+1);g.api.afterStory(()=>g.calls.push(['nextBattle']));g.finish();
 assert.deepEqual(g.calls,f.calls);
});
test('normal progression and existing persisted scene route are preserved',()=>{
 const f=fixture(P01_END);f.disableStory();f.api.afterStory(()=>f.calls.push(['nextBattle']));
 assert.deepEqual(f.calls,[['story'],['nextBattle']]);
 const g=fixture(P01_END+1,{dawn1_1:{skipped:true}});g.disableStory();g.api.afterStory(()=>g.calls.push(['nextBattle']));
 assert.deepEqual(g.calls,[['story'],['nextBattle']]);
 const h=fixture(P01_END+1);h.setRoute();h.api.afterStory(()=>h.calls.push(['nextBattle']));assert.deepEqual(h.calls,[]);
});

test('a hub acknowledgement preserves the requested next battle without skipping authored story',()=>{
 const f=fixture(2);
 f.setRoute('hub');f.api.afterStory(()=>f.calls.push(['nextBattle']));
 assert.deepEqual(f.calls,[]);
 f.ackRoute();assert.deepEqual(f.calls,[['story']]);
 f.finish();assert.deepEqual(f.calls,[['story'],['nextBattle']]);
});

test('after a win the story and every join finish before the result opens',async()=>{
 const f=fixture(2);f.joins.push('mungchi','bori');
 let opened=false;const result=f.api.storyBeforeResult().then(()=>{opened=true;});
 const tick=()=>new Promise(r=>setTimeout(r,0));
 await tick();assert.deepEqual(f.calls,[['story']]);assert.equal(opened,false);
 f.finish();await tick();assert.deepEqual(f.calls,[['story'],['join','mungchi']]);assert.equal(opened,false);
 f.joins.shift();f.api.confirm();await tick();assert.deepEqual(f.calls.at(-1),['join','bori']);assert.equal(opened,false);
 f.joins.shift();f.api.confirm();await result;assert.equal(opened,true);
 const g=fixture(2);g.disableStory();await g.api.storyBeforeResult();assert.deepEqual(g.calls,[['story']],'nothing to tell opens the result at once');
});
