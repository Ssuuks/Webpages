// Existing G02 generation and rules, applied to detached candidates. BR never steps
// legacy state; the only commits are typed BR commands + the matching mode record.
import {BOSS_GAP,ENDLESS,finishEndlessModePolicy,applyEndlessCratePolicy,
  segInfo,segFloor,segCoins,eggP,mutLv,spMax,pickCard,rerollCards,fxOf,petsOf,trimT,segBk} from '../core.js';
import {BIOMES,CALL} from '../roster.js';
import {projectCampaignStage} from './campaign-session.js';
import {newCampaignDisplay,syncCampaignView} from './campaign-view.js';
import {planEndlessLoadout} from './endless-loadout.js';
import {supportCoinMultiplier,bossGrade,bodyWeaponId} from './product.js';
import {endlessSettlementFacts} from './endless-ledger.js';
import {PURSUIT_MODE_SCALE,endlessAttackMul} from '../catalog/battle-foes.js';
import {createEndlessSession} from './endless-session.js';

const copy=x=>structuredClone(x);
const tail=id=>id.split(':').at(-1);
const visualKeys=['L','params','speed','arenaZ','stopZ','bossHp','bossRef','refMul','refFire','nextId',
  'rows','foes','props','saws','marks','divs','lanes','pads','zones','flames','rocks','mines','winds','learn'];
const contextKeys=['endless','hero','pet','pets','ammo','res','fireLv','rs'];
const fields=(s,keys)=>Object.fromEntries(keys.filter(k=>s[k]!==undefined).map(k=>[k,copy(s[k])]));
const visualOf=s=>fields(s,visualKeys);
const modeOf=s=>fields(s,contextKeys);
const offerOf=(s,id)=>s.endless.offer?.length?{id,options:s.endless.offer.map(card=>({card}))}:null;
const source = s=>({...s,seed:s.rs,fires:s.flames?.filter(x=>x.road)});
// CD-BAL 3: a V3 endless run's first boss uses ENDLESS.bossFirstV3 in place of bossMul0 (later bosses and non-V3 runs unchanged).
// CD-BAL 4 보완: elite/king segments already carry ENDLESS.threat × ENDLESS.wave on foe HP and count; attack growth divides it out.
export const endlessAttackGrade=k=>{const tag=segInfo(k).tag;return 1/((ENDLESS.threat[tag]??1)*(ENDLESS.wave[tag]??1));};
const bossHpOf=s=>s.endless?.growthV3&&s.endless.seg===1?s.bossHp*ENDLESS.bossFirstV3/ENDLESS.bossMul0:s.bossHp;
/** The boss of a segment: every super segment (the sixth) is the great king, the others their region's named boss.
 *  The great king has three fights to show, so it carries ENDLESS.bossGrand times the generated HP. */
export const endlessBossDef=seg=>{const i=segInfo(seg);return i.tag==='super'?'bboss:grand':'bboss:'+i.mapId;};
const arenaOf=s=>({kind:'enterArena',boss:endlessBossDef(s.endless.seg),dz:BOSS_GAP,hp:bossHpOf(s)*(segInfo(s.endless.seg).tag==='super'?ENDLESS.bossGrand:1),speed:s.params.bossWalk});

function stageOf(content,s){
  const out=projectCampaignStage(content,source(s),{scope:'endless:'+s.endless.seg,endless:true});
  // Segment 1 has no generator floor; use the actual BR segment-start reference instead.
  const floor=segFloor(s.endless.seg);if(floor)out.stage.recoveryFloor=floor;
  // V3 endless only: the segment's troop reference B(k) for fraction grants (딸깍) and the crowd bonus; the engine takes the larger of this and the launch count.
  if(s.endless.growthV3)out.stage.referenceTroops=Math.min(ENDLESS.maxN,Math.round(segBk(s.endless.seg)));
  // CD-BAL 4 (V3 endless only): foe attack follows min(segment start troops, T(k)) like the HP threat does.
  const mul=!s.endless.growthV3?1:endlessAttackMul(s.endless.seg,Math.min(Math.max(1,s.squad.n),trimT(s.endless.seg)),undefined,endlessAttackGrade(s.endless.seg));
  if(mul>1)for(const f of out.stage.foes)f.attack=(f.attack??content.battle.require('bfoe',f.def).data.attack)*mul;
  return out;
}
function player(s,view){
  s.squad={...s.squad,n:view.n,peak:view.peak,x:view.squad.x,z:view.squad.z,vx:view.squad.vx,pool:view.squad.pool,
    sp:view.squad.specials.map(x=>({id:x.order,k:tail(x.kind),lv:x.lv,cd:0}))};
  s.stats.lost=Math.max(0,view.ledger.lost-(view.losses.settled??0));
  s.tick=view.tick;s.t=view.t;s.phase=view.phase;
  return s;
}
function scratch(m,view){
  const x=newCampaignDisplay({...m.visual,rows:m.visual.rows},{hero:m.policy.hero});
  Object.assign(x,copy(m.visual),copy(m.policy));
  x.squad={...x.squad,tier:m.gunStars,n:m.n};
  x.stats.coins=m.crateCoins;x.stats.luck=copy(m.luck??[0,0,0,0]);x.stats.bossT=m.bossT??0;x.stats.segs=copy(m.segs??[]);
  if(view)player(x,view);
  return x;
}

