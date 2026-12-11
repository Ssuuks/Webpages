// V0-07 boot screen view model (DIP-09 §7 table). Pure; the DOM layer only renders this.
import test from "node:test";
import assert from "node:assert/strict";
import { bootView, nextStep, commandToast } from "../src/ui/boot/model.ts";

const actions = (v) => v.buttons.map(b => b.action);

test("DIP-09 §7: loading / no-save / taken-over / storage-error rows", () => {
  assert.deepEqual(actions(bootView({ kind: "loading" }, "idle", false)), []);
  const fresh = bootView({ kind: "new-game-required", reason: "no-save" }, "idle", false);
  assert.deepEqual(actions(fresh), ["new-game"], "one button, no confirmation");
  assert.equal(fresh.buttons[0].label, "새 게임 시작");
  const other = bootView({ kind: "taken-over" }, "idle", false);
  assert.deepEqual(actions(other), ["take-over"]);
  assert.match(other.title, /다른 탭에서 진행 중/);
  assert.deepEqual(actions(bootView({ kind: "storage-error", detail: "x" }, "idle", false)), ["retry"]);
});

test("DIP-09 §7: other-version shows the cannot-continue notice; new game needs one confirmation before any delete", () => {
  const s = { kind: "new-game-required", reason: "other-version" };
  const first = bootView(s, "idle", false);
  assert.match(first.body, /이전 버전 저장은 이어갈 수 없습니다/);
  assert.deepEqual(actions(first), ["ask-reset"], "the first press only asks; it never deletes");
  const step = nextStep("idle", "ask-reset");
  assert.equal(step, "confirm-1");
  assert.deepEqual(actions(bootView(s, step, false)), ["new-game", "cancel"]);
  assert.equal(nextStep(step, "cancel"), "idle");
});

test("DIP-09 §7: corrupt offers the original export and a two-step confirmed new game", () => {
  const s = { kind: "corrupt", detail: "bad" };
  assert.deepEqual(actions(bootView(s, "idle", false)), ["export", "ask-reset"]);
  let step = nextStep("idle", "ask-reset");
  assert.deepEqual(actions(bootView(s, step, false)), ["ask-reset-again", "export", "cancel"], "first confirmation still offers export");
  step = nextStep(step, "ask-reset-again");
  assert.equal(step, "confirm-2");
  assert.deepEqual(actions(bootView(s, step, false)), ["new-game", "cancel"]);
  assert.equal(nextStep("idle", "ask-reset-again"), "idle", "second step cannot be reached without the first");
  assert.equal(nextStep("idle", "export"), null, "export leaves the step unchanged (handled by the screen)");
});

test("DIP-09 §7: ready with a discarded activity shows the version notice once; plain ready shows nothing", () => {
  for (const [what, word] of [["battle", "전투를"], ["settlement", "정산을"], ["scene", "장면을"]]) {
    const v = bootView({ kind: "ready", revision: 3, discarded: what }, "idle", false);
    assert.equal(v.overlay, true);
    assert.ok(v.body.includes(`진행 중이던 ${word}`));
    assert.ok(v.body.includes("보상 없음"));
    assert.deepEqual(actions(v), ["dismiss"]);
    assert.equal(bootView({ kind: "ready", revision: 3, discarded: what }, "idle", true), null, "once");
  }
  assert.equal(bootView({ kind: "ready", revision: 1, discarded: null }, "idle", false), null);
});

test("V15 UI part: storage-error / stale command results become a toast; success and other rejects do not", () => {
  assert.ok(commandToast({ ok: false, reason: "storage-error", detail: null }));
  assert.ok(commandToast({ ok: false, reason: "stale", detail: null }));
  assert.equal(commandToast({ ok: false, reason: "insufficient", detail: null }), null);
  assert.equal(commandToast({ ok: true, receipt: {}, replayed: false }), null);
});
