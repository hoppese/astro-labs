// imaging/mosaic.js: a look at a whole mosaic: every panel's picture laid on one canvas by its known place on the sky. No imports, no DOM, nothing about
// the simulator; meant to be copied unchanged into telescope-control. It is a PREVIEW at reduced size, not a stitcher: panels are placed by their
// coordinates alone, where they overlap their numbers are averaged, nothing evens out their backgrounds, and so seams may show.
//
// A picture: { data, w, h, bayer ('RGGB' or null), centre (J2000 unit vector of its middle), pa (deg, its top side), scale (arcsec per pixel) }.
// The canvas of color pictures is itself a color mosaic (RGGB: each pixel holds one color), so everything that shows, balances, stretches and
// saves a camera's raw frame does the same with it.
const D2R = Math.PI / 180, ASEC = 206264.806;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return a.map((x) => x / n); };
function axes(c, pa) {
  let e = [-c[1], c[0], 0]; const r = Math.hypot(e[0], e[1]); e = r > 1e-12 ? e.map((x) => x / r) : [0, 1, 0];
  const n = [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]], cp = Math.cos(pa * D2R), sp = Math.sin(pa * D2R);
  return { up: n.map((x, i) => x * cp + e[i] * sp), right: n.map((x, i) => x * sp - e[i] * cp) };
}

/** A canvas that holds all the pictures: { centre, pa, scale (arcsec/px), w, h, bayer }. pictures: { centre, pa, scale, w, h, bayer } (no data needed). */
export function mosaicCanvas(pictures, { pa = pictures[0].pa, maxSide = 2600, maxPixels = 4e6 } = {}) {
  const centre0 = unit([0, 1, 2].map((i) => pictures.reduce((s, p) => s + p.centre[i], 0))), ax = axes(centre0, pa); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pictures) {
    const a = axes(p.centre, p.pa), k = p.scale / ASEC;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = p.centre.map((c, m) => c + k * (i * p.w / 2 * a.right[m] + j * p.h / 2 * a.up[m])), d = dot(v, centre0), x = dot(v, ax.right) / d, y = dot(v, ax.up) / d; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const W = (x1 - x0) * ASEC, H = (y1 - y0) * ASEC, scale = Math.max(Math.min(...pictures.map((p) => p.scale)), Math.max(W, H) / maxSide, Math.sqrt(W * H / maxPixels)), even = (n) => 2 * Math.max(1, Math.ceil(n / 2));
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return { centre: unit(centre0.map((c, m) => c + mx * ax.right[m] + my * ax.up[m])), pa, scale, w: even(W / scale), h: even(H / scale), bayer: pictures[0].bayer ? 'RGGB' : null };
}

/** The colors of a picture as planes at half its size (one plane, full size, for a mono camera), averaged f x f: { planes: [{ data, w, h, ox, oy }], step }:
 *  sample (i, j) of a plane lies at picture pixel ((i + 0.5) step + ox, (j + 0.5) step + oy). */
export function planesOf({ data, w, h, bayer }, f = 1) {
  const c = bayer ? 2 : 1, W = Math.floor(w / (c * f)), H = Math.floor(h / (c * f)), sites = bayer ? ['R', 'G', 'B'].map((q) => [0, 1, 2, 3].filter((i) => bayer[i] === q)) : [[0]], planes = [];
  for (const S of sites) {
    const out = new Float32Array(W * H), n = f * f * S.length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) for (const s of S) v += data[(c * (y * f + j) + (s >> 1)) * w + c * (x * f + i) + (s & 1)]; out[y * W + x] = v / n; }
    const mid = (g) => (bayer ? S.reduce((a, s) => a + g(s), 0) / S.length - 0.5 : 0);
    planes.push({ data: out, w: W, h: H, ox: mid((s) => s & 1), oy: mid((s) => s >> 1) });
  }
  return { planes, step: c * f };
}

/** Lays pictures on the canvas `g` one after another: add(picture), then finish(empty) -> Float32Array (row 0 at the top; `empty` where no picture lies). */
export function createMosaic(g) {
  const sum = new Float32Array(g.w * g.h), weight = new Uint8Array(g.w * g.h), ag = axes(g.centre, g.pa), kg = g.scale / ASEC, CH = g.bayer ? [0, 1, 1, 2] : [0, 0, 0, 0];
  return {
    add(p) {
      const f = Math.max(1, Math.floor(g.scale / p.scale)), { planes, step } = planesOf(p, f), a = axes(p.centre, p.pa), kp = ASEC / p.scale;
      // canvas pixel (X, Y) -> picture pixel: a ratio of linear forms, one flat picture of the sky seen through another
      const o = [0, 1, 2].map((m) => g.centre[m] - kg * (g.w / 2 - 0.5) * ag.right[m] + kg * (g.h / 2 - 0.5) * ag.up[m]), dX = ag.right.map((x) => x * kg), dY = ag.up.map((x) => -x * kg), form = (v) => [dot(o, v), dot(dX, v), dot(dY, v)], D = form(p.centre), R = form(a.right), U = form(a.up);
      // the rows and columns it can touch
      let x0 = g.w, x1 = 0, y0 = g.h, y1 = 0; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = p.centre.map((c, m) => c + (i * p.w / 2 * a.right[m] + j * p.h / 2 * a.up[m]) / kp), d = dot(v, g.centre), x = g.w / 2 + dot(v, ag.right) / d / kg, y = g.h / 2 - dot(v, ag.up) / d / kg; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(g.w, Math.ceil(x1) + 1); y1 = Math.min(g.h, Math.ceil(y1) + 1);
      for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
        const d = D[0] + D[1] * X + D[2] * Y, px = p.w / 2 + kp * (R[0] + R[1] * X + R[2] * Y) / d, py = p.h / 2 - kp * (U[0] + U[1] * X + U[2] * Y) / d;
        if (px < 0 || py < 0 || px >= p.w || py >= p.h) continue;
        const q = planes[CH[(Y & 1) * 2 + (X & 1)]], u = Math.min(q.w - 1, Math.max(0, (px - q.ox) / step - 0.5)), v = Math.min(q.h - 1, Math.max(0, (py - q.oy) / step - 0.5)), i = Math.min(q.w - 2, Math.floor(u)), j = Math.min(q.h - 2, Math.floor(v)), tx = u - i, ty = v - j, n = j * q.w + i, k = Y * g.w + X;
        sum[k] += (q.data[n] * (1 - tx) + q.data[n + 1] * tx) * (1 - ty) + (q.data[n + q.w] * (1 - tx) + q.data[n + q.w + 1] * tx) * ty; weight[k]++;
      }
    },
    finish(empty = 0) { let covered = 0; for (let k = 0; k < sum.length; k++) if (weight[k]) { sum[k] /= weight[k]; covered++; } else sum[k] = empty; return { data: sum, covered: covered / sum.length }; },
  };
}
