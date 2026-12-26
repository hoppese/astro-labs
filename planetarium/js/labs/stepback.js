// labs/stepback.js: "Back to this step" in the lab card. While a lab runs it keeps two snapshots (js/labs/snapshot.js):
//   begin  the state when the current step was entered (Start of step);
//   here   where the student was last working in this step: updated after each deliberate small move (a clock step, a
//          measurement with the angle tool, a stopwatch mark, a Record in the notebook, a typed date, an event chosen,
//          a step's own button), and set to the state just BEFORE a jump that takes the student away (the "now" button,
//          another place, another body or the solar-system view, a lab restarted). After such a jump the student has
//          "wandered": clock steps no longer move `here` (they may be stepping in the wrong year), but a measurement does
//          (they are working there now), and so does coming back (Back to this step, or Undo of that jump).
// Dragging, zooming, switches and a running clock never move `here`, so a drag or a time-run that ends far away is undone by
// Back to this step. Measurements, marks and the notebook are never touched. Both buttons are jumps themselves (js/undo.js):
// a press by mistake is undone with Undo.
// While the observer is somewhere other than at `here` (the solar-system view, another body) a button "Back to the lab's view"
// stands at the top of the sky.

import { state, on, emit } from '../state.js';
import { jump } from '../undo.js';
import { capture, restore, same, differences, forStorage } from './snapshot.js';
import { running } from './hidden.js';
import { wallParts, fmtDate } from '../timeutil.js';

const mem = { begin: null, here: null, wandered: false, step: 0 };
const backs = [];      // what the memory was before each "Back" (so that an Undo of a Back puts it back too)
let pill = null;

/** A step has been entered (labs.js: a lab started or restarted, Next / Previous). */
export function stepEntered(step) {
  const s = capture();
  mem.begin = s; mem.here = s; mem.wandered = false; mem.step = step; backs.length = 0;
  sync();
}
export function stepLeft() { mem.begin = mem.here = null; mem.wandered = false; backs.length = 0; sync(); }

/** For resume.js: what to store with the lab, and what to put back after a reload. */
export const memoForStorage = () => (mem.begin ? { begin: forStorage(mem.begin), here: forStorage(mem.here), wandered: mem.wandered } : null);
export function setMemo(m, step) {
  if (!m || !m.begin || !m.here || m.begin.v !== 1 || m.here.v !== 1) return;
  mem.begin = m.begin; mem.here = same(m.begin, m.here) ? m.begin : m.here; mem.wandered = !!m.wandered; mem.step = step;
  sync();
}

/** Back to where the student was last working in this step (which = 'here'), or to the start of the step ('begin'). */
export async function backToStep(which = 'here') {
  // already at the last clock step or measurement: the button would do nothing, and the student wants the date the step began with
  if (which === 'here' && mem.begin && mem.here && mem.here !== mem.begin && !mem.wandered && atRest(capture(), mem.here)) which = 'begin';
  const s = which === 'begin' ? mem.begin : mem.here;
  if (!s || !running.id) return false;
  await jump(which === 'begin' || s === mem.begin ? `Back to the start of step ${mem.step + 1}, ${dayOf(s)}` : `Back to your last reading or clock step, ${dayOf(s)}. Press again for the start of the step`, () => restore(s), { kind: 'back' });
  if (which === 'begin') mem.here = mem.begin;
  // the object the step is about comes back with its panel, also when the student had closed the panel
  if (!state.selected && mem.begin && mem.begin.selected) { state.selected = { ...mem.begin.selected }; emit('selection'); }
  emit('undismiss');
  mem.wandered = false;
  sync();
  return true;
}
/** Nothing to go back to, as the student sees it: the same moment and place, and a view that has at most crept (a followed place drifts by a hair). */
function atRest(a, b) {
  const d = differences(a, b).filter((k) => k !== 'hold' && k !== 'rate' && !k.startsWith('cam.')), f = b.cam.fov, off = (n) => Math.abs(((a.cam[n] - b.cam[n] + 540) % 360) - 180);
  return !d.length && Math.abs(a.cam.fov / f - 1) < 0.02 && off('lat') < f / 10 && off('lon') * Math.cos(b.cam.lat * Math.PI / 180) < f / 10;
}
const dayOf = (s) => fmtDate(wallParts(s.t ?? s.timeMs ?? state.timeMs, state.loc.tz));
export const stepMemory = () => mem;      // (for the checks)

// (taken after the next picture: a followed object is put back in the middle of the view by the frame after a clock step)
const nextFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => requestAnimationFrame(fn)) : fn());
function progress(measured) {
  if (!running.id || !mem.here) return;
  if (mem.wandered && !measured) return;
  mem.wandered = false;
  const id = running.id, step = mem.step;
  nextFrame(() => { if (running.id === id && mem.step === step && !mem.wandered) { mem.here = capture(); sync(); } });
}

// ---- the two buttons in the lab card (labs.js renders them; this keeps "Start of step" shown only when it differs) and the pill ----
export function sync() {
  if (typeof document === 'undefined' || !document.body || typeof document.getElementById !== 'function') return;      // (the Node checks have a stub)
  const card = document.getElementById('card-lab');
  if (card) {
    const st = card.querySelector('[data-act="stepstart"]'); if (st) st.hidden = !mem.begin || mem.here === mem.begin;
    card.querySelectorAll('[data-act="back"], .lc-back').forEach((b) => b.classList.toggle('wander', mem.wandered));      // (gold while the student is away)
  }
  syncPill();
}
function syncPill() {
  const away = !!(running.id && mem.here && (state.vantage || null) !== (mem.here.vantage || null));
  if (!away) { if (pill) pill.hidden = true; return; }
  if (!pill) {
    pill = document.createElement('button'); pill.type = 'button'; pill.className = 'labback';
    pill.textContent = 'Back to the activity’s view';
    pill.title = 'Put back the date, place and view of this step (your measurements stay)';
    pill.addEventListener('click', () => backToStep('here'));
    document.body.appendChild(pill);
  }
  pill.hidden = false;
}

/** Call once (labs/index.js). */
export function initStepBack() {
  on('jump', ({ before, kind }) => {
    if (!running.id || !mem.here) return;
    if (kind === 'back') { backs.push({ before, here: mem.here, wandered: mem.wandered }); if (backs.length > 10) backs.shift(); }
    else if (kind === 'far' && !mem.wandered) { mem.here = before; mem.wandered = true; }
    else if (kind === 'progress' && !mem.wandered) mem.here = capture();
    sync();
  });
  on('undone', (e) => {
    if (!running.id || !mem.here) return;
    const k = e.kind === 'back' ? backs.findIndex((x) => x.before === e.before) : -1;
    if (k >= 0) { mem.here = backs[k].here; mem.wandered = backs[k].wandered; backs.splice(k, 1); }      // "Back" pressed by mistake, and undone
    else if (e.before === mem.here) mem.wandered = false;            // back from the jump that took the student away
    else if (e.kind === 'progress' && !mem.wandered) mem.here = e.before;
    sync();
  });
  on('progress', (what) => progress(what === 'measure'));
  on('loc', syncPill);
  on('lab', (L) => { if (!L) stepLeft(); });
  emit('render');
}
