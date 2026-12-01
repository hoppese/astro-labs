// landscape.js: the horizon you stand on. A landscape is a silhouette (how high the land rises above the TRUE,
// mathematical horizon, as a function of azimuth) plus how it is painted. This module holds the model only: the
// built-in landscapes, the height tables, and the test "is this direction behind the land?". Drawing is in
// render/landscape.js. No DOM here, so tools/check-landscape.mjs can load it in Node.
//
// Why a separate model: the land only HIDES things. Every number in the app (altitudes, rising and setting times,
// the cardinal points, the meridian) stays tied to the mathematical horizon; a hill just paints over what is behind
// it, and picks.js / labels.js ask `landHiddenAt()` so a star behind a hill cannot be clicked or named.
//
// Heights are APPARENT altitudes in degrees (what the eye sees, the same frame the ground and the stars are drawn
// in). Each landscape is a few layers (far, middle, near: the far ones are drawn paler by the haze in
// render/landscape.js), each a table of heights every RES degrees of azimuth, plus a few trees (polygons in
// azimuth/altitude). Everything is built once from a fixed seed: the silhouette never moves or flickers as the view pans.
//
// A landscape can also come from data (a photographed panorama, later): see `defineLand()` and NOTES.md,
// "Landscapes".

import { state, eff } from './state.js';

export const RES = 0.02;                         // degrees of azimuth per table entry
export const N = Math.round(360 / RES);          // 18000 entries

/** The choices in the menu, in order. `flat` is today's plain ground on the mathematical horizon. */
export const LAND_IDS = ['meadow', 'ocean', 'plains', 'mountains', 'flat'];
export const LAND_DEFAULT = 'meadow';
export const LAND_LABELS = { meadow: 'Meadow', ocean: 'Ocean', plains: 'Desert plain', mountains: 'Mountains', flat: 'None (mathematical horizon)' };
const ALIASES = { desert: 'plains', sea: 'ocean', none: 'flat', math: 'flat', mathematical: 'flat', grass: 'meadow' };
/** A landscape name from a URL or storage, or null if it is not one. */
export function landId(s) {
  if (!s) return null;
  const k = String(s).trim().toLowerCase();
  return LAND_IDS.includes(k) || custom.has(k) ? k : ALIASES[k] || null;
}

