import { SAVE_SCHEMA_VERSION, SaveError, check, canonical, copy, id, record, receiptKey,
  validActive, seal, verify, verifyRecoveryFloor, backupChecksum } from './envelope.js';

const keyOf = x => receiptKey(x.runId, x.source);
export const saveToken = save => Object.freeze({
  revision: save.revision, writerEpoch: save.writerEpoch, writerId: save.writerId,
});
const same = (a, b) => a && b && a.revision === b.revision && a.writerEpoch === b.writerEpoch &&
  a.writerId === b.writerId;
const fail = (code, extra) => ({ ok: false, code, ...extra });
const nextCounter = v => { check(Number.isSafeInteger(v + 1), 'counter-exhausted'); return v + 1; };

function errorResult(e) {
  if (e instanceof SaveError) return fail(e.code);
  const code = { QuotaExceededError: 'quota', SecurityError: 'permission',
    NotAllowedError: 'permission', AbortError: 'aborted', VersionError: 'incompatible-storage' }[e?.name];
  return fail(code ?? 'storage-error');
}

export function createRepository({ adapter, identity, writerId, newLineage = () => crypto.randomUUID() }) {
  check(id(writerId) && Number.isSafeInteger(identity?.rulesVersion) && identity.rulesVersion >= 0 &&
    /^[0-9a-f]{8}$/.test(identity.catalogHash) && /^[0-9a-f]{64}$/.test(identity.catalogDigest));
  identity = Object.freeze({ rulesVersion: identity.rulesVersion,
    catalogHash: identity.catalogHash, catalogDigest: identity.catalogDigest });
  const safely = fn => async (...args) => {
    try { return await fn(...args); } catch (err) { return errorResult(err); }
  };
  const get = async () => {
    const v = await adapter.read();
    return v === undefined ? v : verify(v, identity);
  };
  async function getForRepair() {
    const v = await adapter.read();
    if (v === undefined) return v;
    try { return await verify(v, identity); }
    catch (e) {
      if (e.code !== 'corrupt') throw e;
      return verifyRecoveryFloor(v, identity);
    }
  }
  const expose = v => ({ ok: true, envelope: v, token: saveToken(v), readOnly: v.writerId !== writerId });
  const stale = v => fail('stale-writer', { readOnly: true, ...(v?.writerId ? { token: saveToken(v) } : {}) });
  async function write(current, fields, signal, preservePrevious = false) {
    const body = copy({
      schemaVersion: SAVE_SCHEMA_VERSION, ...identity,
      revision: current ? nextCounter(current.revision) : 0,
      writerEpoch: current?.writerEpoch ?? 0, writerId,
      lineage: current?.lineage ?? newLineage(),
      game: current?.game, active: current?.active, receipts: current?.receipts, ...fields,
    });
    const next = await seal(body);
    await verify(next, identity);
    const result = await adapter.compareAndSwap(current, next, { signal, preservePrevious });
    if (!result.applied) {
      if (result.current !== undefined) await verify(result.current, identity);
      return stale(result.current);
    }
    return expose(next);
  }
  async function edit(token, build, signal) {
    token = copy(token ?? null);
    const current = await get();
    if (!current) return fail('missing');
    if (!same(token, current) || current.writerId !== writerId) return stale(current);
    return write(current, build(current), signal);
  }

  return Object.freeze({
    read: safely(async () => { const current = await get(); return current ? expose(current) : fail('missing'); }),
    create: safely(async (game, { signal } = {}) => {
      game = copy(game); check(record(game));
      const current = await get();
      return current ? fail('already-exists') : write(undefined, { game, active: null, receipts: [] }, signal);
    }),
    takeover: safely(async (token, { signal } = {}) => {
      token = copy(token ?? null);
      const current = await get();
      if (!current) return fail('missing');
      if (!same(token, current)) return stale(current);
      return write(current, { writerEpoch: nextCounter(current.writerEpoch) }, signal);
    }),
    update: safely(async (token, game, { signal } = {}) => {
      game = copy(game); check(record(game));
      return edit(token, current => {
        check(current.active?.kind !== 'pending-settlement', 'pending-settlement');
        return { game };
      }, signal);
    }),
    start: safely(async (token, active, { signal } = {}) => {
      active = copy(active); validActive(active); check(active && active.kind !== 'pending-settlement');
      return edit(token, current => {
        check(!current.active, 'active-exists');
        check(!current.receipts.some(x => keyOf(x) === keyOf(active)), 'duplicate-settlement');
        return { active };
      }, signal);
    }),
    checkpoint: safely(async (token, active, { signal } = {}) => {
      active = copy(active); validActive(active); check(active && active.kind !== 'pending-settlement');
      return edit(token, current => {
        check(current.active?.kind === active.kind && keyOf(current.active) === keyOf(active), 'active-mismatch');
        return { active };
      }, signal);
    }),
    clearActive: safely(async (token, target, { signal } = {}) => {
      target = copy(target); check(id(target?.runId) && id(target.source));
      return edit(token, current => {
        check(current.active && current.active.kind !== 'pending-settlement' &&
          keyOf(current.active) === keyOf(target), 'active-mismatch');
        return { active: null };
      }, signal);
    }),
    stageSettlement: safely(async (token, active, { signal } = {}) => {
      active = copy(active); validActive(active); check(active?.kind === 'pending-settlement');
      return edit(token, current => {
        check(current.active?.kind === 'battle' && keyOf(current.active) === keyOf(active), 'active-mismatch');
        return { active };
      }, signal);
    }),
    settle: safely(async (token, settlement, { signal } = {}) => {
      token = copy(token ?? null);
      const input = copy(settlement);
      check(id(input?.runId) && id(input.source) && id(input.cmdId) && record(input.game));
      const current = await get();
      if (!current) return fail('missing');
      const receipt = current.receipts.find(x => keyOf(x) === keyOf(input));
      if (receipt) return fail('duplicate-settlement', { receipt, readOnly: !same(token, current) || current.writerId !== writerId });
      if (!same(token, current) || current.writerId !== writerId) return stale(current);
      check(current.active?.kind === 'pending-settlement' && keyOf(current.active) === keyOf(input) &&
        current.active.cmdId === input.cmdId, 'pending-mismatch');
      const nextReceipt = { runId: input.runId, source: input.source, cmdId: input.cmdId,
        revision: nextCounter(current.revision) };
      const result = await write(current, { game: input.game, active: null,
        receipts: [...current.receipts, nextReceipt] }, signal);
      if (!result.ok) return result;
      return { ...result, receipt: nextReceipt };
    }),
    recovery: safely(async () => {
      const current = await get();
      if (!current) return fail('missing');
      // Restorable payload, not permission to resume; the mode owner decides.
      return { ...expose(current), recovery: current.active?.kind ?? 'none' };
    }),
    exportBackup: safely(async () => {
      const current = await get();
      if (!current) return fail('missing');
      return { ok: true, backup: canonical({ envelope: current, checksum: await backupChecksum(current) }) };
    }),
    exportPreviousBackup: safely(async () => {
      const prior = await adapter.readPrevious();
      if (prior === undefined) return fail('missing');
      await verify(prior, identity);
      return { ok: true, backup: canonical({ envelope: prior, checksum: await backupChecksum(prior) }) };
    }),
    restoreBackup: safely(async (backup, token = null, { signal } = {}) => {
      token = copy(token);
      let parsed;
      try { parsed = JSON.parse(backup); } catch { return fail('corrupt-backup'); }
      check(record(parsed) && typeof parsed.checksum === 'string' && record(parsed.envelope), 'corrupt-backup');
      check(parsed.checksum === await backupChecksum(parsed.envelope), 'corrupt-backup');
      const source = await verify(parsed.envelope, identity);
      const current = await getForRepair();
      if (current && (!same(token, current) || current.writerId !== writerId)) return stale(current);
      if (!current && token !== null) return stale(undefined);
      let preservePrevious = false;
      if (current) {
        try { await verify(current, identity); preservePrevious = true; }
        catch (e) { if (e.code !== 'corrupt') throw e; }
        check(current.lineage === source.lineage, 'lineage-mismatch');
        const present = new Map(source.receipts.map(x => [keyOf(x), canonical(x)]));
        check(current.receipts.every(x => present.get(keyOf(x)) === canonical(x)), 'receipt-regression');
      }
      // Monotonic even when restoring a newer backup into an older active slot.
      return write(current, {
        revision: nextCounter(Math.max(current?.revision ?? 0, source.revision)),
        writerEpoch: nextCounter(Math.max(current?.writerEpoch ?? 0, source.writerEpoch)),
        lineage: source.lineage, game: source.game, active: source.active, receipts: source.receipts,
      }, signal, preservePrevious);
    }),
    repairToken: safely(async () => {
      const current = await getForRepair();
      return current ? { ok: true, token: saveToken(current), readOnly: current.writerId !== writerId }
        : fail('missing');
    }),
    reset: safely(async (token, game, { signal } = {}) => {
      game = copy(game); check(record(game));
      token = copy(token ?? null);
      const current = await getForRepair();
      if (!current) return fail('missing');
      if (!same(token, current) || current.writerId !== writerId) return stale(current);
      return write(current, { game, active: null, writerEpoch: nextCounter(current.writerEpoch) }, signal);
    }),
  });
}
