// observe/model.js: THE IMAGE MODEL of the observing simulator. Every assumption is in this one file (OBSERVE.md lists them).
// Pure: no DOM (its one import, discs.js, is as pure), so the page, a Web Worker (observe/worker.js) and tools/check-observe.mjs all run the same code.
//
// What a frame is, in order:
//  1. Each star's light: photons per second per square meter per nanometer at 550 nm from its V magnitude (a V = 0 star gives
//     N0), spread over wavelength like a black body at the temperature its color implies, dimmed by the air (k per airmass).
//  2. Collected by the telescope (aperture minus central obstruction, optics transmission), counted by the sensor with its
//     quantum efficiency curve (mono), or through the red, green or blue filter of each pixel (color: the Bayer pattern).
//  3. Spread over the pixels by the seeing (a Moffat profile, beta 4.765, of the seeing's FWHM combined with the telescope's
//     diffraction), or along a line when the mount does not track (the sky drifts west at the sidereal rate).
//  4. The sky adds its own light to every pixel (surface brightness in magnitudes per square arcsecond, same chain as a star).
//  5. Photon counts are random (Poisson); a pixel holds at most its full well (CMOS: no blooming into neighbors); the camera
//     adds read noise, converts electrons to ADU at the gain, adds its offset, clips at its ADC's top, and writes 16-bit numbers
//     (a 12-bit ADU times 16, a 14-bit ADU times 4, as ZWO's cameras do). Binning sums pixels after that (of one color, on a
//     color camera) and clips at 65535.
//  6. Deep-sky objects (stage 2): inside a bundled field (data/observe/, tools/build_observe_fields.py) the light of the real sky
//     from the Sloan Digital Sky Survey's g, r, i pictures (nanomaggies per square arcsecond) goes through the SAME chain: its
//     spectrum (straight lines between the three bands) through the camera's response, the aperture, optics, extinction and
//     exposure, then blurred to the night's seeing (the survey's own blur counted in), onto each pixel (its Bayer color).
//     Stars brighter than G 14 were cut out of those pictures and are drawn from Gaia like every other star.
//  7. Realism (stage 2, each switched in REALISM below): a faint halo round every star (scattered light and the far wings of
//     diffraction), vignetting (a gentle falloff to the corners), dark current and hot pixels (set by the sensor's temperature).
//  8. Planets and the Moon (observe/bodies.js gives them, observe/discs.js draws their discs): sunlight (a black body of 5772 K) times the body's
//     measured reflectance in four bands, scaled to its magnitude, through the same chain; that light is spread over the disc as the
//     body's own picture has it, then blurred by the same profile as the stars. Their moons are points. The Sun is never drawn.
// Not modeled: amp glow, flat-field dust, cosmic rays, tracking errors, wind, clouds, focus, moonlight on the rest of the sky (only the
// glare round the Moon itself, from the same halo as a star's), satellites.

import { addDiscs } from './discs.js';

export const MODEL = {
  N0: 1.0e8,              // photons s^-1 m^-2 nm^-1 at 550 nm from a V = 0 star (Vega: 3.63e-11 W m^-2 nm^-1, Bessell 1998, / 3.61e-19 J per photon)
  LAMBDA_REF: 550,        // nm, where N0 applies
  OPTICS_T: 0.80,         // the C14's transmission: two coated mirrors (about 0.92 each) and a corrector plate (0.95). ASSUMED
  EXTINCTION_K: 0.20,     // magnitudes per airmass (a typical clear night in the visible). ASSUMED
  MOFFAT_BETA: 4.765,     // seeing profile (Trujillo et al. 2001, the turbulence theory value)
  SKY_BV: 0.9,            // color of the night-sky glow (orange-ish, as light pollution is). ASSUMED
  FIELD_BV: 0.8,          // color for a star whose color is not known. ASSUMED
  BIAS16: 512,            // the camera's offset (bias) in 16-bit ADU. ASSUMED (it is a setting in ZWO's software)
  IR_CUT: [400, 690],     // nm: color cameras see through an IR-cut filter (assumed on all color cameras here)
  MONO_RANGE: [350, 1000],// nm: what a mono camera responds to
  // a star's halo: this fraction of its light in a very broad Moffat profile (beta 1.5, its core HALO_FWHM times the seeing's FWHM).
  // A Schmidt-Cassegrain has no spider, so no diffraction spikes; its central obstruction and mirror roughness put a few per cent
  // of the light into wings that fall as 1 / r^3. ASSUMED (typical of published SCT and seeing-aureole profiles).
  HALO_FRAC: 0.02, HALO_BETA: 1.5, HALO_FWHM: 4,
  VIGNETTE_REF_MM: 14.2,  // the corner of the ASI071 (half its 28.4 mm diagonal): equipment.js gives each reducer's light there
};
/** The realism switches (each one small). The page may turn vignetting off; the others are always on unless changed here. */
export const REALISM = { halo: true, vignetting: true, dark: true };
/** Photons s^-1 m^-2 nm^-1 per nanomaggy at wavelength lambda (nm) is NMGY / lambda: 1 nanomaggy = 3.631e-6 Jy, and a photon
 *  flux per nm is f_nu / (h lambda) (3.631e-32 / 6.62607e-34 = 54.80). At 550 nm: 0.0996, the same as N0 x 10^-9 (V 22.5). */
export const NMGY = 54.80;

