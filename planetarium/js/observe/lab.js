// observe/lab.js: the darkroom of the simulator: makes any frame of the session again from its description, masters from sets of frames, calibrated lights
// and stacks. It joins the image model (model.js: what the simulated camera writes) to the general tools (imaging/calibrate.js, imaging/stack.js: what
// anyone does with a camera's frames); nothing in those two knows about the simulator, and nothing they get is anything but the camera's numbers.
// Pure (no DOM): it runs in observe/labworker.js, and tools/check-observe.mjs runs it in Node.
//
// MEMORY. A frame of the session is a description (a few hundred bytes: seed, exposure, pointing ...), never pixels. The work is done on a region:
//   crop   1,024 x 1,024 pixels of the frame, where the student puts it (2 MB a frame)
//   small  the whole frame, averaged so that it is about 1,000 to 1,300 pixels wide (2 MB a frame; same-colored pixels averaged, so still a mosaic)
//   full   the whole frame, every pixel (33 MB a frame for the ASI071)
//   quick  as small, but made at that size to begin with, by a camera with pixels s times as wide (quickCamera below): the same light, noise, dust and
//          glow (no hot pixels), about s x s times faster. For the little pictures of a job's panels and the mosaic preview. Not the same numbers as `small`, pixel by pixel.
// Frames made lately are kept, up to RAW_BUDGET in all; masters and stacks up to MASTER_BUDGET. Combining goes strip by strip with at most
// STRIP_BUDGET of numbers at a time; a frame that is not kept is made again for each strip (only that strip of it: model.js job.roi).
import { makeFrame } from './model.js';
import { binnedSize } from './equipment.js';
import { combine, typicalSpread, findStars, matchStars } from '../imaging/stack.js';
import { normalizeFlat, calibrate } from '../imaging/calibrate.js';

export const RAW_BUDGET = 130e6, MASTER_BUDGET = 48e6, STRIP_BUDGET = 48e6, CROP = 1024;
export const ZERO = 512;             // added to calibrated numbers for the screen (so that numbers below zero show): the camera's own offset

/** The region { x, y, w, h (pixels of the file, after the camera's binning), s (averaging), W, H (size of the result) } for spec = { kind: 'crop' |
 *  'small' | 'full' | 'quick', cx, cy (the middle of the crop, 0 to 1 across the frame) }. */
export function regionOf(cam, bin, spec) {
  const fw = binnedSize(cam, cam.w, bin), fh = binnedSize(cam, cam.h, bin);
  if (spec.kind === 'crop') {
    const w = Math.min(CROP, fw) & ~1, h = Math.min(CROP, fh) & ~1, at = (c, n, size) => Math.max(0, Math.min(size - n, Math.round(c * size - n / 2))) & ~1;
    return { x: at(spec.cx ?? 0.5, w, fw), y: at(spec.cy ?? 0.5, h, fh), w, h, s: 1, W: w, H: h };
  }
  const s = spec.kind === 'small' || spec.kind === 'quick' ? Math.max(1, Math.ceil(fw / 1300)) : 1, size = (n) => (cam.color ? 2 * Math.floor(n / (2 * s)) : Math.floor(n / s));
  return { x: 0, y: 0, w: fw, h: fh, s, W: size(fw), H: size(fh), ...(spec.kind === 'quick' ? { quick: true } : {}) };
}
const regionKey = (r) => [r.x, r.y, r.w, r.h, r.s, r.quick ? 'q' : ''].join();

/** What makes frame d at the size of region reg directly: the camera with k x k of its pixels as one (k: averaging x binning). Such a pixel gathers k x k times the
 *  electrons and holds as many more, so a number on the 16-bit scale is the mean of the k x k it stands for, and its noise is k times less. */
