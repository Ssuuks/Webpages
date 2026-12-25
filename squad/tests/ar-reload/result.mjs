// The story now plays before the result screen, so a reload can fall between the two. The reward is already
// committed by then; the result screen must still come, once, with the same numbers. NOT a browser test.
// Regression for the #699 review (2026-12-25): L1 won, reload during the story, and the result never appeared.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function runner() {
  const dir = mkdtempSync(join(tmpdir(), 'a01-result-'));
  const phase = (...args) => {
    const out = execFileSync(process.execPath, [new URL('./result-phase.mjs', import.meta.url).pathname, join(dir, 'storage.bin'), ...args],
      { encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
    const r = JSON.parse(out.split('\n').find((l) => l.startsWith('@@')).slice(2));
    assert.deepEqual(r.errors, [], args.join(' '));
    return r;
  };
  return { phase, done: () => rmSync(dir, { recursive: true, force: true }) };
}

for (const stop of ['story', 'join']) test(`reload at the ${stop} after a win still ends on the result, paid once`, () => {
  const { phase, done } = runner();
  try {
    const { left } = phase('win', stop);
    assert.equal(left[stop], true); assert.equal(left.result, false);
    assert.ok(left.coins > 0 && left.maxL === 2 && left.pending, 'reward, unlock and the unseen result are saved together');
    const { ended, next } = phase('reopen');
    assert.equal(ended.result, true, JSON.stringify(ended));
    assert.equal(ended.title, '승리!'); assert.equal(ended.primary, '다음 레벨');
    assert.match(ended.stage, /레벨 1 /);
    assert.deepEqual([ended.coins, ended.maxL, ended.wins], [left.coins, 2, left.wins], 'nothing is paid or counted again');
    assert.equal(ended.pending, null, 'a shown result is cleared');
    assert.deepEqual(next, { mode: 'play', level: 2 });
  } finally { done(); }
});

test('a result that was already shown does not come back after a reload', () => {
  const { phase, done } = runner();
  try {
    const { left } = phase('win', 'result');
    assert.equal(left.result, true); assert.equal(left.pending, null);
    const { ended } = phase('reopen');
    assert.equal(ended.result, false); assert.equal(ended.mode, 'title'); assert.equal(ended.coins, left.coins);
  } finally { done(); }
});
