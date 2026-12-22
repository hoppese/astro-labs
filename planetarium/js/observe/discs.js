// observe/discs.js: the planets' and the Moon's discs in a simulated frame. Pure: no imports; model.js (the light, the sensor), the worker
// and tools/check-observe.mjs use it. Where each body is, how it is turned and lit comes ready-made from the planetarium's own
// ephemeris (observe/bodies.js, on the page). The surface maps are the ones the planetarium already ships (data/bodies/: sources and
// terms in js/bodydata.js and NOTES.md), read at their small size.
//
// A disc is made in three steps:
//  1. Its picture: every sample of a grid (finer than the seeing) is a point on the flattened globe, in the body's own axes: map color x the
//     way the surface scatters sunlight (Lommel-Seeliger for bare rock, Minnaert for clouds, which darkens the limb), zero on the night side;
//     Saturn's rings with their measured brightness and optical depth, the globe's shadow on them and theirs on the globe; moons in front of
//     the planet and their shadows.
//  2. Its light: the whole picture is scaled so that it adds up, in each channel, to exactly the electrons model.js predicts from the planet's
//     magnitude and color. So surface brightness is not set by hand anywhere: it is magnitude spread over the disc.
//  3. Its blur: the stars' own profile. The core of the Moffat profile as a sum of four Gaussians (GAUSS4: within 2 % out to 3 times its width),
//     the faint halo as the same 1/r^3 wings the stars have, summed over the disc.

/** A Moffat profile of beta 4.765 and alpha 1 as Gaussians [share of the light, sigma] (fitted for this file; largest error 2 % for r < 3 alpha). */
export const GAUSS4 = [[0.55211, 0.30944], [0.40054, 0.4902], [0.04539, 0.7756], [0.00197, 1.30781]];
/** Saturn's rings, in km from its center: C, B, the Cassini division, A. Used when the ring picture cannot be read (and by the checks):
 *  [outer edge, brightness beside the globe's (linear), optical depth]. */
const RING_KM = [74500, 137000], RING_PLAIN = [[74658, 0, 0], [92000, 0.08, 0.1], [117580, 0.62, 1.8], [122170, 0.05, 0.12], [136775, 0.36, 0.55]];
const SATURN_KM = 60268;
// The ring picture (data/bodies/rings.png) and the globe's map were exposed separately. These factors (red, green, blue) set the lit rings beside the
// globe: the brightest part of the B ring comes to about 0.8 of the middle of the globe, and to its color. ASSUMED (by eye).
const RING_GAIN = [0.84, 1, 1.08];

/** Map numbers (0 to 255) to light. 2.2 is a screen picture's usual power; the maps of the Moon and Jupiter were published with more contrast than the
 *  bodies have, so they get a smaller one (bodies.js). */
const TABLES = new Map();
const table = (g) => { let t = TABLES.get(g); if (!t) TABLES.set(g, t = Float32Array.from({ length: 256 }, (_, k) => Math.pow(k / 255, g))); return t; };
const LIN = table(2.2);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const step = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the maps
const MAPS = new Map();
/** A picture of data/bodies/ as {w, h, d: RGBA bytes}, or null when it cannot be read (the disc is then drawn plain). */
export function loadMap(file) {
  let p = MAPS.get(file);
  if (!p) {
    p = (async () => {
      const r = await fetch(new URL('../../data/bodies/' + file, import.meta.url));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = im.width, h = im.height;
      const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
      const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(im, 0, 0); im.close();
      return { w, h, d: ctx.getImageData(0, 0, w, h).data };
    })().catch((e) => { MAPS.delete(file); console.warn('body picture', file, e.message); return null; });
    MAPS.set(file, p);
  }
  return p;
}
/** Read the maps the bodies of a frame need (kept for later frames). */
export async function loadMaps(bodies) {
  await Promise.all((bodies || []).map(async (b) => { [b.tex, b.reliefTex, b.ringTex] = await Promise.all([b.map, b.relief, b.rings ? 'rings.png' : null].map((f) => (f ? loadMap(f) : null))); }));
}

