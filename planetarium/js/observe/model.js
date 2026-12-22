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
//  9. The four kinds of frame (stage 3; job.type). Whatever the kind, one pixel's number is made in this order, and every random part is drawn
//     where it arises in a camera, so calibration frames work here for the reason they work at a telescope:
//       light on the pixel   = (stars + objects + sky, or the flat's light panel) x vignetting x dust shadows x the pixel's own sensitivity
//       made in the sensor   = dark current (x the pixel's hot-pixel factor) + amplifier glow, both growing with time
//       electrons            = Poisson(light + sensor) + cosmic-ray hits, held at the full well
//       number               = electrons / (e- per ADU) + read noise + offset + the fixed column and row pattern, rounded, held at the ADC's top
//     light: all of it. flat: the light panel instead of the sky. dark: no light. bias: no light and no time.
//     The fixed parts (dust, sensitivity, hot pixels, glow, pattern) come from job.train, the optical train as it was when the frame was
//     taken: the same train gives the same ones in every frame. Without job.train there are none of them (hot pixels excepted).
// 10. Every pixel's randomness is worked out from the frame's seed and the pixel's own place, not from a running sequence: so a frame can be
//     made again from its seed, whole or any part of it (job.roi), and always comes out the same. A series of frames costs no memory.
// 11. A night with weather (imaging/night.js) gives a light some more numbers, all optional; without them nothing changes:
//       dimMag      light lost in cloud and on a wet front plate (magnitudes): stars, objects, planets and satellites alike, not the sky's own glow
//       skyMu, skyBV   the sky's brightness and color of that moment (moonlight, twilight and lit clouds are in skyMu)
//       haloFrac    the part of a star's light in its wide halo (a fogged plate spreads more)        blurArc   blur from a focus that is off (arcsec, FWHM)
//       tree        { up: position angle of the zenith (deg), above: how far the tops stand above the frame's middle (deg) }: dark shapes that cover sky and stars
//     Trailing by wind or wrong guiding is centreEnd, as when the mount does not track. All of it is light, so it goes through the same noise as everything else:
//     a cloud's glow brings its own photon noise, and nothing here touches the read noise.
// Not modeled: tracking errors, wind, clouds, focus and moonlight outside such a night (only the glare round the Moon itself, from the
// same halo as a star's), a defocused star's doughnut (it is a wider blur here), dark current that differs a little from pixel to pixel, light leaks, stray reflections.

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
  // the light panel for flat frames: an evenly lit screen over the whole aperture. ASSUMED brightness (V magnitudes per square arcsecond) and
  // color: chosen so that the ASI071 at f/7.7 and gain 90 is about half full after 3 s
  PANEL_MU: 10.6, PANEL_BV: 0.6,
  PRNU: 0.01,             // pixels differ in sensitivity by this much (standard deviation), always the same ones. ASSUMED (typical of CMOS sensors)
  // the fixed pattern in the offset, column by column and row by row, as fractions of the read noise. ASSUMED
  PATTERN_COL: 0.25, PATTERN_ROW: 0.12,
  // a satellite trail: a satellite of this V magnitude (a bright one) crossing at this speed (degrees per second). ASSUMED, typical of low orbits
  SAT_V: 3, SAT_SPEED: 0.5,
  // cosmic rays: hits per square centimeter of sensor per minute (about the sea-level muon rate), electrons each. ASSUMED
  COSMIC_RATE: 1, COSMIC_E: [400, 4000],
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
  if (!cam.color) return lam < MODEL.MONO_RANGE[0] || lam > MODEL.MONO_RANGE[1] || (cam.filter && (lam < cam.filter.band[0] || lam > cam.filter.band[1])) ? 0 : (cam.filter ? cam.filter.peak : 1) * Math.exp(-(((lam - 560) / 190) ** 2));      // cam.filter: { id, band: [from, to] nm, peak } in front of a mono camera
  if (lam < MODEL.IR_CUT[0] || lam > MODEL.IR_CUT[1]) return 0;
  if (channel === 0) return 0.90 * gauss(lam, 605, 38);       // red
  if (channel === 1) return 1.00 * gauss(lam, 535, 40);       // green
  return 0.85 * gauss(lam, 465, 35);                          // blue
}
/** nm-weighted response of each channel to a star of color bv: integral of QE x spectrum (relative to 550 nm) d lambda, nm. */
const BAND_CACHE = new Map();
export function bandIntegrals(cam, bv) {
  const step = cam.filter ? 0.5 : 5, key = cam.id + ':' + (cam.filter ? cam.filter.id : '') + ':' + Math.round(bv * 20);
  let r = BAND_CACHE.get(key);
  if (r) return r;
  const b = Math.round(bv * 20) / 20, T = tempFromBV(Math.max(-0.4, Math.min(2.2, b)));
  r = [0, 0, 0];
  for (let lam = 350; lam <= 1000; lam += step) {
    const s = bbRel(lam, T) * step;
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
  const dl = cam.filter ? 0.5 : 5; for (let l = 350; l <= 1000; l += dl) { const s = bbRel(l, 5772) * at(l) / ref * dl * cam.qePeak; for (let ch = 0; ch < (cam.color ? 3 : 1); ch++) I[ch] += response(cam, ch, l) * s; }
  if (!cam.color) I[1] = I[2] = I[0];
  const k = MODEL.N0 * Math.pow(10, -0.4 * (v + MODEL.EXTINCTION_K * Math.max(1, airmass))) * collectingArea(tel) * MODEL.OPTICS_T * reducerT;
  return I.map((x) => k * x);
}
/** Electrons per second per (unbinned) pixel from the sky, in each channel: surface brightness `mu` (V mag per square arcsec). */
export function skyRate(cam, mu, scaleArcsec, { tel, reducerT = 1, skyBV = MODEL.SKY_BV }) {
  return starRate(cam, mu, skyBV, { tel, reducerT, airmass: 1 }).map((x) => x * Math.pow(10, 0.4 * MODEL.EXTINCTION_K) * scaleArcsec * scaleArcsec);
}
/** The star image's FWHM (arcsec): seeing and the telescope's diffraction (1.03 lambda / D at 550 nm) added in quadrature. */
export const fwhmArcsec = (seeing, tel) => Math.hypot(seeing, 1.03 * 550e-9 / (tel.aperture / 1000) * 206264.8);

// ---------------------------------------------------------------- random numbers (seeded, so a test can repeat a frame)
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
  const dl = cam.filter ? 0.5 : 1, key = cam.id + ':' + (cam.filter ? cam.filter.id : '') + ':' + nm.join(',') + (lines ? ':lines' : '');
  let W = W_CACHE.get(key);
  if (W) return W;
  W = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const hat = (b, l) => {
    if (b === 0) return l <= nm[0] ? 1 : l >= nm[1] ? 0 : (nm[1] - l) / (nm[1] - nm[0]);
    if (b === 2) return l >= nm[2] ? 1 : l <= nm[1] ? 0 : (l - nm[1]) / (nm[2] - nm[1]);
    return l <= nm[0] || l >= nm[2] ? 0 : l <= nm[1] ? (l - nm[0]) / (nm[1] - nm[0]) : (nm[2] - l) / (nm[2] - nm[1]);
  };
  for (let l = 350; l <= 1000; l += dl) for (let ch = 0; ch < (cam.color ? 3 : 1); ch++) { const q = cam.qePeak * response(cam, ch, l); if (q) for (let b = 0; b < 3; b++) W[ch][b] += q * hat(b, l) * NMGY / nm[b] * dl; }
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
 *  W, H (of the part wanted), midX, midY (the frame's middle, in that part's pixels), k (pixels per radian), basis0, basis1 (camera axes at the start and end of the exposure), c0, c1 (centres), kk (electrons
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
      const A = [0, 1, 2].map((i) => c[i] + ((0.5 - ctx.midX) * b.right[i] - (0.5 - ctx.midY) * b.up[i]) / ctx.k), dX = b.right.map((x) => x / ctx.k), dY = b.up.map((x) => -x / ctx.k);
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
  const order = Array.from(h.idx.keys()).sort((a, b) => h.idx[a] - h.idx[b]);       // in pixel order, to be met as the rows go by
  h = { idx: Uint32Array.from(order, (k) => h.idx[k]), mult: Float32Array.from(order, (k) => h.mult[k]) };
  HOT.set(key, h);
  return h;
}
/** Light reaching a pixel relative to the middle (vignetting): 1 - (1 - corner) (r / VIGNETTE_REF_MM)^2, r = distance from
 *  the sensor's center (mm). corner: equipment.js reducer.vignetteCorner. */
export const vignette = (rMm, corner) => Math.max(0.2, 1 - (1 - corner) * (rMm / MODEL.VIGNETTE_REF_MM) ** 2);

// ---------------------------------------------------------------- the optical train's own marks: dust, sensitivity, glow, pattern
/** The shadow of a dust speck: light comes to each pixel from the whole aperture in a cone, so a speck `distMm` in front of the sensor blocks
 *  a small part of the cones of all the pixels within a disc of diameter distMm / (focal ratio): an image of the aperture, with the hole of the
 *  central obstruction. Returns { outer, inner: diameters in mm, depth: the part of the light missing in the ring } for a speck `sizeMm` across. */
export function dustShadow(distMm, fRatio, sizeMm, obstruction) {
  const outer = Math.max(distMm / fRatio, 1e-6), inner = outer * obstruction;
  return { outer, inner, depth: Math.min(1, sizeMm * sizeMm / (outer * outer - inner * inner)) };
}
/** Where each speck's shadow falls on the sensor (mm from its middle, x right, y down) and its shape. train: { dust: [{ where: 'window' (on the
 *  sensor's window: turns with the camera) or 'reducer' (in the tube: stays put when the camera is turned), x, y (mm, at camera angle 0), size
 *  (mm), dist (mm to the sensor) }], angle (the camera's, degrees), axis: [x, y] mm (where the tube's axis meets the sensor: it moves a little when the
 *  mirror is moved to focus), fRatio, obstruction }. */
export function dustOnSensor(train) {
  const a = (train.angle || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [ax, ay] = train.axis || [0, 0];
  const turn = (x, y) => [x * c - y * s, x * s + y * c];
  return (train.dust || []).filter((d) => d.dist > 0).map((d) => { const [x, y] = d.where === 'window' ? [d.x, d.y] : turn(d.x + ax, d.y + ay); return { x, y, size: d.size, where: d.where, ...dustShadow(d.dist, train.fRatio, d.size, train.obstruction) }; });
}
/** Where the middle of the vignetting falls on the sensor (mm from its middle). */
export function axisOnSensor(train) { const a = ((train && train.angle) || 0) * Math.PI / 180, [x, y] = (train && train.axis) || [0, 0]; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
const ramp = (x) => (x <= -1 ? 0 : x >= 1 ? 1 : 0.5 + 0.25 * x * (3 - x * x));     // a soft edge, as wide as the speck

// noise that belongs to a place: a whole number well mixed from (seed, pixel), and the standard normal numbers it picks from (65,536 even steps
// of the distribution, so their mean is 0 exactly and their spread 1)
const mix = (a) => { a = Math.imul(a ^ (a >>> 16), 0x7feb352d); a = Math.imul(a ^ (a >>> 15), 0x846ca68b); return (a ^ (a >>> 16)) >>> 0; };
export const mixSeed = (a, b) => mix(Math.imul(a, 0x9e3779b1) + b | 0);
let NORMAL = null;
/** z with a fraction p of the standard normal distribution below it (Acklam's approximation, error under 1.2e-9 relative). */
function normalQuantile(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.5) return -normalQuantile(1 - p);
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function normalTable() {
  if (!NORMAL) { NORMAL = new Float32Array(65536); let q = 0; for (let k = 0; k < 65536; k++) { NORMAL[k] = normalQuantile((k + 0.5) / 65536); q += NORMAL[k] ** 2; } const s = Math.sqrt(65536 / q); for (let k = 0; k < 65536; k++) NORMAL[k] *= s; }
  return NORMAL;
}
// Poisson distributions of small means, in steps of 1/64 electron (a mean between two steps takes one or the other at random, in proportion)
const CDFS = [];
function poissonCdf(key) {
  let c = CDFS[key]; if (c) return c;
  const l = key / 64, a = []; let pp = Math.exp(-l), s = pp; a.push(s);
  for (let k = 1; s < 1 - 1e-12 && k < 200; k++) { pp *= l / k; s += pp; a.push(s); }
  return (CDFS[key] = Float64Array.from(a));
}

/** One row of pixels, from light to numbers (step 9 at the top), on its own so that the browser can make it fast. Returns how many pixels were full. */
function sensorRow(e, out, i, W, i0, thru, made, colP, skyA, skyB, prnu, s1, sP, fwell, ig, rnA, rowP, top, up16, NT, hits) {
  let full = 0;
  for (let x = 0; x < W; x++, i++) {
    const j = Math.imul(i0 + x, 0x9e3779b1), h1 = mix(j + s1 | 0), h2 = mix(h1 + 0x6d2b79f5 | 0);
    let light = (e[i] + (x & 1 ? skyB : skyA)) * thru[x], el = 0;
    if (prnu !== 0 && light > 0) light *= 1 + prnu * NT[mix(j + sP | 0) >>> 16];
    const lam = light + made[x];
    if (lam >= 30) { el = Math.floor(lam + Math.sqrt(lam) * NT[h1 >>> 16] + 0.5); if (el < 0) el = 0; }
    else if (lam > 0) { const c = poissonCdf(Math.floor(lam * 64 + (h2 & 0xffff) / 65536)), u = h1 / 4294967296, n = c.length - 1; while (el < n && u > c[el]) el++; }
    if (hits !== null) { const c = hits.get(i0 + x); if (c) el += c; }
    if (el >= fwell) { el = fwell; full++; }
    const adu = Math.floor(el * ig + rnA * NT[h2 >>> 16] + rowP + colP[x] + 0.5);
    out[i] = (adu < 0 ? 0 : adu > top ? top : adu) * up16;
  }
  return full;
}

/**
 * Make a frame. job = {
 *   cam (equipment.js camera), tel (TELESCOPE), focal (mm), reducerT, bin, gain, exposure (s), pa (deg, top of frame),
 *   centre (J2000 unit vector at the start), centreEnd (where the frame's centre has drifted to by the end; = centre when tracking),
 *   stars: {n, vec (3n), v (V mag), bv}, skyMu (mag/arcsec^2), seeing (arcsec), airmass, seed,
 *   truth: [{meta (fields.json entry), q (Uint16Array n x n), color (Uint8Array)}] (optional: the bundled fields in view, nearest first),
 *   bodies: [planets and the Moon, observe/bodies.js discs, with their maps read (discs.js loadMaps)] (optional), points: {n, vec0, vec1, v, bv}
 *   (optional: moons and small bodies, at the start and the end of the exposure),
 *   type: 'light' (or absent), 'dark', 'flat', 'bias'; train (optional: the optical train's marks: see dustOnSensor, and { seed: this camera's
 *   own number, prnu, glow, pattern, hot: true or false }, glow: { rate (e- s^-1 at its brightest), at: [x, y] (fractions of the frame), reach (fraction
 *   of the width) } from equipment.js), sat: { x, y, angle } (a satellite's trail through that pixel; optional), cosmics: true for cosmic-ray hits,
 *   roi: { x, y, w, h } (optional: only this part of the sensor, in unbinned pixels; x and y even multiples of the binning),
 *   vignetteCorner (light at the ASI071's corner; 1 or absent = none), tempC (sensor, deg C), dark (equipment.js DARK; absent = none) }
 * Returns { w, h, data: Uint16Array (16-bit ADU, row 0 at the top), bayer (pattern of the binned frame or null), stats }.
 */
export function makeFrame(job) {
  const { cam, tel, bin, gain, exposure: T } = job;
  const type = job.type || 'light', lit = type === 'light', train = job.train || null;
  const FW = cam.w, FH = cam.h, roi = job.roi || { x: 0, y: 0, w: FW, h: FH }, X0 = roi.x, Y0 = roi.y;       // the sensor, and the part of it wanted
  const W = roi.w, H = roi.h, N = W * H;
  const scale = 2 * Math.atan(cam.pix / 1000 / (2 * job.focal)) * 206264.8;        // arcsec per unbinned pixel
  // inside a bundled field the picture can be no sharper than the survey's own: everything (stars too) takes the wider blur
  const truth = (lit && job.truth) || [];
  const fwSeeing = Math.hypot(fwhmArcsec(job.seeing, tel), job.blurArc || 0), air = Math.max(1, job.airmass) + (job.dimMag || 0) / MODEL.EXTINCTION_K, haloFrac = job.haloFrac || MODEL.HALO_FRAC, fwArc = truth.length ? Math.max(fwSeeing, ...truth.map((t) => truthFwhm(t.meta))) : fwSeeing;
  const fw = fwArc / scale, beta = MODEL.MOFFAT_BETA;
  const alpha = fw / (2 * Math.sqrt(Math.pow(2, 1 / beta) - 1)), norm = (beta - 1) / (Math.PI * alpha * alpha);
  const sig = fw / 2.3548;
  const sub = fw < 1.5 ? 5 : fw < 3 ? 3 : 1;
  const e = new Float32Array(N);
  const part = (P) => (v, out) => { if (!P(v, out)) return null; out[0] -= X0; out[1] -= Y0; return out; };
  const P0 = lit ? part(makeProjector(job.centre, job.pa, job.focal, cam.pix, FW, FH)) : null;
  const P1 = lit ? part(makeProjector(job.centreEnd || job.centre, job.pa, job.focal, cam.pix, FW, FH)) : null;
  const pattern = cam.color ? cam.bayer : null;
  const opts = { tel, reducerT: job.reducerT, airmass: job.dimMag ? air : job.airmass, ...(job.skyBV === undefined ? {} : { skyBV: job.skyBV }) };
  const p = [0, 0], q = [0, 0], v = [0, 0, 0];
  const halo = REALISM.halo, hb = MODEL.HALO_BETA, hAlpha = MODEL.HALO_FWHM * fw / (2 * Math.sqrt(Math.pow(2, 1 / hb) - 1)), hNorm = (hb - 1) / (Math.PI * hAlpha * hAlpha);
  let drawn = 0, haloed = 0;
  const none = { n: 0 }, S = lit ? job.stars : none, Pt = (lit && job.points) || none, kRad = job.focal / (cam.pix / 1000);
  const bodies = ((lit && job.bodies) || []).filter((b) => b.id !== 'Sun');        // the Sun is refused by the safety gate, and never drawn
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
    const hTot = halo ? haloFrac * Fmax : 0, withHalo = hTot * hNorm * Math.pow(1 + 9, -hb) > 0.05;
    const coreK = withHalo ? 1 - haloFrac : 1;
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
      const ia2 = 1 / (hAlpha * hAlpha), K = [F[0] * haloFrac * hNorm, F[1] * haloFrac * hNorm, F[2] * haloFrac * hNorm];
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
    const kk = collectingArea(tel) * MODEL.OPTICS_T * (job.reducerT || 1) * Math.pow(10, -0.4 * MODEL.EXTINCTION_K * air) * T * scale * scale;
    const c0 = job.centre, c1 = job.centreEnd || job.centre;
    truthCover = addTruth(e, truth, { cam, pattern, W, H, midX: FW / 2 - X0, midY: FH / 2 - Y0, k: job.focal / (cam.pix / 1000), c0, c1, basis0: cameraBasis(c0, job.pa), basis1: cameraBasis(c1, job.pa), kk, fw: fwArc });
  }
  // planets and the Moon
  let discs = [];
  if (bodies.length) {
    const el = (b) => planetRate(cam, b.mag, b.refl, opts).map((x) => x * T), basis = cameraBasis(job.centre, job.pa);
    for (const b of bodies) { b.F = el(b); for (const m of b.front || []) m.F = starRate(cam, m.mag, m.bv, opts).map((x) => x * T); }
    discs = addDiscs(e, bodies, { W, H, k: kRad, right: basis.right, up: basis.up, project0: P0, project1: P1, fw, alpha, pattern, channel: bayerChannel, blur, halo: halo ? { frac: haloFrac, alpha: hAlpha } : null });
  }
  // a satellite's trail: its light spread along its path, as wide as a star
  if (lit && job.sat) {
    const F = starRate(cam, MODEL.SAT_V, 0.65, opts).map((x) => x * scale / (MODEL.SAT_SPEED * 3600)), a = job.sat.angle * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), R = 4.5 * sig, g0 = 1 / (Math.sqrt(2 * Math.PI) * sig);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = (y + Y0 + 0.5 - job.sat.y) * ux - (x + X0 + 0.5 - job.sat.x) * uy; if (d < R && d > -R) e[y * W + x] += F[pattern ? bayerChannel(pattern, x, y) : 0] * g0 * Math.exp(-0.5 * d * d / (sig * sig)); }
  }
  // sky (or the light panel), the optical train, dark current, photon noise, full well, read noise, gain, offset, ADC: written in place as 16-bit numbers
  const mu = lit ? skyRate(cam, job.skyMu, scale, opts) : type === 'flat' ? panelRate(cam, scale, opts) : [0, 0, 0];
  const sky = mu.map((x) => x * T);
  const mm = cam.pix / 1000, dark = REALISM.dark && job.dark ? darkRate(cam, job.tempC, job.dark) * T : 0;
  const vig = REALISM.vignetting && job.vignetteCorner && job.vignetteCorner < 1 ? (1 - job.vignetteCorner) / (MODEL.VIGNETTE_REF_MM / mm) ** 2 : 0;
  const axis = axisOnSensor(train), vx = FW / 2 + axis[0] / mm - X0, vy = FH / 2 + axis[1] / mm - Y0;
  // the dust's shadows, in this part's pixels
  const shadows = train ? dustOnSensor(train).map((d) => ({ x: FW / 2 + d.x / mm - X0, y: FH / 2 + d.y / mm - Y0, ro: d.outer / 2 / mm, ri: d.inner / 2 / mm, soft: Math.max(0.7, d.size / 2 / mm), depth: d.depth })) : [];
  const prnu = train && train.prnu !== false ? MODEL.PRNU : 0, own = train ? train.seed >>> 0 : 0, glow = train && train.glow ? train.glow : null, gAt = glow ? [glow.at[0] * FW, glow.at[1] * FH, 1 / (glow.reach * FW)] : null;
  const NT = normalTable(), s1 = mix((job.seed || 1) ^ 0x2545f491), sP = mix(own ^ 0x71c9b9d3);
  const g = ePerAdu(cam, gain), rn = readNoise(cam, gain), fwell = cam.fullWell, top = 2 ** cam.bits - 1, up16 = 2 ** (16 - cam.bits);
  const bias = MODEL.BIAS16 / up16, rnA = rn / g, ig = 1 / g, fixed = train && train.pattern !== false;
  const colP = new Float32Array(W); if (fixed) for (let x = 0; x < W; x++) colP[x] = MODEL.PATTERN_COL * rnA * NT[mix(own + 7 * (x + X0) + 0x1b873593 | 0) >>> 16];
  // trees and the wall in front of the telescope: far out of focus, so a soft edge; `tz`: the zenith's direction in the frame (x right, y down)
  const tree = lit && job.tree ? job.tree : null, tzA = tree ? (tree.up - job.pa) * D2R : 0, tz = [-Math.sin(tzA), -Math.cos(tzA)], treeAt = tree ? tree.above * D2R * kRad : 0, soft = 0.04 * D2R * kRad;
  // hot pixels: their extra dark current (not vignetted: it is made in the pixel)
  const hot = dark && !(train && train.hot === false) ? hotPixels(cam, job.dark.hotFraction) : null;
  let hk = 0; if (hot) { let lo = 0, hi = hot.idx.length; while (lo < hi) { const m = (lo + hi) >> 1; if (hot.idx[m] < Y0 * FW) lo = m + 1; else hi = m; } hk = lo; }
  const hits = job.cosmics && T > 0 ? cosmicHits(cam, T, job.seed || 1) : null;
  const chan = pattern ? [0, 1, 2, 3].map((k) => bayerChannel(pattern, k & 1, k >> 1)) : [0, 0, 0, 0];
  const out = new Uint16Array(e.buffer, 0, N);        // the same memory, read ahead of where it is written
  const thru = new Float32Array(W), made = new Float32Array(W);
  let saturated = 0;
  for (let y = 0, i = 0; y < H; y++) {
    const row = (y & 1) * 2, dy2 = (y + 0.5 - vy) ** 2, i0 = (y + Y0) * FW + X0;
    // this row's light getting through (vignetting, dust) and what the sensor itself makes (dark current, hot pixels, glow)
    if (vig) for (let x = 0; x < W; x++) thru[x] = Math.max(0.2, 1 - vig * ((x + 0.5 - vx) ** 2 + dy2)); else thru.fill(1);
    for (const d of shadows) {
      const dy = y + 0.5 - d.y, R = d.ro + d.soft; if (dy > R || dy < -R) continue;
      const half = Math.sqrt(R * R - dy * dy), xa = Math.max(0, Math.floor(d.x - half)), xb = Math.min(W - 1, Math.ceil(d.x + half));
      for (let x = xa; x <= xb; x++) { const r = Math.sqrt((x + 0.5 - d.x) ** 2 + dy * dy); thru[x] *= 1 - d.depth * ramp((d.ro - r) / d.soft) * ramp((r - d.ri) / d.soft); }
    }
    if (tree) for (let x = 0; x < W; x++) {
      const dx = x + X0 + 0.5 - FW / 2, dy = y + Y0 + 0.5 - FH / 2, up = dx * tz[0] + dy * tz[1], along = (dx * tz[1] - dy * tz[0]) / kRad / D2R, rough = 0.03 * Math.sin(along * 31 + 1) + 0.02 * Math.sin(along * 83) + 0.012 * Math.sin(along * 190 + 2);
      thru[x] *= 1 - 0.97 * ramp((treeAt + rough * D2R * kRad - up) / soft);
    }
    made.fill(dark);
    if (hot) { while (hk < hot.idx.length && hot.idx[hk] < i0) hk++; while (hk < hot.idx.length && hot.idx[hk] < i0 + W) { made[hot.idx[hk] - i0] += hot.mult[hk] * dark; hk++; } }
    if (glow && T > 0) {
      const dy = (y + Y0 + 0.5 - gAt[1]) ** 2, at = (x) => glow.rate * T * Math.exp(-Math.sqrt((x + X0 + 0.5 - gAt[0]) ** 2 + dy) * gAt[2]);
      for (let x = 0; x < W; x += 16) { const a = at(x), b = (at(x + 16) - a) / 16, n = Math.min(16, W - x); for (let k = 0; k < n; k++) made[x + k] += a + b * k; }
    }
    const rowP = bias + (fixed ? MODEL.PATTERN_ROW * rnA * NT[mix(own + 11 * (y + Y0) + 0x52dce729 | 0) >>> 16] : 0);
    saturated += sensorRow(e, out, i, W, i0, thru, made, colP, sky[chan[row]], sky[chan[row + 1]], prnu, s1, sP, fwell, ig, rnA, rowP, top, up16, NT, hits && hits.size ? hits : null);
    i += W;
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
  return { w, h, data, bayer: pattern, stats: { starsDrawn: drawn, haloStars: haloed, saturatedPixels: saturated, pixels: N, skyE: sky, darkE: dark, ePerAdu: g, readNoise: rn, fwhmPx: fw, fwhmArcsec: fwArc, fwhmSeeing: fwSeeing, scale, truthCover, discs } };
}

/** Electrons per second and pixel in each channel from the light panel that flat frames are taken of. */
export function panelRate(cam, scaleArcsec, { tel, reducerT = 1 }) {
  return starRate(cam, MODEL.PANEL_MU, MODEL.PANEL_BV, { tel, reducerT, airmass: 1 }).map((x) => x * Math.pow(10, 0.4 * MODEL.EXTINCTION_K) * scaleArcsec * scaleArcsec);
}
/** The cosmic-ray hits of an exposure over the whole sensor: pixel number -> electrons (short straight tracks, always the same for the seed). */
export function cosmicHits(cam, T, seed) {
  const r = rng(mixSeed(seed, 0x3c6ef372)), out = new Map(), W = cam.w, H = cam.h, mean = MODEL.COSMIC_RATE * W * H * (cam.pix * 1e-4) ** 2 * T / 60;
  let n = 0; if (mean < 50) { let p = Math.exp(-mean), s = p; const u = r(); while (u > s && n < 400) { n++; p *= mean / n; s += p; } } else n = Math.round(mean + Math.sqrt(mean) * NORMALS(r));
  for (let k = 0; k < n; k++) {
    let x = r() * W, y = r() * H; const a = 2 * Math.PI * r(), len = 1 + Math.floor(7 * r() ** 2), E = MODEL.COSMIC_E[0] * (MODEL.COSMIC_E[1] / MODEL.COSMIC_E[0]) ** r();
    for (let t = 0; t < len; t++, x += Math.cos(a), y += Math.sin(a)) if (x >= 0 && y >= 0 && x < W && y < H) { const i = Math.floor(y) * W + Math.floor(x); out.set(i, (out.get(i) || 0) + Math.round(E * (0.6 + 0.8 * r()))); }
  }
  return out;
}
const NORMALS = (r) => normalTable()[Math.floor(r() * 65536)];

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
