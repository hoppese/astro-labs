// notebook/host.js: the lab notebook inside the planetarium. Owns the side panel (split view on a wide window, an
// overlay on a small one, a full-screen sheet on a phone; resizable, collapsible to a tab), supplies the raw
// readings for Record, switches the angle tool to "by eye", and holds the observing conditions (seeing, simulated
// measurement noise, the student's seed). Called once from js/labs/index.js.
//
// URL parameters: notebook=1 (open it) · seeing=<arcsec> · noise=<arcsec> · seed=<n> · predict=0 (no "bigger or
// smaller?" prompt) · snap=1 (angle tool snaps to star centres even with the notebook open) · template=1 (instructor:
// a lab's suggested columns are pre-loaded) · instructor=1 (adds the least-squares button to the model sliders).
// A lab preset may carry: notebook: true, obs: {seeing, noise}, template: {...}.

import { state, on, emit } from '../state.js';
import { cam } from '../camera.js';
import { getFrame, makeFrame } from '../skyframe.js';
import { getBodies } from '../ephem.js';
import { horToAzAlt, mulMV, transpose, toSph, mod } from '../astro.js';
import { refHorApparent, refName, refEqj, refKey } from '../objects.js';
import { wallParts, fmtDate, fmtTime } from '../timeutil.js';
import { measure, lastMeasure, clearMeasures } from '../measure.js';
import { marks } from '../labs/stopwatch.js';
import { createNotebook } from './ui.js';
import { see, noisePair } from './seeing.js';
import { rowHidden, running } from '../labs/hidden.js';
import { lab, labStep, labStepName, setLabStep } from '../labs/labs.js';
import { counts as photoCounts, phot, lastExp, filterWaiting } from '../photometer.js';
import { spectroPins } from '../labs/spectrograph.js';
import { setModelSeed } from '../variables.js';
import { starRecord, starApparentEqj } from '../catalog.js';
import { notebookKey } from './keys.js';
import { stepText, guideHasTables } from '../labs/via-guide.js';

const q = new URLSearchParams(location.search);
const num = (k) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) ? v : null; };
const URLOPT = { seeing: num('seeing'), noise: num('noise'), seed: num('seed'), predict: q.get('predict') !== '0', snapAll: q.get('snap') === '1', template: q.get('template') === '1', instructor: q.get('instructor') === '1' };
export const DEFAULT_OBS = { seeing: 0.8, noise: 0.02 };

let panel = null, body = null, tabBtn = null, sub = null, api = null, active = false, collapsed = false, big = false, userW = null, slotNow = 'free', labNow = null;
const root = document.documentElement;
const r3 = (v, n) => +v.toFixed(n);

// ---- raw readings -----------------------------------------------------------------------------------------------------
/** Everything Record can copy: what the instruments show right now. Nothing derived. A reading taken to a fixed number
 *  of decimals is text ("12.80"), so that its last zero is kept. */
