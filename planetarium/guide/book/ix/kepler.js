// guide/book/ix/kepler.js: the interactive figure of the chapter 'Kepler's laws' (tools/guide/book/kepler.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, sig, D2R, R2D } from './kit.js';

// ------------------------------------------------------------------ kepler-ellipse
// An orbit of any eccentricity (slider, 0 to 0.8) with the Sun at the right-hand focus. Twelve dots mark where the planet is at
// equal steps of time (twelve equal steps of the mean anomaly, solved with Kepler's equation), and the wedges between them, all of
// equal area, are shaded in turn; the planet's own wedge is darker. Drag the planet. A generic planet: no real orbit is shown.
const C = [272, 168], A = 196;
function solveE(M, e) { let E = M; for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; }
const pos = (M, e) => { const E = solveE(M, e), b = A * Math.sqrt(1 - e * e); return [C[0] + A * Math.cos(E), C[1] - b * Math.sin(E)]; };

define('kepler-ellipse', {
  title: 'Kepler’s second law: drag the planet round an orbit and change how oval it is', w: 560, h: 340,
  state: { e: 0.5, M: 20 },
  sliders: [{ key: 'e', label: 'Eccentricity: how oval the orbit is', min: 0, max: 0.8, step: 0.05, fmt: (v) => v.toFixed(2) }],
  drag(h, p, s) {
    const b = A * Math.sqrt(1 - s.e * s.e);
    // the eccentric anomaly from the point's direction seen from the center (scaled to a circle), then the mean anomaly
    const E = Math.atan2(-(p.y - C[1]) / b, (p.x - C[0]) / A);
    s.M = Math.round((((E - s.e * Math.sin(E)) * R2D) % 360 + 360) % 360);
  },
  key(h, d, s) { s.M = (s.M + d * 2 + 360) % 360; },
  render(s) {
    const k = kk(s), e = s.e, b = A * Math.sqrt(1 - e * e), S = [C[0] + A * e, C[1]], N = 12;
    let o = '';
    const cur = Math.floor(((s.M % 360) + 360) % 360 / 30);
    for (let i = 0; i < N; i++) {                                       // the wedges, swept in equal times
      let d = `M${f(S[0])},${f(S[1])}`;
      for (let j = 0; j <= 10; j++) { const q = pos((i * 30 + j * 3) * D2R, e); d += `L${f(q[0])},${f(q[1])}`; }
      const on = i === cur;
      o += `<path d="${d}Z" fill="#d2691e" style="fill:var(--f-key,#d2691e)" fill-opacity="${on ? 0.42 : i % 2 ? 0.07 : 0.16}" stroke="none"/>`;
    }
    o += k.orbit(C[0], C[1], A, { ry: b, arrow: 100 });
    for (let i = 0; i < N; i++) { const q = pos(i * 30 * D2R, e); o += `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="3" fill="#66717d" style="fill:var(--f-muted,#66717d)"/>`; }
    o += k.sun(...S, 12);
    o += k.label(S[0], S[1] + 30, 'Sun', { size: 'md', anchor: 'middle' });
    const P = pos(s.M * D2R, e);
    o += k.ray(...S, ...P, 'line', { head: 'none' });
    o += handle('planet', 'the planet: arrow keys move it along its orbit', `<circle cx="${f(P[0])}" cy="${f(P[1])}" r="8" fill="#5b8fd0" stroke="#fff" stroke-width="1.5"/>` + grab(...P, 24));
    o += k.label(P[0], P[1] + (P[1] > C[1] ? 26 : -14), 'planet', { size: 'md', anchor: 'middle' });
    o += k.label(10, 330, 'dots: the planet’s place at 12 equal steps of time · every wedge has the same area', { size: 'sm' });
    return o;
  },
  readout(s) {
    const e = s.e, E = solveE(s.M * D2R, e), r = 1 - e * Math.cos(E), v = Math.sqrt(2 / r - 1), vmax = Math.sqrt((1 + e) / (1 - e)), vmin = 1 / vmax;
    return (e === 0 ? '<p>A circle: the planet is always the same distance <i>a</i> from the Sun, and moves at a steady speed.</p>' : `<p>Distance from the Sun: <b>${sig(r, 2)} <i>a</i></b> (from ${sig(1 - e, 2)} <i>a</i> at perihelion to ${sig(1 + e, 2)} <i>a</i> at aphelion).</p>` +
      `<p>Speed: <b>${sig(v, 2)} times</b> the speed on a circle of the same size${e > 0 ? `; ${sig(vmax / vmin, 2)} times faster at perihelion than at aphelion` : ''}.</p>`);
  },
});
