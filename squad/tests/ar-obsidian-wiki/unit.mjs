import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { dirname, relative, resolve, sep } from 'node:path';
import { c1BossDef, C1_LEVELS } from '../../assets/c1.js';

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

test('Combat wiki keeps production ID and native HD3 registration separate', () => {
  const run = execFileSync(process.execPath, ['tools/build-obsidian-combat-wiki.mjs', '--check'], {cwd: squad, encoding: 'utf8'});
  assert.match(run, /^CHECKED:/);
  const king = readFileSync(new URL('encounters/bboss-desert-king.md', root), 'utf8');
  const normal = readFileSync(new URL('encounters/bboss-desert.md', root), 'utf8');
  assert.match(king, /^combat_group: "진보스"$/m);
  assert.match(normal, /^combat_group: "네임드 보스"$/m);
  const drum = readFileSync(new URL('encounters/bfoe-rolling-drum.md', root), 'utf8');
  assert.match(drum, /^native_hd3_status: "별도 렌더 경로"$/m);
});

test('All tracked source Markdown remains discoverable in the directory tree', () => {
  const run = execFileSync(process.execPath, ['tools/build-obsidian-directory.mjs', '--check'], {cwd: squad, encoding:'utf8'});
  assert.match(run, /^CHECKED: \d+ Markdown originals across 8 branches/);
});

test('Wiki relative links resolve in the repository', () => {
  const repo = resolve(squad, '..');
  const tracked = execFileSync('git', ['ls-files', '-z'], {cwd: repo, encoding:'utf8'}).split('\0').filter(Boolean);
  const paths = new Set(tracked);
  for (const file of tracked) for (let dir = dirname(file); dir !== '.'; dir = dirname(dir)) paths.add(dir);
  const visit = dir => readdirSync(dir, {withFileTypes:true}).flatMap(entry =>
    entry.isDirectory() ? visit(resolve(dir, entry.name)) : [resolve(dir, entry.name)]);
  const missing = [];
  for (const file of visit(fileURLToPath(root)).filter(p => p.endsWith('.md'))) {
    for (const [, link] of readFileSync(file,'utf8').matchAll(/\]\(([^()\s]+)\)/g)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link)) continue;
      const target = resolve(dirname(file), decodeURIComponent(link.split('#')[0]));
      const rel = relative(repo, target).split(sep).join('/');
      if (rel === '..' || rel.startsWith('../') || (!paths.has(rel) && !existsSync(target))) {
        missing.push(relative(repo,file) + ' → ' + link);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('Wiki C01 boss placements match product selection once per level', () => {
  const table = readFileSync(new URL('hd3-product-links.md', root),'utf8');
  const levels = new Map();
  for (const [, cell, id] of table.matchAll(/^\|\s*P\d+\s*\|\s*([\d\s·]+)\|\s*\x60(bboss:[^\x60]+)\x60\s*\|/gm)) {
    for (const level of [...cell.matchAll(/\d+/g)].map(([x])=>Number(x))) {
      assert.ok(!levels.has(level), 'duplicate C01 level ' + level);
      levels.set(level,id);
    }
  }
  assert.equal(levels.size,C1_LEVELS);
  for (let level=1;level<=C1_LEVELS;level++) assert.equal(levels.get(level),c1BossDef(level),'C01 L'+level);
});

test('Wiki narrative index covers every published intake scene once', () => {
  const intake = JSON.parse(readFileSync(new URL('../narrative-intake.json',root),'utf8'));
  const expected = intake.entries.filter(x=>x.publish).map(x=>x.id).sort();
  const actual = ['narrative-links.md','narrative-optional.md','narrative-daily.md'].flatMap(name =>
    [...readFileSync(new URL(name,root),'utf8').matchAll(/^\|\s*\[\x60([^\x60]+)\x60\]\([^)]*narrative-product\.js#L\d+\)/gm)].map(m=>m[1]));
  assert.equal(actual.length,new Set(actual).size,'duplicate scene ID');
  assert.deepEqual(actual.sort(),expected);
});

test('image Wiki inventory and live branding use the distribution plan and the same delivery data',()=>{
  const output=execFileSync(process.execPath,['tools/build-product-image-wiki.mjs','--check'],{cwd:squad,encoding:'utf8'});
  assert.match(output,/CHECKED \d+ tracked images:/);
  const imageRows=readFileSync(new URL('../../work/base-remaster/wiki/image-inventory.tsv',import.meta.url),'utf8');
  assert.match(imageRows,/^file:[^\n]*\tbrand\.title\.composite\tproduct-export\t[a-f0-9]{40}$/m);
  assert.match(imageRows,/^file:[^\n]*\tbrand\.troop\.formal\tproduct-export\t[a-f0-9]{40}$/m);
  assert.match(imageRows,/^file:[^\n]*\tbrand\.troop\.simple:design\tart-source-tree\t[a-f0-9]{40}$/m);
  const title=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const village=readFileSync(new URL('../../assets/ux-r.css',import.meta.url),'utf8');
  assert.match(title,/product-brand-art\.generated\.css/);
  assert.doesNotMatch(title,/ux-r-title-mungchi-v01\.webp/);
  assert.doesNotMatch(village,/squad-emblem-formal-v01\.png/);
});
