// BT-HD01~02(2026-12-15): 전투 HD 도트 소비 경로와 교체 경로.
// HD01 — 2배 원본은 줄이지 않고 원본 rect → 논리 크기 목적지, 고화질·저화질 같은 접지점·같은 논리 내용 크기, 원본 없음·실패·규격 불일치는 예전 도트.
// HD02 — 납품 SSOT(ART-DELIVERY 승인 binding) → 생성 레지스트리(pix/hd-sheets.js)·제품 파일이 어긋나지 않는다, 검수 실패는 그 어셋만 뺀다.
// 브라우저 없이 Node에서 캔버스를 흉내 낸다(픽셀은 putImageData가 쓴 그대로 읽는다). 실제 기기 화면은 사용자 확인.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHEETS, PAL, OUT } from '../../assets/pix/art.js';
import { frameRaster, rgb } from '../../assets/pix/raster.js';
import { createAtlas, hdSheetSource } from '../../assets/pix/atlas.js';
import { createHDSource } from '../../assets/pix/hd.js';
import { HD_SHEETS, HD_ENV } from '../../assets/pix/hd-sheets.js';
import { decodePNG, encodePNG, intake, build, propose, deriveSheet, HD_SCALE } from '../../tools/battle-hd.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');   // squad/
const read = (rel) => fs.readFileSync(path.join(ROOT, rel));

/* 캔버스 흉내: 페이지마다 RGBA 저장소, putImageData는 (잘라) 복사한다 */
function stubDom() {
  const saved = { document: globalThis.document, ImageData: globalThis.ImageData, ric: globalThis.requestIdleCallback };
  globalThis.ImageData = class { constructor(a, w, h) { if (typeof a === 'number') { this.width = a; this.height = w; this.data = new Uint8ClampedArray(a * w * 4); } else { this.data = a; this.width = w; this.height = h; } } };
  globalThis.document = { createElement: () => {
    const c = { width: 0, height: 0, store: null };
    c.getContext = () => ({
      createImageData: (w, h) => new ImageData(w, h),
      putImageData(img, x, y, dx = 0, dy = 0, dw = img.width, dh = img.height) {
        if (!c.store) c.store = new Uint8ClampedArray(c.width * c.height * 4);
        for (let j = dy; j < dy + dh; j++) for (let i = dx; i < dx + dw; i++) {
          const s = (j * img.width + i) * 4, d = ((y + j) * c.width + x + i) * 4;
          for (let k = 0; k < 4; k++) c.store[d + k] = img.data[s + k];
        }
      },
    });
    return c;
  } };
  globalThis.requestIdleCallback = (fn) => setImmediate(() => fn({ timeRemaining: () => 40, didTimeout: false }));
  return () => { globalThis.document = saved.document; globalThis.ImageData = saved.ImageData; globalThis.requestIdleCallback = saved.ric; };
}
const px = (rel) => decodePNG(read(rel));
const srcOf = (name, file, frames) => { const img = px(file); return { s: HD_SCALE, px: { w: img.w, h: img.h, data: img.data }, frames }; };
const fixed = (map) => ({ get: (n) => map[n] || null });
/* 기록 칸의 픽셀(RGBA) 한 점 */
const pick = (r, x, y) => { const c = r.img, o = ((r.sy + y) * c.width + r.sx + x) * 4; return c.store ? [c.store[o], c.store[o + 1], c.store[o + 2], c.store[o + 3]] : [0, 0, 0, 0]; };
const ctxSpy = () => { const calls = []; return { calls, drawImage: (...a) => calls.push(a) }; };
const soldierSrc = () => srcOf('soldier', HD_SHEETS.soldier.src.replace('./', ''), HD_SHEETS.soldier.frames);

