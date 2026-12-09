/* BR5/6/7 public read and acknowledgement contract. DOM-free. */
import { MATES, MATE_IDS, HEROES, PETS } from './roster.js';
import { heroLvOf, endedCycles, maxCycle } from './store.js';
import { joined, canLead, canSup, isAway } from './mates.js';
import { townStageInfo, dayPhase, BUILDINGS } from './town.js';
import { raidDue, guardOn } from './guard.js';
import { scarred } from './defense.js';
import { QUEST, questInfo } from './quest.js';
import { labOpen } from './lab.js';
import { decoOwned, freeOf } from './deco.js';
import { peekBond, lineOpen, plazaInfo } from './bond.js';
import { BOND_LINES } from './story.js';
import { isSeen } from './chronicle.js';
import { sendOpen } from './send.js';
import { acquisitions, pendingAcquisitions, pendingSettlements, acknowledgeAcquisition, acknowledgeSettlement, newsHead, takeNews } from './brstate.js';
export { acquisitions, pendingAcquisitions, acknowledgeAcquisition, newsHead };
export const DESTINATIONS = Object.freeze(['mate','radio','quests','lab','deco','town','guard']);
const knownMate = id => MATE_IDS.includes(id);
export function mateDetail(d, id) {
  if (!knownMate(id) || !joined(d,id)) return null;
  const m = d.mates[id], away = isAway(d,id), supportOpen = endedCycles(d) >= 1;
  return { id, name: MATES[id].name, role: MATES[id].kind, lv: heroLvOf(d,id), star: m.star, sig: m.sig, res: m.res,
    leadSkill: HEROES[id].skill.name, supportSkill: PETS[id].fxName, away, lead: d.deck.lead === id, support: d.deck.sup.includes(id),
    canLead: !away && canLead(d,id), canSupport: supportOpen && !away && canSup(d,id) && id !== d.deck.lead && (d.deck.sup.includes(id) || d.deck.sup.length < d.pets.slots),
    supportOpen, bond: { ...peekBond(d,id) } };
}
export function acquisitionCards(d) {
  return pendingAcquisitions(d).map(x => ({ ...x, mate: mateDetail(d,x.id) }));
}
export function settlementCards(d) {
  const alarm = !!raidDue(d);
  return pendingSettlements(d).map(x => ({ ...x, eligible: !alarm && !isAway(d,x.id) }));
}
export function confirmSettlement(d, token) {
  const x = acquisitions(d).find(x => x.token === token);
  if (!x || !x.acknowledged) return {ok:false,changed:false,why:'stale'};
  if (x.settled) return {ok:true,changed:false,id:x.id};
  if (raidDue(d) || isAway(d,x.id)) return {ok:false,changed:false,why:'unavailable'};
  return acknowledgeSettlement(d,token);
}
export function lifeSnapshot(d) {
  const visits = plazaInfo(d).who;
  const ids = [...new Set([...BUILDINGS.map(b => b.id),'quests','lab','shop'])];
  const locked = { radio: endedCycles(d)<1, guard: !guardOn(d), fort: !guardOn(d), quests: maxCycle(d)<QUEST.cycle, lab: !labOpen(d), shop: endedCycles(d)<1 };
  return { stage: {...townStageInfo(d)}, phase: {...dayPhase(d)}, alarm: raidDue(d),
    mates: MATE_IDS.filter(id=>joined(d,id)).map(id=>({ id, away:isAway(d,id), present:!isAway(d,id), visitor:!isAway(d,id)&&visits.some(v=>v.id===id), bond:{...peekBond(d,id)} })),
    facilities: Object.fromEntries(ids.map(id=>[id,{locked:!!locked[id],scar:scarred(d,id)}])),
    seen: Array.isArray(d.story?.seen) ? d.story.seen.slice() : [] };
}
/* Only existing public gates; no author manuscript imported into runtime.
   BR4 supplies approved data. Multi-line, compact and original are mutually exclusive. */
