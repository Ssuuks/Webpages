import {mountVN} from '../../assets/vn-player.js';
import {createVNFixture,ID} from './fixture.js';

// Existing V0 art and hero reference art for this isolated fixture only.
const assets=new Map([
  ['preview.fixture.mungchi.clean','../../art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png'],
  ['background.c1-p01.battle.far','../../art-concepts/remaster/batches/A15/sand-pass-far-ridge-v01.png'],
  ['preview.fixture.static','./newt-idle-preview-still.webp'],
  ['preview.fixture.motion','../../art-concepts/br-character/newt/newt-idle-v01.webp'],
  ['preview.fixture.cg','./fixture-cg.svg']
]);
const port=createVNFixture(), menu=document.querySelector('#menu'), player=document.querySelector('#player');
const start=document.querySelector('#start'),resume=document.querySelector('#resume'),replay=document.querySelector('#replay');
const read=()=>port.view().active;
const name=id=>({mungchi:'뭉치',fixture:'영차'})[id];
let ui;
const withinPlayer=()=>history.state?.vnPreview===true;
if(withinPlayer()) history.replaceState(null,'');
window.addEventListener('popstate',()=>{
  if(withinPlayer()&&read()&&player.hidden) show(false);
  else if(!player.hidden&&!withinPlayer()) close();
});
function close(){
  ui?.destroy();player.hidden=true;menu.hidden=false;
  resume.hidden=!read();
  start.hidden=!!read();
  replay.hidden=!!read()||!port.view().past.some(o=>o.id===ID);
  (resume.hidden?start:resume).focus();
}
function show(push=true){
  if(!read())return;
  if(push&&!withinPlayer()) history.pushState({vnPreview:true},'');
  menu.hidden=true;player.hidden=false;
  ui=mountVN(player,{read,send:port.send,resolve:key=>assets.get(key),name,onExit:()=>{if(withinPlayer())history.back();else close();},
    lowMotion:()=>document.querySelector('#low').checked});
  player.querySelector('button:not([hidden]):not(:disabled)')?.focus();
}
start.onclick=()=>{if(port.open())show();};
resume.onclick=()=>show();
replay.onclick=()=>{if(port.open(true))show();};
close();
