// N01 evaluation for C01's validated inert conditions; unknown is not false.
import {endedCycles,totalStars} from '../store.js';
import {SCENES} from '../story.js';
import {raidDue,firstRaidSafeReturn} from '../guard.js';
import {VILLAGE_FEATURES,featureOpen,featureNew} from '../unlocks.js';
import {isAway} from '../mates.js';
import {townStage} from '../town.js';
import {legacyMate,own} from './narrative-context.js';
const scalar=x=>typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x);
export function conditionValue(c,read,depth=0){
  if(!c||depth>=32)return undefined;
  if(c.kind==='always')return true;
  if(c.kind==='fact'){const v=read('fact',c.fact);return typeof v==='boolean'?v:undefined;}
  if(c.kind==='compare'){
    const v=read('metric',c.metric),w=c.value;
    if(!scalar(v)||!scalar(w)||typeof v!==typeof w)return undefined;
    if(c.op==='eq')return v===w;if(c.op==='ne')return v!==w;
    if(typeof v!=='number')return undefined;
    switch(c.op){case 'lt':return v<w;case 'lte':return v<=w;case 'gt':return v>w;case 'gte':return v>=w;default:return undefined;}
  }
  if(c.kind==='not'){const v=conditionValue(c.child,read,depth+1);return v===undefined?undefined:!v;}
  if(c.kind==='all'||c.kind==='any'){
    if(!Array.isArray(c.children)||!c.children.length)return undefined;
    const vs=c.children.map(x=>conditionValue(x,read,depth+1));
    // An unavailable dependency must never grant content, even under not/any.
    if(vs.includes(undefined))return undefined;
    return c.kind==='all'?vs.every(Boolean):vs.some(Boolean);
  }
  return undefined;
}
export const eligible=(c,read)=>conditionValue(c,read)===true;
export function narrativeFacts(d,extra={}){
  return (type,f)=>{
    if(!f)return undefined;
    const key=legacyMate(f.id);
    if(type==='fact'){
      switch(f.kind){
        case 'scene-seen':return typeof f.id==='string'&&(SCENES.some(s=>s.id===f.id)||extra.knownScenes?.has(f.id))?d.story.seen.includes(f.id):undefined;
        case 'member-owned':return key?own(d.mates,key):undefined;
        case 'member-present':return key?own(d.mates,key)&&!isAway(d,key):undefined;
        case 'no-alarm':return !raidDue(d);
        case 'guard-formed':return !!(d.guard&&d.guard.n>0);
        case 'feature-open':return VILLAGE_FEATURES.includes(f.id)?featureOpen(d,f.id):undefined;
        case 'feature-new':return VILLAGE_FEATURES.includes(f.id)?featureNew(d,f.id):undefined;
        case 'first-raid-safe-return':return extra.safeVillage===true&&d.story.seen.includes('raid_form')&&firstRaidSafeReturn(d);
        default:return undefined;
      }
    }
    if(type==='metric'){
      switch(f.kind){
        case 'max-cleared-level':{const c=f.cycle??1;if(!Number.isInteger(c)||c<1)return undefined;return Math.max(0,(c===1?d.maxL:d.cyc?.[c]?.maxL??1)-1);}
        case 'ended-cycles':return endedCycles(d);
        case 'total-stars':return totalStars(d);
        case 'village-day':return d.town.day;
        case 'village-stage':return townStage(d);
        case 'bond-points':return key&&own(d.mates,key)?d.bond[key]?.p??0:undefined;
        case 'bond-stage':return key&&own(d.mates,key)?d.bond[key]?.s??0:undefined;
        case 'trigger-cycle':return extra.cycle;
        case 'trigger-level':return extra.L;
        case 'trigger-event':return extra.event;
        default:return undefined;
      }
    }
    return undefined;
  };
}