export function storyGuard(d, gate = {}) {
  if (!gate || typeof gate !== 'object' || Array.isArray(gate)) return false;
  if(Object.keys(gate).some(k=>!['need','mate','present','noAlarm','ended','facility'].includes(k)))return false;
  const list = v => v == null ? [] : Array.isArray(v) ? v : [v];
  if (!list(gate.need).every(id=>typeof id==='string' && isSeen(d,id))) return false;
  if (!list(gate.mate).every(id=>knownMate(id)&&joined(d,id))) return false;
  if (!list(gate.present).every(id=>knownMate(id)&&joined(d,id)&&!isAway(d,id))) return false;
  if (gate.noAlarm && raidDue(d)) return false;
  if (gate.ended != null && (!Number.isInteger(gate.ended)||endedCycles(d)<gate.ended)) return false;
  if (gate.facility != null) {
    const f=lifeSnapshot(d).facilities[gate.facility];
    if (!f || f.locked || f.scar) return false;
  }
  return true;
}
export function bondEpisode(d,id,lv,episode=null) {
  if (!knownMate(id)||!Number.isInteger(lv)||lv<1||lv>5||!joined(d,id)||(peekBond(d,id)?.s||0)<lv) return null;
  const original=BOND_LINES[id]?.[lv-1];
  if (!lineOpen(d,original)) return null;
  const compact = (v) => typeof v==='string' && v ? [{who:id,text:v}] : Array.isArray(v) && v.length && v.every(l=>l&&typeof l.who==='string'&&typeof l.text==='string'&&l.text) ? v.map(l=>({who:l.who,text:l.text})) : null;
  if (episode && storyGuard(d,episode.gate)) {
    const lines=compact(episode.lines), fallback=compact(episode.compactFallback);
    if (lines) return {id,lv,kind:'expanded',lines,compactFallback:fallback||compact(original.text)};
    if (fallback) return {id,lv,kind:'compact',lines:fallback};
  }
  return {id,lv,kind:'original',lines:compact(original.text)};
}
const info = (kind, token, reason='') => ({kind,token,destination:null,targetId:null,availability:'info',reason,fallback:null,label:'확인'});
const route = (kind, token, destination, targetId=null, label='보기', reason='', fallback=null) => ({kind,token,destination,targetId,availability:reason?'fallback':'ready',reason,fallback,label});
export function newsAction(d) {
  const head=newsHead(d); if(!head)return null;
  const n=head.news, t=head.token;
  const fallback=(reason)=>route(n.k,t,'town',null,'마을 보기',reason,'town');
  switch(n.k) {
    case 'bond':
      if(!bondEpisode(d,n.id,n.lv))return info(n.k,t,'unavailable');
      return route(n.k,t,'mate',n.id,'동료 보기',isAway(d,n.id)?'away':'',isAway(d,n.id)?'mate':null);
    case 'quest': {
      if(!Number.isInteger(n.L)||!questInfo(d,QUEST.cycle,n.L).on||!d.quest?.[n.L])return info(n.k,t,'completed-or-missing');
      if(maxCycle(d)<QUEST.cycle)return fallback('locked');
      if(raidDue(d)||scarred(d,'quests'))return fallback(raidDue(d)?'alarm':'scar');
      return route(n.k,t,'quests',n.L,'의뢰 게시판');
    }
    case 'send':
      if(!knownMate(n.id)||!joined(d,n.id))return info(n.k,t,'missing');
      if(!sendOpen(d)||isAway(d,n.id))return route(n.k,t,'mate',n.id,'동료 보기',isAway(d,n.id)?'away':'locked','mate');
      return route(n.k,t,'radio',n.id,'돌아온 동료 보기');
    case 'lab':
      if(!labOpen(d)||scarred(d,'lab'))return fallback(!labOpen(d)?'locked':'scar');
      return route(n.k,t,'lab',null,'연구소 보기');
    case 'deco': {
      const owned=decoOwned(d);
      if(typeof n.id!=='string'||!Object.hasOwn(owned,n.id)||!owned[n.id])return info(n.k,t,'missing');
      if(!freeOf(d,n.id,owned))return info(n.k,t,'already-placed');
      // Placement tab exists before the shop unlocks; no purchase or auto-place.
      return route(n.k,t,'deco',n.id,'꾸미기 보기');
    }
    case 'joy': return route(n.k,t,'town',null,'마을 보기');
    case 'mig': case 'fest': return info(n.k,t);
    default: return info('unknown',t,'unknown');
  }
}
export function alarmAction(d) {
  const a=raidDue(d);
  return a&&guardOn(d)?route('alarm','alarm:'+a.c+':'+a.k,'guard',null,'수비대 보기'):null;
}
/* Recompute immediately at click/commit, never route from stale payload.
   Caller owns screen success; move requires exact current destination and target. */
export function acknowledgeNews(d,token,action={kind:'confirm'}) {
  const desc=newsAction(d);
  if(!desc||desc.token!==token)return {ok:false,changed:false,why:'stale'};
  if(action.kind==='later')return {ok:true,changed:false};
  if(action.kind==='move') {
    if(action.opened!==true||!desc.destination||desc.destination!==action.destination||desc.targetId!==action.targetId)return {ok:false,changed:false,why:'route'};
  } else if(action.kind!=='confirm')return {ok:false,changed:false,why:'action'};
  takeNews(d.town,1);
  return {ok:true,changed:true};
}
