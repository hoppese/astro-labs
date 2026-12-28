// layout.js: what the floating panels leave of the sky.
//  - the middle of the free sky becomes the middle of the view (nav.js aimCentre): on a small screen the object panel, the lab cards, the
//    angle tool and the side panels all count; on a wide one only the panels that cover a large part of the window;
//  - an object that was tapped (not followed) and now lies under the sheet is brought out from under it;
//  - the "Tracking …" chip, and on a phone the lines of things at the top of the sky, get places clear of each other.

import { state, eff, on } from './state.js';
import { cam, projectHor, onScreen, unproject, update } from './camera.js';
import { aimCentre, centerOn, flyTo, select, stopTracking, isAnimating } from './nav.js';
import { getFrame } from './skyframe.js';
import { getBodies } from './ephem.js';
import { refHorApparent, refName, refKey } from './objects.js';

/** A window where the object panel would cover much of the sky: it opens in its short form (info.js). */
export const smallWindow = (w = window.innerWidth, h = window.innerHeight) => w <= 860 || h <= 600;

/** The free rectangle of a w x h sky, given the panels on it ({x0, y0, x1, y1} each); null when nothing covers it. `top`, `bottom`: the bars. */
export function freeSky(w, h, panels, top = 52, bottom = 52) {
  let l = 0, r = w, t = top, b = h - bottom, any = false;
  for (const p of panels) {
    const x0 = Math.max(0, p.x0), x1 = Math.min(w, p.x1), y0 = Math.max(0, p.y0), y1 = Math.min(h, p.y1);
    if (x1 - x0 < 20 || y1 - y0 < 20) continue;
    if (x1 - x0 > 0.6 * w) { if ((y0 + y1) / 2 > h / 2) { if (y0 < b) { b = y0; any = true; } } else if (y1 > t) { t = y1; any = true; } }
    else if (y1 - y0 > 0.4 * (h - top - bottom)) { if ((x0 + x1) / 2 > w / 2) { if (x0 < r) { r = x0; any = true; } } else if (x1 > l) { l = x1; any = true; } }
  }
  if (!any || r - l < 110 || b - t < 70) return null;
  return { l, r, t, b };
}

let canvas, chip, chipName, seen = '', lastKey = '';
const shown = (el) => el && !el.hidden && el.offsetHeight > 0;
function panels() {
  const c = canvas.getBoundingClientRect(), out = [], small = window.innerWidth <= 900 || window.innerHeight <= 600;
  if (document.documentElement.classList.contains('nb-over') && window.innerWidth <= 560) return out;       // the notebook fills the screen
  const add = (sel, ok = () => true) => { for (const el of document.querySelectorAll(sel)) if (shown(el) && ok(el)) { const q = el.getBoundingClientRect(); out.push({ x0: q.left - c.left, y0: q.top - c.top, x1: q.right - c.left, y1: q.bottom - c.top }); } };
  add('.xpanel', (el) => !el.classList.contains('peek') && (small || !el.classList.contains('card')));
  if (document.documentElement.classList.contains('nb-over') && window.innerWidth > 560) add('.nbpanel');
  if (small) { add('.infopanel'); add('.labsdock', (el) => !!el.querySelector('.lcard:not([hidden])')); add('.measurepanel'); }
  return out;
}
/** Where a notice can go without covering the object panel (or the panels on the right): --free-l, --free-r = the sides of the free strip under the top bar. */
function strip() {
  const b = document.body.getBoundingClientRect(); let l = 12, r = 12;
  if (window.innerWidth > 560) for (const el of document.querySelectorAll('.infopanel, .xpanel:not(.peek), .labsdock .lcard, .drawer, .nbpanel')) {
    if (!shown(el)) continue;
    const q = el.getBoundingClientRect(); if (q.top - b.top > 130 || q.bottom - b.top < 56 || q.width < 40) continue;
    if ((q.left + q.right) / 2 < (b.left + b.right) / 2) l = Math.max(l, q.right - b.left + 10); else r = Math.max(r, b.right - q.left + 10);
  }
  if (b.width - l - r < 200) r = 12;                  // no room between: rather over the right-hand panel's title than over the object panel
  if (b.width - l - r < 200) l = 12;
  for (const [k, v] of [['--free-l', l + 'px'], ['--free-r', r + 'px']]) if (document.documentElement.style.getPropertyValue(k) !== v) document.documentElement.style.setProperty(k, v);
}
/** The read-out (FOV, stars to mag …) over the disc of the selected or followed body (the Moon at an eclipse's edge of the screen):
 *  it fades to a ghost so that the disc shows through. */
