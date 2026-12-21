// observe/model.js: THE IMAGE MODEL of the observing simulator. Every assumption is in this one file (OBSERVE.md lists them).
// Pure: no DOM, no imports, so the page, a Web Worker (observe/worker.js) and tools/check-observe.mjs all run the same code.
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
// Not modeled (stage 1): dark current and amp glow, hot pixels, flat-field vignetting and dust, cosmic rays, tracking errors,
// wind, clouds, focus, the Moon's light, satellites, the galaxies and nebulae themselves (only stars are drawn).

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
};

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

/** Project a J2000 unit vector into the camera: x right, y down, in unbinned pixels from the top-left corner. The frame's
 *  top side points to position angle `pa` (degrees, north through east); with pa 0 north is up and EAST IS LEFT, as on the
 *  sky (a Schmidt-Cassegrain with the camera straight behind it turns the image but does not mirror it). Gnomonic (a lens
 *  without distortion). Returns null for a direction behind the camera. */
export function makeProjector(c, pa, focalMm, pixUm, W, H) {
  const zx = -c[1], zy = c[0]; let r = Math.hypot(zx, zy);
  const e = r > 1e-12 ? [zx / r, zy / r, 0] : [0, 1, 0];
  const n = [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]];
  const cp = Math.cos(pa * Math.PI / 180), sp = Math.sin(pa * Math.PI / 180);
  const up = [n[0] * cp + e[0] * sp, n[1] * cp + e[1] * sp, n[2] * cp + e[2] * sp];
  const right = [n[0] * sp - e[0] * cp, n[1] * sp - e[1] * cp, n[2] * sp - e[2] * cp];
  const k = focalMm / (pixUm / 1000);
  return (v, out) => {
    const d = v[0] * c[0] + v[1] * c[1] + v[2] * c[2];
    if (d <= 1e-6) return null;
    out[0] = W / 2 + k * (v[0] * right[0] + v[1] * right[1] + v[2] * right[2]) / d;
    out[1] = H / 2 - k * (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / d;
    return out;
  };
}

/**
 * Make a frame. job = {
 *   cam (equipment.js camera), tel (TELESCOPE), focal (mm), reducerT, bin, gain, exposure (s), pa (deg, top of frame),
 *   centre (J2000 unit vector at the start), centreEnd (where the frame's centre has drifted to by the end; = centre when tracking),
 *   stars: {n, vec (3n), v (V mag), bv}, skyMu (mag/arcsec^2), seeing (arcsec), airmass, seed }
 * Returns { w, h, data: Uint16Array (16-bit ADU, row 0 at the top), bayer (pattern of the binned frame or null), stats }.
 */
