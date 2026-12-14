// guide/book/ix/sun.js: the interactive figures of the chapter 'The Sun' (tools/guide/book/sun.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, seeded, num } from './kit.js';

// ------------------------------------------------------------------ sun-random-walk
// Light in the radiative zone: every few millimetres it is absorbed and sent off again in a random direction. After N such
// steps it is, on average, only about √N steps from where it began. The walk is the same every time (seeded).
const C = [380, 186], L = 4.4, MAX = 1600;
const PTS = (() => { const r = seeded(11), p = [C.slice()]; for (let i = 0; i < MAX; i++) { const a = r() * 2 * Math.PI, q = p[i]; p.push([q[0] + L * Math.cos(a), q[1] + L * Math.sin(a)]); } return p; })();

define('sun-random-walk', {
  title: 'A random walk: why light takes so long to get out of the Sun', w: 760, h: 372,
  state: { n: 400 },
  sliders: [{ key: 'n', label: 'Steps taken', min: 0, max: MAX, step: 50, fmt: (v) => num(v) }],
  play: { key: 'n', rate: 260, max: MAX },
  render(s) {
    const k = kk(s), n = Math.round(s.n), P = PTS.slice(0, n + 1), E = P[P.length - 1], R = Math.sqrt(n) * L;
    let o = '';
    if (n) o += `<circle cx="${C[0]}" cy="${C[1]}" r="${f(R)}" fill="none" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="1.8" stroke-dasharray="5 4"/>`;
    if (n > 1) o += `<path d="M${P.map((q) => `${f(q[0])},${f(q[1])}`).join('L')}" fill="none" stroke="#c98a12" style="stroke:var(--f-ray-u,#c98a12)" stroke-width="1.2" stroke-opacity="0.85" stroke-linejoin="round"/>`;
    o += `<circle cx="${C[0]}" cy="${C[1]}" r="4" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>` + k.label(C[0] - 8, C[1] + 18, 'start', { size: 'sm', anchor: 'end' });
    if (n) o += `<circle cx="${f(E[0])}" cy="${f(E[1])}" r="5" fill="#f4c64e" stroke="#8a5a10" stroke-width="1.2"/>`;
    if (n >= 100) o += k.label(C[0] + R * 0.72 + 6, C[1] - R * 0.72 - 6, 'about √N steps out', { size: 'sm', color: 'key' });
    o += k.ray(620, 30, 620 + L * 10, 30, 'line', { head: 'none', width: 2 }) + k.label(620 + L * 10 + 8, 35, '10 steps', { size: 'sm' });
    o += k.label(10, 364, 'a cartoon: deep in the Sun each step is far less than a centimeter', { size: 'sm' });
    return o;
  },
  readout(s) {
    const n = Math.round(s.n), P = PTS[n], d = Math.hypot(P[0] - C[0], P[1] - C[1]) / L;
    if (!n) return '<p>Press Run, or slide the steps. The light starts at the dot and, after every step, sets off in a random direction.</p>';
    return `<p>After <b>${num(n)} steps</b> this light is <b>${num(d, 0)} steps</b> from where it started. On average a random walk of N steps gets about √N = ${num(Math.sqrt(n), 0)} steps away.</p>` +
      '<p>To get out through the Sun’s radiative zone, light needs something like 10<sup>21</sup> steps or more: many thousands of years.</p>';
  },
});
