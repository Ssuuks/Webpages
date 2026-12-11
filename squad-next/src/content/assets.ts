// Slot resolution (DIP-01 §5, ports.ts ResolvedAsset). Pure; parseCatalog guarantees alias targets
// exist, are display-compatible and never cycle.
import type { AssetDef, Catalog } from "../contracts/catalog.ts";
import type { ResolvedAsset } from "../contracts/ports.ts";

type Slot = Catalog["assets"][number];

export function assetIndex(catalog: Catalog): ReadonlyMap<string, Slot> {
  return new Map(catalog.assets.map(a => [a.id, a]));
}

/** url is relative to the document base (the app is served from a sub-path, vite base "./"). */
export function resolveAsset(index: ReadonlyMap<string, Slot>, slotId: string | null): ResolvedAsset {
  if (slotId === null) return { kind: "absent", slotId };
  let def = index.get(slotId);
  if (!def) return { kind: "absent", slotId };
  const via: string[] = [];
  while (def.use.kind === "alias") {
    via.push(def.id);
    const next = index.get(def.use.key);
    if (!next || via.includes(next.id)) return { kind: "absent", slotId };
    def = next;
  }
  const u = def.use;
  switch (u.kind) {
    case "asset": return { kind: "image", slotId, def: def as AssetDef, url: u.file.uri, via };
    case "omit": return { kind: "omit", slotId, via };
    case "portrait_text": case "silhouette": case "neutral": return { kind: "builtin", slotId, present: u.kind, via };
  }
}