/** Straight-line sampling of a map (u wraps round, v from the north pole down); through table t (or as it is) into out. */
function texel(m, u, v, t, out) {
  let x = (u - Math.floor(u)) * m.w - 0.5, y = v * m.h - 0.5;
  if (x < 0) x += m.w; y = y < 0 ? 0 : y > m.h - 1 ? m.h - 1 : y;
  const i = Math.floor(x) % m.w, j = Math.floor(y), i1 = (i + 1) % m.w, j1 = Math.min(m.h - 1, j + 1), fx = x - Math.floor(x), fy = y - j, d = m.d;
  const a = 4 * (j * m.w + i), b = 4 * (j * m.w + i1), c = 4 * (j1 * m.w + i), e = 4 * (j1 * m.w + i1), wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, we = fx * fy;
  for (let k = 0; k < 3; k++) out[k] = t ? wa * t[d[a + k]] + wb * t[d[b + k]] + wc * t[d[c + k]] + we * t[d[e + k]] : wa * d[a + k] + wb * d[b + k] + wc * d[c + k] + we * d[e + k];
}

// ---------------------------------------------------------------- one point of a body's picture
/** The painter of a body: paint(sx, sy, w, out) puts the light (linear r, g, b, in arbitrary units) at the point sx to the camera's right
 *  and sy up from the body's middle (in equatorial radii) into out; w: the width of a sample there. right, up: the camera's axes (J2000). */
