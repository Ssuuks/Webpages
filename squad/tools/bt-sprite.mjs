/* BT-S01~03 전투 스프라이트 제작 표준 도구(코드에서 자동 추출 + 표준 스프라이트 생성 + 재생성 검사).

   BT-S01 현행 소비 규격: 엔진 코드(art.js SHEETS·ANIM·WORLD_H, render.js FRAMES·TIER·프레임 선택 코드, pix/hd-sheets.js)에서 읽어
          squad/work/product-design/BT-SPRITE-SPEC.md의 자동 블록(BT-SPRITE:ASIS)을 쓴다. 새 카탈로그를 만들지 않는다.
   BT-S03 표준 스프라이트: tools/bt-sprite/standard.mjs 정의 → squad/art-concepts/battle/sprite-standard/에
          <시트>.svg(벡터 원본, HD px 좌표)·<시트>.png(투명 HD 시트, 기존 HD 납품 계약 그대로)·<시트>.board.svg/png(칸·접지·총구 안내판)·manifest.json.
   검사: 기존 납품 검수(battle-hd.mjs intake)를 표준 시트에 그대로 돌리고, 걸음 프레임·접지·총구를 숫자로 확인한다.
   기존 HD 원본은 그림을 문맥에 넣지 않고 픽셀 수치(접지 줄·윤곽 높이·좌우 발 칸)만 텍스트로 비교한다.

   node squad/tools/bt-sprite.mjs           규격서 자동 블록·표준 파일을 다시 쓴다
   node squad/tools/bt-sprite.mjs --check   다시 만들 것이 없는지·엔진 코드가 규격서와 어긋나지 않는지 확인(어긋나면 exit 1, 테스트가 부른다) */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rasterInto, svgShapes } from './bt-sprite/vector.mjs';
import { STANDARD, PITCH, BONES, buildStandard } from './bt-sprite/standard.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const SPEC = 'squad/work/product-design/BT-SPRITE-SPEC.md';
export const STD_DIR = 'squad/art-concepts/battle/sprite-standard';
const BOARD = 6;   // 안내판 PNG 배율(HD px 하나 = 6×6)
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);

export async function loadEngine() {
  const [art, raster, render, hd, bhd] = await Promise.all([
    imp('squad/assets/pix/art.js'), imp('squad/assets/pix/raster.js'), imp('squad/assets/render.js'),
    imp('squad/assets/pix/hd-sheets.js'), imp('squad/tools/battle-hd.mjs'),
  ]);
  const palOf = (sh) => (typeof sh.pal === 'string' ? art.PAL[sh.pal] : sh.pal);
  const geo = (name) => { const sh = art.SHEETS[name]; return sh ? sh.frames.map((f) => { const R = raster.frameRaster(f, palOf(sh)); return [R.w, R.h]; }) : null; };
  return { art, raster, render, hd, bhd, palOf, geo, src: readFileSync(join(ROOT, 'squad/assets/render.js'), 'utf8') };
}

/* ── 엔진의 프레임 선택 코드(초당 프레임·조건) — 규격서가 인용한다. 코드가 바뀌면 --check가 실패해 규격서를 다시 보게 한다 ── */
export const SELECT = [
  ['분대 1·10·100·1000 걷기', 'FR.tier.walk[((runStride * T.fps + ph) | 0) & 3]', 'TIER.fps(10·10·8·8) × 주행 위상(runStride, 속도/8을 0.65~1.35로 제한)으로 0→1→2→3'],
  ['분대 대기', 'FR.tier.idle[((time * T.idleFps + u.id * 0.31) | 0) & 1]', 'TIER.idleFps(2·2·2·3)'],
  ['분대 총구 불꽃', 'm = SHEETS[sheet].muzzles[fr]', '프레임마다 총구 칸(art.js muzzles) 위에 불꽃'],
  ['특수병 걷기', 'FR.special.walk[((time * 10 + i * 0.5) | 0) & 3]', '10fps'],
  ['로켓 발사', 't < 0.12 ? FR.rocket.fire[0] : t < 0.24 ? FR.rocket.fire[1]', '발사 뒤 0~0.12초 6번, 0.12~0.24초 7번, 그 뒤 걷기 0번'],
  ['화염병 던짐', 't < 0.1 ? FR.flame.throw[0] : t < 0.22 ? FR.flame.throw[1]', '0~0.1초 6번, 0.1~0.22초 7번'],
  ['영웅 걷기', 'HF.walk[(((time * 9) | 0) & 3) + 4 * (((time * 4 + 0.5) | 0) & 1)]', '발은 9fps 0→3, 0~3/4~7 묶음은 4fps로 번갈아(목도리·망토 2박)'],
  ['좀비 걷기 속도', "f.kind === 'runner' ? 12 : f.kind === 'brute' ? 5 : 7", '달리기 12fps, 거구 5fps, 그 밖 7fps'],
  ['독침 예고', 'f.cd < 0.12 ? T[2] : f.cd < 0.23 ? T[1] : T[0]', '쏘기 0.35초 전부터 tell 0→1→2(시트 2→3→4)'],
  ['좀비 달려듦', "f.foe === 'brute' ? FR.brute.lunge[0] : FR.foe.lunge[u > 0.5 ? 1 : 0]", '거구는 1번 하나, 그 밖은 4→5'],
  ['포로 손 흔들기', 'FR.captive.wave[((time * 4 + p.id) | 0) & 1]', '4fps'],
  ['보스 걷기', 'time * 4 * (b.enraged ? 1.25 : 1)', '4fps(격노 5fps)'],
  ['톱날 회전', "atlas.draw(ctx, 'saw', ((time * 30) | 0) & 3", '30fps'],
  ['굴러오는 통', '((Math.floor(-p.z / 0.1) % 4) + 4) % 4', '굴러온 거리 0.1m마다 다음 프레임(시간이 아니라 거리)'],
  ['드럼통 깜박임', '((time * 2.5 + p.id * 0.37) | 0) & 1', '2.5fps'],
  ['지뢰 불', "atlas.draw(ctx, 'landmine', lit ? 0 : 1", '켜짐 0, 꺼짐 1'],
  ['중간보스(임시)', 'const spriteFrame = mid ? (fr < 4 ? fr : 1)', '제품 시트가 없어 거구 시트 0-3(걷기)·그 밖 자세는 1번으로 그린다 — 표준 midboss는 보스 11칸 계약(제품 시트가 생기면 fr 그대로)'],
  ['왕관 자리', 'const c = BOSS_CROWN[bs] && BOSS_CROWN[bs][fr]', '보스 자세(fr)마다 [dx, dy, 왕관 프레임] — 0 바로, 1 비뚤어짐. 중간보스·행진 보스는 왕관 없음'],
  ['깃발', "atlas.draw(ctx, 'flag', ((time * 3 + i * 0.5) | 0) & 1", '3fps, 깃발마다 위상 0.5'],
];

