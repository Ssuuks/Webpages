// Runtime catalog load (DIP-01 §5). Pure: main fetches the JSON and injects the build flag.
import { parseCatalog, type Catalog } from "../contracts/catalog.ts";

export type LoadOptions = Readonly<{
  /** true in a release build (main injects it): a dev-profile catalog (provisional data) is refused */
  release: boolean;
  /** when given, the parsed catalog must carry exactly this id */
  catalogId?: string;
}>;

/** Throws on any defect; the caller shows the data-error screen and never touches storage (00 §7). */
export function loadCatalog(json: unknown, opts: LoadOptions): Catalog {
  const c = parseCatalog(json);
  if (opts.release && c.profile !== "release") throw new Error(`catalog profile "${c.profile}" in a release build`);
  if (opts.catalogId !== undefined && c.catalogId !== opts.catalogId) throw new Error(`catalogId ${c.catalogId} ≠ expected ${opts.catalogId}`);
  return c;
}
