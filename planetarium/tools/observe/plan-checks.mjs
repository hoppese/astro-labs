// The checks of job planning (js/imaging/plan.js, mosaic.js, js/observe/planmount.js, jobrun.js), called by tools/check-observe.mjs.
import * as P from '../../js/imaging/plan.js';
import { mosaicCanvas, createMosaic } from '../../js/imaging/mosaic.js';
import { createPlanMount } from '../../js/observe/planmount.js';
import { createRun } from '../../js/observe/jobrun.js';
import * as MT from '../../js/observe/mount.js';
import { loadConfig } from '../../js/observe/vendor/config.js';

const FIELD = [29.683 / 60, 19.716 / 60], D2R = Math.PI / 180, sep = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) / D2R;
const jobOf = (more = {}) => P.makeJob({ target: { name: 'Test', ra: 5, dec: 20 }, camera: { id: 'asi071', reducer: 'edge07', label: 'ASI071MC Pro', field: FIELD }, cols: 2, rows: 1, overlap: 15, angle: 0, frames: { count: 3, exposure: 60, gain: 90, bin: 1 }, dither: true, ...more });
/** A mount that goes everywhere in 10 s and has no limits, unless told otherwise. */
const easy = (more = {}) => ({ sides: () => [0, 1], check: () => ({ allowed: true, reasons: [] }), slewSeconds: () => 10, limits: () => [], lowUntil: () => null, sunAltitude: () => -40, ...more });

