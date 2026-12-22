import {turnContext} from './turn-context.js';
import {DT} from '../../../assets/kernel/contracts.js';
import {radiusWithCap} from '../../../assets/battle/geometry.js';
import {moveLateral,constrainTerrain,advanceMotion} from '../../../archive/assets/battle/motion.js';
import {createModifierSlots} from './slots.js';
export const STEP_STAGES=Object.freeze(['00.begin','01.clock','02.motion','03.advance','04.terrain','05.threats','06.facilityHero','07.attack']);
const required=['capFor','prepareLegacyCap','offerFrozen','logTick','recordSpecialPeak','emit','enterArena','rows','zones','marks','props','saws','fog','foes','fxEnabled','fx','spits','pools','wiped','hero','bonus','fire','bullets','specials','boss'];
const EMPTY_FACTS=Object.freeze({});
const motionView=s=>({squad:s.squad,phase:s.phase,divs:s.divs,lanes:s.lanes,pads:s.pads,speed:s.speed,arenaZ:s.arenaZ,stopZ:s.stopZ});
/** Synchronous composition. Full-state ports are temporary legacy adapters, not a new owner API.
 * observe(name,tick,detail) is optional diagnostic instrumentation, never game state.
 */
export function createBattleStep(ports,slots=createModifierSlots()){
 for(const key of required)if(typeof ports[key]!=='function')throw new TypeError('missing battle port: '+key);
 const p=Object.freeze({lateral:moveLateral,terrain:constrainTerrain,advance:advanceMotion,...ports});
 return function battleStep(s,input,observe){
  const trace=name=>{if(observe)observe(name,s.tick);};
  const slotTrace=observe?e=>observe('slot',s.tick,e):undefined;
  const context=turnContext(s), previousSlots=context.slots, previousTrace=context.slotTrace;
  context.slots=slots;
  context.slotTrace=slotTrace;
  try {
  trace('00.begin');
  const cap=p.capFor(s);p.prepareLegacyCap(cap);s.ev.length=0;
  if(s.phase==='won'||s.phase==='lost'){s.endT+=DT;s.tick++;s.t+=DT;return s;}
  if(p.offerFrozen(s))return s;
  trace('01.clock');s.tick++;s.t+=DT;p.logTick(s);
  const q=s.squad,R=radiusWithCap(q.n,cap);p.recordSpecialPeak(s);
  trace('02.motion');
  const mode=(name,value,arg)=>slots.run(name,value,p.modeFacts?.(name,s,arg)??EMPTY_FACTS,slotTrace);
  const xPrev=p.lateral(q,input,R,s.boss,()=>mode('move.lateralScale',1));
  p.terrain(motionView(s),xPrev,R,{forkPeek:d=>mode('terrain.forkPeek',null,d),crossing:push=>mode('terrain.crossing',false,push),emit:e=>p.emit(s,e)});
  trace('03.advance');p.advance(motionView(s),{front:()=>mode('advance.front',false),enterArena:()=>p.enterArena(s),emit:e=>p.emit(s,e)});
  trace('04.terrain');
  trace('04.rows');p.rows(s,(operation,increase,rally)=>slots.run('gate.gainBonus',0,{hasPet:!!s.pet,operation,increase,rally},slotTrace));if(s.zones){trace('04.zones');p.zones(s);}trace('04.marks');p.marks(s);trace('04.props');p.props(s,R);trace('04.saws');p.saws(s,R);trace('04.fog');p.fog(s);
  trace('05.threats');trace('05.foes');p.foes(s,R,slotTrace,slots);if(p.fxEnabled(s)){trace('05.fx');p.fx(s);}trace('05.spits');p.spits(s,R);if(s.pools){trace('05.pools');p.pools(s,R);}if(p.wiped(s))return s;
  trace('06.facilityHero');mode('facility.step',undefined);if(s.hero){trace('06.hero');p.hero(s,input);}
  trace('07.attack');if(s.boss){trace('07.bonus');p.bonus(s);}trace('07.fire');p.fire(s,R);trace('07.bullets');p.bullets(s);trace('07.specials');p.specials(s,R);if(s.boss){trace('07.boss');p.boss(s,R);}p.wiped(s);
  return s;
  } finally { context.slots=previousSlots;context.slotTrace=previousTrace; }
 };
}
