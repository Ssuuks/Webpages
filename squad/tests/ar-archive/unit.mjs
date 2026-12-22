// squad/archive/ holds retired code and art. The product and its offline list must never reach into it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const squad = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, squad), 'utf8');

test('product files and the offline list do not reference squad/archive', () => {
  const sources = readdirSync(new URL('assets/', squad), {recursive: true})
    .map((file) => 'assets/' + file.replaceAll('\\', '/')).filter((file) => /\.(?:js|css)$/.test(file));
  assert.ok(sources.length > 150);
  for (const file of [...sources, 'index.html', 'sw.js', 'manifest.webmanifest']) {
    assert.doesNotMatch(read(file), /(?:\.\/|['"(])archive\//, file);
  }
});

test('archived modules only import files that still exist', () => {
  const dir = new URL('archive/', squad);
  const files = readdirSync(dir, {recursive: true}).map((file) => file.replaceAll('\\', '/'))
    .filter((file) => /^(?:assets|tests|tools)\/.*\.m?js$/.test(file));
  assert.ok(files.length > 15);
  for (const file of files) {
    const url = new URL(file, dir);
    for (const [, path] of readFileSync(url, 'utf8').matchAll(/^(?:import|export)\b[^'"]*?\bfrom\s+['"](\.[^'"]+)['"]/gm)) {
      assert.doesNotThrow(() => readFileSync(new URL(path, url)), file + ' -> ' + path);
    }
  }
});
