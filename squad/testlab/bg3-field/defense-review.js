// Test Lab only: use the production fixed-front initializer + BR session + projection.
// No product app imports, saves, rewards, changes to facility or spawn definitions.
import {buildRaid,newRaid,BOSS_GAP,DT,RAID} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createRenderer} from '../../assets/render.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {labContent} from '../encounter.js';
import {createBG3PilotSource} from '../bg3.js';
import {candidateFacilityRasters} from './defense-art.js';

const $=id=>document.getElementById(id), base=new URLSearchParams(location.search).get('base')==='1';
const compare=new URL(location.href);compare.search=base?'':'?base=1';$('comparison').href=compare.href;
if(base)$('comparison').textContent='후보판 비교';
const renderer=createRenderer($('cv'),{bg3Pilot:true,hdSource:createBG3PilotSource(),
  labFacilityRasters:base?undefined:candidateFacilityRasters});
const resize=()=>{const box=$('canvasBox').getBoundingClientRect();renderer.resize(box.width,box.height,devicePixelRatio||1);};
new ResizeObserver(resize).observe($('canvasBox'));
resize();

let screen,session,running=false,acc=0,prev=0;
function update(){
  const f=screen.raid.facilities[0];
  $('status').textContent=(base?'기존판':'후보판')+' · '+screen.tick+'틱 · '+f.hp+'/'+f.maxHp+(f.state==='BROKEN'?' · 파손':'');
}
function reset(){
  running=false;acc=0;$('play').textContent='재생';
  const k=8,c=1,level=buildRaid(k,c),opts={k,c,n:30,gun:1,fixedFront:true,facilities:[{id:'barricade',level:1,active:true}]};
  screen=newRaid(opts);
  session=createRaidSession({content:labContent,level,screen,runId:'bg3-defense-review',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  syncCampaignView(screen,session);
  renderer.reset();renderer.setRaidGate(0,{barricade:true});renderer.prepBiome(biomeOf(level.L).id);
  renderer.setFrozen(true);update();
}
function step(){
  if(!session||['won','lost'].includes(screen.phase))return;
  session.step({tx:0});
  syncCampaignView(screen,session,{events:true});
  renderer.events(screen,screen.ev);
}
function frame(t){
  const dt=Math.min(0.1,Math.max((t-prev)/1000,0));prev=t;
  if(running){
    acc+=dt;while(acc>=DT){step();acc-=DT;}
    if(['won','lost'].includes(screen.phase)){$('play').textContent='재생';running=false;}
  }
  renderer.setFrozen(!running);renderer.draw(screen,1,dt,screen.squad.z);update();
  requestAnimationFrame(frame);
}
$('play').onclick=()=>{running=!running;$('play').textContent=running?'정지':'재생';};
$('step').onclick=()=>{running=false;$('play').textContent='재생';step();update();};
$('reset').onclick=reset;
await renderer.ready;
reset(); for(const id of ['play','step','reset'])$(id).disabled=false;
window.__bg3DefenseLab=()=>({view:structuredClone(session.view()),facility:structuredClone(screen.raid.facilities[0]),info:renderer.info});
requestAnimationFrame(frame);
