// E06 D1. Only battle-executable contributions are registered here. Generation, eligibility,
// permanent balances/costs and settlement remain external; see CD-E06-D1-RESULT.md.
import {frozenTarget} from './battle-variants.js';
import {RECOVERY_TUNING as RT} from './combat-tuning.js';
const lv = f => Array.from({length:10}, (_, i) => f(i+1));
const attack = (kind,value,src=['body']) => ({kind,value,src});
const def = (product, effects, opts={}) => ({
  namespace:'bmod', id:'bmod:growth-' + product.replace(':','-'),
  source:'CD-E03-CONTENT-INVENTORY#' + product,
  data:{label:product,maxLv:Math.max(...effects.map(x=>x.value?.length??1)),effects,...opts},
});
const one = (kind,value,extra={}) => ({kind,value:[value],...extra});
const boots={normal:1.25,pad:1.5};
const resonance={power:.30,radius:1.5,chance:.12,cooldown:.6};
const powder={power:.50,radius:2};
const cryoPower=.30, armorPower=.35;
const pct=n=>Math.round(n*100)+'%';
const S=value=>({value,unit:'Sec'});
const M=value=>({value,unit:'M'});
const allies=['body','special'];
const rider=(key,src=allies)=>({kind:'attack.rider',ids:['l2effect:growth-'+key],src});
const effect=(key,op,extra={})=>({namespace:'l2effect',id:'l2effect:growth-'+key,
  source:'CD-E06-T-RESULT §C',data:{trigger:'hit',to:'target',op,...extra}});
const blast=(key,coefficient,radius)=>({namespace:'l2ability',id:'l2ability:growth-'+key,
  source:'CD-E06-T-RESULT §C',data:{attackType:'l2attack:heavy',coefficient,period:S(1),range:M(radius),
    targeting:{mode:'self'},filter:'hostile',targetLabels:['foe','boss','prop'],
    shape:{kind:'circle',radius:M(radius),maxTargets:8},delivery:{kind:'instant'},
    volley:{count:1,spreadDeg:0},burst:{count:1,interval:S(0)},effects:['l2effect:direct']}});
const bonus=factor=>({kind:'hp',mode:'damage',basis:'unit',factor});
const cast=key=>({kind:'cast',ability:'l2ability:growth-'+key+'-pulse'});
export const l2=[
  blast('resonator-pulse',resonance.power,resonance.radius),
  effect('resonator',cast('resonator'),{hitTarget:{labels:['foe','boss']},chance:resonance.chance,
    limit:{perActivation:1,targetCooldown:S(resonance.cooldown)}}),
  effect('cryo',bonus(cryoPower),{hitTarget:{labels:['foe','boss']},when:frozenTarget()}),
  blast('powder-pulse',powder.power,powder.radius),
  effect('powder',cast('powder'),{trigger:'kill',hitTarget:{labels:['prop'],definitionIds:['bprop:wall','bprop:door']}}),
  effect('ap',bonus(armorPower),{hitTarget:{any:[{labels:['foe','boss'],defenses:['shield']},{labels:['prop'],definitionIds:['bprop:door']}]}}),
];
// Order by modifier ID preserves wipe priority: medic revival, supply, then non-wipe transfusion.
// Ratios/thresholds are provisional CD-BAL values, not engine constants.
const recovery=[
  ['spevo2:medic','segment',one('loss.revive',RT.medic,{basis:'segmentFloor',below:0}),'bmod:growth-recovery-1-medic'],
  ['supply:revive','run',one('loss.revive',RT.supply,{basis:'segmentFloor',below:0}),'bmod:growth-recovery-2-supply'],
  ['enh:medic.legend','segment',one('loss.revive',RT.transfusion,{basis:'segmentStart',method:'deficit',threshold:{basis:'segmentStart',ratio:RT.transfusionThreshold,comparison:'lt'},minTroops:1,allowReinforcement:false}),'bmod:growth-recovery-3-transfusion'],
];
export const scopedGrants=Object.freeze(Object.fromEntries([
  ...recovery.map(([id,scope,,mod])=>[id,Object.freeze({scope,mod})]),
  ['relic:guard',Object.freeze({scope:'segment',mod:'bmod:growth-relic-guard'})],
]));
const recoveryMods=recovery.map(([id,,effect,mod])=>({...def(id,[effect],{uses:1}),id:mod}));
const hazards = ['saw','fire','rock','mine'];
const rows = [
  ['relic:boots',[one('move.mul',boots.normal,{terrain:'offPad'}),one('move.mul',boots.pad,{terrain:'pad'})]],
  ...['resonator','cryo','powder','ap'].map(key=>['relic:'+key,[rider(key,key==='ap'?['body']:allies)]]),
  ['relic:guard',[one('death.guard',1,{threat:'heavy'})],{uses:3}],
  ['mutation:rush',[{kind:'foe.move',value:[1.3,1.5]}]],
  ['upgrade:fire',[attack('attack.mul',lv(n=>1+0.05*n))]],
  ['final:fire',[attack('attack.mul',lv(n=>1.02**n))]],
  ['final:start',[{kind:'loss.reduce',value:lv(n=>1-1/(1+0.03*n))}]],
  ['lab:crate',[one('gain.mul',1.2,{causes:['crate']})]],
  ['lab:trap',[one('loss.reduce',0.2,{causes:hazards})]],
  ['equipment:sandbag',[one('loss.reduce',0.05)]],
  ['cons:ammo',[attack('attack.mul',[1.05,1.10])]],
];
// Finite guards consume a use in loss.evade. loss.reduce is not a consuming point.
const ward=['saw','spit','fire','rock','mine'].map(cause=>def('relic:ward-'+cause,
  [one('loss.evade',1,{causes:[cause]})],{uses:cause==='saw'?2:1}));