// ---------------------------------------------------------------- color, temperature, spectrum
/** Effective temperature (K) from B-V (Ballesteros 2012, EPL 97, 34008). */
export const tempFromBV = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
/** Gaia BP-RP to B-V (the Gaia DR3 documentation's two polynomials, table 5.9; the same as js/deepstars.js bprpToBv). */
export function bvFromBpRp(x) {
  x = x < -0.5 ? -0.5 : x > 4 ? 4 : x;
  return -0.04152 + x * (0.70164 + x * (0.1448 + x * (-0.05292 + x * 0.006061)));
}
/** Gaia G to Johnson V: G - V = -0.02704 + 0.01424 x - 0.2156 x^2 + 0.01426 x^3, x = BP-RP (Riello et al. 2021, table C.2; scatter 0.03 mag). */
export const vFromG = (g, bprp) => { const x = bprp === bprp ? Math.max(-0.5, Math.min(4, bprp)) : 0.98; return g - (-0.02704 + 0.01424 * x - 0.2156 * x * x + 0.01426 * x * x * x); };
/** Photons per nm of a black body at T, relative to 550 nm. */
function bbRel(lam, T) {
  const c2 = 1.4388e7;     // h c / k in nm K
  const f = (l) => 1 / (l ** 4 * (Math.exp(c2 / (l * T)) - 1));       // photon spectral radiance, up to a constant
  return f(lam) / f(MODEL.LAMBDA_REF);
}
// Relative response of a pixel (peak 1; times the camera's peak QE). ASSUMED shapes, typical of the Sony sensors' published curves.
const gauss = (l, c, s) => Math.exp(-0.5 * ((l - c) / s) ** 2);
export function response(cam, channel, lam) {
  if (!cam.color) return lam < MODEL.MONO_RANGE[0] || lam > MODEL.MONO_RANGE[1] ? 0 : Math.exp(-(((lam - 560) / 190) ** 2));
  if (lam < MODEL.IR_CUT[0] || lam > MODEL.IR_CUT[1]) return 0;
  if (channel === 0) return 0.90 * gauss(lam, 605, 38);       // red
  if (channel === 1) return 1.00 * gauss(lam, 535, 40);       // green
  return 0.85 * gauss(lam, 465, 35);                          // blue
}
/** nm-weighted response of each channel to a star of color bv: integral of QE x spectrum (relative to 550 nm) d lambda, nm. */
const BAND_CACHE = new Map();
export function bandIntegrals(cam, bv) {
  const key = cam.id + ':' + Math.round(bv * 20);
  let r = BAND_CACHE.get(key);
  if (r) return r;
  const b = Math.round(bv * 20) / 20, T = tempFromBV(Math.max(-0.4, Math.min(2.2, b)));
  r = [0, 0, 0];
  for (let lam = 350; lam <= 1000; lam += 5) {
    const s = bbRel(lam, T) * 5;
    if (cam.color) for (let ch = 0; ch < 3; ch++) r[ch] += cam.qePeak * response(cam, ch, lam) * s;
    else r[0] += cam.qePeak * response(cam, 0, lam) * s;
  }
  if (!cam.color) r[1] = r[2] = r[0];
  BAND_CACHE.set(key, r);
  return r;
}

// ---------------------------------------------------------------- light collected
/** Collecting area (m^2): the aperture less the central obstruction. */
export const collectingArea = (tel) => Math.PI / 4 * ((tel.aperture / 1000) ** 2 - (tel.obstruction / 1000) ** 2);
/** Electrons per second in each channel's pixels (R, G, B; a mono camera: the same number three times) from a star of V
 *  magnitude `v` and color `bv`, before the seeing spreads it out. opts: {tel, reducerT (1 or the reducer's transmission), airmass}. */
export function starRate(cam, v, bv, { tel, reducerT = 1, airmass = 1 }) {
  const m = v + MODEL.EXTINCTION_K * Math.max(1, airmass);
  const k = MODEL.N0 * Math.pow(10, -0.4 * m) * collectingArea(tel) * MODEL.OPTICS_T * reducerT;
  const I = bandIntegrals(cam, bv === bv ? bv : MODEL.FIELD_BV);
  return [k * I[0], k * I[1], k * I[2]];
}
/** The same for a body that shines by reflected sunlight: `refl` = its reflectance at REFL_NM (any common factor; straight lines between, level
 *  beyond the ends), `v` its V magnitude. */
export const REFL_NM = [438, 545, 641, 798];
export function planetRate(cam, v, refl, { tel, reducerT = 1, airmass = 1 }) {
  const at = (l) => { if (l <= REFL_NM[0]) return refl[0]; for (let i = 1; i < 4; i++) if (l <= REFL_NM[i]) return refl[i - 1] + (refl[i] - refl[i - 1]) * (l - REFL_NM[i - 1]) / (REFL_NM[i] - REFL_NM[i - 1]); return refl[3]; };
  const I = [0, 0, 0], ref = at(MODEL.LAMBDA_REF);
  for (let l = 350; l <= 1000; l += 5) { const s = bbRel(l, 5772) * at(l) / ref * 5 * cam.qePeak; for (let ch = 0; ch < (cam.color ? 3 : 1); ch++) I[ch] += response(cam, ch, l) * s; }
  if (!cam.color) I[1] = I[2] = I[0];
  const k = MODEL.N0 * Math.pow(10, -0.4 * (v + MODEL.EXTINCTION_K * Math.max(1, airmass))) * collectingArea(tel) * MODEL.OPTICS_T * reducerT;
  return I.map((x) => k * x);
}
/** Electrons per second per (unbinned) pixel from the sky, in each channel: surface brightness `mu` (V mag per square arcsec). */
export function skyRate(cam, mu, scaleArcsec, { tel, reducerT = 1 }) {
  return starRate(cam, mu, MODEL.SKY_BV, { tel, reducerT, airmass: 1 }).map((x) => x * Math.pow(10, 0.4 * MODEL.EXTINCTION_K) * scaleArcsec * scaleArcsec);
}
/** The star image's FWHM (arcsec): seeing and the telescope's diffraction (1.03 lambda / D at 550 nm) added in quadrature. */
export const fwhmArcsec = (seeing, tel) => Math.hypot(seeing, 1.03 * 550e-9 / (tel.aperture / 1000) * 206264.8);

