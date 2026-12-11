// AssetPort (DIP-09 §4, ports.ts). `resolve` is the pure registry resolution (content/assets.ts
// resolveAsset over catalog.assets), injected by the composition root because platform/ may not import
// content/. `preload` decodes image renditions ahead of a scene or stage; a failed decode is reported
// as ok:false and the caller draws the fallback — it never rejects the flow.
import type { AssetPort, ResolvedAsset } from "../contracts/ports.ts";

export type Decode = (url: string) => Promise<void>;

/** Browser decode: <img>.decode() relative to the document base (vite base "./"). */
export function domDecode(doc: Document): Decode {
  return async (url) => {
    const img = doc.createElement("img");
    img.src = new URL(url, doc.baseURI).href;
    await img.decode();
  };
}

export function createAssetPort(resolve: (slotId: string | null) => ResolvedAsset, decode: Decode | null): AssetPort {
  const decoded = new Map<string, Promise<boolean>>();
  const once = (url: string): Promise<boolean> => {
    let p = decoded.get(url);
    if (!p) {
      p = decode === null ? Promise.resolve(false) : decode(url).then(() => true, () => false);
      decoded.set(url, p);
    }
    return p;
  };
  return {
    resolve,
    async preload(ids) {
      return Promise.all(ids.map(async id => {
        const r = resolve(id);
        if (r.kind !== "image") return { id, ok: r.kind !== "absent" };   // builtin/omit need no file
        return { id, ok: await once(r.url) };
      }));
    },
  };
}
