// Manual reproduction for the E08 admission HOLD. Not a CI success assertion.
// Current expected observation: near boundary succeeds, excessive cold wave is
// accepted initially but the 592nd step throws. On repair, the latter should be
// rejected before publication of a playable session instead.
import { createBattle } from '../../assets/battle/runtime.js';
import { createProductBattleContent } from '../../assets/battle/product.js';
const content=await createProductBattleContent();
for(const count of [63,64]){
  const config={runId:'overflow'+count,seed:81520,squad:'bsquad:main',initial:{troops:9999},mode:{win:'none'},
    stage:{speed:8,rows:[],foes:[],window:{ahead:120,back:14},
      props:Array.from({length:count},(_,i)=>({def:'bprop:wall',x:i%2?3:-3,z:180+i*.3,hp:1e7}))},
    loadout:{specials:[],specialCap:0,facilities:[]}};
  let battle,tick=0;
  try{
    battle=createBattle({content,config});
    for(let i=0;i<900;i++){tick=i+1;battle.step({dir:0,skill:false});}
    console.log(JSON.stringify({count,admitted:true,ticks:900,passed:true}));
  }catch(e){
    const field=battle?.checkpoint().field;
    console.log(JSON.stringify({count,admitted:!!battle,tick,propNext:field?.propNext,liveProps:field?.props.length,error:String(e)}));
  }
}
