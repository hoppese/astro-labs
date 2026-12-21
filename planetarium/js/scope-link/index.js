// scope-link/index.js: the telescope link. When telescope-control's Sky page shows this planetarium in a frame
// (index.html?telescope=1), the sky carries the real state of that telescope: where it points, the camera's field at its
// true size and turn, the target, and the latest frames at their places. Loaded only with that address, and does nothing
// unless the page around it is on the same address as this one: the public planetarium is unchanged.
//
// This module DRAWS and REPORTS CLICKS. It has no telescope commands and talks to no server: everything comes from, and
// goes to, the page around it (window messages). That page asks the telescope server, whose safety gate decides.
//   in:  status { now, site, limits, connection, reading, field, goal, frames }   frames { show }   follow { on, zoom }   showSlew
//   out: ready   pick { key, name, raDeg, decDeg, update }   follow { on }
// The place and the clock are the telescope's while the link is on (the planetarium's own controls for them are hidden).
import { state, on, emit, set, eff } from '../state.js';
import { getFrame } from '../skyframe.js';
import { getBodies } from '../ephem.js';
import { refEqj, refKey, refName } from '../objects.js';
import { setTime } from '../clock.js';
import { setDriver, stopTracking, flyTo } from '../nav.js';
import { cam, update, lookAtHor, projectHor } from '../camera.js';
import { addOverlay } from '../renderer.js';
import { projectPolyline, projTrueHor } from '../render/proj.js';
import { azAltToHor, mulMV, refractHor, unit } from '../astro.js';
import { skyAt } from '../cursor.js';
import { vec, raDec, angle, between, fieldCorners, pictureCorners, pictureTransform, Track } from './geometry.js';

const DELAY = 1800;      // ms: the marker is drawn this far in the past, so that there is a report on either side of it
const S = { on: false, st: null, off: 0, track: new Track(), pick: null, follow: false, fovGoal: null, showFrames: true, pictures: new Map(), enforcing: false };
const tell = (type, data = {}) => window.parent.postMessage({ telescopeLink: 1, type, ...data }, location.origin);
const serverNow = () => Date.now() + S.off;
const markerAt = () => S.track.at(serverNow() - DELAY);
const current = () => !!S.st && S.st.connection === 'connected';

// ---------------------------------------------------------------- the telescope's place and clock
function enforce() {
  const s = S.st; if (!s || S.enforcing) return;
  S.enforcing = true;
  try {
    if (state.vantage) { state.vantage = null; state.surface = null; emit('loc', state.loc); }
    const p = s.site;
    if (p && (Math.abs(state.loc.lat - p.latitude) > 1e-6 || Math.abs(state.loc.lon - p.longitude) > 1e-6 || state.loc.name !== p.name)) set('loc', { name: p.name, region: '', lat: p.latitude, lon: p.longitude, elev: p.elevationM || 0, tz: p.timeZone || 'UTC' });
    if (state.rate !== 1 || !state.playing) { state.rate = 1; state.playing = true; emit('rate'); }
    const d = Math.abs(state.timeMs - serverNow());
    if (d > 300) setTime(serverNow(), d < 5000);
  } finally { S.enforcing = false; }
}

// ---------------------------------------------------------------- messages from the page around
function receive(m) {
  if (m.type === 'status') {
    S.st = m;
    if (m.now) S.off = m.now - Date.now();
    if (m.reading) S.track.add(m.reading.t, vec(m.reading.raDeg, m.reading.decDeg));
    loadPictures(m.frames || []);
    enforce();
    if (!S.seen && S.track.last()) { S.seen = true; flyTo(horOf(S.track.last().v), { dur: 500 }); }      // begin with the telescope in view
    if (S.pick && S.pick.ref && S.pick.ref.kind === 'body') { const at = placeOf(S.pick.ref); if (at) { S.pick.vec = at; tell('pick', { key: S.pick.key, name: S.pick.name, ...raDec(at), update: true }); } }
    emit('render');
  }
  if (m.type === 'frames') { S.showFrames = !!m.show; emit('render'); }
  if (m.type === 'follow') { if (m.on) follow(m.zoom); else stopFollow(); }
  if (m.type === 'showSlew') showSlew();
}
function loadPictures(list) {
  const keep = new Set();
  for (const f of list) {
    const key = f.id + '|' + f.t; keep.add(key);
    if (S.pictures.has(key)) continue;
    const im = new Image(); im.onload = () => emit('render'); im.src = `/api/sky/frame.png?id=${encodeURIComponent(f.id)}&t=${encodeURIComponent(f.t)}`;
    S.pictures.set(key, im);
  }
  for (const k of [...S.pictures.keys()]) if (!keep.has(k)) S.pictures.delete(k);
}

