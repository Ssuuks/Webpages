// V0-07 (work-packages §2, §6.2): 390×844 Playwright behaviour checks of the battle screen and the
// DIP-09 §7 boot screen on test-only harness pages (scripted session; not the runner). Run by
// e2e/node-suites.spec.mjs (npm run e2e) or: node --experimental-strip-types --test e2e/battle-screen.node.mjs
// Screenshots are judged by the screen reviewer; this suite only checks behaviour.
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const root = resolve(import.meta.dirname, "..");
let server, browser, base;
const VIEW = { width: 390, height: 844 };

before(async () => {
  server = await createServer({ root, configFile: false, logLevel: "error", server: { port: 0, host: "127.0.0.1" }, appType: "mpa" });
  await server.listen();
  base = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); await server?.close(); });

async function open(path, { touch = false } = {}) {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 3, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(base + path);
  await page.waitForFunction(() => window.__ready === true);
  return { page, ctx, errors };
}
const read = (page, key) => page.evaluate(k => window.__battle[k], key);
const waitTicks = (page, n) => page.waitForFunction(m => window.__battle.ticks >= m, n);

test("V0-07 390×844: canvas fills the screen at DPR ≤ 2, HUD top and skill button in the bottom thumb zone", async () => {
  const { page, ctx, errors } = await open("/e2e/harness/battle.html");
  try {
    await waitTicks(page, 30);
    const c = await page.evaluate(() => { const el = document.querySelector("canvas"); const r = el.getBoundingClientRect(); return { w: el.width, h: el.height, cw: r.width, ch: r.height }; });
    assert.equal(c.cw, 390); assert.equal(c.ch, 844);
    assert.equal(c.w, 780, "internal width = css × min(DPR 3, 2)");
    const troops = await page.getByTestId("hud-troops").boundingBox();
    const skill = await page.getByTestId("hud-skill").boundingBox();
    assert.ok(troops.y < 120, "HUD at the top");
    assert.ok(skill.y > 844 * 0.75 && skill.x > 390 / 2, "skill button in the right thumb zone");
    assert.ok(skill.width >= 44 && skill.height >= 44, "touch target ≥ 44px");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("V0-07 390×844: keyboard ←/→ and a touch drag move the squad; shots and gate cues arrive", async () => {
  const { page, ctx, errors } = await open("/e2e/harness/battle.html?ticks=3600", { touch: true });
  try {
    await waitTicks(page, 10);
    const x0 = await read(page, "squadX");
    await page.keyboard.down("ArrowLeft"); await page.waitForTimeout(400); await page.keyboard.up("ArrowLeft");
    const x1 = await read(page, "squadX");
    assert.ok(x1 < x0 - 0.5, `ArrowLeft moved left (${x0} → ${x1})`);
    await page.keyboard.down("d"); await page.waitForTimeout(400); await page.keyboard.up("d");
    const x2 = await read(page, "squadX");
    assert.ok(x2 > x1 + 0.5, "D moved right");
    // relative drag with the first pointer: +120 px to the right
    const surface = page.getByTestId("battle-screen");
    const box = await surface.boundingBox();
    const cdp = await ctx.newCDPSession(page);
    const y = box.y + box.height * 0.6;
    const pt = (x) => [{ x, y, id: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(150) });
    for (let x = 150; x <= 270; x += 20) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(x) }); await page.waitForTimeout(60); }
    await page.waitForTimeout(400);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const x3 = await read(page, "squadX");
    assert.ok(x3 > x2 + 1, `drag moved right (${x2} → ${x3})`);
    await page.waitForFunction(() => window.__battle.cues.includes("gate"), null, { timeout: 15_000 });
    const cues = await read(page, "cues");
    assert.ok(cues.includes("shot"), "shots are emitted and drawn");
    assert.ok(cues.includes("gate"), "gate crossed");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("V0-07: gate labels are visible ahead of the squad before it reaches them (vector fallback, dev label)", async () => {
  const { page, ctx, errors } = await open("/e2e/harness/battle.html");
  try {
    await waitTicks(page, 5);
    // the canvas is pixels; the evidence is the renderer's text calls, recorded by wrapping fillText once
    const texts = await page.evaluate(async () => {
      const seen = new Set();
      const proto = CanvasRenderingContext2D.prototype; const orig = proto.fillText;
      proto.fillText = function (t, ...a) { seen.add(String(t)); return orig.call(this, t, ...a); };
      await new Promise(r => setTimeout(r, 300));
      proto.fillText = orig;
      return [...seen];
    });
    assert.ok(texts.includes("+5") && texts.includes("÷2"), `gate labels drawn: ${texts.join(",")}`);
    assert.ok(texts.some(t => t.startsWith("ASSET MISSING ")), "dev catalog labels absent slots");
    assert.ok((await page.evaluate(() => window.__battle.missing())).length > 0);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("V0-07: skill button and Space each cast once (latched, no key repeat); a second finger is ignored", async () => {
  const { page, ctx, errors } = await open("/e2e/harness/battle.html", { touch: true });
  try {
    await waitTicks(page, 5);
    await page.getByTestId("hud-skill").dispatchEvent("pointerdown");
    await page.waitForFunction(() => window.__battle.skillUses === 1);
    await page.waitForFunction(() => document.querySelector('[data-testid="hud-skill"]').dataset.kind === "ready", null, { timeout: 5000 });
    await page.keyboard.down(" "); await page.waitForTimeout(300); await page.keyboard.up(" ");
    await page.waitForFunction(() => window.__battle.skillUses === 2);
    assert.equal(await read(page, "skillUses"), 2);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

for (const touch of [false, true]) test(`V0-07 (${touch ? "touch tap" : "mouse click"}): pause stops ticks; abort needs a second confirmation and ends the run as aborted`, async () => {
  const { page, ctx, errors } = await open("/e2e/harness/battle.html", { touch });
  const press = (id) => touch ? page.getByTestId(id).tap() : page.getByTestId(id).click();
  try {
    await waitTicks(page, 10);
    await press("hud-pause");
    const t0 = await read(page, "ticks"); await page.waitForTimeout(300);
    assert.equal(await read(page, "ticks"), t0, "no ticks while paused");
    await press("hud-abort");
    assert.equal(await read(page, "terminal"), null, "first press only asks");
    await press("hud-abort-cancel");
    await press("hud-resume");
    await waitTicks(page, t0 + 5);
    assert.equal(await read(page, "terminal"), null, "resume continues the same run");
    await press("hud-pause");
    await press("hud-abort");
    await press("hud-abort-confirm");
    await page.waitForFunction(() => window.__battle.terminal !== null);
    assert.equal((await read(page, "terminal")).outcome, "aborted");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

const bootUrl = (state, after) => `/e2e/harness/boot.html?state=${encodeURIComponent(JSON.stringify(state))}${after ? `&after=${encodeURIComponent(JSON.stringify(after))}` : ""}`;
const calls = (page) => page.evaluate(() => window.__boot.calls);

test("DIP-09 §7 390×844: other-version needs one confirmation; nothing runs on the first press", async () => {
  const { page, ctx, errors } = await open(bootUrl({ kind: "new-game-required", reason: "other-version" }));
  try {
    await page.getByText("이전 버전 저장은 이어갈 수 없습니다.").waitFor();
    await page.locator('[data-action="ask-reset"]').click();
    assert.deepEqual(await calls(page), []);
    await page.locator('[data-action="new-game"]').click();
    await page.waitForFunction(() => window.__boot.calls.length === 1);
    assert.deepEqual(await calls(page), ["newGame"]);
    assert.equal(await page.getByTestId("boot").isHidden(), true, "ready → the boot screen gets out of the way");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("DIP-09 §7 390×844: corrupt exports the original and needs two confirmations to reset", async () => {
  const { page, ctx, errors } = await open(bootUrl({ kind: "corrupt", detail: "x" }));
  try {
    await page.locator('[data-action="export"]').click();
    await page.waitForFunction(() => window.__boot.calls.length === 2);
    assert.deepEqual(await calls(page), ["exportRaw", "download:squad-save-original.json"]);
    await page.locator('[data-action="ask-reset"]').click();
    await page.locator('[data-action="ask-reset-again"]').click();
    assert.equal((await calls(page)).includes("newGame"), false);
    await page.locator('[data-action="new-game"]').click();
    await page.waitForFunction(() => window.__boot.calls.includes("newGame"));
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test("DIP-09 §7 390×844: discarded notice shows once; taken-over continues only on the button", async () => {
  const a = await open(bootUrl({ kind: "ready", revision: 2, discarded: "battle" }));
  try {
    await a.page.getByText(/진행 중이던 전투/).waitFor();
    await a.page.locator('[data-action="dismiss"]').click();
    assert.equal(await a.page.getByTestId("boot").isHidden(), true);
    assert.deepEqual(a.errors, []);
  } finally { await a.ctx.close(); }
  const b = await open(bootUrl({ kind: "taken-over" }));
  try {
    await b.page.waitForTimeout(300);
    assert.deepEqual(await calls(b.page), [], "never automatic");
    await b.page.locator('[data-action="take-over"]').click();
    await b.page.waitForFunction(() => window.__boot.calls.includes("takeOver"));
  } finally { await b.ctx.close(); }
});

test("V0-07 keyboard: Space on resume is native; no paused skill leaks into the run", async () => {
  const { page, ctx, errors } = await open("/e2e/harness/battle.html");
  try {
    await waitTicks(page, 10);
    await page.getByTestId("hud-pause").focus();
    await page.keyboard.press("Space");
    await page.waitForFunction(() => window.__battle.state === "paused");
    const t0 = await read(page, "ticks");
    await page.getByTestId("hud-resume").focus();
    await page.keyboard.press("Space");
    await waitTicks(page, t0 + 5);
    assert.equal(await read(page, "skillUses"), 0, "resume is not a skill");
    await page.getByTestId("hud-pause").focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => window.__battle.state === "paused");
    const t1 = await read(page, "ticks");
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press("Space");
    assert.equal(await read(page, "ticks"), t1);
    await page.getByTestId("hud-resume").click();
    await waitTicks(page, t1 + 5);
    assert.equal(await read(page, "skillUses"), 0, "paused background Space must not leak");
    await page.getByTestId("hud-skill").focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => window.__battle.skillUses === 1);
    await page.waitForTimeout(100);
    assert.equal(await read(page, "skillUses"), 1, "keyboard skill activates exactly once");
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
