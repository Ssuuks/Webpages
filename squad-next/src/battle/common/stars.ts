/** U05-stars — stage stars (DIP-02 §4.3; legacy squad/assets/core.js @ 750602fb starGoals L7437 / starsFor L7443).
 * The runner session computes stars into its result; settlement never recomputes them.
 * Thresholds come from the stage (par) and its star rule (twoFrac/threeFrac) — data, not code.
 */
export type StarThresholds = Readonly<{ two: number; three: number }>;

export function starThresholds(par: number, twoFrac: number, threeFrac: number): StarThresholds {
  if (!Number.isSafeInteger(par) || par < 1) throw new RangeError("par");
  if (!(twoFrac >= 0 && twoFrac <= threeFrac && threeFrac <= 1)) throw new RangeError("star fractions");
  return { two: Math.max(2, Math.round(par * twoFrac)), three: Math.max(3, Math.round(par * threeFrac)) };
}
/** win: remaining ≥ three → 3, ≥ two → 2, else 1; loss / aborted → 0. */
export function starsFor(outcome: "win" | "loss" | "aborted", remaining: number, par: number, twoFrac: number, threeFrac: number): 0 | 1 | 2 | 3 {
  if (!Number.isSafeInteger(remaining) || remaining < 0) throw new RangeError("remaining troops");
  const g = starThresholds(par, twoFrac, threeFrac);
  if (outcome !== "win") return 0;
  return remaining >= g.three ? 3 : remaining >= g.two ? 2 : 1;
}
