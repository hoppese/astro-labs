// Tests of js/imaging/stretch.js: node --test planetarium/tools/observe/stretch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../js/imaging/stretch.js';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} is not ${b} (within ${tol})`);
const B = 700, W = 60000;
const ALL = [
  { type: 'linear', black: B, white: W }, { type: 'asinh', black: B, white: W, strength: 300 }, { type: 'atan', black: B, white: W, strength: 40 },
  { type: 'log', black: B, white: W, strength: 1000 }, { type: 'gamma', black: B, white: W, gamma: 2 }, { type: 'mtf', black: B, white: W, midtone: 0.004 },
  { type: 'curve', black: B, white: W, nodes: [[0, 0], [0.01, 0.3], [0.05, 0.7], [0.4, 0.71], [1, 1]] },
];
// a made-up frame: a noisy sky at 900 (sigma about 30) and a few bright stars
function frame(n = 40000, sky = 900, sd = 30, seed = 1) {
  let s = seed; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647), d = new Uint16Array(n);
  for (let i = 0; i < n; i++) d[i] = Math.round(sky + sd * Math.sqrt(-2 * Math.log(r())) * Math.cos(2 * Math.PI * r()));
  for (let i = 0; i < n / 500; i++) d[Math.floor(r() * n)] = 2000 + Math.floor(r() * 60000);
  return d;
}

test('every stretch: never falls, black at the black point, white at the white point', () => {
  for (const s of ALL) for (const top of [255, 65535]) {
    const lut = S.buildLut(s, { top }); assert.equal(lut.length, 65536);
    for (let v = 1; v < 65536; v++) assert.ok(lut[v] >= lut[v - 1], `${s.type} falls at ${v}`);
    assert.equal(lut[0], 0); assert.equal(lut[B], 0, s.type); assert.equal(lut[W], top, s.type); assert.equal(lut[65535], top);
  }
});

test('known values of each formula', () => {
  near(S.shapeOf({ type: 'linear' })(0.3), 0.3);
  near(S.shapeOf({ type: 'asinh', strength: 10 })(0.5), 2.3124383412727525 / 2.99822295029797, 1e-12);   // asinh 5 / asinh 10
  near(S.shapeOf({ type: 'atan', strength: 1 })(0.5), Math.atan(0.5) / (Math.PI / 4), 1e-12);
  near(S.shapeOf({ type: 'log', strength: 99 })(1 / 11), 0.5, 1e-12);                                      // ln 10 / ln 100
  near(S.shapeOf({ type: 'gamma', gamma: 2 })(0.25), 0.5);
  near(S.shapeOf({ type: 'gamma', gamma: 3 })(0.125), 0.5, 1e-12);
  near(S.shapeOf({ type: 'mtf', midtone: 0.25 })(0.5), 0.75, 1e-12);
});

test('midtone function: 0.5 changes nothing, m comes out at one half, 1 - m undoes m', () => {
  for (const x of [0, 0.001, 0.2, 0.5, 0.9, 1]) near(S.mtf(0.5, x), x, 1e-12);
  for (const m of [0.002, 0.1, 0.5, 0.8]) { near(S.mtf(m, m), 0.5, 1e-12); for (const x of [0.01, 0.4, 0.95]) near(S.mtf(1 - m, S.mtf(m, x)), x, 1e-9); }
});

test('the curve passes through its nodes and never overshoots or goes backward', () => {
  const sets = [[[0, 0], [1, 1]], ALL[6].nodes, [[0, 0.1], [0.3, 0.1], [0.31, 0.9], [1, 0.9]], [[0, 0], [1e-4, 0.5], [0.002, 0.52], [0.9, 0.99], [1, 1]]];
  let s = 7; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let k = 0; k < 200; k++) { const n = 1 + Math.floor(r() * 8), x = [], y = []; for (let i = 0; i < n; i++) { x.push(0.001 + 0.99 * r()); y.push(r()); } y.sort((a, b) => a - b); x.sort((a, b) => a - b); sets.push(S.cleanNodes([[0, 0], ...x.map((v, i) => [v, y[i]]), [1, 1]])); }
  for (const nodes of sets) {
    const f = S.monotoneSpline(nodes);
    for (const [x, y] of nodes) near(f(x), y, 1e-12);
    let last = -1; for (let i = 0; i <= 5000; i++) { const y = f(i / 5000); assert.ok(y >= last - 1e-12 && y >= 0 && y <= 1); last = y; }
  }
  near(S.monotoneSpline([[0, 0], [0.5, 0.5], [1, 1]])(0.3), 0.3, 1e-12);
});

