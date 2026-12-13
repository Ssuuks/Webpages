// AR-I-A01 test fixtures: memory P01 adapter, fake writer locks and channel.
import {createApp} from '../../assets/app/app.js';
import {createCommands} from '../../assets/app/commands.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {createMemoryAdapter} from '../../assets/app/memory.js';

export function lockHub(){
  let holder=null;const locks=new Map();
  return {
    lock(id){
      const me={held:false,lost:()=>{},
        async acquire(){if(holder&&holder!==me)return false;holder=me;me.held=true;return true;},
        async steal(){if(holder&&holder!==me){const h=holder;h.held=false;h.lost();}holder=me;me.held=true;return true;},
        release(){if(holder===me)holder=null;me.held=false;},
        onLost(fn){me.lost=fn;}};
      locks.set(id,me);return me;
    },
  };
}
export function channelHub(){
  const peers=new Set();
  return ()=>{const c={onmessage:null,postMessage(m){for(const p of peers)if(p!==c)queueMicrotask(()=>p.onmessage?.({data:structuredClone(m)}));}};peers.add(c);return c;};
}
export function storage(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
let n=0;
export async function boot({adapter=createMemoryAdapter(),lock,channel=null,telemetry=null,writerId,freezeView=true}={}){
  const {handlers,settlers}=createCommands({catalog:appCatalog});
  return createApp({adapter,lock:lock??{held:true,acquire:async()=>true,steal:async()=>true,release(){},onLost(){}},channel,telemetry,
    writerId:writerId??('w'+(++n)),newId:()=>'id-'+(++n),clock:()=>1000,handlers,settlers,freezeView,log:null});
}
export const activity={spGot:1,heroUses:2,spUp:0,flips:1};
export function campaignFacts(runId,{outcome='won',L=1,cycle=1,end=60,peak=70}={}){
  return {runId,kind:'campaign',cycle,level:L,tag:'',outcome,troops:{end,peak},kills:12,crateCoins:5,specials:1,
    questFacts:null};
}
export const campaignCtx={par:50,support:false,coinPct:0,joyPct:0,coinMultiplier:1,activity,deck:[],runLead:null,
  currentLead:null,anyInput:true,restartCounts:true};
export const battleActive=(runId,source='campaign')=>({kind:'battle',runId,source,payload:{v:1},rng:{ai:{rs:1},field:{rs:2},squad:{rs:3}}});
export {createMemoryAdapter};
