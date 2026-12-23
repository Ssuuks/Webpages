// AR-I-A01: in-memory P01 adapter. Used by tests and as the explicit
// non-durable fallback when IndexedDB is unavailable (the UI must say so).
import {sameRaw} from '../persistence/envelope.js';
/** 메모리에만 저장하는 저장소를 만든다(시험용, IndexedDB를 못 쓸 때의 대체). */
export function createMemoryAdapter({fault=null}={}){
  let data,previous,quarantine;
  const take=()=>{const f=fault?.();if(f)throw new DOMException(f,f);};
  return {
    durable:false,
    read:async()=>structuredClone(data),
    readPrevious:async()=>structuredClone(previous),
    readQuarantine:async()=>structuredClone(quarantine),
    compareAndSwap:async(old,next,{signal,preservePrevious,preserveQuarantine,rawMatch}={})=>{
      take();
      if(signal?.aborted)throw new DOMException('aborted','AbortError');
      const match=rawMatch?sameRaw(old,data):old===undefined?data===undefined:old?.integrity===data?.integrity;
      if(!match)return {applied:false,current:structuredClone(data)};
      if(preservePrevious&&data)previous=structuredClone(data);
      if(preserveQuarantine&&data!==undefined)quarantine=structuredClone(data);
      data=structuredClone(next);
      return {applied:true};
    },
    /** test hook: raw slot access */
    raw:(f)=>{const r=f(data);if(r!==undefined)data=r;return data;},
  };
}