export function readings() {
  const out = [], t = state.timeMs, jd = t / 86400000 + 2440587.5, p = wallParts(t, 'UTC');
  out.push({ key: 'year', group: 'Clock', label: 'Date as a decimal year', unit: 'yr', kind: 'data', value: (2000 + (jd - 2451545) / 365.25).toFixed(5), sig: 0 });
  out.push({ key: 'jd', group: 'Clock', label: 'Julian Date', unit: 'd', kind: 'data', value: jd.toFixed(5), sig: 0 });
  { const t0 = lab.current && lab.current.setup && Date.parse(lab.current.setup.t);      // a time axis with readable numbers (JD ticks all read 2.46 × 10^6)
    out.push({ key: 'hrs', group: 'Clock', label: 'Hours since the activity’s start', unit: 'hr', kind: 'data', value: Number.isFinite(t0) ? ((t - t0) / 3600000).toFixed(3) : null, sig: 0, why: 'no activity with a start time is running' }); }
  out.push({ key: 'utc', group: 'Clock', label: 'Date and time (UTC), as words', kind: 'text', value: fmtDate(p) + ' ' + fmtTime(p) });
  const m = lastMeasure(), why = measure.active ? 'the angle tool has no finished measurement yet: click near each of two objects on the sky' : 'the angle tool is closed: press R, then click near each of two objects on the sky';
  out.push({ key: 'sep', group: 'Angle tool (last measurement)', label: 'Separation in arcseconds', unit: 'arcsec', kind: 'data', value: m ? (m.sep * 3600).toFixed(2) : null, sig: 0, why });
  out.push({ key: 'sepdeg', group: 'Angle tool (last measurement)', label: 'Separation in degrees', unit: 'deg', kind: 'data', value: m ? m.sep.toFixed(4) : null, sig: 0, why });
  out.push({ key: 'pa', group: 'Angle tool (last measurement)', label: 'Position angle (north through east)', unit: 'deg', kind: 'data', value: m ? m.pa.toFixed(m.sep < 5 / 60 ? 3 : 1) : null, sig: 0, why });
  out.push({ key: 'from', group: 'Angle tool (last measurement)', label: 'Measured from (name)', kind: 'text', value: m ? m.from : null, why });
  out.push({ key: 'to', group: 'Angle tool (last measurement)', label: 'Measured to (name)', kind: 'text', value: m ? m.to : null, why });
  // the same measurement as two sides of a right-angled triangle, signed, for a graph of where something is (east to the left on the sky)
  const pa = m ? m.pa * Math.PI / 180 : 0;
  out.push({ key: 'deast', group: 'Angle tool (last measurement)', label: 'How far east of the first point (west is negative)', unit: 'arcsec', kind: 'data', value: m ? (m.sep * 3600 * Math.sin(pa)).toFixed(2) : null, sig: 0, why });
  out.push({ key: 'dnorth', group: 'Angle tool (last measurement)', label: 'How far north of the first point (south is negative)', unit: 'arcsec', kind: 'data', value: m ? (m.sep * 3600 * Math.cos(pa)).toFixed(2) : null, sig: 0, why });
  const n = marks.length, why2 = 'the stopwatch needs at least two marks (X)';
  out.push({ key: 'lap', group: 'Stopwatch', label: 'Time between the last two marks', unit: 's', kind: 'data', value: n > 1 ? (marks[n - 1].t - marks[n - 2].t) / 1000 : null, sig: 0, why: why2 });
  out.push({ key: 'total', group: 'Stopwatch', label: 'Time from the first mark to the last', unit: 's', kind: 'data', value: n > 1 ? (marks[n - 1].t - marks[0].t) / 1000 : null, sig: 0, why: why2 });
  const ref = state.selected, why3 = 'no object is selected', frame = getFrame(), bodies = getBodies(frame);
  const b = ref && ref.kind === 'body' ? bodies.byId[ref.id] : null, why4 = 'the selected object is not the Sun, the Moon, a planet or a moon';
  let aa = null; if (ref) { const h = refHorApparent(ref, frame, bodies); if (h) aa = horToAzAlt(h); }
  out.push({ key: 'obj', group: 'Selected object (its panel)', label: 'Name', kind: 'text', value: ref ? refName(ref) : null, why: why3 });
  out.push({ key: 'dist', group: 'Selected object (its panel)', label: 'Distance from the observer', unit: 'AU', kind: 'data', value: b ? +b.dist.toPrecision(7) : null, sig: 5, why: ref ? why4 : why3 });
  { const st = ref && ref.kind === 'star' ? starRecord(ref.k, ref.i) : null;      // a catalogue star's distance (from its parallax), as its panel shows it
    const sun = b && ref.id === 'Sun' ? b.dist / 206264.80624709636 : null;        // the Sun: its distance today, in the same unit (the H-R lab puts the Sun among the stars)
    out.push({ key: 'pc', group: 'Selected object (its panel)', label: 'Distance of a star, from its parallax', unit: 'pc', kind: 'data', value: st && st.dist ? +st.dist.toPrecision(5) : sun ? +sun.toPrecision(5) : null, sig: 4, why: ref ? 'the selected object is not a star with a known distance (a planet, the Moon or a galaxy)' : why3 }); }
  out.push({ key: 'diam', group: 'Selected object (its panel)', label: 'Angular diameter', unit: 'arcsec', kind: 'data', value: b ? +(2 * b.angRadius * 3600).toPrecision(5) : null, sig: 4, why: ref ? why4 : why3 });
  out.push({ key: 'lit', group: 'Selected object (its panel)', label: 'Illuminated fraction', unit: '%', kind: 'data', value: b && b.phaseFrac != null ? r3(b.phaseFrac * 100, 2) : null, sig: 0, why: ref ? why4 : why3 });
  out.push({ key: 'alt', group: 'Selected object (its panel)', label: 'Altitude', unit: 'deg', kind: 'data', value: aa ? r3(aa.alt, 3) : null, sig: 0, why: why3 });
  out.push({ key: 'az', group: 'Selected object (its panel)', label: 'Azimuth', unit: 'deg', kind: 'data', value: aa ? r3(aa.az, 3) : null, sig: 0, why: why3 });
  // ecliptic longitudes on the fixed J2000 axes (no precession to untangle over decades), as an instrument reads them: in a lab that sets
  // running.lonErr (arcmin; the Kepler labs: Tycho's instruments were good to one or two), each reading carries that much error (1 sigma),
  // drawn from (seed, clock second, object), so the same exposure reads the same and the next one differs
  { const g2 = [0, 0], err = running.lonErr || 0, Mje = transpose(frame.Mej);
    const lonOf = (r, salt) => {
      const u = r && refEqj(r, frame, bodies); if (!u) return null;
      let L = toSph(mulMV(Mje, u)).lon;
      if (err) { let h = 0; const k = refKey(r); for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); const t = Math.floor(state.timeMs / 1000); noisePair(see.seed, t | 0, salt, h, 0x7c40, g2); L += g2[0] * err / 60; }
      return (mod(L, 360)).toFixed(err ? 3 : 4);
    };
    out.push({ key: 'sunlon', group: 'Ecliptic longitudes (J2000)' + (err ? `, as measured: about ${err}′ of error` : ''), label: 'The Sun', unit: 'deg', kind: 'data', value: lonOf({ kind: 'body', id: 'Sun' }, 1), sig: 0 });
    out.push({ key: 'elon', group: 'Ecliptic longitudes (J2000)' + (err ? `, as measured: about ${err}′ of error` : ''), label: 'The selected object', unit: 'deg', kind: 'data', value: ref && ref.kind !== 'con' ? lonOf(ref, 2) : null, sig: 0, why: why3 }); }
  // where the selected star is among the distant stars, from its own place at the activity's start (labs with `posErr`: 61 Cygni, aberration):
  // read off the sky as a position circle would, with a small error of its own for each clock second
  if (running.posErr != null) { const o = starOffset(ref, frame, bodies), g = 'Selected star: how far it is from its average place', w = ref ? 'the selected object is not a star' : why3;
    for (const [key, k, label] of [['poseast', 0, 'To the east (west is negative)'], ['posnorth', 1, 'To the north (south is negative)']]) out.push({ key, group: g, label, unit: 'arcsec', kind: 'data', value: o ? o[k].toFixed(2) : null, sig: 0, why: w }); }
  { const f = phot.filter, n = ref ? photoCounts(ref, bodies) : null;
    out.push({ key: 'counts', group: 'Photometer (selected object)', label: 'Counts in one exposure' + (f === 'clear' ? ' (no filter)' : ` (${f} filter)`), unit: 'counts', kind: 'data', value: n, sig: 0, why: ref ? (f === 'clear' ? 'nothing to measure there' : filterWaiting(ref) ? 'measuring… (the catalog of star types is loading; try again in a moment)' : 'nothing in the catalog to model its color from') : why3 });
    // the last exposure through each filter, of this object: select a star, take B, then R (its panel's filter buttons), then Record both
    const k = ref ? refKey(ref) : null;
    for (const [x, name] of [['B', 'blue'], ['G', 'green'], ['R', 'red']]) {
      const e = lastExp[x], ok = e && e.key === k;
      out.push({ key: 'counts' + x, group: 'Photometer (selected object)', label: `Last exposure through the ${x} (${name}) filter`, unit: 'counts', kind: 'data', value: ok ? e.n : null, sig: 0, why: ref ? `no ${x} exposure of this object yet: choose ${x} in its panel’s Photometer row` : why3 });
    } }
  { const sp = spectroPins(), why5 = sp ? 'not pinned: click on the spectrum to pin a wavelength' : 'the Spectrograph card is closed, or shows no spectrum';      // the Spectrograph's pins (cleared when a binary's clock moves)
    for (const k of [0, 1]) out.push({ key: 'pin' + (k + 1), group: 'Spectrograph (pinned wavelengths)', label: `Pin ${k + 1}`, unit: 'nm', kind: 'data', value: sp && sp.pins[k] != null ? sp.pins[k].toFixed(3) : null, sig: 0, why: why5 }); }
  // readings that belong to the running lab alone (js/labs/clusters.js: the star's cluster, its G counts in that cluster's column)
  if (running.readings) out.push(...running.readings(ref, bodies));
  // a reading the running lab asks the student to find is not offered either (labs/hidden.js)
  for (const [k, l] of [['dist', 'distance'], ['pc', 'distance'], ['diam', 'angular diameter'], ['lit', 'illuminated']]) { const r = out.find((x) => x.key === k); if (rowHidden(l)) { r.value = null; r.why = 'hidden during this lab'; } }
  return out.filter((r) => !(r.key === 'pc' && rowHidden('distance')));      // (a star's parallax distance is not even offered when the lab hides distance: the clusters lab)
}

