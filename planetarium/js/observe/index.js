// observe/index.js: "Observe", the observing simulator. A student picks a target on the sky, the simulated mount (the CGX-L
// with the C14) slews to it in its own time while its camera frame moves across the sky, then the camera takes a frame made
// from the real stars of that field (observe/model.js), which comes back as raw numbers to stretch (observe/viewer.js).
// Loaded only when Observe is opened (menu, or ?observe=1 in the address). Nothing is sent anywhere; settings stay in the browser.
// See OBSERVE.md. It is a tool, not a tutor: it says what the mount and camera would do, never what to choose.

import { state, on, emit } from '../state.js';
import { getFrame } from '../skyframe.js';
import { getBodies } from '../ephem.js';
import { refEqj, refName } from '../objects.js';
import { setRate, setTime } from '../clock.js';
import { setDriver, releaseDriver } from '../nav.js';
import { cam, update, lookAtHor } from '../camera.js';
import { addOverlay } from '../renderer.js';
import { projectPolyline, projTrueHor } from '../render/proj.js';
import { azAltToHor, refractHor, unit, mulMV, airmass } from '../astro.js';
import { eff } from '../state.js';
import { makePanel, esc, readNumber, selectAllOnFocus, loadJSON, saveJSON, isNarrow } from '../xui.js';
import { frameCorners } from '../scope.js';
import { setLocation } from '../ui.js';
import { wallParts } from '../timeutil.js';
import { loadConfig } from './vendor/config.js';
import { evaluate, sunInfo } from './vendor/safety.js';
import { sunRaDec, pointing, formatHA } from './vendor/astro.js';
import * as MT from './mount.js';
import { CAMERAS, cameraById, optics, TELESCOPE, REDUCER, unityGain, readNoise, ePerAdu } from './equipment.js';
import { faintestUseful, fwhmArcsec } from './model.js';
import { gatherStars } from './stars.js';
import { createViewer } from './viewer.js';

export const OBSERVATORY = { name: 'Earlham Observatory', region: 'Richmond, Indiana, USA', lat: 39.8244, lon: -84.9142, elev: 300, tz: 'America/Indiana/Indianapolis' };
const KEY = 'astro-labs.planetarium.observe.v1';
const SKIES = [[21.7, 'Dark site'], [21.0, 'Rural'], [19.5, 'Suburban'], [18.5, 'Small town center'], [17.5, 'City']];
const EXPOSURES = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 450, 600];
const DEFAULTS = { cam: 'asi071', reducer: true, exposure: 10, gain: 90, bin: 1, sky: 19.5, seeing: 3.0, angle: 0, rule: 'auto' };

const S = { panel: null, viewer: null, open: false, set: { ...DEFAULTS, ...loadJSON(KEY, {}) }, mount: null, config: null,
  follow: true, fovGoal: null, target: null, verdict: null, exp: null, frameNo: 0, note: '', lastEval: 0, worker: null, jobs: new Map(), jobId: 0 };
const D2R = Math.PI / 180;
const $ = (sel) => S.panel.body.querySelector(sel);
const save = () => saveJSON(KEY, S.set);

// ---------------------------------------------------------------- site, config, mount
function siteOf(loc) { return { name: loc.name, latitude: loc.lat, longitude: loc.lon, elevationM: loc.elev || 0 }; }
function makeConfig() { S.config = loadConfig({ overrides: { site: siteOf(state.loc) } }); }
const site = () => S.config.site;
function syncMount() {
  const ev = MT.advance(S.mount, site(), state.timeMs, { cwLimitDeg: S.config.limits.counterweightUpLimitDeg });
  if (ev === 'meridian') S.note = 'Tracking stopped at the meridian limit (the counterweight bar would rise too far).';
}
const pointNow = () => MT.pointingOf(S.mount, site(), state.timeMs);
/** The frame's top side: the camera angle with the tube west of the pier; turned half round after a meridian flip. */
const effectivePA = (side) => MT.framePA(S.set.angle, side);

/** The first moment from `from` on when the Sun is 15 degrees below the horizon or lower (tonight's dark), on the half hour. */
function tonight(from) {
  const st = { latitude: state.loc.lat, longitude: state.loc.lon };
  const sunAlt = (t) => { const s = sunRaDec(t); return pointing(t, st, s.ra, s.dec).alt; };
  if (sunAlt(from) < -15) return from;
  for (let t = from; t < from + 30 * 3600e3; t += 600e3) if (sunAlt(t) < -15) return Math.ceil(t / 1800e3) * 1800e3;
  return from;
}

// ---------------------------------------------------------------- target
function setTargetFromSelection() {
  const ref = state.selected;
  if (!ref || ref.kind === 'con') { S.target = null; S.verdict = null; render(); return; }
  const frame = getFrame(), bodies = getBodies(frame), u = refEqj(ref, frame, bodies);
  if (!u) return;
  const b = frame.beta, v = unit([u[0] - b[0], u[1] - b[1], u[2] - b[2]]), rd = MT.raDecFromVec(v);
  S.target = { ref, name: refName(ref, bodies), kind: ref.kind, vec: v, raJ: rd.ra, decJ: rd.dec };
  judge(); render();
}
function judge() {
  if (!S.target) { S.verdict = null; return; }
  if (S.target.kind === 'body') {
    // a planet or the Moon moves against the stars: take its place again now
    const frame = getFrame(), u = refEqj(S.target.ref, frame, getBodies(frame));
    if (u) { const b = frame.beta, v = unit([u[0] - b[0], u[1] - b[1], u[2] - b[2]]), rd = MT.raDecFromVec(v); Object.assign(S.target, { vec: v, raJ: rd.ra, decJ: rd.dec }); }
  }
  S.verdict = MT.checkSlew(S.mount, S.config, S.target.raJ, S.target.decJ, state.timeMs);
  S.lastEval = performance.now();
}

