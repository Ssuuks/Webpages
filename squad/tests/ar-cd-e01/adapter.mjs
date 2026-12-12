// CD-E01 TEST-ONLY port adapter fixture. NOT product: it shows how an external squad owner consumes L2 'port'
// events (aggregate troop count N, troop recovery, special-unit death proportional to the squad's loss) without
// any troop/special entity or HP inside L2. Every number (troopHp, K, cap, D(N)) is an arbitrary fixture value;
// the real policy (B02/B05/M/G) is decided at product integration.
import { createRng, chance } from '../../assets/kernel/rng.js';

export function createSquadAdapter({ id, N, cap, troopHp, specials, K, seed, dOf }) {
  const st = { N, cap, rs: createRng(seed).rs, specials: specials.map(label => ({ label, alive: true })) };
  return {
    /** Consume drained L2 events once, in order. Returns the attack value to feed back with session.setBase. */
    apply(events) {
      for (const ev of events) {
        if (ev.type !== 'port' || ev.tgt !== id) continue;
        if (ev.mode === 'damage') {
          const before = st.N, loss = Math.min(before, ev.amount / troopHp);
          st.N = before - loss;
          // each special independently: p = clamp(K * L / N_before); seeded adapter RNG, fixed special order
          for (const sp of st.specials) {
            if (!sp.alive || before <= 0) continue;
            const p = Math.min(1, Math.max(0, (K * loss) / before));
            if (p >= 1 || (p > 0 && chance(st, p))) sp.alive = false;
          }
        } else st.N = Math.min(st.cap, st.N + ev.amount / troopHp); // troop recovery (heal request), capped
      }
      return { attack: dOf(st.N) };
    },
    get N() { return st.N; },
    get specials() { return st.specials.map(s => ({ ...s })); },
    snapshot() { return structuredClone(st); },
  };
}
