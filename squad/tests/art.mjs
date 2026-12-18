/* 도트 그림 데이터 검사 — node --test squad/tests/art.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHEETS, PAL, BIOME, BIOME_GROUND_KEYS, SEMANTIC, ANIM, UNIT_ART, CAPTIVE_ART, HERO_ART, ICONS, ICON_PAL_EXPORT, FONT, OUT, WORLD_H, BOSS_POSE_NAMES } from '../assets/pix/art.js';
import { frameRaster, outline, downscale, deltaE, Raster } from '../assets/pix/raster.js';
import { pickStep } from '../assets/pix/atlas.js';
import { UNITS, HEROES, BIOMES, biomeOf, RELICS, RELIC_IDS } from '../assets/roster.js';

const palOf = (p) => (typeof p === 'string' ? PAL[p] : p);
const MAGENTA = '#FF00FF';

function checkRows(name, rows, pal) {
  assert.ok(Array.isArray(rows) && rows.length > 0, `${name}: 빈 격자`);
  const w = rows[0].length;
  rows.forEach((r, j) => {
    assert.equal(r.length, w, `${name}: ${j}번째 줄 폭 ${r.length} ≠ ${w}`);
    if (pal) for (const ch of r) if (ch !== '.' && ch !== ' ' && ch !== '_') assert.ok(pal[ch], `${name}: 팔레트에 없는 글자 '${ch}'`);
  });
}
function sheetPalettes(sh) {
  const out = [palOf(sh.pal)];
  for (const a of Object.values(sh.alts || {})) {
    if (typeof a === 'string') out.push(PAL[a]);
    else if (a.pal && !a.K) out.push(palOf(a.pal));
    else out.push(a);
  }
  return out;
}

test('모든 시트: 격자 줄 폭이 같고, 쓰인 글자는 팔레트에 있다', () => {
  for (const [name, sh] of Object.entries(SHEETS)) {
    assert.ok(sh.frames.length > 0, name);
    for (const pal of sheetPalettes(sh)) {
      assert.ok(pal, `${name}: 팔레트 없음`);
      sh.frames.forEach((fr, i) => { if (Array.isArray(fr)) checkRows(`${name}[${i}]`, fr, pal); });
    }
  }
});

test('모든 프레임이 굽힌다(알 수 없는 색·명령 없음)', () => {
  for (const [name, sh] of Object.entries(SHEETS)) {
    for (const pal of sheetPalettes(sh)) {
      sh.frames.forEach((fr, i) => {
        const R = frameRaster(fr, pal);
        assert.ok(R.count() > 0, `${name}[${i}] 빈 그림`);
        assert.ok(!R.a.includes(MAGENTA), `${name}[${i}] 팔레트에 없는 색`);
        for (const k of sh.lod || [1]) {
          const D = downscale(R, k);
          assert.ok(D.count() > 0, `${name}[${i}] ×${k} 줄이면 사라짐`);
        }
      });
    }
  }
});

test('아이콘·글꼴 격자', () => {
  for (const [k, rows] of Object.entries(ICONS)) {
    checkRows('icon ' + k, rows, ICON_PAL_EXPORT);
    assert.ok(rows.length <= 9 && rows[0].length <= 10, `icon ${k} 크기`);
  }
  for (const set of ['big', 'small', 'thick']) for (const [ch, rows] of Object.entries(FONT[set])) checkRows(`font ${set} '${ch}'`, rows, { '#': '#fff' });
  for (const ch of '0123456789+-x/') { assert.ok(FONT.big[ch], 'big ' + ch); assert.ok(FONT.small[ch], 'small ' + ch); }
  for (const ch of Object.keys(FONT.big)) assert.equal(FONT.big[ch].length, 7, 'big 높이 7');
  for (const ch of Object.keys(FONT.small)) assert.equal(FONT.small[ch].length, 5, 'small 높이 5');
  for (const need of ['medic', 'sniper', 'rocket', 'gun', 'men', 'coin', 'star', 'skull']) assert.ok(ICONS[need], '아이콘 ' + need);
});

test('애니메이션 표의 프레임이 모두 있다', () => {
  const sheetsFor = (key) => {
    if (key === 'hero') return Object.values(HERO_ART).map((h) => h.back);
    if (key === 'captive') return Object.values(CAPTIVE_ART);
    return [key];
  };
  for (const [key, anims] of Object.entries(ANIM)) {
    for (const sname of sheetsFor(key)) {
      const sh = SHEETS[sname];
      assert.ok(sh, `ANIM ${key}: 시트 ${sname} 없음`);
      for (const [an, a] of Object.entries(anims)) for (const f of a.f) assert.ok(f >= 0 && f < sh.frames.length, `${sname}.${an}: 프레임 ${f} 없음(${sh.frames.length}장)`);
    }
  }
  assert.equal(SHEETS.boss.frames.length, BOSS_POSE_NAMES.length);
});

test('모든 병과·영웅에 그림이 있다', () => {
  for (const k of Object.keys(UNITS)) {
    assert.ok(SHEETS[UNIT_ART[k]], '병과 ' + k);
    assert.ok(SHEETS[CAPTIVE_ART[k]], '포로 ' + k);
    assert.ok(ICONS[k], '아이콘 ' + k);
  }
  for (const id of Object.keys(HEROES)) {
    const a = HERO_ART[id];
    assert.ok(a && SHEETS[a.back] && SHEETS[a.portrait], '영웅 ' + id);
    const face = SHEETS[a.portrait].frames[0];
    assert.equal(face.length, 30, `${id} 얼굴 높이 30`);
    assert.equal(face[0].length, 30, `${id} 얼굴 폭 30`);
    assert.ok(SHEETS[a.portrait].frames.length >= 2, `${id} 얼굴 [미소, 외침]`);
    assert.ok(SHEETS[a.back].frames.length >= 15, `${id} 뒷모습 프레임`);
  }
  for (const b of BIOMES) assert.ok(BIOME[b.id], '지역 ' + b.id);
  assert.equal(biomeOf(1).id, 'desert');
  assert.equal(biomeOf(11).id, 'snow');
  assert.equal(biomeOf(21).id, 'city');
  assert.equal(biomeOf(31).id, 'forest');
  assert.equal(biomeOf(41).id, 'lava');
  assert.equal(biomeOf(51).id, 'park');
  assert.equal(biomeOf(61).id, 'desert');
});

test('크기 규칙: 특수병은 병사 격자 위의 종이인형(13px 이하), 영웅 몸통 16×18 안팎', () => {
  const sol = SHEETS.soldier.frames[0];
  for (const k of Object.values(UNIT_ART)) {
    for (const fr of SHEETS[k].frames) {
      assert.ok(fr[0].length <= 13, `${k} 폭 ${fr[0].length}`);
      assert.ok(fr.length <= sol.length + 1, `${k} 높이 ${fr.length}`);
    }
  }
  for (const a of Object.values(HERO_ART)) {
    for (const fr of SHEETS[a.back].frames) {
      const R = frameRaster(fr, palOf(SHEETS[a.back].pal));
      assert.ok(R.w <= 17 && R.h <= 20, `${a.back} ${R.w}×${R.h}`);
    }
  }
  const boss = frameRaster(SHEETS.boss.frames[0], palOf(SHEETS.boss.pal));
  assert.ok(boss.h >= 95 && boss.h <= 110, '보스는 약 100px로 직접 그린다');
  for (const k of Object.keys(WORLD_H)) assert.ok(SHEETS[k] || k === 'captive', 'WORLD_H ' + k);
});

test('땅·연석 색은 파랑(좋음)·빨강(나쁨)과 ΔE 20 이상 떨어진다', () => {
  for (const [id, b] of Object.entries(BIOME)) {
    for (const key of BIOME_GROUND_KEYS) {
      for (const sem of [...SEMANTIC.good, ...SEMANTIC.bad]) {
        const d = deltaE(b[key], sem);
        assert.ok(d >= 20, `${id}.${key} ${b[key]} 이 ${sem} 와 너무 가깝다(ΔE ${d.toFixed(1)})`);
      }
    }
  }
});

test('의무병·보리에 빨간 색이 없다(빨간 십자 금지 — 분홍 하트)', () => {
  const reds = SEMANTIC.bad;
  for (const name of ['medic', 'captive_medic', 'hero_bori', 'face_bori']) {
    const pal = palOf(SHEETS[name].pal);
    const used = new Set();
    for (const fr of SHEETS[name].frames) for (const r of fr) for (const ch of r) if (pal[ch]) used.add(pal[ch]);
    for (const c of used) for (const r of reds) assert.ok(deltaE(c, r) >= 20, `${name}: ${c} 가 빨강 ${r} 와 가깝다`);
  }
  // 하트 모양 확인: 철모 위 3×3 하트(q.q / qqq / .q.)
  const head = SHEETS.medic.frames[0].map((r) => r.replace(/[^X]/g, '.'));
  assert.ok(head.some((r) => r.includes('X.X')) && head.some((r) => r.includes('XXX')), '의무병 하트');
});

test('외곽선·줄이기: 발끝 기준 크기, 외곽선은 1px씩', () => {
  const R = new Raster(12, 12);
  R.rect(2, 2, 8, 10, '#FFFFFF');
  const o = outline(R, OUT);
  assert.equal(o.w, 14); assert.equal(o.h, 14);
  assert.equal(o.get(0, 0), null);
  assert.equal(o.get(2, 2), null);   // 4방향 외곽선이라 모서리는 비어 둥글다
  assert.equal(o.get(2, 5), OUT);
  for (const k of [0.75, 0.5, 0.33]) {
    const d = downscale(R, k);
    assert.equal(d.w, Math.max(1, Math.round(12 * k)));
    assert.equal(d.h, Math.max(1, Math.round(12 * k)));
    // 발(맨 아래 줄)이 남아 있다
    assert.ok(d.a.slice((d.h - 1) * d.w).some(Boolean), `×${k} 아래 줄`);
  }
});

test('축소 단계 고르기: 로그 거리 + ±10% 머뭇거림', () => {
  const S = [1, 0.75, 0.5];
  assert.equal(pickStep(1.3, undefined, S), 0);
  assert.equal(pickStep(0.74, undefined, S), 1);
  assert.equal(pickStep(0.3, undefined, S), 2);
  const edge = Math.sqrt(0.75 * 0.5);
  // 경계 바로 아래로 내려가도 이전 단계(0.75)를 지킨다
  assert.equal(pickStep(edge * 0.97, 1, S), 1);
  assert.equal(pickStep(edge * 0.88, 1, S), 2);
  // 거꾸로 올라갈 때도 마찬가지
  assert.equal(pickStep(edge * 1.05, 2, S), 2);
  assert.equal(pickStep(edge * 1.15, 2, S), 1);
  // 두 단계 이상 차이는 바로 바꾼다
  assert.equal(pickStep(1.2, 2, S), 0);
});

/* ---------------- 렌더러 순수 규칙(T12) ---------------- */
import { pickBuffer, battlePixelScale, groundPixelView, lensOpt, createFlashLimiter, sceneryHash, sceneryX, sceneryZ, SCENERY_STEP, FRAMES, GLYPH_PAIRS } from '../assets/render.js';
import { createFont, compactTexts, opText, shortN, GLYPH_CHARS } from '../assets/pix/font.js';
import { makeView, fitView, project, P } from '../assets/view.js';
import { ROAD, radius } from './archived-pre-e07/core.js';

test('길가 소품은 도로·연석 밖에만(|x| ≥ 도로 반폭 + 0.9, V1)', () => {
  let n = 0;
  for (let z = -10 * SCENERY_STEP; z < 30000; z += SCENERY_STEP) {
    for (const side of [-1, 1]) {
      const h = sceneryHash(z, side);
      const x = sceneryX(h, side);
      assert.ok(Math.abs(x) >= ROAD + 0.9, `z=${z} side=${side}: x=${x.toFixed(2)} 이 도로 위`);
      assert.equal(Math.sign(x), side);
      const zz = sceneryZ(h, z);
      assert.ok(zz >= z && zz < z + 5, `z=${z}: zz=${zz}`);
      n++;
    }
  }
  assert.ok(n > 6000);
});

test('버퍼 크기 규칙: 기둥 160~220px, 화면을 덮고, CSS 크기는 정수 px(소수 DPR 이음새 없음, T2)', () => {
  const phones = [[360, 640, 2], [360, 640, 3], [375, 667, 2], [390, 844, 2], [390, 844, 3], [412, 915, 2.625], [412, 915, 3.5], [428, 926, 3],
    [384, 854, 2.8125], [320, 568, 2], [393, 873, 2.75], [414, 896, 2], [390, 1000, 3], [360, 780, 3], [412, 892, 2.625]];
  const others = [[768, 1024, 2], [844, 390, 3], [1280, 720, 1], [1920, 1080, 1], [1024, 1366, 2]];
  for (const [w, h, dpr] of [...phones, ...others]) {
    const b = pickBuffer(w, h, dpr);
    const tag = `${w}x${h}@${dpr}`;
    assert.ok(Number.isInteger(b.K) && b.K >= 1 && b.K <= 12, tag);
    assert.ok(b.BW * b.K >= Math.round(w * dpr) && b.BH * b.K >= Math.round(h * dpr), `${tag}: 화면을 덮지 못함`);
    assert.ok(Math.abs(b.BW * b.cssPer - b.cssW) < 1e-3 && Math.abs(b.BH * b.cssPer - b.cssH) < 1e-3, `${tag}: CSS 크기 ${b.BW * b.cssPer}×${b.BH * b.cssPer}가 정수가 아님`);
    assert.ok(b.BW - b.VW < 16 && b.BH - b.VH < 16, `${tag}: 넘치는 폭 ${b.BW - b.VW}`);
    assert.ok(b.cssW >= w && b.cssH >= h, tag);
  }
  for (const [w, h, dpr] of phones) {
    const b = pickBuffer(w, h, dpr);
    const colBuf = Math.ceil((b.col * dpr) / b.K);
    assert.ok(colBuf >= 160 && colBuf <= 220, `${w}x${h}@${dpr}: 기둥 ${colBuf}px`);
  }
  // 알려진 값
  assert.deepEqual([pickBuffer(390, 844, 3).BW, pickBuffer(390, 844, 3).BH, pickBuffer(390, 844, 3).K], [195, 422, 6]);
  assert.deepEqual([pickBuffer(412, 915, 2.625).BW, pickBuffer(412, 915, 2.625).BH, pickBuffer(412, 915, 2.625).cssW], [182, 406, 416]);
});

test('HD2: 실제 버퍼 2배, 저사양 1배, 세계 투영/카메라/조작 논리 좌표 유지', () => {
  assert.equal(battlePixelScale('high'), 2);
  assert.equal(battlePixelScale('low'), 1);
  const b = pickBuffer(390, 844, 3);
  assert.deepEqual([b.BW * battlePixelScale('high'), b.BH * battlePixelScale('high')], [390, 844]);
  for (const [w,h,dpr] of [[390,844,3],[412,915,2.625],[360,640,2]]) {
    const b = pickBuffer(w,h,dpr);
    for (const dolly of [0,1]) {
      const v = makeView(); fitView(v,b.VW,b.VH,ROAD,dolly,lensOpt(b.VW,b.VH,dolly));
      v.camZ = -v.back; v.camX = 1.2; v.shakeX = 2; v.shakeY = -1;
      const original = {...v}; const out = {};
      assert.equal(groundPixelView(v,2,out),out);
      assert.deepEqual(v,original);
      for (const [x,y,z] of [[0,0,0],[3,1,20],[-4,0,100]]) {
        assert.ok(project(v,x,y,z)); const before = {...P};
        assert.ok(project(out,x,y,z));
        assert.equal(P.x,before.x*2); assert.equal(P.y,before.y*2);
        assert.equal(P.s,before.s*2); assert.equal(P.d,before.d);
      }
      assert.deepEqual(groundPixelView(v,1,out),v);
    }
  }
});

