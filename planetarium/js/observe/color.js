// observe/color.js: the color camera's step from raw mosaic to color picture, as camera software does it. Pure (no DOM): the
// frame viewer and tools/check-observe.mjs use the same code.
//  * Debayer: standard bilinear demosaicing. Each pixel keeps its own color; each missing color is the mean of the pixels of
//    that color in the 3 x 3 block round it (for RGGB: green at a red pixel = its 4 neighbors; red at a green pixel = its 2;
//    red at a blue pixel = the 4 diagonal ones). Exact for light that changes in a straight line across the block.
//  * White balance: each channel's distance above the camera's offset times a gain. "Balance on the background" sets red's and
//    blue's gains so that the median of each channel (the sky, in most frames) sits as far above the offset as green's.
import { bayerChannel } from './model.js';

/** The [r, g, b] of pixel (x, y) of a raw mosaic (data: w x h, top row first; pattern such as 'RGGB'), bilinear. */
export function demosaicAt(data, w, h, pattern, x, y, out = [0, 0, 0]) {
  const s = [0, 0, 0], n = [0, 0, 0];
  const own = bayerChannel(pattern, x, y);
  for (let j = -1; j <= 1; j++) {
    const yy = y + j; if (yy < 0 || yy >= h) continue;
    for (let i = -1; i <= 1; i++) {
      const xx = x + i; if (xx < 0 || xx >= w) continue;
      const c = bayerChannel(pattern, xx, yy); s[c] += data[yy * w + xx]; n[c]++;
    }
  }
  for (let c = 0; c < 3; c++) out[c] = c === own ? data[y * w + x] : n[c] ? s[c] / n[c] : 0;
  return out;
}

/** The whole picture debayered: {r, g, b} Float32Arrays of w x h. */
export function demosaic(data, w, h, pattern) {
  const r = new Float32Array(w * h), g = new Float32Array(w * h), b = new Float32Array(w * h), px = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { demosaicAt(data, w, h, pattern, x, y, px); const i = y * w + x; r[i] = px[0]; g[i] = px[1]; b[i] = px[2]; }
  return { r, g, b };
}

/** The median of each channel's pixels in a raw mosaic (a sample of at most about a million pixels). */
export function channelMedians(data, w, h, pattern) {
  const step = Math.max(1, Math.floor(Math.sqrt(w * h / 1e6))) * 2;          // whole 2 x 2 cells
  const hs = [new Uint32Array(65536), new Uint32Array(65536), new Uint32Array(65536)], n = [0, 0, 0];
  for (let y = 0; y + 1 < h; y += step) for (let x = 0; x + 1 < w; x += step) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = bayerChannel(pattern, x + i, y + j); hs[c][data[(y + j) * w + x + i]]++; n[c]++; }
  return hs.map((hist, c) => { let k = 0; for (let v = 0; v < 65536; v++) { k += hist[v]; if (k > n[c] / 2) return v; } return 65535; });
}

/** Gains [red, green, blue] that bring each channel's median to green's height above the offset (green's gain stays 1). */
export function backgroundGains(data, w, h, pattern, offset) {
  const m = channelMedians(data, w, h, pattern), g = m[1] - offset;
  return m.map((v, c) => (c === 1 || v - offset <= 0 || g <= 0 ? 1 : g / (v - offset)));
}

/** A value after white balance: offset + gain x (value - offset), within 0 to 65535. */
export const balance = (v, gain, offset) => { const x = offset + gain * (v - offset); return x < 0 ? 0 : x > 65535 ? 65535 : x; };
