/* 73절: Claude 아티팩트로 올릴 묶음을 만든다 — node squad/archive/tools/artifact.mjs <나갈 폴더>
   index.html에서 문서 뼈대(doctype · html · head · body 태그 · viewport)를 걷어 낸 page.html과 assets/ 사본.
   아티팩트가 뼈대를 씌우고, 판이 끝날 때마다 main.js shipLog가 그 아티팩트의 db(logs)에 기록을 올린다 */
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const out = path.resolve(process.argv[2] || 'squad-artifact');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html
  .replace(/^<!DOCTYPE html>\s*/i, '')
  .replace(/<html[^>]*>\s*/i, '').replace(/<head>\s*/i, '').replace(/<\/head>\s*/i, '').replace(/<body>\s*/i, '')
  .replace(/<\/body>\s*/i, '').replace(/<\/html>\s*/i, '')
  .replace(/<meta charset="utf-8">\s*/i, '').replace(/<meta name="viewport"[^>]*>\s*/i, '')
  .replace(/<link rel="manifest"[^>]*>\s*/i, '');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'page.html'), html);
const files = {};
const walk = (d) => { for (const f of fs.readdirSync(path.join(root, d))) { const r = path.join(d, f); if (fs.statSync(path.join(root, r)).isDirectory()) walk(r); else { fs.mkdirSync(path.join(out, d), { recursive: true }); fs.copyFileSync(path.join(root, r), path.join(out, r)); files[r] = path.join(out, r); } } };
walk('assets');
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify(files, null, 1));
console.log(`${out}/page.html + ${Object.keys(files).length} files`);
