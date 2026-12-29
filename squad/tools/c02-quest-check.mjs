// Plays every C02 quest stage through the product battle and reports whether its quest can be earned in a won run.
// Reads only; no save writes. Example: node squad/tools/c02-quest-check.mjs 1-15
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession} from '../assets/battle/campaign-session.js';
import {BOSS_GAP,parFor,starGoals} from '../assets/core.js';
import {QUESTS,questDone} from '../assets/quest.js';
import {arenaBot} from './boss-duel-check.mjs';
import {playStage} from './map-type-check.mjs';
import {QUEST_TEXT} from '../assets/story.js';

const mid=o=>(o.x0+o.x1)/2;
const isBox=p=>p.kind==='crate'||p.kind==='cage';
const isUnitBox=p=>isBox(p)&&p.reward?.type==='unit';
// What the goal-seeking bot steers to. Quests without an entry are judged on normal play only.
const SEEK={
  flip:{cell:c=>c.op==='add'&&c.v<0,until:5},
  crate:{prop:isBox},
  sp:{prop:isUnitBox,cell:c=>c.op==='unit'},
  rocketCrates:{prop:p=>isUnitBox(p)&&p.reward.k==='rocket'},
  specialKills:{prop:isUnitBox,cell:c=>c.op==='unit'},
  healed:{prop:isBox},
  walls:{prop:p=>['wall','door','shutter'].includes(p.kind)},
  loss:{saws:true},
};
const seekOf=q=>SEEK[q.key??q.t];

function steer(level,view,seek){
  const {x,z}=view.squad;
  // A saw swings over one half of the road: a player asked for no saw damage takes the other half.
  const saw=seek?.saws?level.saws.filter(o=>o.z>z-2&&o.z<z+13).sort((a,b)=>a.z-b.z)[0]:null;
  if(saw)return saw.x>0?-2.6:2.6;
  if(seek){
    const targets=[
      ...(seek.cell?level.rows.filter(r=>r.z-z>(seek.until??-1)&&r.z-z<26).flatMap(r=>r.cells.filter(seek.cell).map(c=>({z:r.z,x:mid(c)}))):[]),
      ...(seek.prop?level.props.filter(p=>p.z-z>-1.5&&p.z-z<26&&seek.prop(p)).map(p=>({z:p.z,x:mid(p)})):[]),
    ].sort((a,b)=>a.z-b.z);
    if(targets[0])return targets[0].x;
  }
  const row=level.rows.find(r=>r.z>=z&&r.z-z<14);
  if(!row)return 0;
  if(level.rows.indexOf(row)%3===2)return mid([...row.cells].sort((a,b)=>Math.abs(mid(a)-x)-Math.abs(mid(b)-x))[0]);
  const value=c=>c.op==='mul'?view.n*c.v:c.op==='add'?view.n+c.v:view.n+1;
  const pick=row.cells.filter(c=>['add','mul','unit'].includes(c.op)).reduce((a,b)=>!a||value(b)>value(a)?b:a,null);
  return pick?mid(pick):0;
}

export function playQuest(L,content,seek,seed=1){
  // The product's rules, and the squad C02 is fitted to (c02-balance.js): open upgrades bought, the bosses dodged with a normal delay.
  const level=prepareC02CampaignLevel(L),dodge=arenaBot({react:.5,miss:.25,seed});
  const s=createCampaignSession({content,level,runId:'c02-quest:'+L,biome:level.mapId,bossGap:BOSS_GAP,
    star3Troops:starGoals(parFor(level),level).three,start:52,fire:20,weapon:'rifle',growthV3:true,spitLead:true,troopPromotion:true,
    hero:{id:'mungchi',lv:7,charge:35},supports:[],specials:[]});
  let heroUses=0;
  for(let t=0;t<9500&&!s.result();t++){
    const v=s.view();s.step({tx:v.phase==='arena'?dodge(v):steer(level,v,seek),skill:false,autoSkill:true});
    for(const c of s.cues())if(c.kind==='allied'&&c.source==='hero'&&c.what==='skill'&&c.ok)heroUses++;
  }
  const end=s.settlementFacts();
  if(!end)return {won:false,done:false};
  return {won:end.outcome==='won',done:earned(L,{...end.questFacts,heroUses})};
}
const earned=(L,f)=>questDone(QUESTS[L],{questFacts:f,stats:{flips:f.flips,crates:f.crates,treasure:f.treasure,luck:f.luck},squad:{n:f.end,peak:f.peak,sp:Array(f.specials)}});
/** The bot above walks into every third row; quests about what is left are also judged on a player that reads the gates. */
const playReader=(L,content,seed)=>{const r=playStage(content,L,{hero:'mungchi',unit:'medic',seed});return {won:r.won,done:!!r.facts&&earned(L,{heroUses:0,...r.facts})};};

if(process.argv[1]&&import.meta.url===new URL(process.argv[1],'file://').href){
  const [from,to=from]=(process.argv[2]??'1-60').split('-').map(Number);
  const content=await createProductBattleContent(),failed=[];
  for(let L=from;L<=to;L++){
    const q=QUESTS[L],seek=seekOf(q),runs=[];
    for(let seed=1;seed<=3&&!runs.some(r=>r.won&&r.done);seed++)runs.push(playQuest(L,content,undefined,seed),...(seek?[playQuest(L,content,seek,seed)]:[]),playReader(L,content,seed));
    const ok=runs.some(r=>r.won&&r.done);if(!ok)failed.push(L);
    console.log(`L${L} ${ok?'가능':'불가'} · ${QUEST_TEXT[q.t](q)}`);
  }
  console.log(`실패 ${failed.length}: ${failed.join(', ')||'없음'}`);
  process.exitCode=failed.length?1:0;
}
