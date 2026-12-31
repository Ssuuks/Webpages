// E06 D2: tier replacement and independent modifiers. No direct runtime/legacy imports.
// T overlays weapon and special ability templates deterministically at compile time.
import {bodyWeaponId} from './battle-allies.js';
import {AMMO_LIVE} from './combat-tuning.js';
const S=value=>({value,unit:'Sec'});
const M=value=>({value,unit:'M'});
const id=(ns,k)=>ns+':var-'+k;
const NEAR_MAX=8;   // 터지는 효과 하나가 맞히는 최대 적 수
const def=(ns,key,data)=>({namespace:ns,id:id(ns,key),source:'CD-E03-CONTENT-INVENTORY / D2#'+key,data});
const b=(key,effects,extra)=>def('bmod',key,{label:key,maxLv:1,effects,...extra});
const e=(key,op,extra={})=>def('l2effect',key,{trigger:'hit',to:'target',op,...extra});
const shot=(key,type,coefficient,radius,effects=['l2effect:direct'],select='self',maxTargets=NEAR_MAX)=>def('l2ability',key,{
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
const sniperBurst={power:.50,r:1.6}, killBurst={power:.6,r:1.6}, sniperNext={power:.5,r:4};
// 강화 카드의 수치: 아래 정의와 화면 글(descriptions)이 같은 값을 읽는다
const T={wall:.3,ricochet:{power:.45,r:3},seed:{hit:.25,tick:.19,r:1.4,t:1.5},pressure:{power:.55,r:2},haste:{speed:1.25,t:1.5},storm:{speed:1.24,power:1.07},crack:.35,
  freeze:{chance:.22,t:.4,cd:1.6},stun:{chance:.2,t:.6,cd:1.6},charge:1.10,snipe:1.35,rocket:{power:.45,r:1.65},cluster:{power:.55,r:2.3},ember:{hit:.25,tick:.18,r:1.6,t:2.5},
  flame:1.2,medic:1.2,acid:6,spread:{power:.30,r:3},cover:.16,
  rifle:1.15,shotgun:1.2,marksman:1.14,round:{power:.55,r:1.6},chain:{power:.35,r:2.4},cull:{power:.30,r:2},sniperTwo:3.3,quarantine:.5,sea:{n:9,tick:.5},follow:{n:6,tick:.5,r:3.2}};
const pct=n=>Math.round(n*100)+'%';
const largeOrBoss={labels:['foe','boss'],any:[{labels:['boss']},{defenses:['large']}]};
const foe={targetLabels:['foe']};
const l2slow=(key,v,t,extra={})=>e(key,{kind:'stat',stat:'moveSpeed',multiplier:v},{...status('ally-frost',t),...extra});
const l2acid=(key,v,t)=>e(key,dmg('attack',v),{interval:S(1),...status('ally-acid',t)});
const blast=(key,coef,r)=>[shot(key+'-pulse','heavy',coef,r),cast(key,key+'-pulse')];
const corpse=(key,coef,r)=>[shot(key+'-pulse','heavy',coef,r),cast(key,key+'-pulse',kill)];
const burn=(key,coef,r,total)=>[
  e(key+'-burn',dmg('attack',coef),{interval:S(0.5),...status('var-burn',total)}),
  shot(key+'-pulse','heavy',T.seed.hit,r,['l2effect:direct',id('l2effect',key+'-burn')]),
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
  ...corpse('execute-one',0.22,1.5),...corpse('execute-two',T.cull.power,T.cull.r),
  e('wall-burst',dmg('unit',T.wall),{targetLabels:['prop']}),
  ...corpse('pierce-ricochet',T.ricochet.power,T.ricochet.r),
  shot('sniper-through-pulse','sniper',sniperNext.power,sniperNext.r,['l2effect:direct'],'target'),
  cast('sniper-through','sniper-through-pulse',{limit:{perActivation:1}}),
  ...burn('fire-seed',T.seed.tick,T.seed.r,T.seed.t),...blast('burst-pressure',T.pressure.power,T.pressure.r),
  e('kill-haste',{kind:'stat',stat:'attackSpeed',multiplier:T.haste.speed},{...kill,to:'self',...status('var-kill-haste',T.haste.t)}),
  e('frost-crack',dmg('unit',T.crack),{when:frozenTarget()}),
  e('frost-stop',{kind:'restrict',move:true,attack:true},{...foe,chance:T.freeze.chance,limit:{targetCooldown:S(T.freeze.cd)},duration:S(T.freeze.t),stacking:{policy:'refresh',max:1}}),
  ...corpse('sniper-burst',sniperBurst.power,sniperBurst.r),...blast('rocket-extra',T.rocket.power,T.rocket.r),...blast('rocket-cluster',T.cluster.power,T.cluster.r),
  e('shock-stop',{kind:'restrict',move:true,attack:true},{...foe,chance:T.stun.chance,limit:{targetCooldown:S(T.stun.cd)},duration:S(T.stun.t),stacking:{policy:'refresh',max:1}}),
  l2acid('acid-deep',AMMO_LIVE.acid[1].dps,T.acid),...corpse('acid-spread',T.spread.power,T.spread.r),
  ...corpse('shotgun-burst',killBurst.power,killBurst.r),...corpse('marksman-burst',T.round.power,T.round.r),
  ...corpse('execute-chain',T.chain.power,T.chain.r), ...burn('rocket-embers',T.ember.tick,T.ember.r,T.ember.t),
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
  ['executeMedic',['ammo:execute','special:medic'],[val('loss.contact',T.cover)],true,'기존 cureMedic의 교체: 엄호로 손실 감소, 회복·재획득 없음'],
];
const enhancement = {
  pierce:[[varRider('wall-burst')],[varRider('pierce-ricochet')]],
  burst:[[varRider('fire-seed')],[varRider('burst-pressure')]],
  rapid:[[varRider('kill-haste')],[speed(T.storm.speed),power(T.storm.power)]],
  frost:[[varRider('frost-crack')],[varRider('frost-stop')]],
  sniper:[[val('kit.charge',T.charge,{src:['hero']})],[power(T.snipe,['special'],special('sniper'))]],
  rocket:[[varRider('rocket-extra',['special'],special('rocket'))],[varRider('rocket-cluster',['special'],special('rocket'))]],
  flame:[[speed(T.flame,['special'],special('flame'))],[val('loss.contact',flameContact)]],
  shock:[[varRider('shock-one')],[varRider('shock-stop')]],
  acid:[[varRider('acid-deep')],[varRider('acid-spread')]],
  execute:[[varRider('execute-chain')],[varRider('execute-two')]],
  rifle:[[speed(T.rifle,['body'],weapon('rifle'))],[varRider('rifle-focus',['body'],weapon('rifle'))]],
  shotgun:[[power(T.shotgun,['body'],weapon('shotgun'))],[varRider('shotgun-burst',['body'],weapon('shotgun'))]],
  marksman:[[power(T.marksman,['body'],weapon('marksman'))],[varRider('marksman-burst',['body'],weapon('marksman'))]],
  medic:[[speed(T.medic,['special'],special('medic'))]], // legend belongs to the scoped recovery supply in D1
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
  ['sniper',10,{coefficient:T.sniperTwo,effects:['l2effect:direct',id('l2effect','sniper-hunt'),id('l2effect','sniper-burst')]}],
  ['rocket',5,{burst:{count:2,interval:S(0.25)}}],['rocket',10,{burst:{count:2,interval:S(0.25)},effects:['l2effect:direct',id('l2effect','rocket-embers')]}],
  ['flame',5,{delivery:{kind:'area',delay:S(0),pulses:T.sea.n,interval:S(T.sea.tick),anchor:'fixed'}}],
  ['flame',10,{damageLabels:[],delivery:{kind:'area',delay:S(0),pulses:T.follow.n,interval:S(T.follow.tick),anchor:'source'},targeting:{mode:'self'},range:M(T.follow.r),shape:{kind:'circle',radius:M(T.follow.r),maxTargets:12}}],
];
for(const [key,level] of specialPatches) bindings['spevo'+(level===5?1:2)+':'+key]=[id('l2ability','special-'+key+'-'+level)];
add('spevo1:medic',[val('loss.reduce',T.quarantine,{causes:['toxin','fog']})]);
// Medic second evolution and legendary recovery bind in D1 (scoped supply).
export const battle=mods;

// 화면 글(무한모드 카드 · 일시정지). 이어지는 효과는 맞은 적 자신을 빼고 주변만 친다(l2/engine.js followUp exclude).
// 강화는 모두 한 단계뿐이다: 같은 강화를 또 뽑아도 수치가 오르지 않는다(maxLv 1).
const around=(p,r)=>`주변 ${Math.round(r*10)/10}m 다른 적에게 공격력 ${pct(p)} 피해 (최대 ${NEAR_MAX}마리)`;
const ignite=x=>`주변 ${x.r}m 다른 적에게 공격력 ${pct(x.hit)} 피해, ${x.t}초간 0.5초마다 ${pct(x.tick)} (최대 ${NEAR_MAX}마리)`;
const stopText=x=>`본대가 맞힌 적이 ${pct(x.chance)} 확률로 ${x.t}초 멈춤 (보스 제외, 같은 적은 ${x.cd}초마다)`;
export const descriptions = {
  'enh:pierce.rare': `벽·장애물에 본대 피해 +${pct(T.wall)}`,
  'enh:pierce.legend': `본대가 처치하면 ${around(T.ricochet.power,T.ricochet.r)}`,
  'enh:burst.rare': `본대가 맞힌 적 ${ignite(T.seed)}`,
  'enh:burst.legend': `본대가 맞힌 적 ${around(T.pressure.power,T.pressure.r)}`,
  'enh:rapid.rare': `본대가 처치하면 ${T.haste.t}초간 공격 속도 +${pct(T.haste.speed-1)}`,
  'enh:rapid.legend': `본대 공격 속도 +${pct(T.storm.speed-1)}, 공격력 +${pct(T.storm.power-1)}`,
  'enh:frost.rare': `빙결된 적·보스에게 본대 피해 +${pct(T.crack)}`,
  'enh:frost.legend': stopText(T.freeze),
  'enh:sniper.rare': `대장 스킬 충전 속도 +${pct(T.charge-1)}`,
  'enh:sniper.legend': `저격수 공격력 +${pct(T.snipe-1)}`,
  'enh:rocket.rare': `로켓이 맞힌 적 ${around(T.rocket.power,T.rocket.r)}`,
  'enh:rocket.legend': `로켓이 맞힌 적 ${around(T.cluster.power,T.cluster.r)}`,
  'enh:flame.rare': `화염병 공격 속도 +${pct(T.flame-1)}`,
  'enh:flame.legend': `충돌 손실 −${pct(flameContact)} (불 지대 밖에서도)`,
  'enh:shock.rare': `본대가 맞힌 적의 ${AMMO_LIVE.shock[1].r}m 안 다른 적 1마리에게 공격력 ${pct(AMMO_LIVE.shock[1].share)} 피해`,
  'enh:shock.legend': stopText(T.stun),
  'enh:acid.rare': `부식이 ${T.acid}초간 이어짐`,
  'enh:acid.legend': `본대가 처치하면 ${around(T.spread.power,T.spread.r)}`,
  'enh:execute.rare': `본대가 처치하면 ${around(T.chain.power,T.chain.r)}`,
  'enh:execute.legend': `본대가 처치하면 ${around(T.cull.power,T.cull.r)}`,
  'enh:rifle.rare': `기관단총 공격 속도 +${pct(T.rifle-1)}`,
  'enh:rifle.legend': `기관단총이 보스·거구에게 주는 피해 +${pct(focusPower)}`,
  'enh:shotgun.rare': `산탄총 공격력 +${pct(T.shotgun-1)}`,
  'enh:shotgun.legend': `산탄총으로 처치하면 ${around(killBurst.power,killBurst.r)}`,
  'enh:marksman.rare': `소총 공격력 +${pct(T.marksman-1)}`,
  'enh:marksman.legend': `소총으로 처치하면 ${around(T.round.power,T.round.r)}`,
  'enh:medic.rare': `의무병 회복 속도 +${pct(T.medic-1)}`,
  'spevo1:sniper': `저격수가 보스·독침 좀비와 거구·방패 등 강한 적에게 주는 피해 +${pct(huntPower)}`,
  'spevo1:flame': `불 지대가 ${T.sea.n*T.sea.tick}초 동안 타오름 (기본 2.5초)`,
  'spevo2:flame': `불 지대(반경 ${T.follow.r}m)가 화염병을 따라다님`,
  'spevo1:medic': `오염 웅덩이에 잃는 병력 −${pct(T.quarantine)}`,
  'spevo2:sniper': `저격 위력 +${pct(T.sniperTwo/3-1)}, 처치하면 ${around(sniperBurst.power,sniperBurst.r)}`,
  'spevo2:rocket': `로켓이 맞힌 적 ${ignite(T.ember)}`,
  'combo:frostMedic': `의무병 회복량 +${pct(frostHeal-1)}`,
  'combo:acidSniper': `부식된 적·보스에게 저격수 피해 +${pct(acidPower)}`,
  'combo:burstFlame': `화염병이 처치하면 ${around(killBurst.power,killBurst.r)}`,
  'combo:pierceSniper': `저격에 맞은 적의 ${sniperNext.r}m 안 다른 적 1마리에게 공격력 ${pct(sniperNext.power)} 피해`,
  'combo:shockRocket': `로켓이 맞힌 적의 ${AMMO_LIVE.shock[1].r}m 안 다른 적 1마리에게 공격력 ${pct(AMMO_LIVE.shock[1].share)} 피해`,
  'combo:executeMedic': `의무병 엄호로 충돌 손실 −${pct(T.cover)}`,
};