function readoutClear() {
  const ro = document.getElementById('readout'); if (!ro || !shown(ro)) return;
  const ref = state.tracking && state.trackRef ? state.trackRef : state.selected;
  let over = false;
  if (ref && ref.kind === 'body') {
    const frame = getFrame(), bodies = getBodies(frame), b = bodies.byId[ref.id], h = b && refHorApparent(ref, frame, bodies), p = [0, 0];
    if (h && projectHor(h, p)) {
      const r = Math.max(6, b.angRadius * cam.pxPerDeg), q = ro.getBoundingClientRect(), c = canvas.getBoundingClientRect(), x = p[0] + c.left, y = p[1] + c.top;
      const nx = Math.max(q.left, Math.min(x, q.right)), ny = Math.max(q.top, Math.min(y, q.bottom));
      over = Math.hypot(nx - x, ny - y) < r;
    }
  }
  if (ro.classList.contains('over-disc') !== over) ro.classList.toggle('over-disc', over);
}
/** Is the followed object outside the window? The chip then says so. */
function chipState() {
  readoutClear();
  if (chip.hidden) return;
  const frame = getFrame(), ref = state.trackRef, h = ref && refHorApparent(ref, frame, getBodies(frame)), p = [0, 0];
  const b = ref && ref.kind === 'body' ? getBodies(frame).byId[ref.id] : null;
  const away = !!h && !isAnimating() && !(projectHor(h, p) && onScreen(p, b ? b.angRadius * cam.pxPerDeg : 0));
  if (chip.classList.contains('away') === away) return;
  chip.classList.toggle('away', away);
  chip.querySelector('.tc-off').textContent = away ? ' is off screen: click to bring it back' : '';
}
function measure(atOnce) {
  if (canvas && chip) strip();
  if (!canvas || !canvas.clientWidth) return;
  if (document.documentElement.classList.contains('kb')) return;      // the keyboard is up: the sky waits where it is
  // the sky reaches under the notch and the home indicator; the bars do not
  const c = canvas.getBoundingClientRect(), s = document.body.getBoundingClientRect(), top = 52 + Math.max(0, s.top - c.top);
  const low = document.documentElement.classList.contains('timestrip'), bar = low ? 0 : document.querySelector('.bottombar').offsetHeight + Math.max(0, c.bottom - s.bottom), free = freeSky(canvas.clientWidth, canvas.clientHeight, panels(), top, bar);
  // beside a tall panel the view moves sideways only: the bars have never counted
  const x = free ? (free.l + free.r) / 2 - canvas.clientWidth / 2 : 0, banded = free && (free.t > top || free.b < canvas.clientHeight - bar);
  const y = banded ? (free.t + free.b) / 2 - canvas.clientHeight / 2 : 0;
  const key = Math.round(x) + ',' + Math.round(y);
  if (key !== lastKey) { lastKey = key; aimCentre(Math.round(x), Math.round(y), atOnce); }
  uncover(free);
  stack();
}
/** The object just selected by hand lies under a panel: move the view so that it does not. (What is followed is not moved.) */
function uncover(free) {
  const key = refKey(state.selected);
  if (key === seen || Math.hypot(cam.ox, cam.oy) === 0 && lastKey !== '0,0') return;
  seen = key;
  if (!state.selected || state.tracking || eff.pointing || !free || isAnimating() || (window.innerWidth > 900 && window.innerHeight > 600)) return;
  const frame = getFrame(), h = refHorApparent(state.selected, frame, getBodies(frame)), p = [0, 0];
  update(frame);
  const [ax, ay] = lastKey.split(',').map(Number), ddx = cam.w / 2 + ax - cam.cx, ddy = cam.h / 2 + ay - cam.cy;      // where the sky is sliding to
  if (h && h[2] < 0 && eff.ground) return;      // below the horizon there is nothing to bring out: the view stays on the place where the object will rise
  if (!h || !projectHor(h, p)) return;
  const m = 34, X = p[0] + ddx, Y = p[1] + ddy, nx = Math.min(free.r - m, Math.max(free.l + m, X)), ny = Math.min(free.b - m, Math.max(free.t + m, Y));
  if (Math.hypot(nx - X, ny - Y) > 1) flyTo(unproject(cam.cx - (nx - X), cam.cy - (ny - Y)), { dur: 320 });
}
/** Places for the chip and, on a phone, for what hangs from the top bar: notice, angle tool, read-out, chip, one below the other. */
function stack() {
  const set = (k, v) => { if (document.documentElement.style.getPropertyValue(k) !== v) document.documentElement.style.setProperty(k, v); };
  const ro = document.getElementById('readout'), note = document.querySelector('.steady-note'), mp = document.getElementById('measurePanel');
  set('--ro-h', (shown(ro) ? ro.offsetHeight : 0) + 'px');
  set('--ro-w', (shown(ro) ? ro.offsetWidth : 0) + 'px');
  set('--chip-w', (shown(chip) ? chip.offsetWidth : 0) + 'px');
  const task = document.querySelector('.tasktext'), th = shown(task) ? task.offsetHeight + 6 : 0; set('--task-h', th + 'px');
  let y = 56 + th;
  const pb = document.querySelector('.ptbar'); if (shown(pb)) y += pb.offsetHeight + 6;
  set('--sn-top', y + 'px'); if (shown(note)) y += note.offsetHeight + 6;
  set('--mpt', y + 'px'); if (shown(mp)) y += mp.offsetHeight + 6;
  set('--ro-top', y + 'px');
  // where the free sky ends below (a phone: a notice stands there, not on what is being measured)
  const low = ['.infopanel', '.labsdock', '#timePop', '.bottombar'].map((q) => document.querySelector(q)).filter((x) => shown(x) && (!x.matches('.labsdock') || x.querySelector('.lcard:not([hidden])'))).map((x) => x.getBoundingClientRect().top);
  if (low.length) set('--free-b', Math.max(0, Math.round(document.body.getBoundingClientRect().bottom - Math.min(...low))) + 'px');
}

