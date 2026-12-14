// guide/book/ix/universe.js: the interactive figures of the chapter 'The expanding universe' (tools/guide/book/universe.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp } from './kit.js';

// ------------------------------------------------------------------ universe-raisins
// Raisin bread: six raisins (galaxies) in a row of dough that doubles in size in an hour. The top row is the dough at the start,
// the bottom row after the time on the slider. Choose any raisin as home (drag the "you are here" ring, or arrow keys): every
// other raisin moves away from it, and the farther it started, the faster it moves. Made-up units (cm and minutes); no real
// galaxy and no measured Hubble constant. Raisins start 3 cm apart.
const N = 6, X0 = 40, SP = 54, NAMES = 'ABCDEF';
const xOf = (i, a) => X0 + i * SP * a;
const scale = (t) => 1 + t / 60;                                // the dough doubles in 60 minutes

define('universe-raisins', {
  title: 'Raisin bread: the dough rises, and every raisin moves away from every other one; choose which raisin is home', w: 600, h: 250,
  state: { t: 30, home: 1 },
  sliders: [{ key: 't', label: 'Time the dough has been rising', min: 10, max: 60, step: 5, fmt: (v) => `${v} min` }],
  drag(h, p, s) { const a = scale(s.t); s.home = clamp(Math.round((p.x - X0) / (SP * a)), 0, N - 1); },
  key(h, d, s) { s.home = clamp(s.home + Math.sign(d), 0, N - 1); },
  render(s) {
    const k = kk(s), a = scale(s.t), y0 = 62, y1 = 170;
    let o = '';
    o += k.label(10, 22, 'at the start', { size: 'lg' }) + k.label(10, y1 - 42, `after ${s.t} minutes`, { size: 'lg' });
    // the dough
    o += `<rect x="${X0 - 22}" y="${y0 - 16}" width="${f(SP * (N - 1) + 44)}" height="32" rx="16" fill="#e9c98f" fill-opacity="0.35"/>`;
    o += `<rect x="${X0 - 22}" y="${y1 - 16}" width="${f(SP * (N - 1) * a + 44)}" height="32" rx="16" fill="#e9c98f" fill-opacity="0.35"/>`;
    for (let i = 0; i < N; i++) {
      const xa = xOf(i, 1), xb = xOf(i, a);
      for (const [x, y] of [[xa, y0], [xb, y1]]) {
        o += k.galaxy(x, y, 14, { ratio: 0.55, rot: 20 });
        o += k.label(x, y - 20, NAMES[i], { size: 'lg', anchor: 'middle', color: i === s.home ? 'key' : 'ink' });
      }
      if (i !== s.home) {                                       // how far it moved away from home, as an arrow on the lower row
        const dx = (i - s.home) * SP * (a - 1), from = xOf(i, a) - dx;
        if (Math.abs(dx) > 4) { const ya = y1 + 26 + (i % 2) * 9; o += k.ray(from, ya, xOf(i, a), ya, 'key'); }   // staggered, so neighbours' arrows do not join up
      }
    }
    const hx = xOf(s.home, a);
    o += handle('home', 'home: the raisin you stand on; left and right arrow keys choose another',
      `<circle cx="${f(hx)}" cy="${y1}" r="17" fill="none" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="2.2"/>` + grab(hx, y1, 24));
    o += k.label(hx, y1 + 52, 'you are here', { size: 'md', anchor: hx > 520 ? 'end' : 'middle', color: 'key' });
    o += k.label(590, 242, 'orange arrows: how far each raisin moved away from home', { size: 'md', anchor: 'end', color: 'muted' });
    return o;
  },
  readout(s) {
    const a = scale(s.t);
    const rows = [];
    for (let i = 0; i < N; i++) {
      if (i === s.home) continue;
      const d0 = 3 * Math.abs(i - s.home), d1 = d0 * a, v = (d1 - d0) / s.t * 60;
      rows.push(`<tr><td>${NAMES[i]}</td><td>${d0} cm</td><td>${(+d1.toFixed(1))} cm</td><td><b>${(+v.toFixed(1))} cm/h</b></td></tr>`);
    }
    return `<p>Seen from raisin <b>${NAMES[s.home]}</b>: every other raisin moves away, and one twice as far away moves twice as fast.</p>` +
      `<table class="rec"><thead><tr><th>raisin</th><th>start</th><th>now</th><th>speed away</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  },
});
