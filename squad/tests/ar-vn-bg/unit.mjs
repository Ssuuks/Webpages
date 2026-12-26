import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, mkdtempSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {catalogScenePresentation,narrativeSceneId} from '../../assets/domain/scene.js';
import {appCatalog} from '../../assets/app/catalog.js';
import {productNarrativeDefinitions} from '../../assets/catalog/narrative-product.js';
import {VN_STANDALONE_CG_ART} from '../../assets/vn-pose.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const defs = productNarrativeDefinitions();
const c01Ids=new Set(defs.map(narrativeSceneId));
const scenes = appCatalog.list('narrative-scene').map(narrativeSceneId).filter(id=>c01Ids.has(id)).map(id=>catalogScenePresentation(id,appCatalog));
const sw = readFileSync(root+'sw.js','utf8');

test('all C1 catalog frames resolve a cached WebP background and five-state expressions', () => {
  assert.equal(scenes.length,413);
  assert.equal(scenes.length,defs.length);
  const expressions=new Set(['normal','happy','sad','serious','signature']);
  for (const scene of scenes) {
    assert.ok(scene.catalogVisual,scene.id);
    assert.ok(scene.lines.length,scene.id);
    for (const line of scene.lines) {
      const visual=line.visual;
      assert.ok(visual?.background||visual?.cg,scene.id);
      for(const key of [visual.background,visual.cg].filter(Boolean)){
        if(key==='black'){assert.equal(visual.background,'black');continue;}
        const still=key===visual.cg && Object.hasOwn(VN_STANDALONE_CG_ART,key);
        const path=still?VN_STANDALONE_CG_ART[key]:'./assets/town/story-'+key+'.webp';
        assert.ok(existsSync(root+path),scene.id+' '+path);
        assert.ok(sw.includes("'"+path+"'"),scene.id+' cache '+path);
        const bytes=readFileSync(root+path);
        assert.equal(bytes.toString('ascii',0,4),'RIFF');
        assert.equal(bytes.toString('ascii',8,12),'WEBP');
      }
      for(const actor of visual.actors??[])assert.ok(expressions.has(actor.expression),scene.id+' '+actor.who);
    }
  }
});

test('standalone product export includes the official emblem and VN backgrounds', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'squad-product-'));
  try {
    const output = join(temp, 'export');
    const run = spawnSync(process.execPath, [join(root, 'tools/export-product.mjs'), output], {encoding:'utf8'});
    if (run.error?.code === 'EPERM') {
      t.skip('sandbox blocks child-process spawning; CI runner executes this check');
      return;
    }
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

test('join card consumes registered button art from an asset-relative stylesheet', () => {
  const index = readFileSync(root+'index.html','utf8');
  const skin = readFileSync(root+'assets/vn-surfaces.css','utf8');
  const ssd = readFileSync(root+'assets/ssd7.css','utf8');
  const registry = readFileSync(root+'assets/product-image-art.generated.css','utf8');
  assert.ok(index.includes('href="./assets/vn-surfaces.css"'));
  for (const style of ['gold','navy']) {
    const variable = '--product-assets-join-ui-button-'+style;
    assert.ok(!index.includes('var('+variable), 'inline CSS would resolve from squad/');
    for (const stylesheet of [skin,ssd]) {
      assert.ok(stylesheet.includes('var('+variable+',none)'),style+' registered art remains the top layer');
      assert.ok(stylesheet.includes(style==='gold'
        ? 'var('+variable+',none),linear-gradient'
        : 'var('+variable+',none) center / 100% 100% no-repeat,linear-gradient'),
        style+' keeps a visible fallback even before art loads');
    }
    const path = registry.match(new RegExp(variable+':url\\("([^"]+)"\\)'))?.[1];
    assert.ok(path && existsSync(join(root,'assets',path)), style+' registered asset');
    assert.ok(sw.includes("'./assets/"+path+"'"), style+' offline asset');
  }
});