function planMods(content,s,mode,activeMods){
  const e=s.endless,B=e.bld;
  const upgrades=[];
  for(const id of e.lab??[])if(id==='crate'||id==='trap')upgrades.push({key:'lab:'+id,lv:1});
  if(e.fin?.def)upgrades.push({key:'final:start',lv:e.fin.def});
  return planEndlessLoadout({content,activeMods,issued:mode.issued,
    facts:{segment:e.seg,weapon:B?.gt??'rifle',weaponLevel:B?.gl?.[B.gt]??1,gunStars:s.squad.tier,
      ammoLevels:fxOf(s)??(s.ammo?{[s.ammo]:1}:{}),hero:s.hero?.id,enh:B?.enh,
      specialLevels:Object.fromEntries(s.squad.sp.map(p=>[p.k,p.lv])),
      relics:e.relics??[],scoped:e.sup?.revive?['supply:revive']:[],upgrades,mutationRush:mutLv(s,'rush')}});
}
function modeDiff(content,mode,s,view,activeMods,{id,allowStage=true}={}){
  const e=s.endless,advance=e.seg!==mode.segment;
  const prep=advance?stageOf(content,s):null;
  if(advance&&!allowStage)throw new Error('Unexpected stage inside reward');
  const commands=[],n=Math.round(s.squad.n)-view.n,slotCap=spMax(s);
  if(slotCap!==mode.slotCap)commands.push({kind:'setSpecialCap',cap:slotCap});
  if(n>0)commands.push({kind:'grantTroops',n,why:allowStage?'mode':'crate'});
  if(n<0)commands.push({kind:allowStage?'retireTroops':'trapLoss',n:-n});
  for(const p of s.squad.sp){
    const from=view.squad.specials.find(x=>tail(x.kind)===p.k)?.lv??0;
    const d=content.battle.require('bspecial','bspecial:'+p.k).data;
    for(let l=from;l<Math.min(1+d.levels.length,p.lv);l++)commands.push({kind:'addSpecial',special:'bspecial:'+p.k});
  }
  const mod=planMods(content,s,mode,activeMods);
  if(mod.command)commands.push(mod.command);
  if(prep)commands.push({kind:'beginSegment',stage:prep.stage});
  const offer=offerOf(s,id??mode.offer?.id??('boss:'+mode.segment));
  // Display events have optional fields (cageOpen, bossDead); omit only absent fields.
  // Keep the strict save contract and all actual event data.
  return {commands,next:{...mode,segment:e.seg,policy:modeOf(s),gunStars:s.squad.tier,n:s.squad.n,
    bossT:s.stats.bossT,segs:s.stats.segs,luck:s.stats.luck,crateCoins:s.stats.coins,
    ...(prep?{visual:visualOf(s),arena:arenaOf(s),rewards:prep.rewards}:{}),offer,
    issued:mod.issued,slotCap,unmapped:mod.unmapped,events:s.ev.map(e=>copy(Object.fromEntries(Object.entries(e).filter(([,v])=>v!==undefined))))}};
}