/** East and north (arcsec) of a star from where it stood when the running lab began, parallax and aberration left out of that zero. */
function starOffset(ref, frame, bodies) {
  const t0 = lab.current && Date.parse(lab.current.setup.t); if (!ref || ref.kind !== 'star' || !Number.isFinite(t0)) return null;
  const f0 = makeFrame(t0, state.loc); f0.beta = [0, 0, 0]; f0.parallax = false;
  const u0 = starApparentEqj(ref.k, ref.i, f0), u = refEqj(ref, frame, bodies); if (!u0 || !u) return null;
  const r = Math.hypot(u0[0], u0[1]), e = [-u0[1] / r, u0[0] / r, 0], n = [-u0[2] * u0[0] / r, -u0[2] * u0[1] / r, r], g = [0, 0], AS = 206264.806;
  noisePair(see.seed, Math.floor(state.timeMs / 1000) | 0, 7, ref.i | 0, 0x51c9, g);
  return [e, n].map((v, i) => (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) * AS + g[i] * running.posErr);
}
/** Where the lab's star is, for the notebook's parallax curve (models.js `sky`). */
function noteSky() {
  const L = lab.current, s = state.selected; if (!api || !L || !L.notebook || !s || s.kind !== 'star' || api.nb.sky) return;
  const u = refEqj(s, getFrame(), getBodies(getFrame())); if (!u) return; const p = toSph(u); api.nb.sky = { ra: +p.lon.toFixed(3), dec: +p.lat.toFixed(3), name: refName(s) };
}

