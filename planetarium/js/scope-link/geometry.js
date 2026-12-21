// scope-link/geometry.js: the pure part of the telescope link (no page, no other modules; checked by tools/check-scope-link.mjs).
// Directions are J2000 unit vectors [x, y, z]; angles are degrees. A frame's place comes from the telescope server as its
// center and a CD matrix, in the server's convention (telescope-control server/wcs.js): pixels x to the right and y DOWN,
// pixel centers at whole numbers, [xi, eta] = cd . [x - (w-1)/2, y - (h-1)/2], xi toward east and eta toward north, degrees
// on the plane tangent at the center.
const D2R = Math.PI / 180, R2D = 180 / Math.PI;

export const vec = (raDeg, decDeg) => { const a = raDeg * D2R, d = decDeg * D2R; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
export const raDec = (v) => ({ raDeg: ((Math.atan2(v[1], v[0]) * R2D) % 360 + 360) % 360, decDeg: Math.atan2(v[2], Math.hypot(v[0], v[1])) * R2D });
/** Angle between two directions, degrees (good for tiny and for large angles). */
export function angle(a, b) {
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return Math.atan2(Math.hypot(...c), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * R2D;
}
/** The direction at (xi, eta) degrees (east, north) on the plane tangent at (raDeg, decDeg). */
export function fromPlane(raDeg, decDeg, xi, eta) {
  const c = vec(raDeg, decDeg), a = raDeg * D2R, d = decDeg * D2R, x = xi * D2R, y = eta * D2R;
  const e = [-Math.sin(a), Math.cos(a), 0], n = [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)];
  const v = [0, 1, 2].map((i) => c[i] + x * e[i] + y * n[i]), f = 1 / Math.hypot(...v);
  return v.map((q) => q * f);
}
/** The camera's field on the sky: corners top left, top right, bottom right, bottom left (as the frame is seen), and the middle
 *  of its top side. paDeg: position angle of the top side (north through east). mirrored: a view flipped left to right. */
export function fieldCorners({ raDeg, decDeg, wDeg, hDeg, paDeg = 0, mirrored = false }) {
  const a = Math.tan(wDeg / 2 * D2R) * R2D, b = Math.tan(hDeg / 2 * D2R) * R2D, p = paDeg * D2R, m = mirrored ? -1 : 1;
  // up = toward the position angle; right = toward west of it (east is left when north is up), unless mirrored
  const at = (r, u) => fromPlane(raDeg, decDeg, u * Math.sin(p) - m * r * Math.cos(p), u * Math.cos(p) + m * r * Math.sin(p));
  return { corners: [at(-a, b), at(a, b), at(a, -b), at(-a, -b)], top: at(0, b) };
}
/** Direction of frame pixel (x, y). */
export function pixelDirection(place, w, h, x, y) {
  const dx = x - (w - 1) / 2, dy = y - (h - 1) / 2, [[a, b], [c, d]] = place.cd;
  return fromPlane(place.raDeg, place.decDeg, a * dx + b * dy, c * dx + d * dy);
}
/** The corners (top left, top right, bottom right, bottom left) of a frame's small picture, whose pixels each average
 *  `factor` x `factor` frame pixels; a few frame pixels at the right and bottom may be left over. */
export function pictureCorners(frame) {
  const { width: w, height: h, display: d, place } = frame, x1 = d.width * d.factor - 0.5, y1 = d.height * d.factor - 0.5;
  return [[-0.5, -0.5], [x1, -0.5], [x1, y1], [-0.5, y1]].map(([x, y]) => pixelDirection(place, w, h, x, y));
}
/** The canvas transform [a, b, c, d, e, f] that puts a W x H picture's top left, top right and bottom left corners at three screen points. */
export function pictureTransform(tl, tr, bl, W, H) {
  return [(tr[0] - tl[0]) / W, (tr[1] - tl[1]) / W, (bl[0] - tl[0]) / H, (bl[1] - tl[1]) / H, tl[0], tl[1]];
}

/** Between two directions along the shortest arc, f from 0 to 1. */
export function between(a, b, f) {
  const w = angle(a, b) * D2R;
  if (w < 1e-9 || w > Math.PI - 1e-6) return (f < 0.5 ? a : b).slice();
  const s = Math.sin(w), p = Math.sin((1 - f) * w) / s, q = Math.sin(f * w) / s;
  return [0, 1, 2].map((i) => p * a[i] + q * b[i]);
}
/**
 * The mount's reported positions, about one a second, made into a smooth motion. at(t) is always between two positions the
 * mount really reported (the marker is drawn a little in the past, never ahead of the last report). Over a gap (lost
 * connection) nothing is made up: the last report holds until the next one.
 */
export class Track {
  constructor({ maxGapMs = 4000, keep = 12 } = {}) { this.list = []; this.maxGapMs = maxGapMs; this.keep = keep; }
  add(t, v) {
    const last = this.list[this.list.length - 1];
    if (last && t < last.t) this.list = []; // the server's clock went back: begin again
    else if (last && t === last.t) return false;
    this.list.push({ t, v }); if (this.list.length > this.keep) this.list.shift();
    return true;
  }
  last() { return this.list.length ? this.list[this.list.length - 1] : null; }
  at(t) {
    const L = this.list; if (!L.length) return null;
    if (t >= L[L.length - 1].t) return L[L.length - 1].v;
    for (let i = L.length - 2; i >= 0; i--) {
      if (t < L[i].t) continue;
      const a = L[i], b = L[i + 1];
      return b.t - a.t > this.maxGapMs ? a.v : between(a.v, b.v, (t - a.t) / (b.t - a.t));
    }
    return L[0].v;
  }
  /** Still on the way to the last report at time t? */
  moving(t) { const l = this.last(), p = l && this.at(t); return !!p && angle(p, l.v) > 1e-5; }
}
