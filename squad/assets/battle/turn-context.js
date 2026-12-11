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