test('렌즈: 달리기 분대 77~80%, 보스전 안전 배치·영웅 발 검수(T4)', () => {
  for (const [w, h] of [[180, 320], [195, 422], [182, 400]]) {
    for (const dolly of [0, 1]) {
      const v = makeView();
      fitView(v, w, h, ROAD, dolly, lensOpt(w, h, dolly));
      v.camZ = -v.back;
      for (const n of [12, 60, 300, 1000, 3000, 9999]) {
        const R = radius(n);
        assert.ok(project(v, 0, 0, 0));
        const sqY = P.y / h;
        project(v, 0, 0, -R - 0.7);
        const heroY = P.y / h;
        if (dolly === 0) {
          assert.ok(sqY >= 0.765 && sqY <= 0.805, `${w}x${h} 달리기 분대 ${sqY}`);
          assert.ok(heroY <= (h <= 320 ? 0.86 : 0.89), `${w}x${h} 달리기 영웅 발 ${(heroY * 100).toFixed(1)}% (N=${n})`);
        } else {
          assert.ok(sqY <= 0.755, `${w}x${h} 보스전 분대 ${(sqY * 100).toFixed(1)}%`);
          assert.ok(heroY <= (h <= 320 ? 0.86 : 0.89), `${w}x${h} 보스전 영웅 발 ${(heroY * 100).toFixed(1)}% (N=${n})`);
        }
      }
      // 보스(높이 6.6u)의 머리는 화면 안(위쪽 HUD 아래)
      if (dolly === 1) { project(v, 0, 6.6, radius(300) + 4); assert.ok(P.y > h * 0.12, `${w}x${h} 보스 머리 ${P.y}`); }
    }
  }
});

test('피격 번쩍임 제한: 초당 10번 맞아도 좀비 ≤ 3회/초, 보스 ≤ 2회/초, 움직임 줄이기면 0(R2·V9·T10)', () => {
  for (const hz of [60, 120, 144]) {
    for (const [gap, maxPerSec] of [[0.34, 3], [0.5, 2]]) {
      for (const reduce of [false, true]) {
        const L = createFlashLimiter(gap, 0.034);
        let onsets = 0, prev = false, hitT = -9;
        const secs = 6;
        for (let f = 0; f < hz * secs; f++) {
          const t = f / hz;
          if (Math.floor(t * 10) !== Math.floor((t - 1 / hz) * 10)) hitT = t;   // 10 Hz 일제 사격
          const on = L.on(7, hitT, t, t, reduce);
          if (on && !prev) onsets++;
          prev = on;
        }
        if (reduce) assert.equal(onsets, 0, `reduce hz=${hz}`);
        else {
          assert.ok(onsets / secs <= maxPerSec + 1e-9, `gap ${gap} @${hz}Hz: ${onsets / secs}/s`);
          assert.ok(onsets / secs >= maxPerSec * 0.8, `gap ${gap} @${hz}Hz: 번쩍임이 너무 적다 ${onsets / secs}/s`);
        }
      }
    }
  }
});

test('렌더러가 쓰는 프레임 번호는 모두 시트 안에 있다(T12)', () => {
  const resolve = (s) => (s === 'unit' ? Object.values(UNIT_ART) : s === 'hero' ? Object.values(HERO_ART).map((h) => h.back) : s === 'captive' ? Object.values(CAPTIVE_ART) : s);
  for (const [g, def] of Object.entries(FRAMES)) {
    for (const name of resolve(def.sheets)) {
      const sh = SHEETS[name];
      assert.ok(sh, `FRAMES.${g}: 시트 ${name} 없음`);
      for (const [k, list] of Object.entries(def)) {
        if (k === 'sheets') continue;
        for (const f of list) assert.ok(Number.isInteger(f) && f >= 0 && f < sh.frames.length, `FRAMES.${g}.${k}: ${name}에 프레임 ${f} 없음(${sh.frames.length}장)`);
      }
    }
  }
  // 초상화·소품은 0번
  for (const h of Object.values(HERO_ART)) assert.ok(SHEETS[h.portrait].frames.length >= 1);
});

test('보스 4단계 축소: 멀어졌다 가까워져도 경계에서 깜빡이지 않는다', () => {
  const S = [1, 0.75, 0.5, 0.33];
  let st, changes = 0;
  for (let i = 0; i <= 400; i++) {
    const want = 1.2 * Math.pow(0.25 / 1.2, i / 400) * (1 + 0.04 * Math.sin(i * 1.7));   // 잔떨림 ±4%
    const nst = pickStep(want, st, S);
    if (st !== undefined && nst !== st) { changes++; assert.equal(nst, st + 1, '한 칸씩 내려간다'); }
    st = nst;
  }
  assert.equal(changes, 3);
  assert.equal(st, 3);
});

test('게이트 글자: 짧은 꼴 후보와 미리 굽는 글자(그리는 중에 아틀라스에 굽지 않게, T1·V3)', () => {
  assert.deepEqual(compactTexts({ op: 'add', v: 710 }), ['+710', '710']);
  assert.deepEqual(compactTexts({ op: 'add', v: -100 }), ['-100']);
  assert.deepEqual(compactTexts({ op: 'add', v: 1240 }), ['+1240', '1240', '+1k', '1k']);
  assert.deepEqual(compactTexts({ op: 'add', v: -2500 }), ['-2500', '-2k']);
  // 무한모드(병력 상한 없음): 만 단위부터 k·M·B에 유효숫자 셋, 좁은 칸의 마지막 꼴은 소수 없이
  assert.deepEqual([9999, 10000, 12345, 123456, 1234567, 45600000, 1234567890].map((n) => shortN(n)), ['9999', '10k', '12.3k', '123k', '1.23M', '45.6M', '1.23B']);
  assert.deepEqual(compactTexts({ op: 'add', v: 12345 }), ['+12.3k', '12.3k', '+12k', '12k']);
  assert.deepEqual(compactTexts({ op: 'add', v: -1234567 }), ['-1.23M', '-1M']);
  assert.deepEqual(compactTexts({ op: 'mul', v: 2 }), ['x2']);
  // 가짜 아틀라스로: 닫힌 집합을 다 구운 뒤 게임에서 쓰는 글자를 그려도 새로 굽지 않는다
  const keys = new Set();
  let late = false, area = 0;
  const fake = { rasterRec(key, make) { if (!keys.has(key)) { if (late) throw new Error('late bake ' + key); keys.add(key); const R = make(); area += R.w * R.h; } return { img: null, sx: 0, sy: 0, w: 5, h: 7 }; } };
  const font = createFont(fake);
  for (const t of font.prebakeTasks(GLYPH_PAIRS)) t();
  late = true;
  const ctx = { drawImage() {} };
  const strs = [];
  for (const op of ['add', 'mul', 'div', 'unit']) for (const v of [-9999, -1240, -100, -15, -5, 0, 1, 2, 3, 5, 9, 10, 35, 100, 270, 710, 999, 1000, 1240, 9999, 12345, 1234567, 1234567890]) strs.push(...compactTexts({ op, v }));
  strs.push('MAX', '=1234', '+0');
  for (const str of strs) for (const [fill, out, only] of GLYPH_PAIRS) for (const size of only || ['big', 'slim', 'small']) for (const scale of size === 'big' ? [1, 2] : [1]) font.draw(ctx, str, 10, 10, { size, scale, fill, out: out || undefined });
  for (const ch of strs.join('')) assert.ok(GLYPH_CHARS.includes(ch), `'${ch}' 가 미리 굽는 글자에 없다`);
  // 작은 페이지(256×256) 하나에 넉넉히 들어간다
  assert.ok(area < 256 * 256 * 0.7, `글자 면적 ${area}`);
  void opText;
});

/* F1(3단계): 내려찍기 빨간 띠는 실제로 맞는 범위 — 렌더러는 core.slamZone(칸 ± SLAM_EDGE·분대 반지름)으로 그리고, core.slamHits도 같은 범위를 쓴다 */
test('내려찍기 빨간 띠 = 맞는 범위: 렌더러는 slamZone으로 그리고 slamHits와 같은 가장자리를 쓴다(F1)', async () => {
  const fs = await import('node:fs');
  const C = await import('./archived-pre-e07/core.js');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  assert.match(src, /const zn = slamZone\(band, radius\(q\.n\)\)/, '렌더러가 slamZone으로 범위를 구한다(93절: 내려찍기 · 돌진이 같은 laneBand)');
  assert.match(src, /if \(b && b\.slam && b\.hp > 0\) laneBand\(q, b, b\.slam,/, '내려찍기 띠는 b.slam 범위로');
  assert.match(src, /groundQuad\(zn\.x0, zn\.x1,/, '빨간 띠를 그 범위로 그린다');
  assert.doesNotMatch(src, /groundQuad\(b\.slam\.x0 \+ 0\.1, b\.slam\.x1 - 0\.1/, '예전처럼 칸보다 좁게 그리지 않는다');
  for (const n of [3, 40, 400]) {
    const R = C.radius(n);
    const sl = { x0: 0, x1: 5 };
    const z = C.slamZone(sl, R);
    assert.ok(C.slamHits(z.x0, R, sl) && !C.slamHits(z.x0 - 0.01, R, sl), `n${n}: 띠 왼쪽 끝이 맞는 범위의 끝`);
  }
});

/* ---------------- 충돌 크기(SIM 8): 그린 크기 = 맞는 크기 ----------------
   원칙: 위협이 맞히는 범위는 그린 것과 같거나 조금 작다(그린 크기의 80~100%, 더 크지 않게) — 화면에서 아슬아슬하게 비켜 갔으면 안 맞은 것.
   폰 두 화면(360×640@2, 390×844@3)과 데스크톱(1280×720@1), 달리기·보스전 렌즈 모두에서 그림 자료(SHEETS)와 카메라로 잰다. */
import { formationPlan, formArrange, formGeom, composeSquad, greedyComp, nextComp, compSum, compCount, compWidth, needFor, muzzleOn, TIER, FORM_LIM, TANK_GAP, slotPos, heroZ, FORM_IN } from '../assets/render.js';
import * as Core from './archived-pre-e07/core.js';
const HB_VIEWS = [['360x640', 360, 640, 2], ['390x844', 390, 844, 3], ['1280x720', 1280, 720, 1]];
function hbView(w, h, dpr, dolly) {
  const b = pickBuffer(w, h, dpr);
  const v = makeView();
  fitView(v, b.VW, b.VH, ROAD, dolly, lensOpt(b.VW, b.VH, dolly));
  v.camZ = -v.back; v.camX = 0;
  return v;
}
/* 그림(외곽선 포함)의 닻(가운데·발) 기준 왼쪽·오른쪽 끝(px)과 높이 */
const sprBox = new Map();
function spriteBox(name, frame = 0) {
  const key = name + ':' + frame;
  if (sprBox.has(key)) return sprBox.get(key);
  const sh = SHEETS[name];
  const R = outline(frameRaster(sh.frames[frame], palOf(sh.pal)), OUT);
  const ax = R.w >> 1;
  let l = 1e9, r = -1e9;
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) if (R.get(x, y)) { l = Math.min(l, x); r = Math.max(r, x); }
  const o = { L: ax - l, R: r + 1 - ax, H: R.h };
  sprBox.set(key, o);
  return o;
}
const HB_NS = [1, 2, 3, 5, 9, 12, 30, 60, 100, 130, 205, 300, 1000, 2864, 9999];
/* 그 화면의 분대 자리 배율 — 렌더러(updateFormation)와 같은 방법: 옆 m당 px, 분대 가운데에서 앞(먼 쪽)·뒤 끝(±D)까지 깊이 1m의 화면 높이 */
function hbScale(v, R) {
  const D = Math.max(0.05, Core.SQUAD_DEPTH * R - FORM_IN);
  project(v, 0, 0, 0);
  const ppm = P.s, y0 = P.y;
  project(v, 0, 0, D);
  const vf = (y0 - P.y) / D;
  project(v, 0, 0, -D);
  return [ppm, vf, (P.y - y0) / D, P.s];
}
const deepEq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const geomOf = (v, n) => { const R = Core.radius(n); return formGeom(R, ...hbScale(v, R)); };
const planOf = (v, n) => { const R = Core.radius(n); return formationPlan(n, R, ...hbScale(v, R)); };
/* 계획의 그림 상자(px): 단계마다 TIER 크기(아래 TIER = spriteBox 검사로 시트와 같다) */
function planBoxes(v, plan) {
  return plan.units.map((u) => {
    project(v, u.x, 0, u.z);
    const T = TIER[u.t], px = Math.round(P.x), py = Math.round(P.y);
    return [px - T.halfL, px + T.halfR, py - T.h, py];
  });
}
/* 그림마다 다른 그림에 가린 몫(픽셀, plan.units 차례로): 렌더러처럼 먼 줄부터, 같은 줄은 바깥부터 그린다(가운데가 위) */
const tierMask = [];
function coverOf(v, plan) {
  const R = plan.g.R, bias = 0.03 / Math.max(0.5, R);
  const us = plan.units.map((u, i) => ({ u, i, key: u.z + Math.abs(u.x) * bias })).sort((a, b) => b.key - a.key);
  project(v, 0, 0, 0);
  const cx = Math.round(P.x), cy = Math.round(P.y), G = 240, own = new Int16Array(G * G).fill(-1), tot = [];
  us.forEach(({ u }, k) => {
    if (!tierMask[u.t]) { const sh = SHEETS[TIER[u.t].sheet]; tierMask[u.t] = outline(frameRaster(sh.frames[0], palOf(sh.pal)), OUT); }
    const m = tierMask[u.t];
    project(v, u.x, 0, u.z);
    const x0 = Math.round(P.x) - cx - (m.w >> 1) + G / 2, y0 = Math.round(P.y) - cy - (m.h - 1) + G / 2;
    let c = 0;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.get(x, y)) { own[(y0 + y) * G + x0 + x] = k; c++; }
    tot.push(c);
  });
  const vis = new Array(us.length).fill(0), out = new Array(us.length);
  for (const o of own) if (o >= 0) vis[o]++;
  us.forEach(({ i }, k) => { out[i] = 1 - vis[k] / tot[k]; });
  return out;
}

test('합친 병사 단계: TIER 크기 = 시트 그림 크기(외곽선 포함, 닻 아래 가운데·좌우 반폭 같음), 발은 맨 아래 줄, 프레임·변형·총구', () => {
  assert.equal(TIER[0].sheet, 'soldier');
  assert.deepEqual(TIER.map((x) => x.worth), [1, 10, 100, 1000]);
  assert.deepEqual(TIER.map((x) => [x.sheet, x.w, x.h]), [['soldier', 14, 14], ['sq10', 18, 18], ['sq100', 22, 22], ['sq1000', 30, 22]]);
  for (const T of TIER) {
    assert.equal(T.halfL + T.halfR, T.w, T.sheet);
    const sh = SHEETS[T.sheet];
    assert.ok(sh, T.sheet);
    assert.equal(sh.frames.length, 6, `${T.sheet}: 걷기 0~3 + 서기 4~5`);
    assert.ok(ANIM[T.sheet] && ANIM[T.sheet].walk.fps === T.fps && ANIM[T.sheet].idle.fps === T.idleFps, `${T.sheet}: TIER 걸음 빠르기 = ANIM`);
    assert.ok(sh.alts && sh.alts.hurt, `${T.sheet}: 'hurt' 변형`);
    assert.ok(Array.isArray(sh.muzzle) && Array.isArray(sh.muzzles) && sh.muzzles.length === sh.frames.length, `${T.sheet}: 총구 자리(프레임마다)`);
    for (const [vi, pal] of sheetPalettes(sh).entries()) {
      sh.frames.forEach((fr, f) => {
        const R = outline(frameRaster(fr, pal), OUT);
        assert.deepEqual([R.w, R.h], [T.w, T.h], `${T.sheet}[${f}] 크기`);
        if (vi === 0) {
          const b = spriteBox(T.sheet, f);
          assert.deepEqual([b.L, b.R, b.H], [T.halfL, T.halfR, T.h], `${T.sheet}[${f}] 그림 상자 ${JSON.stringify(b)} ≠ TIER`);
          assert.ok(fr[fr.length - 1].replace(/\./g, '').length > 0, `${T.sheet}[${f}] 발이 맨 아래 줄`);
          // 총구 = 총 끝 칸(그 위는 비었다 — 불꽃이 외곽선 위에 뜬다)
          const [mx, my] = sh.muzzles[f];
          assert.ok(fr[my][mx] !== '.', `${T.sheet}[${f}] 총구 ${mx},${my} 빈칸`);
          assert.ok(my === 0 || fr[my - 1][mx] === '.', `${T.sheet}[${f}] 총구 위가 비어야`);
        }
      });
    }
    assert.deepEqual(sh.muzzles[1], sh.muzzle, `${T.sheet}: muzzle = 1번 프레임`);
  }
});

/* 구성 검사 하나: 정수, 0장 없음, 합 ≤ n, 10 미만은 병사, 줄마다 두 장(맨 앞줄만 한 장), 어림은 자릿수 그대로가 아주 빽빽할 때만 */
function checkComp(c, n, g, id) {
  assert.ok(c.length === 4 && c.every((k) => Number.isInteger(k) && k >= 0), id);
  if (n >= 1) assert.ok(compCount(c) >= 1, `${id}: 그림 0장`);
  assert.ok(compSum(c) <= n, `${id}: 합이 n보다 크다`);
  if (n < 10) assert.deepEqual(c, [n, 0, 0, 0], id);
  const cap = g.m0 * g.W, gw = compWidth(greedyComp(n));
  const over = n >= 100 && gw > FORM_LIM.hard * cap;
  if (!over) assert.equal(compSum(c), n, `${id}: 자릿수 그대로가 들어가는데(${(gw / cap).toFixed(2)}) 합이 다르다`);
  if (compSum(c) !== n) {
    assert.ok(compWidth(c) <= FORM_LIM.over * cap + 1e-6, `${id}: 어림인데 빽빽하다`);
    assert.ok(compSum(c) >= 0.5 * n, `${id}: 어림 ${compSum(c)}`);
  }
  if (n >= 4) assert.ok(compCount(c) >= needFor(g.m0), `${id}: ${compCount(c)}장으로는 ${g.m0}줄 양옆을 못 덮는다`);
  return over;
}

test('합친 병사 구성: 자릿수 그대로 → 채우기(큰 단계부터 열 장으로) → 아주 빽빽하면 어림. 205명 = 100 + 10×10 + 5', () => {
  const ns = [];
  for (let n = 1; n <= 3000; n += n < 400 ? 1 : 7) ns.push(n);
  ns.push(9, 10, 11, 99, 100, 101, 999, 1000, 1001, 2864, 6848, 9998, 9999);
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    for (const dolly of [0, 1]) {
      const v = hbView(w, h, dpr, dolly);
      for (const n of ns) {
        const g = geomOf(v, n), c = composeSquad(n, g);
        const id = `${tag} ${dolly ? '보스전' : '달리기'} n=${n} [${c}]`;
        const over = checkComp(c, n, g, id);
        if (over || n < 10) continue;
        const cap = g.m0 * g.W, wd = compWidth(c), g0 = greedyComp(n);
        // 너무 빽빽하면: 자릿수 그대로가 이미 그렇거나, 장 수가 모자라 쪼갤 수밖에 없었거나, 쪼개기 전이 아주 성겼을 때(low 미만 → hard까지)뿐
        if (wd > FORM_LIM.max * cap + 1e-6) {
          let sparse = false;
          for (let t = 1; t < 4; t++) if (c[t - 1] >= 10 && wd - 10 * TIER[t - 1].w + TIER[t].w < FORM_LIM.low * cap && wd <= FORM_LIM.hard * cap + 1e-6) sparse = true;
          assert.ok(compWidth(g0) > FORM_LIM.max * cap || compCount(g0) < needFor(g.m0) || sparse, `${id}: 쪼개서 빽빽해졌다 ${(wd / cap).toFixed(2)}`);
        }
        // 성기면: 하나를 더 쪼개면 넘친다(채울 만큼 채웠다)
        if (wd < FORM_LIM.min * cap - 1e-6) {
          const hi = (wd < FORM_LIM.low * cap ? FORM_LIM.hard : FORM_LIM.max) * cap;
          for (let t = 1; t < 4; t++) if (c[t] && !(t === 1 && c[0] >= FORM_LIM.slack)) assert.ok(wd + 10 * TIER[t - 1].w - TIER[t].w > hi, `${id}: 성긴데(${(wd / cap).toFixed(2)}) 더 쪼갤 수 있다`);
        }
      }
    }
  }
  // 205명(폰 390×844): 100 한 장 + 10 열 장 + 병사 다섯 — 셀 수 있게, 그림이 적고 많이 가리지 않는다
  // (가장 많이 가린 몫 0.35까지: 망원 카메라라 무리 깊이가 화면에서 18% 납작해져 줄 간격이 13.5px → 11px — 가운데 줄 10명 묶음이 0.34쯤 가린다)
  const v = hbView(390, 844, 3, 0);
  const p = planOf(v, 205);
  assert.deepEqual(p.comp, [5, 10, 1, 0]);
  const cov = coverOf(v, p);
  assert.ok(p.units.length <= 20 && Math.max(...cov) <= 0.35, `205명: ${p.units.length}장, 가장 많이 가린 몫 ${Math.max(...cov).toFixed(2)}`);
});

