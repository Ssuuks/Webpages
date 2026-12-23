// Shared detached legacy-policy adapter. No permanent state is created here.
import {defaults,chapterUnlocks} from '../store.js';
import {MATE_IDS} from '../roster.js';
import {DECOS} from '../deco.js';
import {WALLET_IDS as W,shopItemId,signalId} from '../catalog/wallet-data.js';
import {deepFreeze} from './roster.js';
export const copy=structuredClone;
/** 복사한 뒤 바꿀 수 없게 얼린다. */
export const frozen=x=>deepFreeze(copy(x));
/** 동료 이름에 'mate:'를 붙여 저장용 ID로 바꾼다. */
export const stableMate=id=>'mate:'+id;
/** 저장용 ID를 동료 이름으로 되돌린다(모르는 동료면 null). */
export const legacyMate=id=>typeof id==='string'&&id.startsWith('mate:')&&MATE_IDS.includes(id.slice(5))?id.slice(5):null;
/** 비어 있지 않은 짧은 글자(160자 이하)인지 본다. */
export const token=x=>typeof x==='string'&&x.length>0&&x.length<=160;
/** 객체가 이 칸을 직접 가졌는지 본다. */
export const own=(o,k)=>Object.hasOwn(o,k);
/** 배열이 아닌 객체인지 본다. */
export const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
/** 소유자 명령을 받을 수 있는 모양인지 본다. */
export const accepted=(ctx,cmd)=>record(cmd)&&typeof ctx?.receipt==='boolean';
/** 나뉜 저장 상태를 이야기 · 인연 규칙이 읽는 옛 한 덩어리 모양으로 모은다. */
export function narrativeProjection(ctx){
  const {progress,roster,defense,village,relationship,scene,wallet}=ctx;
  const d={...defaults(),...copy(progress),...copy(defense)};
  const members=roster.members;
  d.mates=Object.fromEntries(Object.entries(members).map(([id,m])=>{
    const key=legacyMate(id);
    if(!key)throw new TypeError('invalid roster member');
    return [key,{lv:m.level,star:m.star,res:m.resonance,sig:wallet?wallet.balance(signalId(key)):0}];
  }));
  d.deck={lead:legacyMate(roster.deck.lead)??'',sup:roster.deck.support.map(legacyMate)};
  d.heroes={lv:Object.fromEntries(Object.entries(d.mates).map(([id,m])=>[id,m.lv]))};
  d.pets.slots=Math.max(roster.ownedSlots,chapterUnlocks(d).slots);
  d.town=copy(village.town);
  d.plays=d.town.day; // M05 day is advanced once per admitted non-defense sortie.
  if(wallet){
    d.town.buy=Object.fromEntries(DECOS.filter(x=>x.kind==='shop').map(x=>[x.id,wallet.balance(shopItemId(x.id))]));
    d.coins=wallet.balance(W.coins);d.parts=wallet.balance(W.parts);
  }
  d.send=village.send.map(x=>({...copy(x),id:legacyMate(x.id)}));
  d.quest=copy(village.quest);d.lab=copy(village.lab);
  d.bond=Object.fromEntries(Object.entries(relationship?.members??{}).map(([id,b])=>[legacyMate(id),copy(b)]));
  d.town.camp=relationship?.campDay??-1;
  d.story={seen:copy(scene?.seen??[])};
  return d;
}
