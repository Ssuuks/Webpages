/* U03: best-effort screen wake lock; no persisted state or battle dependencies. */
export function createWakeKeeper({request, canHold}){
  let generation=0, pending=null, held=null;
  const releaseOne=async lock=>{try{await lock?.release();}catch{/* browser owns availability */}};
  return Object.freeze({
    async request(){
      if(!canHold()||held||pending===generation)return false;
      const ticket=generation;
      pending=ticket;
      try{
        const lock=await request();
        if(!lock)return false;
        if(ticket!==generation||!canHold()){await releaseOne(lock);return false;}
        held=lock;
        lock.addEventListener?.('release',()=>{if(held===lock)held=null;},{once:true});
        return true;
      }catch{return false;}
      finally{if(pending===ticket)pending=null;}
    },
    async release(){
      generation++;
      const previous=held;
      held=null;
      await releaseOne(previous);
    },
  });
}