test('합친 병사 배치: 큰 단계가 앞줄·가운데, 줄마다 양옆 끝이 ±R(맨 앞줄만 가운데 한 장), 옆 끝 그림이 위아래로 이어진다, 덜 가린다', () => {
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    for (const dolly of [0, 1]) {
      const v = hbView(w, h, dpr, dolly);
      let covSum = 0, covN = 0;
      for (let n = 1; n <= 9999; n += n < 400 ? 1 : n < 3000 ? 13 : 97) {
        const R = Core.radius(n), [ppm] = hbScale(v, R);
        const p = planOf(v, n), us = p.units, g = p.g;
        const id = `${tag} ${dolly ? '보스전' : '달리기'} n=${n} [${p.comp}] ${p.arr.sizes}`;
        assert.equal(us.length, compCount(p.comp), id);
        assert.ok(us.length <= 30, `${id}: ${us.length}장`);
        const rows = new Map();
        for (const u of us) { const k = u.z.toFixed(6); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(u); }
        const rs = [...rows.values()].sort((a, b) => b[0].z - a[0].z);   // 앞줄(먼 쪽)부터
        if (n >= 3) {
          assert.ok(rs.length >= 2 && Math.abs(rs[0][0].z - g.D) < 1e-9 && Math.abs(rs[rs.length - 1][0].z + g.D) < 1e-9, `${id}: 앞뒤 줄이 ±D가 아니다`);
        }
        for (let r = 0; r < rs.length; r++) {
          const row = rs[r];
          // 큰 단계가 앞줄: 이 줄의 가장 작은 단계 ≥ 뒷줄의 가장 큰 단계
          if (r + 1 < rs.length) assert.ok(Math.min(...row.map((u) => u.t)) >= Math.max(...rs[r + 1].map((u) => u.t)), `${id}: 작은 단계가 큰 단계 앞에`);
          // 줄 안: 가운데에 가까울수록 큰 단계(옆 끝이 크고 안이 작은 일 없음)
          for (const a of row) for (const b of row) if (Math.abs(a.x) < Math.abs(b.x) - 1e-6) assert.ok(a.t >= b.t, `${id}: 줄 안에서 큰 것이 바깥에`);
          let l = 1e9, rr = -1e9;
          for (const u of row) { l = Math.min(l, u.x - TIER[u.t].halfL / ppm); rr = Math.max(rr, u.x + TIER[u.t].halfR / ppm); }
          if (row.length >= 2 && row[0].z >= 0) assert.ok(Math.abs(l + R) < 0.02 && Math.abs(rr - R) < 0.02, `${id}: 줄 [${l.toFixed(2)}, ${rr.toFixed(2)}] ≠ ±R ${R.toFixed(2)}`);
          else if (row.length >= 2) {
            // 가운데보다 뒤 줄: 화면에서 옆 끝이 몸 끝(±R)의 원근 사다리꼴 안 — 가운데 깊이의 폭 이상, 제 발 깊이의 폭 이하
            project(v, 0, 0, row[0].z);
            const pz = P.s, cx = P.x;
            for (const u of [row[0], row[row.length - 1]]) {
              project(v, u.x, 0, u.z);
              const e = Math.abs(P.x - cx) + (u.x < 0 ? TIER[u.t].halfL : TIER[u.t].halfR);
              assert.ok(e >= R * ppm - 0.5 && e <= R * pz + 0.5, `${id}: 뒷줄 옆 끝 ${e.toFixed(1)}px가 ${(R * ppm).toFixed(1)}~${(R * pz).toFixed(1)}px 밖`);
            }
          }
          else if (us.length >= 3) assert.ok(us.length === 3 && r === 0 && Math.abs(row[0].x) < 1e-9, `${id}: 한 장짜리 줄(셋일 때 V자의 맨 앞 가운데만)`);
        }
        for (const a of us) for (const b of us) if (a !== b) assert.ok(Math.abs(a.x - b.x) > 1e-6 || Math.abs(a.z - b.z) > 1e-6, `${id}: 같은 자리`);
        if (n >= 3) {
          // 화면에서 옆 끝 그림이 맨 뒷줄 발부터 맨 앞줄 발까지 틈 없이 이어진다(한 장짜리 앞줄은 둘째 줄 옆 끝이 앞줄 발까지 덮는다)
          const boxes = planBoxes(v, p);
          const byRow = rs.map((row) => row.map((u) => boxes[us.indexOf(u)]));
          const frontY = byRow[0][0][3];
          for (const side of [0, 1]) {
            const col = byRow.filter((bs) => bs.length >= 2).map((bs) => bs.reduce((a, b) => (side ? (b[1] > a[1] ? b : a) : (b[0] < a[0] ? b : a))));
            col.sort((a, b) => b[3] - a[3]);   // 뒷줄(아래)부터
            for (let i = 0; i + 1 < col.length; i++) assert.ok(col[i][2] <= col[i + 1][3], `${id}: 옆 끝 그림 사이 세로 틈 ${col[i][2] - col[i + 1][3]}px`);
            assert.ok(col[col.length - 1][2] <= frontY, `${id}: 옆 끝 그림이 앞줄 발까지 닿지 않는다`);
          }
          const cov = coverOf(v, p);
          covSum += cov.reduce((a, b) => a + b, 0) / cov.length; covN++;
        }
      }
      // 평균으로 그림의 대부분이 보인다(가장 좁은 보스전 화면도)
      assert.ok(covSum / covN <= 0.3, `${tag} ${dolly ? '보스전' : '달리기'}: 평균 가린 몫 ${(covSum / covN).toFixed(2)}`);
    }
  }
});

/* 이어 가기 한 걸음(c, n → c2, nn) 검사: 정수, 0장 없음, 합 ≤ n, 10 미만은 병사, 줄마다 두 장, keep 안(아니면 처음부터 짠 것).
   어림은 큰 무리(100명 이상)에서만, 처음부터 짠 것의 0.9 이상. 처음부터 짜면 정확한데 어림이면 — 그대로 둔 것(머뭇거림: 얻었는데 넘쳐 새 병사를
   그리지 않았거나, 잃었는데 어림 합보다 아직 많거나, 정확한 것이 한 명만 잃어도 무너지거나)이거나, 잃어서 넘쳐 낮은 단계를 뺀 것뿐 */
function checkStep(c, n, c2, nn, g, id) {
  assert.ok(c2.length === 4 && c2.every((k) => Number.isInteger(k) && k >= 0), id);
  if (nn >= 1) assert.ok(compCount(c2) >= 1, `${id}: 그림 0장`);
  assert.ok(compSum(c2) <= nn, `${id}: 합이 n보다 크다`);
  if (nn < 10) assert.deepEqual(c2, [nn, 0, 0, 0], id);
  if (nn >= 4) assert.ok(compCount(c2) >= needFor(g.m0), `${id}: ${compCount(c2)}장으로는 ${g.m0}줄 양옆을 못 덮는다`);
  const cap = g.m0 * g.W, f = composeSquad(nn, g);
  if (nn >= 10) assert.ok(compWidth(c2) <= FORM_LIM.keep * cap + 1e-6 || deepEq(c2, f), `${id}: 너무 빽빽하다`);
  if (compSum(c2) !== nn) {
    assert.ok(nn >= 100, `${id}: 작은 무리가 어림`);
    assert.ok(compSum(c2) >= 0.9 * compSum(f), `${id}: 어림이 처음부터 짠 것(${compSum(f)})보다 많이 적다`);
    if (compSum(f) === nn) assert.ok(deepEq(c2, c) || (nn < n && naiveBad(c, n, nn, g)), `${id}: 정확하게 그릴 수 있는데 어림(처음부터 짜면 [${f}])`);
  }
}
/* 이전 구성에 병사만 더하고 뺀 것(잃을 때 병사가 모자라면 가장 작은 합친 병사를 줄줄이 나눈다)이 넘치거나 양옆을 못 덮는가 — 그때만 거꾸로 바뀌어도 된다
   (작은 무리는 병력과 함께 몸 R이 줄고 늘어 들어갈 자리가 바뀐다) */
function naiveBad(c, n, nn, g) {
  const d = c.slice();
  d[0] += nn - (compSum(c) !== n ? Math.min(n, compSum(c)) : n);
  while (d[0] < 0) {
    let t = 1;
    while (t < 4 && !d[t]) t++;
    if (t >= 4) return true;
    d[t]--; d[t - 1] += 10;
  }
  return compWidth(d) > FORM_LIM.keep * g.m0 * g.W + 1e-6 || compCount(d) < needFor(g.m0);
}
/* 구성 a → b의 바꿈(위 단계부터 남는 차이를 열로 내린다): [10→병사, 100→10, 1000→100] 나뉜 수(+) / 합쳐진 수(−) */
function flowsOf(a, b) {
  const s3 = a[3] - b[3], s2 = a[2] - b[2] + 10 * s3, s1 = a[1] - b[1] + 10 * s2;
  return [s1, s2, s3];
}
/* 이어 가기 검사: 합치기·나누기 수(10:1 바꿈) — 위 단계부터 남는 차이를 열로 내린다. 큰 그림 하나가 줄줄이 풀리는 것
   (100 하나 → 10 아홉 + 병사 열: 단계마다 한 번씩 같은 쪽으로)은 그림 하나가 나뉘는 한 번으로 센다 */
