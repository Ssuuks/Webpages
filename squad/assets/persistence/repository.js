// 저장본 읽기 · 쓰기 · 복구를 맡는다(쓰는 탭 하나, 지급 영수증 보존).
import { SAVE_SCHEMA_VERSION, COMMAND_RECEIPT_LIMIT, SaveError, check, canonical, copy, id, record, receiptKey,
  validActive, seal, verify, verifySealed, verifyRecoveryFloor, backupChecksum, sameRaw } from './envelope.js';

const keyOf = x => receiptKey(x.runId, x.source);
export const saveToken = save => Object.freeze({
  revision: save.revision, writerEpoch: save.writerEpoch, writerId: save.writerId, lineage: save.lineage,
});
const same = (a, b) => a && b && a.revision === b.revision && a.writerEpoch === b.writerEpoch &&
  a.writerId === b.writerId && a.lineage === b.lineage;
const fail = (code, extra) => ({ ok: false, code, ...extra });
const nextCounter = v => { check(Number.isSafeInteger(v + 1), 'counter-exhausted'); return v + 1; };

function errorResult(e) {
  if (e instanceof SaveError) return fail(e.code);
  const code = { QuotaExceededError: 'quota', SecurityError: 'permission',
    NotAllowedError: 'permission', AbortError: 'aborted', VersionError: 'incompatible-storage' }[e?.name];
  return fail(code ?? 'storage-error');
}

