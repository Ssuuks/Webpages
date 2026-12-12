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
