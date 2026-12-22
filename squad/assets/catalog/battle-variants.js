// E06 D2: tier replacement and independent modifiers. No direct runtime/legacy imports.
// T overlays weapon and special ability templates deterministically at compile time.
import {bodyWeaponId} from './battle-allies.js';
import {AMMO_LIVE} from './combat-tuning.js';
const S=value=>({value,unit:'Sec'});
const M=value=>({value,unit:'M'});
const id=(ns,k)=>ns+':var-'+k;
const def=(ns,key,data)=>({namespace:ns,id:id(ns,key),source:'CD-E03-CONTENT-INVENTORY / D2#'+key,data});
const b=(key,effects,extra)=>def('bmod',key,{label:key,maxLv:1,effects,...extra});
const e=(key,op,extra={})=>def('l2effect',key,{trigger:'hit',to:'target',op,...extra});
const shot=(key,type,coefficient,radius,effects=['l2effect:direct'],select='self',maxTargets=8)=>def('l2ability',key,{
  attackType:'l2attack:'+type,coefficient,period:S(1),range:M(radius),
  targeting:select==='self'?{mode:'self'}:{mode:'target',select:'nearest'},
  filter:'hostile',volley:{count:1,spreadDeg:0},burst:{count:1,interval:S(0)},
  shape:select==='self'?{kind:'circle',radius:M(radius),maxTargets}:{kind:'single'},
  delivery:{kind:'instant'},effects,
});
const dmg=(basis,factor)=>({kind:'hp',mode:'damage',basis,factor});
const cast=(key,ability,extra)=>e(key,{kind:'cast',ability:id('l2ability',ability)},extra);
const status=(group,duration)=>({group,duration:S(duration),stacking:{policy:'refresh',max:1}});
const val=(kind,v,extra={})=>({kind,value:[v],...extra});
const rider=(effect,src=['body'],targetIds)=>({kind:'attack.rider',ids:[effect],src,...(targetIds?{targetIds}:{})});
const varRider=(key,src,targetIds)=>rider(id('l2effect',key),src,targetIds);
const speed=(v,src=['body'],targetIds)=>val('attack.speed',v,{src,...(targetIds?{targetIds}:{})});
const power=(v,src=['body'],targetIds)=>val('attack.mul',v,{src,...(targetIds?{targetIds}:{})});
const special=key=>['bspecial:'+key];
const weapon=key=>[bodyWeaponId(key)];
const kill={trigger:'kill'};
const acidIds=['l2effect:ally-acid','l2effect:ally-acid-vine',...['acid-one','acid-two','acid-deep'].map(k=>id('l2effect',k))];
const hasAnyEffect=ids=>({kind:'any',children:ids.map(effect=>({kind:'fact',fact:{kind:'has-effect',effect}}))});
// All allied freeze states; excludes generic speed debuffs and unrelated control.
export const frozenTarget=()=>hasAnyEffect(['l2effect:ally-frost','l2effect:ally-frost-deep',...['frost-one','frost-two','frost-one-deep','frost-two-deep','frost-stop'].map(k=>id('l2effect',k))]);
const huntPower=.65, focusPower=.35, flameContact=.15, acidPower=.45, frostHeal=1.20;
const pct=n=>Math.round(n*100)+'%';
const largeOrBoss={labels:['foe','boss'],any:[{labels:['boss']},{defenses:['large']}]};
const foe={targetLabels:['foe']};
const l2slow=(key,v,t,extra={})=>e(key,{kind:'stat',stat:'moveSpeed',multiplier:v},{...status('ally-frost',t),...extra});
const l2acid=(key,v,t)=>e(key,dmg('attack',v),{interval:S(1),...status('ally-acid',t)});
const blast=(key,coef,r)=>[shot(key+'-pulse','heavy',coef,r),cast(key,key+'-pulse')];
const corpse=(key,coef,r)=>[shot(key+'-pulse','heavy',coef,r),cast(key,key+'-pulse',kill)];
const burn=(key,coef,r,total)=>[
  e(key+'-burn',dmg('attack',coef),{interval:S(0.5),...status('var-burn',total)}),
  shot(key+'-pulse','heavy',0.25,r,['l2effect:direct',id('l2effect',key+'-burn')]),
  cast(key,key+'-pulse'),
];
const weapons=['rifle','shotgun','marksman'];
const types=['pierce','burst','rapid','frost','shock','acid','execute'];
export const l2=[
  ...blast('burst-one',AMMO_LIVE.burst[1].share,AMMO_LIVE.burst[1].r),...blast('burst-two',AMMO_LIVE.burst[2].share,AMMO_LIVE.burst[2].r),
  l2slow('frost-one',0.69,1.05),l2slow('frost-two',0.62,1.35),   // bosses
  ...[1,2].map(t=>l2slow('frost-'+(t===1?'one':'two')+'-deep',1-AMMO_LIVE.frost[t].slow,AMMO_LIVE.frost[t].time,foe)),
  shot('shock-one-pulse','rifle',AMMO_LIVE.shock[1].share,AMMO_LIVE.shock[1].r,['l2effect:direct'],'target'),
  cast('shock-one','shock-one-pulse'),
  // arcs = other foes hit from one struck foe. The cast limit is separate: a round that pierces starts the arc from three foes at most.
  shot('shock-two-pulse','rifle',AMMO_LIVE.shock[2].share,AMMO_LIVE.shock[2].r,['l2effect:direct'],'self',AMMO_LIVE.shock[2].arcs),
  cast('shock-two','shock-two-pulse',{limit:{perActivation:3}}),
  l2acid('acid-one',AMMO_LIVE.acid[1].dps,AMMO_LIVE.acid[1].time),l2acid('acid-two',AMMO_LIVE.acid[2].dps,AMMO_LIVE.acid[2].time),
  ...corpse('execute-one',0.22,1.5),...corpse('execute-two',0.30,2),
  e('wall-burst',dmg('unit',0.3),{targetLabels:['prop']}),
  ...corpse('pierce-ricochet',0.45,3),
  shot('sniper-through-pulse','sniper',0.5,4,['l2effect:direct'],'target'),
  cast('sniper-through','sniper-through-pulse',{limit:{perActivation:1}}),
  ...burn('fire-seed',0.19,1.4,1.5),...blast('burst-pressure',0.55,2),
  e('kill-haste',{kind:'stat',stat:'attackSpeed',multiplier:1.25},{...kill,to:'self',...status('var-kill-haste',1.5)}),
  e('frost-crack',dmg('unit',0.35),{when:frozenTarget()}),
  e('frost-stop',{kind:'restrict',move:true,attack:true},{...foe,chance:0.22,limit:{targetCooldown:S(1.6)},duration:S(0.4),stacking:{policy:'refresh',max:1}}),
  ...corpse('sniper-burst',0.50,1.6),...blast('rocket-extra',0.45,1.65),...blast('rocket-cluster',0.55,2.3),
  e('shock-stop',{kind:'restrict',move:true,attack:true},{...foe,chance:0.2,limit:{targetCooldown:S(1.6)},duration:S(0.6),stacking:{policy:'refresh',max:1}}),
  l2acid('acid-deep',AMMO_LIVE.acid[1].dps,6),...corpse('acid-spread',0.30,3),
  ...corpse('shotgun-burst',0.6,1.6),...corpse('marksman-burst',0.55,1.6),
  ...corpse('execute-chain',0.35,2.4), ...burn('rocket-embers',0.18,1.6,2.5),
  e('acid-trigger',dmg('unit',acidPower),{hitTarget:{labels:['foe','boss']},when:hasAnyEffect(acidIds)}),
  e('sniper-hunt',dmg('unit',huntPower),{hitTarget:{...largeOrBoss,
    any:[...largeOrBoss.any,{tiers:[3,4,5]},{definitionIds:['bfoe:spit']}]}}),
  e('rifle-focus',dmg('unit',focusPower),{hitTarget:largeOrBoss}),
];
const ammoRows=[
  ['pierce-one','pierce-two'].map(key=>[{kind:'attack.profile',key}]),
  ['burst-one','burst-two'].map(key=>[varRider(key)]),
  [1,2].map(t=>[speed(AMMO_LIVE.rapid[t].rate),power(AMMO_LIVE.rapid[t].power)]),
  ['frost-one','frost-two'].map(key=>[varRider(key),varRider(key+'-deep')]),
  ['shock-one','shock-two'].map(key=>[varRider(key)]),
  ['acid-one','acid-two'].map(key=>[varRider(key)]),
  ['execute-one','execute-two'].map(key=>[rider('l2effect:ally-execute'),varRider(key)]),
];
const combo = [
  ['pierceBurst',['ammo:pierce','ammo:burst'],[],false,'자연 관통과 착탄 rider; 중복 지급 없음'],
  ['frostSniper',['ammo:frost','special:sniper'],[varRider('frost-crack',['special'],special('sniper'))],false],
  ['burstRocket',['ammo:burst','special:rocket'],[varRider('rocket-extra',['special'],special('rocket'))],false],
  ['pierceSniper',['ammo:pierce','special:sniper'],[varRider('sniper-through',['special'],special('sniper'))],true,'직선 잔여 피해가 아닌 피격 위치의 가까운 다음 표적 1회'],
  ['rapidMungchi',['ammo:rapid','kit:mungchi'],[val('kit.duration',1.4,{src:['hero'],targetIds:['bhero:mungchi']})],true],
  ['frostFlame',['ammo:frost','special:flame'],[varRider('frost-crack',['special'],special('flame'))],false],
  ['rapidRocket',['ammo:rapid','special:rocket'],[speed(1/0.85,['special'],special('rocket'))],true],
  ['burstFlame',['ammo:burst','special:flame'],[varRider('shotgun-burst',['special'],special('flame'))],true],
  ['frostMedic',['ammo:frost','special:medic'],[power(frostHeal,['special'],special('medic'))],true,'접촉 원천 상태 조건이 불가하여 의무병 회복 증폭으로 대체'],
  ['shockRocket',['ammo:shock','special:rocket'],[varRider('shock-one',['special'],special('rocket'))],true],
  ['acidSniper',['ammo:acid','special:sniper'],[varRider('acid-trigger',['special'],special('sniper'))],true],
  ['executeMedic',['ammo:execute','special:medic'],[val('loss.contact',0.16)],true,'기존 cureMedic의 교체: 엄호로 손실 감소, 회복·재획득 없음'],
];
const enhancement = {
  pierce:[[varRider('wall-burst')],[varRider('pierce-ricochet')]],
  burst:[[varRider('fire-seed')],[varRider('burst-pressure')]],
  rapid:[[varRider('kill-haste')],[speed(1.24),power(1.07)]],
  frost:[[varRider('frost-crack')],[varRider('frost-stop')]],
  sniper:[[val('kit.charge',1.10,{src:['hero']})],[power(1.35,['special'],special('sniper'))]],
  rocket:[[varRider('rocket-extra',['special'],special('rocket'))],[varRider('rocket-cluster',['special'],special('rocket'))]],
  flame:[[speed(1.2,['special'],special('flame'))],[val('loss.contact',flameContact)]],
  shock:[[varRider('shock-one')],[varRider('shock-stop')]],
  acid:[[varRider('acid-deep')],[varRider('acid-spread')]],
  execute:[[varRider('execute-chain')],[varRider('execute-two')]],
  rifle:[[speed(1.15,['body'],weapon('rifle'))],[varRider('rifle-focus',['body'],weapon('rifle'))]],
  shotgun:[[power(1.2,['body'],weapon('shotgun'))],[varRider('shotgun-burst',['body'],weapon('shotgun'))]],
  marksman:[[power(1.14,['body'],weapon('marksman'))],[varRider('marksman-burst',['body'],weapon('marksman'))]],
  medic:[[speed(1.2,['special'],special('medic'))]], // legend belongs to the scoped recovery supply in D1
};
const mods=[];
export const bindings = {};
const add=(key,modsEffects,extra,product=key)=>{const d=b(key.replace(':','-'),modsEffects,extra);mods.push(d);bindings[product]=[d.id];return d.id;};
for(let i=0;i<types.length;i++) for(let j=0;j<2;j++) add('evo'+(j+1)+':'+types[i],ammoRows[i][j]);
for(const [key,levels] of Object.entries(enhancement)) for(let i=0;i<levels.length;i++) {
  add('enh:'+key+'.'+(i?'legend':'rare'),levels[i]);
}
for(const [key,,effects] of combo) if(effects.length)add('combo:'+key,effects);
bindings['combo:pierceBurst']=['bmod:ally-ammo-pierce','bmod:ally-ammo-burst'];
export const combos=Object.fromEntries(combo.map(([key,need,effects,active,note])=>[key,{
  need,active,mods:effects.length?bindings['combo:'+key]:[],...(note?{note}:{}),
}]));

