// E06 D1. Only battle-executable contributions are registered here. Generation, eligibility,
// permanent balances/costs and settlement remain external; see CD-E06-D1-RESULT.md.
const lv = f => Array.from({length:10}, (_, i) => f(i+1));
const attack = (kind,value,src=['body']) => ({kind,value,src});
const def = (product, effects, opts={}) => ({
  namespace:'bmod', id:'bmod:growth-' + product.replace(':','-'),
  source:'CD-E03-CONTENT-INVENTORY#' + product,
  data:{label:product,maxLv:Math.max(...effects.map(x=>x.value?.length??1)),effects,...opts},
});
const one = (kind,value,extra={}) => ({kind,value:[value],...extra});
const hazards = ['saw','fire','rock','mine'];
const rows = [
  ['relic:boots',[one('move.mul',1.25)]],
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
export const l2 = [];
export const battle = [...rows.map(([id, effects,opts])=>def(id,effects,opts)),...ward];
export const bindings = {
  ...Object.fromEntries(rows.map(([id],i)=>[id,[battle[i].id]])),
  'relic:ward':ward.map(x=>x.id),
  'guardclass:sniper':['bspecial:sniper'],
  'guardclass:heavy':['bspecial:rocket'],
  'guardclass:engineer':['bfacility:barricade'],
  'guardclass:medic':['bspecial:medic'],
};
