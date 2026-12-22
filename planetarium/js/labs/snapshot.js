// labs/snapshot.js: everything that decides what is on screen, taken in one piece and put back in one piece.
// Used by "Undo" after a jump (js/undo.js), by "Back to this step" in a lab (js/labs/stepback.js) and by the
// lab's coming back after a reload (js/labs/resume.js). One list of what counts, here and nowhere else.
//
// IN a snapshot: the instant (exact ms), clock rate and running/paused; the place (state.loc), where the observer is
// (on the Earth, at or on another body, the solar-system view with its distance, direction and target); the mount;
// the camera's direction, zoom and roll; what is selected and what is followed (with the offset it is kept at);
// the display switches (state.show), the effects (state.fx), light-travel time, the landscape, the sky brightness,
// the telescope frame; which lab tools are open (stopwatch, events, two observers, square-on, path, corrections,
// spectrograph), the angle tool on or off, the second observer and how the two are lined up, the path drawn, and
// which body the square-on picture looks from.
// NOT in a snapshot (never undone, never put back): the student's own work: angle-tool rows, stopwatch marks, the
// notebook, the spectrograph's pins, the Events finder's list; and the layout (panels, minimized cards, the drawer).

import { state, emit, save } from '../state.js';
import { cam, update } from '../camera.js';
import { getFrame } from '../skyframe.js';
import { setTime } from '../clock.js';
import { cancelAnim, releaseDriver, track, stopTracking, holdState, setHold } from '../nav.js';
import { measure, toggleMeasure } from '../measure.js';
import { getCard, openCards } from './dock.js';
import { setFx } from './corrections.js';
import { cmp, setObserver2, setAlign } from './compare.js';
import { trail, startTrail, stopTrail } from './trails.js';
import { sq, setSquareFrom } from './squareon.js';

export const TOOL_CARDS = ['stopwatch', 'events', 'compare', 'squareon', 'trails', 'corrections', 'spectro'];
const copy = (o) => (o == null ? null : JSON.parse(JSON.stringify(o)));
// an object reference as it is (a faint Gaia star carries its tile, which is not plain data: see forStorage)
const refCopy = (r) => (r ? { ...r } : null);

/** The state now. Plain data apart from a Gaia star's tile in a reference (forStorage drops that one). */
export function capture() {
  return {
    v: 1,
    timeMs: state.timeMs, rate: state.rate, playing: !!state.playing,
    loc: { ...state.loc }, vantage: state.vantage || null, surface: state.surface ? { ...state.surface } : null,
    above: { au: state.aboveAU, lat: state.aboveLat, lon: state.aboveLon, pan: state.abovePan.slice(), target: state.aboveTarget || null },
    mount: state.mount,
    cam: { lon: cam.lon, lat: cam.lat, fov: cam.fov, roll: cam.roll },
    selected: refCopy(state.selected), tracking: !!(state.tracking && state.trackRef), trackRef: refCopy(state.trackRef), hold: holdState(),
    show: { ...state.show }, fx: { ...state.fx }, lightTime: !!state.lightTime, land: state.land, bortle: state.bortle, scope: copy(state.scope),
    tools: openCards().filter((id) => TOOL_CARDS.includes(id)), measure: !!measure.active,
    obs2: copy(cmp.obs2), align: cmp.align,
    trail: trail.on ? { body: trail.body, step: trail.step, before: trail.before, after: trail.after, frame: trail.frame, noStart: trail.noStart, t0: trail.t0 } : null,
    squareFrom: sq.from,
  };
}