// ---------- building blocks ----------
function rng(seed) {      // mulberry32: small, fast, and the same numbers on every machine
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const wrapD = (d) => ((d + 540) % 360) - 180;          // azimuth difference in -180..180
/** Apply fn(i, d) to every table entry within w degrees of azimuth c (d = signed distance from c, wrapping past 0/360). */
function around(c, w, fn) {
  const i0 = Math.floor((c - w) / RES), i1 = Math.ceil((c + w) / RES);
  for (let j = i0; j <= i1; j++) { const i = ((j % N) + N) % N, d = wrapD(i * RES - c); if (Math.abs(d) <= w) fn(i, d); }
}
/** A smooth hill: raised cosine of half-width w, height h; added to the table (or taken as the max with `max`). */
function hill(t, c, w, h, max = false) {
  around(c, w, (i, d) => { const v = h * (0.5 + 0.5 * Math.cos(Math.PI * d / w)); t[i] = max ? Math.max(t[i], v) : t[i] + v; });
}
/** A sharper peak (a mountain): the cosine raised to a power, with different slopes on each side. */
function peak(t, c, wl, wr, h, p = 1.6) {
  const w = Math.max(wl, wr);
  around(c, w, (i, d) => { const ww = d < 0 ? wl : wr; if (Math.abs(d) > ww) return; t[i] = Math.max(t[i], h * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * d / ww), p)); });
}
/** A flat-topped butte or mesa: steep sides of width `side`, flat top `w` wide. */
function mesa(t, c, w, side, h) {
  around(c, w / 2 + side, (i, d) => { const e = Math.abs(d) - w / 2, v = e <= 0 ? h : h * (0.5 + 0.5 * Math.cos(Math.PI * e / side)); t[i] = Math.max(t[i], v); });
}
/** A row of rounded tree-tops (a wood seen from afar), from azimuth a0 over `len` degrees, sitting on whatever is there. */
function woods(t, r, a0, len, hMin, hMax, wMin, wMax) {
  const add = new Float64Array(N);
  for (let a = a0; a < a0 + len;) {
    const w = wMin + (wMax - wMin) * r(), h = hMin + (hMax - hMin) * r();
    // thinner at the ends of the wood
    const edge = Math.min(1, (a - a0) / (len * 0.15 + 1e-9), (a0 + len - a) / (len * 0.15 + 1e-9));
    around(a, w, (i, d) => { const v = h * Math.max(0, edge) * Math.sqrt(Math.max(0, 1 - (d / w) ** 2)); add[i] = Math.max(add[i], v); });
    a += w * (0.8 + 0.6 * r());
  }
  for (let i = 0; i < N; i++) t[i] += add[i];
}
/** Conifers along a ridge: narrow triangles (spikes) on top of the table. */
function conifers(t, r, a0, len, hMin, hMax, gap) {
  const add = new Float64Array(N);
  for (let a = a0; a < a0 + len; a += gap * (0.5 + r())) {
    const h = hMin + (hMax - hMin) * r(), w = h * (0.28 + 0.12 * r());
    around(a, w, (i, d) => { const v = h * (1 - Math.abs(d) / w); if (v > add[i]) add[i] = v; });
  }
  for (let i = 0; i < N; i++) t[i] += add[i];
}
/** Gentle wiggle made of whole-number harmonics (so it joins up at 0/360). */
function harmonics(t, r, terms, amp) {
  const ph = [], k = [], a = [];
  for (let j = 0; j < terms; j++) { k.push(2 + Math.floor(r() * 40)); ph.push(r() * 2 * Math.PI); a.push(amp * (0.4 + 0.6 * r()) / Math.sqrt(k[j] / 2)); }
  for (let i = 0; i < N; i++) { const x = i * RES * Math.PI / 180; let s = 0; for (let j = 0; j < terms; j++) s += a[j] * Math.sin(k[j] * x + ph[j]); t[i] += s; }
}
/** Hills only where the sum is above `floor`: below it the horizon is truly flat. */
function lift(t, floor) { for (let i = 0; i < N; i++) t[i] = Math.max(0, t[i] - floor); }

/** A deciduous tree: trunk plus a canopy of overlapping round lobes, as polygons in [az, alt] degrees. */
function broadTree(r, az, base, height, dist) {
  const polys = [], cw = height * (0.27 + 0.1 * r());          // canopy radius: the crown is the top half or so, the trunk shows below it
  const trunkTop = base + height - 1.6 * cw, tw = Math.max(0.02, height * 0.035);
  polys.push({ part: 'trunk', pts: [[az - tw, base - 0.05], [az + tw, base - 0.05], [az + tw * 0.7, trunkTop + cw * 0.5], [az - tw * 0.7, trunkTop + cw * 0.5]] });
  const lobes = 3 + Math.floor(r() * 3), cy = base + height - cw;
  const circle = (x, y, rad) => { const pts = []; for (let k = 0; k < 28; k++) { const a = k / 28 * 2 * Math.PI; pts.push([x + rad * Math.cos(a), y + rad * Math.sin(a)]); } return pts; };
  polys.push({ part: 'leaves', pts: circle(az, cy, cw * 0.78) });
  for (let k = 0; k < lobes; k++) {
    const a = (k / lobes) * 2 * Math.PI + r(), rr = cw * (0.42 + 0.2 * r());
    polys.push({ part: 'leaves', pts: circle(az + Math.cos(a) * cw * 0.5, cy + Math.sin(a) * cw * 0.35 - cw * 0.08, rr) });
  }
  return { az, dist, polys };
}

