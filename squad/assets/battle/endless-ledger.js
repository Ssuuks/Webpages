// G02 supplies the already-authorized reward terms. A boss fact resolves chance
// once; the permanent writer consumes this ledger at run settlement, not here.
import {keyedRng,rand} from '../kernel/rng.js';

/** 무한모드에서 잡은 보스의 코인 · 부품을 장부에 한 번만 적는다. */
export function recordEndlessBoss(ledger,{runId,seed,segment,def,grade,coin,parts,eggChance}) {
  if(typeof runId!=='string'||!runId||!Number.isSafeInteger(segment)||segment<1||
      !Number.isSafeInteger(coin)||coin<0||!Number.isSafeInteger(parts)||parts<0||
      !(eggChance>=0&&eggChance<=1)||typeof def!=='string')
    throw new TypeError('Invalid endless boss settlement terms');
  const prior=ledger.find(x=>x.segment===segment);
  if(prior) {
    if(prior.runId!==runId||prior.def!==def)throw new TypeError('Conflicting endless boss fact');
    return ledger;
  }
  if((ledger.at(-1)?.segment??0)+1!==segment||ledger.some(x=>x.runId!==runId))
    throw new TypeError('Unexpected endless segment order');
  const egg=grade==='super'||rand(keyedRng(seed,'endless:boss-reward',segment))<eggChance;
  return Object.freeze([...ledger,Object.freeze({id:runId+':boss:'+segment,runId,segment,def,grade,coin,parts:egg?parts:0})]);
}

/** Credits are the existing G02 bank delta, split for M01 audit. Base coin and egg
 * roll are immutable kill-time facts; the rest is mode policy, not a second payout. */
export function creditEndlessBoss(ledger,segment,{bonus,trimCoin,bankDelta}){
  const row=ledger.at(-1);
  if(row?.segment!==segment||![bonus,trimCoin,bankDelta].every(n=>Number.isSafeInteger(n)&&n>=0)||
      bankDelta!==row.coin+bonus+trimCoin)throw new TypeError('Inconsistent endless boss credits');
  if(row.bankDelta!==undefined){
    if(row.bankDelta!==bankDelta||row.bonus!==bonus||row.trimCoin!==trimCoin)throw new TypeError('Conflicting endless boss credits');
    return ledger;
  }
  return Object.freeze([...ledger.slice(0,-1),Object.freeze({...row,bonus,trimCoin,bankDelta})]);
}
const freeze=x=>{if(x&&typeof x==='object'){for(const v of Object.values(x))freeze(v);Object.freeze(x);}return x;};
/** 끝난 무한모드 판의 결과와 장부를 맞춰 보고 정산에 쓸 수치로 만든다. */
export function endlessSettlementFacts(result,mode,{tick,seconds,coinMultiplier=1}={}){
  if(!result||!['won','lost','aborted'].includes(result.outcome))return null;
  const e=mode.policy?.endless;
  const ledger=mode.ledger;
  if(!e||e.bosses!==ledger.length||ledger.some((row,i)=>row.runId!==result.runId||row.segment!==i+1))throw new TypeError('Invalid endless terminal ledger');
  const baseBossCoins=ledger.reduce((n,x)=>n+x.coin,0);
  const bank=ledger.reduce((n,x)=>n+(x.bankDelta??x.coin),0);
  if(bank!==e.bank)throw new TypeError('Endless bank and ledger disagree');
  const kills=Object.entries(result.kills.byDef).reduce((n,[def,count])=>n+(def.startsWith('bfoe:')?count:0),0);
  return freeze(structuredClone({runId:result.runId,kind:'endless',outcome:result.outcome,cause:result.cause,
    segment:mode.segment,bosses:ledger.length,kings:ledger.filter(x=>x.grade==='super').length,
    ledger,baseBossCoins,bank,parts:ledger.reduce((n,x)=>n+x.parts,0),crateCoins:mode.crateCoins,kills,
    troops:result.troops,specials:result.specials,stats:result.stats,tick,seconds,coinMultiplier,
    policy:{unl:e.unl??0,flame:!!e.flame,relics:e.relics??[],mutations:e.mut??[],picks:e.picks??[],perfect:e.perfect??0,close:e.close??0},
    deck:{hero:mode.policy.hero?.id??null,supports:mode.policy.pet?[mode.policy.pet,...(mode.policy.pets??[])]:[],resonance:mode.policy.res??{}},
    contribution:result.contributions}));
}
