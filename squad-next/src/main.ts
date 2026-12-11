// Composition root (00 §2, §5.1). V0-01: catalog load only → data-error or "준비 중" screen.
// Later cards add, in this order: ports = createPlatform() → app = createApplication(ports, catalog)
// → app.start() → ui.mount(app). A catalog failure blocks start and never touches storage (00 §7).
import type { Catalog } from "./contracts/catalog.ts";
import { loadCatalog } from "./content/load.ts";

/** Injected by vite (vite.config.ts define): true only for a release build (SQUAD_NEXT_RELEASE=1). */
declare const __SQUAD_RELEASE__: boolean;

type Screen = "loading" | "data-error" | "ready";

function show(root: HTMLElement, screen: Screen, title: string, detail?: string): void {
  root.dataset.boot = screen;
  root.replaceChildren();
  const box = document.createElement("div");
  const h = document.createElement("p");
  h.textContent = title;
  box.append(h);
  if (detail !== undefined) {
    const pre = document.createElement("pre");
    pre.textContent = detail;
    box.append(pre);
  }
  root.append(box);
}

async function fetchCatalog(): Promise<Catalog> {
  const url = new URL("catalog.json", document.baseURI);
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`catalog.json: HTTP ${res.status}`);
  // Static hosts may answer a missing file with an HTML fallback page (200): treat it as missing.
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error(`catalog.json: not found (content-type ${type || "none"})`);
  let raw: unknown;
  try { raw = await res.json(); } catch (e) { throw new Error(`catalog.json: invalid JSON (${String(e)})`); }
  try { return loadCatalog(raw, { release: __SQUAD_RELEASE__ }); } catch (e) { throw new Error(`catalog.json: ${e instanceof Error ? e.message : String(e)}`); }
}

async function main(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) throw new Error("#app missing");
  show(root, "loading", "불러오는 중…");
  let catalog: Catalog;
  try {
    catalog = await fetchCatalog();
  } catch (e) {
    show(root, "data-error", "게임 데이터를 불러오지 못했습니다.", e instanceof Error ? e.message : String(e));
    return;
  }
  root.dataset.catalogId = catalog.catalogId;
  show(root, "ready", "준비 중");
}

void main();
