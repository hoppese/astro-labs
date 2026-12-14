// guide/book/ix/milky-way.js: the interactive figures of the chapter 'The Milky Way and other galaxies'
// (tools/guide/book/milky-way.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, chart, f, sig } from './kit.js';

// ------------------------------------------------------------------ milky-way-rotation
// A rotation curve in made-up units (not the Milky Way's numbers, which the radio lab measures). The visible galaxy is a bright
// middle that fades outward (enclosed mass M r² / (r + a)²). A slider adds an unseen halo whose enclosed mass grows nearly in step
// with r (M_h(r) ∝ r − c·atan(r / c)). Orbital speed v = √(G M(r) / r). The "observed" points are a fixed, nearly flat curve,
// like those measured for real spiral galaxies; the reader slides the halo until the model goes through them.
const A = 1.2, CORE = 1.5, R1 = 12, EDGE = 5;                  // bright-middle scale, halo core, plot range, edge of the bright disk
const vis = (r) => r * r / ((r + A) * (r + A));                // visible mass inside r (total 1)
const haloShape = (r) => r - CORE * Math.atan(r / CORE);
const HN = haloShape(R1);                                       // normalise: the slider's value is the halo mass inside the plot
const mass = (r, h) => vis(r) + h * haloShape(r) / HN;
const speed = (r, h) => Math.sqrt(mass(r, h) / r);
const OBS = [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5].map((r, i) => [r, speed(r, 4.5) * (1 + 0.035 * Math.sin(i * 2.3))]);
const VMAX = 0.9;

define('milky-way-rotation', {
  title: 'A galaxy’s rotation curve: add unseen mass in a halo until the curve matches the observed speeds', w: 600, h: 330,
  state: { h: 0 },
  sliders: [{ key: 'h', label: 'Unseen mass in a halo, compared with the visible mass', min: 0, max: 8, step: 0.25, fmt: (v) => v ? `${v} times` : 'none' }],
  render(s) {
    const k = kk(s);
    const c = chart(k, { x0: 70, x1: 580, y0: 270, y1: 40, x: [0, R1], y: [0, VMAX], xt: [[0, 'center'], [EDGE, 'edge of the bright disk'], [2 * EDGE, 'twice as far']], yt: [],
      xtitle: 'distance from the galaxy’s center', ytitle: 'orbital speed', ytx: 60 });
    let o = c.s;
    // the bright disk, faded under the plot
    o += `<rect x="70" y="40" width="${f(c.X(EDGE) - 70)}" height="230" fill="#f4c64e" fill-opacity="0.09"/>`;
    const line = (g, col, w, dash) => { let d = ''; for (let i = 1; i <= 120; i++) { const r = 0.1 + i * (R1 - 0.1) / 120; d += (i > 1 ? 'L' : 'M') + `${f(c.X(r))},${f(c.Y(Math.min(g(r), VMAX)))}`; } return `<path d="${d}" fill="none" stroke="${col[0]}" style="stroke:${col[1]}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`; };
    const BLUE = ['#2f6db5', 'var(--ix-a,#2f6db5)'], ORANGE = ['#d2691e', 'var(--f-key,#d2691e)'], GREY = ['#66717d', 'var(--f-muted,#66717d)'];
    o += line((r) => speed(r, 0), GREY, 1.8, '6 4');
    if (s.h > 0) o += line((r) => speed(r, s.h), BLUE, 2.6);
    for (const [r, v] of OBS) o += `<circle cx="${f(c.X(r))}" cy="${f(c.Y(v))}" r="4.2" fill="#d2691e" style="fill:var(--f-key,#d2691e)" stroke="#fffdf8" stroke-width="1.2"/>`;
    o += k.label(c.X(9.2), c.Y(speed(9.2, 0)) + 22, 'visible mass only', { size: 'sm', anchor: 'middle' });
    o += k.label(c.X(R1) - 4, c.Y(OBS[OBS.length - 1][1]) - 30, 'observed', { size: 'md', anchor: 'end', color: 'key' });
    if (s.h > 0) { const v = Math.min(speed(6.5, s.h), VMAX), below = v > speed(6.5, 4.5) - 0.08; o += k.label(c.X(6.5), c.Y(v) + (below ? 28 : -14), 'with the halo', { size: 'md', anchor: 'middle', color: BLUE[0] }); }
    return o;
  },
  readout(s) {
    const r = speed(2 * EDGE, s.h) / speed(EDGE, s.h);
    const fit = Math.abs(s.h - 4.5) <= 0.5 ? ' The model now goes through the observed points.' : '';
    return `<p>Halo: <b>${s.h ? `${s.h} times the visible mass` : 'none'}</b>. A star twice as far out as the edge of the bright disk moves at <b>${sig(100 * r, 2)}%</b> of the speed of a star at the edge.${fit}</p>` +
      `<p>With no halo, speeds fall off far out, like the planets’ round the Sun. The observed speeds stay nearly flat.</p>`;
  },
});
