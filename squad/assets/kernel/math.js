// Preserve comparison order (including NaN and signed zero). These are arithmetic primitives, not domain validation.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function overlap(a0, a1, b0, b1) { return Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)); }
