import test from "node:test";
import assert from "node:assert/strict";
import { UiCommandSchema, ADMISSION, NEEDS_CLEAR_FLOW } from "../src/contracts/commands.ts";
import { COMMAND_KINDS } from "../src/contracts/state.ts";

const meta = {commandId:"c-1", expectedRevision:1};

test("SV01/BT06: UI commands cannot carry results, rewards or grants", () => {
  assert.equal(UiCommandSchema.safeParse({...meta, kind:"start-stage", stageId:"s_one"}).success, true);
  for (const bad of [
    {...meta, kind:"start-stage", stageId:"s_one", stars:3},
    {...meta, kind:"scene-choose", occurrenceId:"o", beat:1, optionId:"a", points:5},
    {...meta, kind:"settle", runId:"r"},
    {...meta, kind:"op:settle", runId:"r"},          // internal ops are not UI commands
    {...meta, kind:"grant", actorId:"hero"},
    {kind:"start-stage", stageId:"s_one"},           // missing idempotency key/revision
  ]) assert.equal(UiCommandSchema.safeParse(bad).success, false, JSON.stringify(bad));
});

test("SV01: admission table covers exactly the UI command kinds; receipts know every kind", () => {
  const ui = UiCommandSchema.options.map(o => o.shape.kind.value).sort();
  assert.deepEqual(Object.keys(ADMISSION).sort(), ui);
  for (const k of ui) assert.ok(COMMAND_KINDS.includes(k), k);
  for (const k of NEEDS_CLEAR_FLOW) assert.equal(ADMISSION[k], "free");
});
