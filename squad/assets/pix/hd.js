/* 전투 HD 원본 불러오기(BT-HD01) — hd-sheets.js(생성 레지스트리)의 제품 PNG를 한 번 내려받아 픽셀을 한 번 읽어 둔다.
   아틀라스(createAtlas opt.hd)가 시트를 구울 때 get(시트)로 꺼내 쓴다. 매 프레임 디코드·아틀라스 재생성은 없다.
   - 지역 없는 원본은 시작할 때(boot), 지역 원본(region)은 그 지역에 가기 전에(load) 불러온다.
   - 못 불렀거나(오류·크기 다름) 아직이면 get이 null — 그 시트는 예전 도트로 굽는다. 실패도 기억해 다시 내려받지 않는다.
   - 같은 파일은 한 번만 요청한다(서비스 워커가 오프라인 캐시에 담는다). */
import { productImageByPath } from '../product-image-art.generated.js';
import { HD_SHEETS, HD_ENV } from './hd-sheets.js';
import { mkCanvas } from './atlas.js';

/** 고해상도 도트 시트를 불러와 칸별로 내주는 도구를 만든다. */
export function createHDSource(reg = HD_SHEETS, o = {}) {
  const envReg = o.env || (reg === HD_SHEETS ? HD_ENV : {});
  const envs = new Map();    // 지형 → 약속(→ { far, mid, road } RGBA 또는 null)
  const enabled = o.enabled !== false;
  const done = new Map();    // 시트 → { s, px, frames } 또는 null(실패)
  const loads = new Map();   // 시트 → 약속
  const loadImage = o.loadImage || defaultLoad;
  // Only the generated product layers use the shared image registry. Custom
  // renderer inputs (including the Lab) keep their caller-provided URLs.
  const loadRegistered = (src, product) => {
    const url = product ? productImageByPath(src.replace(/^\.\//, '')) : src;
    return url ? loadImage(url) : Promise.resolve(null);
  };
  function load1(name) {
    const e = reg[name];
    if (!enabled || !e) return Promise.resolve(null);
    let p = loads.get(name);
    if (!p) {
      p = loadRegistered(e.src, reg === HD_SHEETS).then((px) => {
        if (!px || px.w !== e.w || px.h !== e.h) throw new Error('size');
        const src = { s: e.s, px, frames: e.frames };
        done.set(name, src);
        return name;
      }).catch(() => { done.set(name, null); return null; });
      loads.set(name, p);
    }
    return p;
  }
  return {
    get: (name) => done.get(name) || null,
    names: () => (enabled ? Object.keys(reg) : []),
    boot: () => (enabled ? Object.keys(reg).filter((n) => !reg[n].region) : []),
    regionOf: (name) => reg[name]?.region || '',
    /* 시트 이름들을 불러온다 → 이번에 새로 쓸 수 있게 된 이름들 */
    load: (names) => Promise.all(names.filter((n) => reg[n]).map(load1)).then((list) => list.filter(Boolean)),
    /* 지역 원경·중경·도로 판(지형 = BIOME.terrainArt) — 한 번만 받는다. 없거나 못 받으면 null(예전 지형) */
    loadEnv(key) {
      const e = enabled && key && envReg[key];
      if (!e) return Promise.resolve(null);
      let p = envs.get(key);
      if (!p) {
        p = Promise.all(['far', 'mid', 'road'].map((l) => loadRegistered(e[l].src, envReg === HD_ENV).then((px) => { if (!px || px.w !== e[l].w || px.h !== e[l].h) throw new Error('size'); return px; })))
          .then(([far, mid, road]) => ({ far, mid, road })).catch(() => null);
        envs.set(key, p);
      }
      return p;
    },
    hasEnv: (key) => !!(enabled && key && envReg[key]),
    get loaded() { return [...done.entries()].filter(([, v]) => v).map(([k]) => k); },
    get failed() { return [...done.entries()].filter(([, v]) => !v).map(([k]) => k); },
    enabled,
  };
}

/* 브라우저: <img>로 내려받아 한 번 캔버스에 그려 RGBA를 읽는다(그 뒤로 그 그림은 버린다) */
function defaultLoad(src) {
  return new Promise((res, rej) => {
    if (typeof Image !== 'function') { rej(new Error('no Image')); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        const c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, w, h);
        c.width = 0; c.height = 0;
        res({ w, h, data: d.data });
      } catch (err) { rej(err); }
    };
    img.onerror = () => rej(new Error('load ' + src));
    img.src = src;
  });
}