test('statistics: median and MAD', () => {
  const s = S.frameStats(Uint16Array.from([10, 12, 14, 20, 1000]));
  assert.deepEqual(s, { n: 5, min: 10, max: 1000, median: 14, mad: 4 });
  const f = S.frameStats(frame()); near(f.median, 900, 2); near(1.4826 * f.mad, 30, 2);
  assert.equal(S.percentile(S.countValues(Uint16Array.from([1, 2, 3, 4, 5])), 0.5), 3);
  assert.equal(S.frameStats(new Uint16Array(0)).n, 0);
});

test('auto stretch puts the background at the level asked for, whichever formula', () => {
  const st = S.frameStats(frame());
  for (const target of [0.15, 0.25, 0.4]) for (const type of ['mtf', 'asinh', 'atan', 'log', 'gamma']) {
    const a = S.autoStretch(st, { type, target }); assert.equal(a.type, type);
    near(S.stretchFunction(a)(st.median), target, 0.002, type);
    near(a.black, st.median - 2.8 * 1.4826 * st.mad, 1e-9);
  }
  near(S.buildLut(S.autoStretch(st))[st.median], 64, 1);
  const kept = S.autoStretch(st, { type: 'log', black: 500, white: 30000 }); assert.equal(kept.black, 500); assert.equal(kept.white, 30000);
  const flat = S.autoStretch(S.frameStats(new Uint16Array(100).fill(800))); assert.ok(flat.black < 800 && flat.white > 800);       // a frame with no noise at all
  const zero = S.buildLut(S.autoStretch(S.frameStats(new Uint16Array(100)))); assert.equal(zero[0], 0);
});

test('lookup tables: the same after saving as JSON, equal to the formula, and undone by the inverse', () => {
  for (const s of ALL) {
    const c = JSON.parse(JSON.stringify(s)); assert.deepEqual(S.buildLut(c), S.buildLut(s)); assert.deepEqual(S.cleanStretch(c), S.cleanStretch(s));
    const f = S.stretchFunction(s), lut = S.buildLut(s); for (const v of [0, 699, 701, 1500, 30000, 65535]) assert.equal(lut[v], Math.round(255 * f(v)));
  }
  const id = S.buildLut({ type: 'linear' }, { top: 65535 }); for (let v = 0; v < 65536; v++) assert.equal(id[v], v);
  const there = S.buildLut({ type: 'mtf', midtone: 0.2 }, { top: 65535 }), back = S.buildLut({ type: 'mtf', midtone: 0.8 }, { top: 65535 });
  for (let v = 0; v < 65536; v += 7) near(back[there[v]], v, 3);
});

test('color: linked is one table, unlinked three', () => {
  const a = S.colorLuts({ linked: true, stretch: ALL[1] }); assert.ok(a[0] === a[1] && a[1] === a[2]);
  assert.deepEqual(a[0], S.colorLuts(ALL[1])[0]);
  const b = S.colorLuts({ linked: false, channels: [ALL[1], ALL[2], ALL[5]] }); [1, 2, 5].forEach((k, c) => assert.deepEqual(b[c], S.buildLut(ALL[k])));
});

test('a curve made from a formula: a handful of nodes, close to the formula', () => {
  for (const s of [...ALL.slice(0, 6), { type: 'mtf', black: 700, white: 65535, midtone: 0.002 }, { type: 'log', strength: 1e5 }, { type: 'atan', strength: 800 }, { type: 'gamma', gamma: 4.5 }]) {
    const c = S.toCurve(s), f = S.shapeOf(s), g = S.shapeOf(c); let worst = 0;
    for (let i = 0; i <= 600; i++) { const x = Math.pow(10, -5 + i / 120); worst = Math.max(worst, Math.abs(f(x) - g(x))); }
    assert.ok(c.nodes.length >= 4 && c.nodes.length <= 9); assert.ok(worst < 0.03, `${s.type}: off by ${worst.toFixed(3)} with ${c.nodes.length} nodes`);
    assert.equal(c.black, s.black ?? 0); assert.equal(c.white, s.white ?? 65535);
  }
});

test('a damaged description is repaired', () => {
  assert.deepEqual(S.cleanStretch(null), { type: 'linear', black: 0, white: 65535 });
  assert.equal(S.cleanStretch({ type: 'constructor' }).type, 'linear');
  const s = S.cleanStretch({ type: 'mtf', black: 900, white: 100, midtone: 'x' }); assert.ok(s.white > s.black); assert.equal(s.midtone, 0.5);
  assert.deepEqual(S.cleanNodes([[0.5, 0.9], [0, 0], [0.7, 0.2], [1, 1], [NaN, 2]]), [[0, 0], [0.5, 0.9], [0.7, 0.9], [1, 1]]);
  assert.deepEqual(S.cleanNodes('no'), [[0, 0], [1, 1]]);
});
