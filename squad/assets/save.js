/* 방어전 결과 보관함 — 끝난 방어전의 결과를 정산이 저장될 때까지 이 기기에 잠깐 둔다. 진행 저장과 백업은 app/ · persistence/가 맡는다. */
// AR-I-A01 direct defense / repair outbox (v2). Not canonical state: it only
// keeps the terminal facts of a finished S04 battle until the app commits
// them once (command id raid:<id>). The receipt, not this outbox, prevents replay.
const RAID_OUTBOX_KEY='squad.raid.result.v2';
const unitRoll=x=>Number.isFinite(x)&&x>=0&&x<1;
export function validRaidOutbox(p){
  return !!p&&p.v===2&&typeof p.id==='string'&&!!p.id&&!!p.facts&&typeof p.facts==='object'&&p.facts.runId===p.id&&
    !!p.rec&&typeof p.rec==='object'&&typeof p.lead==='string'&&typeof p.scar==='string'&&
    Number.isSafeInteger(p.sleep)&&p.sleep>=0&&Array.isArray(p.rolls)&&p.rolls.length===2&&p.rolls.every(unitRoll);
}
/** 보관해 둔 방어전 결과를 읽는다. 없거나 망가졌으면 null. */
export function loadRaidOutbox(ls=globalThis.localStorage){
  try{const p=JSON.parse(ls.getItem(RAID_OUTBOX_KEY));return validRaidOutbox(p)?p:null;}catch{return null;}
}
/** Keep one pending terminal. A different pending one must be committed first (caller). */
export function stageRaidOutbox(p,ls=globalThis.localStorage){
  if(!validRaidOutbox(p))return false;
  const old=loadRaidOutbox(ls);
  if(old&&old.id!==p.id)return false;
  if(old)return true;
  try{ls.setItem(RAID_OUTBOX_KEY,JSON.stringify(p));return true;}catch{return false;}
}
/** 정산이 끝난 방어전 결과를 보관함에서 지운다. */
export function clearRaidOutbox(id,ls=globalThis.localStorage){
  if(loadRaidOutbox(ls)?.id!==id)return;
  try{ls.removeItem(RAID_OUTBOX_KEY);}catch{/* receipt prevents replay */}
}