// ---------------------------------------------------------------- actions
function go() {
  if (!S.target) return;
  syncMount(); judge();
  if (!S.verdict.allowed) { render(); return; }
  if (S.exp && !S.exp.done) { S.note = 'The camera is taking a frame: wait for it, or cancel it, before moving the telescope.'; render(); return; }
  const v = S.verdict;
  S.slewEst = MT.slewEstimate(S.mount, site(), v.raD, v.decD, v.side, state.timeMs);
  MT.startSlew(S.mount, v.raD, v.decD, v.side, state.timeMs);
  S.mount.lastTarget = S.target.name;           // what a frame says it was aimed at
  S.note = '';
  if (!state.playing || Math.abs(state.rate) > 10 || state.rate < 0) setRate(1);
  if (S.follow) { startFollow(); S.fovGoal = Math.max(cam.fov, 40); }
  render();
}
function stopMount() { MT.stop(S.mount); S.mount.tracking = false; S.note = 'Stopped. Tracking is off.'; render(); }
function parkMount() {
  if (S.exp && !S.exp.done) return;
  const r = evaluate({ type: 'park' }, { config: S.config, now: state.timeMs, status: MT.statusOf(S.mount, site(), state.timeMs), connection: 'connected' });
  if (!r.allowed) { S.note = r.reasons.join(' '); render(); return; }
  S.slewEst = Math.max(MT.axisTime(MT.PARK.phi - S.mount.phi), MT.axisTime(MT.PARK.psi - S.mount.psi));
  MT.park(S.mount, state.timeMs); S.mount.lastTarget = ''; if (!state.playing) setRate(1); render();
}
function setTracking(on) {
  if (!on) { S.mount.tracking = false; render(); return; }
  const r = evaluate({ type: 'tracking', on: true }, { config: S.config, now: state.timeMs, status: { ...MT.statusOf(S.mount, site(), state.timeMs), mount: { ...MT.statusOf(S.mount, site(), state.timeMs).mount, atPark: S.mount.parked } }, connection: 'connected' });
  if (!r.allowed) { S.note = r.reasons.join(' '); render(); return; }
  S.mount.tracking = true; render();
}
function speed(kind) {
  if (kind === 'skip') {
    syncMount();
    if (S.mount.target) { setTime(state.timeMs + (S.slewEst || 60) * 1000 + 2000); }
    else if (S.exp && !S.exp.done) setTime(Math.max(state.timeMs, S.exp.tEnd + 50));
    return;
  }
  setRate(kind === 'x10' ? 10 : 1);
}

// ---------------------------------------------------------------- the camera
function worker() {
  if (S.worker === null) {
    try {
      S.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      S.worker.onmessage = (ev) => { const j = S.jobs.get(ev.data.id); if (!j) return; S.jobs.delete(ev.data.id); ev.data.error ? j.reject(new Error(ev.data.error)) : j.resolve(ev.data.frame); };
      S.worker.onerror = () => { S.worker = false; };
    } catch (e) { S.worker = false; }
  }
  return S.worker;
}
async function makeFrameAsync(job) {
  const w = worker();
  if (!w) { const { makeFrame } = await import('./model.js'); return makeFrame(job); }        // no module workers: on the page itself
  const id = ++S.jobId;
  return new Promise((resolve, reject) => { S.jobs.set(id, { resolve, reject }); w.postMessage({ id, job }); });
}

