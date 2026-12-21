import assert from 'node:assert/strict';
import { compileCatalog } from '../../assets/catalog/compile.js';
import { walletSchemas, walletDefinitions, WALLET_IDS as I, signalId, blueprintId, kitId, shopItemId } from '../../assets/catalog/wallet-data.js';
import { createWallet, planWalletChange, blueprintCount } from '../../assets/domain/wallet.js';
const c=compileCatalog({schemaVersion:1,rulesVersion:1,profile:'fixture',definitions:walletDefinitions()},{schemas:walletSchemas});
const z=createWallet(c), ch=(id,delta)=>({id,delta});
const pay=(coin,parts=0)=>[ch(I.coins,-coin),ch(I.parts,-parts)];
// Projection is test-only, NOT a runtime old-save migration.
function projection(d,R,G,D,T){
  return {
    [I.coins]:d.coins,[I.parts]:d.parts,[I.pick]:d.call.pick,[I.relicTicket]:d.endless.rtix,
    // The pinned oracle predates these two story-only currencies. In older fixtures
    // they must stay at zero, not disappear from the comparison.
    [signalId('click')]:0, [signalId('eutteum')]:0,
    ...Object.fromEntries(R.MATE_IDS.map(id=>[signalId(id),d.mates[id]?.sig??0])),
    ...Object.fromEntries(G.BLUEPRINTS.map(x=>[blueprintId(x.id),d.guard?.bp[x.id]?1:0])),
    ...Object.fromEntries(D.KITS.map(x=>[kitId(x.id),d.guard?.kits[x.id]??0])),
    ...Object.fromEntries(T.DECOS.filter(x=>x.kind==='shop').map(x=>[shopItemId(x.id),d.town.buy?.[x.id]??0]))
  };
}
// lv: 판 번호 fixture. 기본값은 현재 제품(1회차 115판, 첫 경보 L20 뒤), 고정 oracle은 자기 값을 넘긴다.
export function economicParity({S,R,M,G,D,T},lv={raid:21,shop:116}){
  const project=d=>projection(d,R,G,D,T);
  const seed=d=>{const result=planWalletChange(c,z,Object.entries(project(d)).map(([id,n])=>ch(id,n)));assert.equal(result.ok,true);return result.state;};
  const compare=(state,d,changes,operation,success)=>{
    const before=project(d);assert.deepEqual(state.balances,before);
    const result=planWalletChange(c,state,changes);
    const actual=operation();
    assert.equal(success(actual),result.ok);
    if(!result.ok){assert.deepEqual(project(d),before);return state;}
    assert.deepEqual(result.state.balances,project(d));assert.equal(blueprintCount(c,result.state),G.bpCount(d));
    return result.state;
  };
  let d=S.defaults(), s=seed(d);
  // Exact and insufficient pack; owner enforces daily allowance, Wallet does not.
  d.coins=R.CALL.pack.coins;s=seed(d);
  s=compare(s,d,[...pay(R.CALL.pack.coins),ch(I.parts,R.CALL.pack.parts)],()=>M.buyPack(d),Boolean);
  s=compare(s,d,[...pay(R.CALL.pack.coins),ch(I.parts,R.CALL.pack.parts)],()=>M.buyPack(d),Boolean);
  // Fixed RNG chooses first mate; pity grant remains M02's rule.
  d.call.pity=R.CALL.pity-1;const id=R.MATE_IDS[0];
  s=compare(s,d,[ch(I.parts,-R.CALL.parts),ch(signalId(id),R.CALL.sig),ch(I.pick,R.CALL.pick)],()=>M.callOnce(d,()=>0),Boolean);
  s=compare(s,d,[ch(I.parts,-R.CALL.parts)],()=>M.callOnce(d,()=>0),Boolean);
  s=compare(s,d,[ch(I.pick,-R.CALL.pick),ch(signalId(id),R.CALL.pick)],()=>M.givePick(d,id),Boolean);
  const next=M.nextStep(d.mates[id]);
  s=compare(s,d,[ch(signalId(id),-next.cost)],()=>M.stepUp(d,id),Boolean);
  // Direct defense grants one unique blueprint; subsequent success can grant another, not consume it.
  d=S.defaults();d.maxL=lv.raid;d.coins=5000;d.parts=30;G.syncRaid(d);s=seed(d);
  let rw=G.raidReward(d,1,1);
  assert.equal(rw.bp,G.BLUEPRINTS[0].id);
  s=compare(s,d,[ch(I.coins,rw.coin),ch(I.parts,rw.parts),ch(blueprintId(rw.bp),1)],()=>G.winRaid(d,1,1,{},()=>0),x=>!!x.bp);
  rw=G.raidReward(d,1,1);assert.equal(rw.bp,'chance');
  const nextBp=G.BLUEPRINTS.find(x=>!d.guard.bp[x.id]).id;
  s=compare(s,d,[ch(I.coins,rw.coin),ch(I.parts,rw.parts),ch(blueprintId(nextBp),1)],()=>G.winRaid(d,1,1,{},()=>0),x=>!!x.bp);
  rw=G.raidReward(d,1,1);
  s=compare(s,d,[ch(I.coins,rw.coin),ch(I.parts,rw.parts)],()=>G.winRaid(d,1,1,{},()=>0.99),x=>x.bp==='');
  // Gear purchase with actual owner price and exact balance; failure leaves both balances untouched.
  d.guard.gun=5;let cost=G.gearCost(d,'gun');d.coins=cost.coin;d.parts=cost.parts-1;s=seed(d);
  s=compare(s,d,pay(cost.coin,cost.parts),()=>G.buyGear(d,'gun'),x=>x.ok);
  d.parts=cost.parts;s=seed(d);
  s=compare(s,d,pay(cost.coin,cost.parts),()=>G.buyGear(d,'gun'),x=>x.ok);
  d.coins=5000;d.parts=30;s=seed(d);
  cost=D.kitCost(d);const kit=G.BLUEPRINTS[0].id;
  s=compare(s,d,[...pay(cost.coin,cost.parts),ch(kitId(kit),1)],()=>D.craftKit(d,kit),x=>x.ok);
  d.guard.units.push({id:'fixture-unit',kit:''});
  s=compare(s,d,[ch(kitId(kit),-1)],()=>D.equipKit(d,'fixture-unit',kit),x=>x.ok);
  s=compare(s,d,[ch(kitId(kit),1)],()=>D.equipKit(d,'fixture-unit',''),x=>x.ok);
  // Facility blueprint remains in Wallet; owner supplies cost and eligibility.
  d.guard.bp.lamp=1;d.fort.fac.lamp=1;s=seed(d);cost=D.facCost(d,'lamp');
  assert.equal(cost.bpOk,true);
  s=compare(s,d,pay(cost.coin,cost.parts),()=>D.buildFac(d,'lamp'),x=>x.ok);
  // M05 shop: purchased quantity is stock, placement/progression remains with owner.
  d=S.defaults();d.maxL=lv.shop;d.raid.done[60]='direct';d.coins=800;s=seed(d);
  const item=T.DECOS.find(x=>x.id==='shop_bench');
  s=compare(s,d,[...pay(item.price),ch(shopItemId(item.id),1)],()=>T.buy(d,item.id),x=>x.ok);
  s=compare(s,d,[...pay(item.price),ch(shopItemId(item.id),1)],()=>T.buy(d,item.id),x=>x.ok);
  return true;
}
