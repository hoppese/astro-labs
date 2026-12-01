// render/landscape.js: paints the landscape (js/landscape.js) on top of the plain ground: far hills pale with haze,
// nearer ones darker, trees, snow on the high peaks; the sea's glitter under a low Sun or a bright Moon. Called by
// ground.js. By day the land is lit and fades into the sky's horizon colour with distance; at night it is a dark
// silhouette against the sky (it follows the same sky brightness as everything else: sky.day).
//
// How it is drawn: each layer's height table is cut into 1-degree blocks; only the blocks whose outline reaches the
// window are traced, at a step in azimuth fixed by the zoom (never by the pan, so nothing shimmers as the view moves).
// Each layer is one path: the silhouette along the top, back along the mathematical horizon (a pixel or two below
// it, so no seam shows). Heights are capped just above the top of the window so that, zoomed far in, no point lands
// millions of pixels away.

import { DEG, RAD, clamp, lerp, smooth } from '../astro.js';
import { state, eff } from '../state.js';
import { cam, unproject, projectHor } from '../camera.js';
import { RES, N, activeLand, landNow, hidesHor, customPaint } from '../landscape.js';
import { horizonSkyRGB } from './sky.js';

// day colours [r, g, b] of each part, before light and haze. ground/deep: the plain ground at the horizon and at your
// feet (ground.js and groundshade.js use them, so the flat ground matches the land).
const PAINT = {
  meadow: { ground: [72, 104, 46], deep: [44, 68, 30], far: [86, 112, 78], mid: [68, 98, 52], near: [56, 88, 40], leaves: [36, 66, 30], trunk: [58, 46, 34] },
  plains: { ground: [158, 134, 98], deep: [106, 86, 60], far: [168, 116, 84], near: [128, 110, 80] },
  mountains: { ground: [58, 72, 46], deep: [34, 44, 28], far: [106, 114, 130], snow: [232, 238, 246], mid: [70, 86, 66], near: [30, 50, 34] },
  ocean: { ground: [36, 70, 98], deep: [12, 34, 56] },
  flat: { ground: [58, 72, 48], deep: [37, 51, 30] },
};
/** The day colours of the plain ground for the landscape in force: {ground, deep}. */
export function landPaint() {
  const id = landNow();
  return PAINT[id] || customPaint[id] || PAINT.flat;
}

const ca = new Float64Array(N + 1), sa = new Float64Array(N + 1);
for (let i = 0; i <= N; i++) { ca[i] = Math.cos(i * RES * DEG); sa[i] = Math.sin(i * RES * DEG); }
const PER = Math.round(1 / RES);                 // table entries per degree (50)
const STEPS = [1, 2, 5, 10, 25, 50];             // divisors of PER: the sampling grid stays fixed in azimuth

// per-frame projection state
let V, s2, cx, cy, W, H, capHi, delta, step;
const P = [0, 0];
/** Project azimuth table index i at altitude alt (degrees) into P. False when near the point behind the view. */
function proj(i, alt) {
  const c = Math.cos(alt * DEG), x = c * ca[i], y = -c * sa[i], z = Math.sin(alt * DEG);
  const vz = V[6] * x + V[7] * y + V[8] * z;
  if (vz < -0.94) return false;
  const k = s2 / (1 + vz);
  P[0] = cx + k * (V[0] * x + V[1] * y + V[2] * z); P[1] = cy - k * (V[3] * x + V[4] * y + V[5] * z);
  return true;
}
const M = 60;                                    // margin round the window, px
/** Which 1-degree blocks of a layer (top heights `blockTop`) reach the window. */
function visibleBlocks(blockTop, out) {
  let any = false;
  for (let b = 0; b < 360; b++) {
    const top = Math.min(blockTop[b], capHi);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, n = 0;
    for (const [i, a] of [[b * PER, -delta], [(b + 1) * PER, -delta], [b * PER, top], [(b + 1) * PER, top], [b * PER + PER / 2, top], [b * PER + PER / 2, -delta]]) {
      if (!proj(i, a)) continue;
      n++; if (P[0] < x0) x0 = P[0]; if (P[0] > x1) x1 = P[0]; if (P[1] < y0) y0 = P[1]; if (P[1] > y1) y1 = P[1];
    }
    out[b] = n >= 2 && x1 > -M && x0 < W + M && y1 > -M && y0 < H + M ? 1 : 0;
    if (out[b]) any = true;
  }
  return any;
}
/** Add to the current path the region between `top` and `bot` (tables, or bot = null: just below the horizon) over
 *  the visible blocks. */
