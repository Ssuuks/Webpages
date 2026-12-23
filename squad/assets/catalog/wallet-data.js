// Source-backed M04 catalog slice, not a product catalog assembly or price table.
import { stableId } from '../kernel/contracts.js';
const count={type:'number',count:true};
const schema=(kind,knowledge=false)=>({
  fields:{walletKind:{type:'enum',values:[kind]},initial:count,max:count,unit:{type:'enum',values:['Coin','Count']}},
  semantic(data,{fail}) {
    if (data.initial>data.max || (knowledge&&data.max!==1)) fail('max','RANGE','invalid wallet bounds');
  }
});
export const walletSchemas={
  currency:schema('currency'),blueprint:schema('knowledge',true),item:schema('stock')
};
export const WALLET_IDS=Object.freeze({
  coins:'currency:coins',parts:'currency:parts',pick:'currency:pick-signal',relicTicket:'currency:relic-ticket'
});
/** 동료 신호(호출 조각)의 지갑 ID. */
export const signalId=id=>stableId('currency','signal:'+id);
/** 방어 도면의 지갑 ID. */
export const blueprintId=id=>stableId('blueprint',id);
/** 방어 도구의 지갑 ID. */
export const kitId=id=>stableId('item','guard-kit:'+id);
/** 상점 꾸미기 물건의 지갑 ID. */
export const shopItemId=id=>stableId('item','decor:'+id);
const def=(namespace,id,source,walletKind,unit='Count',max=Number.MAX_SAFE_INTEGER)=>({
  namespace,id,source,data:{walletKind,initial:0,max,unit}
});
/** 지갑이 다루는 모든 재화 · 도면 · 물건의 정의를 만든다. */
export function walletDefinitions() {
  return [
    def('currency',WALLET_IDS.coins,'store.defaults.coins','currency','Coin'),
    def('currency',WALLET_IDS.parts,'store.defaults.parts','currency'),
    def('currency',WALLET_IDS.pick,'store.defaults.call.pick','currency'),
    def('currency',WALLET_IDS.relicTicket,'store.defaults.endless.rtix','currency'),
    ...['mungchi','fox','bori','penguin','nabi','cat','sprite','newt','puppy','eutteum','click'].map(id=>def('currency',signalId(id),'roster.MATES / mates.addSig','currency')),
    ...['sandbag','scope','lamp','flare','ammo','kit','tower','barricade','megaphone','bell','magazine','infirmary'].map(id=>def('blueprint',blueprintId(id),'guard.BLUEPRINTS / winRaid','knowledge','Count',1)),
    ...['sandbag','scope','flare','ammo','kit','megaphone'].map(id=>def('item',kitId(id),'defense.KITS / craftKit','stock')),
    ...['shop_bench','shop_flower','shop_fence','shop_flag','shop_lamp','shop_well'].map(id=>def('item',shopItemId(id),'deco.DECOS / buy','stock'))
  ];
}