// Eight profiles per gun: original pierce, two pierce-only tiers, two gun-only
// tiers, and three joined profiles. Gun tier power/speed is a separate modifier,
// so neither axis is silently downgraded when both are equipped.
const gunTuning={
  rifle:{ tiers:[[1.09,1.11],[1.18,1.22]], inherent:[1,2] },
  shotgun:{ tiers:[[1.16,1],[1.32,1]], inherent:[1,1], padScale:0.79 },
  marksman:{ tiers:[[1.12,1],[1.24,1]], inherent:[2,2] },
};
export const weaponProfiles=weapons.flatMap(weaponKey=>{
  const row=gunTuning[weaponKey];
  const pick=(key,hits,evolved)=>({weaponKey,key,template:id('l2ability',weaponKey+'-'+key),hits,...(key.includes('pierce')?{retain:AMMO_LIVE.pierce[0].retain}:{}),...(evolved&&row.padScale?{padScale:row.padScale}:{})});
  return [
    pick('pierce-one',AMMO_LIVE.pierce[1].hits,false),pick('pierce-two',AMMO_LIVE.pierce[2].hits,false),
    ...[1,2].map(n=>pick(weaponKey+'-evo'+n,row.inherent[n-1],true)),
    ...[0,1,2].map(n=>pick(weaponKey+'-evo-pierce'+n,2+n,true)),
  ];
});
export const gunEvolution = Object.fromEntries(weapons.map(w=>[w,[1,2].map(tier=>{
  const [atk,spd]=gunTuning[w].tiers[tier-1], baseKey=w+'-evo'+tier;
  const profileMod=add('profile:'+baseKey,[{kind:'attack.profile',key:baseKey}],undefined,'@profile:'+baseKey);
  delete bindings['@profile:'+baseKey];
  const bonus=add('gunevo'+tier+':'+w,[power(atk,['body'],weapon(w)),speed(spd,['body'],weapon(w))]);
  bindings['gunevo'+tier+':'+w].push(profileMod,id('l2ability',w+'-'+baseKey));
  return {profileMod,bonus};
})]));
export const joinedProfiles=Object.fromEntries(weapons.map(w=>[w,[0,1,2].map(tier=>{
  const key=w+'-evo-pierce'+tier;
  const rid=add('profile:'+key,[{kind:'attack.profile',key}],undefined,'@profile:'+key);
  delete bindings['@profile:'+key];
  return rid;
})]));
export const specialPatches=[
  ['sniper',5,{effects:['l2effect:direct',id('l2effect','sniper-hunt')]}],
  ['sniper',10,{coefficient:3.3,effects:['l2effect:direct',id('l2effect','sniper-hunt'),id('l2effect','sniper-burst')]}],
  ['rocket',5,{burst:{count:2,interval:S(0.25)}}],['rocket',10,{burst:{count:2,interval:S(0.25)},effects:['l2effect:direct',id('l2effect','rocket-embers')]}],
  ['flame',5,{delivery:{kind:'area',delay:S(0),pulses:9,interval:S(0.5),anchor:'fixed'}}],
  ['flame',10,{delivery:{kind:'area',delay:S(0),pulses:6,interval:S(0.5),anchor:'source'},targeting:{mode:'self'},range:M(3.2),shape:{kind:'circle',radius:M(3.2),maxTargets:12}}],
];
for(const [key,level] of specialPatches) bindings['spevo'+(level===5?1:2)+':'+key]=[id('l2ability','special-'+key+'-'+level)];
add('spevo1:medic',[val('loss.reduce',0.5,{causes:['toxin','fog']})]);
// Medic second evolution and legendary recovery bind in D1 (scoped supply).
export const battle=mods;

export const descriptions = {
  'enh:flame.legend': `접촉 공격으로 잃는 병력 ${pct(flameContact)} 감소. 불 지대 밖에서도 적용됩니다.`,
  'enh:rifle.legend': `기관단총이 보스나 거대형 적에 적중하면 해당 공격 피해 ${pct(focusPower)} 추가.`,
  'spevo1:sniper': `저격수가 보스·상위 티어·거대형·독침 적에 적중하면 해당 공격 피해 ${pct(huntPower)} 추가.`,
  'spevo2:sniper': '거물 사냥을 유지하고 저격수의 처치 지점에 광역 피해를 줍니다.',
  'combo:frostMedic': `의무병의 회복 위력 +${pct(frostHeal-1)}.`,
  'combo:acidSniper': `부식 상태의 적이나 보스에 저격수의 해당 공격 피해 ${pct(acidPower)} 추가.`,
  'combo:burstFlame': '화염병이 적을 처치하면 처치 지점 주변에 추가 폭발 피해를 줍니다.',
  'combo:pierceSniper': '저격 적중 시 피격 위치에서 가까운 다른 표적에게 후속 공격 1회. 직선 관통은 아닙니다.',
};