function traceLayer(ctx, top, bot, vis) {
  let start = -1;
  for (let b = 0; b < 360; b++) if (!vis[b]) { start = b; break; }
  const ring = start < 0;
  const runs = [];
  if (ring) runs.push([0, 360]);
  else for (let k = 1; k <= 360; k++) {
    const b = (start + k) % 360;
    if (vis[b] && (runs.length === 0 || runs[runs.length - 1][1] !== start + k)) runs.push([start + k, start + k + 1]);
    else if (vis[b]) runs[runs.length - 1][1] = start + k + 1;
  }
  const hi = (i) => Math.min(top[i % N], capHi), lo = (i) => (bot ? Math.min(bot[i % N], capHi) : -delta);
  for (const [b0, b1] of runs) {
    // one step beyond each end, so the edge of the run is off the window
    const i0 = b0 * PER - (ring ? 0 : step), i1 = b1 * PER + (ring ? 0 : step);
    let first = true;
    for (let j = i0; j <= i1; j += step) { const i = ((j % N) + N) % N; if (!proj(i, hi(i))) continue; if (first) { ctx.moveTo(P[0], P[1]); first = false; } else ctx.lineTo(P[0], P[1]); }
    if (ring) { ctx.closePath(); first = true; }
    for (let j = i1; j >= i0; j -= step) { const i = ((j % N) + N) % N; if (!proj(i, lo(i))) continue; if (first) { ctx.moveTo(P[0], P[1]); first = false; } else ctx.lineTo(P[0], P[1]); }
    ctx.closePath();
  }
}
// per-land caches: each layer's highest point in each 1-degree block
const blockCache = new WeakMap();
function blockTops(land) {
  let c = blockCache.get(land);
  if (c) return c;
  c = land.layers.map((l) => { const t = new Float32Array(360); for (let b = 0; b < 360; b++) { let m = 0; for (let i = b * PER; i <= (b + 1) * PER; i++) m = Math.max(m, l.h[i % N]); t[b] = m; } return t; });
  c.snow = land.layers.map((l) => (l.snow ? Float32Array.from({ length: N }, (_, i) => Math.max(l.h[i], l.snow[i])) : null));
  blockCache.set(land, c);
  return c;
}
const vis = new Uint8Array(360);

/** Sutherland-Hodgman: keep the part of polygon `pts` ([az, alt]) with coordinate k (0 az, 1 alt) on the `keep` side of v. */
function clipPoly(pts, k, v, keepBelow) {
  const out = [], inside = (p) => (keepBelow ? p[k] <= v : p[k] >= v);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) { const t = (v - a[k]) / (b[k] - a[k]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}
const HP = [0, 0, 0];
function projAzAlt(az, alt) {
  const c = Math.cos(alt * DEG); HP[0] = c * Math.cos(az * DEG); HP[1] = -c * Math.sin(az * DEG); HP[2] = Math.sin(alt * DEG);
  const vz = V[6] * HP[0] + V[7] * HP[1] + V[8] * HP[2];
  if (vz < -0.94) return false;
  const k = s2 / (1 + vz);
  P[0] = cx + k * (V[0] * HP[0] + V[1] * HP[1] + V[2] * HP[2]); P[1] = cy - k * (V[3] * HP[0] + V[4] * HP[1] + V[5] * HP[2]);
  return true;
}
function traceTree(ctx, t, part, azWin) {
  for (const p of t.polys) {
    if (p.part !== part) continue;
    let pts = p.pts;
    if (pts.some((q) => q[1] > capHi)) pts = clipPoly(pts, 1, capHi, true);
    if (azWin) { pts = clipPoly(clipPoly(pts, 0, azWin[0], false), 0, azWin[1], true); }
    let first = true;
    for (const [a, h] of pts) { if (!projAzAlt(a, h)) continue; if (first) { ctx.moveTo(P[0], P[1]); first = false; } else ctx.lineTo(P[0], P[1]); }
    ctx.closePath();
  }
}
function treeVisible(t) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, n = 0;
  const h1 = Math.min(t.h1, capHi);
  for (const [a, h] of [[t.a0, -0.05], [t.a1, -0.05], [t.a0, h1], [t.a1, h1], [t.az, h1], [t.az, -0.05]]) {
    if (!projAzAlt(a, h)) continue;
    n++; x0 = Math.min(x0, P[0]); x1 = Math.max(x1, P[0]); y0 = Math.min(y0, P[1]); y1 = Math.max(y1, P[1]);
  }
  return n >= 2 && x1 > -M && x0 < W + M && y1 > -M && y0 < H + M;
}

