// BG3-08 provisional presentation mapping. Not a combat/ability definition.
import {defs,draw,gunMuzzle,effectDuration} from './bg3-vfx.js';
const tail=x=>typeof x==='string'?x.split(':').at(-1):'';
// Single presentation-only override table. Omitted fields inherit the R11 effect defaults.
// Colors below are provisional examples, not approved character palettes.
export const VFX_OWNER_OVERRIDES=Object.freeze({
  'hero:mungchi':Object.freeze({color:'#8fceff',coreColor:'#effaff',trailColor:'#387cc4'}),
});
export function ownerVfxOptions(source,key,base={},profiles=VFX_OWNER_OVERRIDES){
  const kind=source?.source??'', def=tail(source?.sourceDef);
  const id=def||((kind==='hero'&&typeof source?.ability==='string')?tail(source.ability).replace(/^ally-basic-/,''):'');
  const common=profiles[kind]??{}, owner=profiles[kind+':'+id]??{};
  const {effects:groupEffects,...group}=common;
  const {effects:ownerEffects,...specific}=owner;
  const override={...profiles.effects?.[key],...group,...groupEffects?.[key],...specific,...ownerEffects?.[key]};
  return {...base,...override,scale:(base.scale??1)*(override.scale??1),
    alpha:(base.alpha??1)*(override.alpha??1),
    angle:(base.angle??0)+(override.angle??0),
    offsetX:(base.offsetX??0)+(override.offsetX??0),offsetY:(base.offsetY??0)+(override.offsetY??0)};
}
const HERO_PROJECTILE = Object.freeze({pistolShot:'pistol', smgBurst:'rifle', longRifle:'sniper', crossbowBolt:'bolt', impactShot:'impactBolt'});
// Rule events provide the actual impact/area center; absence of a cue never invents a shot.
export function heroBasicEffect(e) {
  const v=e.visualKey, phase=e.phase;
  if(phase==='pulse')return v==='radioBarrage'?'explosion':v==='erosionTrap'?'trapRing':null;
  if(phase==='instant')return v==='rootSnare'?'roots':v==='spannerSlam'?'dustHit':v==='sonicWave'?'shockwave':null;
  if(phase==='hit')return v==='boxingHit'?'heavyHit':v==='impactShot'?'electric':null;
  return null;
}
export function projectileLook(b,shape=0){
  const def=tail(b.sourceDef), ability=tail(b.ability);
  if(b.source==='body'){
    if(def==='shotgun')return 'pellet';
    if(def==='rifle'||def==='marksman')return 'sniper'; // canonical bweapon:rifle is the marksman roster key
    return ['rifle','heavy','heavy','shell'][shape]??'rifle';
  }
  if(b.source==='hero'){
    if(b.visualKey)return HERO_PROJECTILE[b.visualKey]??null;
    if(def==='fox'||ability.endsWith('-fox'))return null; // current melee visual decision; leave engine trajectory intact
    if(def==='mungchi'||ability.endsWith('-mungchi'))return 'pistol';
    if(def==='nabi'||ability.endsWith('-nabi'))return 'sniper';
    if(def==='penguin'||ability.endsWith('-penguin'))return 'shell';
    return 'rifle'; // provisional, not new hero design approval
  }
  if(b.source==='special'){
    if(def==='rocket')return 'rocket';
    if(def==='sniper'||def==='marksman')return 'sniper';
    if(def==='flame')return 'grenade';
    if(def==='medic')return 'heal';
    return 'rifle';
  }
  if(b.source==='facility')return /mortar/.test(def)?'shell':/mg|machine/.test(def)?'heavy':null;
  return null;
}
// Sprite-local muzzle offsets. HD candidates declare native pixel offsets from their
// ground pivot; legacy gun markers are read from the actual frame, not a body-size estimate.
export function spriteMuzzleOffset(sheet,frame,record,source,spec,scale=1){
  if(source){
    const m=source.aimMuzzles?.[frame];
    return m&&Number.isFinite(m[0])&&Number.isFinite(m[1])?{x:m[0]/source.s*scale,y:m[1]/source.s*scale}:null;
  }
  const rows=spec?.frames?.[frame];if(!rows)return null;
  let m=spec.muzzles?.[frame]??null;
  if(sheet==='sniper'||sheet==='rocket'||sheet==='hero_nabi'){
    const symbol=sheet==='rocket'?(frame===7?'T':'E'):'G';
    for(let y=0;y<rows.length;y++){
      const xs=[...rows[y]].map((c,x)=>c===symbol&&x>=(sheet==='hero_nabi'?11:9)?x:-1).filter(x=>x>=0);
      if(xs.length){m=[(xs[0]+xs.at(-1))/2,y];break;}
    }
  }else if(sheet==='flame'){
    // The bottle/flame is on the right hand, not a gun. Use its actual sprite marker.
    for(let y=0;y<rows.length&&!m;y++){const xs=[...rows[y]].map((c,x)=>x>=9&&/[fFY]/.test(c)?x:-1).filter(x=>x>=0);if(xs.length)m=[(xs[0]+xs.at(-1))/2,y];}
  }
  if(!m)return null;
  return {x:(m[0]+1)*scale-record.ax,y:m[1]*scale-record.ay};
}
export function createVfxBinding(profiles=VFX_OWNER_OVERRIDES){
  const options=(source,key,base)=>ownerVfxOptions(source,key,base,profiles);
  let seen=new Set(), born=new Map(), shots=new Map(), fx=[], hp=new Map(), lastHeal=null, lastGain=null, tick=-1;
  const cap=48;
  function push(key,x,z,at,scale=.35,y=.65,source=null){
    if(!defs[key]||!Number.isFinite(x)||!Number.isFinite(z))return;
    if(fx.length>=cap)fx.shift();
    const opt=options(source,key,{scale,seed:Math.round(x*19+z*11)});
    fx.push({key,x,z,at,y,opt,duration:effectDuration(key,opt)});
  }
  function reset(){seen.clear();born.clear();shots.clear();fx=[];hp.clear();lastHeal=lastGain=null;tick=-1;}
  function consume(s,events,now){
    if(s.tick<tick)reset();
    if(s.tick===tick)return;
    tick=s.tick;
    const next=new Set();
    for(const b of s.bullets??[]){
      next.add(b.id);
      if(seen.has(b.id))continue;
      born.set(b.id,now);
      if(b.sourceId==null)continue;
      const k=projectileLook(b);
      if(k&&k!=='bolt'&&k!=='impactBolt'&&b.source==='hero')shots.set('hero',{at:now,key:k,seed:b.id,source:b});
      if(k&&b.source==='special'&&b.sourceOrder!=null)shots.set('sp:'+b.sourceOrder,{at:now,key:k,seed:b.id,source:b});
      if(k&&b.source==='body')shots.set('body',{at:now,key:k,seed:b.id,source:b});
    }
    seen=next;
    for(const id of born.keys())if(!next.has(id))born.delete(id);
    const nextHp=new Map();
    for(const o of [...(s.foes??[]),...(s.boss?[s.boss]:[])]){
      nextHp.set(o.id,o.hp);
      if(hp.has(o.id)&&hp.get(o.id)>o.hp&&o.hp>0)push(o.elite==='shield'?'armorHit':o===s.boss?'heavyHit':'hit',o.x,o.z,now,.30);
    }
    hp=nextHp;
    for(const e of events??[]){
      if(e.t==='heroBasicVfx'){
        const key=heroBasicEffect(e);
        if(key)push(key,e.x,e.z,now,key==='heavyHit'?.25:.42,key==='heavyHit'?.85:.08,e);
      }
      if(e.t==='vfxCast'){
        const key=projectileLook(e);
        if(key&&e.source==='special'&&e.sourceOrder!=null)shots.set('sp:'+e.sourceOrder,{at:now,key,seed:e.sourceId??0,source:e});
      }
      if(e.t==='kill')push('death',e.x,e.z,now,.4);
      if(e.t==='bossDead')push('explosion',e.x,e.z,now,.65);
      if(e.t==='boom'||e.t==='blast')push('explosion',e.x,e.z,now,.45);
      if(e.t==='heroCast')push('buff',s.squad.x,s.squad.z,now,.45,.1,{source:'hero',sourceDef:e.id});
    }
    const healed=s.stats?.healed??0,gained=s.stats?.gained??0;
    if(lastHeal!=null&&healed>lastHeal&&!fx.some(o=>o.key==='heal'&&now-o.at<.35))push('heal',s.squad.x,s.squad.z,now,.45,.1);
    if(lastGain!=null&&gained>lastGain&&!fx.some(o=>o.key==='reinforce'&&now-o.at<.35))push('reinforce',s.squad.x,s.squad.z,now,.4,.1);
    lastHeal=healed;lastGain=gained;
  }
  function muzzle(g,owner,x,y,now,scale=.35,opt={}){
    const shot=shots.get(owner);if(!shot)return false;
    const age=now-shot.at;
    const resolved=options(shot.source,shot.key,{scale,seed:shot.seed,...opt});
    if(age<0||age>(resolved.duration??1.25))return false;
    if(shot.key==='heal'){const duration=effectDuration('heal',resolved);if(age>=duration)return false;draw(g,'heal',x,y,age/duration,resolved);return true;}
    gunMuzzle(g,shot.key,x,y,age,resolved);return true;
  }
  function world(g,projectPoint,now){
    fx=fx.filter(o=>now-o.at<=o.duration);
    for(const o of fx){const pt=projectPoint(o.x,o.y,o.z);if(pt)draw(g,o.key,pt.x,pt.y,Math.max(0,(now-o.at)/o.duration),o.opt);}
  }
  return {consume,muzzle,world,reset,options,bodyLook:shape=>projectileLook(shots.get('body')?.source??{source:'body'},shape),shotAge:(owner,now)=>shots.has(owner)?now-shots.get(owner).at:Infinity,bodyShotAge:now=>shots.has('body')?now-shots.get('body').at:Infinity,bodyOptions:(key,base)=>options(shots.get('body')?.source??{source:'body'},key,base),launchBlend:(id,now)=>born.has(id)?Math.max(0,Math.min(1,1-(now-born.get(id))/.20)):0};
}

// Product only: projected BR screens own source IDs and weapon definitions.
// The older visual-only screens (title, legacy bridge before projection) keep their renderer.
export function productVfxActive(screen,quality='high'){
  return quality!=='low'&&Number.isInteger(screen?.tick)&&Array.isArray(screen?.battleHostileShots);
}
// Preserve existing distinctive body ammunition/hero gold/critical visuals until their
// individual R11 mappings have been accepted. Never substitute a generic tracer for them.
export function productProjectileVfxAllowed(b,{ammo,gold}={}){
  return !b?.c&&!(b?.source==='body'&&(ammo||gold));
}
export const PRODUCT_VFX_API=Object.freeze({createVfxBinding,projectileLook,spriteMuzzleOffset,draw,gunMuzzle});