function mergeOps(a, b) {
  const s3 = a[3] - b[3], s2 = a[2] - b[2] + 10 * s3, s1 = a[1] - b[1] + 10 * s2, ss = [s1, s2, s3];
  const ops = Math.abs(s1) + Math.abs(s2) + Math.abs(s3);
  const chain = ss.every((x) => x === 0 || x === 1) || ss.every((x) => x === 0 || x === -1);
  return ops > 1 && chain ? 1 : ops;
}
test('합친 병사 이어 가기: 한 명씩 늘고 줄 때 합치기·나누기는 많아야 한 번, 합은 정확, 채우기 창·양옆 규칙은 늘 지킨다, 오가도 깜빡이지 않는다', () => {
  const seqs = [];
  const ramp = (a, b) => { const s = []; for (let n = a; n !== b; n += a < b ? 1 : -1) s.push(n); s.push(b); return s; };
  seqs.push(['1→1200', ramp(1, 1200)], ['1200→1', ramp(1200, 1)], ['3100→2000', ramp(3100, 2000)], ['2000→3100', ramp(2000, 3100)]);
  for (const b of [10, 100, 1000]) {
    const s = [];
    for (let k = 0; k < 5; k++) s.push(...ramp(b - 4, b + 4), ...ramp(b + 3, b - 3));
    seqs.push([`${b} 근처 오가기`, s]);
  }
  {
    const s = [];
    for (let n = 7; n <= 9000; n *= 2) s.push(n);
    for (let n = 7168; n >= 3; n = Math.floor(n / 2)) s.push(n);
    seqs.push(['×2 ÷2', s]);
  }
  { const s = [205]; while (s[s.length - 1] > 0) s.push(Math.max(0, s[s.length - 1] - 45)); seqs.push(['205 −45씩', s]); }
  { const s = []; for (let n = 2864; n > 0; n -= 1 + (n % 7)) s.push(n); s.push(0); seqs.push(['2864 → 0 물려 줄기', s]); }
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    for (const dolly of [0, 1]) {
      const v = hbView(w, h, dpr, dolly);
      for (const [name, s] of seqs) {
        let n = s[0], c = composeSquad(n, geomOf(v, n)), big = 0;
        for (let i = 1; i < s.length; i++) {
          const nn = s[i], g = geomOf(v, nn), c2 = nextComp(c, n, nn, g);
          const id = `${tag} ${dolly ? '보스전' : '달리기'} ${name}: ${n}→${nn} [${c}]→[${c2}]`;
          checkStep(c, n, c2, nn, g, id);
          if (Math.abs(nn - n) === 1 && compSum(c) === n && compSum(c2) === nn) {
            const ops = mergeOps(c, c2);
            assert.ok(ops <= 1, `${id}: 합치기·나누기 ${ops}번`);
            if (ops) big++;
          }
          c = c2; n = nn;
        }
        // (병사 열 명마다 한 번은 나누거나 합쳐야 한다 — 그보다 조금 더까지)
        if (name.includes("→") && !name.includes("물려")) assert.ok(big <= s.length / 6, `${tag} ${name}: 합치기·나누기 ${big}번 / ${s.length}걸음`);
      }
      // 오가기: n ↔ n+1을 되풀이해도 처음 한 번 뒤로는 그대로
      for (const n0 of [12, 19, 99, 100, 129, 130, 199, 200, 202, 203, 209, 210, 299, 999, 1000, 1500]) {
        const g0 = geomOf(v, n0), g1 = geomOf(v, n0 + 1);
        let c = composeSquad(n0, g0);
        const seen = [];
        for (let k = 0; k < 6; k++) {
          const c1 = nextComp(c, n0, n0 + 1, g1);
          c = nextComp(c1, n0 + 1, n0, g0);
          seen.push(c.join(',') + '/' + c1.join(','));
        }
        assert.equal(new Set(seen.slice(1)).size, 1, `${tag} n=${n0}↔${n0 + 1} 깜빡임: ${seen.join(' ')}`);
      }
    }
  }
  // 배율이 조금씩 바뀌어도(보스전 카메라) 같은 구성이면 줄 배치를 지킨다
  const v0 = hbView(390, 844, 3, 0), v1 = hbView(390, 844, 3, 1);
  for (const n of [60, 205, 999, 2864]) {
    const R = Core.radius(n), s0 = hbScale(v0, R), s1 = hbScale(v1, R);
    let g = formGeom(R, ...s0), c = composeSquad(n, g), a = formArrange(c, g), flips = 0;
    for (let k = 1; k <= 40; k++) {
      const u = k / 40;
      g = formGeom(R, s0[0] + (s1[0] - s0[0]) * u, s0[1] + (s1[1] - s0[1]) * u, s0[2] + (s1[2] - s0[2]) * u);
      const c2 = nextComp(c, n, n, g);
      const a2 = formArrange(c2, g, c2.join(',') === a.comp ? a : null);
      if (a2.key !== a.key) flips++;
      c = c2; a = a2;
    }
    assert.ok(flips <= 2, `n=${n}: 보스전 카메라로 ${flips}번 다시 짰다`);
  }
});

test('합친 병사 이어 가기: n이 움직인 쪽으로만 — 잃을 때 합치지 않고 얻을 때 나누지 않는다, 그린 합도 n을 거스르지 않는다, 오가도 그대로', () => {
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    for (const dolly of [0, 1]) {
      const v = hbView(w, h, dpr, dolly);
      const geo = new Map(), G = (n) => { let g = geo.get(n); if (!g) { g = geomOf(v, n); geo.set(n, g); } return g; };
      for (const step of [1, 2, 3]) for (const dir of [-1, 1]) {
        let n = dir < 0 ? 3000 : 10, c = composeSquad(n, G(n));
        while (dir < 0 ? n - step >= 10 : n + step <= 3000) {
          const nn = n + dir * step, g = G(nn), c2 = nextComp(c, n, nn, g);
          const id = `${tag} ${dolly ? '보스전' : '달리기'} ${dir * step}씩: ${n}→${nn} [${c}]→[${c2}]`;
          checkStep(c, n, c2, nn, g, id);
          // 그린 합은 n이 움직인 쪽으로만(어림도)
          assert.ok(dir < 0 ? compSum(c2) <= compSum(c) : compSum(c2) >= compSum(c), `${id}: 그린 합이 거꾸로`);
          // 바뀜도 그쪽으로만: 잃을 때 나누기만, 얻을 때 합치기만(병사만 더하고 빼서는 넘치거나 양옆을 못 덮을 때 말고)
          const fl = flowsOf(c, c2);
          if (dir < 0 ? fl.some((x) => x < 0) : fl.some((x) => x > 0)) assert.ok(naiveBad(c, n, nn, g), `${id}: ${dir < 0 ? '잃는데 합쳤다' : '얻는데 나눴다'} ${fl}`);
          // 합치기·나누기가 없으면 그림은 n이 바뀐 만큼만 생기거나 사라진다
          if (fl.every((x) => x === 0)) assert.ok(Math.abs(compCount(c2) - compCount(c)) <= step, `${id}: 그림 ${compCount(c)}→${compCount(c2)}장`);
          c = c2; n = nn;
        }
      }
      // 오가기(n ↔ n+1, 아물기·물리기): 처음 몇 번 뒤로는 합치기·나누기 없이 병사 하나만 — 60명부터(더 작으면 줄마다 두 장 규칙에 걸려 어쩔 수 없을 때가 있다)
      for (let n0 = 60; n0 <= 3000; n0 += n0 < 1200 ? 1 : 3) {
        let c = composeSquad(n0, G(n0)), c1 = null;
        for (let k = 0; k < 3; k++) { c1 = nextComp(c, n0, n0 + 1, G(n0 + 1)); c = nextComp(c1, n0 + 1, n0, G(n0)); }
        c1 = nextComp(c, n0, n0 + 1, G(n0 + 1));
        assert.ok(flowsOf(c, c1).every((x) => x === 0) && compSum(c1) - compSum(c) <= 1, `${tag} ${dolly ? '보스전' : '달리기'} ${n0}↔${n0 + 1}: [${c}]↔[${c1}] 깜빡임`);
      }
    }
  }
});

test('합친 병사 불꽃·붉은 빛: 차례(ph·hr)로 고르게 — 한 프레임에 몰리지 않고 모든 쏘는 그림이 주기마다 한 번, 맞을 때마다 몇 장씩', async () => {
  for (let k = 1; k <= 30; k++) for (let per = 5; per <= 20; per++) for (const low of [false, true]) {
    const fired = new Array(k).fill(0), span = (low ? 2 : 1) * per;
    for (let f = 0; f < span * 6; f++) {
      let c = 0;
      for (let ph = 0; ph < k; ph++) if (muzzleOn(f, ph, per, low)) { c++; fired[ph]++; }
      assert.ok(c <= Math.ceil(k / per), `${k}장 주기 ${per}${low ? ' 낮은 품질' : ''}: 프레임 ${f}에 ${c}장이 한꺼번에`);
      if (low && (f & 1)) assert.equal(c, 0);
    }
    assert.ok(fired.every((x) => x === 6), `${k}장 주기 ${per}${low ? ' 낮은 품질' : ''}: 쏘지 않거나 더 쏘는 그림 ${fired}`);
  }
  // 렌더러는 차례로 쏘고 붉어진다(id 곱셈은 주기와 약수를 나누면 모두 한꺼번에·아무도 안 된다)
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  assert.match(src, /u\.fire && muzzleOn\(f60, u\.ph, firePeriod, quality === 'low'\)/);
  assert.match(src, /\(u\.hr \+ hurtSeed\) % hurtMod === 0/);
  assert.match(src, /hurtMod = clamp\(Math\.ceil\(NU \/ 3\), 1, 11\)/);
  // 차례 0..NU−1이면 맞을 때마다(hurtSeed 0~10) 붉어지는 그림은 ⌊NU/mod⌋~⌈NU/mod⌉장 — 모두나 아무도가 아니다
  for (let NU = 1; NU <= 30; NU++) {
    const mod = Math.min(11, Math.max(1, Math.ceil(NU / 3)));
    for (let seed = 0; seed < 11; seed++) {
      let c = 0;
      for (let hr = 0; hr < NU; hr++) if ((hr + seed) % mod === 0) c++;
      assert.ok(c >= Math.floor(NU / mod) && c <= Math.ceil(NU / mod), `${NU}장: 한 번 맞아 ${c}장이 붉어진다`);
    }
  }
});

test('합친 병사 전차: 흰 별(분대장 금별과 다르게), 뒷줄이 전차를 1/3쯤만 가린다(전차 줄 뒤를 TANK_GAP까지 더 띄운다)', () => {
  const sh = SHEETS.sq1000;
  for (const fr of sh.frames) {
    const top = fr.slice(0, 11).join('');
    assert.ok(top.includes('W') && !/[yY]/.test(top), '포탑 별은 흰색');
  }
  assert.ok(TANK_GAP <= TIER[2].h - 1 && TANK_GAP >= TIER[3].h * 2 / 3, `TANK_GAP ${TANK_GAP}`);
  const v = hbView(390, 844, 3, 0);
  for (const n of [2000, 2864]) {
    const p = planOf(v, n), cov = coverOf(v, p);
    const tanks = p.units.map((u, i) => [u, cov[i]]).filter(([u]) => u.t === 3).map(([, c]) => c);
    assert.ok(tanks.length && Math.max(...tanks) <= 1 / 3 + 0.01, `n=${n} [${p.comp}] ${p.arr.sizes}: 전차가 ${tanks.map((x) => x.toFixed(2))}만큼 가렸다`);
  }
});

test('충돌 크기: 그린 무리의 끝 = 분대 반지름 R(옆)·SQUAD_DEPTH·R(앞뒤), 맞는 몸(hitHalf)은 그린 폭의 80~100%', () => {
  const sb = spriteBox('soldier');
  assert.deepEqual([sb.L, sb.R, sb.H], [TIER[0].halfL, TIER[0].halfR, TIER[0].h]);
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    for (const dolly of [0, 1]) {
      const v = hbView(w, h, dpr, dolly);
      assert.ok(project(v, 0, 0, 0));
      for (const n of HB_NS) {
        const R = Core.radius(n), H = Core.hitHalf(R), [ppm] = hbScale(v, R);
        const p = planOf(v, n);
        let l = 0, r = 0, f = -9, bk = 9;
        for (const u of p.units) {
          l = Math.min(l, u.x - TIER[u.t].halfL / ppm); r = Math.max(r, u.x + TIER[u.t].halfR / ppm);
          f = Math.max(f, u.z); bk = Math.min(bk, u.z);
        }
        const id = `${tag} ${dolly ? '보스전' : '달리기'} n=${n} [${p.comp}]`;
        const drawn = Math.min(r, -l);
        assert.ok(H <= drawn + 1e-9, `${id}: 맞는 몸 ±${H.toFixed(2)} > 그린 무리 ±${drawn.toFixed(2)}`);
        if (n >= 3) {
          assert.ok(Math.abs(r - R) < 0.02 && Math.abs(-l - R) < 0.02, `${id}: 그린 무리 [${l.toFixed(2)}, ${r.toFixed(2)}] ≠ ±R ${R.toFixed(2)}`);
          assert.ok(H >= 0.8 * drawn, `${id}: 맞는 몸 ${H.toFixed(2)} < 그린 폭 ${drawn.toFixed(2)}의 80%`);
          const D = Core.SQUAD_DEPTH * R;
          assert.ok(f <= D && f >= D - FORM_IN - 0.01 && bk >= -D && bk <= -D + FORM_IN + 0.01, `${id}: 앞뒤 발 [${bk.toFixed(2)}, ${f.toFixed(2)}] ≠ ±${D.toFixed(2)}(− ${FORM_IN})`);
        }
      }
    }
  }
  // 특수병·영웅은 무리 뒤(맞는 몸 밖, 옆으로는 분대 폭 안 — 옆에서 오는 좀비가 먼저 닿지 않게)
  // 넷째 자리(무한모드 유물 — RELICS.fourth.slots)까지: 자리끼리 겹치지 않는다
  for (const n of [12, 60, 300]) {
    const R = Core.radius(n), q = { z: 0 };
    const seen = new Set();
    for (let i = 0; i < RELICS.fourth.slots; i++) {
      const sl = slotPos(q, i, R, 0);
      assert.ok(sl.z < -Core.SQUAD_DEPTH * R && Math.abs(sl.x) <= R, `n=${n} 특수병 ${i} 자리 ${JSON.stringify(sl)}`);
      const k = sl.x.toFixed(3) + ',' + sl.z.toFixed(3);
      assert.ok(!seen.has(k), `n=${n} 특수병 ${i} 자리가 앞 자리와 겹친다`);
      seen.add(k);
    }
    assert.ok(heroZ(q, R) < slotPos(q, 0, R, 0).z);
  }
});

/* 좀비·톱날이 무는 경계(core.touches가 막 참이 되는 자리)에서, 화면의 좀비 그림과 가장 가까운 분대 그림(단계마다 제 크기) 사이 픽셀 틈 —
   양수면 '안 닿았는데 물렸다'. 폰 ≤ 0px, 데스크톱 ≤ 2px. 옆에서 닿을 때 그림이 겹치는 깊이는 5px·좀비 그림 폭의 35% 이하(그만큼은 봐준다 —
   가장 너그러운 것은 360×640 보스전의 질주 좀비 5px) */
test('충돌 크기: 무는 순간 그림도 닿는다 — 좀비·톱날(옆·앞·뒤·모서리)', () => {
  const kinds = [['grunt', 'grunt'], ['runner', 'runner'], ['spit', 'spit'], ['brute', 'brute'], ['saw', 'saw']];
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    const lim = tag === '1280x720' ? 2 : 0;
    for (const dolly of [0, 1]) {
      const v = hbView(w, h, dpr, dolly);
      for (const n of [1, 3, 5, 9, 12, 13, 20, 25, 30, 60, 90, 100, 130, 205, 290, 300, 1000, 2864, 9999]) {
        const R = Core.radius(n), H = Core.hitHalf(R), hz = Core.SQUAD_DEPTH * R;
        const plan = planOf(v, n);
        const boxes = planBoxes(v, plan);
        for (const [k, sheet] of kinds) {
          const fr = k === 'saw' ? 0.35 : Core.FOE_BASE[k].r;
          const a = k === 'saw' ? 0.55 : Core.FOE_HX * fr;
          const sb = spriteBox(sheet);
          let worst = -99, at = null, side0 = -99;
          for (const side of [-1, 1]) for (let j = -60; j <= 60; j++) {
            const dz = (j / 60) * (hz + fr) * 0.999;
            const ez = Math.max(0, Math.abs(dz) - hz) / fr;
            if (ez >= 1) continue;
            const dx = side * (H + a * Math.sqrt(1 - ez * ez) - 0.005);
            assert.ok(Core.touches(dx, dz, H, hz, a, fr));
            project(v, dx, 0, dz);
            const px = Math.round(P.x), py = Math.round(P.y) - (k === 'saw' ? Math.round(P.s * 0.15) : 0);
            const fb = [px - sb.L, px + sb.R, py - sb.H, py];
            let best = 99;
            for (const s of boxes) {
              const gx = Math.max(s[0] - fb[1], fb[0] - s[1]), gy = Math.max(s[2] - fb[3], fb[2] - s[3]);
              best = Math.min(best, Math.max(gx, gy));
            }
            if (best > worst) { worst = best; at = [+dx.toFixed(2), +dz.toFixed(2)]; }
            if (j === 0 && side === 1) side0 = -best;   // 바로 옆: 겹친 깊이(px)
          }
          const id = `${tag} ${dolly ? '보스전' : '달리기'} n=${n} [${plan.comp}] ${k}`;
          assert.ok(worst <= lim, `${id}: 물린 순간 그림 사이 ${worst}px (자리 ${at})`);
          if (n >= 3) assert.ok(side0 <= Math.max(5, 0.35 * (sb.L + sb.R)), `${id}: 옆에서 ${side0}px 겹쳐야 문다(너무 늦다)`);
        }
      }
    }
  }
});

