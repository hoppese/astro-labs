// VENDORED COPY from telescope-control (Seth Hopper's private repo), file server/image.js, version 0.0.1, commit 9035170 (2026-12-21).
// Do not edit here: change it in telescope-control and copy it again. Adapted for the browser: the PNG encoder (node:zlib, Buffer) is left out; everything else is unchanged.
// The copy's own tests: planetarium/tools/observe/tc-tests (copies of telescope-control's tests, run with node --test).
// ----------------------------------------------------------------------------------------------------------------
// Camera image helpers: statistics, histogram, auto-stretch for display, and a tiny PNG encoder.
// The raw 16-bit data is never changed; stretching is only for looking at it.

export function imageStats(data) {
  const n = data.length;
  if (!n) return { min: 0, max: 0, mean: 0, median: 0, mad: 0, saturated: 0 };
  const hist = new Uint32Array(65536);
  let min = 65535, max = 0, sum = 0, saturated = 0;
  for (let i = 0; i < n; i++) { const v = data[i]; hist[v]++; sum += v; if (v < min) min = v; if (v > max) max = v; if (v >= 65535) saturated++; }
  const pct = (p) => { const target = p * (n - 1); let c = 0; for (let v = 0; v < 65536; v++) { c += hist[v]; if (c > target) return v; } return 65535; };
  const median = pct(0.5);
  // Median absolute deviation, from the histogram.
  const dev = new Uint32Array(65536);
  for (let v = 0; v < 65536; v++) if (hist[v]) dev[Math.abs(v - median)] += hist[v];
  let c = 0, mad = 0; for (let d = 0; d < 65536; d++) { c += dev[d]; if (c > (n - 1) / 2) { mad = d; break; } }
  return { min, max, mean: sum / n, median, mad, saturated, p999: pct(0.999) };
}

/** Histogram with `bins` bins over [lo, hi] (default: the image's own min..max, so the shape is visible). */
export function histogram(data, bins = 256, lo = null, hi = null) {
  if (lo === null || hi === null) { lo = 65535; hi = 0; for (let i = 0; i < data.length; i++) { const v = data[i]; if (v < lo) lo = v; if (v > hi) hi = v; } }
  if (!(hi > lo)) hi = lo + 1;
  const counts = new Array(bins).fill(0);
  const k = bins / (hi - lo + 1);
  for (let i = 0; i < data.length; i++) { const v = data[i]; if (v < lo || v > hi) continue; counts[Math.min(bins - 1, Math.floor((v - lo) * k))]++; }
  return { counts, range: [lo, hi] };
}

function mtf(m, x) {
  if (x <= 0) return 0; if (x >= 1) return 1; if (x === m) return 0.5;
  return ((m - 1) * x) / ((2 * m - 1) * x - m);
}

/**
 * Screen-transfer stretch (the usual "auto-stretch" of astro software): black point a little below the
 * background, midtones chosen so the background lands at about 25% gray. Returns { black, white, midtone }.
 */
export function autoStretchParams(stats, { shadowsClip = -2.8, targetBackground = 0.25 } = {}) {
  const madN = 1.4826 * stats.mad;
  const black = Math.max(0, Math.min(stats.median, stats.median + shadowsClip * madN));
  const white = 65535;
  const medN = (stats.median - black) / (white - black);
  const midtone = medN > 0 ? mtf(targetBackground, medN) : 0.5;
  return { black, white, midtone };
}

export function stretchTo8bit(data, { black, white, midtone }, mode = 'auto') {
  const out = new Uint8Array(data.length);
  const lut = new Uint8Array(65536);
  for (let v = 0; v < 65536; v++) {
    let x = (v - black) / Math.max(1, white - black);
    x = Math.max(0, Math.min(1, x));
    lut[v] = Math.round(255 * (mode === 'linear' ? x : mtf(midtone, x)));
  }
  for (let i = 0; i < data.length; i++) out[i] = lut[data[i]];
  return out;
}
