// observe/planui.js: the "Plan" tab: a mosaic laid on the sky, what it costs in time, and carrying it out with the simulated mount and camera while the
// planetarium's clock runs at real time, ×10, ×100, ×1000 or to the end. The planning itself is imaging/plan.js (panels, order, steps, time budget),
// the carrying out is observe/jobrun.js; here are the tab, the drawing on the sky, the two handles, and the `drive` that does each step.
// A panel's frames are descriptions, as everywhere in Observe (OBSERVE.md, Memory): a job of a thousand lights holds no pixels. When a panel is done the
// darkroom makes ONE small picture of its first light for the sky; whole frames are made only when somebody opens them.
import { state } from '../state.js';
import { getFrame } from '../skyframe.js';
import { cam } from '../camera.js';
import { setRate, setTime } from '../clock.js';
import { projectPolyline, projTrueHor } from '../render/proj.js';
import { perf } from '../renderer.js';
import { esc, toast, download, isNarrow } from '../xui.js';
import { wallParts, wallToMs, fmtClock } from '../timeutil.js';
import { unit } from '../astro.js';
import { makeJob, jobText, readJob, timeBudget, budgetFacts, overheadsOf, layoutPanels, frameCornersOf, cameraAxes, vecOf, raDecOf, OVERHEADS, MAX_GRID } from '../imaging/plan.js';
import { autoStretch, buildLut } from '../imaging/stretch.js';
import { createRun } from './jobrun.js';
import { createPlanMount } from './planmount.js';
import { planSeries } from './series.js';
import { CAMERAS, REDUCERS, cameraById, optics } from './equipment.js';
import { regionOf } from './lab.js';
import * as MT from './mount.js';

export const PLAN_DEFAULTS = { cols: 3, rows: 2, overlap: 15, count: 5, exposure: 60, dark: 0, flat: 0, bias: 0, flatExposure: 3, focus: 'panel', every: 20, dither: true, start: '', overheads: {}, target: null, speed: 100, how: 'one' };
const SPEEDS = [1, 10, 100, 1000], D2R = Math.PI / 180;
const FOCUS = [['panel', 'at each panel'], ['start', 'once, at the start'], ['frames', 'every so many lights'], ['never', 'never']];
const KIND_WORDS = { exposure: 'Exposures', moving: 'Moving, settling', centering: 'Centering', focus: 'Focus runs', readout: 'Reading out', dither: 'Dithers', calibration: 'Calibration', waiting: 'Waiting' };
const HOW = [['one', 'One light of each panel'], ['stack', 'Each panel stacked'], ['cal', 'Stacked and calibrated']];

const num = (id, label, unit = '') => `<label class="ob-num" for="${id}"><span class="ob-l">${label}</span><span class="ob-step"><button type="button" class="ob-dn" data-for="${id}" aria-label="Less">−</button><input id="${id}" class="field" inputmode="decimal" autocomplete="off"><button type="button" class="ob-up" data-for="${id}" aria-label="More">+</button></span><span class="ob-u">${unit}</span></label>`;
const pick = (id, label) => `<select class="field" id="${id}" aria-label="${label}">${Array.from({ length: MAX_GRID }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>`;
export const planHtml = `
  <div id="obpForm" class="obp">
    <div class="ob-row obp-top"><span class="obp-target" id="obpTarget"></span><button type="button" class="btn quiet ob-small" id="obpUse"></button></div>
    <div class="obp-grid">
      <div class="ob-num"><span class="ob-l">Panels, across × down</span><span class="obp-by">${pick('obpCols', 'Panels across')}<span>×</span>${pick('obpRows', 'Panels down')}</span></div>
      ${num('obpOv', 'Overlap', '%')}
      ${num('obpN', 'Lights for each panel')}
      ${num('obpT', 'Exposure of each', 's')}
    </div>
    <div class="obp-grid obp-three">${num('obpDark', 'Darks at the end')}${num('obpFlat', 'Flats')}${num('obpBias', 'Biases')}</div>
    <div class="ob-row obp-go"><button type="button" class="btn primary" id="obpRun">Run the job</button><button type="button" class="btn ob-small" id="obpShow">Show on the sky</button><button type="button" class="btn quiet ob-small" id="obpSave">Save</button><button type="button" class="btn quiet ob-small" id="obpLoad">Load</button><input type="file" id="obpFile" accept=".json,application/json" hidden></div>
    <div class="obp-sum" id="obpSum" aria-live="polite"></div>
    <details class="ob-dig" id="obpMore"><summary>Focus, start, dither, time allowances (assumed)</summary>
      <div class="obp-grid">
      <label class="ob-sel"><span class="ob-l">Focus</span><select class="field" id="obpFocus">${FOCUS.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
      <label class="ob-sel"><span class="ob-l">Start (empty: at once)</span><input type="time" class="field" id="obpStart"></label>
    </div>
      <div class="obp-grid">${Object.entries(OVERHEADS).map(([k, o]) => num('obpO_' + k, o.label, 's')).join('')}${num('obpEvery', 'Focus after so many lights')}${num('obpFT', 'Exposure of a flat', 's')}</div>
      <label class="check"><input type="checkbox" id="obpDither"> Dither between the lights of a panel</label></details>
  </div>
  <div id="obpRunning" class="obp" hidden>
    <div id="obpHead" class="obp-head" aria-live="polite"></div>
    <div id="obpList" class="obp-list"></div>
    <div id="obpAfter"><div class="ob-row obp-mos"><select class="field" id="obpHow" aria-label="What to make the mosaic from">${HOW.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><button type="button" class="btn primary" id="obpMosaic">Show mosaic</button></div>
    <div class="ob-muted">A preview: panels are placed by their coordinates and averaged where they overlap. Nothing evens out their backgrounds, so seams may show.</div></div>
    <div class="ob-row"><button type="button" class="btn quiet ob-small" id="obpSkyAgain">Show on the sky</button><button type="button" class="btn quiet ob-small" id="obpBack">Back to the plan</button></div>
  </div>`;