test('HD02 레지스트리: 납품 SSOT의 승인 binding에서 다시 만들면 hd-sheets.js·제품 파일과 같다(손으로 고친 원장 없음)', async () => {
  const { js, copies, errors, entries } = await build();
  assert.deepEqual(errors, [], '검수 제외 없음');
  assert.equal(read('assets/pix/hd-sheets.js').toString('utf8'), js, 'node squad/tools/battle-hd.mjs로 다시 만들 것');
  assert.ok(entries.length >= 1 && HD_SHEETS.soldier, '대표 어셋(1인 소총병)이 연결돼 있다');
  for (const c of copies) assert.ok(c.buf.equals(fs.readFileSync(path.join(ROOT, '..', c.to))), `${c.to}는 다시 만든 것과 같은 바이트`);
  for (const [sheet, e] of Object.entries(HD_SHEETS)) {
    const img = px(e.src.replace('./', ''));
    assert.deepEqual([img.w, img.h], [e.w, e.h], sheet);
    assert.ok(e.s === 1 || e.s === 2, sheet);
  }
  // 지역 판(P02~P06): 다섯 지역 모두 원경·중경·도로, 크기는 땅이 읽는 크기
  assert.deepEqual(Object.keys(HD_ENV).sort(), ['city', 'forest', 'lava', 'park', 'snow']);
  for (const [k, e] of Object.entries(HD_ENV)) for (const [l, w, h] of [['far', 96, 64], ['mid', 96, 32], ['road', 64, 64]]) {
    const img = px(e[l].src.replace('./', ''));
    assert.deepEqual([e[l].w, e[l].h, img.w, img.h], [w, h, w, h], k + ' ' + l);
  }
  // #422가 인수한 AP-BT 범주가 모두 연결돼 있다(병력·특수병·영웅·일반 적·정예·보스·필드·시설·길가 소품)
  for (const n of ['sq10', 'sq100', 'sq1000', 'medic', 'sniper', 'rocket', 'flame', 'hero_mungchi', 'hero_puppy', 'grunt', 'runner', 'brute', 'spit',
    'bt_foe_shield', 'bt_foe_thief', 'boss', 'boss_park', 'bt_field_wall', 'bt_field_cage', 'boulder', 'landmine', 'bt_fac_mortar', 'bt_env_snow_0', 'bt_env_park_2']) assert.ok(HD_SHEETS[n], n);
  // 승인 binding만: 레지스트리의 시트마다 납품 행이 APPROVED_ASSET로 묶여 있다
  const d = JSON.parse(read('art-concepts/ART-DELIVERY.json'));
  for (const [sheet, e] of Object.entries(HD_SHEETS)) {
    const b = d.bindings.find((x) => x.assetKey === e.key);
    assert.equal(b?.status, 'APPROVED_ASSET', sheet);
    const row = d.assets.find((x) => x.assetId === b.assetId);
    assert.equal(row.review.adoption, 'APPROVED'); assert.equal(row.review.artReview, 'PASS');
    assert.equal(row.semantic.subjectId, sheet, '시트 이름 = 기존 아트 ID(subjectId)');
    assert.ok(SHEETS[sheet], '기존 전투 아틀라스 시트');
  }
});

test('HD02 검수: 프레임 수·rect 크기(2×기존 칸)·그림 밖·빈 프레임·반투명·없는 clip 프레임은 그 어셋만 뺀다(던지지 않는다)', () => {
  // 프레임 계약(rect·anchor)까지 납품된 원본(A20 2× 소총병 3×2 칸)
  const img = px('art-concepts/remaster/v13/allies/soldier/soldier-density2x-test-v01.png');
  const geo = SHEETS.soldier.frames.map((f) => { const R = frameRaster(f, PAL[SHEETS.soldier.pal] || SHEETS.soldier.pal); return [R.w, R.h]; });
  const A20 = [[0, 0, 28, 28, 14, 28], [28, 0, 28, 28, 14, 28], [56, 0, 28, 28, 14, 28], [0, 28, 28, 28, 14, 28], [28, 28, 28, 28, 14, 28], [56, 28, 28, 28, 14, 28]];
  const good = { frames: A20.map((f, i) => ({ id: 'f' + i, rect: f.slice(0, 4), anchor: [f[4] / f[2], f[5] / f[3]], durationMs: 100 })), clips: [{ id: 'walk', sequence: ['f0', 'f1'], loop: true }] };
  assert.deepEqual(intake('soldier', geo, img, good).frames, A20);
  const bad = (mut) => { const a = structuredClone(good); mut(a); return intake('soldier', geo, img, a).error; };
  assert.match(bad((a) => a.frames.pop()), /프레임 5개/);
  assert.match(bad((a) => { a.frames[0].rect = [0, 0, 26, 26]; }), /≠ 2×기존 칸 14×14/);
  assert.match(bad((a) => { a.frames[5].rect = [60, 28, 28, 28]; }), /그림\(84×56\) 밖/);
  assert.match(bad((a) => { a.clips[0].sequence.push('f9'); }), /없는 프레임 f9/);
  assert.match(bad((a) => { a.frames[0].anchor = [0.51, 1]; }), /anchor/);
  const holes = { ...img, data: new Uint8Array(img.data) };
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) holes.data[(y * img.w + x) * 4 + 3] = 0;
  assert.match(intake('soldier', geo, holes, good).error, /빈 프레임/);
  holes.data[(3 * img.w + 30) * 4 + 3] = 90;
  assert.match(intake('soldier', geo, { ...holes }, good).error, /f[01]: (빈 프레임|반투명 픽셀 1개)/);
  assert.match(intake('nope', null, img, good).error, /시트가 아니다/);
});

