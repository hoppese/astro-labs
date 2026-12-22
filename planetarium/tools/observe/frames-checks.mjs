// The checks of the four kinds of frame, calibration and stacking (js/observe/lab.js, train.js, series.js, imaging/calibrate.js, stack.js), called by
// tools/check-observe.mjs. Everything goes the way the page goes: frames described, made by the image model, then measured with the same box tool.
import fs from 'node:fs';
import * as EQ from '../../js/observe/equipment.js';
import * as M from '../../js/observe/model.js';
import * as TR from '../../js/observe/train.js';
import * as SE from '../../js/observe/series.js';
import * as FT from '../../js/observe/fits.js';
import { loadTruth, loadFieldIndex, fieldStarsOf } from '../../js/observe/fields.js';
import { createLab, regionOf, forScreen, RAW_BUDGET, MASTER_BUDGET, Cancelled } from '../../js/observe/lab.js';
import { boxStats, signalToNoise, findStars, matchStars } from '../../js/imaging/stack.js';

export async function checkFrames(ok, near) {
  const DATA = new URL('../../data/observe/', import.meta.url), readBytes = async (n) => { const b = fs.readFileSync(new URL(n, DATA)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const idx = await loadFieldIndex(async (n) => fs.readFileSync(new URL(n, DATA), 'utf8')), m51 = idx.fields.find((f) => /M 51/.test(f.label));
  const cam = EQ.cameraById('asi071'), o = EQ.optics('asi071', 'edge07', 1), st = fieldStarsOf(m51, 26.97);
  const stars = { n: st.length, vec: st.flatMap((s) => s.vec), v: st.map((s) => M.vFromG(s.g, s.bprp)), bv: st.map((s) => M.bvFromBpRp(s.bprp === s.bprp ? s.bprp : 0.98)) };
  const lab = createLab({ loadTruth: (m) => loadTruth(m, readBytes) }), common = { cam, tel: EQ.TELESCOPE, focal: o.focal, reducerT: 0.95, seeing: 3, dark: EQ.DARK };
  lab.addSetup('m51', { ...common, skyMu: 19.5, stars, fields: [m51] }); lab.addSetup('blank', { ...common, skyMu: 19.5, stars: { n: 0 }, fields: [] });
  let id = 0; const train = TR.trainOf(TR.newTrain(), 'asi071', 'edge07', 0), clean = { ...train, dust: [], glow: null, hot: false };
  const one = (type, exposure, more = {}) => ({ id: 'f' + ++id, type, setup: 'blank', exposure, gain: 90, bin: 1, tempC: -10, seed: 1000 + 7919 * id, centre: m51.vec, centreEnd: m51.vec, pa: 0, airmass: 1.1, train, vignetteCorner: 0.85, ...more });
  const some = (n, type, t, more) => Array.from({ length: n }, () => one(type, t, more)), set = (frames, method = 'mean') => ({ frames, method });
  const reg = regionOf(cam, 1, { kind: 'crop' }), W = reg.W, H = reg.H, box = (d, b) => boxStats(d, W, H, b, 'RGGB')[1];
  const BG = { x: 20, y: 20, w: 120, h: 120 }, none = { dark: null, bias: null, flat: null, flatOffset: null };
  const eOf = M.ePerAdu(cam, 90) / 4, rn = M.readNoise(cam, 90), rates = M.skyRate(cam, 19.5, o.scale, common), pn = (x, d = 2) => x.toFixed(d);
  const V = (x, y) => M.vignette(Math.hypot((reg.x + x - cam.w / 2) * cam.pix / 1000 - 0.3, (reg.y + y - cam.h / 2) * cam.pix / 1000 + 0.2), 0.85);

  console.log('== the four kinds of frame: what is in each, in electrons ==');
  {
    const b = await lab.frame(one('bias', 0, { train: clean }), reg), s = box(b, BG), pat = rn * Math.hypot(M.MODEL.PATTERN_COL, M.MODEL.PATTERN_ROW), q = 1 / 12;
    ok(near(s.mean, 512, 1.5) && near(s.sd * eOf, Math.hypot(rn, pat, Math.sqrt(q)), 0.12), `bias: mean ${pn(s.mean, 1)} (offset 512), spread ${pn(s.sd * eOf)} e⁻ (read noise ${pn(rn)} and the fixed pattern)`);
    const warm = (tempC, t) => one('dark', t, { tempC, train: clean, gain: 90 }), lvl = async (T, t) => (box(await lab.frame(warm(T, t), reg), { x: 0, y: 0, w: 1024, h: 1024 }).mean - 512) * eOf;
    const d60 = await lvl(20, 60), d240 = await lvl(20, 240), d6 = await lvl(26, 60);
    ok(near(d240 / d60, 4, 0.03) && near(d6 / d60, 2, 0.03) && near(d60, M.darkRate(cam, 20, EQ.DARK) * 60, 0.15), `dark current: ${pn(d60)} e⁻ in 60 s at 20 °C; four times the time gives ${pn(d240 / d60)} times as much, 6 °C warmer ${pn(d6 / d60)} times`);
    const v = box(await lab.frame(warm(20, 240), reg), BG).sd * eOf; ok(near(v, Math.sqrt(d240 + rn * rn + pat * pat + q), 0.15), `and has its own shot noise: ${pn(v)} e⁻ (√(${pn(d240, 1)} + ${pn(rn, 1)}² + pattern²) = ${pn(Math.sqrt(d240 + rn * rn + pat * pat))})`);
    const full = (type, t, more) => M.makeFrame({ ...common, ...one(type, t, { stars: { n: 0 }, skyMu: 19.5, ...more }), cam }), dk = full('dark', 300), at = (x, y) => boxStats(dk.data, dk.w, dk.h, { x, y, w: 60, h: 60 }, 'RGGB')[1].mean;
    ok(at(4880, 4) - at(200, 3000) > 200 && at(2400, 1600) - at(200, 3000) < 8, `amplifier glow in a 300 s dark: ${pn(at(4880, 4) - 512, 0)} above the offset in its corner, ${pn(at(2400, 1600) - 512, 0)} in the middle`);
    const f = full('flat', 3, { gain: 90 }), mid = (boxStats(f.data, f.w, f.h, { x: 2500, y: 1500, w: 80, h: 80 }, 'RGGB')[1].mean - 512) / 65020; ok(mid > 0.35 && mid < 0.65, `flat, 3 s: green pixels ${pn(100 * mid, 0)} % of the way to the top`);
    const long = full('flat', 60); ok(long.stats.saturatedPixels >= 0 && long.data.reduce((a, x) => a + (x === 65532 ? 1 : 0), 0) > 0.95 * long.data.length, 'flat, 60 s: clipped nearly everywhere');
    const roi = { x: 1200, y: 640, w: 512, h: 300 }, d = one('light', 60, { cosmics: true, sat: { x: 1400, y: 800, angle: 20 }, stars: { n: 0 }, skyMu: 19.5 }), a = M.makeFrame({ ...common, ...d }), p = M.makeFrame({ ...common, ...d, roi }); let bad = 0; for (let y = 0; y < 300; y++) for (let x = 0; x < 512; x++) if (p.data[y * 512 + x] !== a.data[(y + 640) * a.w + x + 1200]) bad++;
    ok(bad === 0, 'the same seed gives the same frame, and a part made alone is that part of the whole, number for number');
  }

  console.log('== the optical train: dust shadows of the right size, and what moves them ==');
  {
    const only = (where, size, dist) => ({ ...clean, prnu: false, pattern: false, dust: [{ where, x: 0.4, y: -0.2, size, dist }] }), bright = { gain: 0, vignetteCorner: 1 };
    const [w] = TR.shadowSizes('asi071', 'edge07'), mm = 3 / (2737 / 356), fr = await lab.master(set(some(12, 'flat', 3, { ...bright, train: only('window', 0.12, 3) })), reg), cx = cam.w / 2 + 0.4 / 0.00478 - reg.x, cy = cam.h / 2 - 0.2 / 0.00478 - reg.y;
    ok(near(w.mm, mm, 1e-9) && near(w.px, 81.6, 0.2), `a speck on the window, 3 mm from the sensor at f/${pn(2737 / 356, 1)}: a shadow ${pn(mm)} mm wide, ${pn(w.px, 0)} pixels`);
    // its light, measured along rings round its middle
    const s = [0, 0, 0, 0], n = [0, 0, 0, 0], ring = [[0, 5], [20, 33], [43, 50], [70, 90]]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!((x + y) & 1)) continue; const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), k = ring.findIndex(([a, b]) => r >= a && r < b); if (k >= 0) { s[k] += fr[y * W + x] - 512; n[k]++; } }
    const lv = s.map((v, k) => v / n[k] / (s[3] / n[3])), depth = M.dustShadow(3, 2737 / 356, 0.12, 114 / 356).depth; ok(near(lv[1], 1 - depth, 0.01) && lv[0] > lv[1] + 0.03 && lv[2] > 0.98, `it is a ring: middle ${pn(lv[0], 3)}, ring ${pn(lv[1], 3)} (${pn(1 - depth, 3)} expected), just outside ${pn(lv[2], 3)} of the light round it`);
    const a = { ...TR.newTrain() }, places = (s0, ang) => TR.dustOnSensor(TR.trainOf(s0, 'asi071', 'edge07', ang)), p0 = places(a, 0), p1 = places(a, 30), p2 = places(TR.refocus(a), 0), moved = (p, q, where) => p.filter((d, k) => d.where === where && Math.hypot(d.x - q[k].x, d.y - q[k].y) > 0.05).length;
    ok(moved(p0, p1, 'window') === 0 && moved(p0, p1, 'reducer') === 1 && moved(p0, p1, 'filter') === 2, 'turning the camera leaves the shadows of its own window where they were and moves those from the tube');
    ok(moved(p0, p2, 'window') === 0 && moved(p0, p2, 'reducer') === 1, 'refocusing moves the tube’s shadows and not the window’s');
    ok(TR.cleanTrain(JSON.parse(JSON.stringify(TR.moveDust(a)))).dust.length === a.dust.length && TR.cleanTrain('nonsense').dust.length === a.dust.length, 'the dust survives being saved and read back');
  }

  const darks = some(20, 'dark', 60), biases = some(20, 'bias', 0), flats = some(20, 'flat', 3), good = { dark: set(darks), bias: null, flat: set(flats), flatOffset: set(biases) };
  console.log('== calibration: an evenly lit sky comes out even ==');
  {
    const l = some(16, 'light', 60), rawS = (await lab.stack(l, good, { method: 'mean', stage: 0 }, reg)).data, darkS = (await lab.stack(l, good, { method: 'mean', stage: 1 }, reg)).data, cal = (await lab.stack(l, good, { method: 'mean' }, reg)).data;
    // means of 32 x 32 blocks (256 green pairs): their spread, against what the noise alone would give
    const blocks = (d) => { const out = []; for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) out.push(box(d, { x, y, w: 32, h: 32 }).mean); const m = out.reduce((a, b) => a + b) / out.length; return [m, Math.sqrt(out.reduce((a, b) => a + (b - m) ** 2, 0) / out.length), Math.max(...out.map((b) => Math.abs(b - m)))]; };
    const [m0, s0] = blocks(darkS), [m2, s2, worst] = blocks(cal), sd = box(cal, BG).sd, alone = sd / Math.sqrt(512);
    ok(s0 / m0 > 0.008 && s2 < 1.35 * alone, `blocks of the sky differ by ${pn(100 * s0 / m0)} % before the flat, ${pn(100 * s2 / m2)} % after it (the noise alone: ${pn(100 * alone / m2)} %; largest ${pn(100 * worst / m2)} %)`);
    const want = 60 * rates[1] / eOf; ok(near(m2 / want, 1, 0.05), `and the sky's level is the sky's: ${pn(m2, 1)} (${pn(want, 1)} without optics in the way; the flat is divided by its own mean)`);
    const green = (fn) => { let n = 0; for (let y = 0; y < H; y++) for (let x = (y & 1) ^ 1; x < W; x += 2) if (fn(y * W + x)) n++; return n; }, hotIn = (d) => { const s = box(d, BG); return green((i) => Math.abs(d[i] - s.mean) > 12 * s.sd); }, h0 = hotIn(rawS), h1 = hotIn(cal);
    ok(h0 > 40 && h1 < 0.12 * h0, `green hot pixels standing out by more than 12 σ: ${h0} before the dark, ${h1} after (the ones left are the hottest: their own shot noise stays)`);
    const spot = train.dust.map((d) => d).find((d) => d.where === 'window' && Math.abs(d.x) < 2), X = Math.round(cam.w / 2 + spot.x / 0.00478 - reg.x), Y = Math.round(cam.h / 2 + spot.y / 0.00478 - reg.y), ringOf = (d, a, b) => { let s = 0, n = 0; for (let y = Y - b; y <= Y + b; y++) for (let x = X - b; x <= X + b; x++) { const r = Math.hypot(x - X, y - Y); if (((x + y) & 1) && r >= a && r < b) { s += d[y * W + x]; n++; } } return s / n; };
    const dip = (d) => ringOf(d, 18, 36) / ringOf(d, 46, 64) - 1, err = sd * Math.sqrt(2 / 1525) / m2;
    ok(dip(darkS) < -0.02 && Math.abs(dip(cal)) < 3 * err, `a dust ring: ${pn(100 * dip(darkS), 1)} % before the flat, ${pn(100 * dip(cal), 1)} % after (noise ${pn(100 * err, 1)} %)`);
    // the wrong frames show
    const wrong = async (c) => (await lab.stack(l, { ...good, ...c }, { method: 'mean' }, reg)).data;
    const swept = { ...train, dust: TR.trainOf(TR.moveDust(TR.newTrain()), 'asi071', 'edge07', 0).dust }, oldFlat = await wrong({ flat: set(some(20, 'flat', 3, { train: swept })) }); ok(dip(oldFlat) < -0.02, `a flat taken before the dust moved leaves the ring (${pn(100 * dip(oldFlat), 1)} %)`);
    const cold = hotIn(await wrong({ dark: set(some(20, 'dark', 60, { tempC: -22 })) })), hole = await wrong({ dark: set(some(20, 'dark', 300)) }), holes = green((i) => hole[i] < m2 - 12 * sd);
    ok(cold > 3 * Math.max(4, h1) && holes > 40, `a dark 12 °C colder leaves ${cold} hot pixels; one five times as long digs ${holes} holes`);
    const scaled = hotIn(await wrong({ dark: set(some(20, 'dark', 300)), bias: set(biases), scaleDark: true })); ok(scaled < 0.12 * h0, `the same long dark scaled with the bias: ${scaled} left`);
    const clipped = await wrong({ flat: set(some(4, 'flat', 60)) }), [mc, sc] = blocks(clipped); ok(sc / mc > 0.8 * s0 / m0, `a clipped flat corrects nothing (blocks still differ by ${pn(100 * sc / mc)} %)`);
    const small = regionOf(cam, 1, { kind: 'small' }), f1 = one('light', 60), raw1 = await lab.frame(f1, small), few = { dark: set(darks.slice(0, 4)), bias: null, flat: set(flats.slice(0, 4)), flatOffset: set(biases.slice(0, 4)) }, c1 = await lab.calibrated(f1, few, 2, small), edge = (d, z) => (boxStats(d, small.W, small.H, { x: 4, y: 4, w: 60, h: 60 }, 'RGGB')[1].mean - z) / (boxStats(d, small.W, small.H, { x: 580, y: 380, w: 60, h: 60 }, 'RGGB')[1].mean - z);
    ok(edge(raw1, 512) < 0.89 && near(edge(c1, 0), 1, 0.015), `the whole frame, averaged 4 × 4: its corner at ${pn(100 * edge(raw1, 512), 1)} % of the middle before, ${pn(100 * edge(c1, 0), 1)} % after`);
  }

  console.log('== noise: exposure time, many short against one long, number of frames, noise in the master ==');
  {
    // M 51: a patch of the galaxy against a patch of sky, measured with the page's own tools, each frame calibrated
    const shotAt = async (t) => { const f = one('light', t, { setup: 'm51' }), d = await lab.calibrated(f, { ...good, dark: set(some(12, 'dark', t)) }, 2, reg); const g = box(d, { x: 560, y: 560, w: 40, h: 40 }), b = box(d, BG); return signalToNoise(g, b); };
    const T = [60, 120, 240, 480], r = []; for (const t of T) r.push(await shotAt(t));
    const slope = (y) => { const X = T.map(Math.log), Y = y.map(Math.log), mx = X.reduce((a, b) => a + b) / 4, my = Y.reduce((a, b) => a + b) / 4; return X.reduce((a, x, k) => a + (x - mx) * (Y[k] - my), 0) / X.reduce((a, x) => a + (x - mx) ** 2, 0); };
    const p = [slope(r.map((x) => x.signal)), slope(r.map((x) => x.noise)), slope(r.map((x) => x.snr))];
    ok(near(p[0], 1, 0.05) && near(p[1], 0.5, 0.05) && near(p[2], 0.5, 0.05), `sky-limited, 60 to 480 s: signal grows as t^${pn(p[0])}, noise as t^${pn(p[1])}, S/N as t^${pn(p[2])} (S/N ${r.map((x) => pn(x.snr)).join(', ')})`);
    const quarter = { x: 2300, y: 1500, w: 400, h: 400, s: 1, W: 400, H: 400 }, sdQ = (d) => boxStats(d, 400, 400, { x: 0, y: 0, w: 400, h: 400 }, 'RGGB')[1].sd * eOf;
    const plain = { train: { ...clean, prnu: false, pattern: false }, vignetteCorner: 1 };
    const sd = async (n, t) => sdQ((await lab.stack(some(n, 'light', t, plain), none, { method: 'mean' }, quarter)).data) * n, long = await sd(1, 60), short = await sd(60, 1), sky = 60 * rates[1], wantL = Math.hypot(Math.sqrt(sky), rn), wantS = Math.sqrt(sky + 60 * (rn * rn + 1 / 12));
    ok(near(long / wantL, 1, 0.05) && near(short / wantS, 1, 0.05) && short > 2 * long, `60 s in all: one frame has ${pn(long)} e⁻ of noise (√(sky + read²) = ${pn(wantL)}), sixty of 1 s added up ${pn(short)} (${pn(wantS)}: the read noise 60 times)`);
    const L = some(32, 'light', 60), many = { ...good, dark: set([...darks, ...some(80, 'dark', 60)]) }, by = []; for (const n of [1, 2, 4, 8, 16, 32]) by.push(sdQ((await lab.stack(L.slice(0, n), many, { method: 'mean' }, quarter)).data));
    ok([1, 2, 3, 4].every((k) => near(by[0] / by[k] / Math.sqrt(2 ** k), 1, 0.06)) && near(by[0] / by[5] / Math.sqrt(32), 1, 0.12), `stacking 1, 2, 4, 8, 16, 32 lights: noise ${by.map((x) => pn(x)).join(', ')} e⁻: falls ${[1, 2, 3, 4, 5].map((k) => pn(by[0] / by[k])).join(', ')} times (√N: 1.41, 2, 2.83, 4, 5.66)`);
    const B = []; for (const n of [1, 4, 16]) B.push(sdQ(await lab.master(set(some(n, 'bias', 0, { train: { ...clean, pattern: false } })), quarter))); ok(near(B[0] / B[1], 2, 0.1) && near(B[0] / B[2], 4, 0.25), `master bias of 1, 4, 16 frames: ${B.map((x) => pn(x)).join(', ')} e⁻`);
    const flat0 = { train: { ...clean, prnu: false }, vignetteCorner: 1 }, li = some(1, 'light', 60, flat0)[0], D = some(16, 'dark', 60, flat0), noise = async (k) => sdQ(await lab.calibrated(li, { ...none, dark: set(D.slice(0, k)) }, 1, quarter)), n1 = await noise(1), n16 = await noise(16), dv = rn * rn + 1 / 12 + 60 * M.darkRate(cam, -10, EQ.DARK), lv = 60 * rates[1] + dv;
    ok(near(n1, Math.sqrt(lv + dv), 0.06) && near(n16, Math.sqrt(lv + dv / 16), 0.06) && n1 > n16, `a light less one dark: ${pn(n1)} e⁻ of noise (${pn(Math.sqrt(lv + dv))} expected); less a master of 16: ${pn(n16)} (${pn(Math.sqrt(lv + dv / 16))})`);
  }

  console.log('== stacking: satellites, cosmic rays, dithering, lining up ==');
  {
    const plan = SE.planSeries({ count: 12, exposure: 60, t0: 0, seed: 5, dither: true, satellites: true }), c0 = M.cameraBasis(m51.vec, 0), k = cam.pix / 1000 / o.focal, un = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
    const lights = (dither) => plan.frames.map((f) => { const c = dither ? un(m51.vec.map((x, i) => x - k * (f.dx * c0.right[i] - f.dy * c0.up[i]))) : m51.vec; return one('light', 60, { setup: 'm51', seed: f.seed, centre: c, centreEnd: c, cosmics: true, sat: f.sat && { x: cam.w / 2 + f.sat.u * 1024, y: cam.h / 2 + f.sat.v * 1024, angle: f.sat.angle } }); });
    const still = lights(false), dith = lights(true), noDark = { ...none, bias: set(biases) }, sats = plan.frames.filter((f) => f.sat).length;
    const S = await lab.stack(dith, good, { method: 'sigma', align: 'whole' }, reg); let off = 0; S.shifts.forEach((s, i) => { off = Math.max(off, Math.abs(s.dx - plan.frames[i].dx), Math.abs(s.dy - plan.frames[i].dy)); });
    ok(S.lost === 0 && off < 0.35, `12 dithered frames of M 51 lined up by their stars, within ${pn(off)} pixels of where they were pointed`);
    // compared with a stack without any trail or hit
    const pure = still.map((d) => ({ ...d, id: d.id + 'p', sat: null, cosmics: false })), ref = (await lab.stack(pure, good, { method: 'mean' }, reg)).data, mean = (await lab.stack(still, good, { method: 'mean' }, reg)).data, sig = await lab.stack(still, good, { method: 'sigma' }, reg), med = (await lab.stack(still, good, { method: 'median' }, reg)).data;
    const s0 = box(ref, BG).sd, over = (d) => { let n = 0; for (let i = 0; i < d.length; i++) if (d[i] - ref[i] > 4 * s0) n++; return n; }, at = [over(mean), over(sig.data), over(med)];
    ok(sats >= 1 && at[0] > 100 && at[1] < 0.08 * at[0] && at[2] < 0.15 * at[0], `${sats} of 12 frames with a satellite, and cosmic rays: pixels more than 4 σ too bright: mean ${at[0]}, sigma clip ${at[1]}, median ${at[2]}`);
    ok(near(box(sig.data, BG).sd / s0, 1, 0.05) && box(med, BG).sd / s0 > 1.1, `the clipped mean is as quiet as the mean (${pn(box(sig.data, BG).sd / s0)}), the median noisier (${pn(box(med, BG).sd / s0)})`);
    const hp = M.hotPixels(cam, EQ.DARK.hotFraction), hot = []; for (let i = 0; i < hp.idx.length; i++) { const x = hp.idx[i] % cam.w - reg.x, y = Math.floor(hp.idx[i] / cam.w) - reg.y; if (x > 20 && y > 20 && x < 1004 && y < 1004 && hp.mult[i] > 500 && Math.hypot(x - 512, y - 512) > 330) hot.push(y * W + x); }
    const a = (await lab.stack(still, noDark, { method: 'sigma', align: 'whole' }, reg)).data, b = (await lab.stack(dith, noDark, { method: 'sigma', align: 'whole' }, reg)).data, left = (d) => hot.filter((i) => d[i] - box(d, { x: (i % W) - 12, y: Math.floor(i / W) - 12, w: 24, h: 24 }).mean > 8 * box(d, BG).sd).length;
    ok(hot.length > 15 && left(a) > 0.9 * hot.length && left(b) < 0.1 * hot.length, `no dark at all, sigma clip: of ${hot.length} hot pixels ${left(a)} stay without dithering, ${left(b)} with it`);
    const B4 = { bin: 1 }, sreg = regionOf(cam, 1, { kind: 'small' }); void B4; const u = findStars(await lab.frame(dith[0], sreg), sreg.W, sreg.H, { step: 2 }), v = findStars(await lab.frame(dith[1], sreg), sreg.W, sreg.H, { step: 2 }), m = matchStars(u, v, { reach: 14 });
    ok(m && near(m.dx * 4, plan.frames[1].dx, 1.5) && near(m.dy * 4, plan.frames[1].dy, 1.5), `the whole frame averaged 4 × 4 lines up too (${m && m.matched} stars)`);
  }

  console.log('== the timetable, memory, files ==');
  {
    const p = SE.planSeries({ count: 20, exposure: 60, t0: 1e12, seed: 3 }), q = SE.seriesAt(p, 1e12 + 30e3), z = SE.seriesAt(p, 1e12 + 61e3 * 4 + 1e3);
    ok(p.end === 1e12 + 1000 * (20 * 60 + 19) && q.done === 0 && near(q.fraction, 0.5, 1e-9) && z.done === 4 && SE.seriesAt(p, p.end).done === 20 && SE.seriesAt(p, p.end).left === 0, 'twenty 60 s frames: 20 min 19 s in all; half a minute in, half of the first; done at the end');
    ok(JSON.stringify(SE.planSeries({ count: 5, exposure: 1, t0: 0, seed: 9, dither: true, satellites: true })) === JSON.stringify(SE.planSeries({ count: 5, exposure: 1, t0: 0, seed: 9, dither: true, satellites: true })), 'the same seed gives the same series');
    const by = lab.bytes(); ok(by.raw <= RAW_BUDGET && by.made <= MASTER_BUDGET, `kept after all this: ${pn(by.raw / 1e6, 0)} MB of frames, ${pn(by.made / 1e6, 0)} MB of masters (at most ${RAW_BUDGET / 1e6} and ${MASTER_BUDGET / 1e6})`);
    { // the planner's quick small picture against the ordinary small one: the same scene and levels
      const d = one('light', 60, { setup: 'm51' }), kinds = []; for (const kind of ['small', 'quick']) { const g = regionOf(cam, 1, { kind }), f = await lab.frame(d, g), a = Array.from(f).sort((x, y) => x - y); kinds.push([a[a.length >> 1], a.reduce((x, y) => x + y, 0) / a.length]); }
      ok(near(kinds[0][0], kinds[1][0], 3) && near(kinds[0][1] / kinds[1][1], 1, 0.01), `the planner's quick picture has the levels of the ordinary small one (median ${pn(kinds[1][0], 0)} and ${pn(kinds[0][0], 0)}, mean ${pn(kinds[1][1], 1)} and ${pn(kinds[0][1], 1)})`); }
    let stopped = false; try { await lab.stack(some(5, 'light', 5), good, { method: 'mean' }, reg, { cancelled: () => true }); } catch (e) { stopped = e instanceof Cancelled; } ok(stopped, 'a stack no longer wanted stops');
    const data = Float32Array.of(-3.5, 1.25, 70000, 0), meta = { object: 'M 51', dateObs: '2026-12-22T08:00:00.000', exposure: 60, gain: 90, ePerAdu16: 0.25, bin: 1, pixUm: 4.78, camera: 'ZWO', telescope: 'C14', focal: 2737, aperture: 356, raJ: 202.47, decJ: 47.2, lat: 39.8, lon: -84.9, pa: 0, scale: 0.36, crval1: 202.47, crval2: 47.2, crpix1: 1, crpix2: 1, imageType: 'Master Light', stack: 20, history: ['mean of 20 light frames'] };
    const b = FT.fitsBytes({ w: 2, h: 2, f32: data, bayer: 'RGGB', meta }), hd = FT.readHeader(b), dv = new DataView(b.buffer, hd._dataStart), txt = String.fromCharCode(...b.subarray(0, hd._dataStart));
    ok(hd.BITPIX === -32 && hd.BZERO === undefined && hd.IMAGETYP === 'Master Light' && hd.STACKCNT === 20 && [0, 1, 2, 3].every((k) => dv.getFloat32(4 * k) === data[k]) && b.length % 2880 === 0 && /HISTORY\s+mean of 20 light frames/.test(txt), 'a stack saves as a floating-point FITS file, numbers below zero and all, with what was done in its header');
    const dk = FT.readHeader(FT.fitsBytes({ w: 2, h: 2, data: Uint16Array.of(1, 2, 3, 4), bayer: 'RGGB', meta: { ...meta, imageType: 'Dark Frame', noSky: true, history: [] } })); ok(dk.IMAGETYP === 'Dark Frame' && dk.CTYPE1 === undefined && dk.RA === undefined, 'a dark has no place on the sky in its header');
    const sc = forScreen(data, 512); ok(sc[0] === 509 && sc[1] === 513 && sc[2] === 65535 && sc[3] === 512, 'numbers for the screen: offset added, rounded, held within 16 bits');
  }
}
