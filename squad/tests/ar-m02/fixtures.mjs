import { compileCatalog } from '../../assets/catalog/compile.js';
import { rosterSchemas, rosterDefinitions } from '../../assets/catalog/roster-data.js';
import { walletSchemas, walletDefinitions } from '../../assets/catalog/wallet-data.js';
import { createWallet, planWalletChange, walletBalance } from '../../assets/domain/wallet.js';

export const catalogWith=(defs=[])=>compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',
  definitions:[...walletDefinitions(),...rosterDefinitions(),...defs]},
{ schemas:{...walletSchemas,...rosterSchemas} });
export const catalog=catalogWith();
export const facts=(patch={})=>({maxLevel:1,cycle2MaxLevel:0,endedCycles:0,stars:0,perfectCycle:false,
  day:0,radioDecor:0,away:[],...patch});
export const late=facts({endless:{best:1},maxLevel:61,cycle2MaxLevel:0,endedCycles:1,stars:180});
export const wallet=(amounts={},c=catalog)=>{
  const result=planWalletChange(c,createWallet(c),Object.entries(amounts).map(([id,delta])=>({id,delta})));
  if(!result.ok)throw Error(JSON.stringify(result.error));
  return result.state;
};
export const port=(w,c=catalog)=>({
  balance:id=>walletBalance(c,w,id),plan:changes=>planWalletChange(c,w,changes),
});