test('HD03 자동 가공: 원본 그림만 납품(가로 같은 칸 = 시트 프레임 수)이면 계약 칸(2×기존 칸)에 맞춰 아래 가운데에 붙이고, 1배 원본은 s = 1', () => {
  const strip = (k, w, h, draw) => { const o = { w: w * k, h, data: new Uint8Array(w * k * h * 4) }; for (let f = 0; f < k; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (draw(x, y, f)) o.data.set([200, 100, 50, 255], ((y * o.w) + f * w + x) * 4); return o; };
  // 2× 원본(14×14 칸 → 28×28): 그림 20×24가 그대로(배율 1) 칸 아래 가운데에
  const geo = [[12, 12], [12, 12]];
  const a = deriveSheet(strip(2, 30, 30, (x, y) => x >= 5 && x < 25 && y >= 3 && y < 27), geo);
  assert.equal(a.s, 2); assert.deepEqual(a.frames, [[0, 0, 28, 28, 14, 28], [28, 0, 28, 28, 14, 28]]);
  const at = (d, x, y) => d.img.data[(y * d.img.w + x) * 4 + 3];
  assert.equal(at(a, 4, 27), 255); assert.equal(at(a, 23, 27), 255); assert.equal(at(a, 3, 27), 0); assert.equal(at(a, 4, 3), 0); assert.equal(at(a, 4, 4), 255);
  // 1배 원본(보스처럼 그림이 계약 칸의 절반 이하): s = 1, 키우지 않는다
  const b = deriveSheet(strip(2, 14, 14, (x, y) => y > 1), geo);
  assert.equal(b.s, 1); assert.deepEqual(b.frames, [[0, 0, 14, 14, 7, 14], [14, 0, 14, 14, 7, 14]]);
  // 넘치면 줄인다(가까운 픽셀) · 반투명은 0/255로
  const c = deriveSheet(strip(2, 30, 32, (x, y) => y > 0), geo);
  assert.equal(c.s, 2); assert.ok(c.img.data.every((v, i) => i % 4 !== 3 || v === 0 || v === 255));
  assert.match(deriveSheet(strip(1, 31, 10, () => true), geo).error, /나눌 수 없다/);
  // PNG 쓰기 → 읽기 같은 픽셀
  assert.deepEqual(decodePNG(encodePNG(a.img)).data, a.img.data);
});

test('HD01 소비: 1인 소총병 — HD 칸은 납품 원본 픽셀 그대로(줄였다 키우지 않는다), 원본 rect 28×28 → 논리 14×14, 고화질·저화질 같은 접지점', async () => {
  const undo = stubDom();
  try {
    const src = soldierSrc();
    const atlas = createAtlas({ hd: fixed({ soldier: src }) });
    const sh = atlas.sheet('soldier');
    assert.equal(sh.hd, true);
    for (let i = 0; i < sh.n; i++) {
      const r = atlas.get('soldier', i), h = r.hd, f = src.frames[i];
      assert.equal(h.s, 2);
      assert.deepEqual([h.w, h.h, h.ax, h.ay], [30, 30, 15, 29], 'HD 칸 = 원본 28×28 + 외곽선 1 HD px, 접지 = 원본 (14, 28)');
      assert.deepEqual([r.w, r.h, r.ax, r.ay], [16, 16, 8, 15], '저화질 칸 = 같은 원본 14×14 + 외곽선 1px, 같은 접지점');
      // HD 칸 안쪽 28×28 = 원본 픽셀(불투명) 그대로
      let same = 0, opaque = 0;
      for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
        const o = ((f[1] + y) * src.px.w + f[0] + x) * 4;
        if (src.px.data[o + 3] < 128) continue;
        opaque++;
        const p = pick(h, x + 1, y + 1);
        if (p[0] === src.px.data[o] && p[1] === src.px.data[o + 1] && p[2] === src.px.data[o + 2] && p[3] === 255) same++;
      }
      assert.ok(opaque > 100 && same === opaque, `프레임 ${i}: 원본 불투명 ${opaque}점 중 ${same}점 같음`);
      // 외곽선은 그림 밖 투명 칸에만(원본을 덮지 않는다)
      const o = rgb(OUT);
      assert.deepEqual(pick(h, 0, 0).slice(3), [0]);
      let ring = 0;
      for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { const p = pick(h, x, y); if (p[3] && p[0] === o[0] && p[1] === o[1] && p[2] === o[2]) ring++; }
      assert.ok(ring > 0, '외곽선');
    }
    // 그리기: 고화질(밀도 2)은 HD 칸을 원본 rect 그대로 논리 크기 목적지에, 저화질(밀도 1)은 1× 칸
    const x = 100.3, y = 200;
    for (const d of [2, 1]) {
      atlas.setDensity(d);
      const ctx = ctxSpy();
      atlas.draw(ctx, 'soldier', 0, x, y);
      const [img, sx, sy, sw, shh, dx, dy, dw, dh] = ctx.calls[0];
      if (d === 2) {
        assert.deepEqual([sw, shh, dw, dh], [30, 30, 15, 15], '원본 rect(HD px) → 논리 크기(HD px ÷ 2)');
        assert.equal(img, atlas.get('soldier', 0).hd.img);
        // 내용(외곽선 0.5 안쪽) = 논리 14×14, 발 아래 변 = y
        assert.equal(dx + 0.5, Math.round(x) - 7); assert.equal(dy + 0.5 + 14, y);
      } else {
        assert.deepEqual([sw, shh, dw, dh], [16, 16, 16, 16]);
        assert.equal(dx + 1, Math.round(x) - 7); assert.equal(dy + 1 + 14, y);
      }
    }
    // 개발용 비교 끄개: 끄면 예전 도트로 다시 굽고(예전 아틀라스와 같은 크기·앵커), 켜면 HD로 돌아온다
    atlas.setDensity(2);
    await new Promise((done) => atlas.setHD(false, done));
    const legacy0 = createAtlas().get('soldier', 0), off = atlas.get('soldier', 0);
    assert.ok(!atlas.isHD('soldier') && !off.hd);
    assert.deepEqual([off.w, off.h, off.ax, off.ay], [legacy0.w, legacy0.h, legacy0.ax, legacy0.ay]);
    const ctx = ctxSpy(); atlas.draw(ctx, 'soldier', 0, x, y);
    assert.equal(ctx.calls[0][7], legacy0.w);
    await new Promise((done) => atlas.setHD(true, done));
    assert.ok(atlas.isHD('soldier') && atlas.get('soldier', 0).hd);
    // blit(왼쪽 위 기준)도 같은 접지점
    const r = atlas.get('soldier', 0), c2 = ctxSpy();
    atlas.blit(c2, r, 50, 60);
    assert.deepEqual(c2.calls[0].slice(5), [50 + r.ax - 7.5, 60 + r.ay - 14.5, 15, 15]);
    // 총구 불꽃 원점(mx·my) = 예전 논리 칸 기준점: 접지점에서 예전과 같은 자리
    const legacy = createAtlas().get('soldier', 0);
    assert.deepEqual([r.mx, r.my], [legacy.ax, legacy.ay]);
    // 변형: 다친 색(hurt)은 원본 음영을 두고 색만 옮긴다(같은 모양, 다른 색)
    const hurt = atlas.get('soldier', 0, 0, 'hurt');
    assert.ok(hurt.hd && hurt !== r);
    let diff = 0;
    for (let yy = 0; yy < 30; yy++) for (let xx = 0; xx < 30; xx++) {
      const a = pick(r.hd, xx, yy), b = pick(hurt.hd, xx, yy);
      assert.equal(!!a[3], !!b[3], '같은 실루엣');
      if (a[3] && (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2])) diff++;
    }
    assert.ok(diff > 0, '다친 색');
    assert.equal(atlas.lateBakes, 0);
  } finally { undo(); }
});

