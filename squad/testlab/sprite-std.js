/* BT-S03 표준 스프라이트(art-concepts/battle/sprite-standard/manifest.json)를 전투 HD 레지스트리 모양으로 읽는다 — Test Lab 전용.
   시트 목록·대신 그릴 제품 시트(targets)는 manifest에서 온다(도구가 render.js FRAMES·칸 크기로 계산, 여기 ID 목록 없음 — TL-CONTRACT).
   제품 저장·설정에 아무것도 쓰지 않는다. 표준은 참조물(STANDARD_REFERENCE)이지 승인 아트가 아니다. */
export const STD_BASE = './art-concepts/battle/sprite-standard/';
export async function loadStandard(base = STD_BASE) {
  const res = await fetch(base + 'manifest.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('표준 manifest를 못 읽음: ' + res.status);
  const manifest = await res.json();
  const entry = (s) => ({ key: 'standard.' + s.sheet, src: base + s.files.png, w: s.size[0], h: s.size[1], s: s.s, region: '', frames: s.frames.map((f) => [...f.rect, ...f.anchor]) });
  const own = {}, swap = {};
  for (const s of manifest.sheets) { own[s.sheet] = entry(s); for (const t of s.targets) swap[t] = entry(s); }
  return { manifest, own, swap };
}

// #461 source review; the production registry is generated separately.
export async function loadBossCandidates() {
  const { SHEETS, C1_BOSS_ATLAS, c1BossAtlasSheet, c1BossPreviewTarget } = await import('../assets/pix/art.js');
  const response = await fetch('./art-concepts/remaster/batches/BT-S-BOSS-18/manifest.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error('BT-S-BOSS-18 manifest ' + response.status);
  const batch = await response.json(), fc = batch.frameContract, own = {};
  const sheets = batch.objects.map(o => {
    const id = o.objectId, region = C1_BOSS_ATLAS[id], geometry = c1BossAtlasSheet(id);
    if (!region || !geometry) throw new Error('unknown boss ' + id);
    SHEETS[id] = geometry;
    const src = './' + o.productSprite.path.replace(/^squad\//, '');
    own[id] = { src, w: o.productSprite.width, h: o.productSprite.height, s: 1, region, frames: fc.frames.map(f => [...f.rect, ...f.anchor]) };
    return { sheet: id, family: o.tier, targets: [c1BossPreviewTarget(id)], clips: fc.clips, frames: fc.frames, size: fc.productSize, s: 1,
      lift: fc.productFrameSize[1] - fc.anchor[1], facing: 'front', appliesTo: id, motions: fc.clips.map(c => c.id), previewSrc: src };
  });
  return { own, manifest: { sheets, pitchDeg: '제품', bones: [] } };
}