// ---------------------------------------------------------------- random numbers (seeded, so a test can repeat a frame)
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function normals(r) {
  let spare = NaN;
  return () => {
    if (spare === spare) { const s = spare; spare = NaN; return s; }
    let u = r(); while (u <= 1e-300) u = r();
    const m = Math.sqrt(-2 * Math.log(u)), th = 2 * Math.PI * r();
    spare = m * Math.sin(th); return m * Math.cos(th);
  };
}
/** A Poisson count of mean lam (exact below 30, the normal approximation above). */
function poisson(lam, r, n) {
  if (lam <= 0) return 0;
  if (lam >= 30) { const v = Math.round(lam + Math.sqrt(lam) * n()); return v < 0 ? 0 : v; }
  let k = 0, p = Math.exp(-lam), s = p; const u = r();
  while (u > s && k < 200) { k++; p *= lam / k; s += p; }
  return k;
}

// ---------------------------------------------------------------- the frame
const CH = { R: 0, G: 1, B: 2 };
/** Channel (0 R, 1 G, 2 B) of unbinned pixel (x, y) for a Bayer pattern such as 'RGGB' (top-left 2 x 2 cell, row by row). */
export function bayerChannel(pattern, x, y) { return CH[pattern[(y & 1) * 2 + (x & 1)]]; }

/** The camera's axes on the sky for a frame centred on J2000 unit vector c with its top side toward position angle pa (deg):
 *  `right` and `up` unit vectors (with pa 0, up is north and right is WEST: east is left, as on the sky). */
export function cameraBasis(c, pa) {
  const zx = -c[1], zy = c[0], r = Math.hypot(zx, zy);
  const e = r > 1e-12 ? [zx / r, zy / r, 0] : [0, 1, 0];
  const n = [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]];
  const cp = Math.cos(pa * Math.PI / 180), sp = Math.sin(pa * Math.PI / 180);
  return { east: e, north: n, up: [n[0] * cp + e[0] * sp, n[1] * cp + e[1] * sp, n[2] * cp + e[2] * sp], right: [n[0] * sp - e[0] * cp, n[1] * sp - e[1] * cp, n[2] * sp - e[2] * cp] };
}
/** Project a J2000 unit vector into the camera: x right, y down, in unbinned pixels from the top-left corner. The frame's
 *  top side points to position angle `pa` (degrees, north through east); with pa 0 north is up and EAST IS LEFT, as on the
 *  sky (a Schmidt-Cassegrain with the camera straight behind it turns the image but does not mirror it). Gnomonic (a lens
 *  without distortion). Returns null for a direction behind the camera. */