/** The name of the selected object, for the Record button ("Record δ Cep") and the rows it records. */
const subject = () => (state.selected && state.selected.kind !== 'con' ? refName(state.selected) || null : null);
/** Readings that do not belong to the selected object: the clock, the angle tool, the stopwatch, the Sun's longitude, the pins. */
const NOT_SEL = new Set(['year', 'jd', 'hrs', 'utc', 'sep', 'sepdeg', 'pa', 'deast', 'dnorth', 'from', 'to', 'lap', 'total', 'sunlon', 'pin1', 'pin2']);
const bySelection = (key) => !NOT_SEL.has(key);

// ---- observing conditions -------------------------------------------------------------------------------------------------
function applyObs(obs) {
  const nb = api.nb;
  if (obs) nb.obs = { seeing: +obs.seeing || 0, noise: +obs.noise || 0 };
  see.enabled = !!nb.obs && (nb.obs.seeing > 0 || nb.obs.noise > 0);
  see.seeing = nb.obs ? nb.obs.seeing : 0; see.noise = nb.obs ? nb.obs.noise : 0; see.seed = nb.seed;
  setModelSeed(nb.seed);      // this student's own version of the variable stars and supernovae (js/variables.js)
  emit('render'); emit('selection');
}
function conditionsDialog() {
  const nb = api.nb, o = nb.obs || { seeing: 0, noise: 0 };
  const b = api.dialog('Observing conditions', `<div class="nb-obs">
    <p class="nb-lead">A real telescope never shows a star as a point. These settings make the zoomed-in sky behave like real exposures, so that a measurement is a judgment and no two people get exactly the same number.</p>
    <label class="nb-f">Seeing: the width of a star’s blurred image <output data-o="seeing"></output><input type="range" name="seeing" min="0" max="3" step="0.1" value="${o.seeing}"></label>
    <p class="nb-def">0.5″ is a superb mountain night, 1″ a good one, 2–3″ an ordinary sea-level site. 0 = sharp points.</p>
    <label class="nb-f">Simulated measurement noise, per star image <output data-o="noise"></output><input type="range" name="noise" min="0" max="0.2" step="0.005" value="${o.noise}"></label>
    <p class="nb-def"><b>This part is simulated, not data.</b> In each exposure (each clock second) every star image is shifted by a small random amount, as photon noise and the air shift the image on a real detector. The shifts come from your seed, so your frames are yours: the same date shows you the same frame again, and someone with another seed sees slightly different ones. 0 = off.</p>
    <p>Your seed: <span class="nb-seed">${nb.seed}</span> &ensp;<button class="nb-btn sm" data-newseed>New seed</button></p>
    <p class="nb-def">The seed, the seeing and the noise are written into your CSV export.</p>
    <div class="nb-row"><button class="nb-btn primary" data-ok>Use these</button><button class="nb-btn" data-close>Cancel</button></div></div>`);
  const show = () => { b.querySelector('[data-o=seeing]').textContent = (+b.querySelector('[name=seeing]').value).toFixed(1) + '″'; b.querySelector('[data-o=noise]').textContent = (+b.querySelector('[name=noise]').value).toFixed(3) + '″'; };
  b.addEventListener('input', show); show();
  b.querySelector('[data-newseed]').addEventListener('click', () => { nb.seed = 1 + Math.floor(Math.random() * 999998); b.querySelector('.nb-seed').textContent = nb.seed; });
  b.querySelector('[data-ok]').addEventListener('click', () => { applyObs({ seeing: +b.querySelector('[name=seeing]').value, noise: +b.querySelector('[name=noise]').value }); api.closeDialog(); api.changed(); subtitle(); });
}

