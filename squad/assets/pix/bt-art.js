import { Raster } from './raster.js';
import { BT_SPRITES } from './bt-sprites-data.js';
import { BT_ENV } from './bt-environment-data.js';

export { BT_SPRITES, BT_ENV };

// The files in the AP-BT batches are the source. Decode only while baking.
export function unpackPixels(data, index, width, height) {
  const raw = atob(data.frames[index]);
  const r = new Raster(width, height);
  let p = 0;
  for (let i = 0; i < raw.length; i += 2) {
    const n = raw.charCodeAt(i), color = data.palette[raw.charCodeAt(i + 1)];
    if (!n || color === undefined || p + n > r.a.length) throw new Error('Invalid AP-BT pixels');
    r.a.fill(color, p, p + n);
    p += n;
  }
  if (p !== r.a.length) throw new Error('Incomplete AP-BT pixels');
  return r;
}

const rgb = c => [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)];
function recolor(r, pal, variant) {
  if (!pal || !variant || pal === variant) return r;
  const entries = Object.entries(pal).filter(([,c]) => /^#[0-9a-f]{6}$/i.test(c)).map(([k,c]) => [k,rgb(c)]);
  const memo = new Map();
  r.a = r.a.map(c => {
    if (!c) return null;
    if (memo.has(c)) return memo.get(c);
    const v = rgb(c);
    let key = '', best = Infinity;
    for (const [k,q] of entries) {
      const d = (v[0]-q[0])**2 + (v[1]-q[1])**2 + (v[2]-q[2])**2;
      if (d < best) { best = d; key = k; }
    }
    let result = c;
    if (pal[key] && variant[key] && pal[key] !== variant[key]) {
      const a = rgb(pal[key]), b = rgb(variant[key]);
      result = '#' + v.map((x,i) => Math.max(0,Math.min(255,x+b[i]-a[i])).toString(16).padStart(2,'0')).join('');
    }
    memo.set(c,result);
    return result;
  });
  return r;
}

export function btRaster(name, frame = 0, high = true, pal = null, variant = null) {
  const s = BT_SPRITES[name];
  if (!s || !s.high.frames[frame]) return null;
  const scale = high ? s.scale : 1;
  return recolor(unpackPixels(high ? s.high : s.low,frame,s.size[0]*scale,s.size[1]*scale),pal,variant);
}
