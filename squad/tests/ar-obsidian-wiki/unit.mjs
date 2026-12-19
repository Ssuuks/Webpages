import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const squad = fileURLToPath(new URL('../../', import.meta.url));
const root = new URL('../../work/base-remaster/wiki/', import.meta.url);
const note = id => readFileSync(new URL('heroes/hero-' + id + '.md', root), 'utf8');
test('Obsidian hero projections remain byte-identical to repository owners', () => {
  const run = execFileSync(process.execPath, ['tools/build-obsidian-wiki.mjs', '--check'], {cwd: squad, encoding: 'utf8'});
  assert.match(run, /^CHECKED:/);
});
test('repository proof and rollout state stay distinct in hero examples', () => {
  const fox = note('fox');
  assert.match(fox, /^battle_row: "전열"$/m);
  assert.match(fox, /^exclusive_gear_reference: true$/m);
  assert.match(fox, /^c01_appearance: "제품 서사 근거 있음"$/m);
  assert.match(note('bori'), /^battle_row: "후열"$/m);
  const click = note('click');
  assert.match(click, /^sd_status: "도트화 입력 승인"$/m);
  // Do not assert permanent HD3 absence for individual heroes: slots can be
  // approved later. Only the generated projection and this type boundary persist.
  assert.match(click, /^hd3_status: "제품 HD3 (?:미)?등록"$/m);
  assert.match(click, /C01 제품 서사 근거/);
});