test('충돌 크기: 물체마다 맞는 폭 ≤ 그린 폭(좀비 접촉·톱날·총알 받는 폭·보스 몸통·독침 고리·벽)', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  const STEPS3 = [1, 0.75, 0.5];
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    const v = hbView(w, h, dpr, 0);
    // 닿는 거리(분대 가까이, 원래 크기)에서: 접촉 폭(FOE_HX·r)은 그린 반폭의 65~115%(그림은 픽셀 크기가 고정이라 화면마다 1.3배까지 다르다 —
    // 질주 좀비는 졸개와 같은 그림에 몸이 작아 가장 너그럽다), 분대 몸과 더한 접촉 거리는 그린 것보다 크지 않고 그 80% 이상(병력 12명부터)
    for (const k of ['grunt', 'runner', 'spit', 'brute']) {
      const r = Core.FOE_BASE[k].r, sb = spriteBox(k);
      for (const n of [3, 12, 60, 300]) for (const u of [0, 0.5, 1]) {
        const R = Core.radius(n);
        const dz = u * (Core.SQUAD_DEPTH * R + r);   // 무는 깊이(옆 ~ 앞)
        project(v, 0, 0, dz);
        const fw = (sb.L + sb.R) / 2 / P.s;
        const hx = Core.FOE_HX * r;
        assert.ok(hx >= 0.65 * fw && hx <= 1.15 * fw, `${tag} ${k} dz=${dz.toFixed(2)}: 접촉 반폭 ${hx.toFixed(2)} vs 그림 ${fw.toFixed(2)}`);
        {
          const c = Core.hitHalf(R) + hx;
          assert.ok(c <= R + fw + 0.005, `${tag} ${k} n=${n}: 접촉 거리 ${c.toFixed(2)}가 그린 것 ${(R + fw).toFixed(2)}보다 크다`);
          if (n >= 12) assert.ok(c >= 0.8 * (R + fw), `${tag} ${k} n=${n}: 접촉 거리 ${c.toFixed(2)} < 그린 것의 80%`);
        }
      }
      // 총알 받는 폭(r + 0.12)은 쏘는 거리(6~25m, 축소 단계 포함)에서 그린 반폭의 범위 안(조금 넓은 쪽 — 화면에서 1~2px)
      let st, lo = 9, hi = 0;
      for (let dz = 25; dz >= 6; dz -= 0.25) {
        project(v, 0, 0, dz);
        st = pickStep((P.s * (WORLD_H[k] || 1.05)) / (sb.H - 2), st, STEPS3);
        const half = ((sb.L + sb.R) / 2) * STEPS3[st] / P.s;
        lo = Math.min(lo, half); hi = Math.max(hi, half);
      }
      const bh = r + 0.12;
      assert.ok(bh >= lo && bh <= hi * 1.05, `${tag} ${k}: 총알 받는 폭 ±${bh.toFixed(2)}가 그린 반폭 ${lo.toFixed(2)}~${hi.toFixed(2)} 밖`);
    }
    // 톱날: 날 폭(w.w = 1.1, 생성기)의 반 ≤ 그린 날 반폭 + 은혜 — 분대 몸과 더한 접촉 거리가 그린 것보다 크지 않다
    const sw = spriteBox('saw');
    for (const dz of [0, 1, 2]) {
      project(v, 0, 0, dz);
      const half = Math.min(sw.L, sw.R) / P.s;
      for (const n of [3, 12, 60, 300]) { const R = Core.radius(n); assert.ok(Core.hitHalf(R) + 0.55 <= R + half + 0.005, `${tag} 톱날 n=${n}: 접촉 ${(Core.hitHalf(R) + 0.55).toFixed(2)} > 그림 ${(R + half).toFixed(2)}`); }
    }
  }
  // 생성기가 만드는 톱날 폭은 1.1
  const lv = Core.prepareLevel(6);
  assert.ok(lv.saws.length > 0 && lv.saws.every((s) => s.w === 1.1), '톱날 폭');
  // 보스 몸통(BOSS_HIT): 원래 크기 그림에서 팔 안쪽 끝(몸통·허리띠·다리) 안 — 총알 받는 띠가 팔까지 넓지 않다
  {
    const sh = SHEETS.boss;
    const R = outline(frameRaster(sh.frames[0], palOf(sh.pal)), OUT);
    const pxPerM = (R.h - 2) / WORLD_H.boss;
    // 허리띠 줄(발에서 26~30px 위): 몸통 폭
    const ax = R.w >> 1;
    let belt = 0;
    for (let y = R.h - 31; y <= R.h - 27; y++) for (let x = 0; x < R.w; x++) if (R.get(x, y) === OUT && Math.abs(x - ax) < 30) belt = Math.max(belt, Math.abs(x - ax));
    assert.ok(Core.BOSS_HIT * pxPerM <= 34 && Core.BOSS_HIT * pxPerM >= 24, `보스 몸통 ±${Core.BOSS_HIT}m = ${(Core.BOSS_HIT * pxPerM).toFixed(1)}px (조끼 ±34px, 허리띠 ±26px)`);
    void belt;
  }
  // 빗나간 총알은 보스 뒤로 그린다(팔을 뚫고 가는 것처럼 보이지 않게), 독침 고리 = SPIT_R, 벽·상자·철창은 x0~x1 그대로
  assert.match(src, /push\(s\.boss\.z \+ 0\.05, 11, null\)/, '보스 뒤 총알 그리기 항목');
  assert.match(src, /\(b\.z \+ ext > plane\) !== behind/, '총알 판을 지난 총알만 보스 뒤로');
  assert.match(src, /const sr = sp\.r \|\| SPIT_R;[\s\S]*?ellRing\(P\.x, P\.y, sr \* P\.s, sr \* P\.s \* 0\.38, 1\)/, '독침 고리 = SPIT_R(보스 독침 범위 강화면 sp.r — 23.2, core도 같은 폭으로 맞힌다)');
  assert.doesNotMatch(src, /1\.2 \* P\.s \* 0\.38/, '독침 고리를 숫자로 그리지 않는다');
  assert.match(src, /function boxFaces\(p, H, depth = 0\.35\) \{\s*const z0 = p\.z - depth, z1 = p\.z \+ depth;\s*if \(!project\(view, p\.x0, H, z1\)\)/, '벽·상자는 x0~x1로 그린다');
  // 충돌 크기 보기는 시뮬레이션의 hitShapes만 그린다
  assert.match(src, /const sh = hitShapes\(s\);/);
});

/* 무한모드 2단계(탄 효과): 카드·탄종 상자 위·HUD 칩의 총알 아이콘과, 효과를 얻은 판의 총알 모양 */
test('탄 효과 아이콘: 탄종마다 fx_<id>(9×9 정사각), 가장 많은 색이 그 탄종 색, 모양이 서로 다르다 · 상자 위 표시·총알 모양', async () => {
  const fs = await import('node:fs');
  const { AMMO, AMMO_IDS } = await import('../assets/roster.js');
  const { shotAmmo } = await import('../assets/render.js');
  const masks = [];
  for (const id of AMMO_IDS) {
    const rows = ICONS['fx_' + id];
    assert.ok(rows, `아이콘 fx_${id}`);
    assert.equal(rows.length, 9, `fx_${id} 높이 9`);
    assert.equal(rows[0].length, 9, `fx_${id} 폭 9(DOM 칸이 정사각이라 늘어나지 않게)`);
    const R = frameRaster(rows, ICON_PAL_EXPORT);
    const n = new Map();
    for (const c of R.a) if (c) n.set(c, (n.get(c) | 0) + 1);
    const top = [...n.entries()].sort((a, b) => b[1] - a[1])[0][0];
    assert.ok(deltaE(top, AMMO[id].color) < 8, `fx_${id}: 가장 많은 색 ${top}이 탄종 색 ${AMMO[id].color}과 같은 계열`);
    masks.push(R.a.map((c) => (c ? 1 : 0)).join(''));
  }
  assert.equal(new Set(masks).size, masks.length, '탄 효과 아이콘 실루엣이 서로 다르다');
  // 렌더러: 탄종 상자({ type: 'fx', a })는 무기 아이콘 대신 그 효과의 총알, 상자 위에 내용물 표시(꼭 깨야 하는 보급 상자(prop.key)면 그 표시가 금테 — 열쇠 그림은 쓰지 않는다)
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  assert.match(src, /t === 'fx' \? \(fxOk && AMMO_COL\[r\.a\] \? 'fx_' \+ r\.a : 'men'\)/, '상자 몸 아이콘이 탄 효과 총알(얻을 수 없게 됐으면 병사 — core도 병사를 준다)');
  assert.match(src, /const fxOk = !!\(p\.reward && p\.reward\.type === 'fx' && fxCan\(s, p\.reward\.a\)\)/, '얻을 수 있는지는 core.fxCan으로');
  assert.match(src, /if \(fxOk\) fxMark\(mx, yTop, w, p\.reward\.a, p\.key === true\)/, '상자 위에 내용물 표시');
  assert.match(src, /if \(p\.key === true && !fxOk\) yTop = keyMark\(mx, yTop, w, crateIcon\(p\.reward, false\)\)/, '보급 상자 표시는 금테 안의 내용물');
  assert.doesNotMatch(src, /atlas\.icon\('key'\)/, '열쇠 그림은 그리지 않는다(열쇠로 여는 것이 없다)');
  // 떠오르는 'Lv2'는 미리 구운 글자 짝(특수병 레벨 업과 같은 색)만 쓴다 — 그리는 중 굽기 0
  for (const m of src.matchAll(/'Lv' \+ e\.(?:lv|to), '(#[0-9A-F]+)', \{[^}]*out: PANEL\.unit\.out/g)) assert.ok(GLYPH_PAIRS.some(([f, o]) => f === m[1] && o === GLYPH_PAIRS[4][1]), m[0]);
  // 총알 모양: 출격 탄종이 먼저(대신 쪽까지 진 탄), 없으면 가장 높은 탄 효과(같으면 탄종 순서), 효과가 없는 판(1단계·캠페인)은 예전 그대로
  assert.equal(shotAmmo({ ammo: 'frost', endless: { fx: { frost: 2, pierce: 3 } } }), 'frost');
  assert.equal(shotAmmo({ endless: { fx: { burst: 1, rapid: 2 } } }), 'rapid');
  assert.equal(shotAmmo({ endless: { fx: { burst: 2, rapid: 2 } } }), 'burst');
  assert.equal(shotAmmo({ endless: { unl: 1 } }), '');
  assert.equal(shotAmmo({}), '');
});

