import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PRODUCT_IMAGE_ROLES } from '../../assets/product-image-art.generated.js';

const read = path => readFileSync(new URL('../../../' + path, import.meta.url));
const json = path => JSON.parse(read('squad/' + path));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('인연 CG 55편의 지문, 제품 경로, 오프라인 목록과 보호한 정본 해시가 일치한다', () => {
  const { assets } = json('art-concepts/ART-DELIVERY.json');
  const { entries } = json('work/base-remaster/narrative-intake.json');
  const scenes = json('art-concepts/bond-cg/focus/scenes.json');
  const processed = json('art-concepts/bond-cg/focus/manifest.json');
  const sw = read('squad/sw.js').toString();
  const bonds = entries.filter(e => /^br_\w+_bond_0[1-5]$/.test(e.id));
  assert.equal(bonds.length, 55);
  const seen = new Set();
  for (const entry of bonds) {
    const names = new Set(entry.visuals.map(v => v.cg).filter(Boolean));
    assert.ok(names.size, entry.id);
    for (const name of names) {
      const path = 'assets/town/story-' + name + '.webp';
      const asset = assets.find(a => a.file?.path === 'squad/' + path);
      assert.equal(asset?.semantic.sceneId, entry.id, name);
      assert.equal(asset.semantic.variant, name);
      assert.equal(PRODUCT_IMAGE_ROLES['product.assets.town.story-' + name], './' + path);
      assert.ok(sw.includes("'./" + path + "'"), path);
      const config = scenes[name];
      assert.equal(sha(read(asset.sourceRef.path)), config.sourceSha256, name);
      const product = read(asset.file.path);
      const keep = ['reference', 'keep'].includes(config.level);
      assert.equal(config.level === 'reference', name.startsWith('sprite-'));
      assert.equal(Object.hasOwn(processed, name), !keep, name);
      const record = keep ? config.previous : processed[name];
      assert.equal(sha(product), record.sha256, name);
      assert.equal(product.length, record.bytes, name);
      for (const key of ['sha256', 'bytes', 'gitBlobSha']) {
        assert.equal(asset.file[key], record[key], name);
      }
      seen.add(name);
    }
  }
  assert.equal(seen.size, 57);
  assert.deepEqual(seen, new Set(Object.keys(scenes)));
});