function quickJob(s, d, reg) {
  const k = reg.s * d.bin, c = s.cam, cam = { ...c, id: c.id + '-q' + k, w: reg.W, h: reg.H, pix: c.pix * k, fullWell: c.fullWell * k * k, readNoiseMin: c.readNoiseMin * k, readNoiseMax: c.readNoiseMax * k };
  // (its hot pixels are left out: one of them would be a dot 16 pixels in size)
  const train = d.train && { ...d.train, prnu: false, hot: false, glow: d.train.glow && { ...d.train.glow, rate: d.train.glow.rate * k * k } }, dark = s.dark && { ...s.dark, at25: { [cam.id]: (s.dark.at25[c.id] || 0.3) * k * k } };
  return { cam, dark, train, bin: 1, sat: d.sat && { ...d.sat, x: d.sat.x / k, y: d.sat.y / k } };
}

/** The least recently used things go when the total is over the budget. */
function shelf(budget) {
  const m = new Map(); let total = 0;
  return {
    get(k) { const v = m.get(k); if (v) { m.delete(k); m.set(k, v); } return v; },
    put(k, v) { const n = v.byteLength; if (n > budget) return v; const old = m.get(k); if (old) { total -= old.byteLength; m.delete(k); } m.set(k, v); total += n; for (const [q, x] of m) { if (total <= budget) break; m.delete(q); total -= x.byteLength; } return v; },
    clear() { m.clear(); total = 0; }, bytes: () => total, has: (k) => m.has(k),
  };
}
export class Cancelled extends Error {}

/** deps: { loadTruth(meta), loadMaps(bodies) } (optional). See the methods. Everything that takes time takes ctl = { pause: async () => {} (awaited between
 *  frames), progress: (share, words) => {}, cancelled: () => false }. */