/* 무한모드 2단계 장애물(단계 해금 기획서 4절): 폭발 드럼통·방패 정예의 방패 도트, 장갑문·폭발 반경의 그린 크기 = 맞는 크기, 충돌 크기 보기의 새 모양, 처음 보는 장애물 안내 */
test('장애물 그림: 드럼통(빨강, 길가 통과 다르게, 총알 받는 폭 = 그린 폭)·방패(청록 테두리, 눈은 방패 위)·장갑문(벽보다 높고 두껍다)·폭발 반경·충돌 크기 보기', async () => {
  const fs = await import('node:fs');
  const { OBSTACLES } = await import('../assets/roster.js');
  const R_ = await import('../assets/render.js');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  const main = fs.readFileSync(new URL('../assets/main.js', import.meta.url), 'utf8');
  const top = (R) => { const n = new Map(); for (const c of R.a) if (c && c !== OUT) n.set(c, (n.get(c) | 0) + 1); return [...n.entries()].sort((a, b) => b[1] - a[1])[0][0]; };
  // 드럼통: 두 장(보통·밝은 마름모)이 같은 격자, 가장 많은 색이 빨강(나쁨 색 계열) — 길가 소품 통(주황)·상자(나무)와 ΔE 20 이상
  const dr = SHEETS.drum;
  assert.equal(dr.frames.length, 2, '드럼통 두 장');
  assert.deepEqual(dr.frames[1].map((r) => r.length), dr.frames[0].map((r) => r.length), '두 장의 격자가 같다(깜박여도 자리가 그대로)');
  const drumTop = top(frameRaster(dr.frames[0], palOf(dr.pal)));
  assert.ok(deltaE(drumTop, '#E8384F') < 8, `드럼통 몸 색 ${drumTop}은 빨강`);
  const barrelTop = top(frameRaster(SHEETS.barrel.frames[0], palOf(SHEETS.barrel.pal)));
  for (const c of [barrelTop, '#C98A4E']) assert.ok(deltaE(drumTop, c) >= 20, `드럼통 ${drumTop} vs ${c}: ΔE ${deltaE(drumTop, c).toFixed(1)}`);
  // 총알 받는 폭(core OBST.drum.w — x0~x1의 반)은 쏘는 거리(6~25m, 축소 단계 포함)에서 그린 반폭 범위 안(좀비 검사와 같은 규칙)
  const STEPS3 = [1, 0.75, 0.5];
  const db = spriteBox('drum');
  for (const [tag, w, h, dpr] of HB_VIEWS) {
    const v = hbView(w, h, dpr, 0);
    let st, lo = 9, hi = 0;
    for (let dz = 25; dz >= 6; dz -= 0.25) {
      project(v, 0, 0, dz);
      st = pickStep((P.s * WORLD_H.drum) / (db.H - 2), st, STEPS3);
      const half = ((db.L + db.R) / 2) * STEPS3[st] / P.s;
      lo = Math.min(lo, half); hi = Math.max(hi, half);
    }
    const bh = Core.OBST.drum.w;
    assert.ok(bh >= lo && bh <= hi * 1.05, `${tag} 드럼통: 맞는 반폭 ${bh}가 그린 반폭 ${lo.toFixed(2)}~${hi.toFixed(2)} 밖`);
  }
  assert.match(src, /const want = \(P\.s \* WORLD_H\[key\]\) \/ \(sh\.frames\[0\]\[0\]\.h - 2\)/, '렌더러도 WORLD_H(선 통 drum · 누운 통 drumRoll)로 축소 단계를 고른다');
  // 94절 굴러오는 통(prop.roll)은 누운 통 drumRoll: 선 통과 같은 폭(13px = 맞는 폭 0.9m) · 같은 1px 크기(WORLD_H ÷ 줄 수) · 네 장(위험 띠가 한 줄씩 아래로)
  assert.match(src, /const key = p\.roll \? 'drumRoll' : 'drum'/, '굴러오는 통은 누운 통 그림');
  { const D = SHEETS.drum.frames[0], Rl = SHEETS.drumRoll.frames;
    assert.equal(Rl.length, 4); for (const f of Rl) { assert.equal(f.length, 9); for (const r of f) assert.equal(r.length, D[0].length, '폭 = 선 통'); }
    assert.ok(Math.abs(WORLD_H.drumRoll / Rl[0].length - WORLD_H.drum / D.length) < 1e-9, '1px 크기 = 선 통');
    const bandRow = (f) => f.findIndex((r, y) => y > 0 && y < 8 && /[yo]/.test(r));
    assert.deepEqual([0, 1, 2, 3].map((i) => bandRow(Rl[i])), [4, 1, 2, 3], '띠가 장마다 한 줄 아래로(4줄마다 하나)'); }
  // 방패: 테두리 = 정예 표식 색(OBSTACLES.shield.color, 렌더러 ELITE_COL.shield도 같은 값), 졸개(지역 옷 모두)의 모든 프레임에서 렌더러 자리(shieldAt)에 두면 눈(W)은 안 가리고 옷(u·U)은 60% 넘게 가린다
  const rs = SHEETS.riotShield;
  assert.equal(palOf(rs.pal).t, OBSTACLES.shield.color, '방패 테두리 = 방패 정예 색');
  assert.match(src, /shield: \{ ring: OBSTACLES\.shield\.color/, '발밑 고리·머리 표식도 같은 색');
  const S = outline(frameRaster(rs.frames[0], palOf(rs.pal)), OUT);
  for (const name of Object.keys(SHEETS).filter((k) => k === 'grunt' || k.startsWith('grunt_'))) {
    SHEETS[name].frames.forEach((rows, fr) => {
      const gw = rows[0].length + 2, gh = rows.length + 2, at = R_.shieldAt(fr);
      const cover = new Set();
      for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (S.get(x, y)) cover.add(((gw >> 1) + at.dx - (S.w >> 1) + x - 1) + ',' + (gh - 1 + at.dy - (S.h - 1) + y - 1));
      let eyes = 0, shirt = 0, hid = 0;
      const cheek = rows.findIndex((r) => r.includes('p'));   // 눈 = 볼(p) 줄 위의 W(달려드는 그림의 벌린 입 이빨 W는 가려도 된다)
      rows.forEach((r, y) => [...r].forEach((ch, x) => {
        if (ch === 'W' && y < cheek) { eyes++; assert.ok(!cover.has(x + ',' + y), `${name}[${fr}]: 방패가 눈(${x},${y})을 가린다`); }
        if ((ch === 'u' || ch === 'U') && y > cheek) { shirt++; if (cover.has(x + ',' + y)) hid++; }   // 옷 = 볼 아래(눈 모자의 u는 빼고)
      }));
      assert.ok(eyes >= 2, `${name}[${fr}] 눈`);
      assert.ok(hid / shirt > 0.6, `${name}[${fr}]: 방패가 몸(옷)을 ${hid}/${shirt}만 가린다`);
    });
  }
  // 장갑문: 폭은 벽처럼 x0~x1(boxFaces), 벽보다 높고 두껍다, 숫자는 체력(벽과 같은 규칙)
  assert.ok(R_.DOOR_H > R_.WALL_H && R_.DOOR_D > 0.35, `장갑문 ${R_.DOOR_H}×${R_.DOOR_D}m vs 벽 ${R_.WALL_H}×0.35m`);
  assert.match(src, /const top = boxFaces\(p, DOOR_H, DOOR_D\);/, '장갑문은 x0~x1로 그린다');
  assert.match(src, /function drawDoor[\s\S]*?const t = hideNum\(s, p\) \? '\?' : String\(Math\.max\(1, Math\.ceil\(p\.hp\)\)\);/, '장갑문 숫자 = 체력(가려진 길이 아니면)');
  assert.match(src, /k === 'door'\) drawDoor\(s, it\.o\); else if \(k === 'drum'\) drawDrum\(s, it\.o, bio\)/, '소품 종류마다 그림');
  // 드럼통 체력 숫자의 글자 색 짝은 미리 굽는다(그리는 중 굽기 0)
  const m = src.match(/function drawDrum[\s\S]*?font\.draw\([^;]*fill: '(#[0-9A-F]+)', out: PANEL\.bad\.out/);
  assert.ok(m && GLYPH_PAIRS.some(([f, o]) => f === m[1] && o === GLYPH_PAIRS[2][1]), '드럼통 숫자 색 짝');
  // 충돌 크기 보기: 장애물이 있는 구간(2단계 판 4구간)의 모든 모양 종류에 색, 폭발 반경 = 그리는 원(blastRing) = core의 원
  const kinds = new Set();
  for (const seed of [1, 2, 3, 4]) {
    const st = Core.newGame(Core.buildSegment(seed, 4, 400, 2, 0, { obs: true }));
    const shapes = Core.hitShapes(st);
    for (const h of shapes) { kinds.add(h.k); assert.ok(R_.HB_COL[h.k], `충돌 크기 보기 색 없음: ${h.k}`); }
    for (const p of st.props.filter((q) => q.kind === 'drum')) {
      const b = shapes.find((h) => h.k === 'blast' && Math.abs((h.x0 + h.x1) / 2 - (p.x0 + p.x1) / 2) < 1e-9 && Math.abs((h.z0 + h.z1) / 2 - p.z) < 1e-9);
      assert.ok(b && b.ell, '드럼통마다 폭발 반경(원)');
      const pts = R_.blastRing(p, 32);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
      for (const [a, c] of [[x0, b.x0], [x1, b.x1], [z0, b.z0], [z1, b.z1]]) assert.ok(Math.abs(a - c) < 1e-9, '그리는 원 = hitShapes blast');
      // 원 위의 점에 걸친 상자는 부서지고(blastReach), 조금 밖이면 안 부서진다 — 그린 원이 core의 판정과 같다
      for (let i = 0; i < pts.length; i += 2) {
        const dx = pts[i] - (p.x0 + p.x1) / 2, dz = pts[i + 1] - p.z, k = 1 - 1e-6, j = 1 + 1e-3;
        const at = (u) => ({ x0: (p.x0 + p.x1) / 2 + dx * u, x1: (p.x0 + p.x1) / 2 + dx * u, z: p.z + dz * u });
        assert.ok(Core.blastReach(p, at(k)) && !Core.blastReach(p, at(j)), '폭발 반경 가장자리');
      }
    }
  }
  for (const k of ['door', 'drum', 'blast']) assert.ok(kinds.has(k), `시험 구간에 ${k}가 있다`);
  assert.notEqual(R_.HB_COL.drum, R_.HB_COL.blast, '드럼통 선과 폭발 반경은 다른 색');
  assert.match(src, /for \(const p of s\.props\) if \(p\.kind === 'drum' && p\.alive && !p\.passed\) drawBlastZone\(s, p\);/, '바닥에 폭발 반경');
  assert.match(src, /blastRing\(p, RING_N, ringPts\);/, '바닥 원도 blastRing으로');
  // 이벤트 그림: 폭발·상자 잃음(잔해)·드럼통 처치·장갑문 부서짐
  for (const re of [/case 'blast': \{/, /case 'crateLost': \{/, /e\.by === 'drum' && lastBlast/, /case 'wallBreak':\s*if \(e\.kind === 'door'\)/]) assert.match(src, re);
  // 화면(main.js): 처음 보는 장애물은 종류마다 한 번 안내(저장 tips 'obs-<종류>', 이름·글은 roster OBSTACLES), 상자 안내는 드럼통·장갑문에 뜨지 않는다
  assert.match(main, /case 'obstacle': \{\s*[^}]*const O = OBSTACLES\[e\.kind\];\s*if \(O\) tip\('obs-' \+ e\.kind, `\$\{O\.name\}: \$\{O\.text\(\)\}`, true\);/);
  assert.match(main, /if \(p\.kind === 'door' \|\| p\.kind === 'drum'\) continue;/);
  for (const k of Object.keys(OBSTACLES)) assert.ok(OBSTACLES[k].name && OBSTACLES[k].text().length > 8 && /[가-힣]요/.test(OBSTACLES[k].text()), `${k} 안내 글(해요체)`);
});

/* 무한모드 3·5단계(유물): 유물 아이콘, 무기 4단계(과부하 코일) 색·칸·총알, 나침반 표시(그린 것 = 받는 것), 유물 화면·이벤트·HUD의 연결 */
test('유물 그림: relic_<id> 아이콘(9×9, 실루엣이 서로·다른 아이콘과 다르다) · 무기 4단계 색·칸·불꽃 · 나침반 상자 표시 · 유물 카드·HUD·방패막·알 확률', async () => {
  const fs = await import('node:fs');
  const R_ = await import('../assets/render.js');
  const { AMMO_IDS } = await import('../assets/roster.js');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  const main = fs.readFileSync(new URL('../assets/main.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const mask = (rows) => frameRaster(rows, ICON_PAL_EXPORT).a.map((c) => (c ? 1 : 0)).join('');
  // 아이콘: 유물마다 하나, 9×9 정사각(카드 칸·HUD 칸이 정사각), 실루엣이 서로 다르고 다른 9×9 아이콘(탄 효과 등)과도 다르다
  const others = Object.keys(ICONS).filter((k) => !k.startsWith('relic_') && ICONS[k].length === 9 && ICONS[k][0].length === 9).map((k) => mask(ICONS[k]));
  const mine = [];
  for (const id of RELIC_IDS) {
    const rows = ICONS['relic_' + id];
    assert.ok(rows, `아이콘 relic_${id}`);
    assert.equal(rows.length, 9, `relic_${id} 높이 9`);
    for (const r of rows) assert.equal(r.length, 9, `relic_${id} 폭 9`);
    const m = mask(rows);
    assert.ok(m.split('1').length - 1 >= 30, `relic_${id}: 칠한 칸이 너무 적다(작게 줄여도 읽히게)`);
    assert.ok(!others.includes(m), `relic_${id} 실루엣이 다른 아이콘과 같다`);
    mine.push(m);
  }
  assert.equal(new Set(mine).size, mine.length, '유물 아이콘 실루엣이 서로 다르다');
  // 무기 단계 색: core WEAPON의 단계마다 하나(과부하 코일의 4단계 포함), 서로 ΔE 15 이상. 단계 칸은 WTIER 끝까지(예전 3칸 자르기 없음)
  assert.equal(R_.WTIER.length, Core.WEAPON.length, '무기 단계마다 색');
  for (let i = 0; i < R_.WTIER.length; i++) for (let j = i + 1; j < R_.WTIER.length; j++) assert.ok(deltaE(R_.WTIER[i], R_.WTIER[j]) >= 15, `무기 색 ${i}·${j}`);
  assert.match(src, /const tierN = clamp\(q\.tier \| 0, 0, WTIER\.length - 1\);/, '단계 칸은 4단계까지');
  assert.doesNotMatch(src, /WTIER\[Math\.min\(3,/, '단계 색을 3에서 자르지 않는다');
  assert.match(src, /const crackle = !low && tier >= 4;/, '4단계 총알: 전기 불꽃');
  assert.equal((src.match(/if \(crackle\) spark4\(/g) || []).length, 2, '탄종 모양·보통 모양 총알 모두');
  // 넷째 자리: 특수병 넷째 칸은 셋째와 다른 자리(위 '충돌 크기' 시험이 겹치지 않는지 본다)
  // 나침반 표시(peekOf): 그린 것이 받는 것 — 지원병 상자는 실린 숫자 그대로(나침반 ×1.5·코일 ×0.7이 든), 무기는 상한 아래일 때만 '+1', 얻을 수 없으면 병사
  const base = Core.newEndless({ seed: 2, start: Core.START_N + 20, fire: 10, unl: 3, ammoOpen: AMMO_IDS, relicsOpen: RELIC_IDS, relics: ['compass'] });
  const pk = (reward, mod) => { const s = Core.restore(Core.snapshot(base)); if (mod) mod(s); return { ...R_.peekOf(s, { reward }) }; };
  assert.deepEqual(pk({ type: 'men', v: 27 }), { icon: 'men', text: '+27', fill: '#DDF3FF', out: '#1D3F8A' });
  assert.deepEqual([pk({ type: 'gun', mul: 1.5 }).icon, pk({ type: 'gun', mul: 1.5 }).text], ['gun', '+1']);
  assert.deepEqual([pk({ type: 'gun', mul: 1.5 }, (s) => { s.squad.tier = 3; }).icon, pk({ type: 'gun' }, (s) => { s.squad.tier = 3; }).text], ['men', ''], '3단계면 병사(코일 없음)');
  assert.equal(pk({ type: 'gun' }, (s) => { s.squad.tier = 3; s.endless.relics.push('coil'); }).text, '+1', '코일이면 4단계까지 무기');
  assert.equal(pk({ type: 'fx', a: 'pierce' }).icon, 'fx_pierce');
  assert.equal(pk({ type: 'fx', a: 'pierce' }, (s) => { s.endless.fx = { burst: 3, frost: 3 }; }).icon, 'men', '얻을 수 없는 탄 효과는 병사');
  assert.equal(pk({ type: 'unit', k: 'sniper' }).icon, 'sniper');
  for (const p of [pk({ type: 'men', v: 1 }), pk({ type: 'gun' }), pk({ type: 'coin', v: 9 })]) assert.ok(R_.GLYPH_PAIRS.some(([f, o]) => f === p.fill && o === p.out), `미리 구운 글자 짝 ${p.fill}/${p.out}`);
  // 판에서: 나침반을 쥔 판의 갈림길 알림(fork.reward)부터 상자 위에 표시 — 지원병 숫자는 상자에 실린 값, 부수면 그만큼 받는다
  {
    const s = Core.newEndless({ seed: 2, start: Core.START_N + 20, fire: 10, unl: 3, ammoOpen: AMMO_IDS, relicsOpen: RELIC_IDS, relics: ['compass'] });
    let seen = null;
    for (let t = 0; t < 12000 && !seen && s.phase !== 'lost'; t++) {
      Core.step(s, Core.botInput(s));
      if (Core.offerOf(s)) Core.pickCard(s, 0);
      for (const e of s.ev) if (e.t === 'fork' && e.reward) seen = { e, d: s.divs.find((d) => d.z0 === e.z) };
    }
    assert.ok(seen, '나침반 판에 갈림길');
    const p = Core.forkPeek(s, seen.d);
    assert.ok(p, '알림과 같은 틱부터 표시');
    assert.deepEqual(seen.e.reward, p.reward, '알림의 상자 속 = 표시하는 상자');
    if (p.reward.type === 'men') assert.equal(R_.peekOf(s, p).text, '+' + p.reward.v);
  }
  assert.match(src, /function drawPeeks\(s\) \{\s*for \(const d of s\.divs\) \{\s*const p = forkPeek\(s, d\);/, '표시는 core.forkPeek가 돌려주는 상자만');
  assert.match(src, /if \(s\.divs\) drawPeeks\(s\);/, '모든 소품 다음(벽 위)');
  // 유물 이벤트 그림: 얻을 때(보라·금빛) · 방패막이 막았을 때(청록 고리 둘·불꽃·방패 아이콘)
  for (const re of [/case 'relic': \{/, /case 'relicUse': \{[\s\S]*?ring\(cx, cz, 0\.2, 3\.6, 0\.55, '#4FD1C5'[\s\S]*?float\(cx, 2\.7, cz, '', '#FFFFFF', \{ icon: 'relic_' \+ e\.id,/, /const crisis = q\.n >= 8 && /]) assert.match(src, re);
  assert.doesNotMatch(src, /heartAt|HEART_GLOW/, '불굴의 심장이 빠져 되살림 번짐은 없다');
  // 화면(main.js): 유물 카드(이름·좋은 점·대신 줄, 보라·금빛), 머리글, HUD 유물 칩(쓴 것 흐리게), 알 확률은 core.eggP, 결과 줄, 무기 카드의 상한
  assert.match(main, /if \(c\.k === 'relic'\) \{[\s\S]*?det: relicGood\(c\.r\), cost: relicBad\(c\.r\), delta: relicNow\(c\.r\), col: RELIC_COL, icon: 'relic_' \+ c\.r, relic: true/);
  assert.match(main, /cs\.textContent = `대신 \$\{T\.cost\}`;/);
  assert.match(main, /\$\('scrPick'\)\.classList\.toggle\('relic', relic\);/);
  assert.match(main, /Math\.random\(\) < eggP\(s\)/, '수집가의 가방: 알 확률은 core.eggP');
  assert.doesNotMatch(main, /Math\.random\(\) < EGG\.pEndless/);
  assert.match(main, /chip\.className = 'sp-chip relic-chip';/);
  assert.doesNotMatch(main, /bannerOn|const ban\b/, '휘장이 빠져 칩이 금빛이 되는 일은 없다');
  // 늦게 보이는 길(지형): 벽·문 숫자를 가린다 — 가까이 가거나 나침반이면 보인다
  assert.match(src, /const hideNum = \(s, p\) => p\.hide === true && p\.z - s\.squad\.z > hideDistOf\(s\.speed\) && !relicOn\(s, 'compass'\);/);
  assert.equal((src.match(/const t = hideNum\(s, p\) \? '\?' : String\(Math\.max\(1, Math\.ceil\(p\.hp\)\)\);/g) || []).length, 2, '벽·문 둘 다');
  assert.match(main, /가려진 길! 벽 숫자는 가까이 가야 보여요/);
  assert.match(main, /case 'relicUse':\s*[^]*?if \(e\.id === 'ward'\) \{[^]*?sfx\.power\(1\);[^]*?toast\(/, '방패막: 소리·진동·알림');
  assert.match(main, /lines\.push\(\['유물', /, '결과 화면 유물 줄');
  assert.match(main, /최대 ★\$\{tierMax\(s\) \+ 1\}/, '무기 카드 상한은 core.tierMax(개편 판은 ★)');
  assert.match(main, /최대 \$\{tierMax\(s\)\}단계/, '무기 카드 상한은 core.tierMax(앞 단계 판은 단계)');
  assert.doesNotMatch(main, /최대 3단계|특수병 자리\(3명\)|병사가 4명은/, '자리·호위·무기 상한은 core 값으로(넷째 자리·코일)');
  for (const sel of ['#scrPick.relic', '.pick-card.relic', '.pick-cost', '.relic-chip', '.relic-chip i.off']) assert.ok(html.includes(sel), `index.html ${sel}`);
  assert.match(html, /id="pickTitle"/);
  // 유물 글은 해요체 한 줄(카드·일시정지 목록·HUD 이름)
  for (const id of RELIC_IDS) { const t = RELICS[id].text(); assert.ok(t.length > 8 && t.length < 60, `${id}: ${t}`); }
});

/* 무한모드 4단계(화염병): 특수병 그림(다른 특수병과 같은 격자·뒷모습·프레임 + 던지기 둘)·포로·아이콘, 던진 병·불꽃 혀,
   불 지대 바닥 타일(그린 네모 = hitShapes 'fire' = 타는 네모), 그리는 층, 이벤트 그림, 화면 연결(캠페인에는 화염병이 없다) */
test('화염병 그림: 다른 특수병과 같은 격자·뒷모습(+던지기 두 장)·포로·아이콘, 빨강(나쁨)과 다른 옷 · 불 지대 타일 = hitShapes fire · 독침·웅덩이·내려찍기보다 아래층 · 화면 연결', async () => {
  const fs = await import('node:fs');
  const R_ = await import('../assets/render.js');
  const { UNIT_IDS, unitVal, synergyOf } = await import('../assets/roster.js');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  const main = fs.readFileSync(new URL('../assets/main.js', import.meta.url), 'utf8');
  const F = SHEETS[UNIT_ART.flame], Rk = SHEETS.rocket;
  // 격자: 프레임마다 로켓병(머리 7줄 — 들고 있는 것이 머리 위로 솟는 특수병)과 같은 크기, 폭은 모든 특수병과 같은 12칸 —
  // 줄지어 따라가는 특수병이 같은 크기로 보인다(기획서 6절 '다른 특수병과 같은 크기'). 던지기 둘(6·7)은 로켓병의 웅크리기·쏘기 자리 — 같은 폭, 걷는 그림보다 크지 않다(발끝 기준)
  assert.equal(F.frames.length, Rk.frames.length, '프레임 수 = 로켓병(걷기 4 · 서기 2 · 쏘기 2)');
  F.frames.forEach((fr, i) => {
    if (i < 6) assert.deepEqual([fr[0].length, fr.length], [Rk.frames[i][0].length, Rk.frames[i].length], `화염병[${i}] 격자 = 로켓병[${i}]`);
    else assert.ok(fr[0].length === 12 && fr.length <= F.frames[0].length, `화염병 던지기[${i}] ${fr[0].length}×${fr.length}`);
  });
  for (const k of ['medic', 'sniper', 'rocket']) assert.equal(SHEETS[UNIT_ART[k]].frames[0][0].length, F.frames[0][0].length, `폭 = ${k}`);
  assert.deepEqual(R_.FRAMES.flame.throw, [6, 7], '렌더러 던지기 자세 = 6·7');
  assert.deepEqual(ANIM.flame.walk.f, ANIM.rocket.walk.f, '걷기 박자도 같다');
  // 뒷모습: 얼굴(눈 W·볼 p)이 없다 — 포로(앞모습)에만 있다. 뒤통수에 불꽃 무늬(Y·F) — 의무병 하트처럼 병과가 보인다
  for (const fr of F.frames) assert.ok(!fr.join('').includes('W') && !fr.join('').includes('p'), '뒷모습에는 눈·볼이 없다');
  const pal = palOf(F.pal);
  const hood = F.frames[0].slice(2, 7).join('');
  assert.ok(hood.includes('Y') && hood.includes('F'), '두건 뒤 불꽃 무늬');
  // 색: 가장 많은 색(두건)은 로켓병 철모와 ΔE 25 넘게, 옷 넷(H h b B)은 빨강(SEMANTIC.bad — 빨간 칸·내려찍기 띠)과 ΔE 20 넘게(영웅과 같은 규칙)
  const top = (rows, p) => { const n = new Map(); for (const c of frameRaster(rows, p).a) if (c && c !== OUT) n.set(c, (n.get(c) | 0) + 1); return [...n.entries()].sort((a, b) => b[1] - a[1])[0][0]; };
  const hc = top(F.frames[0], pal), rc = top(Rk.frames[0], palOf(Rk.pal));
  assert.equal(hc, pal.h, '가장 많은 색 = 두건');
  assert.ok(deltaE(hc, rc) >= 25, `화염병 두건 ${hc} vs 로켓병 ${rc}: ΔE ${deltaE(hc, rc).toFixed(1)}`);
  for (const k of ['H', 'h', 'b', 'B']) for (const r of SEMANTIC.bad) assert.ok(deltaE(pal[k], r) >= 20, `화염병 옷 ${k} ${pal[k]} ~ 빨강 ${r}`);
  assert.ok(F.alts && PAL[F.alts.hurt], '다친 빛 변형');
  // 포로(철창 안 앞모습): 다른 포로와 같은 프레임·격자·단계
  const Cf = SHEETS[CAPTIVE_ART.flame], Cr = SHEETS.captive_rocket;
  assert.equal(Cf.frames.length, Cr.frames.length);
  Cf.frames.forEach((fr, i) => assert.deepEqual([fr[0].length, fr.length], [Cr.frames[i][0].length, Cr.frames[i].length], `포로[${i}] 격자`));
  assert.deepEqual(Cf.lod, Cr.lod);
  // 아이콘(카드·HUD 칩·일시정지 목록·철창 표시): 9×9, 다른 병과·불 아이콘과 실루엣이 다르다
  const mask = (rows) => frameRaster(rows, ICON_PAL_EXPORT).a.map((c) => (c ? 1 : 0)).join('');
  assert.equal(ICONS.flame.length, 9);
  for (const r of ICONS.flame) assert.equal(r.length, 9);
  for (const k of ['medic', 'sniper', 'rocket', 'fire']) assert.notEqual(mask(ICONS.flame), mask(ICONS[k]), `아이콘 flame vs ${k}`);
  // 던진 병(날며 도는 두 장)·불꽃 혀(파편 풀 'flick' — 꺼질수록 작아진다)는 부팅 때 굽는 공용 시트(지역 그림이 아니다)
  assert.equal(SHEETS.bottle.frames.length, 2);
  const fl = SHEETS.flick.frames.map((f) => f.length * f[0].length);
  assert.ok(fl.length === 3 && fl[0] > fl[1] && fl[1] > fl[2], `불꽃 혀가 작아진다 ${fl}`);
  assert.ok(R_.FRAMES.fx2.sheets.includes('bottle') && R_.FRAMES.flick.sheets.includes('flick'));
  // 불 지대 바닥 타일: 레벨 폭 2 · 2.6m, 뭉치 나팔 폭(×(1 + horn × 짝 배수)), 이상한 크기까지 — 칸이 겹치지 않고 빈틈없이 덮고, 끝 = 지대 끝
  const zones = [];
  for (const lv of [1, 2, 3]) {
    const w = unitVal('flame', 'w', lv), len = unitVal('flame', 'len', lv);
    zones.push({ id: lv, x: 0.3 * lv, z: 20 + lv, w, len, t: 1, T: 2, lv });
    zones.push({ id: 10 + lv, x: -1, z: 30, w: w * (1 + UNITS.flame.horn * synergyOf(lv)), len, t: 1, T: 2, lv });
  }
  zones.push({ id: 99, x: 0, z: 9, w: 0.3, len: 0.7, t: 1, T: 2, lv: 1 });
  // 판에서 놓인 지대(봇이 달리는 화염병 줄 판 — 화염병 Lv3을 쥐고) 하나도
  const s = Core.newEndless({ seed: 3, start: Core.START_N + 20, fire: 10, unl: 1, flame: true });
  s.squad.sp = [{ id: 99100, k: 'flame', cd: 0, lv: 3 }];
  let ev = null;
  for (let t = 0; t < 4000 && !s.flames && s.phase !== 'lost'; t++) {
    Core.step(s, Core.botInput(s));
    if (Core.offerOf(s)) Core.pickCard(s, 0);
    ev = s.ev.find((e) => e.t === 'flame') || ev;
  }
  assert.ok(s.flames && ev, '화염병을 쥔 판에 불 지대');
  for (const k of ['x0', 'z0', 'x', 'z', 'w', 'len', 'T', 'lv']) assert.ok(Number.isFinite(ev[k]), `flame 이벤트 ${k}(던지는 자리 → 지대)`);
  zones.push(s.flames[0]);
  for (const zn of zones) {
    const tiles = R_.fireTiles(zn);
    const st = { ...s, flames: [zn] };
    const hs = Core.hitShapes(st).filter((h) => h.k === 'fire');
    assert.equal(hs.length, 1);
    const h = hs[0];
    const ext = [Math.min(...tiles.map((t) => t[0])), Math.max(...tiles.map((t) => t[1])), Math.min(...tiles.map((t) => t[2])), Math.max(...tiles.map((t) => t[3]))];
    for (const [a, b] of [[ext[0], h.x0], [ext[1], h.x1], [ext[2], h.z0], [ext[3], h.z1]]) assert.ok(Math.abs(a - b) < 1e-9, `지대 ${zn.id}: 그린 끝 ${a} = 타는 끝 ${b}`);
    let area = 0;
    for (const t of tiles) { assert.ok(t[1] > t[0] && t[3] > t[2], '빈 칸 없음'); area += (t[1] - t[0]) * (t[3] - t[2]); }
    assert.ok(Math.abs(area - zn.w * zn.len) < 1e-9, `지대 ${zn.id}: 칸 넓이 합 ${area} = ${zn.w * zn.len}(겹침·빈틈 없음)`);
    assert.ok(tiles.every((t) => t[4] === 0 || t[4] === 1), '바둑판 짝·홀');
  }
  // 충돌 크기 보기: 불 지대가 있는 판의 모든 모양에 색, 불 지대 색은 폭발 반경·드럼통·독침과 다르다
  for (const h of Core.hitShapes(s)) assert.ok(R_.HB_COL[h.k], `충돌 크기 보기 색 없음: ${h.k}`);
  for (const k of ['blast', 'drum', 'spit', 'pool']) assert.notEqual(R_.HB_COL.fire, R_.HB_COL[k], `fire vs ${k}`);
  // 층: 바닥 표시에서 불 지대는 분대 그림자 다음, 독침 고리·웅덩이·내려찍기 띠보다 먼저(피해야 할 예고가 불에 가리지 않게)
  const dec = src.slice(src.indexOf('function drawDecals('));
  const iFire = dec.indexOf('if (s.flames) for (const zn of s.flames) drawFire(zn);');
  assert.ok(iFire > 0, '바닥 표시가 불 지대를 그린다');
  for (const re of ['for (const sp of s.spits) {', 'if (s.pools) for (const pl of s.pools) {', 'if (b && b.slam && b.hp > 0) laneBand(']) assert.ok(dec.indexOf(re) > iFire, `불 지대가 '${re}'보다 아래층`);
  const iShadow = dec.indexOf('squadContactShadows(bio, qx)');
  assert.ok(iShadow >= 0 && iShadow < iFire, '불 지대는 실제 접지 그림자 위');
  const contact = src.slice(src.indexOf('function appendContactShadow('), src.indexOf('function drawFire('));
  assert.match(contact, /project\(view, qx \+ u\.x, 0, qz \+ u\.z\)/, '화면 보간과 같은 지면 좌표');
  assert.match(contact, /ellipse\([^;]+, true\)/, '겹치는 발 그림자를 단일 fill 경로에 추가');
  assert.match(contact, /ctx\.beginPath\(\);[\s\S]*appendContactShadow\(qx, qz, u\);[\s\S]*ctx\.fill\(\);/);
  // 불꽃 혀는 파편 풀을 같이 쓴다(따로 풀을 만들지 않는다), 그린 타일 = fireTiles
  assert.match(src, /function drawFire\(zn\) \{[\s\S]*?for \(const t of fireTiles\(zn, fireTileBuf\)\)[\s\S]*?part\([^;]*'flick'\);/);
  // 이벤트 그림: 던진 병(화염병 자리 → 지대), 불에 탄 좀비(재·연기), 던지기 자세. 타는 동안은 흰 번쩍임 대신 불꽃(틱마다 맞으니 — core hitFoe)
  assert.match(src, /case 'flame': \{[\s\S]*?fx\('bottle', [^;]*\{ tx: e\.x, tz: e\.z \}\);/);
  assert.match(src, /\} else if \(e\.by === 'flame'\) \{/);
  assert.match(src, /if \(m\.k === 'flame'\) \{ const t = time - flameT;[^}]*FR\.flame\.throw\[0\]/);
  assert.match(src, /let white = burning \? false : flashFoe\.on\(/);
  // 화면(main.js): 칩 열쇠는 굴리는 해시(무한모드는 레벨 상한이 없어 자릿수로 못 쌓는다 — 병과·레벨마다 섞는다), 2회차 엔딩 안내 줄 '화염병 합류'(store.endlessUnlocks의 flame),
  // 캠페인 목록은 소개 레벨(unlock)로만 병과를 고른다 — 화염병에는 unlock이 없어 캠페인 화면에 안 나온다
  assert.match(main, /for \(const m of sp\) \{ mix\(UNIT_IDS\.indexOf\(m\.k\) \+ 1\); mix\(m\.lv \|\| 1\); \}/);
  assert.match(main, /if \(fx\) for \(const a of AMMO_IDS2\) mix\(fx\[a\] \| 0\);/, '탄 효과 레벨도 그대로(Lv4 이상도 칩이 바뀐다 — 개편 판 탄 일곱, 24절)');
  assert.match(main, /\$\('endEndlessInfo'\)\.textContent = c === 2 && endlessUnlocks\(data, CARD\.stageMax\)\.flame \? `화염병 합류!/);
  assert.equal(UNITS.flame.unlock, undefined, '화염병은 캠페인 소개 레벨이 없다');
  assert.ok(UNITS.flame.endless, '무한모드 전용 표시');
  const uses = main.match(/UNIT_IDS\.[a-zA-Z]+\([^)]*\)[^;]*/g) || [];
  for (const u of uses) assert.ok(/UNITS\[k\]\.unlock === L|indexOf\(m\.k\)/.test(u), `캠페인 화면이 병과 목록을 그대로 돈다: ${u}`);
});

/* 기획서 7절: 오래 안 간 지역 그림 비우기. 가짜 캔버스(node)로 아틀라스를 실제로 굽고 — 부팅(렌더러와 같은 목록) + 무한모드 30구간(여섯 지역을 다섯 번) —
   렌더러와 같은 정책(createBiomeCache.prep: 구간이 시작될 때 다음 지역을 미리 굽는다)으로 돈다. 페이지 수는 부팅 페이지 + keep장 안(예전에는 다 돌면 8장),
   지역 하나 = 큰 페이지 한 장, 그리는 지역·다음 지역은 늘 다 구워져 있고(그리는 쪽이 기본 시트로 물러날 일 없음), 굽기는 모두 쉬는 틈에(lateBakes 0),
   비운 페이지를 가리키는 기록이 남지 않는다(0×0 캔버스를 그리면 drawImage가 던진다) */
test('아틀라스: 오래 안 간 지역 비우기 — 30구간 판에서도 페이지 상한 안, 지역 하나 = 한 장, 그리는·다음 지역은 늘 있고 그리는 중 굽기 0', async () => {
  const fs = await import('node:fs');
  const { createAtlas, createBiomeCache } = await import('../assets/pix/atlas.js');
  const { BIOME_ONLY, BIOME_GROUP, biomeSheets } = await import('../assets/pix/art.js');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  const keep = +src.match(/const BIOME_KEEP = (\d+);/)[1];
  const saved = { document: globalThis.document, ImageData: globalThis.ImageData, ric: globalThis.requestIdleCallback };
  const made = [];
  globalThis.ImageData = class { constructor(a, w, h) { if (typeof a === 'number') { this.width = a; this.height = w; this.data = new Uint8ClampedArray(a * w * 4); } else { this.data = a; this.width = w; this.height = h; } } };
  globalThis.document = { createElement: () => { const c = { width: 0, height: 0, getContext: () => ({ createImageData: (w, h) => new ImageData(w, h), putImageData() {} }) }; made.push(c); return c; } };
  globalThis.requestIdleCallback = (fn) => setImmediate(() => fn({ timeRemaining: () => 40, didTimeout: false }));
  try {
    const groupOf = (n) => BIOME_GROUP.get(n) || '';
    const atlas = createAtlas({ groupOf });
    let readyRes;
    const ready = new Promise((r) => { readyRes = r; });
    atlas.bakeIdle([() => { for (const k of Object.keys(ICONS)) atlas.icon(k); }, ...Object.keys(SHEETS).filter((n) => !BIOME_ONLY.has(n))], () => readyRes(true));
    let now = 'desert';
    const cache = createBiomeCache(atlas, keep, { ready, sheetsOf: biomeSheets, groupOf, now: () => now });
    await ready;
    const boot = atlas.pages.length;
    assert.ok(boot <= 3, `부팅 페이지 ${boot}장(공용 큰 페이지 둘 + 작은 페이지)`);
    assert.equal(atlas.groups().length, 0, '부팅 때는 지역 그림을 굽지 않는다(사막은 공용)');
    const bio = (k) => biomeOf(Core.segInfo(k).L).id;
    // 무한모드를 고르면(main.js startEndless) 1·2구간 지역을, 구간이 시작될 때마다 다음 구간 지역을 부른다
    await Promise.all([cache.prep(bio(1)), cache.prep(bio(2))]);
    let maxPages = 0, evicted = 0;
    const seen = new Set();
    for (let k = 1; k <= 30; k++) {
      now = bio(k);
      cache.touch(now);   // 그리는 지역이 바뀌었다(렌더러 draw)
      await cache.prep(bio(k + 1));
      seen.add(now);
      for (const b of [now, bio(k + 1)]) for (const n of biomeSheets(b)) assert.ok(atlas.has(n), `${k}구간: ${b} 그림 ${n}이 없다(그리는 쪽이 기본 시트로 물러난다)`);
      const gs = atlas.groups();
      assert.ok(gs.length <= keep, `${k}구간: 들고 있는 지역 ${gs}`);
      for (const g of gs) assert.equal(atlas.groupPages(g), 1, `${g} 지역 그림은 큰 페이지 한 장`);
      maxPages = Math.max(maxPages, atlas.pages.length);
      assert.ok(atlas.pages.length <= boot + keep, `${k}구간: 페이지 ${atlas.pages.length}장 > ${boot} + ${keep}`);
    }
    assert.equal(seen.size, 6, '여섯 지역을 다 돌았다');
    evicted = made.filter((c) => c.width === 0 && c.height === 0).length;
    assert.ok(evicted >= 20, `오래 안 간 지역을 비웠다(빈 페이지 ${evicted}장)`);
    assert.ok(atlas.pages.every((c) => c.width > 0), '목록의 페이지는 모두 살아 있다');
    assert.equal(atlas.lateBakes, 0, '굽기는 모두 쉬는 틈에(그리는 중 굽기 0)');
    // 이어하기: 앞 판 지역(now)을 그리는 동안 이어 할 지역·그다음 지역을 차례로 부르면 셋 다 남는다(keep 3의 까닭)
    now = 'park';
    await Promise.all([cache.prep('snow'), cache.prep('city')]);
    for (const b of ['park', 'snow', 'city']) assert.ok(biomeSheets(b).every((n) => atlas.has(n)), `이어하기: ${b}`);
    // 굽는 도중에 그 지역을 비워도(사슬 밖에서 — 렌더러는 하지 않는다) 비운 페이지를 가리키는 기록은 되살아나지 않는다
    atlas.evict('forest');
    await new Promise((res) => {
      atlas.bakeIdle(biomeSheets('forest'), res);
      setImmediate(() => atlas.evict('forest'));
    });
    for (const n of biomeSheets('forest')) if (atlas.has(n)) assert.ok(atlas.get(n, 0).img.width > 0, `${n}: 비운 페이지를 가리킨다`);
    assert.ok(atlas.pages.every((c) => c.width > 0));
  } finally {
    globalThis.document = saved.document; globalThis.ImageData = saved.ImageData; globalThis.requestIdleCallback = saved.ric;
    if (saved.document === undefined) delete globalThis.document;
    if (saved.ImageData === undefined) delete globalThis.ImageData;
    if (saved.ric === undefined) delete globalThis.requestIdleCallback;
  }
  // 렌더러: 같은 정책을 쓰고(prep · 지금 그리는 지역은 굽는 순간의 curBid), 그리는 지역이 바뀌면 touch, 지역 그림은 atlas.has로 보고 없으면 기본(그리는 중 굽기 0)
  assert.match(src, /const biomeCache = createBiomeCache\(atlas, BIOME_KEEP, \{ ready, sheetsOf: biomeSheets, groupOf: biomeGroup, now: \(\) => curBid \}\);/);
  assert.match(src, /const prepBiome = \(bid\) => biomeCache\.prep\(bid\);/);
  assert.match(src, /if \(curBid !== touchedBid\) \{ touchedBid = curBid; biomeCache\.touch\(curBid\); \}/);
  assert.match(src, /const sheet = atlas\.has\(sk\) \? sk : f\.kind;/, '좀비 옷');
  assert.match(src, /bs = atlas\.has\(bs0\) \? bs0 : 'boss';/, '보스');
  assert.match(src, /if \(atlas\.has\(name\)\) push\(sceneryZ/, '길가 소품');
  assert.match(src, /const sh = atlas\.has\(f\.sheet\) \? f\.sheet : f\.foe;/, '무는 좀비');
});

test('화면 마무리(2~5단계 검토): 긴 일시정지 목록은 목록만 스크롤 · 유물 머리글 선은 자리를 안 먹는다 · 멈춘 화면의 병력 숫자 · 드럼통 숫자가 옆 상자 숫자를 가리지 않는다 · 알림 말', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../assets/render.js', import.meta.url), 'utf8');
  const main = fs.readFileSync(new URL('../assets/main.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  // 일시정지: 특수병 넷 + 탄 효과 셋 + 시너지 + 유물 셋이면 열 줄이 넘는다 — 목록에 높이 상한과 제 스크롤(계속하기·나가기 단추가 늘 화면 안에)
  assert.match(html, /#pSp \{[^}]*max-height: max\(\d+px, calc\(100d?vh - \d+px\)\);[^}]*overflow-y: auto;/, '일시정지 목록 높이 상한');
  assert.match(html, /#pSp\.more \{[^}]*mask-image:/, '아래로 더 있으면 끝을 흐리게');
  assert.match(main, /show\('scrPause'\);\n  pSpMore\(\);[\s\S]*show\('scrPause'\);\n  pSpMore\(\);/, '일시정지를 열 때마다(멈춤·이어하기) 흐림을 다시 잰다');
  // 유물 머리글: 테두리(border)는 폭을 먹어 320px 폰에서 머리글이 두 줄로 꺾였다 — 그림자 선
  const head = html.match(/#scrPick\.relic \.pick-head \{([^}]*)\}/);
  assert.ok(head && !/border:/.test(head[1]) && /box-shadow: 0 0 0 2px/.test(head[1]), '유물 머리글 선');
  assert.match(main, /가진\\u00a0유물\\u00a0\$\{/, "'가진 유물 n/3'은 한 덩어리로 꺾인다");
  // 병력 숫자: 멈춘 그림(dt 0 — 이어하기로 연 3택 1·일시정지)에서는 지금 값으로(reset 뒤 0으로 남지 않게)
  assert.match(src, /if \(Math\.abs\(q\.n - shownN\) < 0\.5 \|\| dt <= 0\) shownN = q\.n;/, '멈춘 화면의 병력 숫자');
  // 드럼통 숫자: 옆 상자·철창 숫자와 겹치면 통 몸에(작으면 접는다) — 상자 숫자(얻을지 말지)가 먼저
  assert.match(src, /function drawDrum[\s\S]*?const clash = drumLabelClash\(s, p, px, ty, font\.measure\(t, 'small'\)\);/, '드럼통 숫자 비키기');
  assert.match(src, /function drumLabelClash[\s\S]*?o\.kind !== 'crate' && o\.kind !== 'cage'/, '상자·철창 숫자와 견준다');
  // 나침반 알림: 얻을 수 없게 된 무기·탄종 상자는 '병사 보상 ×1.5'(분대가 1.5배가 아니다) · 새 유물 안내의 조건은 유물마다
  assert.match(main, /return `병사 보상\$\{r\.mul \? ` ×\$\{r\.mul\}` : ''\}`;/, '나침반 병사 보상');
  assert.match(main, /const later = ids\.filter\(waitOf\)/, '새 유물 안내: 유물마다 조건');
  // 이어하기 알림은 계속하기를 누르면 내린다(바로 뜨는 카드 머리글을 가리지 않게)
  assert.match(main, /function resume\(\) \{[\s\S]*?if \(\$\('toast'\)\.textContent === READY_TOAST\) \$\('toast'\)\.hidden = true;/, '이어하기 알림 내리기');
});


// Display scale is continuous between the legacy texture tiers.
test('BT-S06-A: projected scale is monotonic and continuous at old LOD boundaries', async () => {
  const {projectedScale} = await import('../assets/render.js');
  for (const min of [0.33,0.5]) {
    let prev=projectedScale(0,min);
    assert.equal(prev,min);
    for(let i=1;i<=1500;i++){const x=i/1000, v=projectedScale(x,min);assert.ok(v>=prev && v-prev<=0.001001);prev=v;}
    assert.equal(projectedScale(1.2,min),1);
  }
});


test('BT-S06-A: lower framing preserves pre-change lens and formation scale', () => {
  for (const [w,h] of [[160,284],[180,320],[195,422],[182,400]]) for(const d of [0,0.5,1]) {
    const o=lensOpt(w,h,d), old=lensOpt(w,h,d,true);
    const a=makeView(),b=makeView(); fitView(a,w,h,ROAD,d,o);fitView(b,w,h,ROAD,d,old);a.camZ=-a.back;b.camZ=-b.back;
    for(const key of ['up','back','F','sin','cos','squadD']) assert.equal(a[key],b[key]);
    for (const n of [11,205]) {
      const pa=planOf(a,n), pb=planOf(b,n); assert.deepEqual(pa.comp,pb.comp);assert.equal(pa.units.length,pb.units.length);
    }
    project(a,0,0,0);const at=P.y/h; if(!d)assert.ok(at>=.765&&at<=.805);if(d===1)assert.ok(at<=.755);
  }
});


test('BT-S06-A crowd: grow slots and preserve them through early rank cues and saturation', async () => {
  const {crowdArrange,formPositions}=await import('../assets/render.js');
  for(const R of [1.4,2.4]) {
    const g=formGeom(R,17.55,8,9,18.5);
    let last=0,full=0;
    for(let n=13;n<=9999;n++){
      const a=crowdArrange(n,g),c=a.comp.split(',').map(Number);
      assert.ok(a.count>=last && a.count<=n && a.count<=43);
      assert.equal(compCount(c),a.count); // display slots are silhouettes, not troop accounting
      if(a.count===a.cap){if(!full)full=a.count;assert.equal(a.count,full);}
      assert.ok(c[0]>=Math.ceil(a.count*.44));
      last=a.count;
      if([13,50,100,205,500,2000,9999].includes(n)){
        const p=formPositions(a,g,[]);
        assert.equal(p.length,a.count);
        for(const u of p){assert.ok(Math.abs(u.x)<=R+1e-8);assert.ok(Math.abs(u.z)<=g.D+1e-8);assert.equal(u.scale,1);}
      }
    }
    const a=crowdArrange(205,g),b=crowdArrange(9999,g);
    assert.ok(a.count>=30);assert.equal(a.count,b.count);
    assert.ok(b.comp.split(',').map(Number)[3]>0);
    const zoom=crowdArrange(205,formGeom(R,12,5,6,13));assert.equal(zoom.comp,a.comp);assert.equal(zoom.count,a.count);
  }
});


test('BT-S06-A crowd: full-size sprites, ordered staggered anchors even at high overlap', async () => {
  const {crowdArrange,formPositions}=await import('../assets/render.js');
  for(const R of [1.1,1.4,2.4]) for(const ppm of [12,14.4,17.55,20]) {
    const g=formGeom(R,ppm,ppm*.45,ppm*.50,ppm*1.08);
    for(const n of [13,25,50,100,205,500,2000,9999]){
      const a=crowdArrange(n,g),p=formPositions(a,g,[]);
      assert.equal(a.scale,1);
      assert.equal(p.length,a.count);
      for(let i=0;i<p.length;i++){
        const u=p[i];assert.equal(u.scale,1);assert.ok(Number.isFinite(u.x)&&Number.isFinite(u.z));
        assert.ok(Math.abs(u.x)<=R+1e-8 && Math.abs(u.z)<=g.D+1e-8);
        if(i>0&&u.r===p[i-1].r) assert.ok(u.x>=p[i-1].x-1e-8);
      }
    }
  }
});


test('BT-S06-A crowd: main rank cues and readable near row; dense rear preserves headcount', async () => {
  const {crowdArrange,formPositions}=await import('../assets/render.js');
  for(const R of [1.1,1.4,2.4])for(const ppm of [12,14.4,17.55,20]){
    const g=formGeom(R,ppm,ppm*.45,ppm*.50,ppm*1.08);
    for(const n of [13,25,50,100,205,500,2000,9999]){
      const a=crowdArrange(n,g),c=a.comp.split(',').map(Number),p=formPositions(a,g,[]);
      const expected=Math.min(n,Math.min(43,Math.max(12,12+Math.floor(R*13))),12+Math.ceil((n-12)*.45));
      assert.equal(p.length,expected);assert.equal(a.scale,1);
      const front=p.filter(u=>u.r===a.rows.length-1),rear=p.filter(u=>u.r<a.rows.length-1);
      assert.ok(front.some(u=>u.t===0),'front infantry');
      const rank=Math.max(...p.map(u=>u.t));assert.ok(front.some(u=>u.t===rank),'highest rank exposed in front row');
      assert.ok(front.length<=5 && front.length<rear.length);
      assert.ok(front.every(u=>u.z===-g.D && u.scale===1));
      if(a.showcaseCount)assert.ok(p.filter(u=>u.r===a.rows.length-2).every(u=>u.t>0));
      if(n===50)assert.ok(c[1]>=5,'main-like squad leader silhouette at 50');
      if(n===205)assert.ok(c[2]>=2,'heavy silhouette at 205');
    }
  }
});

test('hero clearance shifts close infantry outward only; it tapers and respects screen edges', async () => {
  const { heroInfantryScreenX: x } = await import('../assets/render.js');
  assert.equal(x(80, 100, 80, 100, -1, 160), 71);
  assert.equal(x(80, 100, 80, 100, 1, 160), 89);
  assert.ok(x(75, 100, 80, 100, -1, 160) < 75);
  assert.ok(x(85, 100, 80, 100, 1, 160) > 85);
  assert.ok(x(80, 80, 80, 100, 1, 160) < 89);
  assert.equal(x(80, 77, 80, 100, 1, 160), 80);
  assert.equal(x(80, 125, 80, 100, 1, 160), 80);
  assert.equal(x(102, 100, 80, 100, 1, 160), 102);
  assert.equal(x(12, 100, 12, 100, -1, 160), 11);
  assert.equal(x(8, 100, 12, 100, -1, 160), 8);
  assert.equal(x(147, 100, 147, 100, 1, 160), 148);
});
