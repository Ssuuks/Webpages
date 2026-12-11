// DIP-10 §2 determinism harness: drive a session with a bot until it ends (or maxTicks + 1 steps).
// Test-only. Returns the result, every input given and the snapshot hash every 300 ticks.
export const HASH_EVERY = 300;

export function runBot(factory, config, catalog, bot, { hooks = {} } = {}) {
  const session = factory.create(config, catalog);
  return drive(session, bot, { hooks, limit: config.maxTicks + 1 });
}

/** Continue an existing session with a bot (used by restore tests). */
export function drive(session, bot, { hooks = {}, limit = session.config.maxTicks + 1 } = {}) {
  const inputs = [], hashes = [];
  for (let n = 0; n < limit && session.result() === null; n++) {
    const p = session.project();
    const input = bot(p, p.tick + 1);
    inputs.push(input);
    hooks.before?.(session, input);
    session.step(input);
    hooks.after?.(session, input);
    const t = session.project().tick;
    if (t % HASH_EVERY === 0) hashes.push([t, session.snapshot().hash]);
  }
  return { session, result: session.result(), inputs, hashes };
}

/** Replay a recorded input list exactly. */
export function replay(factory, config, catalog, inputs) {
  const session = factory.create(config, catalog);
  for (const i of inputs) session.step(i);
  return session;
}

/** Fake FrameClock loop (V09): feed the same tick inputs grouped `perFrame` ticks per animation frame. */
export function replayFramed(factory, config, catalog, inputs, perFrame) {
  const session = factory.create(config, catalog);
  for (let i = 0; i < inputs.length; i += perFrame) {
    for (const input of inputs.slice(i, i + perFrame)) session.step(input);
    session.project(); session.drainCues();   // what a renderer does once per frame
  }
  return session;
}
