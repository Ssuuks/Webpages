// BT-S01~03(2026-12-15): 전투 스프라이트 제작 표준.
// S01 — 현행 소비 규격표는 실행 코드에서 생성되고(render.js FRAMES·TIER·프레임 선택 코드·art.js·hd-sheets.js), 코드가 바뀌면 --check가 잡는다.
// S02/S03 — 표준 시트는 기존 납품 검수(battle-hd intake)를 통과하고, 제품 아틀라스 HD 경로로 구워지며, 걷기 4박(앞뒤 보폭·접지 교대·들린 박에 몸 오르내림)을 지킨다.
// 검수 화면 — Test Lab은 manifest로 자동 발견(ID 목록 없음, TL-CONTRACT), 제품 렌더러는 기본 원본 그대로.
// 브라우저 없이 Node에서 캔버스를 흉내 낸다. 실제 화면 재생은 사람 눈 확인(HOLD).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHEETS } from '../../assets/pix/art.js';
import { createAtlas } from '../../assets/pix/atlas.js';
import { createHDSource } from '../../assets/pix/hd.js';
import { decodePNG } from '../../tools/battle-hd.mjs';
import { loadEngine, buildSheets, specWithAsis, verifySheet, driftErrors, STD_DIR, SPEC } from '../../tools/bt-sprite.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');   // squad/
const REPO = path.resolve(ROOT, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel));
const STD = 'art-concepts/battle/sprite-standard/';
const manifest = JSON.parse(read(STD + 'manifest.json'));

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

test('S01·S03 생성물: 다시 만들면 표준 시트·manifest·규격서 자동 블록이 파일과 같고, render.js 프레임 선택 코드가 그대로다(--check)', async () => {
  const E = await loadEngine();
  assert.deepEqual(driftErrors(E), [], '프레임 선택 코드가 바뀌면 규격서를 다시 본다');
  const { files, manifest: m } = buildSheets(E);
  const errs = [];
  for (const ent of m.sheets) for (const e of verifySheet(E, ent, files.get(`${STD_DIR}/${ent.files.png}`))) errs.push(`${ent.sheet}: ${e}`);
  assert.deepEqual(errs, [], '기존 납품 검수(intake)·총구 칸·연속 중복 프레임');
  files.set(SPEC, Buffer.from(specWithAsis(E, fs.readFileSync(path.join(REPO, SPEC), 'utf8'), { files, manifest: m })));
  for (const [rel, buf] of files) assert.ok(buf.equals(fs.readFileSync(path.join(REPO, rel))), `${rel}: node squad/tools/bt-sprite.mjs로 다시 만들 것`);
  const spec = fs.readFileSync(path.join(REPO, SPEC), 'utf8');
  for (const k of ['ASIS', 'STD']) assert.ok(spec.includes(`<!-- BT-SPRITE:${k}:BEGIN`) && spec.includes(`<!-- BT-SPRITE:${k}:END -->`), k);
});

test('S03 manifest: 표준은 참조물(STANDARD_REFERENCE), 파일 해시가 맞고, 모든 프레임이 제품과 같은 rect·시트 공통 anchor', () => {
  assert.equal(manifest.role, 'STANDARD_REFERENCE');
  assert.equal(manifest.sheets.length, 31);
  for (const s of manifest.sheets) {
    const png = read(STD + s.files.png), img = decodePNG(png);
    assert.deepEqual([img.w, img.h], s.size, s.sheet);
    for (const k of ['png', 'svg']) assert.equal(s.sha256[k], require_hash(read(STD + s.files[k])), `${s.sheet}.${k} sha256`);
    assert.ok(s.targets.includes(s.sheet) || s.targets.length || (s.virtual && !SHEETS[s.sheet]), s.sheet);
    const a0 = s.frames[0].anchor[1] - s.frames[0].rect[3];
    for (const f of s.frames) {
      const [, , w, h] = f.rect;
      assert.equal(f.anchor[0], w / 2, `${s.sheet}/${f.id} anchor 가로 가운데`);
      assert.equal(f.anchor[1] - h, a0, `${s.sheet}/${f.id} 접지 들림이 시트 공통`);
      assert.ok(Number.isInteger(f.anchor[0]) && Number.isInteger(f.anchor[1]), 'anchor 정수 HD px');
    }
    for (const n of s.targets) assert.equal(SHEETS[n].frames.length, s.frames.length, `${n}: 같은 프레임 수`);
    // 알파 0/255만
    for (let i = 3; i < img.data.length; i += 4) if (img.data[i] !== 0 && img.data[i] !== 255) assert.fail(`${s.sheet}: 반투명 픽셀`);
  }
});
import { createHash } from 'node:crypto';
function require_hash(b) { return createHash('sha256').update(b).digest('hex'); }

