/* BT-HD02 — 전투 HD 도트 교체 경로: 아트 납품 SSOT(art-concepts/ART-DELIVERY.json) → 전투 HD 레지스트리(assets/pix/hd-sheets.js).
   새 원장·중복 카탈로그 없이 기존 납품 행과 binding만 읽는다(squad-next의 동결 컴파일러 compileAssets를 그대로 재사용:
   APPROVED_ASSET ∧ adoption APPROVED ∧ artReview PASS인 binding만, 파일 bytes·sha256·git blob·크기 검사 포함).
   그중 kind sprite이고 semantic.subjectId가 전투 아틀라스 시트 이름(art.js SHEETS)인 것이 전투 HD 원본이다.
   검수(파일 내용은 도구로만 읽고 텍스트로만 보고한다): 프레임 수 = 시트 프레임 수, 프레임 rect = 2 × (기존 논리 칸 + 외곽선 2), rect가 그림 안,
   프레임마다 그림이 있음, 알파 0/255만, anchor가 rect 안의 HD 정수 px, clip이 있는 프레임 id만 가리킴.
   통과한 파일은 assets/battle-art/hd/<assetKey>.png로 복사하고(sha256 재확인) 레지스트리를 쓴다.
   어셋 하나가 검수에 걸리면 그 어셋만 빠지고(예전 도트 유지) 이유를 출력한다 — 다른 어셋은 그대로 적용된다.

   node squad/tools/battle-hd.mjs           레지스트리·제품 파일 갱신
   node squad/tools/battle-hd.mjs --check   갱신할 것이 없는지 확인(어긋나면 exit 1, 테스트가 부른다)
   node squad/tools/battle-hd.mjs --propose <sheet> <png 경로> <열>x<행> [시작 열,행]
        납품 행 초안(JSON)을 출력한다: 프레임 rect(시트 프레임 순서 = 행 우선), 공통 접지 anchor(모든 프레임 알파 합의 가장 아래 줄 + 1,
        가로 가운데), clip(walk/idle 등 render.js FRAMES의 시트 묶음 그대로). review·binding은 승인 절차대로 따로 쓴다. */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DELIVERY = 'squad/art-concepts/ART-DELIVERY.json';
const SCHEMA = 'squad/work/base-remaster/ART-HANDOFF-SCHEMA.json';
const OUT_JS = 'squad/assets/pix/hd-sheets.js';
const OUT_DIR = 'squad/assets/battle-art/hd';
export const HD_SCALE = 2;   // ART-TECH-SPEC HD2 LOCK: 전투 HD 원본 = 기존 논리 칸의 2배

const sha256 = (b) => createHash('sha256').update(b).digest('hex');

/* 최소 PNG 디코더(8비트, 비월교차; 색 형식 0/2/3/4/6) → { w, h, data: RGBA Uint8Array } */
export function decodePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let p = 8, w = 0, h = 0, depth = 0, ct = 0, inter = 0, plte = null, trns = null;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; ct = d[9]; inter = d[12]; }
    else if (type === 'PLTE') plte = d;
    else if (type === 'tRNS') trns = d;
    else if (type === 'IDAT') idat.push(d);
    else if (type === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || inter !== 0) throw new Error(`unsupported PNG (bit depth ${depth}, interlace ${inter})`);
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct];
  if (!ch) throw new Error('unsupported PNG color type ' + ct);
  const raw = inflateSync(Buffer.concat(idat)), stride = w * ch, out = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= ch ? cur[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, i = x * ch;
      if (ct === 6) { out[o] = cur[i]; out[o + 1] = cur[i + 1]; out[o + 2] = cur[i + 2]; out[o + 3] = cur[i + 3]; }
      else if (ct === 2) { out[o] = cur[i]; out[o + 1] = cur[i + 1]; out[o + 2] = cur[i + 2]; out[o + 3] = 255; }
      else if (ct === 0) { out[o] = out[o + 1] = out[o + 2] = cur[i]; out[o + 3] = 255; }
      else if (ct === 4) { out[o] = out[o + 1] = out[o + 2] = cur[i]; out[o + 3] = cur[i + 1]; }
      else { const k = cur[i]; out[o] = plte[k * 3]; out[o + 1] = plte[k * 3 + 1]; out[o + 2] = plte[k * 3 + 2]; out[o + 3] = trns && k < trns.length ? trns[k] : 255; }
    }
    [prev, cur] = [cur, prev];
  }
  return { w, h, data: out };
}

