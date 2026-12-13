// G02 supplies the already-authorized reward terms. A boss fact resolves chance
// once; the permanent writer consumes this ledger at run settlement, not here.
import {keyedRng,rand} from '../kernel/rng.js';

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
