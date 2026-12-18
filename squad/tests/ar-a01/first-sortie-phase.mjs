// Real main.js navigation and N01 commands with DOM/IndexedDB doubles.
// No browser layout claim: exercise the race deterministically before 600 ms.
import assert from 'node:assert/strict';
import {install} from './dom-stub.mjs';
import {installPersistentStorage} from './idb-stub.mjs';
import {createIndexedDbAdapter} from '../../assets/persistence/idb.js';
import {createApp} from '../../assets/app/app.js';
import {createCommands} from '../../assets/app/commands.js';
import {appCatalog} from '../../assets/app/catalog.js';

const [mode,file]=process.argv.slice(2);
install();
if(mode==='reload'){
  installPersistentStorage(file);
  const c=createCommands({catalog:appCatalog});
  const app=await createApp({adapter:createIndexedDbAdapter({indexedDB}),catalog:appCatalog,channel:null,
    lock:{acquire:async()=>true},handlers:c.handlers,settlers:c.settlers,log:null});
  const send=async cmd=>{const r=await app.dispatch(cmd);assert.equal(r.ok,true,JSON.stringify(r));return r;};
  await send({type:'scene.enqueue',where:{kind:'first'}});
  await send({type:'owner',owner:'N01',command:{type:'start-scene',id:'prologue',sessionId:'reload-prologue'}});
  await send({type:'scene.advance',id:'prologue',sessionId:'reload-prologue',cursor:0});
}
const el=id=>document.getElementById(id);
const grid=[];
el('levelGrid').appendChild=b=>{grid.push(b);return b;};
const level=()=>{const b=grid.findLast(b=>b.className==='lv');assert.ok(b,'actual level button');return b;};
const clickLevel=()=>level().__fire('click');
const tapStory=(skip=false)=>el('scrStory').__fire('click',{target:{closest:q=>skip&&q==='#storySkip'?{}:null}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let frames=0;
const wait=async(check,label)=>{
  for(let i=0;i<800;i++){
    if(check())return;
    for(const f of globalThis.__raf.splice(0))f(1000+16.7*frames++);
    await sleep(10);
  }
  assert.ok(check(),label+' '+JSON.stringify({mode:globalThis.__squad?.mode,session:globalThis.__squad?.app.game().app.sceneSession?.occurrenceId,notice:el('noticeTitle').textContent}));
};
await import('../../assets/main.js');
const sq=globalThis.__squad;
const game=()=>sq.app.game();
const noBattle=()=>{assert.equal(sq.app.active(),null);assert.notEqual(sq.mode,'card');assert.notEqual(sq.mode,'play');};
await wait(()=>sq.mode==='landing','landing');
el('landingPlay').__fire('click');
if(mode!=='normal'){
  // Dispatch immediately in the same turn; also simulate rapid repeat input.
  for(let i=0;i<5;i++){clickLevel();noBattle();}
}
await wait(()=>game().app.sceneSession?.occurrenceId==='prologue'&&!el('scrStory').hidden,'prologue visible');
noBattle();
if(mode==='reload'){
  assert.equal(game().app.sceneSession.sessionId,'reload-prologue');
  assert.equal(game().app.sceneSession.cursor,1);
}
for(let i=0;i<5;i++){clickLevel();noBattle();}
if(mode==='normal'){
  for(let i=0;i<300&&!game().scene.history.prologue;i++){
    tapStory();await sleep(10);noBattle();
  }
}else tapStory(true);
await wait(()=>game().scene.history.prologue&&!game().app.sceneSession&&!game().app.sceneRoute,'durable completion');
assert.equal(game().scene.history.prologue.read,mode==='normal');
assert.equal(game().scene.history.prologue.skipped,mode!=='normal');
if(sq.mode==='title')clickLevel();
await wait(()=>sq.mode==='card'||sq.mode==='play','sortie after VN');
await wait(()=>sq.mode==='play','first battle');
assert.equal(sq.app.active()?.kind,'battle');
assert.equal(sq.data.town.day,1);
assert.equal(game().app.sceneSession,null);
assert.equal(game().app.sceneRoute,null);
console.log('PASS',mode);
process.exit(0);
