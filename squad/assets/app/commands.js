import {C02_LEVELS} from '../c02.js';
// AR-I-A01 command/query contract. The UI may only send the commands listed
// here; internal owner commands (replace-progress, grant-resolved, terminal,
// project-events, ...) are reachable only from A01 handlers and settlers.
import {prepareSummon} from '../domain/roster.js';
import {planCampaignSettlement,planEndlessSettlement,planEnding} from '../domain/settlement.js';
import {WALLET_IDS as W} from '../catalog/wallet-data.js';
import {rosterFactsOf,narrativeCtx} from './owners.js';
import {sceneQuery,sceneHasUpcoming,sceneUpcomingIds} from '../domain/scene.js';
import {defaults} from '../store.js';
import {walletPort,SUPPLY_EMPTY} from './game.js';

/** UI-admissible owner commands (owner → command types). */
export const UI_OWNER_COMMANDS=Object.freeze({
  M01:Object.freeze(['select-cycle']),
  M02:Object.freeze(['raise-upgrade','raise-final','raise-lead','raise-star','buy-pack','summon','give-pick',
    'set-lead','set-support','toggle-support','buy-slot','set-ammo','set-gun']),
  M03:Object.freeze(['recruit','gear','hire-unit','promote','train','craft-kit','equip-kit','build-facility',
    'repair-pay','auto','hire','direct-cons','sync-defense']),
  M05:Object.freeze(['buy-decor','dispatch','choose-research']),
  N01:Object.freeze(['start-scene','replay-scene','advance-scene','choose-scene','skip-scene','complete-scene']),
  N02:Object.freeze(['tap-plaza','answer-camp']),
  N03:Object.freeze(['ack-acquisition','ack-settlement','ack-news','ack-result','ack-defense-news',
    'see-news','log-notice']),
});
const RUN_SOURCES=Object.freeze(['campaign','endless']);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const count=n=>Number.isSafeInteger(n)&&n>=0;
const reject=code=>({ok:false,code});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const SETTINGS_KEYS=new Set(Object.keys(defaults().set));
const CODEX_KINDS=new Set(['foe','unit','hero','biome']);
const uint32=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;

