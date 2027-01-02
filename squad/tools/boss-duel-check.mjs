// Boss duel check: real campaign stages, real sessions, no save writes. Bots only read the view a player sees.
// Levels written 2:15 are chapter two stages with the fixed chapter two formation (profile ignored).
//   node squad/tools/boss-duel-check.mjs [levels=5,10,15] [profiles=average] [bots=person1,careful,still]
// Bots: careful = reacts in 0.35 s; person<seed> = reacts in 0.5 s and misses a quarter of the warnings; still = never moves; still-4 / still4 = never moves at that x.
// Fourth argument: captains to compare (default = the formation's own), e.g. mungchi,fox,click.
// One JSON row per run: troops at the arena, boss HP, seconds, acts, combos, exposed windows, losses by cause, outcome.
import {BOSS_GAP,parFor,starGoals,starsFor} from '../assets/core.js';
import {biomeOf} from '../assets/roster.js';
import {growthV3Stage,c1BossDef} from '../assets/c1.js';
import {createProductBattleContent} from '../assets/battle/product.js';
import {createCampaignSession,restoreCampaignSession} from '../assets/battle/campaign-session.js';
import {LANES} from '../assets/battle/boss-duel.js';
import {prepareC01CampaignLevel} from '../assets/mode/c01-campaign.js';
import {prepareC02CampaignLevel} from '../assets/mode/c02-campaign.js';
import {standardFormations} from './combat-stage-recipes.mjs';
import {pathToFileURL} from 'node:url';