/** The foot of the panel while a job runs: on every tab. */
export const jobHtml = `<div id="obJob" class="obj" hidden><div class="obj-l"><b id="obJobT"></b><span id="obJobL"></span></div><div class="ob-bar"><i id="obJobBar"></i></div>
  <div class="obj-b" role="group" aria-label="Clock speed">${SPEEDS.map((x) => `<button type="button" class="btn ob-small" data-job="${x}" title="${x === 1 ? 'Real time' : x + ' times as fast'}">${x === 1 ? '×1' : '×' + x}</button>`).join('')}<button type="button" class="btn ob-small" data-job="end" title="Skip to the end of the job">End</button><button type="button" class="btn quiet ob-small" id="obJobPause">Pause</button><button type="button" class="btn ob-small obj-stop" id="obJobStop">Stop</button></div></div>`;

const dur = (s) => { const m = Math.round(s / 60); return s < 90 ? `${Math.round(s)} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
const angle = (deg) => (deg >= 1 ? `${Math.floor(deg + 0.5 / 60)}° ${String(Math.round(deg * 60) % 60).padStart(2, '0')}′` : `${(deg * 60).toFixed(0)}′`);

/** ctx (observe/index.js): { S, body, canvas, site(), save(), render(), number(id, spec), newSet, describe, gatherSky, giveSky, fieldRadius, regionMiddle, exposureProblems, openFull(set, k), aim(vec, fov), stroke, label } */
export function createPlanner(ctx) {
  const { S, body } = ctx, $ = (id) => body.querySelector('#' + id), P = S.set.plan = { ...PLAN_DEFAULTS, ...S.set.plan };
  let loaded = null, budget = null, job = null, keyWas = '', at = 0, mount = null, mountOf = null, run = null, html = {};
  const put = (id, h) => { if (html[id] !== h) { html[id] = h; $(id).innerHTML = h; } }, clock = (t) => fmtClock(t, state.loc.tz), busy = () => !!(run && !run.R.over);
  const planMount = () => { if (mountOf !== S.config) { mountOf = S.config; mount = createPlanMount(S.config); } return mount; };
  /** A night is chosen (observe/nightui.js): the plan gives the job's length and says nothing about limits, flips or twilight. Those are for the student to find on the charts. */
  const night = () => ctx.nightOn(), freeMount = () => { const m = planMount(); return { ...m, sides: (to, t) => m.sides(to, t).slice(0, 1), check: () => ({ allowed: true, reasons: [] }), limits: () => [], lowUntil: () => null, sunAltitude: () => -90 }; };
  const fail = (words) => { S.note = words; ctx.render(); };

  // ---------------------------------------------------------------- the plan
  function startTime() {
    const m = /^(\d\d):(\d\d)/.exec(P.start); if (!m) return null; const w = wallParts(state.timeMs, state.loc.tz), t = wallToMs(w.year, w.month, w.day, +m[1], +m[2], 0, state.loc.tz);
    return t < state.timeMs - 60e3 ? t + 86400e3 : t;
  }
  /** What the job depends on, besides the clock. */
  const keyNow = () => JSON.stringify([P.cols, P.rows, P.overlap, P.count, P.exposure, P.dark, P.flat, P.bias, P.flatExposure, P.focus, P.every, P.dither, P.start, P.overheads, P.target, S.set.cam, S.set.reducer, S.set.angle, S.set.gain, S.set.bin]);
  function jobNow() {
    if (!P.target) return null; const key = keyNow(); if (loaded && loaded.key !== key) loaded = null; if (loaded) return { ...loaded.job, start: startTime() };
    const o = optics(S.set.cam, S.set.reducer, 1);
    return makeJob({ target: P.target, camera: { id: S.set.cam, reducer: S.set.reducer, label: o.cam.label, field: [o.wDeg, o.hDeg] }, angle: +S.set.angle, cols: P.cols, rows: P.rows, overlap: P.overlap, frames: { count: P.count, exposure: P.exposure, gain: Math.round(S.set.gain), bin: S.set.bin },
      calibration: { dark: P.dark, flat: P.flat, bias: P.bias, flatExposure: P.flatExposure }, dither: P.dither, refocus: { rule: P.focus, every: P.every }, start: startTime(), overheads: { ...o.reducer.overheads, ...P.overheads } });
  }
  /** The mount brought to time t; it says so when it stops at the meridian limit (after the lights: during them the plan keeps clear of it). */
  const carry = (t) => { if (MT.advance(S.mount, ctx.site(), t, { cwLimitDeg: S.config.limits.counterweightUpLimitDeg }) === 'meridian') S.note = AT_LIMIT; };
  const AT_LIMIT = 'The mount has reached the meridian limit and stopped tracking.';
  const mountAt = () => { const p = MT.pointingOf(S.mount, ctx.site(), S.mount.t); return S.mount.parked ? { parked: true } : { ra: p.raJ, dec: p.decJ, side: p.pierSide }; };
  /** The job and its time budget: worked out again when a setting changes, and every few seconds because the clock runs. */
  function plan(force = false) {
    const key = keyNow() + S.mount.parked + night(); if (!force && key === keyWas && performance.now() - at < 3000) return;
    if (key !== keyWas || !job) job = jobNow(); else if (job) job.start = startTime();
    keyWas = key; at = performance.now(); budget = job ? timeBudget(job, night() ? freeMount() : planMount(), { t: state.timeMs, from: mountAt() }) : null;
  }
  const shown = () => S.set.tab === 'plan';
  const useTarget = (t) => { P.target = { name: t.name, ra: t.raJ, dec: t.decJ, ...(t.kind === 'body' ? { moves: true } : {}) }; ctx.save(); ctx.render(); };

  function summary() {
    if (!job) return '<span class="ob-muted">Click a star or object on the sky, or search at the top: it becomes the middle of the mosaic.</span>';
    const b = budget, n = job.panels.length, lay = layoutOf(job), f = job.panels[0].frames, wanted = job.panels.reduce((s, p) => s + p.frames.count, 0), facts = budgetFacts(b, { clock, floor: S.config.limits.altitudeFloorDeg });
    const more = [...ctx.exposureProblems(cameraById(job.camera.id), f.exposure, f.gain, f.bin), ...(P.target && P.target.moves ? [`${job.target.name} moves against the stars; the panels stay where it was when you chose it.`] : []), ...(lay.ok ? [] : [`So near the pole, with the camera at one angle, the panels cannot overlap by ${job.grid.overlap}% everywhere.`]), ...facts];
    const seen = ctx.fieldsOf(vecOf(job.target.ra, job.target.dec), ...lay.size, job.angle); if (seen && seen.around && !seen.all(seen.around)) more.push(`The picture of ${seen.around.label.replace(/ \(.*/, '')} in this simulator is ${Math.round(seen.around.n * seen.around.scale / 60)}′ wide: beyond it, lights show stars only.`);
    const o = optics(job.camera.id, job.camera.reducer, 1);
    return `<div><b>${n === 1 ? 'One panel' : `${n} panels`}, ${wanted} light${wanted === 1 ? '' : 's'} of ${+f.exposure} s.</b> Covers ${angle(lay.size[0])} × ${angle(lay.size[1])}.</div>
      <div class="ob-muted">${esc(o.cam.label)}, ${esc(o.reducer.short)}, gain ${f.gain}, bin ${f.bin}, angle ${+job.angle.toFixed(1)}° (Camera tab)</div>
      ${b.lights === 0 && !b.steps.length ? '<div class="obp-clock"><b>None of it can be taken then.</b></div>' : `<div class="obp-clock"><b>${dur(b.total)}</b> by the clock, ${clock(b.start)} to ${clock(b.end)}${b.lights < wanted ? `, with ${b.lights} of the ${wanted} lights` : ''}</div>`}
      <div class="obp-kinds">${Object.entries(b.byKind).filter(([, s]) => s > 0).map(([k, s]) => `<span>${KIND_WORDS[k]}</span><span>${dur(s)}</span>`).join('')}</div>
      ${b.steps.some((s) => s.kind === 'flip') ? b.steps.filter((s) => s.kind === 'flip').map((s) => `<div class="ob-muted">Meridian flip at ${clock(s.start)}, ${b.panels[s.panel - 1].start === s.start ? 'before' : 'during'} panel ${s.panel}.</div>`).join('') : ''}
      ${more.map((x) => `<div class="ob-warn">${esc(x)}</div>`).join('')}`;
  }
  let layKey = '', lay = null;
  function layoutOf(j) {
    const key = JSON.stringify([j.target, j.grid, j.angle, j.rotator, j.camera.field]);
    if (key !== layKey) { layKey = key; lay = layoutPanels({ ra: j.target.ra, dec: j.target.dec, field: j.camera.field, ...j.grid, angle: j.angle, rotator: j.rotator }); } return lay;
  }

  // ---------------------------------------------------------------- saving and loading
  function save() { plan(true); if (!job) return; download(`job_${(job.target.name || 'target').replace(/[^\w]+/g, '_')}_${job.grid.cols}x${job.grid.rows}.json`, jobText(job), 'application/json'); }
  function load(text) {
    const r = readJob(text); if (!r.job) { toast(r.problems.slice(0, 3).join(' '), { kind: 'warn', ms: 8000 }); return false; }
    const j = r.job, C = CAMERAS.find((c) => c.id === j.camera.id), R = REDUCERS.find((x) => x.id === j.camera.reducer); if (!C || !R) { toast('This job is for a camera or a reducer that is not on the list here.', { kind: 'warn', ms: 8000 }); return false; }
    const f = j.panels[0].frames, w = j.start === null ? null : wallParts(j.start, state.loc.tz), two = (n) => String(n).padStart(2, '0'), o = optics(C.id, R.id, 1);
    Object.assign(S.set, { cam: C.id, reducer: R.id, angle: j.angle, gain: f.gain, bin: f.bin });
    Object.assign(P, { cols: j.grid.cols, rows: j.grid.rows, overlap: j.grid.overlap, count: f.count, exposure: f.exposure, dark: j.calibration.dark, flat: j.calibration.flat, bias: j.calibration.bias, flatExposure: j.calibration.flatExposure, focus: j.refocus.rule, every: j.refocus.every, dither: j.dither, overheads: j.overheads,
      target: j.target, start: w ? `${two(w.hour)}:${two(w.minute)}` : '' });
    j.camera.field = [o.wDeg, o.hDeg]; loaded = { job: j, key: keyNow() }; keyWas = ''; S.fill(); fill(); ctx.save(); ctx.render(); show(); return true;
  }

  // ---------------------------------------------------------------- running it
  /** What each step does to the simulated telescope and camera. */
  function driveOf(J) {
    const site = ctx.site(); let set = null;              // the frames being taken: one set for each panel and pier side
    const flush = () => { if (!set) return; const F = set.F, n = set.panel; set = null; if (F.frames.length) deliver(J, F, n); };
    return {
      begin(s, t) {
        carry(t);
        if (s.kind === 'slew' || s.kind === 'flip') {
          flush(); const v = MT.checkSlew(S.mount, S.config, s.to.ra, s.to.dec, t, s.to.side);        // the safety gate, with the mount as it really stands
          if (!v.allowed) { S.note = `Panel ${s.panel}: ${v.reasons.join(' ')}`; return { refused: v.reasons }; }
          if (S.note === AT_LIMIT) S.note = '';                 // (it moves on: only news while it stands there)
          if (J.job.rotator) S.turn = J.job.panels[s.panel - 1].pa;
          MT.startSlew(S.mount, v.raD, v.decD, v.side, t); S.mount.lastTarget = nameOf(J.job, s.panel); S.mount.lastRef = null; return { seconds: S.slewEst = (MT.arrivalTime(S.mount, site, t) - t) / 1000 };
        }
        if (s.kind === 'park') { flush(); MT.park(S.mount, t); return { seconds: S.slewEst = (MT.arrivalTime(S.mount, site, t) - t) / 1000 }; }
        if (s.kind !== 'expose') return {};
        const key = `${s.panel}${s.type}${s.panel ? S.mount.psi > 90 : ''}`; if (set && set.key !== key) flush();
        if (!set) {
          const c = J.job.camera, seed = (Math.random() * 4294967295) >>> 0;
          set = { key, panel: s.panel, F: ctx.newSet({ type: s.type, exposure: s.exposure, gain: s.gain, bin: s.bin, camId: c.id, reducer: c.reducer, name: s.panel ? nameOf(J.job, s.panel) : '', dither: !!s.panel && J.job.dither && s.of > 1 }), times: planSeries({ count: s.of, exposure: s.exposure, t0: t, seed, dither: !!s.panel && J.job.dither, satellites: !!s.panel && S.set.satellites }).frames };
          set.F.of = s.of; set.F.panel = s.panel;
        }
        set.next = ctx.describe(set.F, { ...set.times[s.k], k: s.k, start: t, end: t + s.seconds * 1000 }, S.mount, s.panel ? J.job.panels[s.panel - 1].pa : J.job.angle, ctx.regionMiddle(cameraById(J.job.camera.id)));
        return {};
      },
      end(s, t) {
        carry(t);
        if (s.kind === 'expose') { set.F.frames.push(set.next); if (s.panel) J.panels[s.panel - 1].frames++; }
        if (s.kind === 'download' && s.k === s.of - 1) flush();
      },
      over(why) { flush(); if (why === 'stopped') { MT.stop(S.mount); S.mount.tracking = false; } J.ended = true; },
    };
  }
  const nameOf = (j, n) => (j.panels.length > 1 ? `${j.target.name}, panel ${n}` : j.target.name);
  /** A finished set joins the session's frames; its stars were asked for when the job began. */
  function deliver(J, F, n) {
    F.firstNo = S.frameNo + 1; S.frameNo += F.frames.length;
    F.ready = (async () => { const sky = n ? await J.sky.get(n) : null; await ctx.giveSky(F, sky, J.rad); })(); F.ready.catch((e) => console.error(e));
    S.frames.add(F); J.sets.push(F); if (!n) return; J.panels[n - 1].sets.push(F);
    (async () => {      // its small picture: from the stars of our own files alone (to magnitude 16.5), which are there at once
      const early = await J.first.get(n), T = { ...F, setup: { ...F.setup } }, key = `${F.no}-small`; await ctx.giveSky(T, early, J.rad, key);
      const reg = regionOf(F.setup.cam, F.bin, { kind: 'quick' }), r = await S.frames.ask('thumb', { d: { ...F.frames[0], id: key + F.frames[0].id, setup: key }, reg, f: F.setup.cam.color ? 2 : 4 }, undefined, true), d = F.frames[0], j = J.job;
      const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h; J.tiles.push({ n, planes: [r.data, ...r.rest], stats: r.stats, cv, corners: frameCornersOf(d.centre, d.pa, j.camera.field) }); paint(J); ctx.redraw(); ctx.render();
    })().catch((e) => { if (e) console.error(e); });
  }
  /** The little pictures, all through one stretch: the automatic one of the panel with the darkest background, each color by itself (which makes that background gray). */
  function paint(J) {
    const mid = (t) => t.stats.reduce((a, s) => a + s.median, 0), ref = J.tiles.reduce((a, t) => (mid(t) < mid(a) ? t : a)); if (ref !== J.ref) { J.ref = ref; J.luts = ref.stats.map((s) => buildLut(autoStretch(s, { target: 0.16 }))); for (const t of J.tiles) t.done = false; }
    for (const t of J.tiles) {
      if (t.done) continue; t.done = true; const g = t.cv.getContext('2d'), im = g.createImageData(t.cv.width, t.cv.height), o = im.data, [a, b = a, c = a] = t.planes, [la, lb = la, lc = la] = J.luts;
      for (let i = 0, k = 0; i < a.length; i++, k += 4) { o[k] = la[a[i]]; o[k + 1] = lb[b[i]]; o[k + 2] = lc[c[i]]; o[k + 3] = 255; } g.putImageData(im, 0, 0);
    }
  }
  function start() {
    if (busy()) return; if (night()) { ctx.toNight(); return; } if (S.exp && !S.exp.done) { fail('The camera is taking frames: wait for them, or cancel them.'); return; } if (S.mount.target) { fail('The telescope is still moving: wait for it, or press Stop.'); return; }
    plan(true); if (!job) { fail('Choose a target first.'); return; } const f = job.panels[0].frames, bad = ctx.exposureProblems(cameraById(job.camera.id), f.exposure, f.gain, f.bin); if (bad.length) { fail(bad.join(' ')); return; }
    if (!budget.steps.some((s) => s.kind === 'expose')) { fail('Nothing can be taken now: the reasons are in the plan.'); return; }
    const o = optics(job.camera.id, job.camera.reducer, 1), J = { job: structuredClone(job), panels: job.panels.map((p) => ({ n: p.n, frames: 0, sets: [] })), sets: [], tiles: [], sky: new Map(), first: new Map(), rad: ctx.fieldRadius(o, true), ended: false };
    S.note = ''; S.viewer.shrink(); run = J; J.R = { over: null }; J.R = createRun({ job: J.job, mount: planMount(), start: state.timeMs, from: mountAt(), drive: driveOf(J) });
    stars(J); setRate(P.speed); show(); S.fill(); loop(); ctx.render(); body.scrollTop = 0;
  }
  /** The stars of every panel, from the moment the job starts, so that they are there before the frames are looked at: first those in our own files, which take
   *  a moment (the small pictures use them), then down to the faintest a light can show, which may have to come from the online service. Two panels at a time. */
  function stars(J) {
    const like = ctx.newSetFor(J.job), order = J.job.order;
    const all = (into, budgetMs, faintest) => {
      const list = order.slice(), waiting = new Map(); for (const n of list) into.set(n, new Promise((ok) => waiting.set(n, ok)));
      const next = async () => { while (list.length) { const n = list.shift(), p = J.job.panels[n - 1]; let sky = null; if (J.R.over !== 'stopped' || J.panels[n - 1].sets.length) try { sky = await ctx.gatherSky(like, vecOf(p.ra, p.dec), J.rad, budgetMs, faintest); } catch (e) { console.error(e); } waiting.get(n)(sky); } };
      return Promise.all([next(), next()]);
    };
    const early = all(J.first, 6000, 16.5), full = new Map(), go = early.then(() => { all(full, 10000, 20.5); }); for (const n of order) J.sky.set(n, go.then(() => full.get(n)));
  }
  let inside = false, late = 0;
  /** Called whenever the page wants to know where the telescope is: the job is carried on to the clock's time, with little work at a time. */
  function step() {
    if (inside || !busy()) return; inside = true;
    try {
      const R = run.R, t = state.timeMs; if (t < R.t - 2000) { if (!late) late = setTimeout(() => { late = 0; if (busy() && state.timeMs < run.R.t) { setTime(run.R.t); S.note = 'The clock cannot go back while a job runs.'; } }); return; }
      R.advance(t, 20); if (R.now && t > S.mount.t) carry(Math.min(t, R.now.end));
    } finally { inside = false; }
    if (run.ended) finished();
  }
  let ending = false, raf = 0;
  /** While a job runs: every refresh carries it on; "End" moves the clock along as fast as the steps can be worked out. */
  function loop() { cancelAnimationFrame(raf); if (!busy()) return; raf = requestAnimationFrame(loop); if (ending && !inside) { const R = run.R; inside = true; try { R.advance(Infinity, 12); } finally { inside = false; } setTime(R.t); if (run.ended) finished(); } else step(); }
  function finished() {
    if (run.told) return; run.told = true; ending = false; S.turn = null; setRate(1); const R = run.R;
    S.note = R.over === 'stopped' ? `Job stopped: ${R.lights} of ${wanted(run)} lights kept. Tracking is off.` : ''; S.fill(); setTimeout(ctx.render);
  }
  const wanted = (J) => J.job.panels.reduce((s, p) => s + p.frames.count, 0);
  function stop() { if (!busy()) return; run.R.stop(Math.max(state.timeMs, run.R.t)); finished(); ctx.render(); }
  function speed(x) { if (!busy()) return; if (x === 'end') { ending = true; state.playing = false; } else { ending = false; P.speed = +x; ctx.save(); setRate(+x); } ctx.render(); }
  function pause() { if (ending) { ending = false; ctx.render(); return; } if (state.playing) { state.playing = false; } else setRate(P.speed); ctx.render(); }

  // ---------------------------------------------------------------- the tab
  const STEP_WORDS = { wait: () => 'Waiting for the start', slew: (s) => `Moving to panel ${s.panel}`, flip: (s) => `Meridian flip, to panel ${s.panel}`, settle: (s) => `Panel ${s.panel}: settling`, solve: (s) => `Panel ${s.panel}: centering by the stars`, focus: (s) => `Panel ${s.panel}: focusing`, dither: (s) => `Panel ${s.panel}: dithering`, cover: () => 'Covering the telescope', park: () => 'Parking' };
  const stepWords = (s) => (STEP_WORDS[s.kind] ? STEP_WORDS[s.kind](s) : `${s.panel ? `Panel ${s.panel}: light` : { dark: 'Dark', flat: 'Flat', bias: 'Bias' }[s.type]} ${s.k + 1} of ${s.of}${s.kind === 'download' ? ', reading out' : ''}`);
  function running() {
    const J = run, R = J.R, now = R.now, sets = J.sets.filter((F) => F.type === 'light').length, took = (R.over ? R.t : state.timeMs) - R.start, sky = perf.sky || {}, up = (x) => (x > 0 ? `${Math.round(x)}° up` : 'down');
    put('obpHead', R.over ? `<div><b>${R.over === 'done' ? 'Job finished' : 'Job stopped'}</b>: ${R.lights} of ${wanted(J)} lights, ${clock(R.start)} to ${clock(R.t)}.</div><div class="ob-muted">Planned ${dur(R.plan.total)}, took ${dur(took / 1000)}.</div>${sets > J.tiles.length ? `<div class="ob-muted">Making the small pictures: ${J.tiles.length} of ${sets}.</div>` : ''}` + budgetFacts({ lost: R.lost }, { clock, floor: S.config.limits.altitudeFloorDeg }).map((x) => `<div class="ob-warn">${esc(x)}</div>`).join('')
      : `<div>Started ${clock(R.start)}, ends about ${clock(state.timeMs + 1000 * R.left(state.timeMs))}. Now <b>${clock(state.timeMs)}</b>.</div><div class="ob-muted">${esc(J.job.target.name)} ${up(planMount().altitude(J.job.target, state.timeMs))}, the Moon ${up(sky.moonAlt)}, the Sun ${Math.abs(Math.round(sky.sunAlt))}° ${sky.sunAlt < 0 ? 'below the horizon' : 'up'}.</div>`);
    const rows = J.job.order.map((n) => { const p = J.panels[n - 1], of = J.job.panels[n - 1].frames.count, on = now && now.panel === n, lost = R.lost.find((l) => l.panel === n), pic = J.tiles.some((t) => t.n === n);
      return `<div class="obp-row${on ? ' on' : ''}${lost ? ' lost' : ''}"><span class="obp-n">${n}</span><span class="obp-what">${on ? esc(stepWords(now).replace(/^Panel \d+: |,? to panel \d+$/g, '').replace(/^./, (c) => c.toUpperCase())) : p.frames ? `${p.frames} of ${of} lights` : lost ? 'Not taken' : R.over ? 'Not reached' : 'To come'}</span><i class="obp-bar"><i style="width:${(100 * p.frames / Math.max(1, of)).toFixed(0)}%"></i></i>${p.sets.length ? `<button type="button" class="btn quiet ob-small" data-panel="${n}"${pic ? '' : ' disabled title="Its first light is still being made"'}>Open</button>` : '<span></span>'}</div>`; });
    const cal = J.sets.filter((F) => F.type !== 'light').map((F) => `${F.frames.length} ${F.type === 'bias' ? 'biases' : F.type + 's'}`), calOn = now && now.part;
    if (cal.length || calOn) rows.push(`<div class="obp-row${calOn ? ' on' : ''}"><span class="obp-n">·</span><span class="obp-what">${calOn ? esc(stepWords(now)) : cal.join(', ') + ' (Frames tab)'}</span><span></span><span></span></div>`);
    put('obpList', rows.join('')); const L = $('obpList'), row = L.querySelector('.on'); if (now && now.panel !== J.seen && row) { J.seen = now.panel; const top = row.offsetTop - L.offsetTop; if (top < L.scrollTop || top > L.scrollTop + L.clientHeight - 60) L.scrollTop = top - 30; }      // the panel being taken stays in sight
    const pics = J.tiles.length; $('obpAfter').hidden = !R.over || !R.lights; $('obpMosaic').disabled = !pics || pics < sets; $('obpBack').hidden = !R.over;
    const c = S.frames.calNow(); $('obpHow').querySelector('[value=cal]').disabled = !c; if (P.how === 'cal' && !c) P.how = 'stack'; $('obpHow').value = P.how;
  }
  function render() {
    const on = busy(); $('obpForm').hidden = !!run; $('obpRunning').hidden = !run;
    const foot = body.querySelector('#obJob'); foot.hidden = !on;
    if (on) {
      const R = run.R, left = R.left(state.timeMs), words = R.now ? stepWords(R.now) : ''; if ($('obJobT').textContent !== words) $('obJobT').textContent = words; $('obJobL').textContent = `${dur(left)} left`; $('obJobBar').style.width = (100 * Math.min(1, 1 - left / Math.max(1, R.plan.total))).toFixed(1) + '%';
      for (const b of foot.querySelectorAll('[data-job]')) b.classList.toggle('on', b.dataset.job === 'end' ? ending : !ending && state.playing && state.rate === +b.dataset.job);
      const w = state.playing || ending ? 'Pause' : 'Go on'; if ($('obJobPause').textContent !== w) $('obJobPause').textContent = w; $('obJobPause').classList.toggle('on', !(state.playing || ending));
    }
    if (!shown()) return; if (run) { running(); return; }
    plan(); put('obpTarget', job ? `<b>${esc(job.target.name || 'Mosaic')}</b> <span class="ob-muted">middle at ${place(job.target)}</span>` : '<span class="ob-muted">No target yet</span>');
    const T = S.target, away = T && (!P.target || Math.abs(T.raJ - P.target.ra) > 1e-5 || Math.abs(T.decJ - P.target.dec) > 1e-4); $('obpUse').hidden = !away; if (away) { const w = P.target && T.name === P.target.name ? 'Back to its middle' : `Use ${T.name}`; if ($('obpUse').textContent !== w) $('obpUse').textContent = w; }
    put('obpSum', summary()); { const w = night() ? 'To the night' : 'Run the job'; if ($('obpRun').textContent !== w) $('obpRun').textContent = w; } for (const id of ['obpRun', 'obpShow', 'obpSave']) $(id).disabled = !job;
  }
  const place = (t) => { const m = Math.round(t.ra * 60 * 10) / 10, d = Math.round(Math.abs(t.dec) * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}h ${(m % 60).toFixed(1).padStart(4, '0')}m, ${t.dec < 0 ? '−' : '+'}${Math.floor(d / 60)}° ${String(d % 60).padStart(2, '0')}′`; };
  const middle = () => { const j = run ? run.job : job; return j ? vecOf(j.target.ra, j.target.dec) : null; };
  function show() { plan(); const j = run ? run.job : job; if (!j) return; S.viewer.shrink(); ctx.aim(middle(), Math.max(0.6, (isNarrow() ? 3.8 : 2.1) * Math.max(...layoutOf(j).size))); }
  function fill() {
    $('obpCols').value = P.cols; $('obpRows').value = P.rows; $('obpFocus').value = P.focus; $('obpDither').checked = P.dither; if (document.activeElement !== $('obpStart')) $('obpStart').value = P.start;
    for (const [id, n] of Object.entries(NUM)) { const e = $(id); if (document.activeElement !== e) e.value = n.fmt(n.get()); }
  }
  const whole = (key, max, min = 0) => ({ get: () => P[key], put: (v) => { P[key] = v; }, min, max: () => max, round: 1, ladder: [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100].filter((x) => x >= min && x <= max), fmt: (v) => String(Math.round(v)) });
  const secs = (key, max) => ({ get: () => P[key], put: (v) => { P[key] = v; }, min: 0.001, max, ladder: [0.01, 0.1, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 450, 600], fmt: (v) => String(+(+v).toPrecision(4)) });
  const NUM = {
    obpOv: { get: () => P.overlap, put: (v) => { P.overlap = v; }, min: 0, max: () => 50, step: 5, fmt: (v) => String(+(+v).toFixed(1)) }, obpN: whole('count', 100, 1), obpT: secs('exposure', () => Math.min(600, cameraById(S.set.cam).maxExposure)),
    obpDark: whole('dark', 60), obpFlat: whole('flat', 60), obpBias: whole('bias', 60), obpFT: secs('flatExposure', () => 60), obpEvery: whole('every', 100, 1),
    ...Object.fromEntries(Object.keys(OVERHEADS).map((k) => ['obpO_' + k, { get: () => overheadsOf({ overheads: P.overheads })[k], put: (v) => { P.overheads = { ...P.overheads, [k]: v }; }, min: 0, max: () => 900, step: OVERHEADS[k].seconds >= 30 ? 10 : 1, fmt: (v) => String(+(+v).toFixed(1)) }])),
  };
  function bind() {
    for (const [id, n] of Object.entries(NUM)) ctx.number(id, n);
    for (const [id, key] of [['obpCols', 'cols'], ['obpRows', 'rows']]) $(id).addEventListener('change', (e) => { P[key] = +e.target.value; ctx.save(); ctx.render(); ctx.redraw(); });
    $('obpFocus').addEventListener('change', (e) => { P.focus = e.target.value; if (P.focus === 'frames') $('obpMore').open = true; ctx.save(); ctx.render(); });
    $('obpDither').addEventListener('change', (e) => { P.dither = e.target.checked; ctx.save(); ctx.render(); });
    $('obpStart').addEventListener('change', (e) => { P.start = e.target.value; ctx.save(); ctx.render(); });
    $('obpUse').addEventListener('click', () => { useTarget(S.target); show(); });
    $('obpShow').addEventListener('click', show); $('obpSkyAgain').addEventListener('click', show); $('obpRun').addEventListener('click', start); $('obpSave').addEventListener('click', save);
    $('obpLoad').addEventListener('click', () => $('obpFile').click()); $('obpFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { load(f.size < 1e6 ? await f.text() : ''); } catch (err) { toast('This file could not be read.', { kind: 'warn' }); } });
    $('obpList').addEventListener('click', (e) => { const b = e.target.closest('[data-panel]'); if (!b) return; const F = run.panels[+b.dataset.panel - 1].sets.find((x) => S.frames.sets.includes(x)); if (!F) { toast('These lights have been removed.'); return; } S.frames.choose(F); ctx.openFull(F, 0); });
    $('obpHow').addEventListener('change', (e) => { P.how = e.target.value; ctx.save(); }); $('obpMosaic').addEventListener('click', () => S.frames.show({ kind: 'mosaic', sets: run.sets.filter((F) => F.type === 'light').map((F) => F.id), how: P.how, name: run.job.target.name }));
    $('obpBack').addEventListener('click', () => { run = null; keyWas = ''; ctx.render(); ctx.redraw(); });
    for (const b of body.querySelectorAll('[data-job]')) b.addEventListener('click', () => speed(b.dataset.job)); $('obJobPause').addEventListener('click', pause); $('obJobStop').addEventListener('click', stop);
    window.addEventListener('pointerdown', grab, true); window.addEventListener('pointermove', drag, true); window.addEventListener('pointerup', drop, true); window.addEventListener('pointercancel', drop, true);
    fill();
  }

  // ---------------------------------------------------------------- on the sky
  const PLAN = 'rgba(130,215,255,0.95)', DONE = 'rgba(159,227,176,0.8)', LOST = 'rgba(243,160,140,0.95)', NOW = 'rgba(255,170,80,0.95)';
  const editing = () => S.open && shown() && !run && !!job && !S.viewer.isOpen() && !state.vantage;
  let marks = null, held = null;
  function draw(g, frame) {
    const j = run ? run.job : shown() ? (plan(), job) : null; marks = null; if (!j) return;
    const at = (v) => { const q = [0, 0]; return projTrueHor(frame.starHor(v), q) ? q : null; }, R = run && run.R;
    if (run) for (const t of run.tiles) {
      const [a, b, , d] = t.corners.map(at); if (!a || !b || !d || Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) < 3) continue;
      g.save(); g.transform((b[0] - a[0]) / t.cv.width, (b[1] - a[1]) / t.cv.width, (d[0] - a[0]) / t.cv.height, (d[1] - a[1]) / t.cv.height, a[0], a[1]); g.drawImage(t.cv, 0, 0); g.restore();
    }
    for (const p of j.panels) {
      const c = p.corners.map(([ra, dec]) => vecOf(ra, dec)), pts = []; for (const v of [...c, c[0]]) pts.push(...frame.starHor(v)); const wide = j.camera.field[0] * cam.pxPerDeg;
      const lost = (R ? R.lost : budget.lost).some((l) => l.panel === p.n), on = R && R.now && R.now.panel === p.n, done = R && run.panels[p.n - 1].frames === p.frames.count, col = on ? NOW : lost ? LOST : done ? DONE : PLAN;
      ctx.stroke(g, projectPolyline(pts, j.camera.field[0] / 16, true), col, on ? 2 : 1.4, lost ? [6, 4] : null);
      // its number, clear of the overlap, where the numbers of neighbors would meet
      const e = Math.min(0.4, j.grid.overlap / 100 + 0.13), q = wide > 26 && at(unit(c[0].map((x, i) => (1 - 2 * e) * x + e * c[1][i] + e * c[3][i]))); if (q) ctx.label(g, String(p.n), q[0], q[1], col, 'center');
    }
    if (!editing()) return;
    // the two handles: move (in the middle) and turn (above the top side)
    const m = middle(), L = layoutOf(j), ax = cameraAxes(m, j.angle), q = at(m), h = Math.tan(L.size[1] / 2 * D2R) + Math.max(0.12 * Math.tan(L.size[1] / 2 * D2R), 26 / cam.pxPerDeg * D2R), top = at(unit(m.map((x, i) => x + Math.tan(L.size[1] / 2 * D2R) * ax.up[i]))), t = at(unit(m.map((x, i) => x + h * ax.up[i])));
    if (!q || !t || !top) return; marks = { move: q, turn: t }; ctx.stroke(g, [[...top, ...t]], PLAN, 1.2);
    for (const [k, p, sign] of [['move', q, '✥'], ['turn', t, '↻']]) { g.save(); g.beginPath(); g.arc(p[0], p[1], 13, 0, 7); g.fillStyle = held && held.kind === k ? '#d5f1ff' : 'rgba(130,215,255,0.92)'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(2,6,14,0.8)'; g.stroke(); g.fillStyle = '#06141f'; g.font = '700 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, p[0], p[1] + 1); g.restore(); }
  }
  const spot = (e) => { const r = ctx.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, near = (e) => { if (!marks || e.target !== ctx.canvas || !editing()) return null; const p = spot(e), reach = e.pointerType === 'mouse' ? 16 : 26; for (const k of ['move', 'turn']) if (Math.hypot(p[0] - marks[k][0], p[1] - marks[k][1]) < reach) return k; return null; };
  function grab(e) { const kind = e.button === 0 && !held ? near(e) : null; if (!kind) return; e.stopPropagation(); e.preventDefault(); const p = spot(e); held = { kind, id: e.pointerId, off: [p[0] - marks[kind][0], p[1] - marks[kind][1]] }; ctx.canvas.setPointerCapture(e.pointerId); ctx.redraw(); }
  function drag(e) {
    if (!held) { if (e.target === ctx.canvas && marks) { const k = near(e); ctx.canvas.style.cursor = k ? 'grab' : ''; } return; } if (e.pointerId !== held.id) return; e.stopPropagation();
    const p = spot(e), want = [p[0] - held.off[0], p[1] - held.off[1]], frame = getFrame(), at = (v) => { const q = [0, 0]; return projTrueHor(frame.starHor(v), q) ? q : null; };
    if (held.kind === 'move') {
      // the place on the sky under the pointer: steps in the plane touching the sky at the present middle, until it is drawn there
      let v = middle(); const k = 1e-4;
      for (let n = 0; n < 4; n++) { const ax = cameraAxes(v, 0), o = at(v), a = at(unit(v.map((x, i) => x + k * ax.right[i]))), b = at(unit(v.map((x, i) => x + k * ax.up[i]))); if (!o || !a || !b) return; const A = [(a[0] - o[0]) / k, (b[0] - o[0]) / k, (a[1] - o[1]) / k, (b[1] - o[1]) / k], D = A[0] * A[3] - A[1] * A[2], dx = want[0] - o[0], dy = want[1] - o[1], x = (A[3] * dx - A[1] * dy) / D, y = (A[0] * dy - A[2] * dx) / D, s = Math.min(1, 0.3 / Math.hypot(x, y)); v = unit(v.map((c, i) => c + s * (x * ax.right[i] + y * ax.up[i]))); }
      const q = raDecOf(v); P.target = { name: P.target.name, ra: q.ra, dec: q.dec };
    } else {
      const m = middle(), ax = cameraAxes(m, 0), o = at(m), n = at(unit(m.map((x, i) => x + 1e-3 * ax.up[i]))), w = at(unit(m.map((x, i) => x + 1e-3 * ax.right[i]))); if (!o || !n || !w) return;
      const d = [want[0] - o[0], want[1] - o[1]], u = d[0] * (n[0] - o[0]) + d[1] * (n[1] - o[1]), r = d[0] * (w[0] - o[0]) + d[1] * (w[1] - o[1]); S.set.angle = +((Math.atan2(-r, u) / D2R + 360) % 360).toFixed(1) % 360; S.fill();
    }
    ctx.redraw(); if (performance.now() - (held.drawn || 0) > 150) { held.drawn = performance.now(); ctx.render(); }
  }
  function drop(e) { if (!held || e.pointerId !== held.id) return; e.stopPropagation(); held = null; ctx.save(); ctx.render(); ctx.redraw(); }

  return { /** For the night: the job as it stands, its length on paper, and a job put here (the night's own). */
    nightJob() { plan(true); return job ? { job: structuredClone(job), end: budget.end, steps: budget.steps.length } : null; }, use(target, more) { P.target = target; Object.assign(P, more); keyWas = ''; job = null; fill(); ctx.save(); }, startTime, mountFor: planMount, touched() { keyWas = ''; fill(); ctx.save(); ctx.render(); },
    bind, render, fill, draw, busy, step, stop, show, load, _state: () => ({ job, budget, run, P, marks }),
    /** The tab was opened: the present target becomes the mosaic's, if there is none yet. */
    opened() { if (!P.target && S.target) useTarget(S.target); if (P.target && !run) { plan(); } }, current: () => (run ? run.job : null), forget() { if (busy()) stop(); run = null; keyWas = ''; } };
}