test('HD01 먼 단계(LOD)·번쩍임: 원본에서 바로 줄이고, 단계마다 HD·1× 칸이 같은 논리 접지점(일반 적 대표 grunt 2× 원본으로)', async () => {
  const undo = stubDom();
  try {
    const p = await propose('grunt', 'squad/art-concepts/remaster/v13/enemies/grunt/grunt-density2x-test-v01.png', '3x2');
    const frames = p.animation.frames.map((f) => [...f.rect, f.anchor[0] * f.rect[2], f.anchor[1] * f.rect[3]]);
    const atlas = createAtlas({ hd: fixed({ grunt: srcOf('grunt', 'art-concepts/remaster/v13/enemies/grunt/grunt-density2x-test-v01.png', frames) }) });
    const sh = atlas.sheet('grunt');
    assert.equal(sh.hd, true);
    assert.deepEqual(sh.lods, SHEETS.grunt.lod, '단계 수는 예전 그대로');
    for (let st = 0; st < sh.lods.length; st++) {
      const r = atlas.get('grunt', 0, st), h = r.hd;
      assert.ok(h, '단계 ' + st);
      assert.equal(h.ax % 1, 0); assert.equal(r.ax % 1, 0);
      // HD 칸 접지(외곽선 1 HD px 안쪽) ÷ 2 = 1× 칸 접지(외곽선 1px 안쪽)
      assert.equal((h.ax - 1) / 2, r.ax - 1); assert.equal((h.ay - 1) / 2, r.ay - 1);
      if (st > 0) assert.ok(h.w < atlas.get('grunt', 0, 0).hd.w, '먼 단계는 작다');
    }
    assert.ok(atlas.get('grunt', 0, 0, 'white').hd, '번쩍임(흰 실루엣)도 HD 칸');
    assert.ok(atlas.get('grunt', 0, 0, 'a').hd && atlas.get('grunt', 0, 0, 'b').hd, '무리 변형 a·b');
  } finally { undo(); }
});

