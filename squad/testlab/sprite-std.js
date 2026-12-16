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
  // 제품 시트가 아직 없는 표준(manifest virtual — 중간보스)은 아틀라스가 구울 시트가 없다: 표준 탭이 PNG에서 바로 그린다
  for (const s of manifest.sheets) { if (!s.virtual) own[s.sheet] = entry(s); for (const t of s.targets) swap[t] = entry(s); }
  return { manifest, own, swap };
}
