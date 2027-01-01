// Temporary presentation boundary for the reused renderer and progression screens.
// BR is the only battle writer. These presentation/record fields never travel back to it.
import {DT} from '../kernel/contracts.js';
import {EDGE} from './geometry.js';
import {strikeSpan} from './strike-aim.js';
import {MORTAR_FLIGHT,SQUAD_FLARE} from '../catalog/battle-facilities.js';
const tail = id => id?.slice(id.indexOf(':')+1);
const normal = new Set(['grunt','runner','brute','spit']);
const SAME_LOOK = {mob:'grunt','mob-runner':'runner','bomb-dodge':'bomb'};   // drawn as the walker it varies
const lookOf = def => {const id=tail(def);return SAME_LOOK[id]??id;};
// Presentation only: restored/current receipts are seeded on every silent projection.
const observedRewardClaims = new WeakMap();
// Bodies a boss brings into its own fight: walls draw as the shipped road wall, decoys as the boss itself.
const DUEL_WALLS = new Set(['wall','wall-weak']), DUEL_LOOK = {sentry:{look:'sentry'},snowball:{look:'snowball'},'hot-coal':{look:'coal'},band:{look:'band'},'hot-drum':{elite:'rolling-drum'}};
const DECOY = 'decoy';
// Bridge authoritative destruction/contact cues to the existing renderer events.
// Contact consumption is not a kill and never triggers a second damage event.
const DRUMS = new Set(['bprop:drum','bprop:roll','bfoe:rolling-drum','bfoe:cart']);
function explosionCue(c, touch=false) {
  if (lookOf(c.def) === 'bomb') return {t:'bomb',x:c.x,z:c.z,r:2.2,touch};
  if (DRUMS.has(c.def)) return {t:'blast',x:c.x,z:c.z,r:touch?0.8:2.2,by:touch?'contact':'shot'};
  return null;
}
/** Presentation facts of a styled boss (projection `boss.duel`); a boss without a duel keeps its shipped shape. */
const duelFacts = b => b.duel ? {look:b.look??null,act:b.duel.act,tactic:b.duel.tactic,counter:b.duel.counter,rest:b.duel.rest,air:b.duel.air,swing:b.duel.swing,push:b.duel.push,clash:!!b.duel.push} : {};

/** 전투 화면이 읽는 표시용 상태의 처음 값을 만든다. */
export function newCampaignDisplay(level,{fire=0,hero,pets=[],ammo,mapId=level.mapId}={}){
  const out={
    L:level.L,t:0,tick:0,phase:'run',endT:0,cause:'',speed:level.speed,arenaZ:level.arenaZ,stopZ:level.arenaZ+6,
    fireLv:fire,params:level.params,squad:{x:0,z:0,vx:0,vz:level.speed,n:0,peak:0,sp:[],tier:0,pool:0},
    rows:structuredClone(level.rows),marks:structuredClone(level.marks??[]),props:[],saws:[],foes:[],spits:[],bullets:[],rockets:[],
    ev:[],boss:null,hero:hero?{...hero,charge:0,act:0,T:0,cd:0}:null,
    stats:{kills:0,gained:0,lost:0,healed:0,coins:0,crates:0,gates:0,bossT:0,spGot:0,spLost:0,spUp:0,heroUses:0,flips:0,dmg:{},kb:{},lostBy:{},spPk:{},segs:[]},
  };
  if(mapId)out.mapId=mapId;
  if(level.battleProfile)out.battleTag=level.tag;
  if(level.cycle>1)out.cyc=level.cycle;
  if(ammo)out.ammo=ammo;
  if(pets.length)out.pet={...pets[0],procs:0};
  if(pets.length>1)out.pets=pets.slice(1).map(p=>({...p,procs:0}));
  for(const k of ['divs','lanes','pads','zones','winds','learn','rocks','mines'])if(level[k])out[k]=structuredClone(level[k]);
  if(level.fires)out.flames=level.fires.map((p,id)=>({...p,id,t:1e9,T:1e9,road:1,lv:0}));
  return out;
}

/** 자동 시연 때 부대가 갈 자리를 고른다(이득 큰 게이트, 예고 피하기). */
export function campaignBotInput(screen) {
  const q=screen.squad;
  const row=screen.rows.find(r=>!r.done&&r.z>=q.z&&r.z-q.z<16);
  const good=c=>c.op==='mul'?q.n*c.v:c.op==='div'?q.n/c.v:c.op==='unit'?q.n+8:q.n+c.v;
  const cell=row?.cells.reduce((a,b)=>good(a)>=good(b)?a:b);
  let tx=cell?(cell.x0+cell.x1)/2:screen.phase==='arena'?(screen.boss?.x??0):0;
  // Leave the drawn shapes: the spot nearest to where the bot wants to be, all warnings first, else the one judged next.
  const live=(screen.newTelegraphs??[]).filter(t=>!['summon','light'].includes(t.kind)&&t.judgeAt>=screen.t&&(t.shape==='line'||t.shape==='circle'));
  const spot=list=>{const spans=list.map(t=>strikeSpan({kind:t.shape,width:{value:t.width},radius:{value:t.radius}},t,q.z)).filter(Boolean);
    return [tx,...spans.flatMap(s=>[s[0]-.1,s[1]+.1])].filter(x=>Math.abs(x)<=EDGE&&spans.every(s=>x<s[0]||x>s[1])).sort((a,b)=>Math.abs(a-tx)-Math.abs(b-tx))[0];};
  if(live.length){const next=Math.min(...live.map(t=>t.judgeAt));tx=spot(live)??spot(live.filter(t=>t.judgeAt<=next+.05))??tx;}
  // The movement engine itself applies the original capped target-following speed.
  return {tx,skill:true};
}

