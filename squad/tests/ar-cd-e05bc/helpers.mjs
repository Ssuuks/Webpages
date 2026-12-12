// CD-E05-B/C shared test helpers (no tests here).
import { createBattle, restoreBattle } from '../../assets/battle/runtime.js';
import { contentOf, configOf } from './content.mjs';

export const C = await contentOf();
export const battle = (o = {}, ports) => createBattle({ config: configOf(o), content: o.content ?? C, ports });
export const restore = (cp, content = C) => restoreBattle({ checkpoint: cp, content });
export const kinds = (cues, k) => cues.filter(c => c.kind === k);
export function run(bt, n, input, each) {
  const out = [];
  for (let i = 0; i < n && !bt.result(); i++) { bt.step(typeof input === 'function' ? input(i) : input); const cs = bt.cues(); out.push(...cs); each?.(cs, i); }
  return out;
}
export const foeRec = (bt, def) => bt.state().foes.active.filter(f => f.def === def);
export const ent = (bt, l2) => bt.l2view().entity(l2);
export const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
