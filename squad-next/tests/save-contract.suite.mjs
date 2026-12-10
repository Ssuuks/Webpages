import assert from "node:assert/strict";
import test from "node:test";

/** Register against a real adapter once V0-04 exists. No fake repository or PASS yet.
 * openFresh returns a new, isolated storage namespace; close deletes only that namespace.
 * initial is a valid V0 fixture supplied by the adapter owner, not product save data.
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
      assert.equal((await repo.commit(good,next)).ok,true);
      assert.deepEqual(await repo.commit(good,next), {ok:false,reason:"stale"});
      assert.deepEqual((await repo.read()).value,next);
    } finally { await close(); }
  });
}

/** Settlement oracle: call on real snapshots before/after settlement and retry.
 * Rewards come from the independently calculated expected policy, including possible loss coins.
 */
export function assertSettlement(before, after, retry, result, expected) {
  const {runId,stageId,outcome,stars} = result;
  const prior = before.game.campaign.bestStars[stageId] ?? 0;
  assert.equal(after.game.campaign.bestStars[stageId] ?? 0, outcome === "win" ? Math.max(prior,stars) : prior);
  assert.deepEqual(after.game.runReceipts[runId].result,result);
  assert.deepEqual(after.game.runReceipts[runId].rewards,expected.rewards);
  assert.deepEqual(after.game.runReceipts[runId].grants,expected.grants);
  for (const [currency,delta] of Object.entries(expected.rewards)) {
    assert.equal(after.game.balances[currency],(before.game.balances[currency] ?? 0)+delta);
  }
  for (const actor of expected.grants) assert.ok(Object.hasOwn(after.game.roster,actor));
  if (outcome !== "win") assert.deepEqual(after.game.roster,before.game.roster);
  assert.deepEqual(retry.game,after.game);
  assert.deepEqual(retry.active,after.active);
}
