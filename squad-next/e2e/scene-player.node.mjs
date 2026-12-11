// V0-08 scene player, 390×844 Playwright component page (DIP-09 §8: VN01-a DOM, VN03-a). Synthetic
// scene on e2e/harness/scene.html (frames from the real frameAt(), scripted driver). Run by
// e2e/node-suites.spec.mjs (npm run e2e) or: node --experimental-strip-types --test e2e/scene-player.node.mjs
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const root = resolve(import.meta.dirname, "..");
let server, browser, base;
before(async () => {
  server = await createServer({ root, configFile: false, logLevel: "error", server: { port: 0, host: "127.0.0.1" }, appType: "mpa" });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); await server?.close(); });

async function open(query = "") {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(`${base}/e2e/harness/scene.html${query}`);
  await page.waitForFunction(() => window.__ready === true);
  return { page, ctx, errors };
}
const beat = (page) => page.evaluate(() => window.__scene.beat);
const log = (page) => page.evaluate(() => window.__scene.log);
/** tap the empty middle of the screen (not a button) */
const tap = (page) => page.mouse.click(195, 300);
const settle = (page) => page.waitForFunction(() => document.querySelector('[data-testid="scene"]').dataset.typing !== "true");

test("VN01-a 390×844: names and portraits follow speaker switches; faceless shows no portrait; previous speaker dimmed", async () => {
  const { page, ctx, errors } = await open();
  try {
    await page.getByTestId("nameplate").waitFor();
    assert.equal(await page.getByTestId("nameplate").textContent(), "주인공");
    assert.equal(await page.getByTestId("portrait").getAttribute("data-portrait"), "silhouette");
    await tap(page); await settle(page);                       // first tap may only finish typing
    if (await beat(page) === 0) await tap(page);
    await page.waitForFunction(() => window.__scene.beat === 1);
    assert.equal(await page.getByTestId("nameplate").textContent(), "지휘관");
    assert.equal(await page.getByTestId("portrait").count(), 0, "faceless commander: no portrait even though the step names one");
    assert.equal(await page.getByTestId("portrait-prev").getAttribute("data-portrait"), "silhouette", "previous speaker dimmed");
    const opacity = await page.getByTestId("portrait-prev").evaluate(e => Number(getComputedStyle(e).opacity));
    assert.ok(opacity < 1);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("DIP-09 §3: the first tap finishes the typing line, the next tap advances once (double tap safe)", async () => {
  const { page, ctx, errors } = await open("?start=2");      // long line
  try {
    await page.getByTestId("line").waitFor();
    await tap(page);
    assert.equal(await beat(page), 2, "first tap only completes the line");
    const full = await page.getByTestId("line").textContent();
    assert.ok(full.includes("14번째 줄"), "whole text shown, nothing cut");
    await tap(page);
    await page.waitForFunction(() => window.__scene.beat === 3);
    const advances = (await log(page)).advances;
    assert.deepEqual(advances, [2], "one sceneAdvance with the beat on screen");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("DIP-09 §3: a long line scrolls after 6 lines inside the 390×844 dialogue box", async () => {
  const { page, ctx } = await open("?start=2");
  try {
    await page.getByTestId("line").waitFor(); await tap(page); await settle(page);
    const m = await page.getByTestId("line").evaluate(e => ({ client: e.clientHeight, scroll: e.scrollHeight, lh: parseFloat(getComputedStyle(e).lineHeight) }));
    assert.ok(m.scroll > m.client, "overflow scrolls instead of being cut");
    assert.ok(m.client <= m.lh * 6 + 1, "at most 6 lines visible");
    const box = await page.getByTestId("dialogue").boundingBox();
    assert.ok(box.y + box.height <= 844 && box.y > 844 / 2, "box stays on screen, bottom half");
  } finally { await ctx.close(); }
});

test("VN03-a 390×844: CG absent → the scene still plays to the end (dev label shown); cues play only on live entry", async () => {
  const { page, ctx, errors } = await open();
  try {
    for (let guard = 0; guard < 60 && (await beat(page)) < 7; guard++) { await tap(page); await page.waitForTimeout(30); }
    assert.equal(await beat(page), 7, "reached the choice");
    const dev = await page.locator(".missing").textContent();
    assert.ok(dev.includes("ASSET MISSING fx_cg_absent"));
    assert.deepEqual((await log(page)).sounds, ["fx_sound"], "sound played once, when its beat was entered live");
    await page.locator('[data-option="opt_b"]').click();
    await page.waitForFunction(() => window.__scene.beat === 8);
    const cmd = (await log(page)).commands[0];
    assert.equal(cmd.kind, "scene-choose"); assert.equal(cmd.optionId, "opt_b"); assert.equal(cmd.beat, 7); assert.equal(cmd.expectedRevision, 7);
    await tap(page); await settle(page); if (await beat(page) === 8) await tap(page);
    await page.waitForFunction(() => window.__scene.beat === window.__scene.total);
    assert.equal(await page.getByTestId("scene").getAttribute("data-finished"), "true");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  const restored = await open("?start=2");                    // restore onto the beat with the sound
  try {
    await page_wait(restored.page);
    assert.deepEqual((await log(restored.page)).sounds, [], "restored frame plays no cue");
  } finally { await restored.ctx.close(); }
});
const page_wait = (page) => page.getByTestId("line").waitFor();

test("scene choices with different reward flags have the same visual treatment", async () => {
  const { page, ctx } = await open("?start=7");
  try {
    const buttons = page.getByTestId("choices").getByRole("button");
    await buttons.first().waitFor();
    assert.equal(await buttons.count(), 2);
    const appearance = await buttons.evaluateAll(items => items.map(button => {
      const s = getComputedStyle(button);
      return [s.backgroundColor, s.color, s.border, s.boxShadow, s.fontWeight];
    }));
    assert.deepEqual(appearance[0], appearance[1]);
  } finally { await ctx.close(); }
});

test("DIP-09 §3: choice ignores taps; a rejected command keeps the frame and retries with the same command id", async () => {
  const { page, ctx, errors } = await open("?start=7&reject=storage-error");
  try {
    await page.getByTestId("choices").waitFor();
    await tap(page);
    assert.deepEqual((await log(page)).advances, [], "tap does nothing on a choice");
    await page.locator('[data-option="opt_a"]').click();
    await page.getByTestId("scene-notice").waitFor();
    assert.equal(await beat(page), 7, "frame kept");
    assert.equal(await page.getByTestId("choices").count(), 1);
    await page.getByTestId("scene-notice").getByRole("button").click();
    await page.waitForFunction(() => window.__scene.beat === 8);
    const cmds = (await log(page)).commands;
    assert.equal(cmds.length, 2);
    assert.equal(cmds[0].commandId, cmds[1].commandId, "retry replays the same intent");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("DIP-09 §3: skip asks first; cancel keeps watching; confirm sends scene-skip with the beat on screen", async () => {
  const { page, ctx, errors } = await open("?start=1");
  try {
    await page.getByTestId("scene-skip").click();
    await page.getByTestId("skip-confirm").waitFor();
    await page.getByTestId("skip-no").click();
    assert.deepEqual((await log(page)).commands, []);
    await page.getByTestId("scene-skip").click();
    await page.getByTestId("skip-yes").click();
    await page.waitForFunction(() => window.__scene.log.commands.length === 1);
    const cmd = (await log(page)).commands[0];
    assert.equal(cmd.kind, "scene-skip"); assert.equal(cmd.beat, 1);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const key of ["Enter", "Space"]) test(`scene keyboard: ${key} activates the focused choice exactly once`, async () => {
  const { page, ctx, errors } = await open("?start=7");
  try {
    await page.locator('[data-option="opt_b"]').focus();
    await page.keyboard.press(key);
    await page.waitForFunction(() => window.__scene.beat === 8);
    const recorded = await log(page);
    assert.equal(recorded.commands.length, 1);
    assert.equal(recorded.commands[0].kind, "scene-choose");
    assert.equal(recorded.commands[0].optionId, "opt_b");
    assert.deepEqual(recorded.advances, []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("scene keyboard: skip and confirmation buttons receive native keys, not advance", async () => {
  const { page, ctx, errors } = await open("?start=1");
  try {
    await page.getByTestId("scene-skip").focus();
    await page.keyboard.press("Enter");
    await page.getByTestId("skip-confirm").waitFor();
    await page.getByTestId("skip-no").focus();
    await page.keyboard.press("Space");
    await page.getByTestId("skip-confirm").waitFor({ state: "hidden" });
    assert.equal(await beat(page), 1);
    assert.deepEqual((await log(page)).commands, []);
    await page.getByTestId("scene-skip").focus();
    await page.keyboard.press("Space");
    await page.getByTestId("skip-yes").focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => window.__scene.log.commands.length === 1);
    const recorded = await log(page);
    assert.equal(recorded.commands[0].kind, "scene-skip");
    assert.deepEqual(recorded.advances, []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