test('S02 걷기 4박: 앞뒤 보폭, 1번 화면 왼쪽·3번 화면 오른쪽 발이 들리고, 발끝은 엉덩이 폭 안(좌우로 흔들지 않음), 지나감 박에 몸 높이가 바뀐다', () => {
  let n = 0;
  for (const s of manifest.sheets) {
    const walks = [];
    const ids = s.frames.map((f) => f.id);
    for (const pre of ['walk_', 'walkA_', 'walkB_']) { const i = ids.findIndex((id) => id.startsWith(pre)); if (i >= 0 && s.frames[i].joints) walks.push(s.frames.slice(i, i + 4)); }
    for (const w of walks) {
      n++;
      const J = w.map((f) => f.joints);
      const scrL = (j) => (j.toeL[0] < j.toeR[0] ? j.toeL : j.toeR), scrR = (j) => (j.toeL[0] < j.toeR[0] ? j.toeR : j.toeL);
      assert.ok(scrL(J[1])[1] < scrR(J[1])[1] - s.s * 0.5, `${s.sheet}: 1번은 화면 왼쪽 발이 들린다`);
      assert.ok(scrR(J[3])[1] < scrL(J[3])[1] - s.s * 0.5, `${s.sheet}: 3번은 화면 오른쪽 발이 들린다`);
      assert.notDeepEqual([J[0].toeL, J[0].toeR], [J[2].toeL, J[2].toeR], `${s.sheet}: 0번·2번 접지는 앞발이 바뀐다`);
      for (const j of J) {
        const lo = Math.min(j.hipL[0], j.hipR[0]) - s.s, hi = Math.max(j.hipL[0], j.hipR[0]) + s.s;
        for (const t of [j.toeL, j.toeR]) assert.ok(t[0] >= lo && t[0] <= hi, `${s.sheet}: 발끝 가로 ${t[0]}가 엉덩이 폭 ${lo}~${hi} 안`);
      }
      assert.notEqual(J[0].pelvis[1], J[1].pelvis[1], `${s.sheet}: 지나감 박에 몸 높이가 바뀐다`);
      assert.equal(J[1].pelvis[1], J[3].pelvis[1]); assert.equal(J[0].pelvis[1], J[2].pelvis[1]);
      // 매 프레임 한 발은 접지선(anchor y) 근처 — 공중 부유 없음
      w.forEach((f, i) => assert.ok(Math.max(J[i].toeL[1], J[i].toeR[1]) >= f.anchor[1] - s.s * 3, `${s.sheet}/${f.id}: 한 발 접지`));
    }
  }
  assert.ok(n >= 10, `걷기 묶음 ${n}개(분대·특수·영웅 두 벌·좀비·러너·거구·보스)`);
  // 탈것(분대 100 장갑차·1000 전차)은 발이 없다: 관절 없이, 들림 0, 매 프레임 맨 아래 줄(바퀴·궤도)이 접지선에 닿는다
  const veh = manifest.sheets.filter((s) => /^rear-vehicle/.test(s.family));
  assert.ok(veh.length >= 2, '탈것 표준(바퀴·궤도)');
  for (const s of veh) {
    const img = decodePNG(read(STD + s.files.png));
    for (const f of s.frames) {
      assert.ok(!f.joints, `${s.sheet}: 관절 없음`);
      const [x, y, w, h] = f.rect, row = y + h - 1 - 1;   // 칸 +2 테두리 안쪽 맨 아래 줄
      let ink = 0; for (let xx = x; xx < x + w; xx++) ink += img.data[(row * img.w + xx) * 4 + 3] ? 1 : 0;
      assert.ok(ink > 0 && f.anchor[1] - h === s.frames[0].anchor[1] - s.frames[0].rect[3], `${s.sheet}/${f.id}: 바퀴가 접지선에`);
    }
  }
});

test('S02 총구: 분대 4계층은 프레임마다 art.js muzzles 칸 위에 총·포신 끝이 있다', () => {
  for (const name of Object.keys(SHEETS).filter((n) => SHEETS[n].muzzles)) {
    const s = manifest.sheets.find((e) => e.sheet === name);
    if (!s) continue;
    const img = decodePNG(read(STD + s.files.png));
    s.frames.forEach((f, i) => {
      assert.ok(f.muzzle, `${name}/${i}`);
      const [mx, my] = SHEETS[name].muzzles[i], [x, y, , ] = f.rect;
      const cx = x + (mx + 1) * s.s, cy = y + (my + 1) * s.s;   // 외곽선 1칸 밀린 논리 칸의 HD 왼쪽 위
      let solid = 0;
      for (let j = 0; j < s.s; j++) for (let k = 0; k < s.s; k++) if (img.data[((cy + j) * img.w + cx + k) * 4 + 3] === 255) solid++;
      assert.ok(solid > 0, `${name}/${i}: 총구 칸이 비어 있지 않다`);
    });
  }
});

