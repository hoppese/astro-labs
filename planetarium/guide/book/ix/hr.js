// guide/book/ix/hr.js: the interactive figures of the chapter 'The H-R diagram and the sizes of stars'
// (tools/guide/book/hr.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, sig, num, starColour } from './kit.js';

// ------------------------------------------------------------------ hr-radius
// One idea: a star's place on the H-R diagram fixes its size, R/R_sun = sqrt(L/L_sun) / (T/T_sun)^2. Drag a (generic) star on
// a sketched diagram with dashed lines of equal radius; beside it, the star drawn to scale with the Sun (its edge only, when it
// is too big to fit). Two sliders give the same control by keyboard. No catalogue star.
const TS = 5772;
const BX = { x0: 70, x1: 452, y0: 40, y1: 298 };                   // the plot box
const LT = [Math.log10(40000), Math.log10(2500)], LL = [-5, 7];    // log T at left and right; log L at bottom and top
const X = (lt) => BX.x0 + (lt - LT[0]) / (LT[1] - LT[0]) * (BX.x1 - BX.x0);
const Y = (ll) => BX.y1 - (ll - LL[0]) / (LL[1] - LL[0]) * (BX.y1 - BX.y0);
const MS = [[2700, 1e-4], [3200, 3e-3], [3800, 0.04], [4400, 0.15], [5200, 0.5], [5800, 1], [7000, 4], [8500, 15], [10000, 40],
  [15000, 500], [20000, 3000], [25000, 1e4], [32000, 6e4], [40000, 2e5]];
const radius = (s) => Math.sqrt(10 ** s.ll) / (10 ** s.lt / TS) ** 2;
const SUN = [560, 168], RS = 12;                                   // the Sun's disc in the size pane

/** A line of constant radius R (in Suns) across the plot box: log L = 2 log R + 4 log (T/T_sun). */
function rLine(R) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const lt = LT[0] + (LT[1] - LT[0]) * i / 24, ll = 2 * Math.log10(R) + 4 * (lt - Math.log10(TS));
    pts.push([X(lt), Y(ll)]);
  }
  return pts;
}