async function takeFrame() {
  if (S.exp && !S.exp.done) return;
  syncMount();
  const set = S.set, camera = cameraById(set.cam), T = +set.exposure;
  const devices = { camera: { gainMin: 0, gainMax: camera.gainMax, maxBin: 4, exposing: false } };
  const r = evaluate({ type: 'camera.expose', duration: T, gain: Math.round(set.gain), bin: set.bin }, { config: S.config, now: state.timeMs, devices });
  const reasons = [...r.reasons];
  if (T > camera.maxExposure) reasons.push(`The ${camera.label} takes exposures of at most ${camera.maxExposure} s.`);
  if (S.mount.target) reasons.push('The mount is still moving: wait for the slew to finish.');
  if (reasons.length) { S.note = reasons.join(' '); render(); return; }
  const t0 = state.timeMs, p = MT.pointingOf(S.mount, site(), t0), parked = S.mount.parked || p.alt < 0;
  const pa = effectivePA(p.pierSide), o = optics(set.cam, set.reducer, 1);
  // with tracking off the mount stands still while the sky turns: where its centre has gone by the end
  const end = MT.pointingOf(S.mount.tracking ? S.mount : { ...S.mount }, site(), t0 + T * 1000);
  const centreEnd = S.mount.tracking ? p.vec : end.vec;
  const job = { cam: camera, tel: TELESCOPE, focal: o.focal, reducerT: set.reducer ? REDUCER.transmission : 1, bin: set.bin, gain: Math.round(set.gain), exposure: T, pa,
    centre: p.vec, centreEnd, skyMu: parked ? 99 : +set.sky, seeing: +set.seeing, airmass: airmass(Math.max(1, p.alt)), seed: (Math.random() * 4294967295) >>> 0, stars: { n: 0, vec: [], v: [], bv: [] } };
  S.exp = { t0, tEnd: t0 + T * 1000, phase: 'stars', done: false, frame: null, job, p, parked, set: { ...set }, name: parked ? '' : S.mount.lastTarget || '' };
  S.note = '';
  if (!state.playing || state.rate < 0 || state.rate > 10) setRate(1);
  render();
  const exp = S.exp;
  try {
    if (!parked) {
      const drift = Math.acos(Math.min(1, p.vec[0] * centreEnd[0] + p.vec[1] * centreEnd[1] + p.vec[2] * centreEnd[2]));
      const rad = Math.hypot(o.wDeg, o.hDeg) / 2 * D2R * 1.05 + drift + 30 / 3600 * D2R;
      const vLim = Math.max(8, Math.min(20.5, faintestUseful({ ...job, exposure: Math.max(T, 0.01) }) + 0.5));
      const st = await gatherStars(drift > 0 ? unit([p.vec[0] + centreEnd[0], p.vec[1] + centreEnd[1], p.vec[2] + centreEnd[2]]) : p.vec, rad + drift / 2, vLim, getFrame().years);
      job.stars = { n: st.n, vec: st.vec, v: st.v, bv: st.bv };
      exp.starInfo = { n: st.n, vLim, complete: st.complete, sources: st.sources };
    } else exp.starInfo = { n: 0, vLim: 0, complete: null, sources: [] };
    if (exp !== S.exp) return;
    exp.phase = 'exposing';
    exp.frame = await makeFrameAsync(job);
  } catch (e) {
    console.error(e);
    if (exp === S.exp) { exp.done = true; S.note = 'The frame could not be made (' + e.message + ').'; }
  }
  render();
}
function cancelFrame() { if (S.exp && !S.exp.done) { S.exp.done = true; S.exp = null; S.note = 'Exposure cancelled.'; render(); } }
function deliver() {
  const e = S.exp; e.done = true;
  S.frameNo++;
  const cam0 = e.job.cam, o = optics(cam0.id, e.set.reducer, e.set.bin);
  const meta = {
    n: S.frameNo, object: e.name || 'no target', dateObs: new Date(e.t0).toISOString().slice(0, 23), exposure: e.job.exposure, gain: e.job.gain, bin: e.job.bin,
    pixUm: cam0.pix, focal: e.job.focal, aperture: TELESCOPE.aperture, camera: 'ZWO ' + cam0.label, telescope: TELESCOPE.label + (e.set.reducer ? ' + ' + REDUCER.label : ''),
    raJ: e.p.raJ * 15, decJ: e.p.decJ, adcTop: e.job.bin > 1 ? 65535 : (2 ** cam0.bits - 1) * 2 ** (16 - cam0.bits), pa: e.job.pa, scale: o.scale, pierSide: e.p.pierSide === MT.PIER_EAST ? 'EAST' : 'WEST', lat: site().latitude, lon: site().longitude,
    ePerAdu16: ePerAdu(cam0, e.job.gain) / 2 ** (16 - cam0.bits), wDeg: o.wDeg, hDeg: o.hDeg, tracking: e.job.centreEnd === e.job.centre, parked: e.parked,
    stars: e.starInfo, fwhm: fwhmArcsec(e.job.seeing, TELESCOPE), sky: e.job.skyMu, seeing: e.job.seeing, alt: e.p.alt, airmass: e.job.airmass,
    crval1: e.p.raJ * 15, crval2: e.p.decJ, crpix1: cam0.w / (2 * e.job.bin) + 0.5, crpix2: cam0.h / (2 * e.job.bin) + 0.5, targetKind: S.target ? S.target.kind : '',
  };
  S.viewer.show(e.frame, meta);
  if (isNarrow()) S.panel.peek(true);           // a phone: the frame takes the screen, the panel folds to its title
  S.exp = null;
  render();
}

// ---------------------------------------------------------------- following the telescope with the view
function telescopeHor(frame) {
  const p = pointNow(), h = frame.starHor(p.vec);
  return eff.refraction ? refractHor(h) : h;
}
function startFollow() {
  S.follow = true;
  setDriver({
    step(now, frame) {
      syncMount();
      // the slew has ended: close in, so the camera's field is a few times its own size across the view
      if (S.wasSlewing && !S.mount.target && !S.mount.parked) { const o = optics(S.set.cam, S.set.reducer); S.fovGoal = Math.max(1, 5 * o.wDeg); }
      S.wasSlewing = !!S.mount.target;
      update(frame); lookAtHor(telescopeHor(frame));
      if (S.fovGoal) { const k = 0.12; cam.fov = Math.exp(Math.log(cam.fov) + (Math.log(S.fovGoal) - Math.log(cam.fov)) * k); if (Math.abs(Math.log(cam.fov / S.fovGoal)) < 0.01) { cam.fov = S.fovGoal; S.fovGoal = null; } update(frame); }
      return !!S.mount.target || !!S.fovGoal;
    },
    release() { S.follow = false; S.fovGoal = null; render(); },
    clampFov: (f) => f,
  });
  emit('render');
}

