// observe/picture.js: from the numbers of a frame to the pixels of a picture, fast enough to follow a hand. Pure (no DOM): the
// frame viewer, the saving worker (observe/saveworker.js) and tools/check-observe.mjs use the same code.
//  * cellsOf: a mosaic's 2 x 2 cells, each as one [red, green, blue] (green: the mean of its two pixels). Made once per frame,
//    when color is first asked for (24 MB for 4944 x 3284). Zoomed out, the mean of these cells over a screen pixel is what
//    debayering every pixel and then shrinking gives.
//  * shrink: the part of the frame in view, one number per screen pixel (three in color), NOT white-balanced: raw camera pixels
//    or debayered ones when zoomed in, means over blocks when zoomed out.
//  * White balance and stretch together are one table per color (balancedTable), so changing either only looks the shrunk
//    numbers up again (paint). The histogram is counted once and its values moved in the same way (balanceCounts).
//  * renderRows: every camera pixel, a strip of rows at a time, for the saved files.
import { bayerChannel } from './model.js';
import { demosaicAt, balance } from './color.js';

/** The frame's 2 x 2 cells: { w, h, data } with 3 numbers a cell. An odd last row or column makes a cell of what there is. */
export function cellsOf(data, w, h, pattern) {
  const cw = (w + 1) >> 1, ch = (h + 1) >> 1, out = new Uint16Array(cw * ch * 3), fw = w >> 1, fh = h >> 1;
  const at = [[], [], []]; for (let k = 0; k < 4; k++) at[bayerChannel(pattern, k & 1, k >> 1)].push((k >> 1) * w + (k & 1));
  const r0 = at[0][0], g0 = at[1][0], g1 = at[1][1], b0 = at[2][0];
  for (let y = 0; y < fh; y++) for (let x = 0, p = 2 * y * w, o = 3 * y * cw; x < fw; x++, p += 2, o += 3) {
    out[o] = data[p + r0]; out[o + 1] = (data[p + g0] + data[p + g1] + 1) >> 1; out[o + 2] = data[p + b0];
  }
  if (cw > fw || ch > fh) {
    const px = [0, 0, 0];
    for (let y = 0; y < ch; y++) for (let x = y < fh ? fw : 0; x < cw; x++) { demosaicAt(data, w, h, pattern, 2 * x, 2 * y, px); for (let c = 0; c < 3; c++) out[3 * (y * cw + x) + c] = px[c] + 0.5; }
  }
  return { w: cw, h: ch, data: out };
}

/** Histograms [red, green, blue] of the cells, not balanced: 65,536 counts each, from a sample of at most about a million cells. */
export function cellCounts(cells) {
  const step = Math.max(1, Math.floor(Math.sqrt(cells.w * cells.h / 6e5))), [R, G, B] = [0, 1, 2].map(() => new Uint32Array(65536)), d = cells.data;
  for (let y = 0; y < cells.h; y += step) for (let x = 0, o = 3 * y * cells.w; x < cells.w; x += step, o += 3 * step) { R[d[o]]++; G[d[o + 1]]++; B[d[o + 2]]++; }
  return [R, G, B];
}
/** The same histogram after white balance: each value's count moved to where the balance puts that value. */
export function balanceCounts(counts, gain, offset) {
  if (gain === 1) return counts;
  const out = new Uint32Array(65536);
  for (let v = 0; v < 65536; v++) if (counts[v]) out[Math.round(balance(v, gain, offset))] += counts[v];
  return out;
}
/** White balance, then the stretch's table, as one table: camera number -> screen value 0 to 255. */
export function balancedTable(lut, gain, offset) {
  if (gain === 1) return lut;
  const out = new Uint8Array(65536); for (let v = 0; v < 65536; v++) out[v] = lut[Math.round(balance(v, gain, offset))];
  return out;
}

/** Pixels x0 to x1 (not included) of row y debayered as demosaicAt does it, to whole numbers: out[0..] = r, g, b, r, g, b ... */
export function demosaicRow(data, w, h, pattern, y, x0, x1, out) {
  const px = [0, 0, 0], slow = (x) => { demosaicAt(data, w, h, pattern, x, y, px); const o = 3 * (x - x0); for (let c = 0; c < 3; c++) out[o + c] = px[c] + 0.5; };
  if (y < 1 || y >= h - 1) { for (let x = x0; x < x1; x++) slow(x); return; }
  const a = Math.max(x0, 1), b = Math.min(x1, w - 1);
  for (let x = x0; x < Math.min(a, x1); x++) slow(x);
  for (let first = a; first < Math.min(a + 2, b); first++) {                // the row's two kinds of pixel, one after the other
    const own = bayerChannel(pattern, first, y), across = bayerChannel(pattern, first + 1, y), down = bayerChannel(pattern, first, y + 1);
    for (let x = first, p = y * w + first, o = 3 * (first - x0); x < b; x += 2, p += 2, o += 6) {
      out[o + own] = data[p];
      if (own === 1) { out[o + across] = (data[p - 1] + data[p + 1] + 1) >> 1; out[o + down] = (data[p - w] + data[p + w] + 1) >> 1; }
      else { out[o + 1] = (data[p - 1] + data[p + 1] + data[p - w] + data[p + w] + 2) >> 2; out[o + 2 - own] = (data[p - w - 1] + data[p - w + 1] + data[p + w - 1] + data[p + w + 1] + 2) >> 2; }
    }
  }
  for (let x = Math.max(b, x0); x < x1; x++) slow(x);
}