// ---------- the built-in landscapes ----------
// Each returns { layers: [{name, dist, t: Float64Array, cap?: Float64Array}], trees: [...] }.
// dist: 0 (at your feet) .. 1 (far away); it sets how much haze the layer gets.
function buildMeadow() {
  const r = rng(20261130);
  const far = new Float64Array(N), mid = new Float64Array(N), near = new Float64Array(N);
  // far: a long line of low rolling country, with gaps of true flat horizon; woods on some of it
  for (let k = 0; k < 16; k++) hill(far, r() * 360, 8 + 22 * r(), 0.12 + 0.34 * r());
  lift(far, 0.2);
  harmonics(far, r, 6, 0.02); for (let i = 0; i < N; i++) if (far[i] < 0.004) far[i] = 0;
  woods(far, r, 20, 26, 0.05, 0.14, 0.12, 0.35);
  woods(far, r, 118, 14, 0.06, 0.16, 0.12, 0.3);
  woods(far, r, 212, 30, 0.05, 0.15, 0.12, 0.35);
  woods(far, r, 300, 18, 0.05, 0.13, 0.12, 0.3);
  // middle distance: three broad hills, one reaching about 2 degrees; a wood on one of them
  hill(mid, 62, 15, 1.05); hill(mid, 74, 9, 0.8);
  hill(mid, 246, 20, 2.1); hill(mid, 228, 9, 0.6);
  hill(mid, 322, 11, 0.7);
  woods(mid, r, 236, 15, 0.12, 0.3, 0.18, 0.45);
  // near: hedgerows (low bushes) in three stretches
  woods(near, r, 150, 22, 0.08, 0.28, 0.15, 0.5);
  woods(near, r, 268, 12, 0.08, 0.24, 0.15, 0.45);
  woods(near, r, 345, 20, 0.08, 0.26, 0.15, 0.5);
  // single trees and a few small clumps, standing in the fields (not in front of due south: the meridian there stays clear)
  const trees = [];
  const spots = [[12, 1.7, 0.25], [33, 2.6, 0.15], [36.5, 1.9, 0.18], [98, 1.2, 0.35], [131, 2.9, 0.12], [134, 2.1, 0.14], [137.5, 2.4, 0.13],
    [204, 1.5, 0.3], [281, 2.2, 0.2], [292, 1.1, 0.4], [306, 2.8, 0.12], [310, 2.0, 0.16], [355, 1.4, 0.3], [83, 0.9, 0.45]];
  for (const [az, ht, dist] of spots) trees.push(broadTree(r, az, 0, ht, dist));
  return { layers: [{ name: 'far', dist: 1, t: far }, { name: 'mid', dist: 0.55, t: mid }, { name: 'near', dist: 0.2, t: near }], trees };
}
function buildPlains() {
  const r = rng(424242);
  const far = new Float64Array(N), near = new Float64Array(N);
  // a dead-flat plain: the faintest swell far off, and three distant buttes and mesas
  for (let k = 0; k < 10; k++) hill(far, r() * 360, 10 + 25 * r(), 0.05 + 0.12 * r());
  lift(far, 0.08);
  mesa(far, 74, 5, 0.6, 0.55); mesa(far, 82, 1.5, 0.4, 0.38);
  mesa(far, 251, 9, 0.9, 0.42); mesa(far, 262, 2, 0.5, 0.6);
  // near: scattered low scrub
  woods(near, r, 120, 40, 0.02, 0.07, 0.08, 0.2);
  woods(near, r, 300, 30, 0.02, 0.06, 0.08, 0.2);
  return { layers: [{ name: 'far', dist: 0.7, t: far }, { name: 'near', dist: 0.2, t: near }], trees: [] };
}
function buildMountains() {
  const r = rng(8848);
  const far = new Float64Array(N), mid = new Float64Array(N), near = new Float64Array(N);
  // far range: a continuous ridge of 1.5 to 3 degrees, peaks of up to about 5.5 on it, lowest to the south-east
  for (let k = 0; k < 22; k++) hill(far, r() * 360, 10 + 22 * r(), 0.4 + 0.8 * r());
  for (let i = 0; i < N; i++) far[i] = 1.1 + 0.6 * far[i];
  for (let k = 0; k < 48; k++) {
    const c = r() * 360, south = Math.cos((c - 150) * Math.PI / 180);
    peak(far, c, 2.5 + 6 * r(), 2.5 + 6 * r(), (1.8 + 3.4 * r() * r()) * (1 - 0.35 * Math.max(0, south)) + 0.6, 1.2 + r());
  }
  harmonics(far, r, 10, 0.06);
  for (let i = 0; i < N; i++) far[i] = Math.max(far[i], 1.1);
  // snow above a wavy snow line
  const snow = new Float64Array(N), line = new Float64Array(N); harmonics(line, r, 8, 0.25);
  for (let i = 0; i < N; i++) { const s = 4.3 + line[i]; snow[i] = s; }
  // middle range: rounded ridges
  for (let k = 0; k < 18; k++) hill(mid, r() * 360, 6 + 14 * r(), 0.7 + 1.6 * r(), true);
  harmonics(mid, r, 8, 0.05);
  for (let i = 0; i < N; i++) mid[i] = Math.max(0, mid[i]);
  // near: a forested ridge, conifers along its top, gaps where meadows are
  for (let k = 0; k < 10; k++) hill(near, r() * 360, 8 + 12 * r(), 0.3 + 0.7 * r(), true);
  conifers(near, r, 0, 360, 0.12, 0.42, 0.18);
  return { layers: [{ name: 'far', dist: 1, t: far, snow }, { name: 'mid', dist: 0.5, t: mid }, { name: 'near', dist: 0.15, t: near }], trees: [] };
}
/** Other worlds: bare, gentle rises (crater rims, dunes), no plants. */
function buildRegolith() {
  const r = rng(1969);
  const far = new Float64Array(N), near = new Float64Array(N);
  for (let k = 0; k < 14; k++) hill(far, r() * 360, 6 + 20 * r(), 0.15 + 0.4 * r());
  lift(far, 0.16); harmonics(far, r, 6, 0.02); for (let i = 0; i < N; i++) far[i] = Math.max(0, far[i]);
  for (let k = 0; k < 8; k++) hill(near, r() * 360, 3 + 8 * r(), 0.08 + 0.2 * r(), true);
  return { layers: [{ name: 'far', dist: 1, t: far }, { name: 'near', dist: 0.3, t: near }], trees: [] };
}

