// imaging/stack.js: many frames into one. Mean, median, or the mean without outliers (sigma clipping); lining frames up by their stars; and the
// numbers that say how good a picture is (mean and standard deviation in a box, signal to noise).
//
// SELF-CONTAINED: no DOM, no imports, plain ES module. The same file runs in a browser page, in a worker and in Node, and is meant to be copied
// UNCHANGED into telescope-control, beside imaging/calibrate.js. Tests: planetarium/tools/observe/stack.test.mjs (copy them with it).
//
// WHAT A FRAME IS HERE: a typed array (Uint16Array from a camera, Float32Array after calibration) of w x h numbers, top row first. A color camera's
// frame is its RAW MOSAIC, before debayering, and it stays a mosaic all the way: pixels are only ever combined with pixels of their own color.
// `step` says how far apart those are: 1 for a mono camera, 2 for a color one (a 2 x 2 Bayer cell). Calibrate first, then stack, then debayer.
// NaN means "no number here" (a place that a shifted frame does not reach) and is left out of every sum.
//
//   const stars = frames.map((f) => findStars(f, w, h, { step }));
//   const shifts = stars.map((s) => matchStars(stars[0], s) || { dx: 0, dy: 0 });
//   const { data } = combine(frames, { w, h, step, shifts, method: 'sigma' });
//
// MEMORY: combine() needs all its frames at once. For big frames, call it on strips (pass the same few rows of each); its result does not
// depend on how the picture is cut up, as long as `floor` is given (see below) and each strip has the extra rows its shifts reach into.

export const METHODS = {
  mean: { label: 'Mean' },
  median: { label: 'Median' },
  sigma: { label: 'Sigma clip' },      // the mean of the values within kappa sigma of the middle
};

/** The middle of the first n numbers of `a`, which it puts in order. */
function sortSmall(a, n) {
  if (n > 40) { a.subarray(0, n).sort(); return; }
  for (let i = 1; i < n; i++) { const v = a[i]; let j = i - 1; while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; } a[j + 1] = v; }
}
const middle = (a, n) => (n & 1 ? a[n >> 1] : (a[(n >> 1) - 1] + a[n >> 1]) / 2);

/** The mean of n sorted numbers without outliers: first those farther than kappa sigma from the median (sigma from the median distance, 1.4826 MAD),
 *  then, up to `rounds` times, those farther than kappa standard deviations from the mean of the ones left. sigma is never taken below `floor`:
 *  a few values can lie close together by chance. Returns the mean; keptOf.n is how many were kept. */
const keptOf = { n: 0 };
function clippedMean(a, n, kappa, rounds, floor, tmp) {
  if (n < 3) { let s = 0; for (let i = 0; i < n; i++) s += a[i]; keptOf.n = n; return s / n; }
  const m = middle(a, n);
  for (let i = 0; i < n; i++) tmp[i] = Math.abs(a[i] - m);
  sortSmall(tmp, n);
  let mid = m, sig = Math.max(floor, 1.4826 * middle(tmp, n)), lo = 0, hi = n;
  for (let k = 0; ; k++) {
    let l = lo, h = hi; const d = kappa * sig;
    while (l < h && a[l] < mid - d) l++; while (h > l && a[h - 1] > mid + d) h--;
    if (h - l < 1) break;
    const same = l === lo && h === hi; lo = l; hi = h;
    if (k > 0 && same || k >= rounds) break;
    let s = 0, q = 0; for (let i = lo; i < hi; i++) s += a[i]; const c = hi - lo; mid = s / c; for (let i = lo; i < hi; i++) q += (a[i] - mid) ** 2;
    sig = c > 2 ? Math.max(floor, Math.sqrt(q / (c - 1))) : sig;
  }
  let s = 0; for (let i = lo; i < hi; i++) s += a[i];
  keptOf.n = hi - lo; return s / (hi - lo);
}

/** The usual spread between frames at one pixel (standard deviation, robust): the median over about 2,000 pixels of their own spread. Give it to
 *  combine() as `floor`, so that sigma clipping does not throw out good numbers where a few happen to lie close together. */
export function typicalSpread(frames, { w, h, shifts = null, step = 1 } = {}) {
  const n = frames.length; if (n < 3) return 0;
  const N = w * h, jump = Math.max(1, Math.floor(N / 2000)) | 1, out = [], at = offsets(shifts, n, step, w);
  for (let i = 0; i < N; i += jump) {
    const x = i % w, y = (i - x) / w; let s = 0, q = 0, c = 0; const v = [];
    for (let k = 0; k < n; k++) { const o = at[k], X = x + o.ix, Y = y + o.iy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const z = frames[k][Y * w + X]; if (z === z) v.push(z); }
    v.sort((a, b) => a - b); c = v.length; if (c < 3) continue;
    if (c > 5) { v.pop(); v.shift(); }                           // one stray at each end does not count
    for (const z of v) s += z; for (const z of v) q += (z - s / v.length) ** 2;
    out.push(Math.sqrt(q / (v.length - 1)));
  }
  out.sort((a, b) => a - b); return out.length ? out[out.length >> 1] : 0;
}

