// Tests of js/imaging/stack.js: node --test tools/observe/stack.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { combine, typicalSpread, findStars, matchStars, boxStats, signalToNoise } from '../../js/imaging/stack.js';

let a = 12345; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const noise = (w, h, mean = 1000, sd = 10) => Float32Array.from({ length: w * h }, () => mean + sd * gauss());
const near = (x, y, tol, what) => assert.ok(Math.abs(x - y) <= tol, `${what || ''} ${x} is not within ${tol} of ${y}`);
const sky = (w, h, stars, dx = 0, dy = 0, sd = 10) => { const d = noise(w, h, 1000, sd); for (const [x, y, f] of stars) for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (X >= 0 && Y >= 0 && X < w && Y < h) d[Y * w + X] += f * Math.exp(-((X - x - dx) ** 2 + (Y - y - dy) ** 2) / 8); } return d; };
const STARS = [[30.2, 40.7, 900], [100.4, 22.1, 700], [75.5, 90.3, 500], [140.8, 120.6, 1200], [50.1, 130.2, 400], [120.3, 70.9, 650]];

test('mean, median and clipped mean of plain numbers', () => {
  const f = [1, 2, 3, 4, 100].map((v) => Float32Array.of(v, v)), o = { w: 2, h: 1 };
  assert.equal(combine(f, { ...o, method: 'mean' }).data[0], 22);
  assert.equal(combine(f, { ...o, method: 'median' }).data[0], 3);
  const c = combine(f, { ...o, method: 'sigma', floor: 0 }); assert.equal(c.data[0], 2.5); assert.equal(c.rejected, 2);
  assert.equal(combine(f.slice(0, 4), { ...o, method: 'median' }).data[1], 2.5);
});
test('noise falls as one over the square root of the number of frames; the median is 1.25 times noisier', () => {
  const w = 120, h = 100, f = Array.from({ length: 36 }, () => noise(w, h)), sd = (m, n) => boxStats(combine(f.slice(0, n), { w, h, method: m }).data, w, h, { x: 0, y: 0, w, h })[0].sd;
  near(sd('mean', 9), 10 / 3, 0.1); near(sd('mean', 36), 10 / 6, 0.05); near(sd('median', 36) / sd('mean', 36), 1.25, 0.05); near(sd('sigma', 36) / sd('mean', 36), 1, 0.03, 'clipping costs little');
});
test('clipping takes out what is in one frame only, in stacks of 5 and more', () => {
  for (const n of [5, 10, 20]) {
    const w = 60, h = 50, f = Array.from({ length: n }, () => noise(w, h)); f[2].fill(5000, 20 * w, 21 * w);
    const mean = combine(f, { w, h }).data, sig = combine(f, { w, h, method: 'sigma' }).data, row = (d) => boxStats(d, w, h, { x: 0, y: 20, w, h: 1 })[0].mean;
    near(row(mean), 1000 + 4000 / n, 8); near(row(sig), 1000, 6, `n ${n}`);
  }
});
test('NaN is no number', () => { const r = combine([Float32Array.of(NaN, NaN), Float32Array.of(4, NaN)], { w: 2, h: 1 }); assert.equal(r.data[0], 4); assert.ok(Number.isNaN(r.data[1])); });
test('shifts from the stars, to a tenth of a pixel; hot pixels are not stars', () => {
  const w = 170, h = 150, A = sky(w, h, STARS), B = sky(w, h, STARS, 5.4, -3.7); for (const f of [A, B]) for (const p of [5000, 9100, 12345, 17000, 20011, 22222, 3333, 15151]) f[p] += 3000;
  const s = findStars(A, w, h); assert.equal(s.length, 6); near(s[0].x, 140.8, 0.15); near(s[0].y, 120.6, 0.15);
  const m = matchStars(s, findStars(B, w, h)); near(m.dx, 5.4, 0.1); near(m.dy, -3.7, 0.1);
  assert.equal(matchStars([], []), null);
});
test('a satellite’s trail does not hide the stars; wide stars are found too', () => {
  const w = 170, h = 150, A = sky(w, h, STARS), B = sky(w, h, STARS, 4, 6); for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) B[y * w + x] += 1500 * Math.exp(-((y - 0.4 * x - 40) ** 2) / 9);
  const m = matchStars(findStars(A, w, h), findStars(B, w, h)); near(m.dx, 4, 0.2); near(m.dy, 6, 0.2);
  const wide = noise(300, 300, 1000, 5); for (const [x, y, f] of STARS) for (let j = 0; j < 300; j++) for (let i = 0; i < 300; i++) wide[j * 300 + i] += f * Math.exp(-((i - 2 * x) ** 2 + (j - 2 * y) ** 2) / 200); assert.ok(findStars(wide, 300, 300).length >= 5);
});
test('shifted frames line up; whole steps keep the noise, a mosaic keeps its colors', () => {
  const w = 170, h = 150, moves = [[0, 0], [4, -2], [-6, 8], [2, 6]], f = moves.map(([x, y]) => sky(w, h, STARS, x, y)), shifts = moves.map(([dx, dy]) => ({ dx, dy }));
  const r = combine(f, { w, h, shifts }).data; near(r[121 * w + 141], sky(w, h, STARS, 0, 0, 0)[121 * w + 141], 25);
  near(boxStats(r, w, h, { x: 10, y: 60, w: 40, h: 40 })[0].sd, 5, 0.4);
  const mosaic = moves.map(() => Float32Array.from({ length: w * h }, (_, i) => ((i % w) & 1) + 2 * (Math.floor(i / w) & 1))), odd = moves.map(([x, y]) => ({ dx: x + 0.9, dy: y - 0.9 }));
  for (const subPixel of [false, true]) { const d = combine(mosaic, { w, h, shifts: odd, step: 2, subPixel }).data; let bad = 0; for (let y = 20; y < 100; y++) for (let x = 20; x < 100; x++) if (Math.abs(d[y * w + x] - ((x & 1) + 2 * (y & 1))) > 1e-6) bad++; assert.equal(bad, 0); }
});
test('strips give the same picture as the whole', () => {
  const w = 60, h = 64, f = Array.from({ length: 8 }, () => noise(w, h)), shifts = f.map((_, k) => ({ dx: k % 3, dy: (k % 4) - 2 })), floor = typicalSpread(f, { w, h }), whole = combine(f, { w, h, shifts, method: 'sigma', floor }).data, parts = [];
  for (let y = 0; y < h; y += 16) { const a0 = Math.max(0, y - 3), b0 = Math.min(h, y + 19); parts.push(...combine(f.map((x) => x.subarray(a0 * w, b0 * w)), { w, h: b0 - a0, shifts, method: 'sigma', floor, rows: [y - a0, y + 16 - a0] }).data); }
  assert.deepEqual(Float32Array.from(parts), whole);
});
test('a box: mean and standard deviation, color by color; signal to noise', () => {
  const w = 100, h = 100, d = noise(w, h, 500, 4); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) d[y * w + x] += 300;
  const [r, g, b] = boxStats(d, w, h, { x: 11, y: 7, w: 60, h: 60 }, 'RGGB'); near(r.mean, 800, 0.6); near(g.mean, 500, 0.4); near(b.sd, 4, 0.3); assert.equal(g.n, 1800);
  const s = signalToNoise({ mean: 120 }, { mean: 100, sd: 4 }); assert.equal(s.snr, 5);
});