define('hr-radius', {
  title: 'Sizes on the H-R diagram: drag the star and see how big it is', w: 760, h: 350,
  panes: [[0, 0, 470, 350], [470, 0, 290, 350]], stackBelow: 640,
  state: { lt: Math.log10(4300), ll: 2 },
  sliders: [
    { key: 'lt', label: 'Temperature', min: +Math.log10(2500).toFixed(2), max: +Math.log10(40000).toFixed(2), step: 0.01, fmt: (v) => `${num(Math.round(10 ** v / 100) * 100)} K` },
    { key: 'll', label: 'Luminosity', min: -4, max: 6, step: 0.1, fmt: (v) => `${sig(10 ** v, 2)} Suns` },
  ],
  drag(h, p, s) {
    s.lt = +clamp(LT[0] + (p.x - BX.x0) / (BX.x1 - BX.x0) * (LT[1] - LT[0]), Math.log10(2500), Math.log10(40000)).toFixed(2);
    s.ll = +clamp(LL[0] + (BX.y1 - p.y) / (BX.y1 - BX.y0) * (LL[1] - LL[0]), -4, 6).toFixed(1);
  },
  render(s) {
    const k = kk(s), cid = k.id('box');
    let o = `<defs><clipPath id="${cid}"><rect x="${BX.x0}" y="${BX.y0}" width="${BX.x1 - BX.x0}" height="${BX.y1 - BX.y0}"/></clipPath></defs>`;
    o += `<rect x="${BX.x0}" y="${BX.y0}" width="${BX.x1 - BX.x0}" height="${BX.y1 - BX.y0}" fill="none" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.2"/>`;
    o += `<g clip-path="url(#${cid})">`;
    // the main sequence, faint
    const band = MS.map(([T, L]) => [X(Math.log10(T)), Y(Math.log10(L) + 0.34)]).concat(MS.slice().reverse().map(([T, L]) => [X(Math.log10(T)), Y(Math.log10(L) - 0.34)]));
    o += `<path d="M${band.map((q) => `${f(q[0])},${f(q[1])}`).join('L')}Z" fill="#c99a16" fill-opacity="0.18"/>`;
    // the lines of equal radius
    for (const R of [0.01, 0.1, 1, 10, 100, 1000]) {
      const pts = rLine(R);
      o += `<path d="M${pts.map((q) => `${f(q[0])},${f(q[1])}`).join('L')}" fill="none" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1" stroke-dasharray="5 4"/>`;
    }
    o += '</g>';
    for (const R of [0.01, 0.1, 1, 10, 100, 1000]) {        // each line's label at the right edge, or (the one that leaves through the bottom) at the left
      const ll = 2 * Math.log10(R) + 4 * (LT[1] - Math.log10(TS));
      let x, y, a = 'end';
      if (ll >= LL[0]) { x = BX.x1 - 5; y = Y(ll) + 15; } else { x = BX.x0 + 5; y = Y(2 * Math.log10(R) + 4 * (LT[0] - Math.log10(TS))) - 5; a = 'start'; }   // the white dwarfs' line: at its left end, above it
      const t = `${R < 1 ? String(R) : num(R)} R<tspan font-size="10" dy="3">⊙</tspan>`;
      o += k.label(x, y, t, { size: 'sm', anchor: a });   // just below its line, which climbs to the left
    }
    o += k.label(BX.x1, BX.y0 - 12, 'dashed: equal radius', { size: 'sm', anchor: 'end' });
    o += k.label(X(Math.log10(9000)), Y(-0.6), 'main sequence', { size: 'sm', anchor: 'middle', color: 'ink' });
    // axes
    for (const T of [30000, 10000, 5000, 3000]) { const x = X(Math.log10(T)); o += k.ray(x, BX.y1, x, BX.y1 + 5, 'line', { head: 'none' }) + k.label(x, BX.y1 + 19, num(T), { size: 'sm', anchor: 'middle', halo: false }); }
    o += k.label((BX.x0 + BX.x1) / 2, BX.y1 + 30 + 6, 'temperature (K): hot on the left', { size: 'sm', anchor: 'middle', color: 'ink' });
    for (const [ll, t] of [[-4, '10⁻⁴'], [-2, '0.01'], [0, '1'], [2, '100'], [4, '10⁴'], [6, '10⁶']]) { const y = Y(ll); o += k.ray(BX.x0 - 5, y, BX.x0, y, 'line', { head: 'none' }) + k.label(BX.x0 - 8, y + 4.5, t, { size: 'sm', anchor: 'end', halo: false }); }
    o += k.label(BX.x0 - 8, BX.y0 - 12, 'luminosity (Suns)', { size: 'sm', color: 'ink' });
    // the Sun, and the star (the handle)
    o += k.sun(X(Math.log10(TS)), Y(0), 5, { glow: false });
    const sx = X(s.lt), sy = Y(s.ll), T = 10 ** s.lt;
    o += handle('star', 'the star: drag it; the sliders below move it by keyboard', k.star(sx, sy, 6, { temp: T }) + grab(sx, sy, 22));
    // the size pane: the star to scale with the Sun
    const R = radius(s), r = RS * R, px = [478, 40, 276, 258], pid = k.id('pane');
    o += k.label(px[0] + px[2] / 2, 24, 'to scale with the Sun', { size: 'md', anchor: 'middle' });
    o += `<defs><clipPath id="${pid}"><rect x="${px[0]}" y="${px[1]}" width="${px[2]}" height="${px[3]}" rx="8"/></clipPath></defs>`;
    o += `<rect x="${px[0]}" y="${px[1]}" width="${px[2]}" height="${px[3]}" rx="8" fill="#0b1422"/>`;
    o += `<g clip-path="url(#${pid})">`;
    o += k.sun(SUN[0] - 36, SUN[1], RS, { glow: false });
    const cx = SUN[0] + 14 + Math.max(r, 2);
    o += `<circle cx="${f(cx)}" cy="${SUN[1]}" r="${f(Math.max(r, 1.4))}" fill="${starColour(T)}" stroke="#000" stroke-opacity="0.3" stroke-width="0.8"/>`;
    o += '</g>';
    o += k.label(SUN[0] - 36, SUN[1] + RS + 20, 'Sun', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    const cap = r > px[2] * 0.55 ? 'the star: only its edge fits' : r < 1.5 ? 'the star: a speck at this scale' : 'the star';
    o += k.label(px[0] + px[2] / 2, px[1] + px[3] + 20, cap, { size: 'sm', anchor: 'middle', color: 'ink' });
    return o;
  },
  readout(s) {
    const T = Math.round(10 ** s.lt / 100) * 100, L = 10 ** s.ll, R = radius(s);
    return `<p>Temperature <b>${num(T)} K</b> (${sig(T / TS, 2)} times the Sun’s) · luminosity <b>${sig(L, 2)} Suns</b></p>` +
      `<p class="ix-eq">${frac('<i>R</i>', '<i>R</i><sub>☉</sub>')} = ${frac(`√${sig(L, 2)}`, `(${sig(T / TS, 2)})<sup>2</sup>`)} ≈ <b>${sig(R, 2)}</b> times the Sun’s radius</p>`;
  },
});
