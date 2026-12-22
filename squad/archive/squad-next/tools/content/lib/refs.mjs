// DIP-01 §4-4e: catalog references to asset slots. In the registry → kept. HOLD / unregistered / later
// slice → dev: replaced by null (or dropped from lists) and reported; release: compile failure.
const SLOT_KEYS = new Set(["backgroundId", "spriteId", "iconId", "portraitId", "assetId"]);

export function resolveSlotRefs(sections, { registry, bySlot, scopeOk }) {
  const found = [];
  const state = (slot) => {
    const d = bySlot.get(slot);
    if (!d) return "unregistered";
    if (!scopeOk(d.scope)) return "later-scope";
    return "hold";
  };
  const walk = (v, path) => {
    if (Array.isArray(v)) {
      for (let i = v.length - 1; i >= 0; i--) {
        const x = v[i];
        // spriteByTier rows have a non-null spriteId: drop the row instead of nulling
        if (x && typeof x === "object" && "tierId" in x && typeof x.spriteId === "string" && !registry.has(x.spriteId)) {
          found.push({ where: `${path}.${i}.spriteId`, slot: x.spriteId, state: state(x.spriteId), action: "row dropped" });
          v.splice(i, 1);
        } else walk(x, `${path}.${i}`);
      }
      return;
    }
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      const at = `${path}.${k}`;
      if ((SLOT_KEYS.has(k) || (k === "assetKey" && path.startsWith("audioCues."))) && typeof x === "string") {
        if (!registry.has(x)) { found.push({ where: at, slot: x, state: state(x), action: "null" }); v[k] = null; }
      } else if (k === "unlocksCgIds" && Array.isArray(x)) {
        for (let i = x.length - 1; i >= 0; i--) if (!registry.has(x[i])) {
          found.push({ where: `${at}.${i}`, slot: x[i], state: state(x[i]), action: "removed" });
          x.splice(i, 1);
        }
      } else walk(x, at);
    }
  };
  for (const [name, value] of Object.entries(sections)) if (name !== "assets") walk(value, name);
  return found.reverse();
}