// Keys and the notebook. Typing in a cell, a box or a list, and keys in a dialog or a menu of the notebook, stay in the notebook.
// Everything else goes to the sky: after Record or a click on a notebook button the sky's keys (] [ > < Shift + →, letters) work
// at once, without a click on the sky first. Ctrl/Cmd + Z after a click in the notebook undoes in the notebook.
// Registered when this module loads, so that it runs before every other key listener of the app.
let mine = false;
document.addEventListener('pointerdown', (e) => { mine = !!panel && panel.contains(e.target); }, true);
window.addEventListener('keydown', (e) => { if (mine && panel && !panel.hidden && e.target === document.body && e.key !== 'Escape' && api.undoKey(e)) e.stopImmediatePropagation(); }, true);

// ---- the panel ---------------------------------------------------------------------------------------------------------------
const mode = () => (window.innerWidth >= 1180 ? 'split' : 'over');
function defaultWidth() { const w = window.innerWidth; return mode() === 'split' ? Math.round(Math.min(600, Math.max(400, w * 0.275))) : w <= 560 ? w : Math.round(Math.min(440, w - 150, w * 0.56)); }
function layout() {
  if (!panel) return;
  const shown = active && !collapsed, m = mode();
  const w = shown ? (m === 'split' ? Math.max(360, Math.min(window.innerWidth - 520, userW || defaultWidth())) : defaultWidth()) : 0;
  root.style.setProperty('--nb-w', w + 'px');
  root.classList.toggle('nb-split', shown && m === 'split');
  root.classList.toggle('nb-over', shown && m === 'over');
  root.classList.toggle('nb-tight', shown && m === 'split' && window.innerWidth - w < 1010);
  root.classList.toggle('nb-slim', shown && m === 'split' && window.innerWidth - w < 800);          // the notebook has been dragged wide: a strip of sky is left
  root.classList.toggle('nb-folded', active && collapsed);
  root.classList.toggle('nb-big', shown && big);
  const bb = panel.querySelector('[data-a=big]'); bb.textContent = big ? 'Back to the sky' : 'Big notebook'; bb.title = big ? 'Put the notebook back beside the sky' : 'The whole window for the notebook: a large graph, with the table and the sliders beside it. The sky keeps everything.';
  showLab();
  const closedInLab = !active && labNow && labNow.notebook;          // closed with × during a notebook lab: the tab brings it back in one click
  panel.hidden = !shown; tabBtn.hidden = !((active && collapsed) || closedInLab);
  if (closedInLab) tabBtn.innerHTML = 'Open the <b>notebook</b>';
  window.dispatchEvent(new Event('resize'));          // the sky canvas re-measures itself
  emit('render');
}
/** The lab's steps inside the notebook, for when the card on the sky has no room (big, dragged wide, small window). */
function showLab() {
  const box = panel && panel.querySelector('.nbp-lab'); if (!box) return;
  const L = lab.current && lab.current.notebook ? lab.current : null; if (!L) { box.innerHTML = ''; return; }
  const k = labStep(), n = L.steps.length;
  box.innerHTML = `<summary><span>Activity: ${labStepName() || `step ${k + 1} of ${n}`}</span><button type="button" class="nav" data-step="-1" aria-label="Previous step"${k ? '' : ' disabled'}>&lsaquo;</button><button type="button" class="nav" data-step="1" aria-label="Next step"${k < n - 1 ? '' : ' disabled'}>&rsaquo;</button></summary><div class="in">${stepText(L, k)}</div>`;
}
function subtitle() {
  if (!api) return;
  const nb = api.nb, o = nb.obs;
  sub.textContent = (labNow ? labNow.title : 'your own notebook') + (o && (o.seeing || o.noise) ? ` · seeing ${o.seeing}″${o.noise ? `, simulated noise ${o.noise}″, seed ${nb.seed}` : ''}` : '');
  tabBtn.innerHTML = `Notebook <b>${nb.rows.length} row${nb.rows.length === 1 ? '' : 's'}</b>`;
}
const toSky = () => { if (!big) document.getElementById('sky').focus({ preventScroll: true }); };
function build() {
  panel = document.createElement('section'); panel.className = 'nbpanel'; panel.id = 'nbPanel'; panel.hidden = true; panel.setAttribute('aria-label', 'Notebook');
  panel.innerHTML = '<div class="nbp-drag" title="Drag to resize"></div><header class="nbp-head"><h2>Notebook</h2><span class="sub"></span>' +
    '<button type="button" class="big" data-a="big">Big notebook</button><button type="button" data-a="collapse" title="Fold the notebook away (it keeps recording)" aria-label="Collapse the notebook">&#8250;</button><button type="button" data-a="close" title="Close the notebook" aria-label="Close the notebook">&times;</button></header><details class="nbp-lab"></details><div class="nbp-body"></div>';
  tabBtn = document.createElement('button'); tabBtn.className = 'nbtab'; tabBtn.type = 'button'; tabBtn.hidden = true; tabBtn.title = 'Open the lab notebook';
  root.append(panel, tabBtn);                           // beside <body>, not inside it: in split view the body is the sky's (narrower) window
  body = panel.querySelector('.nbp-body'); sub = panel.querySelector('.sub');
  panel.querySelector('.nbp-head').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'big') { big = !big; layout(); } else if (b.dataset.a === 'collapse') { collapsed = true; big = false; layout(); } else closeNotebook(); });
  panel.querySelector('.nbp-lab').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) { e.preventDefault(); setLabStep(labStep() + +b.dataset.step); panel.querySelector('.nbp-lab').open = true; } });
  on('labstep', showLab);
  tabBtn.addEventListener('click', () => { if (!active) { openNotebook({ slot: labNow ? 'lab:' + labNow.id : slotNow, lab: labNow }); return; } collapsed = false; layout(); });
  // typing in the notebook must not drive the sky; Escape is left to the notebook's own dialogs; the sky's keys go through (notebookKey)
  panel.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && notebookKey(e)) e.stopPropagation(); });
  // choosing from a menu redraws it and the focus falls back to the page: until the student clicks the sky again, letters typed then are not sky shortcuts
  panel.tabIndex = -1;
  const drag = panel.querySelector('.nbp-drag');
  drag.addEventListener('pointerdown', (e) => {
    drag.setPointerCapture(e.pointerId); drag.classList.add('on');
    const move = (ev) => { userW = window.innerWidth - ev.clientX; layout(); };
    const up = () => { drag.classList.remove('on'); drag.removeEventListener('pointermove', move); drag.removeEventListener('pointerup', up); };
    drag.addEventListener('pointermove', move); drag.addEventListener('pointerup', up);
  });
  let lastMode = mode();
  window.addEventListener('resize', () => { if (mode() !== lastMode) { lastMode = mode(); layout(); } });
  const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = new URL('../../css/notebook.css', import.meta.url).href; document.head.appendChild(link);
  api = createNotebook(body, { slot: 'free', instructor: URLOPT.instructor, onChange: subtitle,
    host: { readings, subject, bySelection, many: () => !!(labNow && labNow.many), labTitle: () => (labNow ? labNow.title : ''), big: () => { big = !big; layout(); }, conditions: conditionsDialog, afterRecord: ({ clear }) => { emit('progress', 'measure'); if (clear && measure.byEye) clearMeasures();
      // the next thing is to step the clock or measure again: the sky's keys work at once
      toSky(); }, afterMiss: () => toSky() } });
}