// Opt-in calibrated pilot; this is a fixed reference, never current/run-start N.
const ENDLESS_PILOT_REFERENCE=100;
/** 무한모드 전투를 화면 · 카드 · 정산과 이어 게임에서 쓰는 한 판으로 만든다. */
export function makeEndlessProduct({content,screen,runId,checkpoint,baseFire,growthV3=false,troopPromotion=false}) {
  let initial=screen;
  if(!checkpoint){
    if(growthV3)initial={...screen,endless:{...screen.endless,growthV3:true}};
    const out=stageOf(content,initial);
    const e=initial.endless,start=initial.squad.n, weapon=e.bld?.gt??'rifle',hero=initial.hero;
    const support=petsOf(initial).filter(x=>x.id!=='click');
    const kitLevels=Object.fromEntries([...(hero?[[`bhero:${hero.id}`,Math.min(10,hero.lv)]]:[]),
      ...support.map(p=>[`bsupport:${p.id}`,Math.min(10,p.lv)])]);
    const mods=planMods(content,initial,{issued:{}},[]);
    initial={config:{runId,seed:e.seed,squad:'bsquad:main',mode:{win:'none',kind:'endless',pursuit:growthV3?PURSUIT_MODE_SCALE.endlessV3:PURSUIT_MODE_SCALE.endless,spitLead:true,...(growthV3?{growthV3:ENDLESS_PILOT_REFERENCE}:{}),...(troopPromotion?{troopPromotion:true}:{})},stage:out.stage,
      initial:{troops:start,cap:ENDLESS.maxN,attackMul:1+0.05*(initial.fireLv??baseFire??0),weapon:bodyWeaponId(weapon),
        ...(hero?{heroCharge:(hero.charge??0)*100}:{})},
      loadout:{specialCap:4,startSpecialCap:spMax(initial),specials:[],facilities:[],kitMode:'attack',kitLevels,referenceTroops:start,
        ...(hero?{hero:'bhero:'+hero.id}:{}),supports:support.map(x=>'bsupport:'+x.id)}},
      meta:{segment:1,arena:arenaOf(initial),rewards:out.rewards,ledger:[],issued:mods.issued,
        initialCommand:{kind:'setMods',...(mods.command??{}),add:[{src:'core:launch',mod:'bmod:ally-saw-special-guard'},...(mods.command?.add??[])]},
        visual:visualOf(initial),policy:modeOf(initial),coinSupport:{seed:e.seed,supports:support,resonance:initial.res??{}},slotCap:spMax(initial),gunStars:initial.squad.tier,n:start,crateCoins:0,events:[],unmapped:mods.unmapped}};
  }
  if(checkpoint && Boolean(checkpoint.mode?.policy?.endless?.growthV3)!==(checkpoint.battle?.config?.mode?.growthV3!==undefined))
    throw new TypeError('Endless growth policy mismatch');
  if(checkpoint?.battle?.config?.mode?.growthV3!==undefined &&
    checkpoint?.mode?.offer?.options?.some(x=>x?.card?.k==='men'))
    throw new TypeError('Troop card cannot appear in an endless growth offer');
  const policy={
    bossTerms:m=>{const s=scratch(m),i=segInfo(m.segment);return {grade:i.tag,coin:segCoins(m.segment),parts:CALL.egg,eggChance:eggP(s)};},
    afterBoss(m,_,view,mods){
      const s=scratch(m,view);
      if(s.endless.bld)for(const [id,lv] of Object.entries(view.activity.down)){
        const k=tail(id), down=s.endless.bld.down;
        if(!down.some(x=>x.k===k))down.push({k,lv});
      }
      const oldStart=arenaTick??view.tick;
      const boss={...view.boss,t:Math.max(0,(view.tick-oldStart)/60),r:view.boss?.depth??1};
      s.boss=boss;
      if(arenaN!==null){s.endless.an0=arenaN;s.endless.al0=arenaLost;s.stats.cur={lost:Math.max(0,s.stats.lost-arenaLost),gate:0,nb:arenaN};}
      finishEndlessModePolicy(s,boss);
      const plan=modeDiff(content,m,s,view,mods);
      return {...plan,bossCredit:{bonus:s.ev.find(e=>e.t==='bossClear')?.bonus??0,trimCoin:s.ev.find(e=>e.t==='rest')?.coin??0,
        bankDelta:s.endless.bank-m.policy.endless.bank}};
    },
    choose(m,i,drop,view,mods){
      const s=scratch(m,view);
      if(!Number.isInteger(i)||i<0||i>=m.offer.options.length||!pickCard(s,i,drop?{drop}:undefined))return null;
      const plan=modeDiff(content,m,s,view,mods,{id:'boss:'+m.segment+':'+(s.endless.bld?.pi??0)});
      const selected=m.offer.options[i].card;
      if (s.endless.growthV3 && ['growth-body','growth-hero'].includes(selected?.k))
        plan.commands.unshift({kind:'growthCard',axis:selected.k==='growth-body'?'body':'hero'});
      return plan;
    },
    reroll(m){
      const s=scratch(m);
      if(!rerollCards(s))return null;
      return {offer:offerOf(s,m.offer.id),meta:{policy:modeOf(s)}};
    },
    reward(r,live,_,m,view,mods){
      if(!r)throw new Error('Endless crate not in stage plan');
      const s=scratch(m,view);
      applyEndlessCratePolicy(s,r,r.propId);
      return modeDiff(content,m,s,view,mods,{allowStage:false});
    },
  };
  const session=createEndlessSession({content,policy,checkpoint,...initial});
  const terms=session.mode().coinSupport;
  if(!terms||!Array.isArray(terms.supports)||!Number.isSafeInteger(terms.seed))throw new TypeError('Invalid endless settlement support record');
  const coinMultiplier=()=>supportCoinMultiplier({...terms,runId:checkpoint?.battle?.config?.runId??runId,outcome:session.facts().phase});
  const settlementFacts=()=>{const result=session.result();if(!result)return null;const m=session.mode();return endlessSettlementFacts(result,m,{...m.terminalClock,coinMultiplier:coinMultiplier()});};
  let current,m,revision=-1,arenaTick=null,arenaN=null,arenaLost=null;
  const update=()=>{
    if(revision===session.revision())return current;
    const k=(m=session.mode()).segment;
    revision=session.revision();
    if(!current){current=newCampaignDisplay({...m.visual,rows:m.visual.rows},{hero:m.policy.hero});}
    if(current.endless?.seg!==k){
      for(const x of visualKeys)delete current[x];
      Object.assign(current,copy(m.visual));
      current.foes=[];current.props=[];current.saws=[];
    }
    Object.assign(current,copy(m.policy));
    // The renderer picks road art, name and music by region, never by the stand-in level. The segment's own boss says
    // which region it is, so a run saved before the regions were matched keeps its boss, road and name together.
    const home=m.arena?.boss?.slice('bboss:'.length);
    current.mapId=BIOMES.some(b=>b.id===home)?home:segInfo(k).mapId;
    current.stats.bossT=m.bossT??0;current.stats.segs=copy(m.segs??[]);current.stats.luck=copy(m.luck??[0,0,0,0]);
    return current;
  };
  const asView={...session,settlementFacts:()=>null,rewardInfo:key=>m.rewards[key]};
  let lastEvents;
  const sync=(withEvents=false)=>{
    const st=update(),luckyEvents=withEvents?session.takeLuckyRewardEvents():[];
    syncCampaignView(st,asView,{events:withEvents,luckyRewardIds:luckyEvents.map(e=>e.receiptId)});
    // Which king the great king looks like is a picture only: kept out of the battle catalog so saved battles stay restorable.
    if(st.boss?.def==='bboss:grand')st.boss.look=st.mapId+'-king';
    // Click is a committed selected rest/segment support, not a BR attack kit.
    // Show her escort too, without spawning a simulation body or adding effects.
    if(petsOf(m.policy).some(p=>p.id==='click'))st.supportHeroes.push({id:'click',sourceId:'segment:click',segmentOnly:true});
    st.stats.coins=m.crateCoins;st.stats.lost-=st.stats.lostBy.settled??0;const {settled,...losses}=st.stats.lostBy;st.stats.lostBy=losses;
    st.bossLedger=m.ledger;st.bossGrade=bossGrade(segInfo(m.segment).tag);st.squad.tier=m.gunStars;
    if(withEvents){
      st.ev.push(...luckyEvents);
      const key=JSON.stringify(m.events);
      if(key!==lastEvents&&m.events?.length){
        st.ev.push(...m.events.filter(e=>e.t!=='bossDead'&&!(e.t==='crate'&&e.type==='lucky')));
      }
      lastEvents=key;
    }
    return st;
  };
  sync();
  if(checkpoint?.battle?.clock?.phase==='arena'){arenaTick=checkpoint.mode.arenaTick??checkpoint.battle.clock.tick;arenaN=checkpoint.mode.arenaN??null;arenaLost=checkpoint.mode.arenaLost??null;}
  return {screen:current,session,endless:true,coinMultiplier,step(input){
    const before=session.facts();
    session.step(input);
    const after=session.facts();
    if(before.phase==='run'&&after.phase==='arena'){arenaTick=after.tick;arenaN=after.n;arenaLost=(session.view().ledger.lost-(session.view().losses.settled??0));}
    return sync(true);},
    offerToken:session.offerToken,settlementFacts,result:session.result,
    choose(i,drop,expected){const ok=session.choose(i,drop,expected);if(ok)sync(true);return ok;},
    reroll(expected){const ok=session.reroll(expected);if(ok)sync();return ok;},
    checkpoint(){const cp=session.checkpoint();if(arenaTick!==null)Object.assign(cp.mode,{arenaTick,arenaN,arenaLost});return cp;}, facts:session.facts, view:session.view, abort(){const ok=session.abort();if(ok)sync();return ok;}};
}
