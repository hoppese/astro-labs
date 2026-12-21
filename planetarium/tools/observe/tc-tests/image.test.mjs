// COPY of telescope-control test/image.test.mjs (version 0.0.1, commit 9035170), run on the vendored copy in js/observe/vendor/. Only the import paths differ, and the PNG-encoder test is left out (the browser copy has no encoder: the page saves PNGs with the canvas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { imageStats, histogram, autoStretchParams, stretchTo8bit } from '../../../js/observe/vendor/image.js';

test('statistics: median, MAD, saturation', () => {
  const d = new Uint16Array([10, 10, 10, 12, 8, 65535, 9, 11, 10]);
  const s = imageStats(d);
  assert.equal(s.median, 10); assert.equal(s.min, 8); assert.equal(s.max, 65535); assert.equal(s.saturated, 1); assert.equal(s.mad, 1);
});

test('histogram has 256 bins over the given range and counts every pixel in it', () => {
  const d = new Uint16Array([0, 255, 256, 65535]);
  const h = histogram(d, 256, 0, 65535);
  assert.equal(h.counts.length, 256); assert.equal(h.counts[0], 2); assert.equal(h.counts[1], 1); assert.equal(h.counts[255], 1);
  const auto = histogram(new Uint16Array([500, 510, 520, 1000]));
  assert.deepEqual(auto.range, [500, 1000]);
  assert.equal(auto.counts.reduce((a, b) => a + b, 0), 4);
});

test('auto-stretch puts the background near 25% gray and keeps order', () => {
  const d = new Uint16Array(10000).map((_, i) => 500 + (i % 7));
  d[0] = 30000;
  const p = autoStretchParams(imageStats(d));
  const out = stretchTo8bit(d, p);
  const bg = out[3];
  assert.ok(bg > 40 && bg < 90, `background ${bg}`);
  assert.ok(out[0] > bg, 'the star stays brighter');
});
