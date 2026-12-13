// Actual main.js with DOM/IndexedDB doubles; fault only the route acknowledgement.
import assert from 'node:assert/strict';
import {install} from './dom-stub.mjs';
import {installPersistentStorage} from './idb-stub.mjs';
import {createIndexedDbAdapter} from '../../assets/persistence/idb.js';
import {createApp} from '../../assets/app/app.js';
import {createCommands} from '../../assets/app/commands.js';
import {appCatalog} from '../../assets/app/catalog.js';

const [file,mode]=process.argv.slice(2);
const route=mode==='card'?{kind:'card',cycle:2,L:1}:{kind:'ending',cycle:1};
install();
let failures=0,armed=false;
installPersistentStorage(file,{fault:(k,v)=>{
  if(!armed||k!=='current'||v?.commands?.at(-1)?.outcome?.value!==null)return null;
  if(v.game?.app?.sceneRoute===null&&globalThis.__squad?.app.game().app.sceneRoute&&++failures===1)return 'QuotaExceededError';
  return null;
}});
const c=createCommands({catalog:appCatalog});
const app=await createApp({adapter:createIndexedDbAdapter({indexedDB}),catalog:appCatalog,channel:null,
  lock:{acquire:async()=>true},handlers:{...c.handlers,seed(tx){
    tx.editProgress(p=>{p.maxL=61;p.cur=60;p.endSeen=mode==='card'?1:0;p.cycle=mode==='card'?2:1;
      if(mode==='card')p.cyc[2]={maxL:60,cur:1,stars:{},best:{},fails:{},roll:{}};});
    return {};
  }},settlers:c.settlers,log:null});
async function send(cmd){const r=await app.dispatch(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;}
await send({type:'seed'});
await send({type:'scene.enqueue',where:route});
for(let n=0;n<12 && !app.game().app.sceneRoute;n++){
  const id=app.game().scene.queue.find(x=>!app.game().scene.seen.includes(x.id))?.id;
  assert.ok(id,'queued scene');
  const sessionId='seed-scene-'+n;
  await send({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}});
  await send({type:'scene.finish',id,sessionId,read:false});
}
const routeId=app.game().app.sceneRoute?.id;
assert.ok(routeId);
const el=id=>document.getElementById(id);
const buttons=[];
el('noticeBtns').appendChild=b=>{buttons.push(b);return b;};
let frames=0;
const grid=[];
el('levelGrid').appendChild=b=>{grid.push(b);return b;};
const click=id=>el(id).__fire('click');
const wait=async check=>{
  for(let n=0;n<250;n++){
    if(check())return;
    for(const f of globalThis.__raf.splice(0))f(1000+16.7*frames++);
    await new Promise(r=>setTimeout(r,10));
  }
  assert.ok(check(),JSON.stringify({notice:el('noticeTitle').textContent,failures,mode:globalThis.__squad?.mode,
    route:globalThis.__squad?.app.game().app.sceneRoute,session:globalThis.__squad?.app.game().app.sceneSession?.occurrenceId}));
};
armed=true;
await import('../../assets/main.js');
const sq=globalThis.__squad;
await wait(()=>el('noticeTitle').textContent==='이야기 진행을 아직 저장하지 못했어요'&&!el('scrNotice').hidden);
assert.equal(failures,1);
assert.equal(sq.mode,mode);
assert.equal(sq.app.game().app.sceneRoute?.id,routeId);
assert.equal(sq.app.active(),null);
const rev=sq.app.revision;
const wallet=JSON.stringify(sq.app.game().wallet);
const ep=sq.app.game().progress.endSeen;
buttons.findLast(b=>b.textContent==='다시 저장').__fire('click');
await wait(()=>sq.app.game().app.sceneRoute===null&&el('scrNotice').hidden);
assert.equal(sq.mode,mode);
assert.equal(sq.app.revision,rev+1,'only the acknowledgement commits on retry');
assert.equal(JSON.stringify(sq.app.game().wallet),wallet);
assert.equal(sq.app.game().progress.endSeen,ep);
assert.equal(failures,2,'ack retried once');
if(mode==='card'){
  sq.title();
  sq.screen('levels');
  const l60=grid.findLast(b=>!b.disabled&&b.innerHTML?.startsWith('<b>60</b>'));
  assert.ok(l60,'second-cycle level 60 open');
  l60.__fire('click');
  await wait(()=>sq.app.game().app.sceneSession?.occurrenceId==='parade'&&!el('scrStory').hidden);
  el('scrStory').__fire('click',{target:{closest:q=>q==='#storySkip'?{}:null}});
  await wait(()=>sq.mode==='card'&&sq.app.game().app.sceneRoute===null&&el('scrStory').hidden);
}
console.log('PASS',mode);
process.exit(0);