export function makeProjector(c, pa, focalMm, pixUm, W, H) {
  const { up, right } = cameraBasis(c, pa);
  const k = focalMm / (pixUm / 1000);
  return (v, out) => {
    const d = v[0] * c[0] + v[1] * c[1] + v[2] * c[2];
    if (d <= 1e-6) return null;
    out[0] = W / 2 + k * (v[0] * right[0] + v[1] * right[1] + v[2] * right[2]) / d;
    out[1] = H / 2 - k * (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / d;
    return out;
  };
}

// ---------------------------------------------------------------- the survey's light (stage 2)
const D2R = Math.PI / 180;
export const vecRaDec = (raDeg, decDeg) => [Math.cos(decDeg * D2R) * Math.cos(raDeg * D2R), Math.cos(decDeg * D2R) * Math.sin(raDeg * D2R), Math.sin(decDeg * D2R)];
/** A bundled field's own gnomonic projection: pixel (x right, y down; north up, east left; pixel centres at whole numbers) of
 *  J2000 unit vector v, or null behind it. meta: fields.json entry (ra, dec, scale, cx, cy). */
export function fieldXY(meta, v, out = [0, 0]) {
  const c = vecRaDec(meta.ra, meta.dec), b = cameraBasis(c, 0), s = meta.scale / 206264.8;
  const d = v[0] * c[0] + v[1] * c[1] + v[2] * c[2];
  if (d <= 1e-6) return null;
  out[0] = meta.cx - (v[0] * b.east[0] + v[1] * b.east[1] + v[2] * b.east[2]) / d / s;
  out[1] = meta.cy - (v[0] * b.north[0] + v[1] * b.north[1] + v[2] * b.north[2]) / d / s;
  return out;
}
/** Whether unit vector v falls inside a field's picture (with `margin` pixels to spare). */
export function inField(meta, v, margin = 3) { const p = fieldXY(meta, v); return !!p && p[0] >= margin && p[1] >= margin && p[0] <= meta.n - 1 - margin && p[1] <= meta.n - 1 - margin; }

/** How a camera channel counts the survey's light: rate (e- s^-1 per m^2 of aperture, before optics and air) = sum over bands of
 *  W[ch][b] x f_b (nanomaggies). The spectrum between the bands' wavelengths is a straight line through the three photon flux
 *  densities NMGY f_b / lambda_b, level beyond the end ones; W is that "hat" shape times the channel's response, integrated.
 *  `lines` (emission and planetary nebulae): the i band is taken as the level of the smooth light (equal f in every band), and what
 *  g and r hold above it as emission lines, [O III] with H-beta at 500 nm and H-alpha at 656 nm, so many photons as the band
 *  (LINE_BANDS: its width in nm) collected. Used only where r is above i (H-alpha); red stars keep the straight lines. A white
 *  star comes out the same either way. */
const LINE_BANDS = [[500, 139], [656, 137]];      // widths: SDSS g and r, Fukugita et al. 1996
const W_CACHE = new Map();
export function bandWeights(cam, nm, lines = false) {
  const key = cam.id + ':' + nm.join(',') + (lines ? ':lines' : '');
  let W = W_CACHE.get(key);
  if (W) return W;
  W = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const hat = (b, l) => {
    if (b === 0) return l <= nm[0] ? 1 : l >= nm[1] ? 0 : (nm[1] - l) / (nm[1] - nm[0]);
    if (b === 2) return l >= nm[2] ? 1 : l <= nm[1] ? 0 : (l - nm[1]) / (nm[2] - nm[1]);
    return l <= nm[0] || l >= nm[2] ? 0 : l <= nm[1] ? (l - nm[0]) / (nm[1] - nm[0]) : (nm[2] - l) / (nm[2] - nm[1]);
  };
  for (let l = 350; l <= 1000; l += 1) for (let ch = 0; ch < (cam.color ? 3 : 1); ch++) { const q = cam.qePeak * response(cam, ch, l); if (q) for (let b = 0; b < 3; b++) W[ch][b] += q * hat(b, l) * NMGY / nm[b]; }
  if (lines) for (let ch = 0; ch < (cam.color ? 3 : 1); ch++) {
    const all = W[ch][0] + W[ch][1] + W[ch][2], [g, r] = LINE_BANDS.map(([l, w], b) => cam.qePeak * response(cam, ch, l) * NMGY / nm[b] * w);
    W[ch] = [g, r, all - g - r];
  }
  if (!cam.color) W[1] = W[2] = W[0];
  W_CACHE.set(key, W);
  return W;
}
/** The survey picture's own blur as the simulator sees it (arcsec, FWHM): its stars' FWHM, plus the straight-line (bilinear)
 *  sampling between its pixels (variance 1/6 pixel^2). Seeing below this cannot be shown inside a bundled field. */
export const truthFwhm = (meta) => Math.sqrt(meta.fwhm ** 2 + 2.3548 ** 2 * meta.scale ** 2 / 6);

/** A separable Gaussian blur of a w x h Float32Array in place (sigma in pixels; edges: the picture stops there). */
function blur(a, w, h, sig) {
  if (!(sig > 0.15)) return;
  const R = Math.ceil(3 * sig), k = new Float32Array(2 * R + 1); let s = 0;
  for (let i = -R; i <= R; i++) { k[i + R] = Math.exp(-0.5 * i * i / (sig * sig)); s += k[i + R]; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(Math.max(w, h));
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) { let v = 0; const a0 = Math.max(-R, -x), a1 = Math.min(R, w - 1 - x); for (let j = a0; j <= a1; j++) v += k[j + R] * a[o + x + j]; tmp[x] = v; }
    a.set(tmp.subarray(0, w), o);
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) { let v = 0; const a0 = Math.max(-R, -y), a1 = Math.min(R, h - 1 - y); for (let j = a0; j <= a1; j++) v += k[j + R] * a[(y + j) * w + x]; tmp[y] = v; }
    for (let y = 0; y < h; y++) a[y * w + x] = tmp[y];
  }
}

/** Electrons from the bundled fields' light added to e (unbinned, W x H, each pixel its own Bayer color). ctx: {cam, pattern,
 *  W, H, k (pixels per radian), basis0, basis1 (camera axes at the start and end of the exposure), c0, c1 (centres), kk (electrons
 *  per (photon s^-1 m^-2 nm^-1 per nmgy ... ) unit: area x optics x air x exposure x pixel area), fw (target FWHM, arcsec)}.
 *  Returns the fraction of the frame's pixels the fields covered. */