test('HD01 대체: 원본 없음·프레임 수/크기 불일치는 그 시트만 예전 도트, 못 불러온 원본은 다시 요청하지 않는다', async () => {
  const undo = stubDom();
  try {
    const src = soldierSrc();
    assert.equal(hdSheetSource('soldier', { ...src, frames: src.frames.slice(1) }), null, '프레임 수');
    assert.equal(hdSheetSource('soldier', { ...src, frames: src.frames.map((f) => [f[0], f[1], 26, 26, 13, 26]) }), null, '크기');
    assert.equal(hdSheetSource('soldier', { ...src, s: 1 }), null, '배율');
    const atlas = createAtlas({ hd: fixed({ soldier: { ...src, frames: src.frames.slice(1) } }) });
    const legacy = createAtlas();
    const r = atlas.get('soldier', 0), l = legacy.get('soldier', 0);
    assert.equal(r.hd, undefined);
    assert.deepEqual([r.w, r.h, r.ax, r.ay], [l.w, l.h, l.ax, l.ay], '예전 칸 그대로');
    assert.equal(atlas.get('sq10', 0).hd, undefined, '레지스트리에 없는 시트는 예전 도트(섞어 그리기)');
    // 불러오기 실패·크기 다름: null로 기억, 두 번 요청하지 않는다
    let calls = 0;
    const hs = createHDSource(HD_SHEETS, { loadImage: () => { calls++; return Promise.reject(new Error('404')); } });
    assert.deepEqual(await hs.load(['soldier']), []);
    assert.deepEqual(await hs.load(['soldier']), []);
    assert.equal(calls, 1); assert.equal(hs.get('soldier'), null); assert.deepEqual(hs.failed, ['soldier']);
    const wrong = createHDSource(HD_SHEETS, { loadImage: () => Promise.resolve({ w: 10, h: 10, data: new Uint8Array(400) }) });
    await wrong.load(['soldier']);
    assert.equal(wrong.get('soldier'), null, '크기가 레지스트리와 다르면 쓰지 않는다');
    const off = createHDSource(HD_SHEETS, { enabled: false });
    assert.deepEqual(off.boot(), []); assert.deepEqual(await off.load(['soldier']), []);
    // 이미 예전 도트로 구운 뒤 원본이 오면 쉬는 틈에 그 시트만 다시 굽는다(준비 뒤 굽기 0)
    const ok = createHDSource(HD_SHEETS, { loadImage: () => Promise.resolve(src.px) });
    const late = createAtlas({ hd: ok });
    await new Promise((res) => late.bakeIdle(['soldier', 'grunt'], res));
    assert.equal(late.sealed, true); assert.equal(late.isHD('soldier'), false);
    assert.deepEqual(await ok.load(['soldier']), ['soldier']);
    await new Promise((res) => late.refresh(ok.loaded, res));
    assert.equal(late.isHD('soldier'), true); assert.equal(late.isHD('grunt'), false);
    assert.equal(late.lateBakes, 0, '그리는 중 굽기 0');
    assert.equal(late.refresh(['soldier']), 0, '이미 HD면 다시 굽지 않는다');
  } finally { undo(); }
});

