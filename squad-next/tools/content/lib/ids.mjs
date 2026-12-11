// U03-ids — DIP-01 §4-8. Version = catalogId: hash of the whole catalog (catalogId blanked) together with
// ENGINE_RULES_VERSION. Any change (one line of dialogue, one number, one engine constant) is a new id.
import { canonicalJson, stateHash } from "../../../src/contracts/determinism.ts";

/** catalog: the parsed catalog (any catalogId); engineRulesVersion: positive integer */
export function computeCatalogId(catalog, engineRulesVersion) {
  if (!Number.isSafeInteger(engineRulesVersion) || engineRulesVersion < 1) throw new TypeError("engineRulesVersion must be a positive integer");
  return "c-" + stateHash({ engine: engineRulesVersion, catalog: { ...catalog, catalogId: "" } });
}
/** files: [{path, sha256}] in sources.json order */
export function computeSourceDigest(files) {
  return stateHash(files.map(f => ({ path: f.path, sha256: f.sha256 })));
}
export { canonicalJson };
