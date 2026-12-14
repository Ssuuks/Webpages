// A01 reload run: two separate node processes boot the real main.js on the same file-backed storage
// (idb-stub.mjs), the way a page reload boots on the same IndexedDB. NOT a browser test.
// Regression for #363: reloading during the prologue left the committed scene session in the save,
// but nothing reopened it, and N01 offers no next scene while a session is open, so the scene never
// came back and later scenes were stuck behind it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'a01-reload-'));
const file = join(dir, 'storage.bin');
const phase = (name) => {
  const out = execFileSync(process.execPath, [new URL('./reload-phase.mjs', import.meta.url).pathname, file, name],
    { encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
  const line = out.split('\n').find((l) => l.startsWith('@@'));
  assert.ok(line, 'phase ' + name + ' reported');
  return JSON.parse(line.slice(2));
};

test('reload during the prologue reopens the same scene, and finishing it closes the saved session', () => {
  try {
    const a = phase('first');
    assert.deepEqual(a.errors, []);
    assert.equal(a.before.storyOpen, true, 'prologue is open before the first sortie and reload');
    assert.equal(a.before.session?.id, 'prologue', 'the open scene is committed as the active session');

    const b = phase('second');
    assert.deepEqual(b.errors, []);
    assert.equal(b.after.storyOpen, true, 'the scene opens again by itself after the reload');
    assert.equal(b.after.tag, a.before.tag, 'it is the same scene');
    assert.equal(b.after.session?.id, 'prologue');
    assert.equal(b.after.maxL, a.before.maxL, 'no progress lost or repeated');
    assert.equal(b.closed.storyOpen, false);
    assert.equal(b.closed.session, null, 'finishing the reopened scene closes the saved session');
    assert.equal(b.closed.mode, 'play', 'the first sortie starts after the restored scene closes');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