test('HD 배포: 오프라인 캐시에 HD 모듈·지역 없는 원본이 있고 버전 세 곳이 같다, 시뮬레이션은 그림 모듈을 모른다', () => {
  const sw = read('sw.js').toString('utf8');
  const shell = new Set([...sw.matchAll(/'\.\/([^']+)'/g)].map((m) => m[1]));
  for (const f of ['assets/pix/hd.js', 'assets/pix/hd-sheets.js']) assert.ok(shell.has(f), f);
  for (const e of Object.values(HD_SHEETS)) if (!e.region) assert.ok(shell.has(e.src.replace('./', '')), e.src);
  const ver = read('assets/patch.js').toString('utf8').match(/ver: '([^']+)'/)[1];
  assert.ok(sw.includes(`const VERSION = 'squad-v${ver}';`));
  assert.ok(read('RULES.md').toString('utf8').split('\n')[0].includes('v' + ver));
  const core = read('assets/core.js').toString('utf8');
  assert.ok(!/pix\/hd|hd-sheets|atlas\.js/.test(core), '규칙(core)은 그림 해상도와 무관');
});

test('HD04 비교는 기존 Test Lab: 실제 전투에 도트·화질 즉시 전환, 도트 탭은 시트 목록을 손으로 적지 않는다(TL-CONTRACT)', () => {
  const index = read('testlab/index.html').toString('utf8'), combat = read('testlab/combat.js').toString('utf8');
  for (const id of ['hdArt', 'lowq']) {
    assert.ok(index.includes(`id="${id}"`), id);
    assert.ok(new RegExp(`fields=\\[[^\\]]*'${id}'`).test(combat), id + ' 조건 URL');
  }
  assert.ok(/renderer\.setHD\(\$\('hdArt'\)\.checked\)/.test(combat) && /renderer\.setQuality\(\$\('lowq'\)\.checked\?'low':'high'\)/.test(combat));
  for (const p of ['testlab/index.html', 'testlab/art.html', 'testlab/vn.html']) assert.ok(read(p).toString('utf8').includes('./testlab/hd.html'), p + ' 탭');
  const hd = read('testlab/hd.html').toString('utf8');
  assert.ok(hd.includes('hdSrc.names()') && hd.includes('Object.keys(SHEETS)'), '자동 발견');
  const literal = Object.keys(SHEETS).filter((n) => new RegExp(`['"]${n}['"]`).test(hd));
  assert.deepEqual(literal, [], '시트 ID를 손으로 적지 않는다');
  assert.ok(!fs.existsSync(path.join(ROOT, 'hd-preview.html')) && !read('sw.js').toString('utf8').includes('testlab/'), '개발 화면은 제품 캐시 밖');
});