/** N01 read model over one game (queue head, active session, past list). */
export const sceneNow=(catalog,g)=>sceneQuery(g.scene,narrativeCtx(catalog,g,{active:g.app.sceneSession}),catalog);
/** 이 자리(where)에서 지금 열릴 장면이 하나라도 있는지 본다. */
export const sceneUpcoming=(catalog,g,where)=>sceneHasUpcoming(g.scene,narrativeCtx(catalog,g,{active:g.app.sceneSession}),catalog,where);
/** 이 자리(where)에서 지금 열릴 장면 ID를 재생 순서대로 돌려준다. */
export const scenesAhead=(catalog,g,where)=>sceneUpcomingIds(g.scene,narrativeCtx(catalog,g,{active:g.app.sceneSession}),catalog,where);
/** 플레이어가 낼 수 있는 명령(소유자 명령 · 전투 · 장면 · 정산)의 처리기 묶음을 만든다. */
export function createCommands({catalog}){
  function keepRoute(tx,route){
    if(route)tx.patchApp(a=>{a.sceneRoute={id:tx.newId(),route};});
  }
  const handlers={
    /** Player owner command (whitelisted). */
    owner(tx,cmd){
      const {owner}=cmd;let command=cmd.command;
      if(!record(command)||!UI_OWNER_COMMANDS[owner]?.includes(command.type))return reject('NOT_ADMISSIBLE');
      if(owner==='M02'&&command.type==='summon'){
        // K01 seed is chosen once by the caller and travels with the command,
        // so a retried command (same cmdId) rebuilds the identical draw tape.
        if(!uint32(command.seed)||!count(command.count))return reject('INVALID_INPUT');
        const g=tx.game;
        try{command=prepareSummon(catalog,g.roster,rosterFactsOf(g),walletPort(catalog,g.wallet),
          {cmdId:cmd.cmdId,count:command.count,seed:command.seed,revision:tx.revision});}
        catch{return reject('INSUFFICIENT');}
      }
      if(owner==='M03'&&['auto','hire'].includes(command.type)&&
        (!Array.isArray(command.rolls)||command.rolls.some(x=>!(Number.isFinite(x)&&x>=0&&x<1))))return reject('INVALID_ROLLS');
      return {value:{outcome:tx.run(owner,command)??null}};
    },
    /** A01 app-slice preferences (no owner economy). */
    'app.settings'(tx,{key,value}){
      if(!SETTINGS_KEYS.has(key)||typeof value!=='boolean')return reject('INVALID_INPUT');
      tx.patchApp(a=>{a.set[key]=value;});return {};
    },
    'app.tips'(tx,{keys}){
      if(!Array.isArray(keys)||!keys.length||keys.some(k=>typeof k!=='string'||!k||k.length>64))return reject('INVALID_INPUT');
      tx.patchApp(a=>{for(const k of keys)a.tips[k]=1;});return {};
    },
    'app.codex'(tx,{kind,ids}){
      if(!CODEX_KINDS.has(kind)||!Array.isArray(ids)||ids.some(x=>typeof x!=='string'||!x))return reject('INVALID_INPUT');
      tx.patchApp(a=>{for(const id of ids)if(!a.codex[kind].includes(id))a.codex[kind].push(id);});return {};
    },
    'app.heroes-seen'(tx,{ids}){
      if(!Array.isArray(ids)||ids.some(x=>typeof x!=='string'||!x))return reject('INVALID_INPUT');
      tx.patchApp(a=>{for(const id of ids)if(!a.seenHeroes.includes(id))a.seenHeroes.push(id);});return {};
    },
    'app.marks'(tx,{seenSim,nagged,backupAt}){
      for(const v of [seenSim,nagged,backupAt])if(v!==undefined&&!count(v))return reject('INVALID_INPUT');
      tx.patchApp(a=>{if(seenSim!==undefined)a.seenSim=Math.max(a.seenSim,seenSim);
        if(nagged!==undefined)a.nagged=nagged;if(backupAt!==undefined)a.backupAt=backupAt;});return {};
    },
    'app.supply'(tx,{supply}){
      if(!record(supply)||Object.keys(supply).some(k=>!(k in SUPPLY_EMPTY))||
        ['men','legend','revive'].some(k=>supply[k]!==undefined&&typeof supply[k]!=='boolean')||
        (supply.relic!==undefined&&typeof supply.relic!=='string'))return reject('INVALID_INPUT');
      tx.patchApp(a=>{a.supply={...SUPPLY_EMPTY,...a.supply,...supply};});return {};
    },
    /** First ending acknowledgement: M01 flag + M04 parts gift atomically. */
    'campaign.ending'(tx,{cycle}){
      const plan=planEnding(tx.game.progress,cycle);if(!plan.ok)return plan;
      // The gift and ending access are after the existing durable N01 outcome.
      if(cycle===1||cycle===2){
        const h=tx.game.scene.history[cycle===1?'ending1':'narrative-scene:ending2'];
        if(!h||h.omitted||!(h.read||h.skipped))return reject('ENDING_SCENE_PENDING');
      }
      tx.plan(plan.steps);for(const e of plan.events)tx.event('M01',e);
      if(cycle===2)tx.run('M02',{type:'join-progress'},{internal:true});
      return {value:plan.result};
    },
    /** Idempotent boot reconciliation (legacy syncDefense/onBoot/scene reconcile). */
    'app.boot'(tx){
      // A never-written game has nothing to reconcile; P01 creates the save on the first real command.
      if(!tx.created)return {commit:'none'};
      const before=tx.game;
      if(tx.game.progress.cyc[2]?.maxL>C02_LEVELS)tx.run('M02',{type:'join-progress'},{internal:true});
      tx.run('M03',{type:'sync-defense'},{internal:true});
      tx.run('M05',{type:'boot-village'},{internal:true});
      if(!tx.game.app.sceneSession && !tx.game.app.sceneRoute)keepRoute(tx,tx.run('N01',{type:'reconcile-scenes'},{internal:true})?.continuation);
      return same(before,tx.game)?{commit:'none'}:{};
    },
    /** Sortie admission: launch cost, village day and active battle in ONE CAS. */
    'run.launch'(tx,cmd){
      const {runId,source,mode,active,supply,day,firstSortie,seenSim}=cmd;
      if(typeof runId!=='string'||!runId||!RUN_SOURCES.includes(source)||!record(active)||
        active.runId!==runId||active.source!==source||active.kind!=='battle')return reject('INVALID_INPUT');
      if(supply){
        if(!count(supply.cost)||typeof supply.relicFree!=='boolean')return reject('INVALID_INPUT');
        const changes=[...(supply.cost?[{id:W.coins,delta:-supply.cost}]:[]),...(supply.relicFree?[{id:W.relicTicket,delta:-1}]:[])];
        if(changes.length)tx.plan([{owner:'M04',command:{type:'wallet.change',changes},reason:'endless-supply',meta:{runId}}]);
        tx.patchApp(a=>{a.supply={...SUPPLY_EMPTY};});
      }
      if(tx.game.app.result)tx.patchApp(a=>{a.result=null;});
      if(day)tx.run('M05',{type:'advance-day',mode,expectedDay:day.expectedDay,runId},{internal:true});
      if(firstSortie)tx.patchApp(a=>{Object.assign(a.tips,{townStory:1,story:1,endgame:1});});
      if(count(seenSim))tx.patchApp(a=>{a.seenSim=Math.max(a.seenSim,seenSim);});
      return {commit:'start',active,value:{runId}};
    },
    /** The win result has been shown: a later reload has nothing left to show. */
    'result.shown'(tx,{runId}){
      if(typeof runId!=='string'||tx.game.app.result?.runId!==runId)return {commit:'none'};
      tx.patchApp(a=>{a.result=null;});return {};
    },
    /** A checkpoint that can no longer be restored (rules changed): drop it unpaid. */
    'run.discard'(tx,{runId,source}){
      if(typeof runId!=='string'||!RUN_SOURCES.includes(source))return reject('INVALID_INPUT');
      return {commit:'clear',target:{runId,source},value:{runId}};
    },
    /** N01: queue the scenes due at a trigger point (legacy dueScenes order + C01). */
    'scene.enqueue'(tx,{where}){
      if(!record(where))return reject('INVALID_INPUT');
      if(tx.game.app.sceneRoute)return reject('CONTINUATION_PENDING');
      const continuation=where.kind==='card'?{kind:'card',cycle:where.cycle,L:where.L}:where.kind==='after'||where.kind==='first'?{kind:'hub'}:null;
      const r=tx.run('N01',{type:'enqueue-scenes',where,continuation},{internal:true});
      keepRoute(tx,r?.continuation);
      return {value:{continuation:r?.continuation??null,nextId:sceneNow(catalog,tx.game).nextId}};
    },
    /** N01: one shown beat per saved cursor; retries cannot advance a different beat. */
    'scene.advance'(tx,{id,sessionId,cursor}){
      const a=tx.game.app.sceneSession;
      if(!a||a.occurrenceId!==id||a.sessionId!==sessionId||a.replay||!Number.isSafeInteger(cursor)||a.cursor!==cursor)
        return reject('STALE_SCENE');
      if(cursor<0||cursor>=a.frames.length-1)return reject('INVALID_CURSOR');
      tx.run('N01',{type:'advance-scene',id,sessionId,cursor});
      return {value:{cursor:tx.game.app.sceneSession.cursor}};
    },
    /** N01: close the shown scene in one transaction (read to the end, or skipped). */
    'scene.finish'(tx,{id,sessionId,read}){
      const a=tx.game.app.sceneSession;
      if(!a||a.occurrenceId!==id||a.sessionId!==sessionId||typeof read!=='boolean')return reject('STALE_SCENE');
      let continuation=null;
      if(read){
        for(let c=a.cursor;c<a.frames.length;c++)tx.run('N01',{type:'advance-scene',id,sessionId,cursor:c});
        continuation=tx.run('N01',{type:'complete-scene',id,sessionId,cursor:a.frames.length})?.continuation??null;
      }else{
        for(let guard=0;tx.game.app.sceneSession&&guard<=a.frames.length;guard++){
          const s=tx.game.app.sceneSession;
          continuation=tx.run('N01',{type:'skip-scene',id,sessionId,cursor:s.cursor})?.continuation??null;
        }
        if(tx.game.app.sceneSession)return reject('CHOICE_REQUIRED');
      }
      keepRoute(tx,continuation);
      return {value:{continuation,nextId:sceneNow(catalog,tx.game).nextId}};
    },
    'scene.route.ack'(tx,{id}){
      if(typeof id!=='string'||tx.game.app.sceneRoute?.id!==id)return reject('STALE_SCENE');
      tx.patchApp(a=>{a.sceneRoute=null;});return {};
    },
    'progress.resumed'(tx){tx.editProgress(p=>{p.stats.resumes++;});return {};},
    /** S04 direct defense / repair terminal (no resumable battle): one CAS. */
    'defense.terminal'(tx,{facts,rec,lead,scar,sleep,rolls,result,telemetry}){
      if(!record(facts)||typeof facts.runId!=='string'||!['defense','repair'].includes(facts.kind))return reject('INVALID_INPUT');
      const outcome=tx.run('M03',{type:'terminal',facts,receipt:false,rec,lead,scar,sleep,rolls},{internal:true});
      return {value:{outcome},run:{facts,result,context:telemetry??{}}};
    },
  };
  const settlers={
    campaign(tx,{facts,ctx,result,view}){
      const plan=planCampaignSettlement(tx.game.progress,facts,{...ctx,receipt:false});
      if(!plan.ok)return plan;
      tx.plan(plan.steps);for(const e of plan.events)tx.event('M01',e);
      // The story plays before the result screen. Keep what that screen shows in the same commit as the reward,
      // so a reload in the middle of the story still ends on it (cleared by result.shown).
      if(facts.outcome==='won'&&record(view))tx.patchApp(a=>{a.result={runId:facts.runId,cycle:facts.cycle,level:facts.level,value:structuredClone(plan.result),view:structuredClone(view)};});
      return {value:{...plan.result,outcome:facts.outcome},run:{facts,result,context:ctx.telemetry??{}}};
    },
    endless(tx,{facts,ctx,result}){
      const plan=planEndlessSettlement(tx.game.progress,facts,{...ctx,receipt:false});
      if(!plan.ok)return plan;
      tx.plan(plan.steps);for(const e of plan.events)tx.event('M01',e);
      return {value:{...plan.result,outcome:facts.outcome},run:{facts,result,context:ctx.telemetry??{}}};
    },
  };
  return {handlers,settlers};
}