export function createLab(deps = {}) {
  const setups = new Map(), raw = shelf(RAW_BUDGET), made = shelf(MASTER_BUDGET), shifts = new Map();
  const calm = async (ctl) => { if (ctl && ctl.pause) await ctl.pause(); if (ctl && ctl.cancelled && ctl.cancelled()) throw new Cancelled('cancelled'); };
  const say = (ctl, p, words) => { if (ctl && ctl.progress) ctl.progress(p, words); };

  /** What the frames of a series share: { cam, tel, focal, reducerT, skyMu, seeing, stars, fields, dark }. */
  function addSetup(id, s) { setups.set(id, { ...s, truth: null }); }
  const camOf = (d) => setups.get(d.setup).cam;
  const bayerOf = (d) => (camOf(d).color ? camOf(d).bayer : null);

  /** Rows y0 to y1 (of the result) of frame d in region reg, as the camera writes them (or averaged s x s). */
  async function rowsOf(d, reg, y0, y1) {
    const s = setups.get(d.setup), cam = s.cam;
    if (d.type === 'light' && s.fields && s.fields.length && !s.truth) s.truth = await Promise.all(s.fields.map((m) => deps.loadTruth(m)));
    if (d.bodies && d.bodies.length && deps.loadMaps) await deps.loadMaps(d.bodies);
    if (reg.quick) {
      const f = makeFrame({ ...s, fields: undefined, ...d, truth: s.truth || [], stars: s.stars || { n: 0 }, ...quickJob(s, d, reg) }), sum = d.bin * d.bin;
      if (sum > 1) for (let i = 0; i < f.data.length; i++) f.data[i] = Math.min(65535, f.data[i] * sum);          // (a binned pixel is a sum)
      return y0 === 0 && y1 === reg.H ? f.data : f.data.slice(y0 * reg.W, y1 * reg.W);
    }
    const out = new Uint16Array(reg.W * (y1 - y0)), B = d.bin, k = reg.s, chunk = k > 1 ? 64 : y1 - y0;
    for (let a = y0; a < y1; a += chunk) {
      const b = Math.min(y1, a + chunk);
      const f = makeFrame({ ...s, fields: undefined, ...d, cam, truth: s.truth || [], stars: s.stars || { n: 0 }, roi: { x: reg.x * B, y: (reg.y + a * k) * B, w: reg.w * B, h: (b - a) * k * B } });
      if (k === 1) { out.set(f.data, (a - y0) * reg.W); continue; }
      // averages of k x k pixels, of one color on a color camera
      const c = cam.color ? 2 : 1, n = k * k;
      for (let Y = 0; Y < b - a; Y++) for (let X = 0; X < reg.W; X++) {
        const bx = c * k * Math.floor(X / c) + X % c, by = c * k * Math.floor(Y / c) + Y % c; let v = 0;
        for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) v += f.data[(by + c * j) * f.w + bx + c * i];
        out[(a - y0 + Y) * reg.W + X] = v / n + 0.5;
      }
    }
    return out;
  }
  const rawKey = (d, reg) => d.id + '/' + regionKey(reg);
  /** The same out of the shelf, if the whole region of that frame is on it or fits on it. */
  async function strip(d, reg, y0, y1) {
    let f = raw.get(rawKey(d, reg));
    if (!f && 2 * reg.W * reg.H <= 8.5e6) f = raw.put(rawKey(d, reg), await rowsOf(d, reg, 0, reg.H));
    return f ? f.subarray(y0 * reg.W, y1 * reg.W) : rowsOf(d, reg, y0, y1);
  }
  const frame = (d, reg) => strip(d, reg, 0, reg.H);

  /** frames(k, y0, y1) -> numbers of frame k, combined strip by strip. */
  async function combineAll(n, reg, options, frames, ctl, words, share = [0, 1]) {
    const { W, H } = reg, moves = options.shifts || null, margin = moves ? Math.ceil(Math.max(0, ...moves.map((s) => Math.abs(s.dy)))) + 2 * (options.step || 1) : 0;
    const rows = Math.max(16, Math.min(H, Math.floor(STRIP_BUDGET / (4 * n * W)) - 2 * margin)) & ~1, out = new Float32Array(W * H), strips = Math.ceil(H / rows);
    let floor = null, rejected = 0, used = 0;
    for (let y = 0, t = 0; y < H; y += rows, t++) {
      const a = Math.max(0, y - margin) & ~1, b = Math.min(H, y + rows + margin), list = [];
      for (let k = 0; k < n; k++) { list.push(await frames(k, a, b)); say(ctl, share[0] + (share[1] - share[0]) * (t + (k + 1) / (n + 1)) / strips, `${words}: frame ${k + 1} of ${n}${strips > 1 ? `, part ${t + 1} of ${strips}` : ''}`); await calm(ctl); }
      if (floor === null) floor = options.method === 'sigma' ? typicalSpread(list, { w: W, h: b - a, shifts: moves, step: options.step }) : 0;
      const r = combine(list, { ...options, w: W, h: b - a, floor, rows: [y - a, Math.min(H, y + rows) - a] });
      out.set(r.data, y * W); rejected += r.rejected; used += r.used; await calm(ctl);
    }
    return { data: out, rejected, used };
  }

  const masterKey = (m, reg) => ['m', m.method, m.frames.map((d) => d.id).join('+'), regionKey(reg)].join('/');
  /** A master frame: m = { frames: [descriptions], method }. Float32Array (camera numbers, offset and all). */
  async function master(m, reg, ctl, words = 'Master', share) {
    const key = masterKey(m, reg), old = made.get(key); if (old) return old;
    const r = await combineAll(m.frames.length, reg, { method: m.method }, (k, a, b) => strip(m.frames[k], reg, a, b), ctl, words, share);
    return made.put(key, r.data);
  }
  /** What calibrates a light, ready to use. cal = { dark: master | null, bias: master | null, scaleDark: true to scale the dark by the exposure times,
   *  flat: master | null, flatOffset: master | null }, master = { frames, method }. */
  async function tools(cal, reg, ctl, bayer, stage = 2) {
    const t = { dark: null, bias: null, flat: null };
    if (stage > 0 && cal.dark) t.dark = await master(cal.dark, reg, ctl, 'Master dark');
    if (stage > 0 && cal.bias && (!cal.dark || cal.scaleDark)) t.bias = await master(cal.bias, reg, ctl, 'Master bias');
    if (stage > 1 && cal.flat) {
      const key = ['n', masterKey(cal.flat, reg), cal.flatOffset ? masterKey(cal.flatOffset, reg) : ''].join('|'); t.flat = made.get(key);
      if (!t.flat) { const m = await master(cal.flat, reg, ctl, 'Master flat'), o = cal.flatOffset ? await master(cal.flatOffset, reg, ctl, 'Master for the flats') : null; t.flat = made.put(key, normalizeFlat(m, { w: reg.W, h: reg.H, bayer, offset: o }).data); }
    }
    return t;
  }
  const timeOf = (m) => m.frames[0].exposure;
  const apply = (light, d, cal, t, from) => calibrate(light, { ...t, from, darkScale: t.dark && t.bias && timeOf(cal.dark) > 0 ? d.exposure / timeOf(cal.dark) : 1 });
  /** One light at a stage: 0 as taken, 1 less the dark (or bias), 2 also divided by the flat. */
  async function calibrated(d, cal, stage, reg, ctl) {
    const t = await tools(cal, reg, ctl, bayerOf(d), stage), f = await frame(d, reg);
    return stage === 0 ? Float32Array.from(f) : apply(f, d, cal, t, 0);
  }
  const calKey = (cal) => JSON.stringify([cal.dark, cal.bias, cal.flat, cal.flatOffset].map((m) => m && [m.method, m.frames.map((d) => d.id)]).concat(!!cal.scaleDark));

  /** Lights stacked: options { method, kappa, align: 'off' | 'whole' | 'sub', stage: 0 as taken, 1, 2 }. Returns { data, rejected, used, shifts, lost: frames in
   *  which too few stars were found to line them up (they stay as they are) }. */
  async function stack(lights, cal, options, reg, ctl) {
    const bayer = bayerOf(lights[0]), step = bayer ? 2 : 1, stage = options.stage ?? 2, t = await tools(cal, reg, ctl, bayer, stage), n = lights.length;
    const get = async (k, a, b) => { const f = await strip(lights[k], reg, a, b); return stage === 0 ? Float32Array.from(f) : apply(f, lights[k], cal, t, a * reg.W); };
    let moves = null, lost = 0; const line = options.align && options.align !== 'off' && n > 1;
    if (line) {
      // stars in the middle rows of each frame, against those of the first
      const a = Math.max(0, (reg.H >> 1) - 512) & ~1, b = Math.min(reg.H, a + 1024), ck = [stage, calKey(cal), regionKey(reg)].join('/'); moves = []; let ref = null;
      for (let k = 0; k < n; k++) {
        const key = lights[k].id + '/' + ck; let s = shifts.get(key);
        if (!s) { s = findStars(await get(k, a, b), reg.W, b - a, { step }); if (shifts.size > 400) shifts.clear(); shifts.set(key, s); }
        if (!k) { ref = s; moves.push({ dx: 0, dy: 0 }); continue; }
        const m = matchStars(ref, s, { reach: 40 / Math.max(1, reg.s * lights[k].bin) + 4 }); if (!m) lost++; moves.push(m ? { dx: m.dx, dy: m.dy } : { dx: 0, dy: 0 });
        say(ctl, 0.3 * (k + 1) / n, `Finding the stars: frame ${k + 1} of ${n}`); await calm(ctl);
      }
    }
    const r = await combineAll(n, reg, { method: options.method, kappa: options.kappa, shifts: moves, step, subPixel: options.align === 'sub' }, get, ctl, 'Stacking', line ? [0.3, 1] : [0, 1]);
    return { ...r, shifts: moves, lost };
  }
  return { addSetup, frame, master, calibrated, stack, bayerOf, bytes: () => ({ raw: raw.bytes(), made: made.bytes() }), clear() { raw.clear(); made.clear(); shifts.clear(); } };
}

/** Floating-point numbers as the screen's 16-bit ones: `zero` added, rounded, held within 0 to 65535; no number becomes 0. */
export function forScreen(f, zero = 0) { const out = new Uint16Array(f.length); for (let i = 0; i < f.length; i++) { const v = f[i] + zero + 0.5; out[i] = v > 0 ? (v > 65535 ? 65535 : v) : 0; } return out; }
