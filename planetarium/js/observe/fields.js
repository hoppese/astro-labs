// observe/fields.js: the bundled deep-sky fields (data/observe/, made by tools/build_observe_fields.py from the Sloan Digital Sky
// Survey; terms in data/observe/CREDITS.md). Reads the index, finds the fields a frame touches, and reads a field's two PNG files
// (its light at 1.5" and its color at 6") into numbers for model.js. No DOM: the page, the worker and the checks use it. Only
// this site's own files are read (nothing outside).
import { vecRaDec, fieldXY } from './model.js';

const BASE = new URL('../../data/observe/', import.meta.url);
let index = null;

/** The list of fields (fields.json), read once. `read` may be given (the checks read files from disk). */
export async function loadFieldIndex(read = null) {
  if (index) return index;
  const text = read ? await read('fields.json') : await (await fetch(new URL('fields.json', BASE))).text();
  const j = JSON.parse(text);
  for (const f of j.fields) { f.vec = vecRaDec(f.ra, f.dec); f.bandsNm = Object.values(f.bands).map((b) => b.nm); f.halfDiag = Math.SQRT2 * f.n * f.scale / 2 / 206264.8; }
  index = j;
  return j;
}

/** The fields whose pictures may fall within `rad` radians of J2000 unit vector c, nearest first. */
export function fieldsNear(idx, c, rad) {
  const out = [];
  for (const f of idx.fields) {
    const d = Math.acos(Math.max(-1, Math.min(1, c[0] * f.vec[0] + c[1] * f.vec[1] + c[2] * f.vec[2])));
    if (d < rad + f.halfDiag) out.push([d, f]);
  }
  return out.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

/** The bright stars cut out of a field's picture, as the simulator draws them: J2000 unit vectors moved by their proper motion
 *  to the date (`years` since J2000), Gaia G and BP-RP. */
export function fieldStarsOf(f, years) {
  const dt = 2000 + years - 2016, out = [];
  for (const [, ra, dec, pmra, pmdec, g, bprp] of f.stars) {
    const d = dec + dt * pmdec / 3.6e6, a = ra + dt * pmra / 3.6e6 / Math.cos(dec * Math.PI / 180);
    out.push({ vec: vecRaDec(a, d), g, bprp: bprp === null ? NaN : bprp });
  }
  return out;
}

/** Whether a direction lies on a field's picture (a few pixels inside its edge). */
export function onField(f, v, margin = 3) {
  const p = fieldXY(f, v);
  return !!p && p[0] >= margin && p[1] >= margin && p[0] <= f.n - 1 - margin && p[1] <= f.n - 1 - margin;
}

/** A PNG file's pixels: grayscale, 8 or 16 bit, not interlaced (what the build script writes). */
export async function decodePng(buf) {
  const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] !== 0x89 || b[1] !== 0x50) throw new Error('not a PNG file');
  let p = 8, w = 0, h = 0, depth = 0, type = 0;
  const parts = [];
  while (p < b.length) {
    const len = dv.getUint32(p), t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
    if (t === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); depth = b[p + 16]; type = b[p + 17]; if (b[p + 20]) throw new Error('interlaced PNG'); }
    else if (t === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + len));
    else if (t === 'IEND') break;
    p += 12 + len;
  }
  if (type !== 0 || (depth !== 8 && depth !== 16)) throw new Error('PNG type not handled');
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const bpp = depth / 8, stride = w * bpp, img = new Uint8Array(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, o = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? img[o + x - bpp] : 0, up = y ? img[o - stride + x] : 0, c = y && x >= bpp ? img[o - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      img[o + x] = v;
    }
  }
  if (depth === 8) return { w, h, data: img };
  const d16 = new Uint16Array(w * h);
  for (let i = 0; i < w * h; i++) d16[i] = (img[2 * i] << 8) | img[2 * i + 1];
  return { w, h, data: d16 };
}

const TRUTH = new Map();
/** A field's picture, read and decoded once: {meta, q (Uint16Array n x n), color (Uint8Array, g/L then i/L)}. */
export function loadTruth(meta, readBytes = null) {
  let p = TRUTH.get(meta.id);
  if (!p) {
    const get = async (name) => (readBytes ? readBytes(name) : (await fetch(new URL(name, BASE))).arrayBuffer());
    p = Promise.all([get(meta.file).then(decodePng), get(meta.colorFile).then(decodePng)]).then(([L, C]) => {
      if (L.w !== meta.n || L.h !== meta.n) throw new Error('field picture of the wrong size');
      return { meta: { id: meta.id, n: meta.n, scale: meta.scale, cx: meta.cx, cy: meta.cy, ra: meta.ra, dec: meta.dec, encode: meta.encode, colorScale: meta.colorScale, fwhm: meta.fwhm, lines: !!meta.lines, bandsNm: meta.bandsNm || Object.values(meta.bands).map((b) => b.nm) }, q: L.data, color: C.data };
    });
    p.catch(() => TRUTH.delete(meta.id));
    TRUTH.set(meta.id, p);
  }
  return p;
}