/** Open the notebook (and switch the planetarium into notebook mode). slot: which saved notebook; obs: conditions to set. */
export function openNotebook({ slot = slotNow, obs, lab = null, template = null, folded = false } = {}) {
  if (!panel) build();
  labNow = lab; slotNow = slot;
  if (api.nb.slot !== slot) api.open(slot);
  const nb = api.nb;
  if (URLOPT.seed) nb.seed = Math.round(URLOPT.seed);
  if (!URLOPT.predict) nb.predict = false;
  // conditions: the URL wins, then what this notebook was last used with, then the lab's, else none
  const base = nb.obs || obs || null;
  const want = URLOPT.seeing != null || URLOPT.noise != null ? { seeing: URLOPT.seeing ?? (base ? base.seeing : 0), noise: URLOPT.noise ?? (base ? base.noise : 0) } : base;
  applyObs(want || { seeing: 0, noise: 0 });
  if (template && URLOPT.template) api.template(template);
  // a lab that opens its notebook in a small window starts with it folded to its tab, so the sky and the lab's prompt are seen first
  active = true; collapsed = folded;
  measure.byEye = !URLOPT.snapAll; measure.onRecord = () => api.record();
  noteSky();
  api.changed(); subtitle(); layout(); emit('notebook'); emit('measure');
  return api;
}
export function closeNotebook() {
  if (!active) return;
  active = false; big = false; measure.byEye = false; measure.onRecord = null; see.enabled = false;
  layout(); emit('notebook'); emit('measure'); emit('selection');
}
export const notebookOpen = () => active;
export function toggleNotebook() { if (active && !collapsed) closeNotebook(); else if (active) { collapsed = false; layout(); } else openNotebook({ slot: labNow ? 'lab:' + labNow.id : 'free', lab: labNow }); }