export function makeFrame(job) {
  const { cam, tel, bin, gain, exposure: T } = job;
  const W = cam.w, H = cam.h, N = W * H;
  const scale = 2 * Math.atan(cam.pix / 1000 / (2 * job.focal)) * 206264.8;        // arcsec per unbinned pixel
  const fw = fwhmArcsec(job.seeing, tel) / scale, beta = MODEL.MOFFAT_BETA;
  const alpha = fw / (2 * Math.sqrt(Math.pow(2, 1 / beta) - 1)), norm = (beta - 1) / (Math.PI * alpha * alpha);
  const sig = fw / 2.3548;
  const sub = fw < 1.5 ? 5 : fw < 3 ? 3 : 1;
  const e = new Float32Array(N);
  const P0 = makeProjector(job.centre, job.pa, job.focal, cam.pix, W, H);
  const P1 = makeProjector(job.centreEnd || job.centre, job.pa, job.focal, cam.pix, W, H);
  const pattern = cam.color ? cam.bayer : null;
  const opts = { tel, reducerT: job.reducerT, airmass: job.airmass };
  const p = [0, 0], q = [0, 0], v = [0, 0, 0];
  let drawn = 0;
  const S = job.stars;
  for (let i = 0; i < S.n; i++) {
    v[0] = S.vec[3 * i]; v[1] = S.vec[3 * i + 1]; v[2] = S.vec[3 * i + 2];
    if (!P0(v, p) || !P1(v, q)) continue;
    const rate = starRate(cam, S.v[i], S.bv[i], opts);
    const F = [rate[0] * T, rate[1] * T, rate[2] * T], Fmax = Math.max(F[0], F[1], F[2]);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.25 * fw) {
      // tracked: a Moffat disc. Radius where a pixel would get under 0.02 electrons.
      const R = Math.min(600, alpha * Math.pow(Math.max(1, Fmax * norm / 0.02), 1 / (2 * beta)));
      const x0 = Math.max(0, Math.floor(p[0] - R)), x1 = Math.min(W - 1, Math.ceil(p[0] + R)), y0 = Math.max(0, Math.floor(p[1] - R)), y1 = Math.min(H - 1, Math.ceil(p[1] + R));
      if (x0 > x1 || y0 > y1) continue;
      drawn++;
      const ia2 = 1 / (alpha * alpha), w8 = 1 / (sub * sub);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          let f = 0;
          if (sub === 1) { const dx = x + 0.5 - p[0], dy = y + 0.5 - p[1]; f = norm * Math.pow(1 + (dx * dx + dy * dy) * ia2, -beta); }
          else for (let a = 0; a < sub; a++) for (let b = 0; b < sub; b++) { const dx = x + (a + 0.5) / sub - p[0], dy = y + (b + 0.5) / sub - p[1]; f += w8 * norm * Math.pow(1 + (dx * dx + dy * dy) * ia2, -beta); }
          e[y * W + x] += f * F[pattern ? bayerChannel(pattern, x, y) : 0];
        }
      }
    } else {
      // not tracked: the star slid from p to q during the exposure. A Gaussian of the same FWHM moved uniformly:
      // per pixel (F / L) g(across) [Phi((L - s) / sigma) - Phi(-s / sigma)] (s along the path).
      const ux = (q[0] - p[0]) / len, uy = (q[1] - p[1]) / len, R = sig * Math.sqrt(2 * Math.log(Math.max(2, Fmax / len / 0.02)));
      const x0 = Math.max(0, Math.floor(Math.min(p[0], q[0]) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(p[0], q[0]) + R));
      const y0 = Math.max(0, Math.floor(Math.min(p[1], q[1]) - R)), y1 = Math.min(H - 1, Math.ceil(Math.max(p[1], q[1]) + R));
      if (x0 > x1 || y0 > y1) continue;
      drawn++;
      const g0 = 1 / (Math.sqrt(2 * Math.PI) * sig);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - p[0], dy = y + 0.5 - p[1], s = dx * ux + dy * uy, d = -dx * uy + dy * ux;
          if (Math.abs(d) > R || s < -R || s > len + R) continue;
          const f = g0 * Math.exp(-0.5 * d * d / (sig * sig)) * (Phi((len - s) / sig) - Phi(-s / sig)) / len;
          e[y * W + x] += f * F[pattern ? bayerChannel(pattern, x, y) : 0];
        }
      }
    }
  }
  // sky, photon noise, full well, read noise, gain, offset, ADC: written in place as 16-bit numbers
  const sky = skyRate(cam, job.skyMu, scale, opts).map((x) => x * T);
  const r = rng(job.seed || 1), nrm = normals(r);
  // fast standard normals for the per-pixel noise: a table of 65536 (Box-Muller), picked by a fast random 16-bit index
  const NT = new Float32Array(65536); for (let k = 0; k < 65536; k++) NT[k] = nrm();
  let xs = (job.seed * 2654435761 >>> 0) || 0x9e3779b9;
  const fastN = () => { xs ^= xs << 13; xs ^= xs >>> 17; xs ^= xs << 5; return NT[(xs >>> 8) & 65535]; };
  const fastU = () => { xs ^= xs << 13; xs ^= xs >>> 17; xs ^= xs << 5; return (xs >>> 0) / 4294967296; };
  const g = ePerAdu(cam, gain), rn = readNoise(cam, gain), fwell = cam.fullWell, top = 2 ** cam.bits - 1, up16 = 2 ** (16 - cam.bits);
  const bias = MODEL.BIAS16 / up16, rnA = rn / g, ig = 1 / g;
  // the sky alone, per channel: a table of its Poisson distribution when the mean is small (most pixels hold nothing else)
  const skyCdf = sky.map((lam) => { if (lam >= 30) return null; const c = []; let p = Math.exp(-lam), s = p; c.push(s); for (let k = 1; s < 1 - 1e-12 && k < 200; k++) { p *= lam / k; s += p; c.push(s); } return Float64Array.from(c); });
  const chan = pattern ? [0, 1, 2, 3].map((k) => bayerChannel(pattern, k & 1, k >> 1)) : [0, 0, 0, 0];
  const out = new Uint16Array(e.buffer, 0, N);        // the same memory, read ahead of where it is written
  let saturated = 0;
  for (let y = 0, i = 0; y < H; y++) {
    const row = (y & 1) * 2;
    for (let x = 0; x < W; x++, i++) {
      const ch = chan[row + (x & 1)], star = e[i], lam = star + sky[ch];
      let el;
      if (lam >= 30) { el = Math.round(lam + Math.sqrt(lam) * fastN()); if (el < 0) el = 0; }
      else if (star === 0 && skyCdf[ch]) { const c = skyCdf[ch], u = fastU(); el = 0; while (el < c.length - 1 && u > c[el]) el++; }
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
  return { w, h, data, bayer: pattern, stats: { starsDrawn: drawn, saturatedPixels: saturated, skyE: sky, ePerAdu: g, readNoise: rn, fwhmPx: fw, scale } };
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