// ---------- finishing: tables, the combined top, the trees' boxes ----------
function finish(id, raw, extra = {}) {
  const layers = raw.layers.map((l) => ({ name: l.name, dist: l.dist, h: Float32Array.from(l.t), snow: l.snow ? Float32Array.from(l.snow) : null }));
  const top = new Float32Array(N);
  for (const l of layers) for (let i = 0; i < N; i++) if (l.h[i] > top[i]) top[i] = l.h[i];
  let max = 0; for (let i = 0; i < N; i++) if (top[i] > max) max = top[i];
  const trees = raw.trees.map((t) => {
    let a0 = Infinity, a1 = -Infinity, h1 = -Infinity;
    for (const p of t.polys) for (const [a, h] of p.pts) { a0 = Math.min(a0, a); a1 = Math.max(a1, a); h1 = Math.max(h1, h); }
    max = Math.max(max, h1);
    return { ...t, a0, a1, h1 };
  });
  return { id, layers, trees, top, max, ...extra };
}
const built = new Map();
const builders = { meadow: buildMeadow, plains: buildPlains, mountains: buildMountains, regolith: buildRegolith };
const custom = new Map();
/** A fresh build of a built-in landscape, not cached (tools/check-landscape.mjs: is it the same every time?). */
export function buildLand(id) { return builders[id] ? finish(id, builders[id]()) : null; }
/** The landscape `id` (built on first use), or null for the ones with no silhouette (flat, ocean). */
export function getLand(id) {
  if (built.has(id)) return built.get(id);
  let land = null;
  if (builders[id]) land = finish(id, builders[id]());
  else if (custom.has(id)) land = custom.get(id);
  built.set(id, land);
  return land;
}

