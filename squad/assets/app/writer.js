// AR-I-A01: advisory single-writer lock. P01's CAS (writerId/epoch) is the
// authority; the Web Lock only decides whether this tab may take over at boot
// without asking, and tells a tab when another tab explicitly took over.
export const WRITER_LOCK='numbers-squad.ar.writer';
export function createWriterLock({locks=globalThis.navigator?.locks,name=WRITER_LOCK}={}){
  let held=false,release=null,lost=()=>{};
  function request(options){
    if(!locks?.request){held=true;return Promise.resolve(true);}
    if(held)return Promise.resolve(true);
    return new Promise(resolve=>{
      let granted=false;
      const p=locks.request(name,options,lock=>{
        if(!lock){resolve(false);return undefined;}
        granted=true;held=true;resolve(true);
        return new Promise(r=>{release=r;});
      });
      p.then(()=>{if(granted){held=false;release=null;}},
        error=>{
          if(!granted){resolve(false);return;}
          const was=held;held=false;release=null;
          if(was)lost(error);
        });
    });
  }
  return {
    get held(){return held;},
    acquire:()=>request({ifAvailable:true}),
    steal:()=>request({steal:true}),
    release(){const r=release;held=false;release=null;r?.();},
    onLost(fn){lost=fn;},
  };
}
