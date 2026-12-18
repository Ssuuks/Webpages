import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { decodePNG, encodePNG } from '../../../../../../tools/battle-hd.mjs';

const root = process.cwd();
const base = 'squad/art-concepts/remaster/batches/BT-ART-01/ap2/s05';
const standardDir = 'squad/art-concepts/battle/sprite-standard';

// Every entry has its own reviewed source crop and follows manifest frame order.
// Six-frame masters use 3x2 cells; eight-frame masters use 4x2 cells.
const targets = [
  { sheet: 'soldier', grid: [3, 2], master: 'source/soldier-s05-master-r01.png', crop: [44, 12, 400, 480], product: 'product/soldier-s05-hd2-r01.png' },
  { sheet: 'sq10', grid: [3, 2], master: 'source/sq10-s05-master-r01.png', crop: [56, 10, 400, 480], product: 'product/sq10-s05-hd2-r01.png' },
  { sheet: 'sq100', grid: [3, 2], master: 'source/sq100-s05-master-r01.png', crop: [0, 0, 512, 512], product: 'product/sq100-s05-hd2-r01.png' },
  { sheet: 'sq1000', grid: [3, 2], master: 'source/sq1000-s05-master-r01.png', crop: [20, 30, 472, 452], product: 'product/sq1000-s05-hd2-r01.png' },
  { sheet: 'medic', standardSheet: 'soldier', grid: [3, 2], master: 'source/medic-s05-master-r01.png', crop: [0, 0, 512, 512], product: 'product/medic-s05-hd2-r01.png' },
  { sheet: 'sniper', standardSheet: 'soldier', grid: [3, 2], master: 'source/sniper-s05-master-r01.png', crop: [0, 0, 512, 512], product: 'product/sniper-s05-hd2-r01.png' },
  { sheet: 'rocket', grid: [4, 2], master: 'source/rocket-s05-master-r01.png', crop: [0, 10, 384, 490], product: 'product/rocket-s05-hd2-r01.png' },
  { sheet: 'flame', grid: [4, 2], master: 'source/flame-s05-master-r01.png', crop: [0, 10, 384, 490], product: 'product/flame-s05-hd2-r01.png' },
];

const manifest = JSON.parse(fs.readFileSync(path.join(root, standardDir, 'manifest.json'), 'utf8'));
function hash(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }

