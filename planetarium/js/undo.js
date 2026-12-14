// undo.js: undo for a jump. An action that moves the student far in one go (the "now" button, a typed date, a new place,
// the solar-system view and back, a lab started or restarted, a search, "Back to this step") goes through jump(): the state
// before it is kept (up to 10, newest last), a small notice says what happened with an Undo button for about 10 s, and
// Ctrl/Cmd + Z (focus not in a text box) or the menu's "Undo last jump" puts the state back, one jump at a time.
// Dragging, zooming and single clock steps are not jumps (a lab's "Back to this step" covers those: js/labs/stepback.js).
// What "the state" is: js/labs/snapshot.js, handed in with setSnapshots() so that this module needs nothing from the labs.
//
// Events: emit('jump', {before, label, kind}) after a jump; emit('undone', entry) after an undo.
//   kind 'far'      the student was taken somewhere else (now, a place, another body, a lab started)
//        'progress' a deliberate move a lab asks for (a typed date, an event in the Events finder, a step's own button)
//        'view'     only the direction of view changed (search)
//        'back'     "Back to this step" (js/labs/stepback.js)

import { emit } from './state.js';
import { takesKeys } from './focus.js';

const MAX = 10, SHOW_MS = 10000, MERGE_MS = 15000;
const stack = [];
let snaps = null, note = null, noteText = null, noteBtn = null, timer = 0;

/** {capture, restore, same} from js/labs/snapshot.js (js/labs/index.js hands them in at start-up). */
export function setSnapshots(s) { snaps = s; }
export const undoCount = () => stack.length;
export const lastJump = () => stack[stack.length - 1] || null;

/** Run fn as a jump labelled `label` ("Jumped to the current time"). Returns fn's result (awaited when it is a promise).
 *  merge: jumps with the same merge key within 15 s count as one (typing a date box by box). */
export async function jump(label, fn, { kind = 'far', merge = '' } = {}) {
  const before = snaps ? snaps.capture() : null;
  let r = fn ? fn() : null;
  if (r && typeof r.then === 'function') r = await r;
  if (!before) return r;
  // nothing moved (the clock was at now already): nothing to undo. A view jump glides, so it cannot be compared yet.
  if (kind !== 'view' && snaps.same(before, snaps.capture())) return r;
  const top = stack[stack.length - 1], now = Date.now();
  if (merge && top && top.merge === merge && now - top.at < MERGE_MS) { top.label = label; top.at = now; }
  else { stack.push({ before, label, kind, merge, at: now }); if (stack.length > MAX) stack.shift(); }
  emit('jump', { before, label, kind });
  show(label, true);
  syncMenu();
  return r;
}

/** Put back the state before the last jump. */
export async function undo() {
  const e = stack.pop();
  if (!e || !snaps) { show('Nothing to undo', false); syncMenu(); return false; }
  await snaps.restore(e.before);
  emit('undone', e);
  show('Undone: ' + e.label.charAt(0).toLowerCase() + e.label.slice(1), stack.length > 0);
  syncMenu();
  return true;
}

// ---- the notice ----
function build() {
  note = document.createElement('div'); note.className = 'jumpnote'; note.hidden = true;
  const live = document.createElement('span'); live.className = 'jn-t'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
  noteText = live;
  noteBtn = document.createElement('button'); noteBtn.type = 'button'; noteBtn.className = 'jn-undo'; noteBtn.textContent = 'Undo';
  const x = document.createElement('button'); x.type = 'button'; x.className = 'jn-x'; x.setAttribute('aria-label', 'Close this notice'); x.title = 'Close'; x.innerHTML = '&times;';
  note.append(live, noteBtn, x);
  noteBtn.addEventListener('click', () => { undo(); });
  x.addEventListener('click', hide);
  // while the pointer or the keyboard is on it, it stays
  note.addEventListener('pointerenter', () => clearTimeout(timer));
  note.addEventListener('pointerleave', () => arm());
  note.addEventListener('focusin', () => clearTimeout(timer));
  note.addEventListener('focusout', () => arm());
  document.body.appendChild(note);
}
function arm() { clearTimeout(timer); timer = setTimeout(hide, SHOW_MS); }
function hide() {
  clearTimeout(timer);
  if (!note || note.hidden) return;
  if (note.contains(document.activeElement)) { const s = document.getElementById('sky'); if (s) s.focus({ preventScroll: true }); }
  note.hidden = true;
}
const hasPage = () => typeof document !== 'undefined' && !!document.body && typeof document.getElementById === 'function';      // (the Node checks have a stub)
function show(text, canUndo) {
  if (!hasPage()) return;
  if (!note) build();
  noteText.textContent = text;
  noteBtn.hidden = !canUndo;
  const e = lastJump();
  noteBtn.title = e ? `Put back how things were before: ${e.label.charAt(0).toLowerCase() + e.label.slice(1)} (${mac() ? '⌘' : 'Ctrl+'}Z)` : '';
  note.hidden = false;
  document.dispatchEvent(new CustomEvent('app-notice'));      // layout.js keeps notices clear of the panels
  arm();
}
const mac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

// ---- the menu entry and the key ----
function syncMenu() {
  const b = hasPage() && document.getElementById('mUndo');
  if (!b) return;
  const e = lastJump();
  b.disabled = !e;
  b.title = e ? 'Put back how things were before: ' + e.label.charAt(0).toLowerCase() + e.label.slice(1) : 'Nothing to undo yet';
}
/** Call once, after the page is built. */
export function initUndo() {
  const b = document.getElementById('mUndo');
  if (b) {
    const k = b.querySelector('.k'); if (k) k.textContent = mac() ? '⌘Z' : 'Ctrl+Z';
    b.addEventListener('click', () => { const m = document.getElementById('menu'); if (m) m.hidden = true; undo(); });
  }
  syncMenu();
  window.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || (e.key || '').toLowerCase() !== 'z') return;
    const t = e.target;
    if (takesKeys(t, e) || (t && t.closest && t.closest('.nbpanel, .nb-dialog, .modal-backdrop'))) return;      // a text box and the notebook keep their own undo
    if (document.querySelector('.modal-backdrop.show')) return;
    e.preventDefault();
    undo();
  });
}
