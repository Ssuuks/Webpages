import { FACILITY_UNLOCK } from './facilities.js';
/* BR5/6/7 public read and acknowledgement contract. DOM-free. */
import { MATES, MATE_IDS, HEROES, PETS } from './roster.js';
import { heroLvOf, endedCycles, callOpen, capStage, upgMaxAt, heroMaxAt } from './store.js';
import { joined, canLead, canSup, isAway, supportOpen } from './mates.js';
import { townStageInfo, dayPhase, BUILDINGS } from './town.js';
import { raidDue, guardOn } from './guard.js';
import { featureNew } from './unlocks.js';
import { QUEST, questInfo, questsOpen } from './quest.js';
import { labOpen } from './lab.js';
import { c02RewardLevel, c02AmmoEvent } from './c02.js';
import { bonding, peekBond, lineOpen, plazaInfo } from './bond.js';
import { BOND_LINES } from './story.js';
import { isSeen } from './chronicle.js';
import { sendOpen } from './send.js';
import { acquisitions, pendingAcquisitions, pendingSettlements, acknowledgeAcquisition, acknowledgeSettlement, newsHead, newsRows, dropNews, inboxRows } from './brstate.js';
export { acquisitions, pendingAcquisitions, acknowledgeAcquisition, newsHead, newsRows, inboxRows };
const knownMate = id => MATE_IDS.includes(id);
/** 합류한 동료 한 명의 상세 정보(레벨 · 스킬 · 편성 가능 여부 · 인연)를 모은다. */
export function mateDetail(d, id) {
  if (!knownMate(id) || !joined(d,id)) return null;
  const m = d.mates[id], away = isAway(d,id), support = supportOpen(d);
  return { id, name: MATES[id].name, role: MATES[id].kind, lv: heroLvOf(d,id), star: m.star, sig: m.sig, res: m.res,
    leadSkill: HEROES[id].skill.name, supportSkill: PETS[id].fxName, away, lead: d.deck.lead === id, support: d.deck.sup.includes(id),
    canLead: !away && canLead(d,id), canSupport: support && !away && canSup(d,id) && id !== d.deck.lead && (d.deck.sup.includes(id) || d.deck.sup.length < d.pets.slots),
    supportOpen: support, bond: { ...peekBond(d,id) } };
}
/** 아직 확인하지 않은 합류 알림에 동료 상세를 붙인다. */
export function acquisitionCards(d) {
  return pendingAcquisitions(d).map(x => ({ ...x, mate: mateDetail(d,x.id) }));
}
/** 마을 정착 확인이 남은 동료와 지금 확인할 수 있는지를 모은다. */
export function settlementCards(d) {
  const alarm = !!raidDue(d);
  return pendingSettlements(d).map(x => ({ ...x, eligible: !alarm && !isAway(d,x.id) }));
}
/** 동료의 마을 정착을 확인 처리한다(경보 중이거나 파견 중이면 미룬다). */
export function confirmSettlement(d, token) {
  const x = acquisitions(d).find(x => x.token === token);
  if (!x || !x.acknowledged) return {ok:false,changed:false,why:'stale'};
  if (x.settled) return {ok:true,changed:false,id:x.id};
  if (raidDue(d) || isAway(d,x.id)) return {ok:false,changed:false,why:'unavailable'};
  return acknowledgeSettlement(d,token);
}
/** 마을의 지금 모습(단계 · 시간대 · 경보 · 동료 · 시설)을 한 번에 모은다. */
export function lifeSnapshot(d) {
  const visits = plazaInfo(d).who;
  const ids = [...new Set([...BUILDINGS.map(b => b.id),'quests','lab','shop'])];
  const locked = { radio: !callOpen(d), guard: !guardOn(d), fort: !guardOn(d), quests: !questsOpen(d), lab: !labOpen(d), shop: endedCycles(d)<1 };
  return { stage: {...townStageInfo(d)}, phase: {...dayPhase(d)}, alarm: raidDue(d),
    mates: MATE_IDS.filter(id=>joined(d,id)).map(id=>({ id, away:isAway(d,id), present:!isAway(d,id), visitor:!isAway(d,id)&&visits.some(v=>v.id===id), bond:{...peekBond(d,id)} })),
    facilities: Object.fromEntries(ids.map(id=>[id,{locked:!!locked[id]}])),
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
    if (!f || f.locked) return false;
  }
  return true;
}
/** 열린 인연 이야기의 대사를 고른다(긴 이야기, 짧은 이야기, 원래 대사 순). */
export function bondEpisode(d,id,lv,episode=null) {
  if (!knownMate(id)||!Number.isInteger(lv)||lv<1||lv>5||!bonding(d,id)||(peekBond(d,id)?.s||0)<lv) return null;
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
/* token을 주면 목록의 그 소식, 없으면 맨 앞 소식 */
export function newsAction(d,token=null) {
  const row=token==null?newsHead(d):newsRows(d).find(x=>x.token===token); if(!row)return null;
  const n=row.news, t=row.token;
  const fallback=(reason)=>route(n.k,t,'town',null,'마을 보기',reason,'town');
  switch(n.k) {
    case 'bond':
      if(!bondEpisode(d,n.id,n.lv))return info(n.k,t,'unavailable');
      return route(n.k,t,'mate',n.id,'동료 보기',isAway(d,n.id)?'away':'',isAway(d,n.id)?'mate':null);
    case 'quest': {
      if(!Number.isInteger(n.L)||!questInfo(d,QUEST.cycle,n.L).on||!d.quest?.[n.L])return info(n.k,t,'completed-or-missing');
      if(!questsOpen(d))return fallback('locked');
      if(raidDue(d))return fallback('alarm');
      return route(n.k,t,'quests',n.L,'의뢰 게시판');
    }
    case 'send':
      if(!knownMate(n.id)||!joined(d,n.id))return info(n.k,t,'missing');
      if(!sendOpen(d)||isAway(d,n.id))return route(n.k,t,'mate',n.id,'동료 보기',isAway(d,n.id)?'away':'locked','mate');
      return route(n.k,t,'radio',n.id,'돌아온 동료 보기');
    case 'lab':
      if(!labOpen(d))return fallback('locked');
      return route(n.k,t,'lab',null,'연구소 보기');
    case 'joy': return route(n.k,t,'town',null,'마을 보기');
    case 'mig': case 'fest': return info(n.k,t);
    default: return info('unknown',t,'unknown');
  }
}
/* 주요 알림: 새로 열린 것과 밤 행렬 경보만 한 번 자동으로 띄운다. 나머지 소식은 마을 알림 띠(newsAction)가 맡는다.
   그 판을 이긴 직후에만 나오므로 이미 지나온 저장에는 몰려 나오지 않는다. 별로 여는 탄종과 마을 기능(event)은 판과 상관없이 소개 장면 뒤에 나온다. 출격 정비에서 고르는 것(section)은 마을이 아니라 출격 준비에서 알린다. scene이 있으면 소개 장면을 본 뒤에 나온다. */
const ammoRow = (id,name,text,scene) => ({id,cycle:2,L:c02RewardLevel(id),event:c02AmmoEvent(id)!==null,icon:'fx_'+id,name,text,scene,label:'탄종 고르기',section:'ldAmmoWrap'});
/* 1·2장 마을 기능: 열리면(featureNew) 해금 장면이 나오고 바로 뒤에 이 안내가 이어진다. 장면과 안내가 같은 판정을 읽는다. */
const featureRow = (feature,name,text,scene,facility,id=(facility?'fac-':'class-')+feature,cycle=1) => ({id,cycle,L:0,event:true,feature,facility,icon:facility?'gear':'crew',name,text,scene,
  label:facility?'시설 보기':'분대 보기',opens:'guard',panel:facility?'facs':'units'});
export const MAJOR_UNLOCKS = Object.freeze([
  {id:'watchtower',cycle:1,L:FACILITY_UNLOCK.tower-1,icon:'gear',name:'감시탑',text:'자동 방어를 할 수 있어요',label:'시설 보기',opens:'guard',panel:'facs'},
  featureRow('sniper','저격조','밤 행렬을 막을 때 저격수가 함께 나가요','c1_unlock_sniper',false),
  featureRow('heavy','중화기조','밤 행렬을 막을 때 로켓병이 함께 나가요','c1p02_town_crater',false),
  featureRow('engineer','공병조','길에 바리케이드를 세워 앞의 손실을 먼저 받아요','c1_unlock_engineer',false),
  featureRow('medic','의무조','밤 행렬을 막을 때 의무병이 전투 손실을 되살려요','c1_unlock_medic',false),
  featureRow('scout','정찰조','무엇이 오는지 미리 알리고 조명탄으로 보스를 약하게 해요','c1_unlock_scout',false),
  featureRow('bell','종탑','행렬을 막다 위험해지면 예비 병력이 돌아와요','c1p02_town_bell',true),
  featureRow('lamp','조명등','불빛 안으로 들어온 적이 느려져요','c1p02_town_lamp',true),
  featureRow('infirmary','의무실','행렬을 막다 잃은 병력을 조금씩 되살려요','c1p04_infirmary_after',true),
  featureRow('mg_tower','기관총탑','마을 방어 시설로 지을 수 있어요','c1_unlock_mg_tower',true,'mg_tower',2),
  featureRow('mortar','박격포','마을 방어 시설로 지을 수 있어요','c1_unlock_mortar',true,'mortar',2),
  featureRow('magazine','탄약고','잠깐씩 모두가 더 빨리 쏴요','c1_unlock_magazine',true),
  {id:'pierce',cycle:2,L:0,icon:'fx_pierce',name:'관통탄',text:'으뜸의 선물이에요. 좀비를 뚫고 뒤까지 맞혀요',label:'탄종 고르기',section:'ldAmmoWrap',scene:'br_eutteum_discover'},
  ...[1,2].map(ending=>({id:'cap'+ending,ending,cycle:2,L:0,event:true,icon:'crew',name:'강화 한도 상승',text:'부대와 대장을 더 강화할 수 있어요',label:'강화하기',section:'cardUpg'})),
  {id:'slot1',cycle:2,L:0,icon:'crew',name:'지원 동료 1명',text:'대장과 함께 출격할 동료를 골라요',label:'편성하기',section:'ldHeroWrap',scene:'prologue2'},
  {id:'endless',cycle:2,L:0,event:true,feature:'endless',icon:'map',name:'침식 수색',text:'끝없이 이어진 길을 어디까지 갈 수 있는지 탐색해요',label:'침식 수색 가기',opens:'dawn',scene:'c2_unlock_endless'},
  {id:'dispatch',cycle:2,L:0,event:true,feature:'dispatch',icon:'map',name:'호출·파견',text:'부품으로 동료를 부르거나 이긴 지역에 동료를 보내요',label:'파견 보내기',opens:'pet',panel:'send',scene:'c2_unlock_dispatch'},
  {id:'quests',cycle:2,L:0,event:true,feature:'quests',icon:'map',name:'현장 의뢰',text:'지난 레벨에 다시 출격해 조건을 채우고 현장 노트를 모아요',label:'의뢰 보기',opens:'quests',scene:'c2_unlock_quests'},
  ammoRow('rapid','속사탄','쏘는 속도가 빨라져요','br_eutteum_progress_c2_01'),
  {id:'slot2',cycle:2,L:c02RewardLevel('slot2'),icon:'crew',name:'지원 동료 2명',text:'함께 출격할 자리가 하나 늘었어요',label:'편성하기',section:'ldHeroWrap',scene:'c02p06_slot2'},
  ammoRow('frost','빙결탄','맞은 좀비가 느려져요','br_eutteum_progress_c2_02'),
  ammoRow('acid','부식탄','계속 피해를 주고 벽과 보스에 강해요','br_eutteum_progress_c2_04'),
  ammoRow('burst','작렬탄','맞은 자리 둘레까지 터져요','br_eutteum_progress_c2_05'),
  {id:'slot3',cycle:2,L:c02RewardLevel('slot3'),icon:'crew',name:'지원 동료 3명',text:'함께 출격할 자리가 하나 늘었어요',label:'편성하기',section:'ldHeroWrap',scene:'c02p06_slot3'},
  ammoRow('shock','전격탄','옆 좀비에게 번개가 튀어요','br_eutteum_progress_c2_03'),
  {id:'research',cycle:2,L:0,event:true,feature:'lab',icon:'lab',name:'연구소',text:'현장 노트로 침식 수색 능력을 골라요',label:'연구소 가기',opens:'lab',scene:'c2_unlock_lab'},
].map(Object.freeze));
/* 알리는 자리: section(출격 정비 창의 항목)이 있으면 출격 준비에서, 없으면 마을에서 알린다. 한쪽에서 바꿀 수 없는 것을 그쪽에 띄우지 않는다. */
function openNotices(d,endless=false) {
  const cleared=c=>((c===1?d.maxL:d.cyc?.[2]?.maxL)??1)-1;
  return MAJOR_UNLOCKS.filter(x=>!d.tips?.['open:'+x.id]&&(x.event||cleared(x.cycle)===x.L)&&(x.cycle===1||(d.endSeen|0)>=1)
    &&(!x.ending||x.ending===d.endSeen)
    &&(x.id!=='slot3'||endless&&d.endSeen>=2)
    &&(x.id!=='watchtower'||(d.fort?.fac?.tower??0)>0)&&(!x.feature||featureNew(d,x.feature))&&(!x.scene||isSeen(d,'narrative-scene:'+x.scene))).map(x=>{
      const stage=capStage(d);
      const text=x.ending?`부대 강화 ${upgMaxAt(stage)}단계 · 대장 Lv${heroMaxAt(stage)}`:x.text;
      return {...x,text,tip:'open:'+x.id};
    });
}
/** 출격 준비에서 한 번 띄울 알림(새 탄종 · 지원 자리). */
export const prepNotices = (d,endless=false) => openNotices(d,endless).filter(x=>x.section);
/** 알림은 봤지만 출격 정비에서 아직 확인하지 않은 것. 점으로 남는다. */
export const prepNews = d => MAJOR_UNLOCKS.filter(x=>x.section&&d.tips?.['open:'+x.id]&&!d.tips?.['new:'+x.id]);
/** 마을에서 한 번만 띄우는 큰 알림(새 기능 해금 · 밤 행렬 경보) 가운데 지금 보여 줄 것. */
export function majorNotices(d) {
  const rows=openNotices(d).filter(x=>!x.section);
  const a=guardOn(d)?raidDue(d):null, tip=a&&'alarm:'+a.c+':'+a.k;
  if(a&&!d.tips?.[tip])rows.push({id:'alarm',tip,icon:'alarm',name:'밤 행렬 경보',text:'밤 방송이 들려요. 좀비 무리가 마을로 오고 있어요',label:'막을 준비하기',opens:'alarm'});
  return rows;
}
/** 밤 행렬이 왔을 때 수비대로 가는 바로가기(없으면 null). */
export function alarmAction(d) {
  const a=raidDue(d);
  return a&&guardOn(d)?route('alarm','alarm:'+a.c+':'+a.k,'guard',null,'마을 방어 보기'):null;
}
/* Recompute immediately at click/commit, never route from stale payload.
   Caller owns screen success; move requires exact current destination and target.
   confirm/move take the named row only. confirm-rows takes exactly the rows the player was shown
   (action.tokens), so news that arrived later stays unread. */
export function acknowledgeNews(d,token,action={kind:'confirm'}) {
  if(action.kind==='confirm-rows') {
    if(!Array.isArray(action.tokens))return {ok:false,changed:false,why:'action'};
    const read=new Set(action.tokens), rows=newsRows(d).flatMap((x,i)=>read.has(x.token)?[i]:[]);
    if(!rows.length)return {ok:false,changed:false,why:'stale'};
    dropNews(d.town,rows);
    return {ok:true,changed:true};
  }
  const at=newsRows(d).findIndex(x=>x.token===token);
  if(at<0)return {ok:false,changed:false,why:'stale'};
  const desc=newsAction(d,token);
  if(action.kind==='later')return {ok:true,changed:false};
  if(action.kind==='move') {
    if(action.opened!==true||!desc.destination||desc.destination!==action.destination||desc.targetId!==action.targetId)return {ok:false,changed:false,why:'route'};
  } else if(action.kind!=='confirm')return {ok:false,changed:false,why:'action'};
  dropNews(d.town,[at]);
  return {ok:true,changed:true};
}