test('검수: Test Lab 표준 로더(sprite-std.js)의 레지스트리를 제품 HD 원본(createHDSource)·아틀라스(createAtlas)가 HD로 굽는다 — 대신하는 제품 시트 전부', async () => {
  const savedFetch = globalThis.fetch;
  globalThis.fetch = async (u) => { assert.ok(String(u).endsWith('manifest.json')); return { ok: true, json: async () => manifest }; };
  const undo = stubDom();
  try {
    const { loadStandard } = await import('../../testlab/sprite-std.js');
    const std = await loadStandard();
    const loadImage = async (src) => decodePNG(read(src.replace(/^\.\//, '')));
    for (const reg of [std.own, std.swap]) {
      const src = createHDSource(reg, { env: {}, loadImage });
      const ok = await src.load(src.names());
      assert.deepEqual(src.failed, []);
      assert.equal(ok.length, Object.keys(reg).length);
      const atlas = createAtlas({ hd: src });
      atlas.setDensity(2);
      for (const n of Object.keys(reg)) {
        assert.ok(atlas.isHD(n) || (atlas.get(n, 0), atlas.isHD(n)), `${n}: 표준이 HD 경로로 구워진다`);
        const r = atlas.get(n, 0), e = reg[n];
        assert.equal(r.hd.s, e.s);
        const [, , fw, fh, fax, fay] = e.frames[0], pad = (e.s - (fay % e.s)) % e.s, padL = (e.s - (fax % e.s)) % e.s;   // 엔진 alignHD: 접지 anchor를 s 배수로 맞추려 왼쪽·위를 덧댄다
        assert.ok(r.hd.w >= fw + 2 + padL && r.hd.w < fw + 2 + padL + e.s, `${n}: 원본 rect 너비 + 외곽선(+ 맞춤)`);
        assert.equal(r.hd.ax, fax + padL + 1, `${n}: 접지점 가로 = 표준 anchor`);
        assert.ok(r.hd.h >= fh + 2 + pad && r.hd.h < fh + 2 + pad + e.s, `${n}: 원본 rect 높이 + 외곽선(+ 맞춤)`);
        assert.equal(r.hd.ay, fay + pad + 1, `${n}: 접지점 = 표준 anchor`);
      }
    }
    assert.ok(Object.keys(std.swap).length >= 78, '대신하는 제품 시트(의무병·저격수·지역 스킨·정예·밤 보스 포함, 손수레 정예 제외)');
  } finally { undo(); globalThis.fetch = savedFetch; }
});

test('검수 화면 TL-CONTRACT: 표준 탭·전투 ?std=1은 manifest로 자동 발견(시트 ID 없음), 제품 캐시 밖, 제품 렌더러 기본 원본은 그대로', () => {
  const page = read('testlab/sprites.html').toString('utf8'), loader = read('testlab/sprite-std.js').toString('utf8');
  assert.ok(page.includes("from './testlab/sprite-std.js'") && page.includes('createAtlas') && page.includes('std.manifest.sheets'), '표준 탭: manifest·실제 아틀라스');
  assert.ok(page.includes('0.25') && page.includes('setDensity'), '정속·저속, 고화질/저사양');
  for (const [p, src] of [['sprites.html', page], ['sprite-std.js', loader]]) {
    const literal = Object.keys(SHEETS).filter((n) => new RegExp(`['"\`]${n}['"\`]`).test(src));
    assert.deepEqual(literal, [], `${p}: 시트 ID를 손으로 적지 않는다`);
  }
  const index = read('testlab/index.html').toString('utf8'), combat = read('testlab/combat.js').toString('utf8');
  assert.ok(index.includes('id="std"') && /fields=\[[^\]]*'std'/.test(combat) && combat.includes("query.get('std')==='1'"), '전투 탭 ?std=1');
  for (const p of ['testlab/index.html', 'testlab/art.html', 'testlab/vn.html', 'testlab/hd.html']) assert.ok(read(p).toString('utf8').includes('./testlab/sprites.html'), p + ' 탭');
  const sw = read('sw.js').toString('utf8');
  assert.ok(!sw.includes('sprite-standard') && !sw.includes('sprites.html') && !sw.includes('sprite-std'), '개발 화면·표준은 제품 캐시 밖');
  const render = read('assets/render.js').toString('utf8');
  assert.ok(render.includes("const hdSrc = opt.hdSource || createHDSource(undefined, { enabled: hdParam !== '0' });"), '기본 원본 그대로');
  const prod = ['main.js', ...fs.readdirSync(path.join(ROOT, 'assets')).filter((f) => f.endsWith('.js')).map((f) => 'assets/' + f)].filter((f) => f !== 'assets/render.js' && fs.existsSync(path.join(ROOT, f)));
  for (const f of prod) assert.ok(!read(f).toString('utf8').includes('hdSource'), `${f}: 제품은 hdSource를 넘기지 않는다`);
});

test('연계: ART-DELIVERY는 표준을 refs로만 가리킨다(승인·binding·asset 없음), manifest의 납품 행은 모두 있다', () => {
  const d = JSON.parse(read('art-concepts/ART-DELIVERY.json'));
  const R1 = 'source:squad/art-concepts/battle/sprite-standard/manifest.json', R2 = 'source:squad/work/product-design/BT-SPRITE-SPEC.md';
  const rows = new Map(d.demands.map((x) => [x.demandId, x]));
  const want = manifest.sheets.filter((s) => s.demand);
  assert.ok(want.length >= 16);
  for (const s of want) { const x = rows.get(s.demand); assert.ok(x, s.demand); assert.ok(x.refs.includes(R1) && x.refs.includes(R2), s.demand); }
  assert.deepEqual(d.demands.filter((x) => x.refs.includes(R1)).map((x) => x.demandId).sort(), want.map((s) => s.demand).sort(), '다른 행은 건드리지 않는다');
  const txt = JSON.stringify([d.assets, d.bindings]);
  assert.ok(!txt.includes('sprite-standard'), '표준은 제품 asset·binding이 아니다');
});

// BT-S03b(2026-12-16): 1회차 115판에 실제로 그려지는 나머지 시트만 표준을 더한다. 2회차 전용·전투가 그리지 않는 시트는 규격서 §6에 이유와 함께 뺀다
test('S03b 남은 표준: 왕관 2·작은 효과 5는 제품 시트를 대신하고, 중간보스는 보스 11칸 계약의 가상 표준(제품 시트 없음)이다', () => {
  const by = new Map(manifest.sheets.map((s) => [s.sheet, s]));
  for (const n of ['crown_elite', 'crown_king', 'heart', 'star', 'glint', 'dust', 'flag']) {
    const s = by.get(n);
    assert.ok(s && s.targets.includes(n) && !s.virtual, n);
    assert.equal(s.frames.length, SHEETS[n].frames.length, n);
  }
  for (const n of ['crown_elite', 'crown_king']) assert.deepEqual(by.get(n).frames.map((f) => f.id), ['upright', 'tilted'], n + ': 0 바로 · 1 비뚤어짐(BOSS_CROWN 왕관 프레임)');
  const mid = by.get('midboss'), boss = by.get('boss');
  assert.ok(mid && mid.virtual && mid.targets.length === 0 && !SHEETS.midboss, '중간보스: 제품 시트가 없는 가상 표준');
  assert.deepEqual(mid.frames.map((f) => f.id), boss.frames.map((f) => f.id), '중간보스 = 보스 프레임 계약(같은 순서·의미)');
  assert.deepEqual(mid.clips.map((c) => [c.id, c.frames]), boss.clips.map((c) => [c.id, c.frames]), '동작 묶음도 보스와 같다');
  assert.ok(mid.size[1] < boss.size[1] && mid.frames[0].rect[3] / boss.frames[0].rect[3] > 0.78 && mid.frames[0].rect[3] / boss.frames[0].rect[3] < 0.84, '중간보스 칸 = 보스의 5.2/6.4');
  const render = read('assets/render.js').toString('utf8');
  assert.ok(render.includes('final six midboss sheets belong to BT-S'), '제품은 아직 거구 시트로 임시로 그린다 — 시트가 생기면 이 표준을 따른다');
  // 2회차 전용·전투가 그리지 않는 시트는 표준을 만들지 않는다(규격서 §6 목록)
  for (const n of ['boss_parade', 'bt_foe_cart', 'bt_foe_cannon', 'flick', 'plus', 'rocketShot', 'bottle', 'shard']) assert.ok(!by.has(n), n);
  for (const n of Object.keys(SHEETS).filter((k) => /^(pet|face)_/.test(k))) assert.ok(!by.has(n) && !manifest.sheets.some((s) => s.targets.includes(n)), n);
});
