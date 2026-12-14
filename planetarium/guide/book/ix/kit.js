// guide/book/ix/kit.js: the shared helper for the book's interactive figures. SHARED AND FROZEN: chapter writers import it,
// they never edit it (nor guide.js, bodies.js, guide.css or book_build.py). The standard is tools/guide/book/BOOK.md.
//
// Each chapter's interactives live in that chapter's own module, guide/book/ix/<chapter id>.js, which the build loads on that
// chapter only (with a version on its URL, so an edit is never hidden by a cache). A module looks like this:
//
//   import { define, kk, handle, grab, f, clamp, frac, angleArc, fmtAngle } from './kit.js';
//   define('star-distances-parallax', {          // the name: '<chapter id>-<what>', the same as data-ix in the chapter
//     title: 'Parallax: ...', w: 760, h: 330,    // the aria label; the drawing's size in SVG units (760 = the text width)
//     state: { d: 5, b: 1 },                     // the starting state (a sensible one: the figure reads at a glance)
//     sliders: [{ key: 'b', label: 'Baseline (au)', min: 0.5, max: 2.5, step: 0.1, fmt: (v) => `${v} au` }],
//     drag(name, p, s) { ... },                  // a handle named name dragged to p = { x, y } (drawing units)
//     key(name, d, s) { ... },                   // arrow keys on a focused handle: d = ±1, ±10 with Shift
//     render(s) { const k = kk(s); return k.star(...) + handle('star', 'the star: arrow keys move it', ... + grab(x, y, 20)); },
//     readout(s) { return `<p>...</p>`; },       // the live read-out under the drawing (HTML; frac(a, b) for a fraction)
//   });
//
// The frame (guide.js mount) gives every interactive the same behaviour: the drawing is one SVG drawn with the figure kit
// (bodies.js; tools/guide/FIGURES.md), handles drag with mouse, pen or touch (pointer capture, touch-action: none on the
// handle only, so the page still scrolls), Tab focuses a handle and the arrow keys move it, sliders carry their label and
// value on one line, the read-out is announced politely to screen readers, and a Run button (spec.play) is left out when the
// reader asks for reduced motion. This file adds what the book's figures share beyond that:
//   - hold-to-repeat steppers (− and +) on every slider (one click = one step; held, it keeps going; Enter/Space too).
//     A slider opts out with steppers: false.
//   - angleArc(): an angle arc at a vertex between two points, in the kit's style, labelled.
//   - fmtAngle(), sig(): angles in °, ′ or ″ with sensible rounding; numbers to n significant figures with commas.
//   - css(), onTheme(): the page's theme colours, for the rare figure that cannot use the kit's var() colours.
//   - REDUCE: true when the reader asks for reduced motion (no automatic animation then).
//   - seeded(): the same "random" numbers every time (star fields, random walks).
// More (spec.buttons, spec.toggles, spec.play, spec.panes for stacking on a phone): see the comments in guide/guide.js.
import { W, mount, NS, D2R, R2D, f, clamp, frac, handle, kk, at, dirTo, skybox, starfield, grab, npTag, poly, legend, chart } from '../../guide.js';
import { num, starColour } from '../../bodies.js';

export { W, NS, D2R, R2D, f, clamp, frac, handle, kk, at, dirTo, skybox, starfield, grab, npTag, poly, legend, chart, num, starColour };

export const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Register an interactive figure and mount it wherever the page has <figure class="ix" data-ix="name">. */
export function define(name, spec) {
  if (W[name] && W[name] !== spec) console.warn(`book: the interactive "${name}" is defined twice`);
  W[name] = spec;
  for (const fig of document.querySelectorAll(`figure.ix[data-ix="${CSS.escape(name)}"]`)) {
    if (fig.querySelector('.ix-body')) continue;            // already mounted
    mount(fig);
    steppers(fig, spec);
  }
  return spec;
}

// ---------------------------------------------------------------- steppers: − and + beside each slider, repeating while held
function steppers(fig, spec) {
  if (spec.steppers === false) return;
  const labs = fig.querySelectorAll('.ix-slider');
  (spec.sliders || []).forEach((sl, i) => {
    const lab = labs[i]; if (!lab || sl.steppers === false) return;
    const inp = lab.querySelector('input[type=range]'); if (!inp) return;
    lab.htmlFor = inp.id;                                   // the label names the slider, not the buttons inside it
    lab.classList.add('ix-stepped');
    const name = lab.querySelector('.ix-lab').textContent.trim();
    const mk = (dir) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ix-step ix-step-' + (dir < 0 ? 'dn' : 'up');
      b.textContent = dir < 0 ? '−' : '+'; b.setAttribute('aria-label', `${dir < 0 ? 'Less' : 'More'}: ${name}`);
      hold(b, inp, dir); return b;
    };
    inp.before(mk(-1)); inp.after(mk(1));
  });
}
function hold(btn, inp, dir) {
  const dec = ((inp.step.split('.')[1]) || '').length;
  const step = () => {
    const st = +inp.step || 1, v = clamp(+(Math.round((+inp.value + dir * st) / st) * st).toFixed(dec), +inp.min, +inp.max);
    if (v === +inp.value) return false;
    inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); return true;
  };
  let t = 0, n = 0;
  const stop = () => { clearTimeout(t); t = 0; };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); stop();
    try { btn.setPointerCapture(e.pointerId); } catch (_) {}
    if (!step()) return;
    n = 0;
    const again = () => { if (!step()) return stop(); n++; t = setTimeout(again, n > 12 ? 35 : 75); };
    t = setTimeout(again, 420);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, stop);
  btn.addEventListener('click', (e) => { if (e.detail === 0) step(); });      // the keyboard (Enter, Space; repeats while held)
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------------------------------------------------------------- drawing helpers
/** An angle arc at vertex V, from the direction of point A to the direction of point B (the smaller angle), radius r.
 *  o: the kit's arc options: label (text, e.g. 'p'), kind ('key' for the angle the text is about, orange; 'line'), lr
 *  (label radius), size, italic. */
export function angleArc(k, V, A, B, r, o = {}) {
  let a0 = dirTo(V, A), a1 = dirTo(V, B);
  let d = ((a1 - a0) % 360 + 540) % 360 - 180;               // -180..180: the short way round
  return k.arc(V[0], V[1], r, a0, a0 + d, Object.assign({ kind: 'key', italic: true }, o));
}

/** An angle given in degrees, written in the unit that suits it: 12.3°, 14′, 0.25″ (n significant figures, 2 by default). */
export function fmtAngle(deg, n = 2) {
  const a = Math.abs(deg);
  if (a >= 1) return sig(deg, n + (a >= 10 ? 1 : 0)) + '°';
  if (a * 60 >= 1) return sig(deg * 60, n) + '′';
  return sig(deg * 3600, n) + '″';
}

/** x to n significant figures, with thousands commas and a real minus sign; never "1e-7". */
export function sig(x, n = 2) {
  if (!isFinite(x)) return '–';
  if (x === 0) return '0';
  const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(x))));
  return num(+x.toFixed(Math.min(d, 12)), Math.min(d, 12));
}

/** The page's value of a CSS custom property (theme colours: '--f-ink', '--accent', '--paper' ...). */
export function css(name, fallback = '') {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** Call cb() whenever the theme changes (the computer's light/dark setting, or data-theme on <html>). */
export function onTheme(cb) {
  if (typeof matchMedia === 'function') matchMedia('(prefers-color-scheme: dark)').addEventListener('change', cb);
  new MutationObserver(cb).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

/** A seeded random generator: the same numbers every time for the same seed (0 ≤ value < 1). */
export function seeded(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
