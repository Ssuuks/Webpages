// M04: pure, catalog-backed balances. The application owns transactions and persistence.
import { requireCount } from '../kernel/contracts.js';

export class WalletError extends Error {
  constructor(code, id, message) {
    super(message); this.name = 'WalletError'; this.code = code; this.id = id;
  }
}
const fail = (code,id,message) => { throw new WalletError(code,id,message); };
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const record = x => x !== null && typeof x === 'object' &&
  (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
const count = (n,id) => {
  try { requireCount(n,id); } catch { fail('INVALID_AMOUNT',id,'nonnegative safe integer required'); }
  if (Object.is(n,-0)) fail('INVALID_AMOUNT',id,'negative zero is not canonical');
  return n;
};
const freezeState = balances => Object.freeze({balances:Object.freeze(balances)});
// These three namespaces are Wallet-owned. Other owners reference them from their own schemas.
function definitions(catalog) {
  const defs = [...catalog.list('currency'),...catalog.list('blueprint'),...catalog.list('item')];
  const result = new Map();
  for (const d of defs) {
    const {initial,max,walletKind} = d.data;
    if ((d.namespace==='currency' && walletKind!=='currency') ||
        (d.namespace==='blueprint' && walletKind!=='knowledge') ||
        (d.namespace==='item' && walletKind!=='stock'))
      fail('INVALID_DEFINITION',d.id,'invalid wallet kind');
    count(initial,d.id); count(max,d.id);
    if (initial>max || (walletKind==='knowledge' && max!==1))
      fail('INVALID_DEFINITION',d.id,'invalid wallet bounds');
    result.set(d.id,d.data);
  }
  return result;
}
function definition(defs,id) {
  if (typeof id!=='string' || !defs.has(id)) fail('UNKNOWN_ID',typeof id==='string'?id:null,'unknown wallet ID');
  return defs.get(id);
}
/** 모든 재화를 처음 값으로 채운 지갑을 만든다. */
export function createWallet(catalog) {
  return freezeState(Object.fromEntries([...definitions(catalog)].map(([id,d])=>[id,d.initial])));
}
function checkedBalances(defs,state) {
  if (!record(state) || Reflect.ownKeys(state).length!==1 || !own(state,'balances'))
    fail('INVALID_STATE',null,'expected {balances}');
  const desc=Object.getOwnPropertyDescriptor(state,'balances');
  if (!desc.enumerable || !own(desc,'value') || !record(desc.value)) fail('INVALID_STATE',null,'balances must be plain data');
  const balances=desc.value;
  for (const id of Reflect.ownKeys(balances)) {
    const d=definition(defs,id), desc=Object.getOwnPropertyDescriptor(balances,id);
    if (!desc.enumerable || !own(desc,'value')) fail('INVALID_STATE',id,'balance must be plain data');
    if (count(desc.value,id)>d.max) fail('OVERFLOW',id,'balance exceeds maximum');
  }
  for (const id of defs.keys()) if (!own(balances,id)) fail('INVALID_STATE',id,'missing balance');
  return balances;
}
/** 지갑 잔액을 검사하고 정의 순서대로 정리한다. */
export function validateWallet(catalog,state) {
  const defs=definitions(catalog), balances=checkedBalances(defs,state);
  return freezeState(Object.fromEntries([...defs.keys()].map(id=>[id,balances[id]])));
}
/** 재화 하나의 잔액. */
export function walletBalance(catalog,state,id) {
  const defs=definitions(catalog); definition(defs,id);
  return checkedBalances(defs,state)[id];
}
export function blueprintCount(catalog,state) {
  const defs=definitions(catalog), b=checkedBalances(defs,state);
  return [...defs].filter(([id,d])=>d.walletKind==='knowledge'&&b[id]===1).length;
}
function failure(e) {
  if (!(e instanceof WalletError)) throw e;
  return Object.freeze({ok:false,error:Object.freeze({code:e.code,id:e.id,message:e.message})});
}
function deltaEntry(entry) {
  if (!record(entry) || Reflect.ownKeys(entry).length!==2 || !own(entry,'id') || !own(entry,'delta') ||
      !own(Object.getOwnPropertyDescriptor(entry,'id'),'value') || !own(Object.getOwnPropertyDescriptor(entry,'delta'),'value'))
    fail('INVALID_DELTA',null,'expected {id,delta}');
  if (!Number.isSafeInteger(entry.delta))
    fail('INVALID_DELTA',typeof entry.id==='string'?entry.id:null,'safe signed integer required');
  // A zero cost negated by its owner is still a no-op, not an invalid stored count.
  return {id:entry.id,delta:entry.delta===0?0:entry.delta};
}
function arrayEntry(list,i) {
  const desc=Object.getOwnPropertyDescriptor(list,String(i));
  if (!desc || !own(desc,'value')) fail('INVALID_DELTA',null,'dense array of plain data required');
  return desc.value;
}
/** Ordered plan: each prefix must be payable; no netting a future credit against an earlier debit.
 * All checks operate on a private copy. Failure returns no candidate state or events.
 */
export function planWalletChange(catalog,state,changes) {
  try {
    const defs=definitions(catalog), balances=checkedBalances(defs,state);
    if (!Array.isArray(changes)) fail('INVALID_DELTA',null,'changes array required');
    const next=Object.fromEntries([...defs.keys()].map(id=>[id,balances[id]])), applied=[];
    for (let i=0;i<changes.length;i++) {
      const {id,delta}=deltaEntry(arrayEntry(changes,i)), d=definition(defs,id), before=next[id];
      if (d.walletKind==='knowledge' && delta<0) fail('NOT_SPENDABLE',id,'blueprint knowledge is not consumed');
      if (delta<0 && -delta>before) fail('INSUFFICIENT',id,'insufficient balance');
      if (delta>0 && delta>d.max-before) fail('OVERFLOW',id,'balance exceeds maximum');
      const after=before+delta; next[id]=after;
      if (delta!==0) applied.push(Object.freeze({id,delta,before,after}));
    }
    const entries=Object.freeze(applied);
    return Object.freeze({ok:true,state:freezeState(next),changes:entries,
      events:Object.freeze(entries.map(x=>Object.freeze({type:'CurrencyChanged',...x})))});
  } catch(e) { return failure(e); }
}
/** Costs are positive magnitudes, not signed deltas; no implicit conversion or reward netting. */
export function canPay(catalog,state,costs) {
  try {
    if (!Array.isArray(costs)) fail('INVALID_DELTA',null,'costs array required');
    const changes=[];
    for (let i=0;i<costs.length;i++) {
      const x=arrayEntry(costs,i);
      if (!record(x) || Reflect.ownKeys(x).length!==2 || !own(x,'id') || !own(x,'amount') ||
          !own(Object.getOwnPropertyDescriptor(x,'id'),'value') || !own(Object.getOwnPropertyDescriptor(x,'amount'),'value'))
        fail('INVALID_DELTA',null,'expected {id,amount}');
      const amount=count(x.amount,x.id);
      changes.push({id:x.id,delta:-amount});
    }
    const result=planWalletChange(catalog,state,changes);
    return result.ok?Object.freeze({ok:true}):result;
  } catch(e) { return failure(e); }
}
/** Reducer result is provisional until A01/P01 commit. Never persist or track receipts here. */
export function reduceWallet(catalog,state,command) {
  if (!record(command) || Reflect.ownKeys(command).length!==2 || !own(command,'type') || !own(command,'changes') ||
      !own(Object.getOwnPropertyDescriptor(command,'type'),'value') || !own(Object.getOwnPropertyDescriptor(command,'changes'),'value') || command.type!=='wallet.change')
    return failure(new WalletError('INVALID_COMMAND',null,'wallet.change required'));
  return planWalletChange(catalog,state,command.changes);
}
