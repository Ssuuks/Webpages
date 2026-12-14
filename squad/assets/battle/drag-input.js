// Pointer drag input: retain unconsumed relative motion until the next battle tick.
export function createDragInput() {
  const points = new Map();
  let active = null, pending = 0;
  function move(id, x) {
    if (!points.has(id) || !Number.isFinite(x)) return null;
    const old = points.get(id);
    points.set(id, x);
    if (id !== active) return null;
    pending += x - old;
    return pending;
  }
  return {
    down(id, x) { if (Number.isFinite(x)) { points.set(id, x); active = id; } },
    move,
    up(id, x) {
      // pointerup may include the last movement even without a pointermove.
      move(id, x);
      points.delete(id);
      if (active === id) {
        active = null;
        for (const other of points.keys()) active = other;
      }
    },
    get held() { return active !== null; },
    take() {
      if (active === null && pending === 0) return null;
      const dx = pending;
      pending = 0;
      return dx;
    },
    discard() { pending = 0; },
    clear() { points.clear(); active = null; pending = 0; },
  };
}