// ---------------------------------------------------------------- drawing on the sky
const COL = 'rgba(255,170,80,0.95)', HALO = 'rgba(2,6,14,0.75)', LIM = 'rgba(255,110,110,0.85)';
function stroke(ctx, strips, color, width = 1.5, dash = null) {
  ctx.save(); ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); for (const s of strips) { if (s.length < 4) continue; ctx.moveTo(s[0], s[1]); for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]); } };
  if (dash) ctx.setLineDash(dash);
  path(); ctx.lineWidth = width + 2; ctx.strokeStyle = HALO; ctx.stroke(); ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  ctx.restore();
}
function label(ctx, text, x, y, color, align = 'left') {
  ctx.save(); ctx.font = "600 11.5px 'Source Sans 3', system-ui, sans-serif"; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
const eqdVec = (raH, dec) => { const a = raH * 15 * D2R, d = dec * D2R; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
function firstOnScreen(strips) { for (const s of strips) for (let i = 0; i < s.length; i += 2) if (s[i] > 30 && s[i] < cam.w - 120 && s[i + 1] > 70 && s[i + 1] < cam.h - 80) return [s[i], s[i + 1]]; return null; }
function drawObserve(ctx, R) {
  if (!S.open || state.vantage) return;
  syncMount();
  const frame = R.frame, Mdh = frame.Mdh, L = S.config.limits;
  // 1. limits: the altitude floor, the declination limit, the meridian limit for the side the tube is on, the Sun's zone
  const alt = []; for (let az = 0; az <= 360; az += 2) alt.push(...azAltToHor(az, L.altitudeFloorDeg));
  const sa = projectPolyline(alt, 2, true); stroke(ctx, sa, LIM, 1.3, [7, 5]);
  const pa = firstOnScreen(sa); if (pa) label(ctx, `${L.altitudeFloorDeg}° altitude limit`, pa[0] + 6, pa[1] - 9, LIM);
  const dl = []; for (let ra = 0; ra <= 24.001; ra += 0.1) dl.push(...mulMV(Mdh, eqdVec(ra, L.decMinDeg)));
  const sd = projectPolyline(dl, 2, true); stroke(ctx, sd, LIM, 1.1, [2, 5]);
  const pd = firstOnScreen(sd); if (pd) label(ctx, `Dec ${L.decMinDeg}° limit`, pd[0] + 6, pd[1] + 10, LIM);
  const p = pointNow(), lst = frame.lst;
  if (!S.mount.parked) {
    // tracking (hour angle growing) stops where the counterweight bar rises L.counterweightUpLimitDeg above horizontal
    // west of the pier: the hour angle where tracking must stop; east of the pier: the farthest east the tube may point
    const k = (90 + L.counterweightUpLimitDeg) / 15 - 6, haLim = p.pierSide === MT.PIER_WEST ? k : -k;
    const ml = []; for (let d = -89.5; d <= 89.5; d += 1) ml.push(...mulMV(Mdh, eqdVec(lst - haLim, d)));
    const sm = projectPolyline(ml, 2, true); stroke(ctx, sm, LIM, 1.3, [10, 4, 2, 4]);
    const pm = firstOnScreen(sm); if (pm) label(ctx, 'meridian limit (tube ' + (p.pierSide === MT.PIER_WEST ? 'west' : 'east') + ' of pier)', pm[0] + 6, pm[1], LIM);
  }
  const sun = sunInfo(S.config, frame.timeMs);
  if (sun.guarded) {
    const c = mulMV(Mdh, eqdVec(sun.ra, sun.dec)), z = [0, 0, 1], e = unit(c[2] > 0.99 ? [1, 0, 0] : [c[1] * z[2] - c[2] * z[1], c[2] * z[0] - c[0] * z[2], c[0] * z[1] - c[1] * z[0]]);
    const n = [c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0]], r = S.config.sun.avoidanceDeg * D2R, ring = [];
    for (let k = 0; k <= 72; k++) { const a = k / 72 * 2 * Math.PI; ring.push(...[0, 1, 2].map((i) => c[i] * Math.cos(r) + Math.sin(r) * (e[i] * Math.cos(a) + n[i] * Math.sin(a)))); }
    const sr = projectPolyline(ring, 2, true); stroke(ctx, sr, 'rgba(255,220,90,0.95)', 1.6);
    const ps = firstOnScreen(sr); if (ps) label(ctx, `Sun: keep ${S.config.sun.avoidanceDeg}° away`, ps[0] + 6, ps[1], 'rgba(255,220,90,0.95)');
  }
  // 2. the target, a small dashed circle
  if (S.target) {
    const q = [0, 0];
    if (projTrueHor(frame.starHor(S.target.vec), q)) { ctx.save(); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(160,220,255,0.9)'; ctx.beginPath(); ctx.arc(q[0], q[1], 13, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
  }
  // 3. where the telescope points: the camera's field, its top side marked, at its true size and turn
  const o = optics(S.set.cam, S.set.reducer, 1), f = frameCorners(p.vec, o.wDeg, o.hDeg, effectivePA(p.pierSide));
  const pts = []; for (const v of [...f.corners, f.corners[0]]) pts.push(...frame.starHor(v));
  const sf = projectPolyline(pts, Math.max(o.wDeg, o.hDeg) / 16, true); stroke(ctx, sf, COL, 1.8);
  const c0 = [0, 0], t0 = [0, 0];
  if (projTrueHor(frame.starHor(p.vec), c0)) {
    const big = o.wDeg * cam.pxPerDeg;
    ctx.save(); ctx.strokeStyle = COL; ctx.lineWidth = 1.4;
    const k = big < 30 ? 14 : 6; ctx.beginPath(); ctx.moveTo(c0[0] - k, c0[1]); ctx.lineTo(c0[0] + k, c0[1]); ctx.moveTo(c0[0], c0[1] - k); ctx.lineTo(c0[0], c0[1] + k); ctx.stroke(); ctx.restore();
    if (projTrueHor(frame.starHor(f.top), t0)) { ctx.save(); ctx.fillStyle = COL; ctx.beginPath(); ctx.arc(t0[0], t0[1], 3.2, 0, 2 * Math.PI); ctx.fill(); ctx.restore(); }
    label(ctx, S.mount.target ? 'Telescope (moving)' : 'Telescope', c0[0] + Math.max(10, big / 2) + 6, c0[1], COL);
  }
}

// ---------------------------------------------------------------- the mount, drawn small (seen from the south-east, a little above)
function drawMountSketch(cv) {
  const ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (!W) return;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const v = MT.mountVectors(S.mount, site());
  // view from azimuth 160 (just east of south), 18 degrees up: screen x to the viewer's right, y up
  const A = 160 * D2R, E = 18 * D2R, look = [-Math.cos(E) * Math.cos(A), -Math.cos(E) * Math.sin(A), -Math.sin(E)];
  const right = unit([-look[1], look[0], 0]);        // up x look: east, for a viewer looking north
  const upv = [look[1] * right[2] - look[2] * right[1], look[2] * right[0] - look[0] * right[2], look[0] * right[1] - look[1] * right[0]];   // look x right
  // HOR here is x north, y east, z up
  const P = (w) => [W / 2 + 34 * (w[0] * right[0] + w[1] * right[1] + w[2] * right[2]), H * 0.55 - 34 * (w[0] * upv[0] + w[1] * upv[1] + w[2] * upv[2])];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const line = (a, b, col, w) => { const p = P(a), q = P(b); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); };
  const head = [0, 0, 0], foot = [0, 0, -1.25];
  // ground and compass letters
  for (const [d, t] of [[[1.3, 0, -1.25], 'N'], [[0, 1.3, -1.25], 'E'], [[-1.3, 0, -1.25], 'S'], [[0, -1.3, -1.25], 'W']]) { const p = P(d); ctx.fillStyle = '#7f8ea3'; ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, p[0], p[1]); }
  line([1.1, 0, -1.25], [-1.1, 0, -1.25], 'rgba(255,255,255,0.12)', 1); line([0, 1.1, -1.25], [0, -1.1, -1.25], 'rgba(255,255,255,0.12)', 1);
  line(foot, head, '#8592a3', 6);                                   // the pier
  const decAxisEnd = add(head, v.pole, 0.35);                       // the mount head along the polar axis
  line(head, decAxisEnd, '#aab6c6', 5);
  line(decAxisEnd, add(decAxisEnd, v.cw, 0.85), '#aab6c6', 2.5);   // counterweight bar
  const w = P(add(decAxisEnd, v.cw, 0.85)); ctx.fillStyle = '#c8d2de'; ctx.beginPath(); ctx.arc(w[0], w[1], 5, 0, 2 * Math.PI); ctx.fill();
  const tubeBase = add(decAxisEnd, v.cw, -0.32);                    // the tube sits on the other side of the Dec axis
  line(add(tubeBase, v.tube, -0.55), add(tubeBase, v.tube, 0.85), COL, 9);
  const t = P(add(tubeBase, v.tube, 0.85)); ctx.fillStyle = '#ffe2bd'; ctx.beginPath(); ctx.arc(t[0], t[1], 3, 0, 2 * Math.PI); ctx.fill();
}

