/* 미소녀 영웅 그림 검사 — node --test squad/tests/heroines.mjs
   (얼굴 30×30 · 2장, 뒷모습 16×20, 스킬 장) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROINE_SHEETS, OUT as KIT_OUT } from '../../assets/pix/heroines.js';
import { SHEETS, OUT, HERO_ART, ANIM } from '../../assets/pix/art.js';
import { frameRaster, outline } from '../../assets/pix/raster.js';
import { SEMANTIC, deltaE } from './look.mjs';
import { HEROES } from '../../assets/roster.js';

const ids = Object.keys(HEROES);

test('영웅 그림 어디에도 의미 빨강(나쁨)과 가까운 색이 없다', () => {
  for (const name of Object.keys(HEROINE_SHEETS)) {
    const sh = HEROINE_SHEETS[name];
    const used = new Set();
    for (const fr of sh.frames) for (const r of fr) for (const ch of r) if (sh.pal[ch]) used.add(sh.pal[ch]);
    for (const c of used) for (const r of SEMANTIC.bad) assert.ok(deltaE(c, r) >= 20, `${name}: ${c} ~ ${r}`);
  }
});

test('스킬 장(11·12)은 걷기와 다르고 둘끼리도 다르다(나비는 반동으로 1px 내려간다)', () => {
  const diff = (a, b) => { let n = 0; for (let y = 0; y < 20; y++) for (let x = 0; x < 16; x++) if (a[y][x] !== b[y][x]) n++; return n; };
  for (const id of ids) {
    const f = SHEETS[HERO_ART[id].back].frames;
    assert.ok(diff(f[0], f[11]) >= 12, `${id} 스킬 장이 걷기와 거의 같다`);
    assert.ok(diff(f[11], f[12]) >= 4, `${id} 스킬 두 장이 거의 같다`);
  }
});