/** A landscape from data, e.g. a photographed horizon (NOTES.md, "Landscapes"):
 *    heights   horizon altitude in degrees at equal steps of azimuth, starting at azimuth 0 (north), going east
 *    image     optional {src, az0, altTop, altBottom}: an equirectangular panorama, 360 degrees wide; az0 is the
 *              azimuth of its left edge, altTop / altBottom the altitudes of its top and bottom rows. Where the
 *              image has no transparency it is clipped to the silhouette, so the sky above it is the app's own.
 *    label, colour [r,g,b] (the silhouette when there is no image), ground, deep (render/landscape.js PAINT).
 *  Then `land=<id>` in the URL or the menu picks it. */
export function defineLand(id, { heights, image = null, label = id, colour = [60, 80, 52], ground = null, deep = null }) {
  const n = heights.length, t = new Float64Array(N);
  for (let i = 0; i < N; i++) { const x = i * RES / 360 * n, j = Math.floor(x), f = x - j; t[i] = Math.max(0, (1 - f) * heights[j % n] + f * heights[(j + 1) % n]); }
  custom.set(id, finish(id, { layers: [{ name: 'photo', dist: 0.6, t }], trees: [] }, { image, colour, custom: true }));
  built.delete(id);
  LAND_LABELS[id] = label;
  if (ground || deep) customPaint[id] = { ground, deep, colour };
  return custom.get(id);
}
export const customPaint = {};

// ---------- which landscape is in force, and what it hides ----------
/** The landscape id chosen now: the user's (state.land), or on another body its bare ground. */
export function landNow() {
  const id = landId(state.land) || LAND_DEFAULT;
  if (eff.onSurface) return id === 'flat' ? 'flat' : 'regolith';      // no grass, trees or sea off the Earth
  return id;
}
/** The silhouette in force (null: none, the horizon is the mathematical one: ground off, in space, flat, ocean). */
export function activeLand() {
  if (!eff.ground || eff.space || eff.steady === 'full') return null;
  return getLand(landNow());
}

/** Height of the land (degrees, apparent) at azimuth `az`, layers only (no trees). Linear between table entries. */
export function heightAt(land, az) {
  const x = (((az % 360) + 360) % 360) / RES, j = Math.floor(x), f = x - j;
  return (1 - f) * land.top[j % N] + f * land.top[(j + 1) % N];
}
function inPoly(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** Is the direction (azimuth, apparent altitude, degrees) behind the land, a hill or a tree? Below the mathematical
 *  horizon where the land is flat this says false: that is the plain ground's business (ground.js), as before. */
export function hidesAzAlt(land, az, alt) {
  if (!land || alt >= land.max) return false;
  const hh = heightAt(land, az);
  if (hh > 0 && alt < hh) return true;
  for (const t of land.trees) {
    if (alt > t.h1) continue;
    const a = t.az + wrapD(az - t.az);          // the tree's own side of 0/360
    if (a < t.a0 || a > t.a1) continue;
    for (const p of t.polys) if (inPoly(p.pts, a, alt)) return true;
  }
  return false;
}
/** The same for an apparent HOR unit vector [x north, y west, z up]. */
export function hidesHor(land, h) {
  if (!land) return false;
  const alt = Math.asin(Math.max(-1, Math.min(1, h[2]))) * 180 / Math.PI;
  if (alt >= land.max) return false;
  return hidesAzAlt(land, Math.atan2(-h[1], h[0]) * 180 / Math.PI, alt);
}
