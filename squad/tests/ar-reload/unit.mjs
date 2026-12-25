// A01 save-failure run: the real main.js on file-backed storage (idb-stub.mjs) with a full disk injected
// at a chosen write, then a new process on the same storage as "the window was closed and opened again".
// NOT a browser test. Regression for #363 review: the failure notice said the result was safe even when it
// had not been stored yet. The text follows the save stage (writeFailureText in main.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PROMISE = '결과는 안전하게 보관됨';
function runner() {
  const dir = mkdtempSync(join(tmpdir(), 'a01-savefail-'));
  const file = join(dir, 'storage.bin');
  const phase = (...args) => {
    const out = execFileSync(process.execPath, [new URL('./savefail-phase.mjs', import.meta.url).pathname, file, ...args],
      { encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
    const line = out.split('\n').find((l) => l.startsWith('@@'));
    assert.ok(line, 'phase ' + args.join(' ') + ' reported');
    const r = JSON.parse(line.slice(2));
    assert.equal(r.errors, 0, 'no page errors');
    return r;
  };
  return { phase, done: () => rmSync(dir, { recursive: true, force: true }) };
}

test('full disk before the result is stored: no "settles anyway" promise, and closing really leaves it unsettled', () => {
  const { phase, done } = runner();
  try {
    const a = phase('stage');
    assert.equal(a.failed.noticeOpen, true);
    assert.ok(!a.failed.notice.includes(PROMISE), 'does not promise a settlement it cannot keep');
    assert.match(a.failed.notice, /창을 닫으면 결과가 사라질 수 있어요/);
    assert.equal(a.failed.active, 'battle', 'nothing of the result reached storage');
    const b = phase('reload');
    assert.equal(b.reloaded.active, 'battle');
    assert.equal(b.reloaded.maxL, 1, 'the closed window did not settle the run');
    assert.equal(b.reloaded.coins, 0);
  } finally { done(); }
});

test('full disk after the result is staged: the promise holds, and reopening offers the same settlement', () => {
  const { phase, done } = runner();
  try {
    const a = phase('settle');
    assert.ok(a.failed.notice.includes(PROMISE));
    assert.equal(a.failed.active, 'pending-settlement', 'the result is stored as a pending settlement');
    const b = phase('reload');
    assert.equal(b.reloaded.active, 'pending-settlement');
    assert.equal(b.reloaded.noticeOpen, true, 'reopening offers the stored settlement');
  } finally { done(); }
});

for (const kase of ['stage', 'settle']) {
  test(`retry after a full disk at ${kase} pays once, and a reopen pays nothing more`, () => {
    const { phase, done } = runner();
    try {
      const a = phase(kase, 'retry');
      assert.equal(a.retried.active, null, 'settled');
      assert.equal(a.retried.maxL, 2);
      assert.ok(a.retried.coins > 0);
      const b = phase('reload');
      assert.equal(b.reloaded.active, null);
      assert.equal(b.reloaded.noticeOpen, false);
      assert.equal(b.reloaded.coins, a.retried.coins, 'no second payment');
      assert.equal(b.reloaded.maxL, 2);
    } finally { done(); }
  });
}

import './reload.mjs';
import './result.mjs';