function addTruth(e, truth, ctx) {
  const { cam, pattern, W, H } = ctx;
  const nch = cam.color ? 3 : 1;
  const covered = new Uint8Array(W * H);
  let nCovered = 0;
  for (const T of truth) {
    const m = T.meta, n = m.n, s = m.scale / 206264.8, cf = vecRaDec(m.ra, m.dec), bf = cameraBasis(cf, 0);
    // camera pixel (X, Y) -> field pixel: a ratio of linear forms in X and Y (one gnomonic projection seen through another)
    const forms = (c, b) => {
      const A = [0, 1, 2].map((i) => c[i] + ((0.5 - W / 2) * b.right[i] - (0.5 - H / 2) * b.up[i]) / ctx.k), dX = b.right.map((x) => x / ctx.k), dY = b.up.map((x) => -x / ctx.k);
      const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      const f = (axis) => [dot(A, axis), dot(dX, axis), dot(dY, axis)];
      return { d: f(cf), e: f(bf.east), n: f(bf.north) };
    };
    const F0 = forms(ctx.c0, ctx.basis0), F1 = forms(ctx.c1, ctx.basis1);
    const at = (F, X, Y, out) => { const d = F.d[0] + F.d[1] * X + F.d[2] * Y; out[0] = m.cx - (F.e[0] + F.e[1] * X + F.e[2] * Y) / d / s; out[1] = m.cy - (F.n[0] + F.n[1] * X + F.n[2] * Y) / d / s; return out; };
    // the part of the field the frame (start and end) touches, with room for the blur
    const sigK = Math.sqrt(Math.max(0, (ctx.fw / 2.3548) ** 2 - (truthFwhm(m) / 2.3548) ** 2)) / m.scale;
    const pad = Math.ceil(3 * sigK) + 3, q = [0, 0];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const F of [F0, F1]) for (let t = 0; t <= 8; t++) for (const [X, Y] of [[t * W / 8, 0], [t * W / 8, H], [0, t * H / 8], [W, t * H / 8]]) { at(F, X, Y, q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    x0 = Math.max(0, Math.floor(x0) - pad); y0 = Math.max(0, Math.floor(y0) - pad); x1 = Math.min(n - 1, Math.ceil(x1) + pad); y1 = Math.min(n - 1, Math.ceil(y1) + pad);
    if (x0 > x1 || y0 > y1) continue;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    // light of each channel at the field's pixels: L and the colour (g / L, i / L, one value per 4 x 4, straight lines between)
    const Wc = bandWeights(cam, m.bandsNm), Wl = m.lines ? bandWeights(cam, m.bandsNm, true) : Wc, lut = new Float32Array(65536);
    for (let v = 0; v < 65536; v++) lut[v] = m.encode.A * Math.sinh(v / m.encode.B);
    const CS = m.colorScale, cw = Math.ceil(n / CS), chalf = cw * cw, img = [];
    for (let ch = 0; ch < nch; ch++) img.push(new Float32Array(bw * bh));
    for (let y = y0; y <= y1; y++) {
      const fy = Math.min(cw - 1.001, Math.max(0, (y - (CS - 1) / 2) / CS)), jy = Math.floor(fy), ty = fy - jy;
      for (let x = x0; x <= x1; x++) {
        const qv = T.q[y * n + x];
        if (!qv) continue;
        const L = lut[qv];
        const fx = Math.min(cw - 1.001, Math.max(0, (x - (CS - 1) / 2) / CS)), jx = Math.floor(fx), tx = fx - jx, o = jy * cw + jx;
        const bil = (base) => ((T.color[base + o] * (1 - tx) + T.color[base + o + 1] * tx) * (1 - ty) + (T.color[base + o + cw] * (1 - tx) + T.color[base + o + cw + 1] * tx) * ty) / 255;
        const cg = bil(0), ci = bil(chalf), fg = L * cg, fi = L * ci, fr = L - fg - fi, Wb = fr > fi ? Wl : Wc, k = (y - y0) * bw + (x - x0);
        for (let ch = 0; ch < nch; ch++) img[ch][k] = Math.max(0, ctx.kk * (Wb[ch][0] * fg + Wb[ch][1] * fr + Wb[ch][2] * fi));
      }
    }
    for (let ch = 0; ch < nch; ch++) blur(img[ch], bw, bh, sigK);
    // each camera pixel: its place in the field (along the drift when not tracking), its channel, straight-line sampling
    const p0 = [0, 0], p1 = [0, 0];
    const sample = (im, X, Y) => {
      X -= x0; Y -= y0;
      if (X < 0 || Y < 0 || X > bw - 1 || Y > bh - 1) return 0;
      const i = Math.min(bw - 2, Math.floor(X)), j = Math.min(bh - 2, Math.floor(Y)), tx = X - i, ty = Y - j, o = j * bw + i;
      return (im[o] * (1 - tx) + im[o + 1] * tx) * (1 - ty) + (im[o + bw] * (1 - tx) + im[o + bw + 1] * tx) * ty;
    };
    at(F0, W / 2, H / 2, p0); at(F1, W / 2, H / 2, p1);
    const nS = Math.max(1, Math.min(48, Math.ceil(2 * Math.hypot(p1[0] - p0[0], p1[1] - p0[1]))));
    for (let Y = 0; Y < H; Y++) {
      for (let X = 0; X < W; X++) {
        const i = Y * W + X;
        if (covered[i]) continue;
        at(F0, X, Y, p0);
        if (p0[0] < 1 || p0[1] < 1 || p0[0] > n - 2 || p0[1] > n - 2) continue;
        covered[i] = 1; nCovered++;
        const im = img[pattern ? bayerChannel(pattern, X, Y) : 0];
        if (nS === 1) { e[i] += sample(im, p0[0], p0[1]); continue; }
        at(F1, X, Y, p1);
        let v = 0;
        for (let t = 0; t < nS; t++) { const f = (t + 0.5) / nS; v += sample(im, p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f); }
        e[i] += v / nS;
      }
    }
  }
  return nCovered / (W * H);
}

// ---------------------------------------------------------------- the sensor: dark current, hot pixels, vignetting
/** Dark current (e- s^-1 per pixel) of a camera at a sensor temperature (deg C). dark: equipment.js DARK. */
export const darkRate = (cam, tempC, dark) => (dark.at25[cam.id] || 0.3) * Math.pow(2, (tempC - 25) / dark.doublingC);
const HOT = new Map();
/** The camera's hot pixels: always the same ones (a fixed seed per camera), each with its multiple of the dark current. */
export function hotPixels(cam, fraction) {
  const key = cam.id + ':' + cam.w + 'x' + cam.h + ':' + fraction;
  let h = HOT.get(key);
  if (h) return h;
  let seed = 0; for (const ch of cam.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const r = rng(seed ^ 0x5bd1e995), n = Math.round(cam.w * cam.h * fraction);
  h = { idx: new Uint32Array(n), mult: new Float32Array(n) };
  for (let k = 0; k < n; k++) { h.idx[k] = Math.floor(r() * cam.w * cam.h); h.mult[k] = Math.exp(Math.log(30) + r() * Math.log(100)); }
  HOT.set(key, h);
  return h;
}
/** Light reaching a pixel relative to the middle (vignetting): 1 - (1 - corner) (r / VIGNETTE_REF_MM)^2, r = distance from
 *  the sensor's center (mm). corner: equipment.js reducer.vignetteCorner. */
export const vignette = (rMm, corner) => Math.max(0.2, 1 - (1 - corner) * (rMm / MODEL.VIGNETTE_REF_MM) ** 2);

/**
 * Make a frame. job = {
 *   cam (equipment.js camera), tel (TELESCOPE), focal (mm), reducerT, bin, gain, exposure (s), pa (deg, top of frame),
 *   centre (J2000 unit vector at the start), centreEnd (where the frame's centre has drifted to by the end; = centre when tracking),
 *   stars: {n, vec (3n), v (V mag), bv}, skyMu (mag/arcsec^2), seeing (arcsec), airmass, seed,
 *   truth: [{meta (fields.json entry), q (Uint16Array n x n), color (Uint8Array)}] (optional: the bundled fields in view, nearest first),
 *   bodies: [planets and the Moon, observe/bodies.js discs, with their maps read (discs.js loadMaps)] (optional), points: {n, vec0, vec1, v, bv}
 *   (optional: moons and small bodies, at the start and the end of the exposure),
 *   vignetteCorner (light at the ASI071's corner; 1 or absent = none), tempC (sensor, deg C), dark (equipment.js DARK; absent = none) }
 * Returns { w, h, data: Uint16Array (16-bit ADU, row 0 at the top), bayer (pattern of the binned frame or null), stats }.
 */
export function makeFrame(job) {
  const { cam, tel, bin, gain, exposure: T } = job;
  const W = cam.w, H = cam.h, N = W * H;
  const scale = 2 * Math.atan(cam.pix / 1000 / (2 * job.focal)) * 206264.8;        // arcsec per unbinned pixel
  // inside a bundled field the picture can be no sharper than the survey's own: everything (stars too) takes the wider blur
  const truth = job.truth || [];
  const fwSeeing = fwhmArcsec(job.seeing, tel), fwArc = truth.length ? Math.max(fwSeeing, ...truth.map((t) => truthFwhm(t.meta))) : fwSeeing;
  const fw = fwArc / scale, beta = MODEL.MOFFAT_BETA;
  const alpha = fw / (2 * Math.sqrt(Math.pow(2, 1 / beta) - 1)), norm = (beta - 1) / (Math.PI * alpha * alpha);
  const sig = fw / 2.3548;
  const sub = fw < 1.5 ? 5 : fw < 3 ? 3 : 1;
  const e = new Float32Array(N);
  const P0 = makeProjector(job.centre, job.pa, job.focal, cam.pix, W, H);
  const P1 = makeProjector(job.centreEnd || job.centre, job.pa, job.focal, cam.pix, W, H);
  const pattern = cam.color ? cam.bayer : null;
  const opts = { tel, reducerT: job.reducerT, airmass: job.airmass };
  const p = [0, 0], q = [0, 0], v = [0, 0, 0];
  const halo = REALISM.halo, hb = MODEL.HALO_BETA, hAlpha = MODEL.HALO_FWHM * fw / (2 * Math.sqrt(Math.pow(2, 1 / hb) - 1)), hNorm = (hb - 1) / (Math.PI * hAlpha * hAlpha);
  let drawn = 0, haloed = 0;
  const S = job.stars, Pt = job.points || { n: 0 }, kRad = job.focal / (cam.pix / 1000);
  const bodies = (job.bodies || []).filter((b) => b.id !== 'Sun');        // the Sun is refused by the safety gate, and never drawn
  const hides = bodies.map((b) => { const m = P0(b.vec0, [0, 0]); return m && [m[0], m[1], (b.angR * kRad * Math.min(...b.ratio)) ** 2]; }).filter(Boolean);
  for (let i = 0; i < S.n + Pt.n; i++) {
    const star = i < S.n, j = star ? i : i - S.n, L = star ? S : Pt, from = star ? S.vec : Pt.vec0;
    v[0] = from[3 * j]; v[1] = from[3 * j + 1]; v[2] = from[3 * j + 2];
    if (!P0(v, p)) continue;
    if (!star) { v[0] = Pt.vec1[3 * j]; v[1] = Pt.vec1[3 * j + 1]; v[2] = Pt.vec1[3 * j + 2]; }
    if (!P1(v, q)) continue;
    if (star && hides.some((h) => (p[0] - h[0]) ** 2 + (p[1] - h[1]) ** 2 < h[2])) continue;      // a star behind a planet or the Moon
    const rate = starRate(cam, L.v[j], L.bv[j], opts);
    const F = [rate[0] * T, rate[1] * T, rate[2] * T], Fmax = Math.max(F[0], F[1], F[2]);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // the halo: only where it would hold more than a twentieth of an electron in some pixel beyond the star's core
    const hTot = halo ? MODEL.HALO_FRAC * Fmax : 0, withHalo = hTot * hNorm * Math.pow(1 + 9, -hb) > 0.05;
    const coreK = withHalo ? 1 - MODEL.HALO_FRAC : 1;
    if (len < 0.25 * fw) {
      // tracked: a Moffat disc. Radius where a pixel would get under 0.02 electrons.
      const R = Math.min(600, alpha * Math.pow(Math.max(1, Fmax * norm / 0.02), 1 / (2 * beta)));
      const x0 = Math.max(0, Math.floor(p[0] - R)), x1 = Math.min(W - 1, Math.ceil(p[0] + R)), y0 = Math.max(0, Math.floor(p[1] - R)), y1 = Math.min(H - 1, Math.ceil(p[1] + R));
      if (x0 <= x1 && y0 <= y1) {
        drawn++;
        const ia2 = 1 / (alpha * alpha), w8 = 1 / (sub * sub);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            let f = 0;
            if (sub === 1) { const dx = x + 0.5 - p[0], dy = y + 0.5 - p[1]; f = norm * Math.pow(1 + (dx * dx + dy * dy) * ia2, -beta); }
            else for (let a = 0; a < sub; a++) for (let b = 0; b < sub; b++) { const dx = x + (a + 0.5) / sub - p[0], dy = y + (b + 0.5) / sub - p[1]; f += w8 * norm * Math.pow(1 + (dx * dx + dy * dy) * ia2, -beta); }
            e[y * W + x] += coreK * f * F[pattern ? bayerChannel(pattern, x, y) : 0];
          }
        }
      }
    } else {
      // not tracked: the star slid from p to q during the exposure. A Gaussian of the same FWHM moved uniformly:
      // per pixel (F / L) g(across) [Phi((L - s) / sigma) - Phi(-s / sigma)] (s along the path).
      const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, R = sig * Math.sqrt(2 * Math.log(Math.max(2, Fmax / len / 0.02)));
      const x0 = Math.max(0, Math.floor(Math.min(p[0], q[0]) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(p[0], q[0]) + R));
      const y0 = Math.max(0, Math.floor(Math.min(p[1], q[1]) - R)), y1 = Math.min(H - 1, Math.ceil(Math.max(p[1], q[1]) + R));
      if (x0 <= x1 && y0 <= y1) {
        drawn++;
        const g0 = 1 / (Math.sqrt(2 * Math.PI) * sig);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const dx = x + 0.5 - p[0], dy = y + 0.5 - p[1], s = dx * ux + dy * uy, d = -dx * uy + dy * ux;
            if (Math.abs(d) > R || s < -R || s > len + R) continue;
            const f = g0 * Math.exp(-0.5 * d * d / (sig * sig)) * (Phi((len - s) / sig) - Phi(-s / sig)) / len;
            e[y * W + x] += coreK * f * F[pattern ? bayerChannel(pattern, x, y) : 0];
          }
        }
      }
    }
    if (withHalo) {
      // the halo, centred on the middle of the star's path: out to where it falls under 0.05 e- a pixel
      haloed++;
      const cxh = (p[0] + q[0]) / 2, cyh = (p[1] + q[1]) / 2;
      const R = Math.min(1500, hAlpha * Math.pow(hTot * hNorm / 0.05, 1 / (2 * hb)));
      const x0 = Math.max(0, Math.floor(cxh - R)), x1 = Math.min(W - 1, Math.ceil(cxh + R)), y0 = Math.max(0, Math.floor(cyh - R)), y1 = Math.min(H - 1, Math.ceil(cyh + R));
      const ia2 = 1 / (hAlpha * hAlpha), K = [F[0] * MODEL.HALO_FRAC * hNorm, F[1] * MODEL.HALO_FRAC * hNorm, F[2] * MODEL.HALO_FRAC * hNorm];
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - cyh, dy2 = dy * dy;
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - cxh, r2 = (dx * dx + dy2) * ia2;
          if (r2 > R * R * ia2) continue;
          e[y * W + x] += K[pattern ? bayerChannel(pattern, x, y) : 0] * Math.pow(1 + r2, -hb);
        }
      }
    }
  }
  // the bundled fields' light (galaxies, nebulae, clusters and the survey's fainter stars)
  let truthCover = 0;
  if (truth.length) {
    const kk = collectingArea(tel) * MODEL.OPTICS_T * (job.reducerT || 1) * Math.pow(10, -0.4 * MODEL.EXTINCTION_K * Math.max(1, job.airmass)) * T * scale * scale;
    const c0 = job.centre, c1 = job.centreEnd || job.centre;
    truthCover = addTruth(e, truth, { cam, pattern, W, H, k: job.focal / (cam.pix / 1000), c0, c1, basis0: cameraBasis(c0, job.pa), basis1: cameraBasis(c1, job.pa), kk, fw: fwArc });
  }
  // planets and the Moon
  let discs = [];
  if (bodies.length) {
    const el = (b) => planetRate(cam, b.mag, b.refl, opts).map((x) => x * T), basis = cameraBasis(job.centre, job.pa);
    for (const b of bodies) { b.F = el(b); for (const m of b.front || []) m.F = starRate(cam, m.mag, m.bv, opts).map((x) => x * T); }
    discs = addDiscs(e, bodies, { W, H, k: kRad, right: basis.right, up: basis.up, project0: P0, project1: P1, fw, alpha, pattern, channel: bayerChannel, blur, halo: halo ? { frac: MODEL.HALO_FRAC, alpha: hAlpha } : null });
  }
  // sky, dark current, photon noise, full well, read noise, gain, offset, ADC: written in place as 16-bit numbers
  const sky = skyRate(cam, job.skyMu, scale, opts).map((x) => x * T);
  const dark = REALISM.dark && job.dark ? darkRate(cam, job.tempC, job.dark) * T : 0;
  const vig = REALISM.vignetting && job.vignetteCorner && job.vignetteCorner < 1 ? (1 - job.vignetteCorner) / (MODEL.VIGNETTE_REF_MM / (cam.pix / 1000)) ** 2 : 0;
  const r = rng(job.seed || 1), nrm = normals(r);
  // fast standard normals for the per-pixel noise: a table of 65536 (Box-Muller), picked by a fast random 16-bit index
  const NT = new Float32Array(65536); for (let k = 0; k < 65536; k++) NT[k] = nrm();
  let xs = (job.seed * 2654435761 >>> 0) || 0x9e3779b9;
  const fastN = () => { xs ^= xs << 13; xs ^= xs >>> 17; xs ^= xs << 5; return NT[(xs >>> 8) & 65535]; };
  const fastU = () => { xs ^= xs << 13; xs ^= xs >>> 17; xs ^= xs << 5; return (xs >>> 0) / 4294967296; };
  const g = ePerAdu(cam, gain), rn = readNoise(cam, gain), fwell = cam.fullWell, top = 2 ** cam.bits - 1, up16 = 2 ** (16 - cam.bits);
  const bias = MODEL.BIAS16 / up16, rnA = rn / g, ig = 1 / g;
  // a pixel with only sky and dark current (most of them): its Poisson distribution from a table, kept for each mean (to 1/64 e-)
  const cdfs = new Map();
  const cdfOf = (lam) => { const key = Math.round(lam * 64); let c = cdfs.get(key); if (c) return c; const l = key / 64, a = []; let pp = Math.exp(-l), s = pp; a.push(s); for (let k = 1; s < 1 - 1e-12 && k < 200; k++) { pp *= l / k; s += pp; a.push(s); } c = Float64Array.from(a); cdfs.set(key, c); return c; };
  // hot pixels: their extra dark current (not vignetted: it is made in the pixel), in pixel order, met as the rows go by
  const hot = dark ? hotPixels(cam, job.dark.hotFraction) : null;
  const hotOrder = hot ? Array.from(hot.idx.keys()).sort((a, b) => hot.idx[a] - hot.idx[b]) : [];
  let hk = 0, nextHot = hotOrder.length ? hot.idx[hotOrder[0]] : -1;
  const chan = pattern ? [0, 1, 2, 3].map((k) => bayerChannel(pattern, k & 1, k >> 1)) : [0, 0, 0, 0];
  const out = new Uint16Array(e.buffer, 0, N);        // the same memory, read ahead of where it is written
  let saturated = 0;
  for (let y = 0, i = 0; y < H; y++) {
    const row = (y & 1) * 2, dy2 = (y + 0.5 - H / 2) ** 2;
    for (let x = 0; x < W; x++, i++) {
      const ch = chan[row + (x & 1)], star = e[i];
      const V = vig ? Math.max(0.2, 1 - vig * ((x + 0.5 - W / 2) ** 2 + dy2)) : 1;
      let lam = (star + sky[ch]) * V + dark;
      while (i === nextHot) { lam += hot.mult[hotOrder[hk]] * dark; hk++; nextHot = hk < hotOrder.length ? hot.idx[hotOrder[hk]] : -1; }
      let el;
      if (lam >= 30) { el = Math.round(lam + Math.sqrt(lam) * fastN()); if (el < 0) el = 0; }
      else if (star === 0) { const c = cdfOf(lam), u = fastU(); el = 0; while (el < c.length - 1 && u > c[el]) el++; }
      else el = poisson(lam, fastU, fastN);
      if (el >= fwell) { el = fwell; saturated++; }
      let adu = Math.round(el * ig + rnA * fastN() + bias);
      adu = adu < 0 ? 0 : adu > top ? top : adu;
      out[i] = adu * up16;
    }
  }
  // binning: sums (of one color on a color camera), clipped at 65535
  let w = W, h = H, data = out;
  if (bin > 1) {
    if (pattern) { w = 2 * Math.floor(W / (2 * bin)); h = 2 * Math.floor(H / (2 * bin)); }
    else { w = Math.floor(W / bin); h = Math.floor(H / bin); }
    data = new Uint16Array(w * h);
    for (let Y = 0; Y < h; Y++) {
      for (let X = 0; X < w; X++) {
        let s = 0;
        if (pattern) {
          const bx = 2 * bin * (X >> 1) + (X & 1), by = 2 * bin * (Y >> 1) + (Y & 1);
          for (let j = 0; j < bin; j++) for (let k = 0; k < bin; k++) s += out[(by + 2 * j) * W + bx + 2 * k];
        } else for (let j = 0; j < bin; j++) for (let k = 0; k < bin; k++) s += out[(Y * bin + j) * W + X * bin + k];
        data[Y * w + X] = s > 65535 ? 65535 : s;
      }
    }
  } else data = out.slice(0, N);       // its own buffer (the float buffer behind `out` is twice as long)
  return { w, h, data, bayer: pattern, stats: { starsDrawn: drawn, haloStars: haloed, saturatedPixels: saturated, skyE: sky, darkE: dark, ePerAdu: g, readNoise: rn, fwhmPx: fw, fwhmArcsec: fwArc, fwhmSeeing: fwSeeing, scale, truthCover, discs } };
}