// ---------------------------------------------------------------- the panel
function numberRow(id, labelText, unit, hint = '') {
  return `<label class="ob-num" for="${id}"><span class="ob-l">${labelText}</span><span class="ob-step"><button type="button" class="ob-dn" data-for="${id}" aria-label="Less">−</button>` +
    `<input id="${id}" class="field" inputmode="decimal" autocomplete="off"><button type="button" class="ob-up" data-for="${id}" aria-label="More">+</button></span><span class="ob-u">${unit}</span>${hint ? `<span class="ob-h" id="${id}H">${hint}</span>` : ''}</label>`;
}
function build() {
  S.panel = makePanel({ id: 'obsPanel', title: 'Observe', cls: 'ob-panel', onClose: () => closeObserve(true) });
  S.panel.sub.textContent = 'C14 telescope simulator';
  S.panel.body.innerHTML = `
  <details class="ob-how"><summary>How to use</summary><p>Click a star or object on the sky (or search at the top) to make it the target. The panel says whether the mount may go there; <b>Go</b> moves the telescope, whose camera field is the orange rectangle. Then set the camera and press <b>Take frame</b>. The frame comes back as the camera's raw numbers, shown linear: use the histogram and the sliders under it to see what is there. Speed buttons run the clock at real time, ten times faster, or skip to the end of a slew or exposure. Nothing here is graded or sent anywhere.</p></details>
  <section class="ob-sec">
    <div class="ob-site"><span id="obSite"></span><button type="button" class="btn quiet ob-small" id="obTonight" title="The observatory, tonight after dark">Observatory, tonight</button></div>
    <div class="ob-target"><div class="ob-tname" id="obTname"></div><div class="ob-verdict" id="obVerdict" aria-live="polite"></div></div>
    <div class="ob-row"><button type="button" class="btn primary" id="obGo">Go</button><button type="button" class="btn" id="obStop">Stop</button><button type="button" class="btn" id="obPark">Park</button>
      <label class="check ob-trk"><input type="checkbox" id="obTrack"> Tracking</label></div>
    <div class="ob-mount"><canvas id="obSketch" width="130" height="104" aria-label="The mount seen from the south-east"></canvas><div class="ob-status" id="obStatus" aria-live="polite"></div></div>
    <div class="ob-row ob-speed" role="group" aria-label="Clock speed"><span class="ob-l">Clock</span><button type="button" class="btn ob-small" data-speed="rt">Real time</button><button type="button" class="btn ob-small" data-speed="x10">×10</button><button type="button" class="btn ob-small" data-speed="skip">Skip</button>
      <button type="button" class="btn quiet ob-small" id="obFollow" title="Keep the telescope in the middle of the view">View follows</button></div>
    <label class="ob-sel"><span class="ob-l">Past the meridian</span><select class="field" id="obRule"><option value="auto">Flip to the other side (normal)</option><option value="current">Stay on this side if the mount allows</option></select></label>
  </section>
  <section class="ob-sec">
    <div class="ob-grid">
      <label class="ob-sel"><span class="ob-l">Camera</span><select class="field" id="obCam">${CAMERAS.map((c) => `<option value="${c.id}">ZWO ${esc(c.label)}${c.color ? ' (color)' : ' (mono)'}</option>`).join('')}</select></label>
      <label class="check ob-red"><input type="checkbox" id="obRed"> ${esc(REDUCER.label.replace(/ \(.*/, ''))}</label>
    </div>
    <div class="ob-optics" id="obOptics"></div>
    <div class="ob-grid">
      ${numberRow('obExp', 'Exposure', 's')}
      ${numberRow('obGain', 'Gain', '', '')}
      <label class="ob-sel"><span class="ob-l">Binning</span><select class="field" id="obBin"><option value="1">1 × 1</option><option value="2">2 × 2</option><option value="3">3 × 3</option><option value="4">4 × 4</option></select></label>
      ${numberRow('obAngle', 'Camera angle', '°')}
      <label class="ob-sel"><span class="ob-l">Sky brightness</span><select class="field" id="obSky">${SKIES.map(([m, n]) => `<option value="${m}">${n}: ${m} mag/arcsec²</option>`).join('')}</select></label>
      ${numberRow('obSeeing', 'Seeing', '″')}
    </div>
    <div class="ob-row ob-shoot"><button type="button" class="btn primary" id="obShoot">Take frame</button><button type="button" class="btn quiet" id="obCancel" hidden>Cancel</button><button type="button" class="btn quiet" id="obShow" hidden>Show last frame</button></div>
    <div class="ob-prog" id="obProg" hidden><div class="ob-bar"><i id="obBar"></i></div><span id="obProgT"></span></div>
    <div class="ob-note" id="obNote" aria-live="polite"></div>
  </section>`;
  const b = S.panel.body;
  selectAllOnFocus(b, 'input.field');
  $('#obGo').addEventListener('click', go);
  $('#obStop').addEventListener('click', stopMount);
  $('#obPark').addEventListener('click', parkMount);
  $('#obTrack').addEventListener('change', (e) => setTracking(e.target.checked));
  $('#obTonight').addEventListener('click', goObservatory);
  $('#obFollow').addEventListener('click', () => { if (S.follow) releaseDriver('view'); else { startFollow(); S.fovGoal = Math.max(0.2, optics(S.set.cam, S.set.reducer).wDeg * 3); } render(); });
  for (const btn of b.querySelectorAll('[data-speed]')) btn.addEventListener('click', () => speed(btn.dataset.speed));
  $('#obRule').addEventListener('change', (e) => { S.set.rule = e.target.value; S.mount.rule = S.set.rule; save(); judge(); render(); });
  $('#obCam').addEventListener('change', (e) => { S.set.cam = e.target.value; const c = cameraById(S.set.cam); if (S.set.gain > c.gainMax) S.set.gain = Math.round(unityGain(c)); if (S.set.exposure > c.maxExposure) S.set.exposure = c.maxExposure; save(); fill(); render(); emit('render'); });
  $('#obRed').addEventListener('change', (e) => { S.set.reducer = e.target.checked; save(); render(); emit('render'); });
  $('#obBin').addEventListener('change', (e) => { S.set.bin = +e.target.value; save(); render(); });
  $('#obSky').addEventListener('change', (e) => { S.set.sky = +e.target.value; save(); });
  $('#obShoot').addEventListener('click', takeFrame);
  $('#obCancel').addEventListener('click', cancelFrame);
  $('#obShow').addEventListener('click', () => S.viewer.reopen());
  // number boxes: nothing is rewritten while typing; Enter or leaving the box tidies it; the - and + buttons repeat while held
  const NUM = {
    obExp: { key: 'exposure', min: 0.001, max: () => cameraById(S.set.cam).maxExposure, ladder: EXPOSURES, fmt: (v) => String(+v.toPrecision(4)) },
    obGain: { key: 'gain', min: 0, max: () => cameraById(S.set.cam).gainMax, step: 5, round: 1, fmt: (v) => String(Math.round(v)) },
    obAngle: { key: 'angle', min: 0, max: () => 359.9, step: 1, wrap: true, fmt: (v) => String(+v.toFixed(1)) },
    obSeeing: { key: 'seeing', min: 0.5, max: () => 10, step: 0.1, fmt: (v) => v.toFixed(1) },
  };
  for (const [id, n] of Object.entries(NUM)) {
    const inp = $('#' + id);
    inp.addEventListener('input', () => { const r = readNumber(inp.value); const ok = r.v !== undefined && r.v >= n.min && r.v <= n.max(); inp.classList.toggle('bad', !ok && !r.empty); if (ok) { S.set[n.key] = r.v; save(); render(); } });
    inp.addEventListener('change', () => { const r = readNumber(inp.value); let v = r.v === undefined ? S.set[n.key] : r.v; v = Math.min(n.max(), Math.max(n.min, v)); if (n.round) v = Math.round(v); S.set[n.key] = v; inp.value = n.fmt(v); inp.classList.remove('bad'); save(); render(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    const stepOnce = (dir) => {
      let v = S.set[n.key];
      if (n.ladder) { const L = n.ladder.filter((x) => x <= n.max()); v = dir > 0 ? (L.find((x) => x > v + 1e-9) ?? L[L.length - 1]) : ([...L].reverse().find((x) => x < v - 1e-9) ?? L[0]); }
      else { v = Math.round((v + dir * n.step) / n.step) * n.step; if (n.wrap) v = ((v % 360) + 360) % 360; else v = Math.min(n.max(), Math.max(n.min, v)); }
      S.set[n.key] = v; inp.value = n.fmt(v); inp.classList.remove('bad'); save(); render(); if (n.key === 'angle') emit('render');
    };
    for (const [sel, dir] of [['.ob-dn', -1], ['.ob-up', 1]]) holdRepeat(b.querySelector(`${sel}[data-for="${id}"]`), () => stepOnce(dir));
  }
  S.fmtNum = NUM;
  fill();
}
/** A button that steps once when pressed and keeps stepping (after 0.4 s) while it is held. */
function holdRepeat(btn, fn) {
  let t1 = 0, t2 = 0;
  const stopIt = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = 0; };
  btn.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); fn(); stopIt(); t1 = setTimeout(() => { t2 = setInterval(fn, 90); }, 400); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) btn.addEventListener(ev, stopIt);
  btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });        // the keyboard (Enter, Space): one step a press
}
function fill() {
  $('#obCam').value = S.set.cam; $('#obRed').checked = S.set.reducer; $('#obBin').value = String(S.set.bin); $('#obRule').value = S.set.rule;
  const sky = SKIES.find(([m]) => m === +S.set.sky) ? S.set.sky : 19.5; $('#obSky').value = String(sky);
  for (const [id, n] of Object.entries(S.fmtNum)) { const inp = $('#' + id); if (document.activeElement !== inp) inp.value = n.fmt(S.set[n.key]); }
}

