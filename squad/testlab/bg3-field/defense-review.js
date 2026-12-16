// Test Lab only: use the production fixed-front initializer + BR session + projection.
// No product app imports, saves, rewards, changes to facility or spawn definitions.
import {buildRaid,newRaid,BOSS_GAP,DT,RAID} from '../../assets/core.js';
import {biomeOf} from '../../assets/roster.js';
import {createRenderer} from '../../assets/render.js';
import {syncCampaignView} from '../../assets/battle/campaign-view.js';
import {createRaidSession} from '../../assets/battle/raid-session.js';
import {labContent} from '../encounter.js';
import {createHDSource} from '../../assets/pix/hd.js';
import {HD_SHEETS} from '../../assets/pix/hd-sheets.js';
import {createBG3PilotSource} from '../bg3.js';
import {candidateFacilityRasters} from './defense-art.js';

const $=id=>document.getElementById(id), params=new URLSearchParams(location.search), base=params.get('base')==='1', trio=params.get('case')==='trio', quartet=params.get('case')==='quartet';
const names=trio?['tower','infirmary','bell']:quartet?['lamp','magazine','mg_tower','mortar']:['barricade'];
const scenario=new URL(location.href);if(trio)scenario.searchParams.delete('case');else scenario.searchParams.set('case','trio');$('scenario').href=scenario.href;
if(trio)$('scenario').textContent='바리케이드';
const scenario2=new URL(location.href);if(quartet)scenario2.searchParams.delete('case');else scenario2.searchParams.set('case','quartet');$('scenario2').href=scenario2.href;
if(quartet)$('scenario2').textContent='바리케이드';
const compare=new URL(location.href);if(base)compare.searchParams.delete('base');else compare.searchParams.set('base','1');$('comparison').href=compare.href;
if(base)$('comparison').textContent='후보판 비교';
const pilot=createBG3PilotSource(), prodFacility=names.map(id=>'bt_fac_'+id);
const prodSource=createHDSource(Object.fromEntries(prodFacility.map(id=>[id,HD_SHEETS[id]])));
const mix=trio||quartet?{...pilot,names:()=>[...pilot.names(),...prodFacility],boot:()=>[...pilot.boot(),...prodFacility],
  get:id=>pilot.get(id)??prodSource.get(id),
  async load(names){return [...await pilot.load(names),...await prodSource.load(names)];},
  get loaded(){return [...pilot.loaded,...prodSource.loaded];},
  get failed(){return prodSource.failed;}}:pilot;
const renderer=createRenderer($('cv'),{bg3Pilot:true,hdSource:mix,
  labFacilityRasters:base?undefined:()=>candidateFacilityRasters(names)});
const resize=()=>{const box=$('canvasBox').getBoundingClientRect();renderer.resize(box.width,box.height,devicePixelRatio||1);};
new ResizeObserver(resize).observe($('canvasBox'));
resize();

let screen,session,running=false,acc=0,prev=0;
function update(){
  const labels={barricade:'벽',tower:'감시탑',bell:'종',infirmary:'의무실',lamp:'조명',magazine:'탄약',mg_tower:'기관총',mortar:'박격포'};
  const text=screen.raid.facilities.map(f=>labels[f.id]+' '+f.hp+'/'+f.maxHp+(f.state==='BROKEN'?' 파손':'')).join(' · ');
  $('status').textContent=(base?'기존판':'후보판')+' · '+screen.tick+'틱 · '+text;
}
function reset(){
  running=false;acc=0;$('play').textContent='재생';
  const k=trio?12:8,c=1,level=buildRaid(k,c),opts={k,c,n:trio?70:quartet?40:30,gun:1,fixedFront:true,facilities:names.map(id=>({id,level:1,active:true}))};
  screen=newRaid(opts);
  session=createRaidSession({content:labContent,level,screen,runId:'bg3-defense-review',biome:biomeOf(level.L).id,bossGap:BOSS_GAP,armorPerLevel:RAID.armor});
  syncCampaignView(screen,session);
  renderer.reset();renderer.setRaidGate(0,Object.fromEntries(names.map(id=>[id,true])));renderer.prepBiome(biomeOf(level.L).id);
  renderer.setFrozen(true);update();
}
function step(){
  if(!session||['won','lost'].includes(screen.phase))return;
  session.step({tx:trio?3.8:0});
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
window.__bg3DefenseLab=()=>({view:structuredClone(session.view()),facility:structuredClone(screen.raid.facilities[0]),facilities:structuredClone(screen.raid.facilities),info:renderer.info});
requestAnimationFrame(frame);
