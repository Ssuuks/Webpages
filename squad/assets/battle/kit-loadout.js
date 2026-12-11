// M02 projection ingress for the legacy BattleStep. G03 owns its defense selection.
const id=(value,namespace)=>{
  const prefix=namespace+':';
  if(typeof value!=='string'||!value.startsWith(prefix)||value.length===prefix.length)throw new TypeError('invalid '+namespace+' reference');
  return value.slice(prefix.length);
};
const number=(value,label,min=0)=>{
  if(!Number.isFinite(value)||value<min)throw new TypeError('invalid '+label);
  return value;
};

export function battleLoadout(projection,mode,options={}){
  if(projection?.mode!==mode||!['campaign','endless'].includes(mode))throw new TypeError('unsupported battle loadout mode');
  const h=projection.hero;
  let hero=null;
  if(h){
    const key=id(h.id,'mate'), kit=id(h.kitId,'lead-kit');
    if(key!==kit||h.skillRef?.kitId!==h.kitId||h.skillRef.slot!=='active')throw new TypeError('kit reference not admitted by legacy composition');
    const stat=Object.fromEntries(Object.entries(h.stat).map(([name,value])=>[name,number(value,'stat '+name)]));
    hero={id:key,lv:number(h.level,'leader level',1),star:number(h.star,'leader star'),kit:{
      stat,charge:number(h.startingChargeFloor ?? h.startingCharge,'starting charge floor'),cd:number(h.cooldownBase,'cooldown',Number.MIN_VALUE),
      cdMultiplier:number(h.cooldownMultiplier,'cooldown multiplier',Number.MIN_VALUE),
      duration:number(h.durationBase,'duration'),
    }};
  }
  const pets=projection.supports.map(p=>{
    const chance=number(p.chance,'support chance');
    if(chance>1)throw new TypeError('invalid support chance');
    return {id:id(p.id,'mate'),lv:number(p.level,'support level',1),chance};
  });
  return {...options,hero,pets,start:number(projection.start,'start',1),fire:number(projection.fire,'fire'),
    ammo:projection.ammo?id(projection.ammo,'roster-ammo'):'',gun:projection.gun?id(projection.gun,'roster-gun'):undefined,
    res:Object.fromEntries(Object.entries(projection.resonance).map(([key,value])=>[id(key,'mate'),number(value,'resonance')])),
    ...(mode==='endless'?{fin:projection.final,sdef:projection.final.startDefenseLevel}:{})};
}
