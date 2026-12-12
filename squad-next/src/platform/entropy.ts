// DIP-02 §1: the single entropy draw of a new game (EntropyPort). The ONLY non-determinism in state.
import type { EntropyPort } from "../contracts/ports.ts";

export function createEntropy(): EntropyPort {
  return {
    newSaveSeed(): number {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] ?? 0;
    },
  };
}
