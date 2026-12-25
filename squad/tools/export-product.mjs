// Explicit distribution boundary for the standalone /squad/ game.
// Does not deploy, edit the checkout, or copy documents and development fixtures.
import { copyFile, lstat, mkdir, readFile, realpath, rm } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const outputArg = process.argv[2];
if (process.argv.length !== 3 || !outputArg) {
  throw new Error('Usage: node squad/tools/export-product.mjs NEW_OUTPUT_DIRECTORY | --list');
}
const sw = await readFile(resolve(source, 'sw.js'), 'utf8');
const shell = sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1];
const plates = sw.match(/const TOWN_PLATES = new Set\(\[([\s\S]*?)\]\./)?.[1];
const campMotions = sw.match(/const CAMP_MOTIONS = new Set\(\[([\s\S]*?)\]\./)?.[1];
const bustMotions = sw.match(/const BUST_ART = new Set\(\[([\s\S]*?)\]\./)?.[1];
if (!shell || !plates || !campMotions || !bustMotions) throw new Error('Cannot resolve service-worker runtime lists');
function entries(list) {
  list = list.replace(/\/\/[^\n]*/g, '');
  const paths = [...list.matchAll(/'(\.\/[^']*)'/g)].map(([, path]) => path.slice(2));
  if (!paths.length || list.replace(/'\.\/[^']*'|[\s,]/g, '')) {
    throw new Error('Expected explicit relative paths');
  }
  return paths.filter(Boolean);
}
// This product module is import-free. Loading it as ESM also resolves dir + name bindings.
const joinFile = await readFile(resolve(source, 'assets/join-art.js'));
const { JOIN_ART } = await import('data:text/javascript;base64,' + joinFile.toString('base64'));
const join = Object.values(JOIN_ART).flatMap(({ still, motion }) => {
  if (!still || !still.startsWith('./') || (motion && !motion.startsWith('./'))) {
    throw new Error('Expected local product join artwork');
  }
  return [still, motion].filter(Boolean).map(path => path.slice(2));
});
const paths = [...new Set([...entries(shell), ...entries(plates), ...entries(campMotions), ...entries(bustMotions), ...join, 'sw.js', 'assets/fonts/Jua-OFL.txt'])].sort();
const permitted = /^(?:index\.html|manifest\.webmanifest|sw\.js|assets\/fonts\/Jua-OFL\.txt|assets\/(?:[\w-]+\/)*[\w.-]+\.(?:js|css|webp|png|svg|woff)|art-concepts\/common-emblem\/squad-emblem-formal-v01\.png|art-concepts\/br-character\/[\w/-]+\.(?:webp|png))$/;
for (const path of paths) {
  if (path.split('/').some(part => part === '.' || part === '..') || !permitted.test(path)) throw new Error('Not a runtime file: ' + path);
  if (outputArg === '--list') continue;
  const input = resolve(source, path);
  if (!(await lstat(input)).isFile() || await realpath(input) !== input) {
    throw new Error('Expected a regular non-symlink file: ' + path);
  }
}

if (outputArg === '--list') {
  // The LLM Wiki inventory reads this exact distribution boundary; it does not copy product files.
  console.log(JSON.stringify(paths));
  process.exit(0);
}

const proposed = resolve(outputArg);
const output = resolve(await realpath(dirname(proposed)), relative(dirname(proposed), proposed));
const inSource = relative(source, output);
if (!inSource || (!isAbsolute(inSource) && inSource !== '..' && !inSource.startsWith('..' + sep))) {
  throw new Error('The output directory must be outside squad/');
}

await mkdir(output); // Must not exist, preventing stale files or overlays from being published.
try {
  for (const path of paths) {
    const target = resolve(output, 'squad', path);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(resolve(source, path), target);
  }
} catch (error) {
  await rm(output, { recursive: true, force: true });
  throw error;
}
console.log('Exported ' + paths.length + ' static product files under /squad/.');