export const battle = [...rows.map(([id, effects,opts])=>def(id,effects,opts)),...ward,...recoveryMods];
export const bindings = {
  ...Object.fromEntries(rows.map(([id],i)=>[id,[battle[i].id]])),
  ...Object.fromEntries(recovery.map(([id,,,mod])=>[id,[mod]])),
  'relic:ward':ward.map(x=>x.id),
  'guardclass:sniper':['bspecial:sniper'],
  'guardclass:heavy':['bspecial:rocket'],
  'guardclass:engineer':['bfacility:barricade'],
  'guardclass:medic':['bspecial:medic'],
};

// Future E07 presentation reads these, not the legacy roster descriptions.
export const descriptions = {
  'relic:boots': `좌우 이동 속도 +${pct(boots.normal-1)}. 가속 발판 위에서는 대신 +${pct(boots.pad-1)}.`,
  'relic:guard': '구간당 3회, 중피해로 인한 특수병 사망을 막습니다.',
  'relic:resonator': `본대·공격 특수병이 적이나 보스를 맞히면 ${pct(resonance.chance)} 확률로 주변에 공격력 ${pct(resonance.power)} 피해. 공격당 발동 판정 1회, 같은 표적 재발동 간격 ${resonance.cooldown}초.`,
  'relic:cryo': `본대·공격 특수병이 빙결 상태의 적이나 보스에 적중하면 해당 공격 피해 ${pct(cryoPower)} 추가.`,
  'relic:powder': `본대·공격 특수병이 벽이나 장갑문을 파괴하면 주변에 공격력 ${pct(powder.power)} 피해.`,
  'relic:ap': `본대가 방패형 적·보스 또는 장갑문에 적중하면 해당 공격 피해 ${pct(armorPower)} 추가. 기존 상성은 유지됩니다.`,
  'spevo2:medic': `구간당 1회, 전투 손실로 전멸 시 구간 바닥선의 ${pct(RT.medic)}까지 회복합니다(첫 구간은 시작 병력 기준).`,
  'supply:revive': `출격당 1회, 전투 손실로 전멸 시 구간 바닥선의 ${pct(RT.supply)}까지 회복합니다(첫 구간은 시작 병력 기준).`,
  'enh:medic.legend': `구간당 1회, 전투 손실 후 병력이 구간 시작의 ${pct(RT.transfusionThreshold)} 미만이고 1명 이상이면 부족분의 ${pct(RT.transfusion)}를 회복합니다(회복 명부 한도).`,
};
