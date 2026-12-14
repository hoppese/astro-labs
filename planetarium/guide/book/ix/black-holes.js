// guide/book/ix/black-holes.js: the interactive figures of the chapter 'Black holes and gravitational waves'
// (tools/guide/book/black-holes.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, chart, f, sig, num } from './kit.js';

// ------------------------------------------------------------------ black-holes-squeeze
// Squeeze the Sun: its mass stays the same while its radius shrinks. Escape speed from the surface, v = √(2GM/R), rises as one
// over the square root of the radius. Both axes are logarithmic. When the radius reaches about 3 km, the escape speed reaches
// the speed of light: the Sun would be a black hole. Standard values only (the Sun's mass and radius, c).
const RSUN = 696000, VSUN = 617.7, C = 299792, RS = 2.95;     // km, km/s, km/s, km
const v = (R) => VSUN * Math.sqrt(RSUN / R);
const r2 = (x) => { const p = 10 ** (Math.floor(Math.log10(x)) - 1); return num(Math.round(x / p) * p, p < 1 ? 1 : 0); };   // 2 significant figures, commas
const LS = Math.log10(RSUN), rad = (s) => RSUN / 10 ** s.q;
const MARKS = [[RSUN, 'the Sun today'], [6400, 'the size of the Earth'], [10, 'a city: 10 km'], [RS, 'about 3 km: light cannot escape']];

define('black-holes-squeeze', {
  title: 'Squeeze the Sun: as its radius shrinks, the escape speed from its surface rises until it reaches the speed of light', w: 600, h: 340,
  state: { q: 0 },
  sliders: [{ key: 'q', label: 'Squeeze the Sun (same mass): its radius', min: 0, max: 5.6, step: 0.05, fmt: (q) => `${r2(RSUN / 10 ** q)} km` }],
  render(s) {
    const k = kk(s), R = rad(s), inside = R < RS;
    const c = chart(k, { x0: 80, x1: 570, y0: 270, y1: 44, x: [1e6, 1], y: [100, 1e6], xlog: true, ylog: true,
      xt: [[1e6, '1 million'], [1e4, '10,000'], [100, '100'], [1, '1']], yt: [[100, '100'], [1e3, '1,000'], [1e4, '10,000'], [1e5, '100,000'], [1e6, '1 million']],
      xtitle: 'radius (km), squeezed smaller to the right', ytitle: 'escape speed (km/s)', ytx: 70, grid: true });
    let o = c.s;
    // the speed of light
    o += `<line x1="80" x2="570" y1="${f(c.Y(C))}" y2="${f(c.Y(C))}" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="1.6" stroke-dasharray="6 4"/>`;
    o += k.label(90, c.Y(C) - 8, 'the speed of light', { size: 'md', color: 'key' });
    // the curve, up to the horizon
    let d = '';
    for (let i = 0; i <= 120; i++) { const lr = 5.85 - i * (5.85 - Math.log10(RS)) / 120; d += (i ? 'L' : 'M') + `${f(c.X(10 ** lr))},${f(c.Y(v(10 ** lr)))}`; }
    o += `<path d="${d}" fill="none" stroke="#2f6db5" style="stroke:var(--ix-a,#2f6db5)" stroke-width="2.4"/>`;
    for (const [r, t] of MARKS) {
      const X = c.X(r), Y = c.Y(Math.min(v(r), C));
      o += `<circle cx="${f(X)}" cy="${f(Y)}" r="3" fill="#2f6db5" style="fill:var(--ix-a,#2f6db5)"/>`;
      o += r === RS ? k.label(X - 8, Y - 12, t, { size: 'sm', anchor: 'end' }) : k.label(X + 8, Y + 18, t, { size: 'sm' });
    }
    // the squeezed Sun, on the curve
    const X = c.X(Math.max(R, 1)), Y = c.Y(Math.min(v(Math.max(R, RS)), C));
    o += inside ? `<circle cx="${f(X)}" cy="${f(Y)}" r="8" fill="#050608" stroke="#f0b35a" stroke-width="1.6"/>` : k.sun(X, Y, 8);
    return o;
  },
  readout(s) {
    const R = rad(s);
    if (R < RS) return `<p>Radius <b>${r2(R)} km</b>: smaller than about 3 km. The escape speed would be more than the speed of light, so nothing, not even light, gets out. The Sun would be a <b>black hole</b>.</p>`;
    const V = v(R);
    return `<p>Radius <b>${r2(R)} km</b>, the same mass: escape speed <b>${r2(V)} km/s</b>, which is ${sig(100 * V / C, 2)}% of the speed of light.</p>` +
      '<p>Squeezed to a tenth of the radius, the escape speed goes up about 3.2 times (√10).</p>';
  },
});
