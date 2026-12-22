// imaging/calibrate.js: the correction frames. Makes master bias, dark and flat frames from sets of frames, and calibrates lights with them.
//
// SELF-CONTAINED: no DOM, no imports but its companion imaging/stack.js (which has none), plain ES module. The same file runs in a browser page,
// in a worker and in Node, and is meant to be copied UNCHANGED, with stack.js, into telescope-control. Tests: planetarium/tools/observe/calibrate.test.mjs.
//
// THE FRAMES are typed arrays of w x h numbers (camera units, ADU), top row first. A color camera's frame is its RAW MOSAIC: everything here works
// before debayering, because each pixel has its own dark current, its own dust and its own sensitivity, and debayering would mix neighbors.
//   bias    no light, no time:         offset
//   dark    no light, some time:       offset + dark current
//   flat    an evenly lit field:       offset + dark current + light x (what the optics and pixels do to it)
//   light   the sky:                   offset + dark current + sky x (the same)
// so   calibrated = (light - dark) / flat,   the flat with its own offset taken off and divided by its mean.
// Nothing here checks that the frames belong together: a dark of another length or temperature is subtracted just the same.
//
//   const dark = masterFrame(darks, { w, h }), bias = masterFrame(biases, { w, h });
//   const flat = normalizeFlat(masterFrame(flats, { w, h }), { w, h, bayer: 'RGGB', offset: bias });
//   const good = calibrate(light, { dark, flat: flat.data });
import { combine } from './stack.js';

/** A master frame: the frames combined (options: w, h, method, kappa ... as stack.js combine). Float32Array. */
export const masterFrame = (frames, options) => combine(frames, options).data;

/** Mean of a frame's pixels of each color: [red, green, blue], or [all, all, all] without a Bayer pattern. NaNs are left out. */
export function channelMeans(data, w, h, bayer = null) {
  const which = bayer ? [...bayer].map((c) => 'RGB'.indexOf(c)) : [0, 0, 0, 0], s = [0, 0, 0], n = [0, 0, 0];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const v = data[i]; if (v !== v) continue; const c = which[(y & 1) * 2 + (x & 1)]; s[c] += v; n[c]++; }
  const m = s.map((v, c) => (n[c] ? v / n[c] : NaN)); return bayer ? m : [m[0], m[0], m[0]];
}

/** A master flat ready to divide by: its offset taken off (`offset`: a master bias, or a dark as long as the flats; null: nothing is taken off), then each
 *  color divided by its own mean, so that dividing by it changes neither the brightness nor the color of a picture. Returns { data, level: the means }. */
export function normalizeFlat(flat, { w, h, bayer = null, offset = null } = {}) {
  const out = new Float32Array(flat.length); for (let i = 0; i < out.length; i++) out[i] = offset ? flat[i] - offset[i] : flat[i];
  const level = channelMeans(out, w, h, bayer), which = bayer ? [...bayer].map((c) => 'RGB'.indexOf(c)) : [0, 0, 0, 0], k = level.map((m) => (m > 0 ? 1 / m : 1));
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) out[i] *= k[which[(y & 1) * 2 + (x & 1)]];
  return { data: out, level };
}

/** A calibrated light: (light - dark) / flat, as floating-point numbers (they may be below zero: noise lies on both sides).
 *  dark       a master dark as long as the light; or null
 *  bias       a master bias. Alone: only the offset is taken off. With `dark` and darkScale not 1: bias + (dark - bias) x darkScale is taken off,
 *             for a dark of another length (darkScale = the light's time / the dark's)
 *  flat       a normalized master flat (normalizeFlat); or null. Where it has no light (0.02 or less) the number is left as it is
 *  pedestal   added at the end, for files and screens that cannot show numbers below zero
 *  from       the place in dark, bias and flat of light[0], when `light` is a strip of rows out of a larger frame
 *  out        a Float32Array to write into */
export function calibrate(light, { dark = null, bias = null, darkScale = 1, flat = null, pedestal = 0, from = 0, out = null } = {}) {
  const n = light.length, o = out || new Float32Array(n), scaled = dark && bias && darkScale !== 1;
  for (let i = 0, j = from; i < n; i++, j++) {
    let v = light[i];
    if (scaled) v -= bias[j] + (dark[j] - bias[j]) * darkScale; else if (dark) v -= dark[j]; else if (bias) v -= bias[j];
    if (flat) { const f = flat[j]; if (f > 0.02) v /= f; }
    o[i] = v + pedestal;
  }
  return o;
}