// ---------- colour ----------
const rgb = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
/** A part's colour now: its day colour in the light there is, faded toward the sky's horizon colour with distance. */
function shade(base, dist, sky, hz, light) {
  const lit = base.map((v) => v * light + 3);
  const a = sky.atmo ? clamp((0.1 + 0.5 * dist) * (0.55 + 0.45 * sky.day), 0, 0.8) : 0;
  return lit.map((v, i) => lerp(v, hz[i], a));
}
/** How brightly the land is lit, 0.05 (night) .. 1. On another body (no air on most): the Sun's height alone. */
function lightLevel(sky) {
  if (eff.onSurface) return 0.05 + 0.6 * smooth(-0.5, 6, sky.sunAlt);
  return sky.atmo ? 0.05 + 0.95 * Math.pow(sky.day, 1.3) : 0.05;
}

/** The plain ground's fill colour for the landscape in force (ground.js); the old grey-green for `flat`. */
export function groundFill(sky, air) {
  const d = sky.day, lp = sky.atmo && air.lightPollution ? (state.bortle - 1) / 8 : 0, dd = landPaint().ground;
  const n = [9 + 10 * lp, 12 + 9 * lp, 11 + 8 * lp];
  return rgb(n.map((v, i) => lerp(v, dd[i], d)));
}

/** Draw the landscape in force. `bodyHex`: on another body, its colour ('#rrggbb'). */
export function drawLandscape(ctx, sky, bodies, bodyHex) {
  const land = activeLand();
  if (!land) return;
  V = cam.V; s2 = 2 * cam.s; cx = cam.cx; cy = cam.cy; W = cam.w; H = cam.h;
  const camAlt = Math.asin(clamp(V[8], -1, 1)) * RAD, camAz = Math.atan2(-V[7], V[6]) * RAD, half = Math.acos(clamp(cam.zMin, -1, 1)) * RAD;
  capHi = camAlt + half >= 89 ? 90 : Math.max(0.01, camAlt + half + 0.02 + 0.2 * cam.fov);
  if (camAlt - half > land.max + 0.5) return;                // looking well above it all
  delta = Math.min(0.05, 1.5 / cam.pxPerDeg);
  const want = 1.2 / cam.pxPerDeg / RES; step = 1; for (const k of STEPS) if (k <= want) step = k;
  const hz = horizonSkyRGB(sky), light = lightLevel(sky);
  const id = landNow(), paint = PAINT[id] || null;
  const tops = blockTops(land);
  // on another body: its own colour, far a shade lighter (dust and distance), near darker
  const own = bodyHex ? [1, 3, 5].map((i) => parseInt(bodyHex.slice(i, i + 2), 16)) : null;
  const colourOf = (layer) => {
    if (own) return own.map((v) => v * (layer.name === 'far' ? 1.0 : 0.82));
    if (paint && paint[layer.name]) return paint[layer.name];
    return (customPaint[id] && customPaint[id].colour) || land.colour || [70, 90, 60];
  };
  const trees = land.trees;
  const fillTrees = (pred) => {
    for (const t of trees) {
      if (!pred(t) || !treeVisible(t)) continue;
      // zoomed far in, a tree a degree wide would span thousands of windows: keep only the part near the window
      let azWin = null;
      if (cam.fov < 2 && Math.abs(camAlt) < 80) { const c = t.az + ((camAz - t.az + 540) % 360) - 180, w = half / Math.cos(camAlt * DEG) + 0.05; azWin = [c - w, c + w]; }
      const leaves = shade(paint.leaves, t.dist, sky, hz, light), trunk = shade(paint.trunk, t.dist, sky, hz, light);
      ctx.beginPath(); traceTree(ctx, t, 'trunk', azWin); ctx.fillStyle = rgb(trunk); ctx.fill();
      ctx.beginPath(); traceTree(ctx, t, 'leaves', azWin); ctx.fillStyle = rgb(leaves); ctx.fill();
    }
  };
  land.layers.forEach((layer, li) => {
    if (trees.length && layer.dist < 0.3) fillTrees((t) => t.dist >= 0.25);      // trees out in the fields, behind the hedges
    if (!visibleBlocks(tops[li], vis)) return;
    ctx.beginPath(); traceLayer(ctx, layer.h, null, vis);
    ctx.fillStyle = rgb(shade(colourOf(layer), layer.dist, sky, hz, light));
    ctx.fill('evenodd');
    if (layer.snow) {
      ctx.beginPath(); traceLayer(ctx, tops.snow[li], layer.snow, vis);
      ctx.fillStyle = rgb(shade(paint.snow, layer.dist, sky, hz, light * 0.92 + 0.02)); ctx.fill('evenodd');
    }
  });
  if (trees.length) fillTrees((t) => t.dist < 0.25);
  if (land.image) drawPanorama(ctx, land);
}

