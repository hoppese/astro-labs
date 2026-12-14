// guide/book/ix/exoplanets.js: the interactive figure of the chapter 'Other solar systems'
// (tools/guide/book/exoplanets.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, chart, poly, sig } from './kit.js';

// ------------------------------------------------------------------ exoplanets-transit
// A Sun-like star (109 Earth radii) and a planet you drag across its face, its size on a slider (in Earth radii). Beside it,
// the light curve: the star's brightness against the planet's position. The dip is the fraction of the star's disc covered
// (exact overlap of two circles; the star's darker edge, limb darkening, is left out, and the note says so). Planet and star
// are to one scale. No real system is named.
const RS = 109, SX = 165, SY = 160, SR = 110, LIM = 1.6;            // the star: Earth radii; center and radius in the drawing
const C = { x0: 400, x1: 738, y0: 250, y1: 56 };                       // the chart's frame

/** Fraction of a unit disc (the star) covered by a disc of radius r whose center is d from the star's center. */
function covered(r, d) {
  d = Math.abs(d);
  if (d >= 1 + r) return 0;
  if (d <= 1 - r) return r * r;
  const a = Math.acos((d * d + 1 - r * r) / (2 * d)), b = Math.acos((d * d + r * r - 1) / (2 * d * r));
  return (a + r * r * b - 0.5 * Math.sqrt(Math.max(0, (-d + 1 + r) * (d + 1 - r) * (d - 1 + r) * (d + 1 + r)))) / Math.PI;
}

define('exoplanets-transit', {
  title: 'A transit: drag the planet across its star and change its size; the light curve shows the dip', w: 760, h: 320,
  panes: [[0, 0, 340, 320], [340, 0, 420, 320]], stackBelow: 600,
  state: { rp: 11, x: -0.35 },
  sliders: [{ key: 'rp', label: 'The planet’s radius', min: 1, max: 22, step: 0.5, fmt: (v) => `${v.toFixed(1)} Earth radii` }],
  drag(h, p, s) { s.x = +clamp((p.x - SX) / SR, -LIM, LIM).toFixed(3); },
  key(h, d, s) { s.x = +clamp(s.x + d * 0.04, -LIM, LIM).toFixed(3); },
  render(s) {
    const k = kk(s), r = s.rp / RS, px = SX + s.x * SR, pr = Math.max(1, r * SR);
    let o = '';
    // the star and the planet
    o += k.sun(SX, SY, SR, { glow: false });
    o += handle('planet', 'the planet: left and right arrow keys move it across the star',
      `<circle cx="${f(px)}" cy="${SY}" r="${f(pr)}" fill="#0d1118" stroke="#5c6a7a" stroke-width="1"/>` + grab(px, SY, Math.max(20, pr + 6)));
    o += k.label(px, SY - pr - 12, 'planet', { size: 'sm', anchor: 'middle' });
    o += k.label(SX, 28, 'a star like the Sun', { size: 'md', anchor: 'middle' });
    o += k.label(SX, 300, 'star and planet to one scale', { size: 'sm', anchor: 'middle' });
    // the light curve
    const ch = chart(k, { ...C, x: [-LIM, LIM], y: [95, 100.6], yt: [95, 96, 97, 98, 99, 100], grid: true,
      xtitle: 'time: the planet’s position →', ytitle: 'brightness (% of normal)', ytx: 30 });
    o += ch.s;
    const pts = [];
    for (let i = 0; i <= 160; i++) { const x = -LIM + 2 * LIM * i / 160; pts.push([ch.X(x), ch.Y(Math.max(95, 100 * (1 - covered(r, x))))]); }
    o += `<path d="${poly(pts)}" fill="none" stroke="#2f6db5" style="stroke:var(--ix-a,#2f6db5)" stroke-width="2.4" stroke-linejoin="round"/>`;
    const b = 100 * (1 - covered(r, s.x)), by = ch.Y(Math.max(95, b));
    o += k.ray(ch.X(s.x), C.y1 + 4, ch.X(s.x), C.y0, 'guide');
    o += `<circle cx="${f(ch.X(s.x))}" cy="${f(by)}" r="5.5" fill="#d2691e" style="fill:var(--f-key,#d2691e)" stroke="#fff" stroke-width="1.2"/>`;
    const depth = 100 * r * r;
    if (depth > 0.35) {                                  // the depth, as a bracket at the right
      const yb = ch.Y(100 - Math.min(depth, 5));
      o += k.bracket(C.x1 - 8, ch.Y(100), C.x1 - 8, yb, { off: 10, label: '', kind: 'key' });
      o += k.label(C.x1 - 30, (ch.Y(100) + yb) / 2 + 5, 'dip', { size: 'sm', anchor: 'end', color: 'key' });
    } else o += k.label((C.x0 + C.x1) / 2, ch.Y(97.5), 'the dip is too small to see at this scale', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const r = s.rp / RS, depth = 100 * r * r, now = 100 * covered(r, s.x);
    const jup = Math.abs(s.rp - 11) < 0.3 ? ' (about Jupiter’s)' : Math.abs(s.rp - 1) < 0.3 ? ' (the Earth’s)' : '';
    return `<p>Planet <b>${s.rp.toFixed(1)} Earth radii</b>${jup} · star <b>109 Earth radii</b> · now blocking <b>${sig(now, 2)}%</b> of the light</p>` +
      `<p class="ix-eq">depth of the dip = (${frac('planet’s radius', 'star’s radius')})<sup>2</sup></p>` +
      `<p class="ix-eq">= (${frac(s.rp.toFixed(1), '109')})<sup>2</sup> = <b>${sig(depth, 2)}%</b></p>`;
  },
});