// ---------------------------------------------------------------- choosing a target: a click only reports what was clicked
/** J2000 direction of an object as catalogs give it (aberration taken out; a planet's or the Moon's apparent place). */
function placeOf(ref) {
  const frame = getFrame(), u = refEqj(ref, frame, getBodies(frame)), b = frame.beta;
  return u && unit([u[0] - b[0], u[1] - b[1], u[2] - b[2]]);
}
function pick(p) { S.pick = p; tell('pick', { key: p.key, name: p.name, ...raDec(p.vec) }); emit('render'); }
/** main.js passes every click on the sky here first. Always false: the click goes on to do what it does in the planetarium. */
export function skyClick(x, y, ref) {
  if (!S.on) return false;
  if (ref && ref.kind !== 'con') { S.selKey = null; return false; }     // an object: the selection event brings it (the one already chosen too)
  S.selKey = state.selected ? refKey(state.selected) : null;            // a spot: what was selected before must not come back as the target
  const s = skyAt(x, y);
  pick({ key: 'spot' + s.eqj.map((v) => v.toFixed(7)).join(), name: '', vec: s.eqj, ref: null });
  return false;
}
function selected() {
  const ref = state.selected; if (!S.on || !ref || ref.kind === 'con') return;
  const key = refKey(ref); if (S.selKey === key) return;                // following on or off also announces the selection
  S.selKey = key;
  const v = placeOf(ref); if (v) pick({ key, name: refName(ref, getBodies(getFrame())), vec: v, ref });
}

// ---------------------------------------------------------------- the view
const horOf = (v) => { const h = getFrame().starHor(v); return eff.refraction ? refractHor(h) : h; };
function follow(zoom) {
  const field = S.st && S.st.field;
  stopTracking();                                                       // the planetarium's own following of an object
  S.follow = true;
  if (zoom && field) S.fovGoal = 2.2 * Math.max(field.hDeg, field.wDeg * cam.h / cam.w);
  setDriver({
    step(now, frame) {
      const v = markerAt(); if (!v) return false;
      update(frame); lookAtHor(horOf(v));
      if (S.fovGoal) { const k = Math.log(S.fovGoal / cam.fov); if (Math.abs(k) < 0.01) { cam.fov = S.fovGoal; S.fovGoal = null; } else cam.fov *= Math.exp(0.12 * k); }
      update(frame);
      return !!S.fovGoal;
    },
    release() { stopFollow(); tell('follow', { on: false }); },          // the user took the view: a drag, or centering on something
    clampFov: (f) => { S.fovGoal = null; return f; },
  });
  emit('render');
}
function stopFollow() { if (!S.follow) return; S.follow = false; S.fovGoal = null; setDriver(null); emit('render'); }
/** A Go to has been sent: if the telescope and the target are not both in view, step back until they are. */
function showSlew() {
  const a = markerAt(), b = S.pick && S.pick.vec; if (S.follow || !a || !b) return;
  const p = [0, 0], inView = (v) => projectHor(horOf(v), p) && p[0] > 40 && p[0] < cam.w - 40 && p[1] > 70 && p[1] < cam.h - 70;
  update(getFrame());
  if (inView(a) && inView(b)) return;
  flyTo(horOf(between(a, b, 0.5)), { fov: Math.min(150, Math.max(cam.fov, 20, 1.5 * angle(a, b) * Math.max(1, cam.h / cam.w))) });
}