/** out[x] = the sum of `rows` rows of d from place p, a row every `stride` (up to three rows a pass: the frame is large). */
function addRows(d, p, stride, rows, out) {
  const n = out.length, q = p + stride, r = q + stride;
  if (rows === 1) for (let x = 0; x < n; x++) out[x] = d[p + x];
  else if (rows === 2) for (let x = 0; x < n; x++) out[x] = d[p + x] + d[q + x];
  else for (let x = 0; x < n; x++) out[x] = d[p + x] + d[q + x] + d[r + x];
  let k = Math.min(3, rows);
  for (; k + 1 < rows; k += 2) { const a = p + k * stride, b = a + stride; for (let x = 0; x < n; x++) out[x] += d[a + x] + d[b + x]; }
  if (k < rows) { const a = p + k * stride; for (let x = 0; x < n; x++) out[x] += d[a + x]; }
}

/**
 * The view as numbers: Wc x Hc screen pixels, z of them to a camera pixel, the camera's (cx, cy) in the middle.
 * cells: cellsOf(frame) for a color picture, null for the raw numbers in gray. `into`: an earlier view's px, to write over. Returns { nc: 1 or 3 numbers a pixel, px, Wc, Hc,
 * i0, i1, j0, j1: the screen pixels inside the frame, copy[j]: row j is the same as the row above }.
 */
export function shrink({ data, w, h, bayer }, cells, { cx, cy, z }, Wc, Hc, into = null) {
  const nc = cells ? 3 : 1, N = Wc * Hc * nc, px = into && into.length === N ? into : new Uint16Array(N), copy = new Uint8Array(Hc), x0 = cx - Wc / 2 / z, y0 = cy - Hc / 2 / z;
  const span = (o, n, size) => {                       // the screen pixels whose middle is in the frame, and the camera pixels of each
    const A = new Int32Array(n), B = new Int32Array(n); let i0 = n, i1 = 0;
    for (let i = 0; i < n; i++) {
      const m = o + (i + 0.5) / z; if (m < 0 || m >= size) continue;
      const a = Math.floor(o + i / z), b = Math.max(a + 1, Math.floor(o + (i + 1) / z));
      A[i] = Math.min(size - 1, Math.max(0, a)); B[i] = Math.max(A[i] + 1, Math.min(size, b)); if (i < i0) i0 = i; i1 = i + 1;
    }
    return [A, B, Math.min(i0, i1), i1];
  };
  const [XA, XB, i0, i1] = span(x0, Wc, w), [YA, YB, j0, j1] = span(y0, Hc, h);
  if (bayer && !cells && z < 1) {                      // a mosaic shrunk: whole 2 x 2 cells only, or uneven shares of the colors draw a grid that is not there
    for (const [A, B, a, b, size] of [[XA, XB, i0, i1, w], [YA, YB, j0, j1, h]]) for (let i = a; i < b; i++) { A[i] &= ~1; B[i] = Math.min(size, (B[i] + 1) & ~1); }
  }
  const out = { nc, px, Wc, Hc, i0, i1, j0, j1, copy };
  if (i0 >= i1 || j0 >= j1) return out;
  const xa = XA[i0], xb = XB[i1 - 1];                  // the camera columns in view
  const line = cells ? new Uint16Array(3 * (xb - xa)) : null, ca = xa >> 1, cb = cells ? (xb + 1) >> 1 : 0;
  const sum = new Uint32Array(cells ? 3 * (cb - ca) : xb - xa);
  for (let j = j0; j < j1; j++) {
    const ya = YA[j], yb = YB[j], row = j * Wc * nc;
    if (j > j0 && ya === YA[j - 1] && yb === YB[j - 1]) { px.copyWithin(row, row - Wc * nc, row); copy[j] = 1; continue; }
    if (!cells) {
      if (yb - ya === 1 && z >= 1) { const p = ya * w; for (let i = i0; i < i1; i++) px[row + i] = data[p + XA[i]]; continue; }
      addRows(data, ya * w + xa, w, yb - ya, sum);
      for (let i = i0; i < i1; i++) { let s = 0; const a = XA[i] - xa, b = XB[i] - xa; for (let x = a; x < b; x++) s += sum[x]; px[row + i] = s / ((b - a) * (yb - ya)) + 0.5; }
      continue;
    }
    // color. One camera pixel to a screen pixel (or less): that pixel, debayered. More: the mean of the cells the block touches
    const fine = yb - ya === 1; if (fine) demosaicRow(data, w, h, bayer, ya, xa, xb, line);
    const va = ya >> 1, vb = (yb + 1) >> 1, d = cells.data, allFine = fine && z >= 1;
    if (!allFine) addRows(d, 3 * (va * cells.w + ca), 3 * cells.w, vb - va, sum);
    for (let i = i0, o = row + 3 * i0; i < i1; i++, o += 3) {
      const a = XA[i], b = XB[i];
      if (fine && b - a === 1) { const p = 3 * (a - xa); px[o] = line[p]; px[o + 1] = line[p + 1]; px[o + 2] = line[p + 2]; continue; }
      const ka = (a >> 1) - ca, kb = ((b + 1) >> 1) - ca, k = 1 / ((kb - ka) * (vb - va)); let r = 0, g = 0, l = 0;
      for (let p = 3 * ka; p < 3 * kb; p += 3) { r += sum[p]; g += sum[p + 1]; l += sum[p + 2]; }
      px[o] = r * k + 0.5; px[o + 1] = g * k + 0.5; px[o + 2] = l * k + 0.5;
    }
  }
  return out;
}