// the standard normal distribution function (Abramowitz and Stegun 7.1.26 for erf; error under 1.5e-7)
function Phi(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}

// copies of equipment.js's camera formulas (this file imports nothing, so a worker can load it alone; check-observe.mjs checks they agree)
export const ePerAdu = (cam, gain) => cam.fullWell / (2 ** cam.bits - 1) * Math.pow(10, -gain / 200);
export function readNoise(cam, gain) {
  const g0 = ePerAdu(cam, 0), a = Math.sqrt(Math.max(0, cam.readNoiseMax ** 2 - cam.readNoiseMin ** 2)) / g0;
  return Math.sqrt(cam.readNoiseMin ** 2 + (a * ePerAdu(cam, gain)) ** 2);
}

/** The faintest V magnitude worth fetching for a frame: where a star's peak pixel would hold half the noise of the sky and
 *  the read noise (fainter stars cannot be seen in one frame). Capped by the caller. */
export function faintestUseful(job) {
  const { cam, tel } = job, scale = 2 * Math.atan(cam.pix / 1000 / (2 * job.focal)) * 206264.8, fw = fwhmArcsec(job.seeing, tel) / scale;
  const sky = skyRate(cam, job.skyMu, scale, job)[1] * job.exposure, rn = readNoise(cam, job.gain);
  const noise = Math.sqrt(sky + rn * rn), peakFrac = 1.0 / (1.133 * fw * fw);
  const need = 0.5 * noise / peakFrac / job.exposure;          // electrons per second the star must give
  const g = starRate(cam, 0, MODEL.FIELD_BV, job)[1];
  return 2.5 * Math.log10(g / need);
}
