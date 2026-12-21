// imaging/stretch.js: how the numbers of a camera frame become the brightness of a picture on a screen.
//
// SELF-CONTAINED: no DOM, no imports, plain ES module. The same file runs in a browser page, in a worker and in Node, and is
// meant to be copied UNCHANGED into telescope-control. Tests: planetarium/tools/observe/stretch.test.mjs (copy them with it).
// A stretch never changes the data: it only makes a lookup table for looking at the data.
//
// THE STRETCH DESCRIPTION is a small JSON object; everything here takes one. It can be saved and loaded again (cleanStretch
// repairs one that came from a file). Every description has a type, a black point and a white point in data units (0 to 65535).
// With x = (value - black) / (white - black), held within 0 to 1, the brightness y (0 = black, 1 = white) is
//
//   { type: 'linear', black, white }              y = x
//   { type: 'asinh',  black, white, strength: a } y = asinh(a x) / asinh(a)
//   { type: 'atan',   black, white, strength: a } y = arctan(a x) / arctan(a)
//   { type: 'log',    black, white, strength: a } y = ln(1 + a x) / ln(1 + a)
//   { type: 'gamma',  black, white, gamma: g }    y = x^(1/g)                    (g = 2 is the square root)
//   { type: 'mtf',    black, white, midtone: m }  y = (m - 1) x / ((2m - 1) x - m)   the midtone transfer function of PixInsight,
//                                                 Siril and N.I.N.A.: x = m comes out at 1/2; m = 0.5 changes nothing
//   { type: 'curve',  black, white, nodes: [[x, y], ...] }   a curve through the nodes (first x = 0, last x = 1): a monotone
//                                                 cubic (Fritsch and Carlson 1980), which never overshoots or goes backward
//
// A COLOR stretch is { linked: true, stretch: S } (the same curve for red, green and blue: colors keep their balance) or
// { linked: false, channels: [Sr, Sg, Sb] }. colorLuts() turns either into three tables.
//
//   const lut = buildLut(autoStretch(frameStats(data)));   // 65,536 entries: screen value 0 to 255 for each 16-bit number
//   for (let i = 0; i < data.length; i++) screen[i] = lut[data[i]];

export const MAX16 = 65535;

