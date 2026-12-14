// guide/book/ix/gravity.js: the interactive figure of the chapter 'Newton's gravity and orbits'
// (tools/guide/book/gravity.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, sig } from './kit.js';

// ------------------------------------------------------------------ gravity-ratio
// A planet and a moon. Drag the moon out to 1 to 4 times a starting distance; set the moon's mass to 1 to 4 times its
// starting mass. A bar shows the pull between them, as a ratio of the pull at the starting distance and mass: F = m / d².
// Generic bodies and ratios only: nothing here is a lab's answer.
const X0 = 58, Y = 84, PX = 118, BAR = 214;

define('gravity-ratio', {
  title: 'The law of gravity: drag the moon farther away and change its mass; the bar shows the pull',
  w: 560, h: 262,
  state: { d: 2, m: 1 },
  sliders: [{ key: 'm', label: 'The moon’s mass', min: 1, max: 4, step: 1, fmt: (v) => `${v} × the starting mass` }],
  drag(h, p, s) { const d = clamp((p.x - X0) / PX, 1, 4); s.d = Math.abs(d - Math.round(d)) < 0.12 ? Math.round(d) : +d.toFixed(1); },     // whole numbers are sticky
  key(h, d, s) { s.d = +clamp(s.d + d * 0.1, 1, 4).toFixed(1); },
  render(s) {
    const k = kk(s), x = X0 + s.d * PX, F = s.m / (s.d * s.d), rm = 11 * Math.cbrt(s.m);
    const MU = 'stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1"';
    let o = '';
    // the distance scale
    const ys = Y + 42;
    o += `<path d="M${X0},${ys}H${X0 + 4 * PX}" ${MU}/>`;
    for (let i = 1; i <= 4; i++) {
      const xi = X0 + i * PX;
      o += `<path d="M${xi},${ys - 5}V${ys + 5}" ${MU}/>` + k.label(xi, ys + 22, `${i} ×`, { size: 'md', anchor: 'middle', color: 'muted' });
    }
    o += k.label(X0 - 30, ys + 22, 'distance', { size: 'md', color: 'muted' });
    o += k.ray(X0, Y, x, Y, 'guide');
    o += k.earth(X0, Y, 30, { lat: 20, lon: -40 }) + k.label(X0, Y - 40, 'planet', { size: 'md', anchor: 'middle' });
    o += handle('moon', 'the moon: left and right arrow keys move it farther or nearer', k.moon(x, Y, rm) + grab(x, Y, 28));
    o += k.label(x, Y - rm - 12, 'moon', { size: 'md', anchor: 'middle' });
    // the pull, as a bar on its own scale: the dashed line is the starting pull
    const yb = BAR, bw = Math.max(2, F * PX);
    o += k.label(X0 - 30, yb - 22, 'the pull: ', { size: 'md' }) + k.label(X0 + 38, yb - 22, `${sig(F, 2)} × the starting pull`, { size: 'md', color: 'key' });
    o += `<rect x="${X0}" y="${yb - 11}" width="${f(bw)}" height="22" rx="3" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>`;
    o += `<path d="M${X0},${yb - 16}V${yb + 16}" ${MU}/>`;
    o += `<path d="M${X0 + PX},${yb - 18}V${yb + 18}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    o += k.label(X0 + PX, yb + 36, 'the starting pull', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const F = s.m / (s.d * s.d), d2 = s.d * s.d;
    const clean = Math.abs(d2 - Math.round(d2)) < 1e-9;
    return `<p>Distance <b>${s.d.toFixed(1)} ×</b>, the moon’s mass <b>${s.m} ×</b>: the pull is <b>${sig(F, 2)} ×</b> the starting pull (distance 1 ×, mass 1 ×).</p>` +
      `<p class="ix-eq"> ${frac('mass', 'distance²')} = ${frac(s.m, `${s.d.toFixed(1)}²`)} = ${frac(s.m, clean ? d2 : sig(d2, 3))}` +
      ` ${Math.abs(F - +F.toFixed(2)) < 1e-9 ? '=' : '≈'} ${sig(F, 2)}</p>`;
  },
});