const OPAQUE = 0xff000000, OUTSIDE = 0xff1a1a1a;       // outside the frame: a dark gray, so its edges show
/** Three 0-to-255 tables as 32-bit ones that make an image's pixel (red lowest, as canvas keeps it): gray uses the green one. */
function packed(tables, gray) {
  const make = (t, k) => { const out = new Uint32Array(65536); for (let v = 0; v < 65536; v++) out[v] = OPAQUE | t[v] * k; return out; };
  return gray ? [make(tables[1], 0x10101)] : tables.map((t, c) => make(t, 1 << (8 * c)));
}

/** The shrunk view through the tables [red, green, blue] into out (a Uint32Array over an ImageData of the same size). */
export function paint({ nc, px, Wc, Hc, i0, i1, j0, j1, copy }, tables, out) {
  const [R, G, B] = packed(tables, nc === 1);
  for (let j = 0; j < Hc; j++) {
    const row = j * Wc;
    if (j < j0 || j >= j1) { out.fill(OUTSIDE, row, row + Wc); continue; }
    if (copy[j]) { out.copyWithin(row, row - Wc, row); continue; }
    out.fill(OUTSIDE, row, row + i0); out.fill(OUTSIDE, row + i1, row + Wc);
    if (nc === 1) for (let i = row + i0; i < row + i1; i++) out[i] = R[px[i]];
    else for (let i = row + i0, o = 3 * i; i < row + i1; i++, o += 3) out[i] = R[px[o]] | G[px[o + 1]] | B[px[o + 2]];
  }
}

/** Camera rows y0 to y1 and columns x0 to x1 (not included) through the tables into out (32-bit pixels, `stride` a row, from `at`). */
export function renderRows({ data, w, h, bayer }, color, tables, [x0, y0, x1, y1], out, at = 0, stride = x1 - x0) {
  const [R, G, B] = packed(tables, !color), n = x1 - x0, line = color ? new Uint16Array(3 * n) : null;
  for (let y = y0; y < y1; y++) {
    const o = at + (y - y0) * stride;
    if (!color) { const p = y * w + x0; for (let i = 0; i < n; i++) out[o + i] = R[data[p + i]]; continue; }
    demosaicRow(data, w, h, bayer, y, x0, x1, line);
    for (let i = 0, k = 0; i < n; i++, k += 3) out[o + i] = R[line[k]] | G[line[k + 1]] | B[line[k + 2]];
  }
}

/** The whole picture onto a canvas (or OffscreenCanvas) of the frame's size, in strips; `rest(done)` is awaited between them. */
export async function renderTo(canvas, frame, color, tables, rest) {
  const { w, h } = frame, ctx = canvas.getContext('2d', { alpha: false }), rows = 128, img = ctx.createImageData(w, rows), out = new Uint32Array(img.data.buffer);
  for (let y = 0; y < h; y += rows) {
    renderRows(frame, color, tables, [0, y, w, Math.min(h, y + rows)], out);
    ctx.putImageData(img, 0, y); await rest(Math.min(1, (y + rows) / h));
  }
}

/** A small picture made of 16 tiles from all over the frame, to foretell how big a file will be: { size, out, share of the frame }. */
export function sampleTiles(frame, color, tables, tile = 128) {
  const t = Math.min(tile, frame.w >> 2, frame.h >> 2), size = 4 * t, out = new Uint32Array(size * size);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = Math.floor((i + 0.5) * frame.w / 4 - t / 2), y = Math.floor((j + 0.5) * frame.h / 4 - t / 2);
    renderRows(frame, color, tables, [x, y, x + t, y + t], out, j * t * size + i * t, size);
  }
  return { size, out, share: size * size / (frame.w * frame.h) };
}