export async function checkPlan(ok, near) {
  console.log('== a job: panels, order, time budget, the run ==');
  // ---- geometry
  for (const dec of [0, 60, 85]) {
    const angle = 20, L = P.layoutPanels({ ra: 5, dec, field: FIELD, cols: 3, rows: 2, overlap: 15, angle }), c = P.vecOf(5, dec), mid = L.panels.reduce((a, p) => a.map((x, i) => x + P.vecOf(p.ra, p.dec)[i]), [0, 0, 0]), n = Math.hypot(...mid);
    // the overlap by another way: great-circle distance of neighboring centers against the field (no use of overlapOf); a camera's panels turn against each other away from the equator
    const apart = sep(P.vecOf(L.panels[0].ra, L.panels[0].dec), P.vecOf(L.panels[1].ra, L.panels[1].dec)), plain = 100 * (1 - apart / FIELD[0]);
    ok(L.ok && near(L.overlap.across, 15, 0.05) && near(L.overlap.down, 15, 0.05) && plain >= 14.95 && plain < (dec < 80 ? 17 : 25), `Dec ${dec}°: 3 × 2 panels overlap by ${L.overlap.across.toFixed(2)} % and ${L.overlap.down.toFixed(2)} % at the narrowest (15 asked for); by the distance of their centers ${plain.toFixed(1)} %`);
    ok(sep(mid.map((x) => x / n), c) < 0.02 && L.panels.every((p) => { const k = p.corners.map(([r, d]) => P.vecOf(r, d)); return near(sep(k[0], k[1]), FIELD[0], 0.002) && near(sep(k[1], k[2]), FIELD[1], 0.002) && near(sep(k[0], P.vecOf(p.ra, p.dec)), Math.hypot(...FIELD) / 2, 0.002); }), `Dec ${dec}°: the mosaic is centered on its target and every panel has the camera's size on the sphere`);
    // no holes: random places well inside the mosaic are all in some panel
    const ax = P.cameraAxes(c, angle); let seed = 7, out = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4000; i++) { const x = (rnd() - 0.5) * 0.93 * L.size[0] * D2R, y = (rnd() - 0.5) * 0.93 * L.size[1] * D2R, v = c.map((q, m) => q + x * ax.right[m] + y * ax.up[m]), r = Math.hypot(...v), u = v.map((q) => q / r); if (!L.panels.some((p) => P.insideFrame(u, P.vecOf(p.ra, p.dec), p.pa, FIELD))) out++; }
    ok(out === 0, `Dec ${dec}°: 4000 random places inside the mosaic all lie in a panel`);
  }
  { // a panel's angle: up at position angle 90 is east
    const L = P.layoutPanels({ ra: 5, dec: 0, field: FIELD, cols: 1, rows: 2, overlap: 10, angle: 90 }); ok(L.panels[0].ra > L.panels[1].ra && near(L.panels[0].dec, 0, 1e-3), 'camera angle 90°: the upper panel is the eastern one'); }
  { // serpentine
    const L = P.layoutPanels({ ra: 5, dec: 10, field: FIELD, cols: 4, rows: 3, overlap: 15, angle: 0 }), o = P.serpentine(L.panels), at = o.map((n) => L.panels[n - 1]);
    ok(new Set(o).size === 12 && at.every((p, i) => !i || Math.abs(p.row - at[i - 1].row) + Math.abs(p.col - at[i - 1].col) === 1), `order of visits, 4 × 3: every panel once, always on to a neighbor (${o.join(' ')})`);
    const j = jobOf({ cols: 4, rows: 3 }); ok(j.order.every((n, i) => n === i + 1) && j.panels.every((p, i) => p.row === at[i].row && p.col === at[i].col) , 'in a job the panels are numbered in the order of the visits'); }

  // ---- the budget against one worked by hand: 2 panels x 3 lights of 60 s; slew 10, settle 5, solve 30, focus 120, download 1 each, dither 6 between lights
  // one panel: 10 + 5 + 30 + 120 + 3 x 60 + 3 x 1 + 2 x 6 = 360 s
  const job = jobOf(), b = P.timeBudget(job, easy(), { t: 0 }), k = b.byKind;
  ok(b.total === 720 && b.lights === 6 && k.exposure === 360 && k.moving === 30 && k.centering === 60 && k.focus === 240 && k.readout === 6 && k.dither === 24, `time budget worked by hand: 2 × 360 s = ${b.total} s (exposures 360, moving 30, centering 60, focus 240, reading out 6, dithers 24)`);
  { const c = P.timeBudget(jobOf({ calibration: { dark: 2, flat: 3, bias: 4, flatExposure: 3 }, refocus: { rule: 'start' } }), easy(), { t: 0 });   // 720 - 120 + cover 30 + 2 x 61 + 4 x 1 + 3 x 4 = 768
    ok(c.total === 768 && c.byKind.calibration === 168 && c.byKind.focus === 120, `with darks, flats, biases and one focus run: ${c.total} s, by hand 768`);
    const d = P.timeBudget(jobOf({ refocus: { rule: 'frames', every: 2 }, dither: false, overheads: { focus: 100, download: 2 } }), easy(), { t: 0 });   // 2 x (45 + 180 + 6) + focus before lights 1, 3, 5 = 462 + 300
    ok(d.total === 762, `a focus run every 2 lights, changed allowances: ${d.total} s, by hand 762`); }

  // ---- limits and refusals inside a job
  { // each side may be used until t = 400 s (side 0) or for good (side 1): panel 2 (360 to 720 s) does not fit on side 0, so the flip comes before it
    const m = easy({ limits: (to) => (to.side === 0 ? [{ kind: 'meridian', at: 400e3 }] : []) }), c = P.timeBudget(job, m, { t: 0 }); ok(c.panels[0].flips === 0 && c.panels[1].flips === 1 && c.lights === 6 && c.steps.find((s) => s.kind === 'flip').start === 360e3, 'the meridian flip comes before a panel that would not fit, not in the middle of it');
    const lo = P.timeBudget(job, easy({ limits: () => [{ kind: 'altitude', at: 500e3 }] }), { t: 0 }); ok(lo.lights === 3 && lo.lost.length === 1 && lo.lost[0].panel === 2 && lo.lost[0].frames === 3 && /^Panel 2 would be below the 15° limit after 00:08/.test(P.budgetFacts(lo, { clock: (t) => new Date(t).toISOString().slice(11, 16), floor: 15 })[0]), 'a panel that sinks below the limit is named, with the time');
  }
  const config = loadConfig({ overrides: { site: { name: 'E', latitude: 39.8244, longitude: -84.9142, elevationM: 300 } } }), mount = createPlanMount(config), clock = (t) => new Date(t - 5 * 3600e3).toISOString().slice(11, 16);
  const at = (iso) => Date.parse(iso), M42 = { name: 'M 42', ra: 5.588, dec: -5.39 }, M31 = { name: 'M 31', ra: 0.7123, dec: 41.27 }, night = (target, more) => jobOf({ target, rows: 2, frames: { count: 10, exposure: 60, gain: 90, bin: 1 }, ...more });
  { const e = P.timeBudget(night(M42), mount, { t: at('2026-12-21T23:30Z') }); ok(e.lost.length > 0 && e.lost.every((l) => l.kind === 'altitude' && l.up > l.t) && e.steps.every((s) => s.kind !== 'expose'), 'M 42 before it has risen above 15°: the real gate refuses the slews and no light is planned');
    const south = P.timeBudget(night({ name: 'South', ra: 5.588, dec: -45 }), mount, { t: at('2026-12-22T04:00Z') }); ok(south.lights === 0 && south.lost.length === 4, 'Dec −45°: the real gate refuses every panel');
    const dawn = P.timeBudget(night({ name: 'x', ra: 12, dec: 55 }, { frames: { count: 60, exposure: 60, gain: 90, bin: 1 } }), mount, { t: at('2026-12-22T09:00Z') }), lit = dawn.steps.filter((s) => s.kind === 'expose'); ok(dawn.lost.some((l) => l.kind === 'sun') && lit.every((s) => mount.sunAltitude(s.end) <= config.sun.sunUpAltitudeDeg + 0.01) && dawn.dark, `a job into the dawn stops when the gate counts the Sun as up (last light ends ${clock(lit[lit.length - 1].end)})`);
    // every light of a job across the meridian ends inside the limits, by the planner's own mount and by the simulator's
    const f = P.timeBudget(night(M31, { cols: 3 }), mount, { t: at('2026-12-22T00:00Z') }); ok(f.steps.filter((s) => s.kind === 'flip').length === 1 && f.lights === 60, `M 31, 3 × 2 × 10 lights across the meridian: one flip, all 60 lights, ${clock(f.start)} to ${clock(f.end)}`); }

  // ---- the run: the simulator's own mount, a clock of 60 refreshes a second at x1000
  const run = (j, t0, { rate = 1000, stopAt = Infinity, refuse = 0 } = {}) => {
    const site = config.site, M = MT.createMount(t0), limit = { cwLimitDeg: config.limits.counterweightUpLimitDeg }, seen = { lights: [], bad: 0, over: [], order: [] };
    const carry = (t) => MT.advance(M, site, t, limit);
    const R = createRun({ job: j, mount, start: t0, from: { parked: true }, drive: {
      begin(s, t) { carry(t); seen.order.push(s.kind); if (s.kind === 'slew' || s.kind === 'flip') { const v = MT.checkSlew(M, config, s.to.ra, s.to.dec, t, s.to.side); if (!v.allowed || s.panel === refuse) return { refused: v.reasons.length ? v.reasons : ['no'] }; MT.startSlew(M, v.raD, v.decD, v.side, t); return { seconds: (MT.arrivalTime(M, site, t) - t) / 1000 }; } return {}; },
      end(s, t) { carry(t); if (s.kind === 'expose' && !s.part) { const p = MT.pointingOf(M, site, t), q = j.panels[s.panel - 1]; seen.lights.push(s.panel); seen.off = Math.max(seen.off || 0, sep(p.vec, P.vecOf(q.ra, q.dec))); if (!M.tracking || M.target || p.alt < 15) seen.bad++; } },
      over: (why, t) => seen.over.push([why, t]) } });
    let t = t0; while (!R.over && t < t0 + 86400e3) { t += rate * 1000 / 60; if (t >= stopAt) { R.stop(t); break; } R.advance(t, 20); } return { R, seen, M, t };
  };
  { const j = night(M31, { cols: 3, calibration: { dark: 2, flat: 2, bias: 2, flatExposure: 3 } }), t0 = at('2026-12-22T00:00Z'), { R, seen } = run(j, t0), took = (R.t - t0) / 1000, off = took - R.plan.total;
    ok(R.over === 'done' && seen.lights.length === 60 && seen.over.length === 1 && Math.abs(off) < 0.001 * R.plan.total, `M 31 at ×1000 with the simulated mount: planned ${R.plan.total.toFixed(0)} s, took ${took.toFixed(0)} s, all 60 lights, one end`);
    ok(seen.bad === 0 && seen.off < 5 / 3600, `every light was taken tracking, above 15°, within ${(seen.off * 3600).toFixed(1)}″ of its panel, before the meridian limit stops the mount`);
    const slow = run(j, t0, { rate: 10 }).R; ok(Math.abs(slow.t - R.t) < 1, 'at ×10 it ends at the same second');
    const s = run(j, t0, { stopAt: t0 + 1200e3 }); ok(s.R.over === 'stopped' && s.R.now === null && s.seen.over.length === 1 && s.R.lights === s.seen.lights.length && s.R.lights < 60 && (s.R.advance(t0 + 9e6), s.R.lights === s.seen.lights.length), `stopped after 20 minutes: ends once, ${s.R.lights} finished lights kept, nothing more is taken`);
    const no = run(j, t0, { refuse: 3 }); ok(no.R.over === 'done' && no.seen.lights.length === 50 && !no.seen.lights.includes(3) && no.R.lost.length === 1 && no.R.lost[0].panel === 3 && no.R.lost[0].frames === 10, 'a slew the gate refuses during the run: that panel is lost and named, the others are taken'); }

  // ---- saving and loading
  { const j = night(M42, { cols: 3, angle: 33, start: at('2026-12-22T04:00Z'), overheads: { focus: 90 }, calibration: { dark: 5, flat: 6, bias: 7, flatExposure: 2 }, refocus: { rule: 'frames', every: 12 } }), r = P.readJob(P.jobText(j)); ok(r.problems.length === 0 && JSON.stringify(r.job) === JSON.stringify(j), 'a job saved and loaded is the same job');
    const spoil = (f) => { const x = JSON.parse(P.jobText(j)); f(x); return P.readJob(JSON.stringify(x)); }; ok([P.readJob('hello'), P.readJob('{}'), spoil((x) => { x.panels[1].dec = 95; }), spoil((x) => { x.order = [1, 1, 2, 3, 4, 5]; }), spoil((x) => { x.grid.cols = 99; }), spoil((x) => { x.panels[0].frames.count = 1e9; })].every((x) => x.job === null && x.problems.length > 0), 'files that are not a job, or have impossible numbers, are refused with a reason'); }

  // ---- the mosaic preview: a made-up sky (one bright spot at a known place in the overlap, a level that depends on the place) seen by two panels
  { const L = P.layoutPanels({ ra: 5, dec: 60, field: FIELD, cols: 2, rows: 1, overlap: 15, angle: 0 }), w = 240, h = 160, scale = FIELD[0] * 3600 / w, spot = P.vecOf(5, 60.05), pics = L.panels.map((p) => {
      const c = P.vecOf(p.ra, p.dec), ax = P.cameraAxes(c, p.pa), data = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = c.map((q, m) => q + ((x + 0.5 - w / 2) * ax.right[m] - (y + 0.5 - h / 2) * ax.up[m]) * scale / 206264.8), r = Math.hypot(...v), s = sep(v.map((q) => q / r), spot) * 3600 / scale; data[y * w + x] = 100 + 1000 * Math.exp(-s * s / 8); }
      return { data, w, h, bayer: null, centre: c, pa: p.pa, scale }; }), g = mosaicCanvas(pics), m = createMosaic(g); for (const p of pics) m.add(p); const r = m.finish(0);
    let best = 0; r.data.forEach((v, i) => { if (v > r.data[best]) best = i; }); const ax = P.cameraAxes(g.centre, g.pa), x = best % g.w + 0.5 - g.w / 2, y = g.h / 2 - Math.floor(best / g.w) - 0.5, v = g.centre.map((q, i) => q + (x * ax.right[i] + y * ax.up[i]) * g.scale / 206264.8), n = Math.hypot(...v);
    ok(sep(v.map((q) => q / n), spot) * 3600 < 1.1 * g.scale && r.data[best] > 900 && r.data.filter((q) => q > 600).length < 24, `mosaic preview: a star in two panels appears once, ${(sep(v.map((q) => q / n), spot) * 3600 / g.scale).toFixed(2)} pixels from its place`);
    ok(near(r.data[Math.floor(g.h / 4) * g.w + 40], 100, 0.01) && r.covered > 0.97 && g.w * g.h <= 4.1e6, `and the level of the sky is kept (${(100 * r.covered).toFixed(0)} % of the canvas is covered)`); }
}
