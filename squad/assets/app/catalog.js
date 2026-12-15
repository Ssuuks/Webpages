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
import {productNarrativeDefinitions} from '../catalog/narrative-product.js';
import {levelAt} from '../c1.js';
import {productIdentity} from '../persistence/envelope.js';

export const APP_STATE_VERSION=1;
export const APP_OWNERS=Object.freeze({M01:1,M02:1,M03:1,M04:1,M05:1,N01:1,N02:1,N03:1,A01:APP_STATE_VERSION});
export const APP_DESCRIPTOR=Object.freeze({app:'numbers-squad',state:'ar-a01',owners:APP_OWNERS});

const ownerDefinitions=()=>[...walletDefinitions(),...rosterDefinitions()];
const ownerSchemas={...walletSchemas,...rosterSchemas};
export function createAppCatalog({narrative=true}={}){
  const scenes=narrative?productNarrativeDefinitions({city:levelAt(2,1),forest:levelAt(3,1),volcano:levelAt(4,1)}):[];
  // Keep presentation-only text outside the permanent-owner identity.
  // A reward/choice-bearing definition must use an explicitly approved owner contract.
  if(scenes.some(s=>s.data.frames.some(f=>f.options?.length)))throw Error('Unapproved product narrative choice');
  return compileCatalog({schemaVersion:1,rulesVersion:1,profile:'product',
    definitions:[...ownerDefinitions(),...scenes]},
  {schemas:{...ownerSchemas,...(narrative?narrativeContracts.schemas:{})},
    ...(narrative?{variables:narrativeContracts.variables}:{})});
}
export const appCatalog=createAppCatalog();
let identity=null;
/** Save identity: owner catalog + A01 state descriptor (async SHA-256). */
export function appIdentity(){return identity??=productIdentity(createAppCatalog({narrative:false}),APP_DESCRIPTOR);}