/** Shifts as whole steps and what is left over. */
function offsets(shifts, n, step, w, subPixel = false) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const s = (shifts && shifts[k]) || { dx: 0, dy: 0 };
    if (!subPixel) { const ix = step * Math.round(s.dx / step), iy = step * Math.round(s.dy / step); out.push({ ix, iy, o: iy * w + ix, fx: 0, fy: 0 }); }
    else { const ix = step * Math.floor(s.dx / step), iy = step * Math.floor(s.dy / step); out.push({ ix, iy, o: iy * w + ix, fx: (s.dx - ix) / step, fy: (s.dy - iy) / step }); }
  }
  return out;
}

/**
 * Many frames into one. frames: typed arrays of w x h numbers, all the same size. Options:
 *   method   'mean' | 'median' | 'sigma'
 *   kappa    how many standard deviations from the middle a number may lie (sigma; default 3)
 *   floor    the least standard deviation to use for that (default: typicalSpread of these frames)
 *   shifts   [{dx, dy}], one per frame: where the picture has moved to in it. What the first frame has at (x, y), frame k has at (x + dx, y + dy)
 *   step     1 mono, 2 color mosaic (see the top)
 *   subPixel false: shifts are rounded to whole steps, so every number used is one the camera wrote (the noise stays what it was).
 *            true: straight-line interpolation between the four nearest pixels of the same color (sharper stars, but the averaging in it
 *            also smooths the noise, so a standard deviation measured afterwards says less than it seems to)
 *   rows     [y0, y1): only these rows of the result (a strip with extra rows round it, see MEMORY at the top)
 * Returns { data: Float32Array (rows y0 to y1), rejected: numbers left out as outliers, used: numbers there were }.
 */
export function combine(frames, { w, h, method = 'mean', kappa = 3, floor = null, shifts = null, step = 1, subPixel = false, rows = null } = {}) {
  const n = frames.length, [y0, y1] = rows || [0, h], out = new Float32Array(w * (y1 - y0)), at = offsets(shifts, n, step, w, subPixel), moved = at.some((s) => s.ix || s.iy || s.fx || s.fy);
  const a = new Float32Array(n), tmp = new Float32Array(n);
  let rejected = 0, used = 0;
  if (method === 'sigma' && floor === null) floor = typicalSpread(frames, { w, h, shifts, step });
  if (method === 'mean' && !moved) {                             // the plain case, a frame at a time
    const N = out.length, o = y0 * w, sum = new Float64Array(N); let gaps = null;
    for (const f of frames) for (let i = 0; i < N; i++) { const v = f[o + i]; if (v === v) sum[i] += v; else { gaps = gaps || new Uint16Array(N); gaps[i]++; } }
    for (let i = 0; i < N; i++) { const c = gaps ? n - gaps[i] : n; out[i] = c ? sum[i] / c : NaN; used += c; }
    return { data: out, rejected, used };
  }
  for (let y = y0, i = 0; y < y1; y++) for (let x = 0; x < w; x++, i++) {
    const p = y * w + x; let c = 0;
    if (!moved) for (let k = 0; k < n; k++) { const v = frames[k][p]; if (v === v) a[c++] = v; }
    else for (let k = 0; k < n; k++) {
      const s = at[k], X = x + s.ix, Y = y + s.iy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const f = frames[k]; let v = f[p + s.o];
      if (s.fx || s.fy) {
        if (X + step >= w || Y + step >= h) continue;
        const q = p + s.o, d = step * w; v = (v * (1 - s.fx) + f[q + step] * s.fx) * (1 - s.fy) + (f[q + d] * (1 - s.fx) + f[q + d + step] * s.fx) * s.fy;
      }
      if (v === v) a[c++] = v;
    }
    used += c;
    if (!c) { out[i] = NaN; continue; }
    if (method === 'mean') { let s = 0; for (let k = 0; k < c; k++) s += a[k]; out[i] = s / c; continue; }
    sortSmall(a, c);
    if (method === 'median') out[i] = middle(a, c);
    else { out[i] = clippedMean(a, c, kappa, 3, floor, tmp); rejected += c - keptOf.n; }
  }
  return { data: out, rejected, used };
}

// ---------------------------------------------------------------- lining frames up by their stars

/** The brightest stars of a frame: [{x, y, flux}], places in pixels (the middle of the first pixel is 0, 0), brightest first. A color mosaic is
 *  looked at as its 2 x 2 cells. A bright spot counts only if its light spreads to its neighbors (a hot pixel's does not) and falls off on every side (a
 *  satellite's trail does not). Wide stars (poor seeing, small pixels) are looked for again with the picture shrunk 2 and 4 times. */
