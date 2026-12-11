// Image layout for scene layers (DIP-09 §4 scene column): crop → fit → focalPoint. Pure; the DOM
// player draws with the result. Sizes are css px; cropRect is image px; focalPoint is normalized.
export type Fit = "contain" | "cover" | "stretch" | "native";
export type Rect = Readonly<{ x: number; y: number; w: number; h: number }>;
export type Layout = Readonly<{ src: Rect; dst: Rect }>;

/**
 * Where to draw the (cropped) image inside a box.
 * - contain: whole crop visible, letterboxed, centred
 * - cover: box filled; the overflow is cut so the focal point stays as central as the image allows
 * - stretch: crop scaled to the box exactly
 * - native: 1 image px = 1 css px, focal point placed at the box centre
 * fit null → cover for backgrounds/CG (DIP-09 §3: CG is full screen).
 */
export function layoutImage(
  imgW: number, imgH: number, boxW: number, boxH: number,
  fit: Fit | null, crop: readonly [number, number, number, number] | null, focal: readonly [number, number] | null,
): Layout {
  const src: Rect = crop ? { x: crop[0], y: crop[1], w: crop[2], h: crop[3] } : { x: 0, y: 0, w: imgW, h: imgH };
  const f = fit ?? "cover";
  const [fx, fy] = focal ?? [0.5, 0.5];
  if (f === "stretch") return { src, dst: { x: 0, y: 0, w: boxW, h: boxH } };
  const scale = f === "native" ? 1 : f === "contain" ? Math.min(boxW / src.w, boxH / src.h) : Math.max(boxW / src.w, boxH / src.h);
  const w = src.w * scale, h = src.h * scale;
  // place so the focal point sits at the box centre, then clamp so no gap opens on a covered side
  const place = (size: number, box: number, focalFrac: number): number => {
    if (size <= box) return (box - size) / 2;                  // smaller than the box: centre (letterbox)
    const want = box / 2 - focalFrac * size;
    return Math.min(0, Math.max(box - size, want));
  };
  return { src, dst: { x: place(w, boxW, fx), y: place(h, boxH, fy), w, h } };
}

/** Screen rect of a normalized image area after layout (for textSafeArea placement). */
export function mapNormRect(l: Layout, area: readonly [number, number, number, number]): Rect {
  return {
    x: l.dst.x + area[0] * l.dst.w, y: l.dst.y + area[1] * l.dst.h,
    w: area[2] * l.dst.w, h: area[3] * l.dst.h,
  };
}