export function painter(b, right, up) {
  const V0 = unit(b.vec0).map((x) => -x);                                  // toward us
  const r0 = dot(right, V0), Rj = unit(right.map((x, i) => x - r0 * V0[i]));
  let Uj = [V0[1] * Rj[2] - V0[2] * Rj[1], V0[2] * Rj[0] - V0[0] * Rj[2], V0[0] * Rj[1] - V0[1] * Rj[0]];
  if (dot(Uj, up) < 0) Uj = Uj.map((x) => -x);
  const body = (v) => [dot(v, b.ax.x), dot(v, b.ax.y), dot(v, b.ax.z)];
  const R = body(Rj), U = body(Uj), V = body(V0), S = body(unit(b.sun));
  const [ax, ay, az] = b.ratio, M = [1 / (ax * ax), 1 / (ay * ay), 1 / (az * az)];
  const mdot = (p, q) => p[0] * q[0] * M[0] + p[1] * q[1] * M[1] + p[2] * q[2] * M[2];
  const a = mdot(V, V), RV = mdot(R, V), UV = mdot(U, V), qxx = mdot(R, R) - RV * RV / a, qxy = 2 * (mdot(R, U) - RV * UV / a), qyy = mdot(U, U) - UV * UV / a;
  const col = [1, 1, 1], nm = [0, 0, 0], ring = [0, 0, 0];
  const tau = (r) => {
    const km = r * SATURN_KM;
    if (km < RING_KM[0] || km > RING_KM[1]) return 0;
    if (b.ringTex) { const m = b.ringTex, i = Math.min(m.w - 1, Math.max(0, Math.floor((km - 74000) / 63000 * m.w))), t = m.d[4 * ((m.h * 3 / 4 | 0) * m.w + i)] / 255; return t * t * 3.5; }
    return (RING_PLAIN.find((z) => km <= z[0]) || [0, 0, 0])[2];
  };
  const ringLight = (r, lit, out) => {
    const km = r * SATURN_KM;
    if (b.ringTex) { const m = b.ringTex, i = Math.min(m.w - 1, Math.max(0, Math.floor((km - 74000) / 63000 * m.w))), o = 4 * ((lit ? 0 : m.h / 4 | 0) * m.w + i); for (let k = 0; k < 3; k++) out[k] = LIN[m.d[o + k]] * RING_GAIN[k]; }
    else out[0] = out[1] = out[2] = (RING_PLAIN.find((z) => km <= z[0]) || [0, 0, 0])[1];
  };
  const shadow = (P, w) => {                                               // moons' shadows: umbra and penumbra
    let L = 1;
    for (const m of b.shadows || []) {
      const d = [m[0] - P[0], m[1] - P[1], m[2] - P[2]], h = dot(d, S); if (h < 0) continue;
      const r = Math.hypot(d[0] - h * S[0], d[1] - h * S[1], d[2] - h * S[2]), k = h * b.alphaSun, dep = Math.min(1, m[3] * m[3] / Math.max(k * k, 1e-12));
      L *= 1 - dep * (1 - step(-1, 1, (r - Math.max(m[3], k)) / Math.max(Math.min(m[3], k), w)));
    }
    return L;
  };
  const tab = table(b.gamma || 2.2), cosE = Math.max(Math.abs(S[2]), 0.02), cosV = Math.max(Math.abs(V[2]), 0.02), litFace = V[2] * S[2] > 0;
  return (sx, sy, w, out) => {
    out[0] = out[1] = out[2] = 0;
    const e = qxx * sx * sx + qxy * sx * sy + qyy * sy * sy, gx = 2 * qxx * sx + qxy * sy, gy = 2 * qyy * sy + qxy * sx;
    const cov = clamp01((1 - e) / Math.max(Math.hypot(gx, gy), 1e-6) / w + 0.5);
    let zg = -1e9;
    if (cov > 0) {
      const f = e > 0.9995 ? Math.sqrt(0.9995 / e) : 1, x = sx * f, y = sy * f;
      const p = [x * R[0] + y * U[0], x * R[1] + y * U[1], x * R[2] + y * U[2]], bb = mdot(p, V), cc = mdot(p, p) - 1, t = (-bb + Math.sqrt(Math.max(bb * bb - a * cc, 0))) / a;
      const P = [p[0] + t * V[0], p[1] + t * V[1], p[2] + t * V[2]], n = unit([P[0] * M[0], P[1] * M[1], P[2] * M[2]]);
      zg = t;
      let mu = Math.max(dot(n, V), 0.001), mu0 = dot(n, S);
      const tw = Math.max(1.5 * w / Math.max(mu, 0.15), 0.004);
      if (mu0 > -tw) {
        col[0] = col[1] = col[2] = 0.5;
        const lat = b.graphic ? Math.asin(Math.max(-1, Math.min(1, n[2]))) : Math.atan2(P[2], Math.hypot(P[0], P[1])), u = Math.atan2(P[1], P[0]) / (2 * Math.PI) + 0.5 + (b.lonOff || 0), v = 0.5 - lat / Math.PI;
        if (b.tex) texel(b.tex, u, v, tab, col);
        if (b.reliefTex) {                                                 // the slopes of the ground (Moon): they show along the terminator
          texel(b.reliefTex, u, v, null, nm);
          const g = (q) => { const z = q / 127.5 - 1; return Math.sign(z) * z * z * 0.3; }, se = g(nm[0]), sn = g(nm[1]);
          const E = unit([-P[1], P[0], 0]), N = [n[1] * E[2] - n[2] * E[1], n[2] * E[0] - n[0] * E[2], n[0] * E[1] - n[1] * E[0]];
          const n2 = unit([n[0] - se * E[0] - sn * N[0], n[1] - se * E[1] - sn * N[1], n[2] - se * E[2] - sn * N[2]]), m2 = dot(n2, S);
          mu0 = mu0 > 0.12 ? m2 : mu0 + (m2 - mu0) * step(-0.05, 0.06, mu0);
          mu = Math.max(0.4 * mu + 0.6 * dot(n2, V), 0.02);
        }
        const m = Math.max(mu0, 0);
        let L = b.light === 'gas' ? Math.pow(m, 0.94) * Math.pow(mu, -0.06) : b.light === 'mars' ? 0.45 * 2 * m / (m + mu) + 0.55 * m : 2 * m / (m + mu);
        L = Math.min(L * step(-tw, tw, mu0), 1.7);
        if (L > 0 && b.shadows) L *= shadow(P, w);
        if (L > 0 && b.rings && Math.abs(S[2]) > 1e-4) {                   // the rings' shadow on the globe
          const t2 = -P[2] / S[2];
          if (t2 > 0) { const rr = Math.hypot(P[0] + t2 * S[0], P[1] + t2 * S[1]); let T = 0; for (let i = 0; i < 5; i++) T += Math.exp(-tau(rr + w * (i / 5 - 0.4)) / cosE); L *= T / 5; }
        }
        for (let k = 0; k < 3; k++) out[k] = col[k] * L * cov;
      }
    }
    if (b.rings && Math.abs(V[2]) > 2e-4) {
      const p = [sx * R[0] + sy * U[0], sx * R[1] + sy * U[1], sx * R[2] + sy * U[2]], zr = -p[2] / V[2], P = [p[0] + zr * V[0], p[1] + zr * V[1], 0], r = Math.hypot(P[0], P[1]);
      if (r > 1.2 && r < 2.3) {
        // averaged over the sample's width across the ring plane (wide where the rings are foreshortened)
        const wr = w * Math.min(1 / cosV, 6) * 0.8; let al = 0, c0 = 0, c1 = 0, c2 = 0; const N = 5;
        for (let i = 0; i < N; i++) { const rr = r + wr * ((i + 0.5) / N - 0.5); al += 1 - Math.exp(-tau(rr) / cosV); ringLight(rr, litFace, ring); c0 += ring[0]; c1 += ring[1]; c2 += ring[2]; }
        al /= N;
        let sh = Math.min(1, Math.abs(S[2]) * 30) / N * (litFace ? 1 : 0.35);
        const a2 = mdot(S, S), b2 = mdot(P, S), c = mdot(P, P) - 1;
        if (b2 < 0) sh *= step(-0.02, 0.02, c - b2 * b2 / a2);             // the globe's shadow on the rings
        if (b.shadows) sh *= shadow(P, w);
        // in front of the globe, or behind it (hidden where the globe covers)
        const under = zr > zg ? 1 - al : 1, over = zr > zg ? 1 : 1 - cov;
        out[0] = out[0] * under + c0 * sh * over; out[1] = out[1] * under + c1 * sh * over; out[2] = out[2] * under + c2 * sh * over;
      }
    }
  };
}

