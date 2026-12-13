// Read-only campaign terminal facts for quests, shared by G01/M01/M05.
// No runtime state, RNG, source-attribution requirement or save changes.
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function questFactsFromBattle(result,rewardInfo){
  if(!result||!['won','lost','aborted'].includes(result.outcome))throw new TypeError('Terminal result required');
  const receipts=result.stats?.rewards??[],luck=[0,0,0,0];
  let treasure=0,treasureKnown=true;
  for(const receipt of receipts){
    const r=rewardInfo(receipt.key);
    if(!r)throw new TypeError('Missing reward descriptor');
    if(r.type==='lucky'){
      if(!Number.isInteger(r.size)||r.size<0||r.size>3)throw new TypeError('Invalid lucky size');
      luck[r.size]++;
      if(typeof r.treasure!=='boolean')treasureKnown=false;
      else if(r.treasure)treasure++;
    }
  }
  const byDef=result.kills?.byDef;
  const kills=byDef&&Object.values(byDef).every(count)?
    Object.entries(byDef).reduce((n,[id,v])=>n+(id.startsWith('bfoe:')?v:0),0):undefined;
  return Object.freeze({end:result.troops?.end,peak:result.troops?.peak,
    specials:result.specials?.length,flips:result.stats?.activity?.flips,crates:receipts.length,
    luck:Object.freeze(luck),...(treasureKnown?{treasure}:{}),...(count(kills)?{kills}:{})});
}
