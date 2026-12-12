// One synchronous call chain per battle, outside the serializable checkpoint.
const contexts = new WeakMap();

export function turnContext(state) {
  let context = contexts.get(state);
  if (!context) {
    context = { noFx: 0, fxChainN: 0, hornSafe: false };
    contexts.set(state, context);
  }
  return context;
}

// Pass only declared facts at each call site. The registry stays out of saves.
export function runBattleSlot(state, name, value, facts) {
  const context=contexts.get(state);
  return context?.slots && (context.slots.has?.(name) ?? true) ? context.slots.run(name,value,facts,context.slotTrace) : value;
}

// Action slots: providers receive frozen facts plus the owner's bounded commands,
// which expire when the slot returns. Returns false (nothing run) when unregistered.
export function hasBattleSlot(state, name) {
  const context=contexts.get(state);
  return !!context?.slots && (context.slots.has?.(name) ?? true);
}
export function runActionSlot(state, name, facts, commands) {
  if(!hasBattleSlot(state,name))return false;
  let active=true;
  const bound=Object.freeze(Object.fromEntries(Object.entries(commands).map(([key,command])=>[key,(...args)=>{
    if(!active)throw new Error(`expired ${name.replace('.',' ')} command`);
    return command(...args);
  }])));
  const context=contexts.get(state);
  try {context.slots.run(name,undefined,Object.freeze({...facts,commands:bound}),context.slotTrace);} finally {active=false;}
  return true;
}
// Validated command amounts: finite and nonnegative (integers where counts are meant).
export function commandAmount(value, what, integer=false) {
  if(!Number.isFinite(value)||value<0||(integer&&!Number.isSafeInteger(value)))throw new TypeError('invalid '+what);
  return value;
}
