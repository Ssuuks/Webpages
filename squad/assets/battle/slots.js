// B01 named synchronous extension points. No implicit sorting or combined rounding.
export const SLOT_KIND=Object.freeze({
 'move.lateralScale':'scalar','terrain.forkPeek':'query','terrain.crossing':'decision','advance.front':'decision',
 'arena.entry':'action','gate.gainBonus':'scalar','enemy.contactCounter':'decision','enemy.contactCost':'scalar','enemy.contactCost.earlyAction':'action','enemy.contactCost.final':'scalar',
 'enemy.contactPreLoss.medic':'decision','enemy.contactPreLoss.facility':'scalar','enemy.contactPreLoss.facilityAction':'action','enemy.contactPostLoss.shatter':'action',
 'enemy.contactPostLoss.medic':'action','damage.hit':'scalar','projectile.impact':'action','hazard.hit':'action',
 'skill.cast':'action','special.update':'action','boss.bonusCap':'scalar','boss.pattern':'action',
 'boss.entryCharge':'scalar','facility.step':'action'
});
export function createModifierSlots(registrations=[]){
 const groups=Object.create(null);
 for(const {slot,ordinal,owner,apply} of registrations){
  if(!Object.hasOwn(SLOT_KIND,slot)||!Number.isSafeInteger(ordinal)||ordinal<0||typeof owner!=='string'||!owner||typeof apply!=='function')throw new TypeError('invalid slot registration: '+slot);
  const group=groups[slot]??(groups[slot]=[]);
  if(group.length&&group.at(-1).ordinal>=ordinal)throw new RangeError('slot ordinal must increase: '+slot);
  group.push(Object.freeze({ordinal,owner,apply}));
 }
 for(const group of Object.values(groups))Object.freeze(group);
 return Object.freeze({run(slot,value,context,trace){
  if(!Object.hasOwn(SLOT_KIND,slot))throw new RangeError('unknown slot: '+slot);
  for(const entry of groups[slot]??[]){
   const before=value,result=entry.apply(value,context);
   if(SLOT_KIND[slot]!=='action')value=result;
   if(trace)trace({slot,ordinal:entry.ordinal,owner:entry.owner,before,after:value});
  }
  return value;
 }});
}
// Exact ordering: counter, bite, base cost, bomb/cart, modifiers, medic snapshot,
// facility, loss, late shatter, heal using post-facility cost. Never combine rounds.
export function resolveContact(context,ports,slots,trace){
 if(slots.run('enemy.contactCounter',false,context,trace))return;
 ports.bite(context);
 let cost=ports.baseCost(context);
 cost=ports.bomb(context,cost);ports.cart(context);
 cost=slots.run('enemy.contactCost',cost,context,trace);
 slots.run('enemy.contactCost.earlyAction',undefined,context,trace);
 cost=slots.run('enemy.contactCost.final',cost,context,trace);
 const medic=slots.run('enemy.contactPreLoss.medic',false,context,trace);
 cost=slots.run('enemy.contactPreLoss.facility',cost,context,trace);
 slots.run('enemy.contactPreLoss.facilityAction',undefined,{...context,cost},trace);
 if(cost>0)ports.lose(context,cost);
 const after={...context,cost,medic};
 slots.run('enemy.contactPostLoss.shatter',undefined,after,trace);
 slots.run('enemy.contactPostLoss.medic',undefined,after,trace);
}
