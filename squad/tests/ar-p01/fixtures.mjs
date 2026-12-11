import { productIdentity } from '../../assets/persistence/envelope.js';
import { compileCatalog } from '../../assets/catalog/compile.js';
export const catalog = compileCatalog({schemaVersion: 1, rulesVersion: 7, profile: 'product', definitions: []}, {schemas: {}});
export const identity = await productIdentity(catalog, { definitions: [], registryRevision: 1 });
export const battle = { kind:'battle', runId:'run-001', source:'endless', payload:{ tick:12 }, rng:{ sim:{rs:123}, rewards:{rs:456} } };
export const pending = { kind:'pending-settlement', runId:battle.runId, source:battle.source, cmdId:'finish-001', payload:{ rewards:[10] }, rng:battle.rng };
export const settlement = { runId:battle.runId, source:battle.source, cmdId:pending.cmdId, game:{coins:10} };
