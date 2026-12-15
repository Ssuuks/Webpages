/* BT-S03 표준 스프라이트의 벡터 도형 → SVG 원본·하드 알파 PNG 래스터.
   좌표 단위 = 논리 px, 원점 = 프레임 rect 왼쪽 위(아래로 +). 도형은 그리는 순서(먼 것 먼저)대로 쌓는다.
   래스터: 픽셀 가운데가 도형 안이면 그 색(알파 255), 아니면 투명(알파 0) — ART-TECH-SPEC 알파 0/255 계약 그대로. */

export const shape = {
  cap: (a, b, r, c) => ({ t: 'cap', a, b, r, c }),
  circ: (p, r, c) => ({ t: 'circ', p, r, c }),
  ell: (p, rx, ry, c) => ({ t: 'ell', p, rx, ry, c }),
  poly: (pts, c) => ({ t: 'poly', pts, c }),
};

function segDist(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = ax + t * dx - px, y = ay + t * dy - py;
  return Math.sqrt(x * x + y * y);
}
function inPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function inside(s, x, y) {
  switch (s.t) {
    case 'cap': return segDist(x, y, s.a, s.b) <= s.r;
    case 'circ': return (x - s.p[0]) ** 2 + (y - s.p[1]) ** 2 <= s.r * s.r;
    case 'ell': return ((x - s.p[0]) / s.rx) ** 2 + ((y - s.p[1]) / s.ry) ** 2 <= 1;
    case 'poly': return inPoly(x, y, s.pts);
    default: throw new Error('shape ' + s.t);
  }
}
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/* 한 프레임(논리 w×h rect)의 도형들을 배율 scale(HD = 2)로 칠해 out(RGBA, 폭 stride)의 (ox, oy)에 쓴다 */
export function rasterInto(out, stride, ox, oy, shapes, w, h, scale) {
  const W = Math.round(w * scale), H = Math.round(h * scale);
  const cols = shapes.map((s) => hex(s.c));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / scale, y = (j + 0.5) / scale;
    for (let k = shapes.length - 1; k >= 0; k--) {
      if (!inside(shapes[k], x, y)) continue;
      const o = ((oy + j) * stride + ox + i) * 4, c = cols[k];
      out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
      break;
    }
  }
}

const n = (v) => +v.toFixed(3);
/* SVG 조각(한 프레임): scale 배 좌표(HD px)로, 래스터와 같은 도형·같은 순서 */
export function svgShapes(shapes, scale) {
  return shapes.map((s) => {
    switch (s.t) {
      case 'cap': return `<line x1="${n(s.a[0] * scale)}" y1="${n(s.a[1] * scale)}" x2="${n(s.b[0] * scale)}" y2="${n(s.b[1] * scale)}" stroke="${s.c}" stroke-width="${n(2 * s.r * scale)}" stroke-linecap="round"/>`;
      case 'circ': return `<circle cx="${n(s.p[0] * scale)}" cy="${n(s.p[1] * scale)}" r="${n(s.r * scale)}" fill="${s.c}"/>`;
      case 'ell': return `<ellipse cx="${n(s.p[0] * scale)}" cy="${n(s.p[1] * scale)}" rx="${n(s.rx * scale)}" ry="${n(s.ry * scale)}" fill="${s.c}"/>`;
      case 'poly': return `<polygon points="${s.pts.map(([x, y]) => `${n(x * scale)},${n(y * scale)}`).join(' ')}" fill="${s.c}"/>`;
      default: throw new Error('shape ' + s.t);
    }
  }).join('');
}