export function initLayout(el) {
  canvas = el;
  chip = document.createElement('div'); chip.className = 'trackchip'; chip.hidden = true; chip.setAttribute('role', 'status');
  chip.innerHTML = '<button type="button" class="tc-go"><span class="tc-w">Tracking </span><b></b><span class="tc-off"></span></button><button type="button" class="tc-x" aria-label="Stop tracking">&times;</button>';
  document.body.appendChild(chip); chipName = chip.querySelector('b');
  chip.querySelector('.tc-go').addEventListener('click', () => { const ref = state.trackRef; if (ref) { select(ref); centerOn(ref); } });
  chip.querySelector('.tc-x').addEventListener('click', stopTracking);
  const sync = () => {
    chip.hidden = !(state.tracking && state.trackRef);
    if (chip.hidden) return;
    const nm = refName(state.trackRef); chipName.textContent = nm;
    chip.querySelector('.tc-go').title = `Bring ${nm} back to the middle`; chip.querySelector('.tc-x').title = `Stop tracking ${nm} (T)`;
  };
  on('selection', sync); sync();
  on('selection', () => setTimeout(() => measure(), 0)); on('measure', () => setTimeout(() => measure(), 0));
  for (const ev of ['labs-cards']) document.addEventListener(ev, () => setTimeout(() => measure(), 0));
  document.addEventListener('app-notice', strip);
  window.addEventListener('resize', () => setTimeout(() => measure(true), 0));
  setInterval(() => measure(), 200);
  // "is off screen" is judged against the picture just drawn: a timer could judge a camera that has not yet turned to what a lab or a jump
  // put in the middle (it said "off screen" with the Moon filling the view)
  let nFrame = 0; on('frame', () => { if (chip && ++nFrame % 6 === 0) chipState(); });
  measure(true);
}