export function findStars(data, w, h, { step = 1, max = 60, sigmas = 8 } = {}) {
  let best = [];
  for (const k of [1, 2, 4]) { const f = starsIn(data, w, h, k * step, max, sigmas); if (f.length > best.length) best = f; if (best.length >= 5) break; }
  return best;
}
function starsIn(data, w, h, step, max, sigmas) {
  let W = w, H = h, im = data;
  if (step > 1) {
    W = Math.floor(w / step); H = Math.floor(h / step); im = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) s += data[(y * step + j) * w + x * step + i]; im[y * W + x] = s; }
  }
  const jump = Math.max(1, Math.floor(W * H / 20011)), v = []; for (let i = 0; i < W * H; i += jump) if (im[i] === im[i]) v.push(im[i]);
  if (v.length < 20) return [];
  v.sort((a, b) => a - b); const bg = v[v.length >> 1], sig = Math.max(1e-6, 1.4826 * v.map((z) => Math.abs(z - bg)).sort((a, b) => a - b)[v.length >> 1]), R = 3, found = [];
  for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) {
    const p = y * W + x, c = im[p]; if (!(c > bg + sigmas * sig)) continue;
    let peak = true, near = 0;
    for (let j = -2; j <= 2 && peak; j++) for (let i = -2; i <= 2; i++) { const z = im[p + j * W + i]; if (z > c || (z === c && (j < 0 || (j === 0 && i < 0)))) { peak = false; break; } if ((i || j) && i > -2 && i < 2 && j > -2 && j < 2) near += z; }
    if (!peak) continue;
    // against the edge of a 7 x 7 box round it (its middle value: the background there, which may be a galaxy)
    const edge = []; for (let k = -R; k < R; k++) edge.push(im[p - R * W + k], im[p + R * W - k], im[p + k * W + R], im[p - k * W - R]);
    edge.sort((a, b) => a - b); const lo = edge[edge.length >> 1], tall = c - lo; let s = 0, sx = 0, sy = 0;
    if (tall < sigmas * sig || near - 8 * lo < 0.5 * tall || edge[edge.length - 2] - lo > 0.6 * tall) continue;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const z = im[p + j * W + i] - lo; if (z > 0) { s += z; sx += z * i; sy += z * j; } }
    if (s > 0) found.push({ x: (x + sx / s) * step + (step - 1) / 2, y: (y + sy / s) * step + (step - 1) / 2, flux: s });
  }
  return found.sort((a, b) => b.flux - a.flux).slice(0, max);
}

/** How far the stars of `stars` have moved from those of `ref`: { dx, dy, matched }, or null when too few agree. Every pair of stars votes for
 *  the shift that would put one on the other (up to `reach` pixels); the shift with the most votes wins and is averaged over the stars that agree. No rotation. */
export function matchStars(ref, stars, { reach = 40, within = 2.5, least = 3 } = {}) {
  const votes = [];
  for (const a of ref) for (const b of stars) { const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) <= reach && Math.abs(dy) <= reach) votes.push([dx, dy]); }
  let best = null, most = 0;
  for (const [x, y] of votes) { let c = 0; for (const [u, v] of votes) if (Math.abs(u - x) < within && Math.abs(v - y) < within) c++; if (c > most) { most = c; best = [x, y]; } }
  if (!best || most < Math.min(least, ref.length, stars.length)) return null;
  let [x, y] = best;
  for (let k = 0; k < 3; k++) {                                  // the median of the ones near it
    const near = votes.filter(([u, v]) => Math.abs(u - x) < within && Math.abs(v - y) < within); if (!near.length) break;
    const xs = near.map((p) => p[0]).sort((a, b) => a - b), ys = near.map((p) => p[1]).sort((a, b) => a - b); x = middle(xs, xs.length); y = middle(ys, ys.length);
  }
  return { dx: x, dy: y, matched: most };
}

// ---------------------------------------------------------------- measuring

/** Mean and standard deviation of the numbers in a box { x, y, w, h } (pixels), color by color: [{ channel, n, mean, sd }], one entry for a mono
 *  frame (channel null). bayer: the mosaic's pattern, such as 'RGGB' (the top-left 2 x 2 pixels, row by row). */
export function boxStats(data, w, h, box, bayer = null) {
  const x0 = Math.max(0, Math.floor(box.x)), y0 = Math.max(0, Math.floor(box.y)), x1 = Math.min(w, Math.floor(box.x + box.w)), y1 = Math.min(h, Math.floor(box.y + box.h));
  const chans = bayer ? ['R', 'G', 'B'] : [null], which = bayer ? [...bayer].map((c) => 'RGB'.indexOf(c)) : [0, 0, 0, 0], n = [0, 0, 0], s = [0, 0, 0], q = [0, 0, 0], base = data[Math.max(0, y0 * w + x0)] || 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = data[y * w + x] - base; if (v !== v) continue; const c = which[(y & 1) * 2 + (x & 1)]; n[c]++; s[c] += v; q[c] += v * v; }
  return chans.map((channel, c) => ({ channel, n: n[c], mean: n[c] ? base + s[c] / n[c] : NaN, sd: n[c] > 1 ? Math.sqrt(Math.max(0, q[c] - s[c] * s[c] / n[c]) / (n[c] - 1)) : NaN }));
}
/** The signal of an object (its mean above the background's), the noise (the background's standard deviation), and their ratio, per pixel. */
export const signalToNoise = (object, background) => { const signal = object.mean - background.mean, noise = background.sd; return { signal, noise, snr: signal / noise }; };
