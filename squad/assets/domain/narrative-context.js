// Shared detached legacy-policy adapter. No permanent state is created here.
import {defaults,chapterUnlocks} from '../store.js';
import {MATE_IDS} from '../roster.js';
import {DECOS} from '../deco.js';
import {WALLET_IDS as W,shopItemId,signalId} from '../catalog/wallet-data.js';
import {deepFreeze} from './roster.js';
export const copy=structuredClone;
export const frozen=x=>deepFreeze(copy(x));
export const stableMate=id=>'mate:'+id;
export const legacyMate=id=>typeof id==='string'&&id.startsWith('mate:')&&MATE_IDS.includes(id.slice(5))?id.slice(5):null;
export const token=x=>typeof x==='string'&&x.length>0&&x.length<=160;
export const own=(o,k)=>Object.hasOwn(o,k);
export const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export const accepted=(ctx,cmd)=>record(cmd)&&typeof ctx?.receipt==='boolean';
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
