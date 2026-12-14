// guide/book/ix/seasons.js: the interactive figures of the chapter 'Seasons and the year' (tools/guide/book/seasons.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, at, sig } from './kit.js';

// ------------------------------------------------------------------ seasons-beam
// One idea: the same beam of sunlight, from a Sun lower in the sky, spreads over more ground, so each square meter gets less.
// A fixed bundle of parallel rays (its width across the beam never changes) lands on flat ground; you set the Sun's altitude
// by dragging the Sun round its arc or with the slider. The patch it lights is the beam's width divided by sin(altitude).
// No real place, date or tilt appears, so nothing here is a lab's answer.
const G = [250, 262], ARC = 210, BEAM = 70;          // the middle of the lit patch on the ground; the Sun's arc; the beam's width
define('seasons-beam', {
  title: 'The same sunlight at a high and a low Sun: drag the Sun', w: 500, h: 300,
  state: { alt: 60 },
  sliders: [{ key: 'alt', label: 'The Sun’s altitude', min: 15, max: 90, step: 1, fmt: (v) => `${v}°` }],
  drag(h, p, s) { s.alt = Math.round(clamp(Math.atan2(-(p.y - G[1]), G[0] - p.x) * 180 / Math.PI, 15, 90)); },
  key(h, d, s) { s.alt = clamp(s.alt + d, 15, 90); },
  render(s) {
    const k = kk(s), a = s.alt, S = at(G[0], G[1], ARC, 180 - a);       // the Sun up and to the left
    const u = at(0, 0, 1, -a), n = [-u[1], u[0]];                       // the light's direction (down to the right), across the beam
    const half = BEAM / 2 / Math.sin(a * Math.PI / 180);                // half the patch's width on the ground
    let o = '';
    // the ground and the lit patch
    o += `<rect x="0" y="${G[1]}" width="500" height="${300 - G[1]}" fill="#4a5a40" fill-opacity="0.35"/>`;
    o += `<line x1="0" y1="${G[1]}" x2="500" y2="${G[1]}" stroke="#4a5a40" stroke-width="2"/>`;
    const x0 = G[0] - half, x1 = G[0] + half;
    o += `<rect x="${f(Math.max(0, x0))}" y="${G[1] - 1}" width="${f(Math.min(500, x1) - Math.max(0, x0))}" height="8" fill="#f2c46d" stroke="#c98a12" stroke-width="1"/>`;
    // the Sun's arc, faint, and the beam: five parallel rays from near the Sun to the ground
    o += `<path d="M${G[0] - ARC},${G[1]} A${ARC},${ARC} 0 0,1 ${G[0]},${G[1] - ARC}" fill="none" stroke="#8a94a3" stroke-width="1" stroke-dasharray="3 5"/>`;
    for (let i = -2; i <= 2; i++) {
      const off = i * BEAM / 4;
      const st = [S[0] + n[0] * off + u[0] * 28, S[1] + n[1] * off + u[1] * 28];
      // start each ray on the line through the Sun across the beam, end it on the ground
      const t = (G[1] - st[1]) / u[1];
      o += k.ray(...st, st[0] + u[0] * t, G[1], 'light');
    }
    o += handle('sun', 'the Sun: arrow keys raise or lower it', k.sun(...S, 16) + grab(...S, 24));
    o += k.arc(...G, 46, 180, 180 - a, { kind: 'key', label: 'altitude', lr: 66, size: 'sm', italic: false });
    o += k.label(G[0], G[1] + 30, `lit patch: ${sig(2 * half / BEAM, 2)} × the beam’s width`, { size: 'md', anchor: 'middle' });
    o += k.label(490, 20, 'side view · not to scale', { size: 'sm', anchor: 'end' });
    return o;
  },
  readout(s) {
    const sn = Math.sin(s.alt * Math.PI / 180);
    return `<p>Sun <b>${s.alt}°</b> above the horizon. The same beam lights <b>${sig(1 / sn, 2)} times</b> the ground it would light with the Sun straight overhead, ` +
      `so each square meter gets <b>${Math.round(sn * 100)}%</b> as much sunlight.</p>`;
  },
});
