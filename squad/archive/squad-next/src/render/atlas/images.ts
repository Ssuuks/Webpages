// Image cache for approved registry renditions (DIP-09 §4 "image" rows). Decoding happens in the
// browser; a slot whose image is still loading or failed to decode is drawn with the builtin neutral
// shape, so a missing file never blocks the battle (load-budget rule: fallback, no flow stop).
// The loader is injected so Node tests (no DOM) can run the renderer without images.

export type LoadedImage = Readonly<{ source: CanvasImageSource; width: number; height: number }>;
export type ImageState = Readonly<{ kind: "loading" }> | Readonly<{ kind: "ready"; image: LoadedImage }> | Readonly<{ kind: "failed" }>;
export type ImageLoader = (url: string) => Promise<LoadedImage>;

export interface ImageCache {
  /** current state; first call starts the load */
  get(url: string): ImageState;
  /** resolves when the url is ready or failed (preload); never rejects */
  load(url: string): Promise<boolean>;
}

/** Browser loader: <img> relative to the document base (vite base "./"). */
export function domImageLoader(doc: Document): ImageLoader {
  return (url) => new Promise((resolve, reject) => {
    const img = doc.createElement("img");
    img.decoding = "async";
    img.onload = () => resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error(`image ${url}`));
    img.src = new URL(url, doc.baseURI).href;
  });
}

export function createImageCache(loader: ImageLoader | null): ImageCache {
  const states = new Map<string, ImageState>();
  const pending = new Map<string, Promise<boolean>>();
  const load = (url: string): Promise<boolean> => {
    const known = pending.get(url);
    if (known) return known;
    if (loader === null) { states.set(url, { kind: "failed" }); return Promise.resolve(false); }
    states.set(url, { kind: "loading" });
    const p = loader(url).then(
      image => { states.set(url, { kind: "ready", image }); return true; },
      () => { states.set(url, { kind: "failed" }); return false; },
    );
    pending.set(url, p);
    return p;
  };
  return {
    get(url) { const s = states.get(url); if (s) return s; void load(url); return states.get(url) ?? { kind: "loading" }; },
    load,
  };
}