/* ── BT-S01: 현행 소비 규격(마크다운 표) ───────────────────────────── */
const FAMILY_OF = (name) => (
  /^(soldier|sq10|sq100)$/.test(name) ? '후면 인간형(분대)' : name === 'sq1000' ? '후면 차량(분대 1000)' :
  /^(medic|sniper|rocket|flame)$/.test(name) ? '후면 인간형(특수병)' : /^hero_/.test(name) ? '후면 인간형(영웅)' :
  /^captive_/.test(name) ? '정면 인간형(포로)' : /^boss/.test(name) ? '정면 보스' : /^brute/.test(name) ? '정면 대형' :
  /^spit/.test(name) ? '정면 원거리 예고' : /^(grunt|runner)/.test(name) ? '정면 인간형(좀비)' : /^bt_foe_/.test(name) ? '정면 인간형(정예)' :
  /^(saw|drum|drumRoll|landmine)$/.test(name) ? '오브젝트 상태' : null);

export function asisMarkdown(E) {
  const { art, render, hd } = E;
  const { SHEETS, WORLD_H, ANIM } = art, { FRAMES, TIER } = render, REG = hd.HD_SHEETS;
  const L = [];
  const sizes = (g) => { const m = new Map(); g.forEach(([w, h], i) => { const k = `${w}×${h}`; m.set(k, [...(m.get(k) || []), i]); }); return [...m].map(([k, f]) => (m.size > 1 ? `${k}(${f.join(',')})` : k)).join(' '); };
  const groupOf = new Map();
  for (const [g, v] of Object.entries(FRAMES)) {
    const list = v.sheets === 'unit' ? ['medic', 'sniper', 'rocket', 'flame'] : v.sheets === 'hero' ? Object.keys(SHEETS).filter((n) => /^hero_/.test(n)) : v.sheets === 'captive' ? Object.keys(SHEETS).filter((n) => /^captive_/.test(n)) : v.sheets;
    for (const n of list) groupOf.set(n, [...(groupOf.get(n) || []), g]);
  }
  for (const n of Object.keys(SHEETS)) if (/^bt_foe_/.test(n) && !groupOf.has(n)) groupOf.set(n, [n === 'bt_foe_cannon' ? 'spit(대포 정예)' : 'foe(정예)']);
  L.push('### A. 프레임 묶음(render.js FRAMES — 엔진이 시트 프레임 번호를 고르는 약속)', '');
  L.push('| 묶음 | 시트 | 동작 → 프레임 번호 |', '|---|---|---|');
  for (const [g, v] of Object.entries(FRAMES)) {
    const clips = Object.entries(v).filter(([k]) => k !== 'sheets').map(([k, f]) => `${k} [${f.join(',')}]`).join(' · ');
    const sh = Array.isArray(v.sheets) ? (v.sheets.length > 8 ? `${v.sheets.slice(0, 6).join(', ')} 외 ${v.sheets.length - 6}` : v.sheets.join(', ')) : `'${v.sheets}'(${v.sheets === 'unit' ? '특수병 4종' : v.sheets === 'hero' ? '영웅 시트 전부' : '포로 시트 전부'})`;
    L.push(`| ${g} | ${sh} | ${clips} |`);
  }
  L.push('', '### B. 분대 계층(render.js TIER)', '', '| 계층 | 시트 | 칸(논리 px) | 걷기 fps | 대기 fps |', '|---|---|---|---|---|');
  for (const t of TIER) L.push(`| ${t.worth} | ${t.sheet} | ${t.w}×${t.h} | ${t.fps} | ${t.idleFps} |`);
  L.push('', '### C. 프레임 선택 코드(render.js, --check가 문자열 그대로 있는지 본다)', '', '| 대상 | 코드 | 뜻 |', '|---|---|---|');
  for (const [a, code, m] of SELECT) L.push(`| ${a} | \`${code.replace(/\|/g, '\\|')}\` | ${m} |`);
  L.push('', '참고: art.js ANIM은 문서용 fps 표다(엔진은 위 코드로 고른다). 다른 값: ' + Object.entries(ANIM).flatMap(([n, a]) => Object.entries(a).filter(([, c]) => c.fps).map(([k, c]) => `${n}.${k} ${c.fps}`)).join(', ') + '.');
  L.push('', '### D. 움직이는 시트 전수(art.js SHEETS × FRAMES × pix/hd-sheets.js)', '',
    '칸 = 외곽선 전 논리 그림 크기(외곽선 1px씩 더한 rect = 칸 + 2). HD rect = s × (칸 + 2). 총구 = art.js muzzles(논리 칸 좌표, 프레임마다).', '',
    '| 시트 | 계열 | 프레임 묶음 | 프레임 수 | 칸(논리 px) | 세상 키 WORLD_H | 변형 | 총구(muzzles) | HD 원본 |', '|---|---|---|---|---|---|---|---|---|');
  const moving = Object.keys(SHEETS).filter((n) => SHEETS[n].frames.length > 1 || groupOf.has(n));
  for (const n of moving.sort()) {
    const sh = SHEETS[n], g = E.geo(n), r = REG[n];
    const wh = WORLD_H[n] ?? WORLD_H[n.replace(/_.*/, '')] ?? '';
    const alts = [...Object.keys(sh.alts || {}), sh.lod ? `lod ${sh.lod.join('/')}` : '', sh.flash ? '피격 흰빛' : ''].filter(Boolean).join(', ');
    const muz = sh.muzzles ? sh.muzzles.map((m) => m.join(',')).join(' ') : sh.muzzle ? `(대표 ${sh.muzzle.join(',')})` : '';
    L.push(`| ${n} | ${FAMILY_OF(n) || (/^(flash|spark|glint|boomfx|puff|coin|smoke|rocketShot|bottle|flick|flag)$/.test(n) ? 'VFX' : '기타')} | ${(groupOf.get(n) || ['—']).join(', ')} | ${g.length} | ${sizes(g)} | ${wh} | ${alts} | ${muz} | ${r ? `s=${r.s} ${r.frames[0][2]}×${r.frames[0][3]}` : '없음(예전 도트)'} |`);
  }
  const still = Object.keys(SHEETS).filter((n) => !moving.includes(n));
  const cat = (n) => (/^bt_field_/.test(n) ? '전장 소품(bt_field_*)' : /^bt_fac_/.test(n) ? '방어시설(bt_fac_*)' : /^bt_env_/.test(n) ? '환경 소품(bt_env_*)' : /^face_/.test(n) ? '얼굴' : /^pet_/.test(n) ? '펫' : /crown|Crown/.test(n) ? '왕관' : '소품·기타');
  const byCat = new Map();
  for (const n of still) byCat.set(cat(n), [...(byCat.get(cat(n)) || []), n]);
  L.push('', '### E. 한 장짜리 시트(움직임 없음 — 표준 스프라이트에 모션을 더하지 않는다)', '', '| 분류 | 개수 | HD 원본 | 칸 크기(논리 px, 예) |', '|---|---|---|---|');
  for (const [c, ns] of [...byCat].sort()) {
    const ex = [...new Set(ns.map((n) => sizes(E.geo(n))))].slice(0, 4).join(' / ');
    L.push(`| ${c} | ${ns.length} | ${ns.filter((n) => REG[n]).length} | ${ex} |`);
  }
  L.push('', '### F. 시트가 아닌 전투 그림(코드가 그린다 — 이번 표준의 스프라이트 대상이 아니다)', '',
    `- 배경·환경: 지역 원경·중경·도로 \`pix/hd-sheets.js HD_ENV\`(${Object.keys(hd.HD_ENV || {}).length}지역, far 96×64·mid 96×32·road 64×64 HD) + \`pix/ground.js\`.`,
    '- 탄환·궤적: render.js `tracer()`·`part()` 선과 점(색·굵기만), 로켓탄·화염병은 fx2 시트(rocketShot·bottle).',
    '- 상자·철창·문·벽: render.js가 칸·선으로 그린다(crate·cage·door·wall), 부서진 잔해(crateLost)도 코드 그림.',
    '- 전투 UI: 숫자 글꼴(art.js FONT)·아이콘(art.js ICONS)·패널 — 화면 크기 고정, 원근 없음.');
  return L.join('\n');
}

