import assert from "node:assert/strict";
import test from "node:test";

/** Register against the real IndexedDB adapter once V0-04 exists. No fake repository or PASS yet.
 * openFresh returns a new, isolated storage namespace; close deletes only that namespace.
 * initial is a valid envelope fixture (SaveEnvelopeSchema) supplied by the adapter owner.
 */
export function registerSaveContract(openFresh, initial) {
  test("SV01/Q02: initialize once, stale revision and stale writer rejected", async () => {
    const {repo, close} = await openFresh();
    try {
      const first = await repo.initialize(structuredClone(initial));
      assert.equal(first.ok, true);
      assert.deepEqual(await repo.initialize(structuredClone(initial)), {ok:false,reason:"exists"});
      const before = (await repo.read()).value;
      assert.deepEqual(before, first.value);
      const takeover = await repo.takeOver(before.revision, before.writerEpoch);
      assert.equal(takeover.ok, true);
      assert.equal(takeover.value.revision, before.revision + 1);
      assert.equal(takeover.value.writerEpoch, before.writerEpoch + 1);
      // Even learning the new revision does not restore the previous writer's authority.
      const stale = {revision:takeover.value.revision,writerEpoch:before.writerEpoch,active:{kind:"none"}};
      const next = {...takeover.value,revision:takeover.value.revision+1};
      assert.deepEqual(await repo.commit(stale,next), {ok:false,reason:"stale"});
      assert.deepEqual((await repo.read()).value,takeover.value);
      const good = {revision:takeover.value.revision,writerEpoch:takeover.value.writerEpoch,active:{kind:"none"}};
      assert.deepEqual(await repo.commit({...good,active:{kind:"settlement",runId:"not-active"}},next), {ok:false,reason:"stale"});
      assert.deepEqual((await repo.read()).value,takeover.value);
      assert.deepEqual(await repo.commit(good,{...next,revision:next.revision+1}), {ok:false,reason:"stale"}); // must be +1
      assert.deepEqual(await repo.commit(good,{...next,writerEpoch:next.writerEpoch+1}), {ok:false,reason:"stale"}); // epoch fixed
      assert.deepEqual(await repo.commit(good,{...next,game:{...next.game,wallet:{coin:-1}}}), {ok:false,reason:"invalid"});
      assert.equal((await repo.commit(good,next)).ok,true);
      assert.deepEqual(await repo.commit(good,next), {ok:false,reason:"stale"});
      assert.deepEqual((await repo.read()).value,next);
    } finally { await close(); }
  });
}

/** Settlement oracle (DIP-02 §settleRun): call on real envelopes before/after op:settle and after a
 * retried op:settle of the same runId. `expected` is computed independently from the catalog
 * reward table (not by calling the implementation), including loss coins.
 */
export function assertSettlement(before, after, retry, result, expected) {
  const {runId, outcome} = result;
  const g0 = before.game, g1 = after.game;
  if (result.mode === "campaign" || result.mode === "patrol") {
    const prior = g0.campaign.stages[result.stageId]?.bestStars ?? 0;
    const now = g1.campaign.stages[result.stageId]?.bestStars ?? 0;
    assert.equal(now, outcome === "win" ? Math.max(prior, result.stars) : prior);
  }
  const receipt = g1.receipts.runs[runId];
  assert.ok(receipt, "run receipt written in the same commit");
  assert.equal(receipt.outcome, outcome);
  assert.deepEqual(receipt.rewards, expected.rewards);
  assert.deepEqual([...receipt.grantKeys].sort(), [...expected.grantKeys].sort());
  // wallet: the FULL expected delta. Defaults to the reward table amounts; callers add first-win currency
  // grants, dispatch returns and expiry penalties they computed independently (expected.walletDelta).
  const walletDelta = expected.walletDelta ?? expected.rewards;
  for (const c of new Set([...Object.keys(walletDelta), ...Object.keys(g0.wallet), ...Object.keys(g1.wallet)]))
    assert.equal(g1.wallet[c] ?? 0, (g0.wallet[c] ?? 0) + (walletDelta[c] ?? 0), "wallet " + c);
  for (const key of expected.grantKeys) { assert.ok(g1.receipts.grants[key]); assert.ok(!g0.receipts.grants[key]); }
  // ownership: exactly the expected new roster keys (shards/levels may change via dispatch returns)
  const joined = Object.keys(g1.roster).filter(k => !Object.hasOwn(g0.roster, k)).sort();
  assert.deepEqual(joined, [...(expected.actorsJoined ?? [])].sort());
  // logical day advances once per settled sortie (campaign/patrol/endless); not on abort or defense
  const advances = outcome !== "aborted" && result.mode !== "defense";
  assert.equal(g1.counters.day, g0.counters.day + (advances ? 1 : 0));
  assert.equal(after.active?.kind === "settlement", false);
  assert.equal(retry.revision, after.revision);          // retried settle is a no-op (receipt replay)
  assert.deepEqual(retry.game, after.game);
  assert.deepEqual(retry.active, after.active);
}
