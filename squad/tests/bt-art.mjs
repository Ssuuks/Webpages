import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {BT_SPRITES, BT_ENV, btRaster, unpackPixels} from '../assets/pix/bt-art.js';
import {SHEETS, BIOME} from '../assets/pix/art.js';

test('AP-BT 후보의 원본, 프레임, HD2와 저사양 픽셀을 읽을 수 있다', () => {
  for (const [name,s] of Object.entries(BT_SPRITES)) {
    assert.ok(existsSync(fileURLToPath(new URL('../../'+s.source,import.meta.url))),name);
    assert.equal(s.high.frames.length,s.low.frames.length,name);
    for (let i=0;i<s.high.frames.length;i++) {
      const hi=btRaster(name,i), lo=btRaster(name,i,false);
      assert.equal(hi.w,s.size[0]*s.scale,name);
      assert.equal(hi.h,s.size[1]*s.scale,name);
      assert.equal(lo.w,s.size[0],name);
      assert.equal(lo.h,s.size[1],name);
      assert.ok(hi.a.some(Boolean) && lo.a.some(Boolean),name);
    }
  }
});

test('지역 환경과 전투 시트의 슬롯이 연결된다', () => {
  for (const region of ['snow','city','forest','lava','park']) {
    const e=BT_ENV[BIOME[region].terrainArt];
    assert.ok(e,region);
    for (const [plane,w,h] of [[e.far,96,64],[e.mid,96,32],[e.road,64,64]]) {
      assert.equal(unpackPixels(plane,0,w,h).a.length,w*h);
    }
    for (let i=0;i<3;i++) assert.ok(SHEETS['bt_env_'+region+'_'+i]);
  }
  for (const [name,sheet] of Object.entries(SHEETS)) {
    if (!name.startsWith('bt_foe_')) continue;
    assert.equal(BT_SPRITES[name].high.frames.length,sheet.frames.length,name);
  }
  for (const name of ['bt_foe_leap','bt_foe_parade']) assert.equal(BT_SPRITES[name],undefined);
});