// Presentation only: the indexed pattern matches the boss catalog and actual R8 cue.
export function bossPatternStates(screen, count) {
  const live = screen.phase === 'arena' && screen.boss && !screen.boss.dead;
  const states = Array(count).fill('idle');
  if (!live) return states;
  for (const t of screen.newTelegraphs ?? []) {
    if (t.source === 'boss' && Number.isInteger(t.pat) && t.pat >= 0 && t.pat < count) states[t.pat] = 'warn';
  }
  for (let i = 0; i < count; i++) {
    if ((screen.bossPatternFired?.[i] ?? -1) > screen.t) states[i] = 'fire';
  }
  return states;
}

// Read-only animation derived from a successful engine resolution and its
// prior telegraph. Never infer a charge from a coordinate jump alone.
export function chargeMotionForCue(cue, telegraphs, oldBoss, boss, now) {
  if (cue?.kind !== 'pattern' || !cue.ok || !oldBoss || !boss ||
      boss.id !== oldBoss.id || boss.dead || boss.hp <= 0) return null;
  const warning = telegraphs?.find(t => t.source === 'boss' && t.kind === 'charge' && t.pat === cue.pat);
  if (!warning || Math.hypot(boss.x - oldBoss.x, boss.z - oldBoss.z) < .12) return null;
  return { pat:cue.pat, fromX:oldBoss.x, fromZ:oldBoss.z, toX:boss.x, toZ:boss.z, at:now };
}
export const CHARGE_SLIDE = .26, CHARGE_SETTLE = .26;
/** 돌진한 보스를 화면에서 어디에 어떤 자세로 그릴지 계산한다(표시 전용). */
export function bossChargePose(motion, boss, now) {
  if (!motion || !boss || boss.hp <= 0 || boss.dead) return null;
  const age = Math.max(0, now - motion.at);
  if (age >= CHARGE_SLIDE + CHARGE_SETTLE) return null;
  const t = Math.min(1, age / CHARGE_SLIDE), progress = t*t*(3-2*t);
  const settle = Math.max(0, (age-CHARGE_SLIDE)/CHARGE_SETTLE);
  return {x:motion.fromX + (boss.x-motion.fromX)*progress,
    z:motion.fromZ + (boss.z-motion.fromZ)*progress, progress, settle,
    travelling:t < 1,
    lift:t < 1 ? .34*Math.sin(Math.PI*t) : Math.max(0, Math.sin(Math.PI*2*settle)) * .42 * (1-settle),
    squash:t < 1 ? 1 : 1 - .14*Math.max(0, 1-4*settle)};
}

// 표시 전용: 병력이 많을수록 한 발의 무게를 크게 보여 준다(10명 0.2 → 약 3,000명 1). 피해 계산과 무관.
export const hitForce=n=>Math.max(.2,Math.min(1,.2+.8*(Math.log10(Math.max(10,n))-1)/2.5));
/** Read-only pose: the BR target/hurt box stays at its existing coordinates during the tell.
 *  The sprite travels the final .35 s to the same committed point, with no new battle clock or save state. */