/** The stretches, for a menu: the label, and the one number (besides black and white) that each needs. */
export const STRETCHES = {
  linear: { label: 'Linear', param: null },
  asinh: { label: 'Arcsinh', param: { key: 'strength', label: 'Strength', min: 0.1, max: 1e6, default: 100, scale: 'log' } },
  atan: { label: 'Arctangent', param: { key: 'strength', label: 'Strength', min: 0.1, max: 1e6, default: 100, scale: 'log' } },
  log: { label: 'Logarithm', param: { key: 'strength', label: 'Strength', min: 0.1, max: 1e6, default: 100, scale: 'log' } },
  gamma: { label: 'Square root (gamma)', param: { key: 'gamma', label: 'Gamma', min: 1, max: 10, default: 2, scale: 'log' } },
  mtf: { label: 'Midtone', param: { key: 'midtone', label: 'Midtone', min: 1e-5, max: 0.99999, default: 0.5, scale: 'logit' } },
  curve: { label: 'Curve (by hand)', param: null },
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const finite = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

// ---------------------------------------------------------------- the formulas (x and the result within 0 to 1)

/** The midtone transfer function: 0 -> 0, m -> 1/2, 1 -> 1. Its inverse is mtf(1 - m, y). */
export function mtf(m, x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  return ((m - 1) * x) / ((2 * m - 1) * x - m);
}

/** A function through nodes [[x, y], ...] (x rising, y never falling): monotone cubic Hermite, tangents by Fritsch and Carlson. */
export function monotoneSpline(nodes) {
  const n = nodes.length, X = nodes.map((p) => p[0]), Y = nodes.map((p) => p[1]);
  if (n === 1) return () => Y[0];
  const d = [], t = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  t[0] = d[0]; t[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    // the weighted harmonic mean of the two slopes (Fritsch and Butland's choice): within Fritsch and Carlson's monotone region
    if (d[i - 1] <= 0 || d[i] <= 0) { t[i] = 0; continue; }
    const h0 = X[i] - X[i - 1], h1 = X[i + 1] - X[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    t[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return (x) => {
    if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (X[m] <= x) a = m; else b = m; }
    const h = X[b] - X[a], s = (x - X[a]) / h, s2 = s * s, s3 = s2 * s;
    const y = Y[a] * (2 * s3 - 3 * s2 + 1) + h * t[a] * (s3 - 2 * s2 + s) + Y[b] * (3 * s2 - 2 * s3) + h * t[b] * (s3 - s2);
    return clamp(y, Y[a], Y[b]);                    // rounding only: the cubic itself stays between its nodes
  };
}

/** A description made safe: known type, black below white, numbers within range, nodes in order. Unknown things become linear. */
export function cleanStretch(s) {
  const o = s && typeof s === 'object' ? s : {}, type = Object.hasOwn(STRETCHES, o.type) ? o.type : 'linear';
  const black = clamp(finite(o.black, 0), 0, MAX16 - 1), out = { type, black, white: clamp(finite(o.white, MAX16), black + 1, MAX16) };
  const p = STRETCHES[type].param;
  if (p) out[p.key] = clamp(finite(o[p.key], p.default), p.min, p.max);
  if (type === 'curve') out.nodes = cleanNodes(o.nodes);
  return out;
}

/** Nodes in order of x, at least MIN_GAP apart, y never falling, the first at x = 0 and the last at x = 1. */
export const MIN_GAP = 1e-5;
export function cleanNodes(nodes) {
  const ok = (Array.isArray(nodes) ? nodes : []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [clamp(p[0], 0, 1), clamp(p[1], 0, 1)]).sort((a, b) => a[0] - b[0]);
  if (ok.length < 2) return [[0, 0], [1, 1]];
  const out = [[0, ok[0][1]]], last = ok[ok.length - 1];
  for (const p of ok.slice(1, -1)) if (p[0] - out[out.length - 1][0] >= MIN_GAP && 1 - p[0] >= MIN_GAP) out.push(p);
  out.push([1, last[1]]);
  for (let i = 1; i < out.length; i++) out[i][1] = Math.max(out[i][1], out[i - 1][1]);
  return out;
}

/** The curve of a description as a function of x (0 at the black point, 1 at the white point) -> brightness 0 to 1. */
export function shapeOf(stretch) {
  const s = cleanStretch(stretch);
  switch (s.type) {
    case 'asinh': { const a = s.strength, k = Math.asinh(a); return (x) => Math.asinh(a * x) / k; }
    case 'atan': { const a = s.strength, k = Math.atan(a); return (x) => Math.atan(a * x) / k; }
    case 'log': { const a = s.strength, k = Math.log1p(a); return (x) => Math.log1p(a * x) / k; }
    case 'gamma': { const p = 1 / s.gamma; return (x) => Math.pow(x, p); }
    case 'mtf': { const m = s.midtone; return (x) => mtf(m, x); }
    case 'curve': return monotoneSpline(s.nodes);
    default: return (x) => x;
  }
}

/** The whole stretch as a function: data value -> brightness 0 to 1. */
export function stretchFunction(stretch) {
  const s = cleanStretch(stretch), f = shapeOf(s), k = 1 / (s.white - s.black);
  return (v) => f(clamp((v - s.black) * k, 0, 1));
}

// ---------------------------------------------------------------- lookup tables

/** The stretch as a table: entry v is what the data value v becomes, 0 to `top`. top 255 gives a Uint8Array, 65535 a Uint16Array. */
export function buildLut(stretch, { size = 65536, top = 255 } = {}) {
  const f = stretchFunction(stretch), lut = top <= 255 ? new Uint8ClampedArray(size) : new Uint16Array(size), k = MAX16 / (size - 1);
  for (let i = 0; i < size; i++) lut[i] = Math.round(top * f(i * k));
  return lut;
}

/** Three tables [red, green, blue] from a color stretch, or from a single description (then all three are the same table). */
export function colorLuts(color, options) {
  if (color && color.linked === false && Array.isArray(color.channels)) return [0, 1, 2].map((c) => buildLut(color.channels[c], options));
  const lut = buildLut(color && color.stretch ? color.stretch : color, options);
  return [lut, lut, lut];
}

// ---------------------------------------------------------------- statistics and the automatic stretch

/** How many pixels have each value: 65,536 counts. `step` > 1 looks at every step-th pixel. */
export function countValues(data, step = 1) {
  const c = new Uint32Array(65536);
  for (let i = 0; i < data.length; i += step) c[data[i]]++;
  return c;
}

/** Statistics from counts: n, min, max, median and MAD (the median distance from the median; 1.4826 MAD = sigma for noise). */
export function statsFromCounts(counts) {
  let n = 0, min = -1, max = 0;
  for (let v = 0; v < counts.length; v++) if (counts[v]) { n += counts[v]; if (min < 0) min = v; max = v; }
  if (!n) return { n: 0, min: 0, max: 0, median: 0, mad: 0 };
  const half = (n - 1) / 2; let c = 0, median = 0;
  for (let v = min; v <= max; v++) { c += counts[v]; if (c > half) { median = v; break; } }
  let mad = 0; c = counts[median];
  while (c <= half) { mad++; c += (counts[median - mad] || 0) + (counts[median + mad] || 0); }
  return { n, min, max, median, mad };
}
export const frameStats = (data) => statsFromCounts(countValues(data));

/** The value below which the fraction p of the counted pixels lie. */
export function percentile(counts, p) {
  let n = 0; for (const k of counts) n += k;
  let c = 0; for (let v = 0; v < counts.length; v++) { c += counts[v]; if (c > p * (n - 1)) return v; }
  return counts.length - 1;
}

/** Statistics for a linked color stretch: the mean of the channels' medians and MADs. */
export function pooledStats(list) {
  const mean = (k) => list.reduce((s, x) => s + x[k], 0) / list.length;
  return { n: list.reduce((s, x) => s + x.n, 0), min: Math.min(...list.map((x) => x.min)), max: Math.max(...list.map((x) => x.max)), median: mean('median'), mad: mean('mad') };
}

/**
 * The automatic stretch, as PixInsight, Siril and N.I.N.A. do it: the black point 2.8 sigma below the background (the frame's
 * median; sigma = 1.4826 MAD), the white point at the top, and the midtone that puts the background at `target` brightness.
 * `type` asks for another formula instead of the midtone one, its strength chosen the same way (or as near as its range allows).
 * `black` / `white` keep those points where they are. Returns a stretch description.
 */
export function autoStretch(stats, { type = 'mtf', target = 0.25, shadows = -2.8, black = null, white = MAX16 } = {}) {
  const sigma = Math.max(1, 1.4826 * stats.mad);
  const b = black === null ? Math.max(0, stats.median + shadows * sigma) : black;
  const out = cleanStretch({ type, black: b, white }), p = STRETCHES[out.type].param;
  const x = (stats.median - out.black) / (out.white - out.black);
  if (!p || x <= 0 || x >= 1) return out;            // nothing to solve for: the type's default number
  let v;
  if (out.type === 'mtf') v = mtf(target, x);
  else if (out.type === 'gamma') v = Math.log(x) / Math.log(target);
  else {
    // brightness at x rises with the strength: halve the interval (in the logarithm)
    let lo = Math.log(p.min), hi = Math.log(p.max);
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (shapeOf({ ...out, [p.key]: Math.exp(mid) })(x) < target) lo = mid; else hi = mid; }
    v = Math.exp((lo + hi) / 2);
  }
  return cleanStretch({ ...out, [p.key]: v });
}

// ---------------------------------------------------------------- from a formula to a curve with nodes

/** Any stretch as a 'curve' with a handful of nodes, put where they are needed most, so that it can be pulled about by hand. */
export function toCurve(stretch, { maxNodes = 9, tolerance = 0.01 } = {}) {
  const s = cleanStretch(stretch);
  if (s.type === 'curve') return s;
  const f = shapeOf(s), out = (nodes) => ({ type: 'curve', black: s.black, white: s.white, nodes });
  if (s.type === 'linear') return out([0, 0.25, 0.5, 0.75, 1].map((x) => [x, x]));
  const xs = []; for (let i = 0; i <= 400; i++) xs.push(Math.pow(10, -5 + i / 80)); for (let i = 1; i < 100; i++) xs.push(i / 100);
  const nodes = [[0, f(0)], [1, f(1)]];
  while (nodes.length < maxNodes) {
    const g = monotoneSpline(nodes); let worst = tolerance, at = 0;
    for (const x of xs) { const e = Math.abs(f(x) - g(x)); if (e > worst && !nodes.some((p) => Math.abs(p[0] - x) < MIN_GAP)) { worst = e; at = x; } }
    if (!at) break;
    nodes.push([at, f(at)]); nodes.sort((a, b) => a[0] - b[0]);
  }
  return out(nodes);
}