export function initNotebookHost() {
  // a lab that uses the notebook opens its own (saved per lab); any other lab switches the observing conditions off
  // a notebook lab starts with the object panel folded to its title and holds its star whatever is selected or closed (nav.js)
  const info = document.querySelector('.infopanel');
  let shown = null;
  on('dismiss', () => { info.classList.add('gone'); });
  on('undismiss', () => { info.classList.remove('gone'); });      // Back to this step (labs/stepback.js)
  on('selection', () => { if (state.selected !== shown) { shown = state.selected; info.classList.remove('gone'); } });
  info.addEventListener('click', (e) => { if (root.classList.contains('nb-lab') && e.target.closest('h2')) info.classList.toggle('fold'); });
  on('lab', (L) => {
    const nl = !!(L && L.notebook);
    root.classList.toggle('nb-lab', nl);
    info.classList.remove('gone'); info.classList.toggle('fold', nl && !guideHasTables(L));      // (with a guide, its Send buttons are what the student needs)
    state.keepTracked = nl && state.tracking; shown = state.selected;
    if (L && L.notebook) openNotebook({ slot: 'lab:' + L.id, obs: L.obs || null, lab: L, template: L.template || null, folded: mode() === 'over' || guideHasTables(L) });
    else { labNow = null; if (active) { see.enabled = false; emit('render'); } else if (panel) tabBtn.hidden = true; }
  });
  on('measure', () => { see.noMarker = active && measure.byEye && measure.active; if (active && panel) subtitle(); });
  on('selection', () => { if (active && api) api.selectionChanged(); });
  if (q.get('notebook') === '1' && !q.get('lab')) openNotebook({ slot: 'free' });
  if (window.planetarium) window.planetarium.notebook = { open: openNotebook, close: closeNotebook, toggle: toggleNotebook, see, get api() { return api; }, readings, cam };
}
