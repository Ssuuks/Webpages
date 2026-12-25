// 저장본의 모양 · 검사값 · 영수증 기준을 정하고 검사한다.
import { snapshotRng } from '../kernel/rng.js';
import { hash } from '../kernel/hash.js';

export const SAVE_SCHEMA_VERSION = 2;
// A01 general command receipts: bounded replay window, separate from paid run receipts.
export const COMMAND_RECEIPT_LIMIT = 64;
export const SAVE_NAMESPACE = 'numbers-squad.ar.save.v1';
const hex = /^[0-9a-f]{64}$/;
const int = x => Number.isSafeInteger(x) && x >= 0;
/** 저장할 수 있는 보통 객체인지 본다. */
export const record = x => x !== null && typeof x === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(x));
/** 앞뒤 빈칸 없는 256자 이하의 ID인지 본다. */
export const id = x => typeof x === 'string' && x.trim() === x && x.length > 0 && x.length <= 256;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** 판 ID와 출처로 영수증 열쇠를 만든다. */
export const receiptKey = (runId, source) => JSON.stringify([runId, source]);
/** 저장 실패의 이유(code)를 담은 오류. */
export class SaveError extends Error {
  constructor(code, message = code) { super(message); this.name = 'SaveError'; this.code = code; }
}
/** 조건이 거짓이면 저장 오류를 낸다. */
export function check(ok, code = 'invalid-input', message) {
  if (!ok) throw new SaveError(code, message);
}

// Canonical JSON; reject values that would silently change on export or restore.
// Same output and the same rejections (SaveError 'invalid-input') as the reference form kept in the AR-P01 tests:
// one pass per node, values read from their own data descriptors (accessors are never invoked), no per-node arrays.
// Save data repeats a small set of property names, so their quoted form is cached (bounded; pure function of the key).
const keyJson = new Map();
const quoteKey = k => {
  let q = keyJson.get(k);
  if (q === undefined) { q = JSON.stringify(k) + ':'; if (keyJson.size < 4096) keyJson.set(k, q); }
  return q;
};
/** 같은 내용이면 늘 같은 글자가 되도록 값을 적는다(저장할 수 없는 값은 거절). */
export function canonical(value, seen = new Set()) {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'string') return JSON.stringify(value);
  if (t === 'boolean') return value ? 'true' : 'false';
  if (t === 'number') {
    check(Number.isFinite(value) && !Object.is(value, -0));
    return JSON.stringify(value);
  }
  const array = Array.isArray(value);
  check((array || record(value)) && !seen.has(value));
  seen.add(value);
  const keys = Object.keys(value);
  check(Reflect.ownKeys(value).length === keys.length + (array ? 1 : 0));
  let out;
  if (array) {
    const n = value.length;
    check(keys.length === n);
    out = '[';
    for (let i = 0; i < n; i++) {
      const d = Object.getOwnPropertyDescriptor(value, i);
      check(d !== undefined && own(d, 'value'));
      out += (i ? ',' : '') + canonical(d.value, seen);
    }
    out += ']';
  } else {
    keys.sort();
    out = '{';
    for (let i = 0; i < keys.length; i++) {
      const d = Object.getOwnPropertyDescriptor(value, keys[i]);
      check(own(d, 'value'));
      out += (i ? ',' : '') + quoteKey(keys[i]) + canonical(d.value, seen);
    }
    out += '}';
  }
  seen.delete(value);
  return out;
}
/** 저장할 수 있는 값인지 검사하며 복사한다. */
export const copy = value => JSON.parse(canonical(value));