/** How far a body's picture reaches from its middle, in equatorial radii. */
export const reachOf = (b) => (b.rings ? RING_KM[1] / SATURN_KM : 1) + 0.01;
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

/**
 * Add the bodies' light to a frame's electrons e (W x H, unbinned, each pixel in its own color). bodies: observe/bodies.js, each with
 * F = [electrons in the red, green, blue pixels] (its whole light, as a star's). ctx: {W, H, k (pixels per radian), right, up, project0, project1
 * (unit vector -> pixel at the start and the end of the exposure), fw (the seeing's FWHM, pixels), alpha (Moffat, pixels), pattern, channel(pattern, x, y),
 * blur(a, w, h, sigma), halo: null | {frac, alpha}}. Returns what was drawn: [{id, x, y, r (pixels), touches (the disc is on the frame)}].
 */
export function addDiscs(e, bodies, ctx) {
  const { W, H, k, fw, alpha, pattern } = ctx, nch = pattern ? 3 : 1, done = [], px = [0, 0, 0];
  for (const b of bodies) {
    const p = ctx.project0(b.vec0, [0, 0]), q = ctx.project1(b.vec1 || b.vec0, [0, 0]);
    if (!p || !q || b.id === 'Sun') continue;                              // (the Sun is never drawn: nothing may point there)
    const r = b.angR * k, reach = reachOf(b) * r, paint = painter(b, ctx.right, ctx.up), pick = (c, ch) => (nch === 3 ? c[ch] : lum(c));
    // the whole body on a coarse grid: how much its picture adds up to, and where its light lies (for the halo)
    const n = 384, w = 2 * reach / n, cells = Math.max(1, Math.min(16, Math.ceil(2 * reach / (ctx.halo ? ctx.halo.alpha : 10)))), src = new Float64Array(cells * cells * 6), sum = [0, 0, 0];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -reach + (i + 0.5) * w, y = -reach + (j + 0.5) * w;
      paint(x / r, -y / r, w / r, px);
      const l = px[0] + px[1] + px[2]; if (!(l > 0)) continue;
      const o = 6 * (Math.floor(j * cells / n) * cells + Math.floor(i * cells / n));
      for (let c = 0; c < nch; c++) { const v = pick(px, c) * w * w; sum[c] += v; src[o + c] += v; }
      src[o + 3] += l * x; src[o + 4] += l * y; src[o + 5] += l;
    }
    const touches = Math.max(p[0], q[0]) > -reach && Math.min(p[0], q[0]) < W + reach && Math.max(p[1], q[1]) > -reach && Math.min(p[1], q[1]) < H + reach;
    done.push({ id: b.id, x: p[0], y: p[1], r, touches });
    if (!(sum[0] > 0)) continue;
    const K = [0, 1, 2].map((c) => b.F[c] / sum[nch === 3 ? c : 0]);        // electrons per unit of picture, per pixel of area

    // --- the halo: the stars' 1/r^3 wings, softened to the size of a patch of the disc (what the softening takes off stays in the core)
    let core = 1;
    if (ctx.halo) {
      let soft = Math.max(ctx.halo.alpha, 2 * reach / cells);
      const list = []; for (let o = 0; o < src.length; o += 6) if (src[o + 5] > 0) list.push(o);
      let g = Math.max(1, soft / 4); const cost = (W / g) * (H / g) * list.length; if (cost > 6e7) { g *= Math.sqrt(cost / 6e7); soft = Math.max(soft, 4 * g); }
      const A = ctx.halo.frac * ctx.halo.alpha / (2 * Math.PI), Fmax = Math.max(...b.F);
      core = 1 - ctx.halo.frac * ctx.halo.alpha / soft;
      const ddx = p[0] < 0 ? -p[0] : p[0] > W ? p[0] - W : 0, ddy = p[1] < 0 ? -p[1] : p[1] > H ? p[1] - H : 0, dd = Math.max(0, Math.hypot(ddx, ddy) - reach);
      if (Fmax * A * Math.pow(soft * soft + dd * dd, -1.5) > 0.05) {
        const nx = Math.ceil(W / g) + 2, ny = Math.ceil(H / g) + 2, cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, hal = [];
        for (let c = 0; c < nch; c++) hal.push(new Float32Array(nx * ny));
        for (const o of list) {
          const x0 = cx + src[o + 3] / src[o + 5], y0 = cy + src[o + 4] / src[o + 5], f = [0, 1, 2].map((c) => A * src[o + c] * K[c]), s2 = soft * soft;
          for (let j = 0; j < ny; j++) { const dy = j * g - y0, d2 = dy * dy + s2; for (let i = 0; i < nx; i++) { const dx = i * g - x0, t = d2 + dx * dx, v = 1 / (t * Math.sqrt(t)), m = j * nx + i; for (let c = 0; c < nch; c++) hal[c][m] += f[c] * v; } }
        }
        for (let y = 0; y < H; y++) {
          const fy = (y + 0.5) / g, j = Math.floor(fy), ty = fy - j;
          for (let x = 0; x < W; x++) { const fx = (x + 0.5) / g, i = Math.floor(fx), tx = fx - i, h = hal[pattern ? ctx.channel(pattern, x, y) : 0], o = j * nx + i; e[y * W + x] += (h[o] * (1 - tx) + h[o + 1] * tx) * (1 - ty) + (h[o + nx] * (1 - tx) + h[o + nx + 1] * tx) * ty; }
        }
      }
    }

    // --- the picture itself, where it (blurred, and along its path) can reach the frame; coordinates in pixels from the body's middle, y down
    // at the start of the exposure. With a path (it moves against the stars; with tracking off it slides by) the grid holds the whole trail.
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), levels = len < 0.25 * fw ? 0 : Math.max(1, Math.ceil(Math.log2(len / (0.4 * fw)))), pad = 5 * fw + 2;
    const side = (d, at, size) => [Math.max(-reach - pad + Math.min(0, d), -pad - at + Math.min(0, -d)), Math.min(reach + pad + Math.max(0, d), size + pad - at + Math.max(0, -d))];
    const [x0, x1] = side(dx, p[0], W), [y0, y1] = side(dy, p[1], H);
    if (x0 >= x1 || y0 >= y1) continue;
    const h = Math.max(Math.min(fw / 3, r / 12), Math.sqrt((x1 - x0) * (y1 - y0) / 4e6)), nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1;
    const img = []; for (let c = 0; c < nch; c++) img.push(new Float32Array(nx * ny));
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * h; if (Math.abs(y) > reach + h) continue;
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * h; if (Math.abs(x) > reach + h) continue;
        paint(x / r, -y / r, h / r, px);
        for (let c = 0; c < nch; c++) img[c][j * nx + i] = pick(px, c) * K[c];
      }
    }
    // moons in front of the disc: they cover it, and shine with their own light
    for (const m of b.front || []) {
      const mx = m.right * k, my = -m.up * k, mr = Math.max(m.angR * k, 0.3), area = Math.PI * mr * mr, i0 = Math.max(0, Math.floor((mx - mr - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((mx + mr - x0) / h)), j0 = Math.max(0, Math.floor((my - mr - y0) / h)), j1 = Math.min(ny - 1, Math.ceil((my + mr - y0) / h));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        let s = 0; for (let v = 0; v < 6; v++) for (let u = 0; u < 6; u++) if (Math.hypot(x0 + (i + (u + 0.5) / 6 - 0.5) * h - mx, y0 + (j + (v + 0.5) / 6 - 0.5) * h - my) < mr) s++;
        s /= 36; for (let c = 0; c < nch; c++) { const o = j * nx + i; img[c][o] = img[c][o] * (1 - s) + s * m.F[c] / area; }
      }
    }
    // the blur: four Gaussians, less what the grid's own sampling already spreads (1/6 + 1/12 of a step squared)
    for (let c = 0; c < nch; c++) {
      const all = new Float32Array(nx * ny);
      for (const [share, s] of GAUSS4) { const a = img[c].slice(); ctx.blur(a, nx, ny, Math.sqrt(Math.max(0, (s * alpha / h) ** 2 - 0.25))); const f = share * core; for (let i = 0; i < a.length; i++) all[i] += f * a[i]; }
      img[c] = all;
    }
    // the trail: 2^levels copies of the picture evenly along the path, averaged, by doubling (each pass averages the picture with itself moved on)
    for (let c = 0; c < nch && levels; c++) for (let l = 0; l < levels; l++) {
      const a = img[c], sx = Math.round(dx * 2 ** (l - levels) / h), sy = Math.round(dy * 2 ** (l - levels) / h), out = new Float32Array(nx * ny);
      for (let j = 0; j < ny; j++) { const v = j - sy, row = v >= 0 && v < ny; for (let i = 0; i < nx; i++) { const u = i - sx; out[j * nx + i] = 0.5 * (a[j * nx + i] + (row && u >= 0 && u < nx ? a[v * nx + u] : 0)); } }
      img[c] = out;
    }
    const ox = p[0] + (levels ? dx / 2 ** (levels + 1) : dx / 2), oy = p[1] + (levels ? dy / 2 ** (levels + 1) : dy / 2);
    const X0 = Math.max(0, Math.floor(ox + x0)), X1 = Math.min(W - 1, Math.ceil(ox + x1)), Y0 = Math.max(0, Math.floor(oy + y0)), Y1 = Math.min(H - 1, Math.ceil(oy + y1));
    for (let Y = Y0; Y <= Y1; Y++) {
      const gy = (Y + 0.5 - oy - y0) / h; if (gy < 0 || gy >= ny - 1) continue;
      const j = Math.floor(gy), ty = gy - j;
      for (let X = X0; X <= X1; X++) {
        const gx = (X + 0.5 - ox - x0) / h; if (gx < 0 || gx >= nx - 1) continue;
        const i = Math.floor(gx), tx = gx - i, o = j * nx + i, im = img[pattern ? ctx.channel(pattern, X, Y) : 0];
        e[Y * W + X] += (im[o] * (1 - tx) + im[o + 1] * tx) * (1 - ty) + (im[o + nx] * (1 - tx) + im[o + nx + 1] * tx) * ty;
      }
    }
  }
  return done;
}