/** 저장본을 읽고 쓰고 고치는 저장소를 만든다(쓰는 탭 하나, 영수증 보존). */
export function createRepository({ adapter, identity, writerId, priorIdentities=[], newLineage = () => crypto.randomUUID() }) {
  check(id(writerId) && Number.isSafeInteger(identity?.rulesVersion) && identity.rulesVersion >= 0 &&
    /^[0-9a-f]{8}$/.test(identity.catalogHash) && /^[0-9a-f]{64}$/.test(identity.catalogDigest));
  identity = Object.freeze({ rulesVersion: identity.rulesVersion,
    catalogHash: identity.catalogHash, catalogDigest: identity.catalogDigest });
  const safely = fn => async (...args) => {
    try { return await fn(...args); } catch (err) { return errorResult(err); }
  };
  // Only exact, explicitly declared additive predecessor catalogs are admitted.
  // Read-only tabs can inspect them; the next CAS by the writer seals under
  // the new identity while retaining the game, receipt floor and lineage.
  const acceptedIdentity=v=>priorIdentities.find(i=>v?.rulesVersion===i.rulesVersion&&
    v.catalogHash===i.catalogHash&&v.catalogDigest===i.catalogDigest)??identity;
  const verifyActive=v=>verify(v,acceptedIdentity(v));
  const get = async () => {
    const v = await adapter.read();
    return v === undefined ? v : verifyActive(v);
  };
  async function getForRepair() {
    const v = await adapter.read();
    if (v === undefined) return v;
    return getVerifiedRepair(v);
  }
  const expose = v => ({ ok: true, envelope: v, token: saveToken(v), readOnly: v.writerId !== writerId });
  const stale = v => fail('stale-writer', { readOnly: true, ...(v?.writerId ? { token: saveToken(v) } : {}) });
  async function write(current, fields, signal, preservePrevious = false, preserveQuarantine = false) {
    const body = copy({
      schemaVersion: SAVE_SCHEMA_VERSION, ...identity,
      revision: current ? nextCounter(current.revision) : 0,
      writerEpoch: current?.writerEpoch ?? 0, writerId,
      lineage: current?.lineage ?? newLineage(),
      game: current?.game, active: current?.active, receipts: current?.receipts,
      commands: current?.commands ?? [], ...fields,
    });
    const next = await seal(body);
    await verifySealed(next, identity);
    const result = await adapter.compareAndSwap(current, next, { signal, preservePrevious, preserveQuarantine, rawMatch: preserveQuarantine });
    if (!result.applied) {
      if (result.current !== undefined) await verifyActive(result.current);
      return stale(result.current);
    }
    return expose(next);
  }
  // A01 command receipt: a re-delivered cmdId returns the committed outcome and
  // writes nothing, even from a stale token (readOnly tells the caller which).
  const commandOf = input => {
    if (input === undefined || input === null) return null;
    const c = copy(input);
    check(record(c) && id(c.cmdId) && (c.outcome === undefined || c.outcome === null || record(c.outcome)));
    return { cmdId: c.cmdId, outcome: c.outcome ?? null };
  };
  const withCommand = (current, command, fields) => command ? { ...fields,
    commands: [...current.commands, { cmdId: command.cmdId, revision: nextCounter(current.revision), outcome: command.outcome }]
      .slice(-COMMAND_RECEIPT_LIMIT) } : fields;
  async function edit(token, build, signal, command = null) {
    token = copy(token ?? null);
    const current = await get();
    if (!current) return fail('missing');
    const done = command && current.commands.find(x => x.cmdId === command.cmdId);
    if (done) return fail('duplicate-command', { command: done, readOnly: !same(token, current) || current.writerId !== writerId });
    if (!same(token, current) || current.writerId !== writerId) return stale(current);
    return write(current, withCommand(current, command, build(current)), signal);
  }

  async function parseBackup(backup) {
    let parsed;
    try { parsed = JSON.parse(backup); } catch { throw new SaveError('corrupt-backup'); }
    check(record(parsed) && typeof parsed.checksum === 'string' && record(parsed.envelope), 'corrupt-backup');
    check(parsed.checksum === await backupChecksum(parsed.envelope), 'corrupt-backup');
    return verifyActive(parsed.envelope);
  }
  async function damaged(raw) {
    check(raw !== undefined, 'missing');
    try { await getVerifiedRepair(raw); }
    catch (e) {
      if (e instanceof SaveError && ['incompatible-schema','incompatible-rules','incompatible-catalog',
        'unverified-receipts','invalid-input'].includes(e.code)) return e.code;
      throw e;
    }
    throw new SaveError('verified-history'); // use normal receipt-preserving repair
  }
  async function getVerifiedRepair(raw) {
    try { return await verifyActive(raw); }
    catch (e) {
      if (e.code !== 'corrupt') throw e;
      return verifyRecoveryFloor(raw,acceptedIdentity(raw));
    }
  }
  async function replaceDamaged(token, game, source, {signal, confirm} = {}) {
    check(confirm === 'discard-unverified-history', 'confirmation-required');
    check(record(token) && Object.hasOwn(token, 'raw'), 'invalid-input');
    const expected = structuredClone(token.raw);
    const raw = await adapter.read();
    if (!sameRaw(expected, raw)) return fail('recovery-conflict');
    await damaged(raw);
    return swapDamaged(raw, game, source, signal);
  }
  // `raw` must be the exact snapshot the caller judged unreadable: the CAS replaces that snapshot or nothing.
  async function swapDamaged(raw, game, source, signal) {
    const lineage = newLineage();
    check(id(lineage) && lineage !== raw?.lineage && lineage !== source?.lineage, 'invalid-lineage');
    // Never reactivate old pending work when the receipt floor cannot be trusted.
    // A verified backup can seed progress and its known receipts, not its active run.
    const next = await seal(copy({
      schemaVersion: SAVE_SCHEMA_VERSION, ...identity, revision: nextCounter(source?.revision ?? 0),
      writerEpoch: nextCounter(source?.writerEpoch ?? 0), writerId, lineage,
      game, active: null, receipts: source?.receipts ?? [], commands: [],
    }));
    await verify(next, identity);
    const result = await adapter.compareAndSwap(raw, next, {
      signal, rawMatch: true, preserveQuarantine: true,
    });
    return result.applied ? expose(next) : fail('recovery-conflict');
  }

  return Object.freeze({
    read: safely(async () => { const current = await get(); return current ? expose(current) : fail('missing'); }),
    create: safely(async (game, { signal } = {}) => {
      game = copy(game); check(record(game));
      const current = await get();
      return current ? fail('already-exists') : write(undefined, { game, active: null, receipts: [], commands: [] }, signal);
    }),
    takeover: safely(async (token, { signal } = {}) => {
      token = copy(token ?? null);
      const current = await get();
      if (!current) return fail('missing');
      if (!same(token, current)) return stale(current);
      return write(current, { writerEpoch: nextCounter(current.writerEpoch) }, signal);
    }),
    update: safely(async (token, game, { signal, command } = {}) => {
      game = copy(game); check(record(game)); command = commandOf(command);
      return edit(token, current => {
        check(current.active?.kind !== 'pending-settlement', 'pending-settlement');
        return { game };
      }, signal, command);
    }),
    // A01 admission: optional game commits the launch cost with the active marker.
    start: safely(async (token, active, { signal, game, command } = {}) => {
      active = copy(active); validActive(active); check(active && active.kind !== 'pending-settlement');
      if (game !== undefined) { game = copy(game); check(record(game)); }
      command = commandOf(command);
      return edit(token, current => {
        check(!current.active, 'active-exists');
        check(!current.receipts.some(x => keyOf(x) === keyOf(active)), 'duplicate-settlement');
        return game === undefined ? { active } : { active, game };
      }, signal, command);
    }),
    checkpoint: safely(async (token, active, { signal } = {}) => {
      active = copy(active); validActive(active); check(active && active.kind !== 'pending-settlement');
      return edit(token, current => {
        check(current.active?.kind === active.kind && keyOf(current.active) === keyOf(active), 'active-mismatch');
        return { active };
      }, signal);
    }),
    // Optional game: a non-paying end (e.g. an unresumable direct defense) commits its owner effects atomically.
    clearActive: safely(async (token, target, { signal, game, command } = {}) => {
      target = copy(target); check(id(target?.runId) && id(target.source));
      if (game !== undefined) { game = copy(game); check(record(game)); }
      command = commandOf(command);
      return edit(token, current => {
        check(current.active && current.active.kind !== 'pending-settlement' &&
          keyOf(current.active) === keyOf(target), 'active-mismatch');
        return game === undefined ? { active: null } : { active: null, game };
      }, signal, command);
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
    /** Non-resumable terminal: owner state and permanent run receipt share the CAS. */
    settleDirect: safely(async (token, input, { signal, command } = {}) => {
      input = copy(input);
      check(id(input?.runId) && ['defense','repair'].includes(input.source) && id(input.cmdId) && record(input.game));
      const current = await get();
      if (!current) return fail('missing');
      if (!same(token, current) || current.writerId !== writerId || current.lineage !== input.lineage) return stale(current);
      const receipt = current.receipts.find(x => keyOf(x) === keyOf(input));
      if (receipt) return fail('duplicate-settlement', { receipt });
      check(current.active?.kind !== 'pending-settlement', 'pending-settlement');
      const nextReceipt = {runId:input.runId,source:input.source,cmdId:input.cmdId,revision:nextCounter(current.revision)};
      return write(current,withCommand(current,commandOf(command),{game:input.game,receipts:[...current.receipts,nextReceipt]}),signal);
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
      await verifyActive(prior);
      return { ok: true, backup: canonical({ envelope: prior, checksum: await backupChecksum(prior) }) };
    }),
    restoreBackup: safely(async (backup, token = null, { signal, repairRaw, validateGame } = {}) => {
      token = copy(token);
      const source = await parseBackup(backup);
      if(validateGame)check(validateGame(source.game),'invalid-game');
      const repair=repairRaw!==undefined;
      const current = await getForRepair();
      if(repair){
        if(!sameRaw(repairRaw,current))return fail('recovery-conflict');
        // This explicit path is only for a damaged body with a verified receipt floor.
        try{await verifyActive(current);return fail('recovery-conflict');}catch(e){if(e.code!=='corrupt')throw e;}
      }
      if (current && (!same(token, current) || (!repair && current.writerId !== writerId))) return stale(current);
      if (!current && token !== null) return stale(undefined);
      let preservePrevious = false, preserveQuarantine = false;
      if (current) {
        try { await verifyActive(current); preservePrevious = true; }
        catch (e) { if (e.code !== 'corrupt') throw e; preserveQuarantine = true; }
        check(current.lineage === source.lineage, 'lineage-mismatch');
        const present = new Map(source.receipts.map(x => [keyOf(x), canonical(x)]));
        check(current.receipts.every(x => present.get(keyOf(x)) === canonical(x)), 'receipt-regression');
      }
      // Monotonic even when restoring a newer backup into an older active slot.
      return write(current, {
        revision: nextCounter(Math.max(current?.revision ?? 0, source.revision)),
        writerEpoch: nextCounter(Math.max(current?.writerEpoch ?? 0, source.writerEpoch)),
        lineage: source.lineage, game: source.game, active: source.active, receipts: source.receipts,
        commands: source.commands,
      }, signal, preservePrevious, preserveQuarantine);
    }),
    // A01: explicit device-to-device move. A backup from ANOTHER lineage replaces
    // this lineage only with confirmation; the replaced save stays readable as the
    // previous backup. Same-lineage input must use restoreBackup (receipt floor).
    replaceFromBackup: safely(async (backup, token = null, { signal, confirm } = {}) => {
      check(confirm === 'discard-current-progress', 'confirmation-required');
      token = copy(token);
      const source = await parseBackup(backup);
      const current = await get();
      if (current && (!same(token, current) || current.writerId !== writerId)) return stale(current);
      if (!current && token !== null) return stale(undefined);
      if (current && current.lineage === source.lineage) return fail('same-lineage');
      return write(current, {
        revision: nextCounter(Math.max(current?.revision ?? 0, source.revision)),
        writerEpoch: nextCounter(Math.max(current?.writerEpoch ?? 0, source.writerEpoch)),
        lineage: source.lineage, game: source.game, active: source.active, receipts: source.receipts,
        commands: source.commands,
      }, signal, !!current);
    }),
    // Raw exports are diagnostic data, never trusted backups. UI can serialize
    // JSON-compatible records or retain the structured clone for diagnostics.
    exportRaw: safely(async () => {
      const raw = await adapter.read();
      return raw === undefined ? fail('missing') : { ok: true, raw };
    }),
    exportQuarantine: safely(async () => {
      const raw = await adapter.readQuarantine();
      return raw === undefined ? fail('missing') : { ok: true, raw };
    }),
    damagedToken: safely(async () => {
      const raw = await adapter.read();
      const reason = await damaged(raw);
      return { ok: true, reason, token: { raw } };
    }),
    resetDamaged: safely(async (token, game, options) => {
      game = copy(game); check(record(game));
      return replaceDamaged(token, game, null, options);
    }),
    // The player gave up an unreadable slot and starts over: same new lineage and
    // quarantine as resetDamaged, but a verified receipt floor does not block it.
    // One read: the snapshot proven unreadable here is the only one the CAS may replace.
    restartDamaged: safely(async (game, { signal, confirm, validateGame } = {}) => {
      check(confirm === 'discard-current-progress', 'confirmation-required');
      game = copy(game); check(record(game));
      const raw = await adapter.read();
      check(raw !== undefined, 'missing');
      let readable = false;
      try { await verifyActive(raw); readable = validateGame ? !!validateGame(raw.game) : true; }
      catch (e) { if (!(e instanceof SaveError) || e.code === 'unavailable') throw e; }
      return readable ? fail('recovery-conflict') : swapDamaged(raw, game, null, signal);
    }),
    restoreDamaged: safely(async (token, backup, options) => {
      const source = await parseBackup(backup);
      if(options?.validateGame)check(options.validateGame(source.game),'invalid-game');
      return replaceDamaged(token, source.game, source, options);
    }),
    repairToken: safely(async () => {
      const current = await getForRepair();
      return current ? { ok: true, token: saveToken(current), readOnly: current.writerId !== writerId }
        : fail('missing');
    }),
    // A01 "start over": a fresh lineage; the discarded save stays exportable
    // as the previous backup (explicit confirmation, current writer only).
    startOver: safely(async (token, game, { signal, confirm } = {}) => {
      check(confirm === 'discard-current-progress', 'confirmation-required');
      game = copy(game); check(record(game));
      token = copy(token ?? null);
      const current = await get();
      if (!current) return fail('missing');
      if (!same(token, current) || current.writerId !== writerId) return stale(current);
      return write(current, { game, active: null, receipts: [], commands: [], lineage: newLineage(),
        writerEpoch: nextCounter(current.writerEpoch) }, signal, true);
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