const fmtRA = (h) => { const t = Math.round(((h % 24) + 24) % 24 * 3600); return `${String(Math.floor(t / 3600) % 24).padStart(2, '0')}h ${String(Math.floor(t / 60) % 60).padStart(2, '0')}m ${String(t % 60).padStart(2, '0')}s`; };
const fmtDec = (d) => { const t = Math.round(Math.abs(d) * 60); return `${d < 0 ? '−' : '+'}${String(Math.floor(t / 60)).padStart(2, '0')}° ${String(t % 60).padStart(2, '0')}′`; };
const fmtDur = (min) => { const m = Math.round(min); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
const sideWords = (s) => (s === MT.PIER_WEST ? 'tube west of the pier, looking east' : 'tube east of the pier, looking west');
let lastHtml = {};
const setHtml = (id, html) => { if (lastHtml[id] !== html) { lastHtml[id] = html; $('#' + id).innerHTML = html; } };

function render() {
  if (!S.open) return;
  syncMount();
  if (S.target && performance.now() - S.lastEval > 1000) judge();
  const loc = state.loc, wp = wallParts(state.timeMs, loc.tz);
  setHtml('obSite', `${esc(loc.name)} · ${wp.year}-${String(wp.month).padStart(2, '0')}-${String(wp.day).padStart(2, '0')} ${String(wp.hour).padStart(2, '0')}:${String(wp.minute).padStart(2, '0')}`);
  // target and the gate's answer
  if (!S.target) { setHtml('obTname', '<span class="ob-muted">No target yet: click a star or object on the sky, or search at the top.</span>'); setHtml('obVerdict', ''); }
  else {
    setHtml('obTname', `<b>${esc(S.target.name)}</b> <span class="ob-muted">RA ${fmtRA(S.target.raJ)}, Dec ${fmtDec(S.target.decJ)} (J2000)</span>`);
    const v = S.verdict;
    if (v.allowed) {
      const w = v.warnings.filter((x) => !/did not say which side/.test(x));
      setHtml('obVerdict', `<div class="ob-ok">The mount may go there: ${sideWords(v.side)}, altitude ${v.details.alt.toFixed(0)}°. ${v.details.minutesOfTracking !== undefined ? 'Tracking time before the meridian limit: ' + fmtDur(v.details.minutesOfTracking) + '.' : ''}</div>` + w.map((x) => `<div class="ob-warn">${esc(x)}</div>`).join(''));
    } else setHtml('obVerdict', `<div class="ob-no"><b>The mount will not go there.</b></div>` + v.reasons.map((x) => `<div class="ob-no">${esc(x)}</div>`).join(''));
  }
  $('#obGo').disabled = !S.target || !S.verdict || !S.verdict.allowed || !!S.mount.target || !!(S.exp && !S.exp.done);
  $('#obPark').disabled = S.mount.parked || !!(S.exp && !S.exp.done);
  $('#obTrack').checked = S.mount.tracking; $('#obTrack').disabled = S.mount.parked || !!S.mount.target;
  // status
  const p = pointNow();
  let st;
  if (S.mount.target) {
    const left = Math.max(0, (S.slewEst || 0) - (state.timeMs - S.mount.slewStart) / 1000);
    st = `<b>${S.mount.target.kind === 'park' ? 'Parking' : 'Slewing'}</b>, about ${Math.ceil(left)} s left`;
  } else if (S.mount.parked) st = '<b>Parked</b> (pointing at the pole)';
  else st = `<b>${S.mount.tracking ? 'Tracking' : 'Not tracking'}</b>`;
  st += `<br>RA ${fmtRA(p.raJ)}, Dec ${fmtDec(p.decJ)}<br>Alt ${p.alt.toFixed(1)}°, Az ${p.az.toFixed(1)}°<br>Hour angle ${formatHA(p.ha)}<br>${S.mount.parked ? '' : sideWords(p.pierSide)}`;
  setHtml('obStatus', st);
  drawMountSketch($('#obSketch'));
  const playing = state.playing ? state.rate : 0;
  for (const btn of S.panel.body.querySelectorAll('[data-speed]')) btn.classList.toggle('on', (btn.dataset.speed === 'rt' && playing === 1) || (btn.dataset.speed === 'x10' && playing === 10));
  $('#obFollow').classList.toggle('on', S.follow);
  // optics
  const o = optics(S.set.cam, S.set.reducer, S.set.bin), c = o.cam;
  setHtml('obOptics', `${TELESCOPE.label}${S.set.reducer ? ' + reducer' : ''}: ${o.focal.toFixed(0)} mm, f/${o.fRatio.toFixed(1)} · field ${(o.wDeg * 60).toFixed(1)}′ × ${(o.hDeg * 60).toFixed(1)}′ · ${o.wPx} × ${o.hPx} px at ${o.scale.toFixed(2)}″/px<br>` +
    `<span class="ob-muted">${c.color ? 'Color' : 'Mono'}, ${c.bits}-bit, full well ${(c.fullWell / 1000).toFixed(1)}k e⁻ · gain ${Math.round(S.set.gain)}: ${ePerAdu(c, S.set.gain).toFixed(2)} e⁻/ADU (${c.bits}-bit), read noise ${readNoise(c, S.set.gain).toFixed(1)} e⁻ · unity gain ≈ ${Math.round(unityGain(c))}</span>`);
  // exposure progress
  const e = S.exp, busy = !!(e && !e.done);
  $('#obShoot').disabled = busy; $('#obCancel').hidden = !busy; $('#obShow').hidden = busy || !S.viewer.has() || S.viewer.isOpen();
  $('#obProg').hidden = !busy;
  if (busy) {
    const T = e.job.exposure, done = Math.min(T, Math.max(0, (state.timeMs - e.t0) / 1000));
    $('#obBar').style.width = (100 * done / T).toFixed(1) + '%';
    const txt = done < T ? `Exposing: ${done.toFixed(T < 10 ? 1 : 0)} of ${T} s` + (e.phase === 'stars' ? ' (finding the stars in the field)' : '') : 'Reading out…';
    if ($('#obProgT').textContent !== txt) $('#obProgT').textContent = txt;
  }
  setHtml('obNote', esc(S.note));
}

// ---------------------------------------------------------------- open / close
function goObservatory() {
  const here = Math.abs(state.loc.lat - OBSERVATORY.lat) < 0.01 && Math.abs(state.loc.lon - OBSERVATORY.lon) < 0.01;
  if (!here) setLocation({ ...OBSERVATORY });
  setTime(tonight(Date.now())); setRate(1);
  makeConfig(); S.mount = MT.createMount(state.timeMs); S.mount.rule = S.set.rule; S.target && judge(); render();
}
let built = false, ticker = 0;
export function openObserve() {
  if (!built) {
    built = true;
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../../css/observe.css', import.meta.url).href; document.head.appendChild(link);
    build();
    S.viewer = createViewer({ onChange: () => render() });
    addOverlay(drawObserve);
    on('selection', () => { if (S.open) setTargetFromSelection(); });
    on('loc', () => { if (!S.open) return; makeConfig(); S.mount = MT.createMount(state.timeMs); S.mount.rule = S.set.rule; S.note = 'A new place: the mount starts parked.'; judge(); render(); });
    on('time', () => { if (S.open) { if (S.mount.t > state.timeMs + 3600e3) S.mount.t = state.timeMs; render(); } });
  }
  if (S.open) { S.panel.open(); return; }
  S.open = true;
  document.documentElement.classList.add('observing');
  makeConfig();
  S.mount = MT.createMount(state.timeMs); S.mount.rule = S.set.rule;
  S.panel.open();
  goObservatory();
  if (state.selected) setTargetFromSelection();
  clearInterval(ticker);
  ticker = setInterval(() => {
    if (!S.open) return;
    syncMount();
    if (S.exp && !S.exp.done && S.exp.frame && state.timeMs >= S.exp.tEnd) deliver();
    render();
    if (S.mount.target) emit('render');
  }, 200);
  render();
}
export function closeObserve(fromPanel = false) {
  if (!S.open) return;
  S.open = false; clearInterval(ticker);
  if (S.follow) releaseDriver('view');
  S.follow = true;
  S.viewer.close();
  document.documentElement.classList.remove('observing');
  if (!fromPanel) S.panel.close();
  emit('render');
}
export const _S = S;       // for automated checks in the browser
