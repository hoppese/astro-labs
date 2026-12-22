// Tests of js/imaging/calibrate.js: node --test tools/observe/calibrate.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { masterFrame, channelMeans, normalizeFlat, calibrate } from '../../js/imaging/calibrate.js';

const w = 40, h = 30, N = w * h, make = (fn) => Float32Array.from({ length: N }, (_, i) => fn(i % w, Math.floor(i / w)));
const bias = make((x) => 500 + (x % 5)), current = make((x, y) => (x * y) % 7 + (x === 9 && y === 9 ? 900 : 0)), thru = make((x, y) => 1 - 0.3 * ((x - 20) ** 2 + (y - 15) ** 2) / 625);
const color = make((x, y) => [2, 1, 1, 0.5][(y & 1) * 2 + (x & 1)]), sum = (...a) => make((x, y) => a.reduce((s, f) => s + (typeof f === 'function' ? f(y * w + x) : f[y * w + x]), 0));
const dark = (t) => sum(bias, (i) => current[i] * t), flat = sum(bias, (i) => 8000 * thru[i] * color[i]), light = sum(dark(10), (i) => 100 * color[i] * thru[i]);
const close = (a, b, tol) => { for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) <= tol, `at ${i}: ${a[i]} and ${b[i]}`); };

test('a light with its own dark, flat and bias comes out as the sky it was, color kept', () => {
  const f = normalizeFlat(flat, { w, h, bayer: 'RGGB', offset: bias }), out = calibrate(light, { dark: dark(10), flat: f.data }), m = channelMeans(out, w, h, 'RGGB');
  assert.ok(Math.abs(m[0] / m[1] - 2) < 0.005 && Math.abs(m[2] / m[1] - 0.5) < 0.005, 'color ratio ' + m);
  const g = []; for (let i = 0; i < N; i++) g.push(out[i] / color[i]); close(g.map((v, i) => v / g[i % w & 1 | (Math.floor(i / w) & 1 ? w : 0)]), g.map(() => 1), 1e-3);
});
test('without a Bayer pattern the flat takes the color out (why the pattern matters)', () => { const m = channelMeans(calibrate(light, { dark: dark(10), flat: normalizeFlat(flat, { w, h, offset: bias }).data }), w, h, 'RGGB'); assert.ok(Math.abs(m[0] / m[1] - 1) < 0.01); });
test('a dark of another length, scaled with the bias; and left as it is', () => {
  close(calibrate(light, { dark: dark(40), bias, darkScale: 10 / 40 }), calibrate(light, { dark: dark(10) }), 0.01);
  assert.ok(calibrate(light, { dark: dark(40) })[9 * w + 9] < -20000);
  close(calibrate(light, { bias }), sum(light, (i) => -bias[i]), 1e-3);
});
test('a strip of rows, a pedestal, a place without light in the flat', () => {
  const o = { dark: dark(10), flat: normalizeFlat(flat, { w, h, offset: bias }).data }, whole = calibrate(light, o), part = calibrate(light.subarray(5 * w, 9 * w), { ...o, from: 5 * w, pedestal: 100 });
  close(part, whole.subarray(5 * w, 9 * w).map((v) => v + 100), 1e-3);
  assert.equal(calibrate(Float32Array.of(7), { flat: Float32Array.of(0) })[0], 7);
});
test('a master is the mean of its frames', () => close(masterFrame([dark(0), dark(20)], { w, h }), dark(10), 1e-3));
