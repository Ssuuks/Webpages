import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, mkdtempSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SCENES} from '../../assets/story.js';
import {SCENE_ART, SCENE_CUTS, sceneBackground} from '../../assets/settlementart.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const scenes = [...SCENES, ...productNarrativeDefinitions({city:36,forest:56,volcano:76})
  .map(d => ({id:d.id, lines:d.data.frames}))];
const sw = readFileSync(root+'sw.js','utf8');
test('C1 scenes resolve a cached WebP background', () => {
  for (const scene of scenes) {
    assert.ok(SCENE_ART[scene.id], scene.id);
    for (const line of scene.lines) {
      const key = sceneBackground(scene, line);
      const path = './assets/town/story-'+key+'.webp';
      assert.ok(existsSync(root+path), scene.id+' '+path);
      assert.ok(sw.includes("'"+path+"'"), scene.id+' cache '+path);
      const bytes = readFileSync(root+path);
      assert.equal(bytes.toString('ascii',0,4),'RIFF');
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
    }
  }
});
test('scene cuts use original manuscript indices and survive filtered lines', () => {
  for (const [id,cuts] of Object.entries(SCENE_CUTS)) {
    const scene=scenes.find(s=>s.id===id);
    assert.ok(scene,id);
    let previous=-1;
    for(const [index,key] of cuts) {
      assert.ok(index>previous && index<scene.lines.length,id);
      assert.equal(sceneBackground(scene, {...scene.lines[index]}),key,id);
      previous=index;
    }
  }
  const fox=scenes.find(s=>s.id==='join_fox');
  assert.equal(sceneBackground(fox,fox.lines[2]),'p01-rest-interior');
  assert.equal(SCENE_ART.br_fox_discover,'p01-rest-stop');
});


test('standalone product export includes the official emblem and VN backgrounds', () => {
  const temp = mkdtempSync(join(tmpdir(), 'squad-product-'));
  try {
    const output = join(temp, 'export');
    const run = spawnSync(process.execPath, [join(root, 'tools/export-product.mjs'), output], {encoding:'utf8'});
    assert.equal(run.status, 0, run.error?.message ?? run.stderr);
    const product = join(output, 'squad');
    for (const path of ['art-concepts/common-emblem/squad-emblem-formal-v01.png', 'assets/town/story-p01-rest-stop.webp']) {
      assert.deepEqual(readFileSync(join(product, path)), readFileSync(join(root, path)), path);
    }
    assert.ok(!existsSync(join(product, 'art-concepts/common-emblem/manifest.json')));
    assert.ok(!existsSync(join(product, 'art-concepts/ap-vn-bg/reserve')));
  } finally {
    rmSync(temp, {recursive:true, force:true});
  }
});
