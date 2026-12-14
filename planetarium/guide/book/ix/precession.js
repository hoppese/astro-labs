// guide/book/ix/precession.js: the interactive figures of the chapter 'The wandering pole' (tools/guide/book/precession.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, skybox, starfield } from './kit.js';

// ------------------------------------------------------------------ precession-pole-circle
// A sketch of the northern sky round the ecliptic pole (in Draco), looking up. Each star is placed by its ecliptic longitude and
// its angle from the ecliptic pole (rounded, from standard catalogues); the celestial pole's circle has the radius of the axis's
// tilt. Drag the pole round the circle: the read-out gives the time from now to the nearest 500 years, from the period of about
// 26,000 years (a textbook value, not the precession lab's measured rate), and the nearest bright star in the sketch.
const C = [250, 205], SC = 6.0, TILT = 23.4, PERIOD = 26000;
const STARS = [['Polaris', 88.6, 23.9, 6000], ['Thuban', 157.5, 23.6, 10000], ['Vega', 285.3, 28.3, 9600], ['Deneb', 335.3, 30.1, 8500],
  ['Alderamin', 12.8, 21.1, 7700], ['Errai', 60.1, 25.3, 4800], ['Kochab', 133.3, 17.0, 4100]];
const P = (lam, p) => [C[0] + SC * p * Math.cos(lam * Math.PI / 180), C[1] - SC * p * Math.sin(lam * Math.PI / 180)];
const years = (lam) => { let d = ((90 - lam) % 360 + 360) % 360; if (d > 180) d -= 360; return d / 360 * PERIOD; };   // + future, − past
define('precession-pole-circle', {
  title: 'The celestial pole wanders round a circle among the northern stars: drag it', w: 500, h: 410,
  state: { lam: 90 },
  drag(h, q, s) { s.lam = (Math.atan2(-(q.y - C[1]), q.x - C[0]) * 180 / Math.PI + 360) % 360; },
  key(h, d, s) { s.lam = ((s.lam - d * 2) % 360 + 360) % 360; },
  render(s) {
    const k = kk(s);
    let o = skybox(k, 0, 0, 500, 410) + starfield(0, 0, 500, 410, 50, 7);
    o += `<circle cx="${C[0]}" cy="${C[1]}" r="${f(SC * TILT)}" fill="none" stroke="#e8b86a" stroke-opacity="0.8" stroke-width="1.4" stroke-dasharray="5 5"/>`;
    o += `<path d="M${C[0] - 5},${C[1]}h10M${C[0]},${C[1] - 5}v10" stroke="#c9d3df" stroke-width="1.2"/>` + k.label(C[0] + 8, C[1] + 18, 'ecliptic pole', { size: 'sm', color: 'onsky', halo: false });
    for (const [n, l, p, T] of STARS) { const q = P(l, p); o += k.star(...q, 3.2, { temp: T }) + k.label(q[0] + 8, q[1] - 7, n, { size: 'md', color: '#e4ebf3', halo: 'dark' }); }
    const now = P(90, TILT);
    o += `<circle cx="${f(now[0])}" cy="${f(now[1])}" r="10" fill="none" stroke="#e8b86a" stroke-width="1.3" stroke-dasharray="3 3"/>` + k.label(now[0], now[1] + 28, 'today', { size: 'md', anchor: 'middle', color: '#e8b86a', halo: 'dark' });
    const q = P(s.lam, TILT);
    o += handle('pole', 'the celestial pole: arrow keys move it round the circle, forward or back in time', `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="7.5" fill="#f0a640" stroke="#fff" stroke-width="1.6"/>` + grab(...q, 22));
    o += k.label(490, 400, 'looking up · star places sketched · not to scale', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    return o;
  },
  readout(s) {
    const y = years(s.lam), r = Math.round(y / 500) * 500, q = P(s.lam, TILT);
    let best = null, bd = 1e9;
    for (const [n, l, p] of STARS) { const a = P(l, p), d = Math.hypot(a[0] - q[0], a[1] - q[1]); if (d < bd) { bd = d; best = n; } }
    const when = Math.abs(r) < 1 ? 'Today' : r > 0 ? `About ${r.toLocaleString('en-US')} years from now` : `About ${(-r).toLocaleString('en-US')} years ago`;
    return `<p>${when}: the celestial pole is at the gold dot. ${bd < 32 ? `The nearest bright star in the sketch is <b>${best}</b>.` : 'No bright star in the sketch is close to the pole here.'}</p>`;
  },
});
