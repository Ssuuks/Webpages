// AR-I-A01: product composition root for the permanent save catalog.
// Only approved owner data slices are admitted (profile 'product').
// Battle content identity is NOT part of the save identity: a battle
// checkpoint carries its own content identity and is dropped (never
// reinterpreted) when it no longer matches; progress is never rejected
// because of a battle-only content change.
import {compileCatalog} from '../catalog/compile.js';
import {walletSchemas,walletDefinitions} from '../catalog/wallet-data.js';
import {rosterSchemas,rosterDefinitions} from '../catalog/roster-data.js';
import {narrativeContracts} from '../catalog/narrative-data.js';
import {c02NarrativeDefinitions} from '../c02-scenes.js';
import {productNarrativeDefinitions} from '../catalog/narrative-product.js';
import {productIdentity} from '../persistence/envelope.js';

export const APP_STATE_VERSION=1;
export const APP_OWNERS=Object.freeze({M01:1,M02:1,M03:1,M04:1,M05:1,N01:1,N02:1,N03:1,A01:APP_STATE_VERSION});
export const APP_DESCRIPTOR=Object.freeze({app:'numbers-squad',state:'ar-a01',owners:APP_OWNERS});

const ownerDefinitions=()=>[...walletDefinitions(),...rosterDefinitions()];
const ownerSchemas={...walletSchemas,...rosterSchemas};
export function createAppCatalog({narrative=true}={}){
  const scenes=narrative?[...productNarrativeDefinitions(),...c02NarrativeDefinitions()]:[];
  // Keep presentation-only text outside the permanent-owner identity.
  // A reward/choice-bearing definition must use an explicitly approved owner contract.
  if(scenes.some(s=>s.data.frames.some(f=>f.options?.length)))throw Error('Unapproved product narrative choice');
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile:'product',
    definitions:[...ownerDefinitions(),...scenes]},
  {schemas:{...ownerSchemas,...(narrative?narrativeContracts.schemas:{})},
    ...(narrative?{variables:narrativeContracts.variables}:{})});
}
// Only presentation data may cross the local editor boundary. Gameplay definitions,
// camp gains and the permanent save identity stay in the shipped catalog.
export const VN_LOCAL_KEY='numbers-squad:vn-local:v1';
export function localVNProduct(base,record){
  if(!record||record.catalog!==base.contentHash||!Array.isArray(record.history))return base;
  const edits=new Map();
  for(const batch of record.history)for(const row of batch.changes){
    if(row.after===null)edits.delete(row.id);else edits.set(row.id,row.after);
  }
  if(!edits.size)return base;
  const definitions=base.definitions.map(def=>{
    if(def.namespace!=='narrative-scene'||!edits.has(def.id))return def;
    const data=def.data,{frames,camp,bgm}=edits.get(def.id);
    if(!Array.isArray(frames)||!frames.length||frames.some(f=>f.options))throw Error('잘못된 컷 · '+def.id);
    const next={...data,frames};
    if(bgm)next.bgm=bgm;else delete next.bgm;
    if(data.camp){
      if(frames.length!==data.frames.length||camp?.choices?.length!==data.camp.choices.length)throw Error('모닥불 형식 오류');
      next.camp={choices:data.camp.choices.map((choice,i)=>{
        const {choice:text,reply}=camp.choices[i];
        return {...choice,choice:text,...(reply===undefined?{}:{reply})};
      })};
    }
    edits.delete(def.id);
    return {...def,data:next};
  });
  if(edits.size)throw Error('미등록 장면');
  return compileCatalog({schemaVersion:base.schemaVersion,rulesVersion:base.rulesVersion,profile:base.profile,definitions},
    {schemas:{...ownerSchemas,...narrativeContracts.schemas},variables:narrativeContracts.variables});
}
export const publishedCatalog=createAppCatalog();
function loadLocalVN(){
  try{
    const raw=globalThis.localStorage?.getItem(VN_LOCAL_KEY);
    return raw?localVNProduct(publishedCatalog,JSON.parse(raw)):publishedCatalog;
  }catch{return publishedCatalog;}
}
export const appCatalog=loadLocalVN();

let identity=null;
/** Save identity: owner catalog + A01 state descriptor (async SHA-256). */
export function appIdentity(){return identity??=productIdentity(createAppCatalog({narrative:false}),APP_DESCRIPTOR);}


// Additive roster release: exact permanent catalog identity of #627 e2b7551,
// before the two hero/signal definitions were admitted. Game schema unchanged.
// Verification still uses every byte of the prior envelope, receipts and guard.
export const PRE_C02_ROSTER_IDENTITY=Object.freeze({
  rulesVersion:1,catalogHash:'8158e52b',
  catalogDigest:'571a4d80394bae4045448a3c4840909267bacace289ede0d5150dd46e6effa70',
});

// Exact v2.121.1/2 predecessor before the accepted Puppy recruitment retiming.
// Keep the whole verified envelope, including already joined Puppy membership.
export const PRE_PUPPY_RETIMING_IDENTITY=Object.freeze({
  rulesVersion:1,catalogHash:'72b00271',
  catalogDigest:'71803a50e0b36f1a3c9cc1f696f3b92cae9ccc0596ace8c9ad94daa8c2541a14',
});

// Exact v2.122.0~v2.128.0 predecessor before #645 changed two heroes' support values.
export const PRE_SUPPORT_V3_IDENTITY=Object.freeze({
  rulesVersion:1,catalogHash:'b06e61be',
  catalogDigest:'5c69e00ac0ad41879c8bc52b0b824a651bdc53443c61acdf7c47f2480f881a91',
});

// Removing slot prices changes the catalog, but earned and paid slots stay in ownedSlots.
export const PRE_STORY_SLOTS_IDENTITY=Object.freeze({
  rulesVersion:1,catalogHash:'74c07c75',
  catalogDigest:'bad59f926c19ec11801ecf78c48803c4d0dc7b2840c099fd6a7d43db65d4cf98',
});
export const PRE_CITY_JOIN_IDENTITY=Object.freeze({
  rulesVersion:1,catalogHash:'9c9bf3a3',
  catalogDigest:'b66ba697106dfcefb94de6eb4a3a22822fee1ba9920bcd27b7474288218c5c56',
});

// Exact predecessor (up to v2.178.2) before upgrade prices joined up at stage 11 and chapter 1 opened stages 11-16.
// Coins and bought stages are plain numbers in the save, so both stay exactly as they were.
export const PRE_UPGRADE_LADDER_IDENTITY=Object.freeze({
  rulesVersion:1,catalogHash:'3cfb2bbe',
  catalogDigest:'026756cfbf11a6833e2761a6797912524c9b49ce9ec46f5e5d32a5e32e5ee2a5',
});