// ---------- a photographed panorama (data landscapes, js/landscape.js defineLand) ----------
const images = new Map();
function drawPanorama(ctx, land) {
  const spec = land.image;
  let img = images.get(spec.src);
  if (!img) { img = new Image(); img.decoding = 'async'; img.src = spec.src; img.onload = () => { state.landImageReady = (state.landImageReady || 0) + 1; }; images.set(spec.src, img); }
  if (!img.complete || !img.naturalWidth) return;
  const tops = blockTops(land);
  if (!visibleBlocks(tops[0], vis)) return;
  ctx.save();
  ctx.beginPath(); traceLayer(ctx, land.layers[0].h, null, vis); ctx.clip('evenodd');      // only the land: the sky above stays the app's own
  const iw = img.naturalWidth, ih = img.naturalHeight, aTop = spec.altTop, aBot = spec.altBottom;
  const da = Math.max(0.25, Math.min(2, 6 / cam.pxPerDeg));
  const p00 = [0, 0], p10 = [0, 0], p01 = [0, 0], base = ctx.getTransform();
  for (let b = 0; b < 360; b++) {
    if (!vis[b]) continue;
    for (let a = b; a < b + 1 - 1e-9; a += da) {
      const a2 = Math.min(b + 1, a + da);
      if (!projAzAlt(a, aTop)) continue; p00[0] = P[0]; p00[1] = P[1];
      if (!projAzAlt(a2, aTop)) continue; p10[0] = P[0]; p10[1] = P[1];
      if (!projAzAlt(a, aBot)) continue; p01[0] = P[0]; p01[1] = P[1];
      // the strip of the image for azimuths a..a2, mapped onto the parallelogram p00, p10, p01
      const u0 = ((((a - spec.az0) % 360) + 360) % 360) / 360 * iw, uw = (a2 - a) / 360 * iw;
      ctx.setTransform(base);
      ctx.transform((p10[0] - p00[0]) / uw, (p10[1] - p00[1]) / uw, (p01[0] - p00[0]) / ih, (p01[1] - p00[1]) / ih, p00[0], p00[1]);
      ctx.drawImage(img, u0, 0, Math.min(uw * 1.02 + 0.5, iw - u0), ih, 0, 0, Math.min(uw * 1.02 + 0.5, iw - u0), ih);
    }
  }
  ctx.restore();
}

// ---------- the sea ----------
/** Glitter on the water under the Sun (and a bright Moon): a long, narrow, soft streak from the horizon toward you. */
export function drawSea(ctx, sky, bodies, clipGround) {
  if (landNow() !== 'ocean' || !bodies) return;
  const streak = (b, strength, rgbStr) => {
    if (strength < 0.01) return;
    const h = b.hor, r = Math.hypot(h[0], h[1]);
    if (r < 1e-6) return;
    const p0 = [0, 0], p1 = [0, 0];
    if (!projectHor([h[0] / r, h[1] / r, 0], p0)) return;
    const d = 3 * DEG;
    if (!projectHor([Math.cos(d) * h[0] / r, Math.cos(d) * h[1] / r, -Math.sin(d)], p1)) return;
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
    if (len < 1e-3) return;
    const alt = Math.asin(clamp(h[2], -1, 1)) * RAD;
    const reach = len / 3 * clamp(4 + 1.2 * alt, 3, 40);             // a higher Sun: a longer, wider path
    ctx.save();
    ctx.beginPath(); clipGround(ctx); ctx.clip('evenodd');
    ctx.translate(p0[0], p0[1]); ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2); ctx.scale(clamp(0.08 + alt * 0.012, 0.08, 0.4), 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
    g.addColorStop(0, `rgba(${rgbStr},${strength})`); g.addColorStop(0.35, `rgba(${rgbStr},${strength * 0.45})`); g.addColorStop(1, `rgba(${rgbStr},0)`);
    ctx.fillStyle = g; ctx.fillRect(-reach * 1.2, -reach * 0.1, reach * 2.4, reach * 1.2);
    ctx.restore();
  };
  if (sky.atmo || eff.onSurface) {
    const sa = sky.sunAlt;
    streak(bodies.sun, 0.55 * smooth(-1.5, 1.5, sa) * (1 - 0.55 * smooth(15, 50, sa)) * (sky.sunDim ?? 1), sa < 12 ? '255,206,150' : '255,246,226');
    streak(bodies.moon, 0.32 * (1 - sky.day) * Math.pow(bodies.moon.phaseFrac || 0, 2) * smooth(-0.5, 2, sky.moonAlt), '206,214,230');
  }
}

/** Is the screen point (CSS px) behind the land? For clicks (picks.js) and names (labels.js). */
export function landHiddenAt(x, y) {
  const land = activeLand();
  return !!land && hidesHor(land, unproject(x, y));
}