export function leapDisplayPose(m,t) {
  const f=m.duration>0?Math.max(0,Math.min(1,(t-(m.at-m.duration))/m.duration)):0;
  return {lpX:m.ox+(m.x-m.ox)*f,lpZ:m.oz+(m.z-m.oz)*f,lpLift:Math.sin(Math.PI*f)*2};
}
function leapDisplay(o,t) {
  if(!o.leap)return {};
  const m={...o.leap,ox:o.x,oz:o.z};
  return {lp:t>=m.at-m.duration-1e-9?2:1,lpT:m.at-m.duration,lpDuration:m.duration,lpMotion:m,...leapDisplayPose(m,t)};
}
/** 전투 엔진의 최신 상태를 화면용 상태에 옮긴다. */
export function syncCampaignView(screen, session, {events=false,luckyRewardIds=[]}={}) {
  const p=session.view(), q=screen.squad, lastZ=q.z, oldPhase=screen.phase, oldTick=screen.tick;
  const oldCannon=new Map((screen.spits??[]).filter(s=>s.shell).map(s=>[s.id,s]));
  const oldSp=q.sp, oldBoss=screen.boss, oldBullets=screen.bullets, oldTelegraphs=screen.newTelegraphs, oldProps=screen.props;
  // The runtime's terminal cause is the generic 'wipe'. Keep the specific
  // last loss/gate cue across the frozen result-animation ticks.
  const keepLoss=oldPhase==='lost'&&p.phase==='lost'&&p.tick>=oldTick&&p.cause==='wipe'&&screen.cause&&screen.cause!=='wipe';
  screen.t=p.t;screen.tick=p.tick;screen.phase=p.phase;screen.endT=p.endT;if(!keepLoss)screen.cause=p.cause??'';
  if(p.growth){
    screen.growth=p.growth;
    if(!events || p.tick<oldTick) screen.growthFlashUntil=0;
  }else if(screen.growth){delete screen.growth;delete screen.growthFlashUntil;}
  Object.assign(q,{n:p.n,peak:p.peak,x:p.squad.x,z:p.squad.z,vx:p.squad.vx,pool:p.squad.pool,recoveryRate:p.squad.recoveryRate,autoRecoveryRate:p.squad.autoRecoveryRate,
    vz:oldTick+1===p.tick?(p.squad.z-lastZ)/DT:p.phase==='run'?screen.speed:0,
    // Shot tier tracks troop count; only actual weapon crate upgrades drive this chip.
    tier:Math.max(0,Math.min(3,p.squad.weaponRank??0)),
    sp:p.squad.specials.map(o=>({id:o.order,k:tail(o.kind),lv:o.lv,cd:0}))});
  if(screen.hero&&p.hero) Object.assign(screen.hero,{charge:p.hero.charge/100,cd:p.hero.cd,act:p.hero.act,skillGain:p.hero.skillGain??0,basicDps:p.hero.basicDps,
    x:p.hero.x,z:p.hero.z,offsetZ:Number.isFinite(p.hero.z)?p.hero.z-p.squad.z:undefined});
  screen.supportHeroes=(p.supports??[]).map(k=>({id:tail(k.def),sourceId:k.id}));
  // Only the active shot-gate projection writes cell values; the old
  // implementation scanned every cell and constructed keys on every tick.
  screen.rows.forEach((row,ri)=>{row.done=ri<p.field.row||p.phase!=='run';});
  // A cell that rose this tick flashes, clicks and sparks; a red one that is full says MAX. A restored screen stays silent.
  const gateEv=[];
  for(const g of p.gates){
    const row=screen.rows[g.row],c=row?.cells[g.cell];
    if(!c)continue;
    const was=c.v;
    c.v=Math.floor(g.value-(p.drain[g.row+':'+g.cell]??0)+1e-9);
    if(!events||p.tick!==oldTick+1||c.v<=was)continue;
    const at={row:row.id,v:c.v,x:(c.x0+c.x1)/2,z:row.z};
    c.hitT=p.t;
    gateEv.push({t:'tick',...at});
    if(c.v>=c.cap&&c.v0<0&&c.cap>0)gateEv.push({t:'capped',...at});
  }
  // Near numeric previews use the runtime's full gate path, including a thief's drain of a static cell.
  // Stamp with the view tick so a stale preview can never replace the historical renderer fallback.
  for(const g of p.gatePreviews??[]){
    const c=screen.rows[g.row]?.cells[g.cell];
    if(c){c.v=g.value;c.previewN=g.n;c.previewTick=p.tick;}
  }
  // Duel scenery keeps its own projection; all actual consecutive-tick hits retain the flash and sound cue.
  const liveStep=events&&p.tick===oldTick+1;
  // Campaign receipts are authoritative; a killed group sibling earns nothing.
  // Endless instead has its own policy events (the relic may upgrade raw size).
  const claimedBefore=observedRewardClaims.get(screen);
  if(!screen.endless)observedRewardClaims.set(screen,new Set((p.rewards??[]).filter(r=>r.claimed).map(r=>r.id)));
  const luckyClaims=liveStep&&claimedBefore&&!screen.endless
    ? (p.rewards??[]).filter(r=>r.claimed&&!claimedBefore.has(r.id)).flatMap(r=>{
      const reward=session.rewardInfo(r.key);
      return reward?.type==='lucky'&&Number.isInteger(reward.size)&&reward.size>=0&&reward.size<=3?[{r,reward}]:[];
    }) : [];
  const oldFoes=new Map((screen.foes??[]).map(f=>[f.id,f])); let foeHits=0;
  const sceneHp=new Map(screen.duelBodies??[]),scene=p.foes.filter(o=>tail(o.def)===DECOY||DUEL_WALLS.has(tail(o.def)));
  screen.duelBodies=scene.map(o=>{const was=sceneHp.get(o.id),hurt=liveStep&&was&&o.hp<was.hp;if(hurt)foeHits++;return [o.id,{hp:o.hp,hitT:hurt?p.t:(liveStep?was?.hitT:undefined)??-9}];});
  const hitOf=new Map(screen.duelBodies);
  screen.bossClones=scene.filter(o=>tail(o.def)===DECOY).map(o=>({id:o.id,x:o.x,z:o.z,hp:o.hp,max:o.maxHp,hitT:hitOf.get(o.id).hitT}));
  screen.foes=p.foes.filter(o=>!hitOf.has(o.id)).map(o=>{const id=lookOf(o.def),was=oldFoes.get(o.id),hurt=liveStep&&was&&o.hp<was.hp;if(hurt)foeHits++;return {id:o.id,kind:normal.has(id)?id:'grunt',
    ...(normal.has(id)?{}:DUEL_LOOK[id]??{elite:id}),...(id==='mole'?{up:!o.burrowed}:{}),...(o.march?{march:o.march}:{}),...leapDisplay(o,p.t),x:o.x,z:o.z,alive:true,awake:false,hp:o.hp,max:o.maxHp,r:o.r??0.5,spd:o.speed,hitT:hurt?p.t:(liveStep?was?.hitT:undefined)??-9,seed:o.id};});
  const airFoes=screen.foes.filter(f=>f.lpMotion), oldAir=[...oldFoes.values()].filter(f=>f.lpMotion);
  const airHit=(c,body=false)=>{
    if(!liveStep)return c;
    const match=f=>body?f.lpMotion.body===c.tgt:f.id===c.tgt;
    const live=airFoes.find(match);
    const prior=live?undefined:oldAir.find(match);
    // When BR lands/cancels, the current position is again authoritative. Only a
    // removed pre-landing foe needs its previous pose for the death/hit feedback.
    const f=live??(prior&&p.t<prior.lpMotion.at-1e-9&&!screen.foes.some(o=>o.id===prior.id)?prior:null);
    if(!f||p.t<f.lpT-1e-9)return c;
    const pose=leapDisplayPose(f.lpMotion,p.t);
    return {...c,x:c.x+pose.lpX-f.lpMotion.ox,z:c.z+pose.lpZ-f.lpMotion.oz,airY:pose.lpLift};
  };
  // 조명탄·등불로 느려진 적: 제 걸음보다 느린 동안 발밑에 고리가 보인다(방어전)
  if(screen.raid)for(const f of screen.foes){f.top=Math.max(oldFoes.get(f.id)?.top??0,f.spd);f.slowT=f.spd<f.top*.9?p.t+.1:-9;}
  screen.saws=[];screen.props=[];
  for(const o of p.field.props){
    if(o.def==='bprop:saw'){screen.saws.push({id:o.id,x:o.x,z:o.z,w:o.halfX,spd:0,dir:1,xa:o.sway?.xa??o.x,xb:o.sway?.xb??o.x});continue;}
    const reward=session.rewardInfo(o.rewardKey);
    screen.props.push({id:o.id,kind:reward?(reward.type==='unit'?'cage':'crate'):tail(o.def),x0:o.x-o.halfX,x1:o.x+o.halfX,
      hp:o.hp,max:o.maxHp,z:o.z,alive:true,hitT:-9,open:o.open,reward});
  }
  for(const o of scene)if(DUEL_WALLS.has(tail(o.def)))screen.props.push({id:'duel:'+o.id,kind:'wall',x0:o.x-1.62,x1:o.x+1.62,
    hp:o.hp,max:tail(o.def)==='wall-weak'?Math.max(o.maxHp,o.hp)*5:o.maxHp,z:o.z,alive:true,hitT:hitOf.get(o.id).hitT});   // the weak wall arrives cracked
  screen.spits=[...(p.spitFlights??[]),...(p.cannonFlights??[]).map(shot=>{
    const prior=liveStep?oldCannon.get(shot.id):null;
    return {...shot,shell:true,ox:prior?.sx??shot.ox,oz:prior?.sz??shot.oz};
  })].map(shot=>({...shot,sx:shot.ox,sz:shot.oz,
    T:shot.at-shot.launchAt,t:shot.at-p.t,r:shot.radius,brSpit:true}));
  const spitByFoe=new Map();
  for(const shot of screen.spits)if(!shot.shell&&shot.sourceId!=null)spitByFoe.set(shot.sourceId,shot);
  for(const foe of screen.foes)if(foe.kind==='spit'&&spitByFoe.has(foe.id))
    foe.spitAge=Math.max(0,p.t-spitByFoe.get(foe.id).launchAt);
  screen.battleHostileShots=[];screen.bullets=[];
  const shotLook=p.squad.weapon==='bweapon:shotgun'?'s':p.squad.weapon==='bweapon:rifle'?'m':undefined;
  for(const o of p.projectiles){
    if(o.team==='enemy')screen.battleHostileShots.push(o);
    else if(o.team==='ally')screen.bullets.push({...o,dx:o.dx,d:0,
      g:o.source==='body'?shotLook:((o.visualKey==='longRifle'||o.sourceDef==='bspecial:sniper')?'m':undefined)});
  }
  // A live, consecutive BR projection can feed the existing capped hit flash.
  // Do not infer hit feedback from a restored snapshot or a different boss.
  const sameLiveBoss=events&&oldPhase==='arena'&&p.phase==='arena'&&
    (p.tick===oldTick||p.tick===oldTick+1)&&oldBoss?.hp>0&&p.boss?.hp>0&&
    !oldBoss.dead&&!p.boss.down&&oldBoss.id===p.boss.id&&oldBoss.def===p.boss.def;
  const bossHitT=sameLiveBoss
    ? (p.tick===oldTick+1&&p.boss.hp<oldBoss.hp?p.t:(oldBoss.hitT??-9))
    : -9;
  // Keep the dead boss position during the existing result animation.
  screen.boss=p.boss?{id:p.boss.id,def:p.boss.def,x:p.boss.x,z:p.boss.z,hp:p.boss.hp,max:p.boss.maxHp,dead:p.boss.down,
    r:p.boss.depth,walk:p.boss.speed,stun:Math.max(0,(p.boss.staggerUntil??0)-p.t),phase:p.boss.phase,patternRoles:p.boss.patternRoles,chargeInterrupt:p.boss.chargeInterrupt,hitT:bossHitT,...duelFacts(p.boss)}:
    p.phase==='won'&&oldBoss?{...oldBoss,hp:0,dead:true}:null;
  screen.timedMods=p.timedMods;
  screen.troopPromotion=p.troopPromotion===true;
  screen.newTelegraphs=p.telegraphs;
  if (!p.boss || p.boss.down || oldBoss?.id!==p.boss.id || oldPhase!=='arena' || p.tick<oldTick) { screen.bossPatternFired=[]; screen.bossChargeBlockedUntil=0; }
  screen.bossPatternFired??=[];
  if (!screen.boss || screen.boss.dead || oldBoss?.id!==screen.boss.id || oldPhase!=='arena' || p.tick<oldTick || (screen.bossCharge && p.t-screen.bossCharge.at > CHARGE_SLIDE+CHARGE_SETTLE+DT)) screen.bossCharge=null;
  screen.battleBodies=p.bodies;
  screen.battleRadius=p.squad.radius;
  screen.battlePhase=p.boss?.phase??null;
  // Town layout is the prefix; the squads' own gear follows it and is never a town facility.
  if(screen.raid?.facilities)screen.raid.facilities.forEach((f,index)=>{
    const live=p.facilities[index];
    if(live&&tail(live.def)===f.id)Object.assign(f,{state:live.state,hp:live.dur,maxHp:live.durMax,contribution:live.contribution});
  });
  if(session.crew)screen.crewGear=session.crew.map(g=>{const live=p.facilities[g.index];
    return {...g,state:live.state,hp:live.dur,maxHp:live.durMax,rebuilt:live.rebuilt,contribution:live.contribution};});
  // 홀린 주민(방어전): 자리와 합류 여부는 방어전 판이 정한다.
  if(session.folk){screen.folk=session.folk();screen.folkJoined=session.folkJoined();}
  if(session.breachLimit){screen.breach=p.breach;screen.breachLimit=session.breachLimit;}
  if (screen.mode==='raid'&&screen.boss) screen.boss.t=(oldBoss?.t??0)+(events&&oldPhase==='arena'?DT:0);
  screen.stats.kills=p.kills;
  const {spPk,kb,down:_,...activity}=p.activity;
  Object.assign(screen.stats,activity,{kb:{...kb},spPk:Object.fromEntries(Object.entries(spPk).map(([id,lv])=>[tail(id),lv]))});
  const recovered=p.ledger.healed-screen.stats.healed;
  screen.stats.lost=p.ledger.lost;screen.stats.healed=p.ledger.healed;screen.stats.gained=p.ledger.gained;
  screen.stats.lostBy=p.losses;
  screen.stats.coins=p.rewards.reduce((n,r)=>{const x=session.rewardInfo(r.key);return n+(x?.type==='coin'?x.v:x?.type==='lucky'&&x.size===1&&r.claimed?13:0);},0);
  if(p.hero)screen.stats.heroUses=p.hero.uses;
  const priorFlameZones=screen.battleFlameZones??[];
  screen.battleFlameZones=p.flameZones??[];
  // Fire-zombie trail/death ground hazards are hostile, not allied bottles.
  screen.enemyFireZones=p.enemyFireZones??[];
  // BR owns the actual toxic area and scheduled pulses. Draw its exact radius
  // and onset/expiry even on a restored screen; do not resurrect old areas.
  const priorPools=new Set((screen.pools??[]).map(z=>z.id));
  screen.pools=(p.toxicZones??[]).map(a=>({id:a.id,x:a.x,z:a.z,radius:a.radius,
    t:Math.max(0,a.from-p.t),T:a.warning,life:Math.max(0,a.until-p.t),brToxic:true,hit:false}));
  screen.bossCorrosion=p.bossCorrosion??[];
  const end=session.result();
  const ev=[...gateEv];
  if(events){
    // 실제 복귀한 병력만 표시한다. 복원·재투영 때는 누계를 다시 띄우지 않는다.
    if(liveStep&&recovered>0)ev.push({t:'recovered',n:recovered});
    if(liveStep)for(const shot of screen.spits)if(shot.shell&&!oldCannon.has(shot.id)&&Number.isFinite(shot.sx))ev.push({t:'foeCannonFire',x:shot.sx,z:shot.sz});
    if(liveStep)for(const g of screen.folk??[])if(g.state==='join'&&g.tick===oldTick)ev.push({t:'folkJoin',n:g.n,x:g.x,z:g.z});
    if(oldPhase==='run'&&p.phase==='arena'&&screen.boss)ev.push({t:'boss',x:screen.boss.x,z:screen.boss.z});
    // Winning the chase leaves the bear and the first cart intact for their next appearance.
    if(oldPhase==='arena'&&p.phase==='won'&&p.cause==='boss'&&screen.boss?.dead){
      const retreat=screen.cyc===2 && !screen.endless && screen.mode!=='raid' &&
        ['bboss:park','bboss:parade'].includes(screen.boss.def);
      ev.push({t:retreat?'bossRetreat':'bossDead',x:screen.boss.x,z:screen.boss.z});
    }
    if(oldPhase!=='lost'&&p.phase==='lost')ev.push({t:'lose'});
    if(foeHits)ev.push({t:'foeHit',n:foeHits});
    if(p.boss&&!p.boss.down)for(const t of p.telegraphs)if(t.source==='boss'){
      const key=(t.pat??t.kind)+':'+Math.round((t.judgeAt??t.at)*20); // 같은 예고는 한 번만
      if(screen.warnHeard?.has(key))continue;
      (screen.warnHeard??=new Set()).add(key);if(screen.warnHeard.size>40)screen.warnHeard=new Set([key]);
      if((t.judgeAt??t.at)-p.t>.3)ev.push({t:'bossWarn',warn:(t.judgeAt??t.at)-p.t,kind:t.kind});
    }
    if(sameLiveBoss&&p.tick===oldTick+1&&p.boss.hp<oldBoss.hp){
      const max=p.boss.maxHp||1, dmg=oldBoss.hp-p.boss.hp;
      ev.push({t:'bossHit',x:p.boss.x,z:p.boss.z,dmg,k:hitForce(p.n)});
      const a=Math.ceil(oldBoss.hp/max*4),b=Math.ceil(p.boss.hp/max*4);
      if(b<a&&b>=1)ev.push({t:'bossBreak',x:p.boss.x,z:p.boss.z,left:b});
    }
    const seenShots=new Set(oldBullets.map(b=>b.id));
    if(screen.bullets.some(b=>!seenShots.has(b.id)))ev.push({t:'shot'});
    // A new authoritative area means a successful throw; a resumed area's floor
    // is projected above, but does not replay its bottle animation.
    if (p.tick>oldTick) for (const area of screen.battleFlameZones) {
      if (!priorFlameZones.some(z=>z.id===area.id))
        ev.push({t:'flame',x:area.x,z:area.z,x0:q.x,z0:q.z});
    }
    if(liveStep)for(const area of screen.pools)if(!priorPools.has(area.id))ev.push({t:'pool',x:area.x,z:area.z});
    const battleCues=session.cues(), rewardKills=new Set();
    // Endless already knows the committed policy outcomes. Its existing
    // lucky result event owns the sound/effect, just as the campaign event does.
    for(const id of luckyRewardIds){
      const i=battleCues.findIndex(c=>c.kind==='reward'&&c.id===id);
      if(i>=0&&battleCues[i+1]?.kind==='kill'&&battleCues[i+1]?.def==='bprop:reward-crate')rewardKills.add(battleCues[i+1]);
    }
    for(const {r,reward} of luckyClaims){
      const i=battleCues.findIndex(c=>c.kind==='reward'&&c.id===r.id&&c.key===r.key);
      // Runtime emits the receipt immediately before the source kill. This
      // preserves the actual box location even if it spawned and broke in one tick.
      const kill=i>=0&&battleCues[i+1]?.kind==='kill'&&battleCues[i+1]?.def===r.def?battleCues[i+1]:null;
      const prop=oldProps?.find(o=>o.id===r.id);
      if(kill)rewardKills.add(kill);
      const outcome=battleCues.find(c=>c.kind==='rewardClaimed'&&c.id===r.id);
      ev.push({t:'crate',type:'lucky',size:reward.size,rawSize:reward.size,
        troops:outcome?.troops,rank:outcome?.rank,
        grouped:!!reward.grouped,treasure:!!reward.treasure,coin:reward.size===1?13:0,
        tier:q.tier,x:kill?.x??(prop?(prop.x0+prop.x1)/2:q.x),z:kill?.z??prop?.z??q.z,receiptId:r.id});
    }
    // The ordinary supply receipt has the real committed delta (including
    // troop cap), not the nominal value printed on the crate. It is transient,
    // so a repeated projection or restored view must not replay it.
    if(liveStep)for(const r of battleCues.filter(c=>c.kind==='reward')){
      const reward=session.rewardInfo(r.key);
      if(reward?.type!=='men')continue;
      const outcome=battleCues.find(c=>c.kind==='rewardClaimed'&&c.id===r.id);
      if(!outcome)continue;
      const i=battleCues.indexOf(r),kill=battleCues[i+1];
      const source=kill?.kind==='kill'&&kill.def==='bprop:reward-crate'?kill:null;
      if(source)rewardKills.add(source);
      const prop=oldProps?.find(o=>o.id===r.id);
      ev.push({t:'crate',type:'men',troops:outcome.troops,x:source?.x??(prop?(prop.x0+prop.x1)/2:q.x),z:source?.z??prop?.z??q.z,receiptId:r.id});
    }
    for(const c of battleCues) {
      if(liveStep&&(c.kind==='specialLost'||c.kind==='specialLeft')){
        const old=oldSp.find(a=>a.id===c.order);
        if(old)ev.push({t:'spLose',id:old.id,k:old.k,lv:old.lv,cause:c.kind==='specialLeft'?'escort':'hit',x:q.x,z:q.z});
      } else if(c.kind==='troopPromotion'&&c.tick===p.tick&&screen.troopPromotionCue!==c.tick+':'+c.threshold){
        screen.troopPromotionCue=c.tick+':'+c.threshold;
        ev.push({t:'troopPromotion',threshold:c.threshold,name:c.name,pct:c.pct,x:q.x,z:q.z});
      }else if(c.kind==='growthStep'&&p.growth&&p.tick>oldTick){
        screen.growthFlashUntil=p.t+0.8;
      } else if(c.kind==='bossBeat'){
        ev.push({t:'bossCast',role:c.ability.endsWith('corner')?'charge':c.ability.endsWith('overwork')?'firespray':'slam'});
      } else if(c.kind==='pattern'&&c.ok&&Number.isInteger(c.pat)&&c.pat>=0&&p.boss&&!p.boss.down){
        screen.bossPatternFired[c.pat]=p.t+0.35;
        ev.push({t:'bossCast',role:p.boss.patternRoles?.[c.pat]??'slam'});
        const charge=chargeMotionForCue(c,oldTelegraphs,oldBoss,screen.boss,p.t);
        if(charge) screen.bossCharge=charge;
      } else if(c.kind==='bossStagger'&&c.charge&&screen.boss&&!screen.boss.dead){
        screen.bossChargeBlockedUntil=Math.min(c.until,p.t+.9);
        ev.push({t:'bossBlock',x:screen.boss.x,z:screen.boss.z});
      } else if(c.kind==='bossRecoil'&&screen.boss&&!screen.boss.dead){
        ev.push({t:'duelRecoil',x:screen.boss.x,z:screen.boss.z});
      } else if(c.kind==='gate'){
        const row=screen.rows[c.row], cell=row?.cells[c.cell];
        if(cell)ev.push({t:'gate',row:row.id,cell:c.cell,op:c.op,v:c.value,before:c.before,after:c.n,
          x:(cell.x0+cell.x1)/2,z:c.z});
        if(c.n===0)screen.cause='gate';
      } else if(c.kind==='gateFlip'){
        const row=screen.rows[c.row],cell=row?.cells[c.cell];
        if(cell)ev.push({t:'flip',row:row.id,v:c.value,cap:c.cap,x:(cell.x0+cell.x1)/2,x0:cell.x0,x1:cell.x1,z:c.z});
      } else if(c.kind==='foeAct'&&c.act==='leap'&&c.landing&&c.ok&&liveStep){
        ev.push({t:'leap',x:c.x,z:c.z});
      } else if(c.kind==='contact'&&c.ok&&liveStep){
        const explosion=explosionCue(c,true);if(explosion)ev.push(explosion);
      } else if(c.kind==='kill'&&c.def?.startsWith('bfoe:')){
        const id=lookOf(c.def);
        if(id==='hot-drum'||id==='hot-coal'||id==='snowball'||id===DECOY||DUEL_WALLS.has(id)){ev.push({t:'duelBreak',what:id,x:c.x,z:c.z});continue;}
        const explosion=explosionCue(c);if(explosion&&liveStep)ev.push(explosion);
        const hit=airHit(c,true);
        ev.push({t:'kill',kind:normal.has(id)?id:'grunt',x:hit.x,z:hit.z,...(hit.airY?{airY:hit.airY}:{}),...(explosion?{explosive:true}:{})});
      } else if(c.kind==='kill'&&c.def?.startsWith('bprop:')){
        const explosion=explosionCue(c);
        if(explosion){if(liveStep)ev.push(explosion);}else if(!rewardKills.has(c))ev.push({t:'propBreak',def:tail(c.def)});
      } else if(c.kind==='breach'&&liveStep){
        ev.push({t:'breach',n:c.n,limit:c.limit,x:c.x});
      } else if(c.kind==='loss'&&c.amount){
        ev.push({t:'loss',cause:c.cause,n:c.amount,x:q.x,z:q.z});
        if(!q.n)screen.cause=c.cause;
      } else if(c.kind==='foeCannonImpact'&&liveStep)ev.push({...c,t:'foeCannonImpact'});
      else if(c.kind==='shotHit')ev.push({...airHit(c),t:'shotHit'});
      else if(c.kind==='heroBasicVfx')ev.push({...c,t:'heroBasicVfx'});
      else if(c.kind==='heroSkillVfx')ev.push({...c,t:'heroSkillVfx'});
      else if(liveStep&&screen.raid&&(['facilityHeal','facilityBreak','facilityAbsorb','facilityRebuild'].includes(c.kind)||(c.kind==='allied'&&c.what==='facility'&&c.ok))){
        // 시설과 분대가 실제로 한 일만 그린다. 마을 시설 뒤에 붙은 것은 분대의 장비다.
        const i=c.facility??c.index,g=screen.crewGear?.find(x=>x.index===i);
        if(g){
          const at={cls:g.cls,x:g.x,z:g.z};
          if(c.kind==='facilityAbsorb'){
            const last=ev.find(e=>e.t==='crewBlock'&&e.cls===g.cls);   // 같은 틱에 여럿이 뜯으면 한 번에 적는다
            if(last)last.n+=c.n;else ev.push({t:'crewBlock',...at,x:c.x??g.x,n:c.n});
          }else if(c.kind==='facilityBreak')ev.push({t:'crewBreak',...at});
          else if(c.kind==='facilityRebuild')ev.push({t:'crewBuild',...at});
          else if(Number.isFinite(c.x))ev.push({t:'crewFlare',...at,hitX:c.x,hitZ:c.z,secs:SQUAD_FLARE.secs[screen.raid.flare-1]});
          continue;
        }
        const f=screen.raid.facilities?.[i];if(!f)continue;
        if(c.kind==='facilityAbsorb'){if(!ev.some(e=>e.t==='wallHit'))ev.push({t:'wallHit',x:c.x??f.x,z:f.z});continue;}
        if(c.kind==='facilityRebuild')continue;
        const at={id:f.id,x:f.x,z:f.z},aim=Number.isFinite(c.x)?{hitX:c.x,hitZ:c.z}:null;
        if(c.kind==='facilityBreak')ev.push({t:'fac_break',...at});
        else if(c.kind==='facilityHeal')ev.push({t:f.id==='bell'?'fac_reserve':'fac_stabilize',...at,n:c.n});
        else if(aim&&f.id==='mortar')ev.push({t:'fac_projectile',...at,...aim,impactTick:p.tick+Math.round(MORTAR_FLIGHT/DT)});
        else if(aim)ev.push({t:'fac_fire',...at,...aim});
        else ev.push({t:f.id==='magazine'?'fac_supply':'fac_light',...at});
      }
      else if(c.kind==='allied'&&c.what==='skill'&&c.ok&&screen.hero)ev.push({t:'heroCast',id:screen.hero.id,x:screen.hero.x??q.x,z:screen.hero.z??q.z});
      else if(c.kind==='allied'&&c.ok&&c.source&&(c.what==='basic'||c.what==='targeted'))ev.push({t:'vfxCast',source:c.source,sourceId:c.sourceId,sourceDef:c.sourceDef,sourceOrder:c.sourceOrder,ability:c.ability});
    }
    for(const x of q.sp){
      const old=oldSp.find(a=>a.id===x.id);
      if(!old){ev.push({t:'spGet',k:x.k,x:q.x,z:q.z});}
      else if(old.lv<x.lv){ev.push({t:'spUp',k:x.k,lv:x.lv,x:q.x,z:q.z});}
    }
  }
  if(end) {
    const settle=session.settlementFacts();
    if(settle){
      screen.stats.kills=settle.kills;
      // Existing product quest judge reads the same immutable terminal facts.
      if(settle.questFacts){
        const {crates,luck,treasure}=settle.questFacts;
        Object.assign(screen.stats,{crates,luck:[...luck],treasure});
        screen.questFacts=settle.questFacts;
      }
    }
    for(const [role,amounts] of Object.entries(end.contributions.byRole))
      screen.stats.dmg[role]=Object.values(amounts).reduce((a,b)=>a+b,0);
    screen.stats.healedBy=Object.fromEntries(Object.entries(end.stats?.healing??{}).map(([role,x])=>[role,x.squad??0]));
  }
  screen.ev=ev;
  return screen;
}