// ---------------------------------------------------------------- drawing
const GREEN = 'rgba(74,222,128,0.95)', LOST = 'rgba(255,110,110,0.95)', TARGET = 'rgba(245,197,66,0.95)', LIMIT = 'rgba(255,110,110,0.6)', HALO = 'rgba(2,6,14,0.75)';
function stroke(ctx, strips, color, width = 1.5, dash = []) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.setLineDash(dash); ctx.beginPath();
  for (const s of strips) { if (s.length < 4) continue; ctx.moveTo(s[0], s[1]); for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]); }
  ctx.lineWidth = width + 2; ctx.strokeStyle = HALO; ctx.stroke(); ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(); ctx.restore();
}
function label(ctx, text, x, y, color, align = 'left') {
  ctx.save(); ctx.font = "600 12px 'Source Sans 3', system-ui, sans-serif"; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
const outline = (frame, corners) => { const pts = []; for (const v of [...corners, corners[0]]) pts.push(...frame.starHor(v)); return projectPolyline(pts, 0.25, true); };
function firstOnScreen(strips) { for (const s of strips) for (let i = 0; i < s.length; i += 2) if (s[i] > 30 && s[i] < cam.w - 150 && s[i + 1] > 70 && s[i + 1] < cam.h - 80) return [s[i], s[i + 1]]; return null; }

function drawFrames(ctx, R) {
  const at = [];
  const list = S.st.frames || [];
  for (const [i, f] of list.entries()) {                                 // the newest last, on top
    const im = S.pictures.get(f.id + '|' + f.t); if (!im || !im.complete || !im.naturalWidth) continue;
    const c = pictureCorners(f), hor = c.map((v) => R.frame.starHor(v)), p = hor.map(() => [0, 0]);
    if (R.ground && hor.some((h) => h[2] < 0)) continue;                 // it has set
    if (!hor.every((h, k) => projTrueHor(h, p[k]))) continue;
    const solved = f.place.solved, w = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
    ctx.save(); ctx.globalAlpha = 0.94; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.transform(...pictureTransform(p[0], p[1], p[3], im.naturalWidth, im.naturalHeight)); ctx.drawImage(im, 0, 0); ctx.restore();
    stroke(ctx, outline(R.frame, c), solved ? 'rgba(150,190,255,0.9)' : 'rgba(255,170,80,0.95)', 1.1, solved ? [] : [6, 4]);
    if (w > 70) at.push({ i, x: (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, y: Math.max(...p.map((q) => q[1])) + 11, text: solved ? `Frame ${f.id}` : `Frame ${f.id}: NOT SOLVED, placed where the mount said`, color: solved ? 'rgba(180,208,255,0.95)' : 'rgba(255,190,110,1)' });
  }
  // where frames lie on one another only the newest is named
  for (const a of at) if (!at.some((b) => b.i > a.i && Math.abs(b.x - a.x) < 160 && Math.abs(b.y - a.y) < 15)) label(ctx, a.text, a.x, a.y, a.color, 'center');
}
function drawLimits(ctx, R) {
  const L = S.st.limits; if (!L) return;
  const alt = []; for (let az = 0; az <= 360; az += 2) alt.push(...azAltToHor(az, L.altitudeFloorDeg));
  const a = projectPolyline(alt, 2, true); stroke(ctx, a, LIMIT, 1.1, [7, 5]);
  let q = firstOnScreen(a); if (q) label(ctx, `${L.altitudeFloorDeg}° altitude limit`, q[0] + 6, q[1] - 9, LIMIT);
  const dec = []; for (let ra = 0; ra <= 360; ra += 2) dec.push(...mulMV(R.frame.Mdh, vec(ra, L.decMinDeg)));
  const d = projectPolyline(dec, 2, true); stroke(ctx, d, LIMIT, 1, [2, 5]);
  q = firstOnScreen(d); if (q) label(ctx, `Dec ${String(L.decMinDeg).replace('-', '−')}° limit`, q[0] + 6, q[1] + 10, LIMIT);
}
function drawTarget(ctx, R) {
  const p = [0, 0], goal = S.st.goal, gv = goal && vec(goal.raDeg, goal.decDeg);
  if (gv && projTrueHor(R.frame.starHor(gv), p)) {                       // where the telescope was sent
    ctx.save(); ctx.strokeStyle = TARGET; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 17, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
    label(ctx, 'Target' + (goal.name ? ': ' + goal.name : ''), p[0] + 22, p[1] - 14, TARGET);
  }
  if (S.pick && !(gv && angle(gv, S.pick.vec) < 0.003) && projTrueHor(R.frame.starHor(S.pick.vec), p)) { // chosen, not sent
    ctx.save(); ctx.strokeStyle = TARGET; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(p[0], p[1], 17, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
  }
}
function drawTelescope(ctx, R) {
  const v = markerAt(); if (!v) return;
  const f = S.st.field, ok = current(), col = ok ? GREEN : LOST, c = [0, 0], t = [0, 0];
  let half = 0, top = 0;
  if (f) {
    const q = fieldCorners({ ...raDec(v), wDeg: f.wDeg, hDeg: f.hDeg, paDeg: f.paDeg || 0, mirrored: f.mirrored });
    stroke(ctx, outline(R.frame, q.corners), col, 1.8, f.paDeg === null ? [6, 5] : []);
    top = Math.min(...q.corners.map((k) => (projTrueHor(R.frame.starHor(k), t) ? t[1] : cam.h)));
    half = Math.hypot(f.wDeg, f.hDeg) / 2 * cam.pxPerDeg;
    if (f.paDeg !== null && half > 12 && projTrueHor(R.frame.starHor(q.top), t)) { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(t[0], t[1], 3.2, 0, 2 * Math.PI); ctx.fill(); ctx.restore(); }
  }
  if (!projTrueHor(R.frame.starHor(v), c)) return;
  // the cross: open in the middle, so that it hides nothing
  const k = half < 24 ? 15 : 8, g = half < 24 ? 5 : 3, x = c[0], y = c[1];
  stroke(ctx, [[x - k, y, x - g, y], [x + g, y, x + k, y], [x, y - k, x, y - g], [x, y + g, x, y + k]], col, 2);
  const r = S.st.reading, moving = ok && ((r && r.moving) || angle(v, S.track.last().v) > 0.02);
  const name = !ok ? 'Telescope: LAST KNOWN place' : moving ? 'Telescope (moving)' : r && r.parked ? 'Telescope (parked)' : 'Telescope (where the mount says)';
  if (half < 24) label(ctx, name, x + 20, y + 14, col); else label(ctx, name, x, Math.max(70, top - 11), col, 'center');       // above the rectangle; a frame's name is below its picture
  if (moving) emit('render');                                            // another picture at once: the marker glides
}
function draw(ctx, R) {
  if (!S.st || state.vantage) return;
  drawLimits(ctx, R);
  if (S.showFrames) drawFrames(ctx, R);
  drawTarget(ctx, R); drawTelescope(ctx, R);
}

// ---------------------------------------------------------------- start
/** Returns true when linked. Alone in a window, or framed by another site, the planetarium is the ordinary one. */
export function initScopeLink() {
  if (S.on || window.parent === window) return S.on;
  try { if (window.parent.location.origin !== location.origin) return false; } catch (e) { return false; }
  S.on = true;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../../css/scope-link.css', import.meta.url).href; document.head.appendChild(css);
  document.documentElement.classList.add('scope-linked');
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.source === window.parent && e.data && e.data.telescopeLink === 1) receive(e.data); });
  on('selection', selected);
  for (const ev of ['loc', 'rate', 'time']) on(ev, () => { if (!S.enforcing) setTimeout(enforce, 0); });
  setInterval(enforce, 1000);
  addOverlay(draw);
  tell('ready');
  return true;
}
export const _S = S;       // for automated checks in the browser