/* 시트마다 기존 논리 그림(외곽선 전) 크기 */
async function sheetGeometry() {
  const { SHEETS, PAL } = await import(pathToFileURL(join(ROOT, 'squad/assets/pix/art.js')).href);
  const { frameRaster } = await import(pathToFileURL(join(ROOT, 'squad/assets/pix/raster.js')).href);
  return (name) => {
    const sh = SHEETS[name];
    if (!sh) return null;
    const pal = typeof sh.pal === 'string' ? PAL[sh.pal] : sh.pal;
    return sh.frames.map((f) => { const R = frameRaster(f, pal); return [R.w, R.h]; });
  };
}

/* 한 HD 원본의 검수. 통과하면 레지스트리 항목, 아니면 { error } */
export function intake(sheet, geo, img, animation, s = HD_SCALE) {
  if (!geo) return { error: `${sheet}: 전투 아틀라스 시트가 아니다` };
  const frames = animation?.frames || [];
  if (frames.length !== geo.length) return { error: `${sheet}: 프레임 ${frames.length}개 ≠ 시트 프레임 ${geo.length}개` };
  const ids = new Set(frames.map((f) => f.id));
  for (const c of animation.clips || []) for (const id of c.sequence) if (!ids.has(id)) return { error: `${sheet}: clip ${c.id}가 없는 프레임 ${id}를 가리킨다` };
  const out = [];
  for (let i = 0; i < frames.length; i++) {
    const { id, rect: [x, y, w, h], anchor: [nx, ny] } = frames[i];
    const [bw, bh] = geo[i];
    if (w !== s * (bw + 2) || h !== s * (bh + 2)) return { error: `${sheet}#${id}: rect ${w}×${h} ≠ ${s}×기존 칸 ${bw + 2}×${bh + 2}` };
    if (x < 0 || y < 0 || x + w > img.w || y + h > img.h) return { error: `${sheet}#${id}: rect가 그림(${img.w}×${img.h}) 밖` };
    const ax = nx * w, ay = ny * h;
    if (Math.abs(ax - Math.round(ax)) > 1e-6 || Math.abs(ay - Math.round(ay)) > 1e-6 || ax < 0 || ax > w || ay < 0 || ay > h) return { error: `${sheet}#${id}: anchor가 rect 안 정수 HD px가 아니다` };
    let solid = 0, partial = 0;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const a = img.data[(yy * img.w + xx) * 4 + 3];
      if (a === 255) solid++; else if (a) partial++;
    }
    if (!solid) return { error: `${sheet}#${id}: 빈 프레임` };
    if (partial) return { error: `${sheet}#${id}: 반투명 픽셀 ${partial}개(0/255만 받는다)` };
    out.push([x, y, w, h, Math.round(ax), Math.round(ay)]);
  }
  return { frames: out };
}

export async function build() {
  const { compileAssets } = await import(pathToFileURL(join(ROOT, 'squad-next/tools/content/lib/assets.mjs')).href);
  const delivery = JSON.parse(readFileSync(join(ROOT, DELIVERY), 'utf8'));
  const schema = JSON.parse(readFileSync(join(ROOT, SCHEMA), 'utf8'));
  const { assets } = compileAssets(delivery, { schema, scope: 'V3', deliveryPath: DELIVERY, repoRoot: ROOT });
  const geoOf = await sheetGeometry();
  const rows = new Map(delivery.assets.map((a) => [a.assetId, a]));
  const entries = [], errors = [], copies = [];
  for (const a of assets) {
    if (a.kind !== 'sprite' || a.use.kind !== 'asset') continue;
    const sheet = a.use.semantic.subjectId, geo = geoOf(sheet);
    if (!geo) continue;   // 전투 아틀라스 시트가 아닌 sprite(마을 등)
    const row = rows.get(a.use.renditionId);
    if (row.file.mime !== 'image/png') { errors.push(`${sheet}: PNG만 받는다(${row.file.mime})`); continue; }
    const buf = readFileSync(join(ROOT, row.file.path));
    const r = intake(sheet, geo, decodePNG(buf), a.use.animation);
    if (r.error) { errors.push(r.error); continue; }
    const file = `${OUT_DIR}/${a.id}.png`;
    copies.push({ from: row.file.path, to: file, sha256: a.use.file.sha256 });
    entries.push({ sheet, key: a.id, src: './' + file.slice('squad/'.length), sha256: a.use.file.sha256, w: a.use.file.width, h: a.use.file.height,
      region: a.use.semantic.regionId || '', s: HD_SCALE, frames: r.frames, demand: a.demand.demandId, asset: a.use.renditionId, approval: a.source.approvalRef || '' });
  }
  entries.sort((x, y) => (x.sheet < y.sheet ? -1 : 1));
  const dup = entries.find((e, i) => i && entries[i - 1].sheet === e.sheet);
  if (dup) throw new Error(`${dup.sheet}: 한 시트에 승인 HD 원본이 둘`);
  const js = `/* 생성 파일 — 손대지 말 것. node squad/tools/battle-hd.mjs가 ${DELIVERY}의 승인 binding(APPROVED_ASSET)에서 만든다.
   시트 이름 → 전투 HD 원본: 제품 파일(src)·크기·배율 s·프레임 [x, y, w, h, 접지 ax, ay](HD px, 시트 프레임 순서)·region(있으면 그 지역에 갈 때 불러온다).
   여기에 없는 시트는 예전 도트 그대로 그린다(pix/atlas.js, pix/hd.js). */
export const HD_SHEETS = {
${entries.map((e) => `  ${JSON.stringify(e.sheet)}: {
    key: ${JSON.stringify(e.key)}, src: ${JSON.stringify(e.src)},
    sha256: ${JSON.stringify(e.sha256)}, w: ${e.w}, h: ${e.h}, s: ${e.s}, region: ${JSON.stringify(e.region)},
    frames: [${e.frames.map((f) => `[${f.join(', ')}]`).join(', ')}],
    demand: ${JSON.stringify(e.demand)}, asset: ${JSON.stringify(e.asset)},
  },`).join('\n')}
};
`;
  return { js, copies, errors, entries };
}