const HZ=60,MAX_S=220,BODY=1.42;
const hash=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);return ((h^h>>>15)>>>0)/4294967296;};
const bestGate=(level,q,n)=>{
  const row=level.rows.find(r=>r.z>=q.z&&r.z-q.z<14);if(!row)return 0;
  const score=c=>c.op==='mul'?n*c.v:c.op==='add'?n+c.v:n+1;
  const pick=row.cells.filter(c=>['add','mul','unit'].includes(c.op)).reduce((a,b)=>!a||score(b)>score(a)?b:a,null);
  return pick?(pick.x0+pick.x1)/2:0;
};
/** Arena steering from the view as it was `react` seconds ago: do the boss's act, then leave warned ground. */
export function arenaBot({react,miss=0,seed=1}){
  const seen=[];
  return v=>{
    const q=v.squad;
    seen.push({boss:v.boss,foes:v.foes,tele:v.telegraphs.filter(t=>t.source==='boss'&&t.kind!=='summon'&&t.kind!=='light')});if(seen.length>90)seen.shift();
    const p=seen[Math.max(0,seen.length-1-Math.round(react*HZ))];if(!p.boss)return 0;
    const of=(...ids)=>p.foes.filter(f=>ids.includes(f.def.slice(5))&&f.z>q.z-2),near=(a,b)=>a.z-b.z||Math.abs(a.x-q.x)-Math.abs(b.x-q.x);
    const walls=of('wall','wall-weak'),gap=x=>Math.min(...walls.map(w=>Math.abs(w.x-x))),lane=LANES.reduce((a,x)=>gap(x)>Math.max(1,a===null?0:gap(a))+1e-9?x:a,null), // the widest gap: a captain's push can move a wall half over the next lane
      target=of('wall-weak')[0]??(walls.length?{x:lane??q.x}:null)??of('hot-drum','hot-coal').sort(near)[0]??of('sentry','band').sort(near)[0]??p.boss;
    const tele=p.tele.filter(t=>t.judgeAt>=v.t-.02&&!(miss&&hash([seed,t.judgeAt.toFixed(2),t.pat].join('|'))<miss)).sort((a,b)=>a.judgeAt-b.judgeAt);
    const hit=(x,t)=>t.shape==='circle'?Math.abs(t.x-x)<t.radius+BODY:Math.abs(x-t.ox-(t.dz<-.05?t.dx*(t.oz-q.z)/-t.dz:0))<t.width/2+BODY;
    const xs=Array.from({length:87},(_,i)=>-4.3+i*.1);
    let ok=xs.filter(x=>!tele.some(t=>hit(x,t)));
    if(!ok.length&&tele.length)ok=xs.filter(x=>!tele.some(t=>t.judgeAt<tele[0].judgeAt+.12&&hit(x,t)));
    return ok.length?ok.reduce((a,b)=>Math.abs(b-target.x)<Math.abs(a-target.x)?b:a):target.x;
  };
}
export function runBossStage(content,L,{profile='average',bot='careful',restoreEvery=0,chapter=1,captain=null,hpMul=1,run=''}={}){
  const second=chapter===2,growthV3=growthV3Stage(L,chapter);
  const {start,fire,hero:standard}=second?{start:52,fire:20,hero:{id:'mungchi',lv:7,charge:35}}:standardFormations(L,{locked:true}).find(x=>x.profile===profile).loadout;
  const hero=captain&&standard?{...standard,id:captain}:standard;
  const level=second?prepareC02CampaignLevel(L):prepareC01CampaignLevel(L);
  if(hpMul!==1)level.bossHp*=hpMul; // trial multiplier on top of the product tables, for fitting only
  let s=createCampaignSession({content,level,runId:'boss-duel:'+L+run,biome:level.mapId??biomeOf(L).id,bossGap:BOSS_GAP,star3Troops:starGoals(parFor(level),level).three,start,fire,weapon:'rifle',growthV3,spitLead:true,troopPromotion:true,...(hero?{hero}:{})});
  const steer=bot.startsWith('still')?null:arenaBot(bot.startsWith('person')?{react:.5,miss:.25,seed:+bot.slice(6)||1}:{react:.35});
  const o={...(second?{chapter}:{}),L,boss:(second?level.bossId:c1BossDef(L)).slice(6),profile,bot,...(captain?{captain}:{}),troops:0,bossHp:0,seconds:null,left:0,outcome:null,stars:0,acts:0,combos:0,exposed:0,chargeWarns:0,chargeBlocked:0,chargeFired:0,lost:{}};let from=null,stand=0;const chargeWindows=new Set();
  for(let t=0;t<HZ*MAX_S&&!s.result();t++){
    const v=s.view();
    if(v.phase!=='arena')s.step({tx:bestGate(level,v.squad,v.n),skill:true});
    else{
      if(from===null){from=v.tick;stand=bot.length>5&&bot.startsWith('still')?+bot.slice(5):v.squad.x;o.troops=v.n;o.bossHp=Math.round(v.boss?.maxHp??0);}
      s.step({tx:steer?steer(v):stand,skill:true});
      const pending=v.telegraphs.filter(t=>t.source==='boss'&&t.kind==='charge');
      for(const t of s.view().telegraphs.filter(t=>t.source==='boss'&&t.kind==='charge')) chargeWindows.add(t.judgeAt);
      o.chargeWarns=chargeWindows.size;
      for(const c of s.cues()){
        if(c.kind==='bossStagger'&&c.charge)o.chargeBlocked++;
        if(c.kind==='pattern'&&c.ok&&pending.some(t=>t.pat===c.pat))o.chargeFired++;
      }
      for(const c of s.cues()){if(c.kind==='loss')o.lost[c.cause]=(o.lost[c.cause]??0)+c.amount;else if(c.kind==='bossBeat'||(c.kind==='pattern'&&c.ok))o.acts++;else if(c.kind==='bossCombo')o.combos++;else if(c.kind==='bossRest')o.exposed++;}
      if(restoreEvery&&t%restoreEvery===0&&!s.result())s=restoreCampaignSession({content,checkpoint:JSON.parse(JSON.stringify(s.checkpoint()))});
    }
  }
  const v=s.view();o.outcome=s.result()?.outcome??'timeout';o.left=v.n;
  if(o.outcome==='won')o.stars=starsFor(parFor(level),v.n,true,level);
  if(from!==null)o.seconds=+((v.tick-from)/HZ).toFixed(1);
  return o;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [levels='5,10,15',profiles='average',bots='person1,careful,still',captains='']=process.argv.slice(2),content=await createProductBattleContent();
  for(const [L,chapter] of levels.split(',').map(x=>x.startsWith('2:')?[+x.slice(2),2]:[+x,1]))for(const profile of profiles.split(','))for(const captain of captains?captains.split(','):[null])for(const bot of bots.split(','))console.log(JSON.stringify(runBossStage(content,L,{profile,bot,chapter,captain})));
}