// A damaged record can contain noncanonical JSON (undefined, holes, NaN, cycles).
// Compare the full structured-clone snapshot, not its untrusted integrity field.
// Unsupported non-record objects fail closed; valid saves contain only JSON data.
export function sameRaw(a, b, left = new Map(), right = new Map()) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) { if (a.length !== b.length) return false; }
  else if (!record(a) || !record(b)) return false;
  if (left.has(a) || right.has(b)) return left.get(a) === b && right.get(b) === a;
  left.set(a, b); right.set(b, a);
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length &&
    keys.every(k => own(b, k) && sameRaw(a[k], b[k], left, right));
}
async function digest(domain, value) {
  check(globalThis.crypto?.subtle, 'unavailable', 'Web Crypto requires a secure context');
  const input = new TextEncoder().encode(domain + '\n' + canonical(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', input)),
    v => v.toString(16).padStart(2, '0')).join('');
}

/** A01 supplies the complete approved canonical product descriptor (content and registry revisions).
 * C01's 32-bit fingerprint is supplementary, not proof of checkpoint compatibility.
 */
export async function productIdentity(catalog, descriptor) {
  check(catalog?.profile === 'product' && int(catalog.schemaVersion) &&
    int(catalog.rulesVersion) && /^[0-9a-f]{8}$/.test(catalog.contentHash) && record(descriptor));
  check(Array.isArray(catalog.definitions));
  const content = copy({ schemaVersion: catalog.schemaVersion, rulesVersion: catalog.rulesVersion,
    profile: catalog.profile, definitions: catalog.definitions });
  check(hash(canonical(content)).toString(16).padStart(8, '0') === catalog.contentHash);
  const identity = { rulesVersion: catalog.rulesVersion, catalogHash: catalog.contentHash };
  return Object.freeze({ ...identity, catalogDigest: await digest('squad-ar:catalog:2',
    { content, descriptor }) });
}

export const envelopeChecksum = body => digest('squad-ar:save:1', body);
/** 백업 파일이 바뀌지 않았는지 보는 검사값. */
export const backupChecksum = envelope => digest('squad-ar:backup:1', envelope);
const guardOf = ({ revision, writerEpoch, writerId, lineage, receipts }) =>
  ({ revision, writerEpoch, writerId, lineage, receipts });
const guardDigest = guard => digest('squad-ar:receipt-floor:1', guard);
/** 저장본에 복구 기준과 전체 내용의 검사값을 붙인다. */
export async function seal(body) {
  const recoveryIntegrity = await guardDigest(guardOf(body));
  const guarded = { ...body, recoveryIntegrity };
  return { ...guarded, integrity: await envelopeChecksum(guarded) };
}

/** 망가진 저장본에서도 영수증 기준만은 믿을 수 있는지 검사한다. */
export async function verifyRecoveryFloor(raw, identity) {
  const floor = recoveryFloorShape(raw, identity);
  check(raw.recoveryIntegrity === await guardDigest(floor), 'unverified-receipts');
  return raw;
}
function recoveryFloorShape(raw, identity) {
  check(record(raw) && raw.schemaVersion === SAVE_SCHEMA_VERSION &&
    raw.rulesVersion === identity.rulesVersion && raw.catalogHash === identity.catalogHash &&
    raw.catalogDigest === identity.catalogDigest, 'unverified-receipts');
  const floor = guardOf(raw);
  check(int(floor.revision) && int(floor.writerEpoch) && id(floor.writerId) &&
    id(floor.lineage) && Array.isArray(floor.receipts) &&
    floor.receipts.every(x => record(x) && id(x.runId) && id(x.source) && id(x.cmdId) &&
      int(x.revision) && x.revision <= floor.revision) &&
    new Set(floor.receipts.map(keyOf)).size === floor.receipts.length, 'unverified-receipts');
  return floor;
}
const keyOf = o => receiptKey(o.runId, o.source);

/** 진행 중인 판 · 장면 · 정산 기록의 모양을 검사한다. */
export function validActive(active) {
  if (active === null) return;
  check(record(active) && ['battle', 'scene', 'pending-settlement'].includes(active.kind) &&
    id(active.runId) && id(active.source) && record(active.payload));
  if (active.kind === 'pending-settlement') check(id(active.cmdId));
  if (active.kind === 'battle' || own(active, 'rng')) {
    check(record(active.rng) && Object.keys(active.rng).length > 0 &&
      Object.values(active.rng).every(x => record(x) && Object.keys(x).length === 1 &&
        own(x, 'rs') && Number.isInteger(x.rs) && x.rs >= 0 && x.rs <= 0xffffffff));
    for (const cursor of Object.values(active.rng)) snapshotRng(cursor);
  }
}

// cmdId -> committed outcome. Integrity-covered; not part of the paid receipt floor.
export function validCommands(commands, revision) {
  check(Array.isArray(commands) && commands.length <= COMMAND_RECEIPT_LIMIT, 'corrupt');
  const ids = new Set();
  for (const c of commands) {
    check(record(c) && Object.keys(c).length === 3 && id(c.cmdId) && !ids.has(c.cmdId) &&
      int(c.revision) && c.revision <= revision && (c.outcome === null || record(c.outcome)), 'corrupt');
    ids.add(c.cmdId);
  }
}

/** 저장본의 모양과 검사값을 모두 확인한다. */
export const verify = (envelope, identity) => verifyEnvelope(envelope, identity, true);
/** Structural verify of an envelope this writer just produced with seal(): same checks as verify() except the two
 * digests, which seal() computed from this exact body a moment earlier (recomputing them only repeats the same
 * canonical + SHA-256). Never use it for anything read back from storage, a backup or another writer. */
export const verifySealed = (envelope, identity) => verifyEnvelope(envelope, identity, false);
async function verifyEnvelope(envelope, identity, digests) {
  check(record(envelope), 'corrupt');
  const { integrity, ...body } = envelope;
  check(body.schemaVersion === SAVE_SCHEMA_VERSION, 'incompatible-schema');
  check(body.rulesVersion === identity.rulesVersion, 'incompatible-rules');
  check(body.catalogHash === identity.catalogHash && body.catalogDigest === identity.catalogDigest,
    'incompatible-catalog');
  try {
    check(int(body.revision) && int(body.writerEpoch) && id(body.writerId) && id(body.lineage) &&
      record(body.game) && Array.isArray(body.receipts) && hex.test(integrity), 'corrupt');
    validActive(body.active);
    const keys = new Set();
    for (const r of body.receipts) {
      check(record(r) && id(r.runId) && id(r.source) && id(r.cmdId) &&
        int(r.revision) && r.revision <= body.revision && !keys.has(keyOf(r)), 'corrupt');
      keys.add(keyOf(r));
    }
    check(!body.active || !keys.has(keyOf(body.active)), 'corrupt');
    validCommands(body.commands, body.revision);
    if (digests) {
      await verifyRecoveryFloor(envelope, identity);
      check(integrity === await envelopeChecksum(body), 'corrupt');
    } else { recoveryFloorShape(envelope, identity); check(hex.test(envelope.recoveryIntegrity), 'corrupt'); }
  } catch (err) {
    if (err instanceof SaveError && err.code === 'unavailable') throw err;
    throw new SaveError('corrupt');
  }
  return envelope;
}