export function propose(sheet, path, grid, start = '0,0') {
  const [cols, rowsN] = grid.split('x').map(Number), [c0, r0] = start.split(',').map(Number);
  const buf = readFileSync(join(ROOT, path)), img = decodePNG(buf);
  return sheetGeometry().then(async (geoOf) => {
    const geo = geoOf(sheet);
    if (!geo) throw new Error(sheet + ': 시트가 아니다');
    const { FRAMES } = await import(pathToFileURL(join(ROOT, 'squad/assets/render.js')).href).catch(() => ({ FRAMES: null }));
    const w = HD_SCALE * (geo[0][0] + 2), h = HD_SCALE * (geo[0][1] + 2);
    const rects = geo.map((_, i) => { const k = c0 + r0 * cols + i; return [(k % cols) * w, Math.floor(k / cols) * h, w, h]; });
    let foot = 0;
    for (const [x, y] of rects) for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (img.data[((y + yy) * img.w + x + xx) * 4 + 3] >= 128) foot = Math.max(foot, yy + 1);
    const ay = Math.round(foot / HD_SCALE) * HD_SCALE;   // 접지 줄(가장 아래 그림 줄의 아래 변)을 2 HD px 격자에
    const frames = rects.map((rect, i) => ({ id: `f${i}`, rect, anchor: [0.5, ay / h], durationMs: 100 }));
    const clips = [];
    if (FRAMES) for (const [group, v] of Object.entries(FRAMES)) {
      const list = Array.isArray(v.sheets) ? v.sheets : [];
      if (!list.includes(sheet)) continue;
      for (const [id, seq] of Object.entries(v)) if (id !== 'sheets' && Array.isArray(seq)) clips.push({ id, sequence: seq.map((n) => `f${n}`), loop: id === 'walk' || id === 'idle' });
    }
    return { file: { path, width: img.w, height: img.h, bytes: buf.length, sha256: sha256(buf) }, animation: { frames, clips }, footline: foot };
  });
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args[0] === '--propose') {
    console.log(JSON.stringify(await propose(args[1], args[2], args[3] || '3x2', args[4]), null, 2));
  } else {
    const { js, copies, errors, entries } = await build();
    for (const e of errors) console.error('HD 검수 제외: ' + e);
    const stale = [];
    const jsPath = join(ROOT, OUT_JS);
    if (!existsSync(jsPath) || readFileSync(jsPath, 'utf8') !== js) stale.push(OUT_JS);
    for (const c of copies) {
      const to = join(ROOT, c.to);
      if (!existsSync(to) || sha256(readFileSync(to)) !== c.sha256) stale.push(c.to);
    }
    if (args[0] === '--check') {
      if (stale.length) { console.error('HD 레지스트리가 납품 SSOT와 다르다: ' + stale.join(', ') + ' — node squad/tools/battle-hd.mjs'); process.exit(1); }
      console.log(`HD 레지스트리 일치: ${entries.map((e) => e.sheet).join(', ') || '(없음)'}`);
    } else {
      mkdirSync(join(ROOT, OUT_DIR), { recursive: true });
      for (const c of copies) {
        const buf = readFileSync(join(ROOT, c.from));
        if (sha256(buf) !== c.sha256) throw new Error(c.from + ': sha256 불일치');
        copyFileSync(join(ROOT, c.from), join(ROOT, c.to));
      }
      writeFileSync(jsPath, js);
      console.log(`HD 레지스트리: ${entries.map((e) => e.sheet).join(', ') || '(없음)'}${stale.length ? ' (갱신: ' + stale.join(', ') + ')' : ''}`);
    }
  }
}