for (const item of targets) {
  const standardSheet = item.standardSheet || item.sheet;
  const standard = manifest.sheets.find((row) => row.sheet === standardSheet);
  if (!standard) throw new Error(`${item.sheet}: missing ${standardSheet} standard row`);
  const standardImg = decodePNG(fs.readFileSync(path.join(root, standardDir, `${standardSheet}.png`)));
  if (standardImg.w !== standard.size[0] || standardImg.h !== standard.size[1]) throw new Error(`${item.sheet}: standard PNG size mismatch`);
  const masterPath = path.join(root, base, item.master);
  const productPath = path.join(root, base, item.product);
  const sourceBytes = fs.readFileSync(masterPath);
  const source = decodePNG(sourceBytes);
  if (source.w !== 1536 || source.h !== 1024) throw new Error(`${item.sheet}: master must be 1536x1024`);
  const [columns, rows] = item.grid;
  if (source.w % columns || source.h % rows || columns * rows !== standard.frames.length) throw new Error(`${item.sheet}: storyboard grid mismatch`);
  const cellW = source.w / columns, cellH = source.h / rows;
  const storyboard = Array.from({ length: standard.frames.length }, (_, i) => [i % columns * cellW, Math.floor(i / columns) * cellH, cellW, cellH]);
  const [cropX, cropY, cropW, cropH] = item.crop;
  const target = { w: standard.size[0], h: standard.size[1], data: new Uint8Array(standard.size[0] * standard.size[1] * 4) };
  const frameReview = [];

  for (let frame = 0; frame < standard.frames.length; frame++) {
    const [cellX, cellY, cellW, cellH] = storyboard[frame];
    if (cropX < 0 || cropY < 0 || cropX + cropW > cellW || cropY + cropH > cellH) throw new Error(`${item.sheet}: source crop outside cell`);
    const [rx, ry, rw, rh] = standard.frames[frame].rect;
    if (rx < 0 || ry < 0 || rx + rw > target.w || ry + rh > target.h) throw new Error(`${item.sheet}: standard rect outside sheet`);
    const tile = new Uint8Array(rw * rh * 4);

    // Area-resample each explicitly mapped source cell and crop into its manifest rect.
    for (let oy = 0; oy < rh; oy++) for (let ox = 0; ox < rw; ox++) {
      const ax = cellX + cropX + ox * cropW / rw, bx = cellX + cropX + (ox + 1) * cropW / rw;
      const ay = cellY + cropY + oy * cropH / rh, by = cellY + cropY + (oy + 1) * cropH / rh;
      let rr = 0, gg = 0, bb = 0, aa = 0, area = 0;
      for (let sy = Math.floor(ay); sy < Math.ceil(by); sy++) for (let sx = Math.floor(ax); sx < Math.ceil(bx); sx++) {
        const weight = (Math.min(bx, sx + 1) - Math.max(ax, sx)) * (Math.min(by, sy + 1) - Math.max(ay, sy));
        if (weight <= 0) continue;
        const i = (sy * source.w + sx) * 4, a = source.data[i + 3] * weight;
        rr += source.data[i] * a; gg += source.data[i + 1] * a; bb += source.data[i + 2] * a; aa += a; area += weight;
      }
      const d = (oy * rw + ox) * 4;
      if (aa > 0) {
        tile[d] = Math.round(rr / aa); tile[d + 1] = Math.round(gg / aa); tile[d + 2] = Math.round(bb / aa);
        // Product contract is binary alpha; faint generated matte pixels are discarded.
        tile[d + 3] = Math.round(aa / area) >= 128 ? 255 : 0;
      }
    }

    let minX = rw, maxX = -1, bottom = -1, standardBottom = -1;
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
      if (tile[(y * rw + x) * 4 + 3]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); bottom = Math.max(bottom, y); }
      if (standardImg.data[((ry + y) * standardImg.w + rx + x) * 4 + 3]) standardBottom = Math.max(standardBottom, y);
    }
    if (maxX < 0 || standardBottom < 0) throw new Error(`${item.sheet}: empty source or standard frame ${frame}`);
    const anchor = standard.frames[frame].anchor;
    const dx = Math.round(anchor[0] - (minX + maxX + 1) / 2);
    const dy = standardBottom - bottom;
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
      const tx = x + dx, ty = y + dy;
      if (tx < 0 || tx >= rw || ty < 0 || ty >= rh) continue;
      const si = (y * rw + x) * 4, di = ((ry + ty) * target.w + rx + tx) * 4;
      target.data.set(tile.subarray(si, si + 4), di);
    }
    frameReview.push({ id: standard.frames[frame].id, rect: standard.frames[frame].rect, anchor, sourceCell: storyboard[frame], sourceCrop: item.crop, horizontalAlignPx: dx, groundAlignPx: dy, productBottom: standardBottom });
  }

  for (let i = 0; i < target.data.length; i += 4) if (!target.data[i + 3]) target.data.fill(0, i, i + 4);
  const productBytes = encodePNG(target);
  fs.mkdirSync(path.dirname(productPath), { recursive: true });
  fs.writeFileSync(productPath, productBytes);
  let transparent = 0, opaque = 0, partial = 0;
  for (let i = 3; i < target.data.length; i += 4) {
    if (target.data[i] === 0) transparent++;
    else if (target.data[i] === 255) opaque++;
    else partial++;
  }
  console.log(JSON.stringify({ sheet: item.sheet, standardSheet, source: item.master, sourceBytes: sourceBytes.length, sourceSha256: hash(sourceBytes), product: item.product, productBytes: productBytes.length, productSha256: hash(productBytes), productSize: [target.w, target.h], alpha: { transparent, opaque, partial }, frames: frameReview }));
}