/* 기존 도트 ↔ 현재 HD 원본: 그림을 보지 않고 프레임마다 숫자만(바닥 줄에 닿은 좌·우 칸, 윤곽 위·아래) */
export function hdDiffMarkdown(E, std) {
  const { art, raster, hd, bhd } = E;
  const rows = [];
  const NAMES = ['soldier', 'sq10', 'sq100', 'sq1000', 'rocket', 'flame', 'hero_mungchi', 'grunt', 'runner', 'spit', 'brute', 'boss', 'saw'];
  const legacy = (n) => { const sh = art.SHEETS[n]; return sh.frames.map((f) => { const R = raster.frameRaster(f, E.palOf(sh)); return { w: R.w, h: R.h, on: (x, y) => R.a[y * R.w + x] != null }; }); };
  const hdFr = (n) => { const r = hd.HD_SHEETS[n]; if (!r) return null; const img = bhd.decodePNG(readFileSync(join(ROOT, 'squad', r.src.replace(/^\.\//, '')))); return r.frames.map(([x, y, w, h]) => ({ w, h, on: (i, j) => img.data[((y + j) * img.w + x + i) * 4 + 3] > 127 })); };
  const stat = (f) => {
    let top = f.h, bot = -1; const half = f.w / 2; let gl = 0, gr = 0;
    for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) if (f.on(i, j)) { top = Math.min(top, j); bot = Math.max(bot, j); }
    for (let i = 0; i < f.w; i++) if (bot >= 0 && f.on(i, bot)) (i < half ? gl++ : gr++);
    return { top, bot, gl, gr, h: f.h };
  };
  const sig = (s) => `${s.gl ? 'L' : '·'}${s.gr ? 'R' : '·'}`;
  // 표준(BT-S03): 이 시트를 대신하는 표준 시트(manifest targets)의 같은 통계 — 만든 PNG를 그대로 읽는다
  const stdFr = (n) => {
    const ent = std && std.manifest.sheets.find((e) => e.targets.includes(n)); if (!ent) return null;
    const img = bhd.decodePNG(std.files.get(`${STD_DIR}/${ent.files.png}`));
    return ent.frames.map(({ rect: [x, y, w, h] }) => ({ w, h, on: (i, j) => img.data[((y + j) * img.w + x + i) * 4 + 3] > 127 }));
  };
  const same = (a, b) => { if (a.w !== b.w || a.h !== b.h) return false; for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) if (a.on(i, j) !== b.on(i, j)) return false; return true; };
  for (const n of NAMES) {
    const lg = legacy(n), hf = hdFr(n);
    const ls = lg.map(stat), hs = hf ? hf.map(stat) : null;
    const walk = Math.min(4, lg.length);
    const bobL = ls.slice(0, walk).map((s) => s.top).join('/'), bobH = hs ? hs.slice(0, walk).map((s) => s.top).join('/') : '—';
    const footL = ls.slice(0, walk).map(sig).join(' '), footH = hs ? hs.slice(0, walk).map(sig).join(' ') : '—';
    const gapH = hs ? hs.map((s) => s.h - 1 - s.bot) : null;
    const dupH = hf ? hf.filter((f, i) => i && same(f, hf[i - 1])).length : 0;
    const ss = (stdFr(n) || []).map(stat), footS = ss.length ? ss.slice(0, walk).map(sig).join(' ') : '—', bobS = ss.length ? ss.slice(0, walk).map((s) => s.top).join('/') : '—';
    rows.push(`| ${n} | ${footL} | ${footH} | ${footS} | ${bobL} | ${bobH} | ${bobS} | ${gapH ? Math.min(...gapH) + '~' + Math.max(...gapH) : '—'} | ${dupH} |`);
  }
  return ['| 시트 | 걷기 0-3 바닥 줄에 닿은 쪽(도트) | 같은 값(HD) | 같은 값(표준) | 걷기 0-3 윤곽 맨 위 줄(도트, 논리 px) | 같은 값(HD, HD px) | 같은 값(표준, HD px) | HD 그림 아래 빈 줄(px) | HD 앞 프레임과 똑같은 프레임 수 |', '|---|---|---|---|---|---|---|---|---|', ...rows].join('\n');
}

/* ── BT-S03: 표준 시트 만들기 ─────────────────────────────────────── */
const DEF = new Map(STANDARD.map((d) => [d.sheet, d]));
/* 표준 하나의 바탕: 제품 시트면 art.js SHEETS에서(칸·팔레트·총구·동작 묶음), 제품 시트가 아직 없는 표준(def.virtual — 중간보스)이면
   칸은 def에서, 팔레트·동작 묶음은 def가 가리키는 기존 시트에서 빌린다. 없으면 null */
export function baseOf(E, name) {
  const v = DEF.get(name)?.virtual;
  if (!v) { const sh = E.art.SHEETS[name]; return sh ? { sh, pal: E.palOf(sh), geo: E.geo(name), clips: name, virtual: null } : null; }
  const p = E.art.SHEETS[v.pal], c = E.art.SHEETS[v.clips];
  return p && c ? { sh: { muzzles: null }, pal: E.palOf(p), geo: v.geo, clips: v.clips, virtual: v } : null;
}
function encode(E, w, h, data) { return E.bhd.encodePNG({ w, h, data }); }

export function buildSheets(E) {
  const { art, hd } = E, out = new Map(), manifest = [];
  for (const def of STANDARD) {
    const { sh, pal, geo, clips: clipSheet, virtual } = baseOf(E, def.sheet);
    // Keep #437 reference scale independent of product bindings (e.g. brute).
    const s = def.scale ?? hd.HD_SHEETS[def.sheet]?.s ?? E.bhd.HD_SCALE;
    const fr = buildStandard(def, geo, pal, { s, muzzles: sh.muzzles });
    const maxH = Math.max(...fr.map((f) => f.h));
    let x = 0;
    const cells = fr.map((f) => { const c = { x: x * s, y: (maxH - f.h) * s, w: f.w * s, h: f.h * s }; x += f.w; return c; });
    const W = x * s, Hh = maxH * s, px = new Uint8Array(W * Hh * 4);
    fr.forEach((f, i) => rasterInto(px, W, cells[i].x, cells[i].y, f.shapes, f.w, f.h, s));
    const png = encode(E, W, Hh, px);
    const frames = fr.map((f, i) => {
      const c = cells[i], ax = c.w / 2, ay = c.h - f.lift * s;
      const P = (p) => (p && Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' ? [Math.round(c.x + p[0] * s), Math.round(c.y + p[1] * s)] : undefined);
      const pts = {};
      if (f.points.muzzle) pts.muzzle = P(f.points.muzzle);
      if (f.joints) pts.joints = Object.fromEntries(Object.entries(f.joints).map(([k, [jx, jy]]) => [k, [+(jx * s).toFixed(1), +(jy * s).toFixed(1)]]));   // rect 안 HD px
      return { id: f.id, rect: [c.x, c.y, c.w, c.h], anchor: [ax, ay], ...pts };
    });
    const svg = sheetSVG(def, fr, cells, s, W, Hh);
    const board = boardSVG(def, fr, cells, frames, s, W, Hh);
    const boardPng = boardPNG(E, px, W, Hh, frames, cells);
    const clips = clipsOf(E, clipSheet);
    const base = `${STD_DIR}/${def.sheet}`;
    out.set(`${base}.png`, png); out.set(`${base}.svg`, Buffer.from(svg)); out.set(`${base}.board.svg`, Buffer.from(board)); out.set(`${base}.board.png`, boardPng);
    manifest.push({
      sheet: def.sheet, ...(virtual ? { virtual: { palette: virtual.pal, frames: virtual.clips } } : {}), targets: virtual ? [] : targetsOf(E, def.sheet), family: def.family, facing: def.facing, appliesTo: def.appliesTo, motions: def.motions,
      s, size: [W, Hh], lift: fr[0].lift * s, frames, clips,
      demand: hd.HD_SHEETS[def.sheet]?.demand || null,
      files: { png: `${def.sheet}.png`, svg: `${def.sheet}.svg`, board: `${def.sheet}.board.png`, boardSvg: `${def.sheet}.board.svg` },
      sha256: { png: sha256(png), svg: sha256(Buffer.from(svg)) },
    });
  }
  const m = {
    schema: 'bt-sprite-standard/1', role: 'STANDARD_REFERENCE',
    note: '제작 표준 참조 스프라이트(막대·단순 몸). 제품 binding·READY·APPROVED_ASSET 아님. 규격: squad/work/product-design/BT-SPRITE-SPEC.md, 생성: node squad/tools/bt-sprite.mjs',
    pitchDeg: PITCH, bones: BONES, spec: SPEC, generator: 'squad/tools/bt-sprite.mjs',
    sheets: manifest,
  };
  out.set(`${STD_DIR}/manifest.json`, Buffer.from(JSON.stringify(m, null, 1) + '\n'));
  return { files: out, manifest: m };
}

/* 표준이 대신 그려질 수 있는 제품 시트(Test Lab 실제 전투 겹쳐 보기용): 같은 프레임 묶음(FRAMES·영웅/포로 접두·정예)이고 칸 크기가 모두 같은 시트.
   손으로 적은 목록이 아니라 코드에서 매번 계산한다(TL-CONTRACT) */
export function groupKey(E, n) {
  if (/^hero_/.test(n)) return 'hero';
  if (/^captive_/.test(n)) return 'captive';
  if (n === 'bt_foe_cannon') return 'spit:spit';
  if (n === 'bt_foe_cart') return null;   // 손수레(바퀴 달린 탈것): 사람 걷기 표준을 강제하지 않는다 — 규격서 §6
  if (/^bt_foe_/.test(n)) return 'foe:grunt';   // 정예는 grunt 몸(FR.foe)으로 그린다
  // 밤 보스(art.js bossLookOf: BOSS_SKIN + '_night')는 낮 보스와 같은 FR.boss 프레임으로 그린다
  if (/_night$/.test(n) && E.render.FRAMES.boss.sheets.includes(n.replace(/_night$/, ''))) return 'boss:boss';
  for (const [g, v] of Object.entries(E.render.FRAMES)) {
    if (!Array.isArray(v.sheets) || !v.sheets.includes(n) || g === 'special') continue;
    if (['fx2', 'fx4', 'one', 'star', 'drum', 'tier', 'rocket', 'flame', 'flick'].includes(g)) return g + ':' + n;   // 시트마다 그림이 다른 묶음
    return g + ':' + n.split('_')[0];   // 지역 스킨 = 같은 종류
  }
  // 특수병(art.js UNIT_ART) 중 제 묶음이 없는 시트(의무병·저격수)는 FR.special(걷기 0-3 · 대기 4-5 · 피격 4) = 분대 1인과 같은 6칸 → 소총수 표준
  if (Object.values(E.art.UNIT_ART).includes(n)) return 'tier:soldier';
  return null;
}
function targetsOf(E, sheet) {
  const k = groupKey(E, sheet), g0 = JSON.stringify(E.geo(sheet));
  if (!k) return [sheet];
  return Object.keys(E.art.SHEETS).filter((n) => groupKey(E, n) === k && JSON.stringify(E.geo(n)) === g0).sort();
}

/* 시트의 동작 묶음(render.js FRAMES에서) — 표준 manifest의 clip. 프레임 id는 표준이 정한 의미 이름 */
function clipsOf(E, sheet) {
  const { FRAMES } = E.render, out = [];
  const tag = sheet.startsWith('hero_') ? 'hero' : sheet.startsWith('captive_') ? 'captive' : ['rocket', 'flame'].includes(sheet) ? 'unit' : null;
  for (const [g, v] of Object.entries(FRAMES)) {
    const hit = Array.isArray(v.sheets) ? v.sheets.includes(sheet) : (v.sheets === tag || (v.sheets === 'unit' && tag === 'unit'));
    if (!hit) continue;
    for (const [k, f] of Object.entries(v)) if (k !== 'sheets') out.push({ id: `${g}.${k}`, frames: f, fps: clipFps(E, sheet, g, k) });
  }
  if (!out.length) out.push({ id: 'frames', frames: E.art.SHEETS[sheet].frames.map((_, i) => i), fps: null });   // FRAMES 밖에서 고르는 시트(굴러오는 통·지뢰 — 규격서 C 표)
  return out;
}

/* 검수 재생용 초당 프레임: 분대는 TIER, 나머지는 art.js ANIM(문서 fps), 엔진이 시간 대신 상태로 고르는 동작은 null(한 장씩 본다) */
function clipFps(E, sheet, g, k) {
  if (DEF.get(sheet)?.fps) return DEF.get(sheet).fps;   // 묶음 기본값과 다르게 고르는 시트(깃발 3fps — SELECT '깃발')
  const T = E.render.TIER.find((t) => t.sheet === sheet);
  if (T) return k === 'walk' ? T.fps : k === 'idle' ? T.idleFps : null;
  const key = sheet.startsWith('hero_') ? 'hero' : sheet.startsWith('captive_') ? 'captive' : sheet === 'boss' ? 'boss' : sheet;
  const a = E.art.ANIM[key]?.[k];
  if (a?.fps) return a.fps;
  if ((g === 'fx2' || g === 'fx4') && E.art.ANIM[key]) return Object.values(E.art.ANIM[key])[0].fps;
  if (g === 'fx2' || g === 'fx4') return 12;
  if (g === 'drum') return 2.5;
  if (k === 'walk' && E.art.ANIM[key]?.walk?.fps) return E.art.ANIM[key].walk.fps;
  return null;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function sheetSVG(def, fr, cells, s, W, H) {
  const g = fr.map((f, i) => `<g id="f${i}-${esc(f.id)}" transform="translate(${cells[i].x} ${cells[i].y})">${svgShapes(f.shapes, s)}</g>`).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">\n<!-- BT-S03 표준 ${esc(def.sheet)} (${esc(def.family)}, ${def.facing}) — 생성 파일: node squad/tools/bt-sprite.mjs. 프레임 그룹 id = f<번호>-<의미> -->\n${g}\n</svg>\n`;
}
function boardSVG(def, fr, cells, frames, s, W, H) {
  const k = 4, pad = 14;
  const parts = fr.map((f, i) => {
    const c = cells[i], F = frames[i];
    const muz = F.muzzle ? `<path d="M${F.muzzle[0] - 2} ${F.muzzle[1]}h4M${F.muzzle[0]} ${F.muzzle[1] - 2}v4" stroke="#e00" stroke-width="0.5"/>` : '';
    return `<g transform="translate(${c.x} ${c.y})">${svgShapes(f.shapes, s)}</g>` +
      `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="none" stroke="#888" stroke-width="0.25"/>` +
      `<line x1="${c.x}" y1="${F.anchor[1] + c.y}" x2="${c.x + c.w}" y2="${F.anchor[1] + c.y}" stroke="#0aa" stroke-width="0.3"/>` +
      `<circle cx="${c.x + F.anchor[0]}" cy="${c.y + F.anchor[1]}" r="0.8" fill="none" stroke="#c0c" stroke-width="0.3"/>` + muz +
      bonesSVG(F, c) +
      `<text x="${c.x + 0.5}" y="${-2}" font-size="2.6" font-family="monospace">${i} ${esc(f.id)}</text>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * k}" height="${(H + pad) * k}" viewBox="0 -${pad - 2} ${W} ${H + pad}">\n<!-- 안내판: 회색 = 프레임 rect, 청록 = 접지선(anchor y), 자주 원 = anchor, 빨강 + = 총구 -->\n${parts}\n</svg>\n`;
}
const BONE_COL = (a, b) => (/L$/.test(a) || /L$/.test(b) ? (/R$/.test(a) || /R$/.test(b) ? '#555555' : '#1E6FFF') : /R$/.test(a) || /R$/.test(b) ? '#FF7A00' : '#222222');
function bonesSVG(F, c) {
  if (!F.joints) return '';
  const J = F.joints, ln = BONES.filter(([a, b]) => J[a] && J[b]).map(([a, b]) => `<line x1="${c.x + J[a][0]}" y1="${c.y + J[a][1]}" x2="${c.x + J[b][0]}" y2="${c.y + J[b][1]}" stroke="${BONE_COL(a, b)}" stroke-width="0.35" stroke-linecap="round" opacity="0.85"/>`);
  const dots = Object.entries(J).map(([k, [x, y]]) => `<circle cx="${c.x + x}" cy="${c.y + y}" r="0.45" fill="${BONE_COL(k, k)}"/>`);
  return `<g class="bones">${ln.join('')}${dots.join('')}</g>`;
}
function boardPNG(E, px, W, H, frames, cells) {
  const k = BOARD, BW = W * k, BH = H * k, o = new Uint8Array(BW * BH * 4);
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const sx = (x / k) | 0, sy = (y / k) | 0, si = (sy * W + sx) * 4, di = (y * BW + x) * 4;
    if (px[si + 3]) { o[di] = px[si]; o[di + 1] = px[si + 1]; o[di + 2] = px[si + 2]; o[di + 3] = 255; }
    else { const chk = ((sx + sy) & 1) ? 236 : 248; o[di] = o[di + 1] = o[di + 2] = chk; o[di + 3] = 255; }
  }
  const dot = (x, y, c) => { if (x < 0 || y < 0 || x >= BW || y >= BH) return; const i = (y * BW + x) * 4; o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; };
  frames.forEach((F, i) => {
    const c = cells[i];
    for (let x = c.x * k; x < (c.x + c.w) * k; x++) { dot(x, c.y * k, [140, 140, 140]); dot(x, (c.y + c.h) * k - 1, [140, 140, 140]); }
    for (let y = c.y * k; y < (c.y + c.h) * k; y++) { dot(c.x * k, y, [140, 140, 140]); dot((c.x + c.w) * k - 1, y, [140, 140, 140]); }
    const gy = (c.y + F.anchor[1]) * k;
    for (let x = c.x * k; x < (c.x + c.w) * k; x += 2) dot(x, gy, [0, 170, 170]);
    const ax = (c.x + F.anchor[0]) * k;
    for (let d = -k; d <= k; d++) { dot(ax + d, gy, [200, 0, 200]); dot(ax, gy + d, [200, 0, 200]); }
    if (F.joints) for (const [a, b] of BONES) {
      const p = F.joints[a], q = F.joints[b];
      if (!p || !q) continue;
      const hx = BONE_COL(a, b), col = [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16)];
      const x0 = (c.x + p[0]) * k, y0 = (c.y + p[1]) * k, x1 = (c.x + q[0]) * k, y1 = (c.y + q[1]) * k, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let t = 0; t <= n; t++) dot(Math.round(x0 + ((x1 - x0) * t) / (n || 1)), Math.round(y0 + ((y1 - y0) * t) / (n || 1)), col);
    }
    if (F.muzzle) { const mx = F.muzzle[0] * k + (k >> 1), my = F.muzzle[1] * k + (k >> 1); for (let d = -k * 2; d <= k * 2; d++) { if (Math.abs(d) > 2) { dot(mx + d, my, [230, 0, 0]); dot(mx, my + d, [230, 0, 0]); } } }
  });
  return encode(E, BW, BH, o);
}

/* ── 검사(표준 시트 하나): 기존 HD 납품 검수 + 표준 고유 확인 ─────────── */
export function verifySheet(E, entry, pngBuf) {
  const errs = [], img = E.bhd.decodePNG(pngBuf), { geo, sh } = baseOf(E, entry.sheet);
  const animation = { frames: entry.frames.map((f) => ({ id: f.id, rect: f.rect, anchor: [f.anchor[0] / f.rect[2], f.anchor[1] / f.rect[3]] })), clips: entry.clips.map((c) => ({ id: c.id, sequence: c.frames.map((i) => entry.frames[i].id) })) };
  const r = E.bhd.intake(entry.sheet, geo, img, animation, entry.s);
  if (r.error) errs.push('intake: ' + r.error);
  const on = (x, y) => img.data[(y * img.w + x) * 4 + 3] === 255;
  // 총구 칸에 그림(총·포구 끝)이 있다
  entry.frames.forEach((f, i) => {
    if (!sh.muzzles) return;
    const [mx, my] = sh.muzzles[i], s = entry.s, [x, y] = f.rect;
    let hit = 0;
    for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) hit += on(x + (mx + 1) * s + k, y + (my + 1) * s + j);
    if (!hit) errs.push(`${f.id}: 총구 칸(${mx},${my})에 그림이 없다`);
  });
  // 서로 다른 그림: 걷기 0≠2(접지 좌우가 바뀐다), 이웃 프레임끼리 똑같지 않다(표준은 프레임마다 자세가 다르다 — 지정 예외 없음)
  // 표준(BT-S03): 이 시트를 대신하는 표준 시트(manifest targets)의 같은 통계 — 만든 PNG를 그대로 읽는다
  const stdFr = (n) => {
    const ent = std && std.manifest.sheets.find((e) => e.targets.includes(n)); if (!ent) return null;
    const img = bhd.decodePNG(std.files.get(`${STD_DIR}/${ent.files.png}`));
    return ent.frames.map(({ rect: [x, y, w, h] }) => ({ w, h, on: (i, j) => img.data[((y + j) * img.w + x + i) * 4 + 3] > 127 }));
  };
  const same = (a, b) => { const [ax, ay, w, h] = a.rect, [bx, by, w2, h2] = b.rect; if (w !== w2 || h !== h2) return false; for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) for (let q = 0; q < 4; q++) if (img.data[((ay + j) * img.w + ax + k) * 4 + q] !== img.data[((by + j) * img.w + bx + k) * 4 + q]) return false; return true; };
  for (let i = 1; i < entry.frames.length; i++) if (same(entry.frames[i], entry.frames[i - 1])) errs.push(`${entry.frames[i].id}: 앞 프레임과 똑같다`);
  return errs;
}

/* 걷기 프레임의 접지(좌우 발) — 테스트·규격서 공용: 바닥에서 lift 위 줄 근처에 닿은 쪽 */
export function footContact(img, f, s) {
  const [x, y, w, h] = f.rect, gy = f.anchor[1];
  let L = 0, R = 0;
  for (let j = Math.max(0, gy - s * 2); j < h; j++) for (let k = 0; k < w; k++) if (img.data[((y + j) * img.w + x + k) * 4 + 3] === 255) { if (j >= gy - 1) (k < w / 2 ? L++ : R++); }
  return { L, R };
}

/* 렌즈: 분대 깊이에서 카메라가 내려다보는 각(render.js lensOpt) */
export function pitchAt(E, w, h) { const o = E.render.lensOpt(w, h); return (Math.atan2(o.up, o.back) * 180) / Math.PI; }

/* ── 규격서 자동 블록 ── */
function asisBlock(E, std) {
  const p = (w, h) => pitchAt(E, w, h).toFixed(1);
  return [
    '<!-- BT-SPRITE:ASIS:BEGIN — 생성 블록. 손대지 말 것: node squad/tools/bt-sprite.mjs -->',
    `카메라 내려다보는 각(분대 깊이, render.js lensOpt): 390×844 ${p(390, 844)}° · 360×640 ${p(360, 640)}° · 1280×800 ${p(1280, 800)}° → 표준 PITCH ${PITCH}°.`, '',
    asisMarkdown(E), '',
    '### G. 기존 도트 ↔ 현재 HD 원본 ↔ 표준(BT-S03) 수치 비교(그림을 보지 않고 프레임 픽셀 통계만)', '',
    '바닥 줄에 닿은 쪽: L = rect 왼쪽 절반, R = 오른쪽 절반, · = 없음. 걷기 도트는 0·2번이 두 발 접지, 1번 왼발·3번 오른발이 들린다(제자리 걸음) — HD도 같은 박을 지켜야 한다.', '',
    hdDiffMarkdown(E, std),
    '<!-- BT-SPRITE:ASIS:END -->',
  ].join('\n');
}
/* 표준 목록(S02/S03 표) — manifest에서 그대로 */
export function stdMarkdown(manifest) {
  const rows = manifest.sheets.map((e) => {
    const r = e.frames[0].rect, cell = `${r[2] / e.s - 2}×${r[3] / e.s - 2}`;
    const clips = e.clips.map((c) => `${c.id} [${c.frames.join(',')}] ${c.fps ? c.fps + 'fps' : '상태로 고름'}`).join('<br>');
    const ids = e.frames.map((f, i) => `${i} ${f.id}`).join(' · ');
    const tg = e.targets.length > 3 ? `${e.targets.slice(0, 3).join(', ')} 외 ${e.targets.length - 3}` : e.targets.join(', ');
    return `| ${e.sheet} | ${e.family} | ${e.facing} | ${tg} | ${e.s} | ${cell}${e.frames.some((f) => f.rect[2] !== r[2] || f.rect[3] !== r[3]) ? ' 외' : ''} | ${e.lift} | ${ids} | ${clips} | ${e.frames.some((f) => f.muzzle) ? '있음' : ''} |`;
  });
  return ['<!-- BT-SPRITE:STD:BEGIN — 생성 블록. 손대지 말 것: node squad/tools/bt-sprite.mjs -->',
    '| 표준 시트 | 계열 | 방향 | 대신하는 제품 시트 | s | 칸(논리 px, 첫 프레임) | 접지 들림(HD px) | 프레임 순서(번호 의미) | 동작 묶음·fps | 총구 |', '|---|---|---|---|---|---|---|---|---|---|', ...rows,
    '<!-- BT-SPRITE:STD:END -->'].join('\n');
}
export function specWithAsis(E, text, std) {
  const a = text.indexOf('<!-- BT-SPRITE:ASIS:BEGIN'), b = text.indexOf('<!-- BT-SPRITE:ASIS:END -->');
  if (a < 0 || b < 0) throw new Error(`${SPEC}: ASIS 표식이 없다`);
  let out = text.slice(0, a) + asisBlock(E, std) + text.slice(b + '<!-- BT-SPRITE:ASIS:END -->'.length);
  const c = out.indexOf('<!-- BT-SPRITE:STD:BEGIN'), d = out.indexOf('<!-- BT-SPRITE:STD:END -->');
  if (std && c >= 0 && d >= 0) out = out.slice(0, c) + stdMarkdown(std.manifest) + out.slice(d + '<!-- BT-SPRITE:STD:END -->'.length);
  return out;
}

export function driftErrors(E) {
  const errs = [];
  for (const [what, code] of SELECT) if (!E.src.includes(code)) errs.push(`render.js 프레임 선택 코드가 바뀌었다(${what}): ${code}`);
  for (const def of STANDARD) {
    const b = baseOf(E, def.sheet);
    if (!b) errs.push(`${def.sheet}: 시트가 없다`);
    // 가상 표준은 빌려 온 동작 묶음과 칸 수가 같아야 한다(제품 시트가 생기면 그 계약 그대로 받는다)
    else if (b.virtual && E.art.SHEETS[b.clips].frames.length !== b.geo.length) errs.push(`${def.sheet}: 표준 ${b.geo.length}칸 ≠ ${b.clips} ${E.art.SHEETS[b.clips].frames.length}칸`);
    // 이미 제품 시트가 생겼으면 가상 표준을 그 시트로 바꿔야 한다
    if (b?.virtual && E.art.SHEETS[def.sheet]) errs.push(`${def.sheet}: 제품 시트가 생겼다 — virtual을 빼고 그 시트를 따른다`);
  }
  return errs;
}

async function main() {
  const check = process.argv.includes('--check');
  const E = await loadEngine();
  const errs = driftErrors(E);
  const { files, manifest } = buildSheets(E);
  for (const ent of manifest.sheets) for (const e of verifySheet(E, ent, files.get(`${STD_DIR}/${ent.file || ent.sheet}.png`))) errs.push(`${ent.sheet}: ${e}`);
  const specPath = join(ROOT, SPEC);
  const spec = specWithAsis(E, readFileSync(specPath, 'utf8'), { files, manifest });
  files.set(SPEC, Buffer.from(spec));
  let stale = 0;
  for (const [rel, buf] of files) {
    const p = join(ROOT, rel), cur = existsSync(p) ? readFileSync(p) : null;
    if (cur && Buffer.compare(cur, buf) === 0) continue;
    stale++;
    if (check) errs.push(`다시 만들어야 한다: ${rel}`);
    else { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, buf); }
  }
  for (const e of errs) console.error('✗ ' + e);
  console.log(`표준 시트 ${manifest.sheets.length}개 · 파일 ${files.size}개 · ${check ? (stale ? `어긋남 ${stale}` : '최신') : `갱신 ${stale}`} · 오류 ${errs.length}`);
  if (errs.length) process.exit(1);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