/** Put a snapshot back. Leaves the student's measurements, marks and notebook as they are. */
export function restore(s) {
  if (!s || s.v !== 1) return false;
  cancelAnim(); releaseDriver('view');
  // where: the body (or the solar-system view) first, then the place on the Earth
  state.vantage = s.vantage || null; state.surface = s.surface ? { ...s.surface } : null;
  state.aboveAU = s.above.au; state.aboveLat = s.above.lat; state.aboveLon = s.above.lon; state.abovePan = s.above.pan.slice(); state.aboveTarget = s.above.target || null;
  state.loc = { ...s.loc };
  emit('loc');
  // when
  state.rate = s.rate; state.playing = !!s.playing;
  setTime(s.timeMs); emit('rate');
  // what is drawn
  for (const k of Object.keys(state.show)) if (k in s.show && state.show[k] !== !!s.show[k]) { state.show[k] = !!s.show[k]; emit('show', k); }
  for (const k of Object.keys(state.fx)) if (k in s.fx && state.fx[k] !== s.fx[k]) setFx(k, s.fx[k]);
  if (state.lightTime !== s.lightTime) { state.lightTime = s.lightTime; emit('lightTime', s.lightTime); }
  if (state.land !== s.land) { state.land = s.land; emit('land'); }
  if (state.bortle !== s.bortle) { state.bortle = s.bortle; emit('bortle'); }
  if (JSON.stringify(state.scope) !== JSON.stringify(s.scope)) { Object.assign(state.scope, copy(s.scope)); emit('scope'); }
  if (state.mount !== s.mount) { state.mount = s.mount; emit('mount'); }
  // the tools: cards that are open stay as they are (a minimized one stays minimized)
  for (const id of TOOL_CARDS) { const c = getCard(id); if (!c) continue; const want = s.tools.includes(id); if (want && !c.isOpen()) c.open(); else if (!want && c.isOpen()) c.close(); }
  if (measure.active !== s.measure) toggleMeasure(s.measure);
  if (JSON.stringify(cmp.obs2) !== JSON.stringify(s.obs2)) setObserver2(copy(s.obs2));
  if (cmp.align !== s.align) setAlign(s.align);
  if (s.trail) { if (!trail.on || ['body', 'step', 'before', 'after', 'frame', 'noStart', 't0'].some((k) => trail[k] !== (k === 'noStart' ? !!s.trail[k] : s.trail[k]))) startTrail({ ...s.trail }); }
  else if (trail.on) stopTrail();
  if (sq.from !== s.squareFrom) setSquareFrom(s.squareFrom);
  // what is selected and followed, and the camera
  state.selected = refCopy(s.selected);
  if (s.tracking && s.trackRef) { track(refCopy(s.trackRef)); setHold(s.hold); }
  else stopTracking();
  emit('selection');
  cam.lon = s.cam.lon; cam.lat = s.cam.lat; cam.fov = s.cam.fov; cam.roll = s.cam.roll;
  update(getFrame());
  emit('fov'); emit('render');
  if (!state.ephemeral) save();      // outside a lab the place and switches are the viewer's own: keep what was put back
  return true;
}

/** A form that can be stored (sessionStorage / localStorage): a faint Gaia star, which cannot be named, is left out. */
export function forStorage(s) {
  if (!s) return null;
  const plain = (r) => (r && r.kind !== 'gaia' ? r : null), o = { ...s, selected: plain(s.selected), trackRef: plain(s.trackRef) };
  if (!o.trackRef) { o.tracking = false; o.hold = null; }
  return o;
}

/** Is the picture of a and b the same? Camera angles to 1e-9 degree (the camera tidies its numbers when it redraws); the rest exactly. */
export function same(a, b) {
  if (!a || !b) return a === b;
  const k = (s) => JSON.stringify({ ...forStorage(s), cam: Object.fromEntries(Object.entries(s.cam).map(([n, v]) => [n, Math.round(v * 1e9) / 1e9])), hold: s.hold ? 1 : 0,
    selected: s.selected && s.selected.kind === 'gaia' ? 'gaia' + s.selected.i : s.selected, trackRef: s.trackRef && s.trackRef.kind === 'gaia' ? 'gaia' + s.trackRef.i : s.trackRef });
  return k(a) === k(b);
}
/** The fields in which two snapshots differ (for the checks, and for knowing whether a jump moved anything). */
export function differences(a, b) {
  const out = [];
  for (const key of Object.keys(a)) {
    if (key === 'cam') { for (const n of Object.keys(a.cam)) if (Math.abs(a.cam[n] - b.cam[n]) > 1e-9) out.push('cam.' + n); continue; }
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) out.push(key);
  }
  return out;
}
