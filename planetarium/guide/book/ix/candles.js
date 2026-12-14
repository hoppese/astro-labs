// guide/book/ix/candles.js: the interactive figures of the chapter 'Standard candles' (tools/guide/book/candles.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, sig } from './kit.js';

// ------------------------------------------------------------------ candles-dimmer
// A lamp of known power (100 W) and a light meter you move away from it. The cone of light through a fixed patch of sky grows
// with distance, so the same light covers d² times the area and the meter, which stays the same size, catches 1/d² of it. The
// read-out turns the reading round: known power + measured brightness gives the distance. Generic numbers: no star, no lab value.
const L = [40, 170], PX = 102, D0 = 1, D1 = 5, HH = 20, P = 100;      // lamp position, pixels per meter, range, cone half-height at 1 m, watts
const xOf = (d) => L[0] + PX * d;

define('candles-dimmer', {
  title: 'A lamp of known power: move the light meter farther away and watch the brightness drop', w: 600, h: 330,
  state: { d: 2 },
  sliders: [{ key: 'd', label: 'Distance from the lamp', min: D0, max: D1, step: 0.1, fmt: (v) => `${v.toFixed(1)} m` }],
  drag(h, p, s) { s.d = +clamp((p.x - L[0]) / PX, D0, D1).toFixed(1); },
  key(h, d, s) { s.d = +clamp(s.d + d * 0.1, D0, D1).toFixed(1); },
  render(s) {
    const k = kk(s), x = xOf(s.d), hh = HH * s.d, b = 1 / (s.d * s.d);
    let o = '';
    // the cone of light through one patch, out to the meter
    o += `<path d="M${L[0]},${L[1]}L${f(x)},${f(L[1] - hh)}L${f(x)},${f(L[1] + hh)}Z" fill="#f4c64e" fill-opacity="0.16"/>`;
    o += k.ray(...L, x, L[1] - hh, 'light', { head: 'none' }) + k.ray(...L, x, L[1] + hh, 'light', { head: 'none' });
    // reference patches at 1 m and 2 m: the same light spread over 1 and 4 squares
    for (const r of [1, 2, 3]) {
      if (r >= s.d - 0.05) continue;
      const xr = xOf(r), h = HH * r;
      o += `<line x1="${f(xr)}" y1="${f(L[1] - h)}" x2="${f(xr)}" y2="${f(L[1] + h)}" stroke="#c98a12" style="stroke:var(--f-ray-u,#c98a12)" stroke-width="1" stroke-dasharray="2 3"/>`;
    }
    // the patch of light where the meter is: its brightness falls as 1/d²
    o += `<rect x="${f(x - 3)}" y="${f(L[1] - hh)}" width="6" height="${f(2 * hh)}" fill="#f4b43a" fill-opacity="${f(0.15 + 0.85 * b, 2)}" stroke="#c98a12" stroke-width="0.8"/>`;
    o += k.star(...L, 7, { temp: 3600, glow: 3.4 });
    o += k.label(L[0] - 12, L[1] + 34, 'lamp: 100 W', { size: 'md', anchor: 'start', color: 'ink' });
    // the light meter: a fixed-size square (the size of the patch at 1 m)
    o += handle('meter', 'the light meter: left and right arrow keys move it farther or nearer',
      `<rect x="${f(x + 5)}" y="${f(L[1] - HH)}" width="16" height="${2 * HH}" rx="2" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>` +
      `<rect x="${f(x + 5)}" y="${f(L[1] - HH)}" width="4" height="${2 * HH}" fill="#f4c64e" fill-opacity="${f(0.2 + 0.8 * b, 2)}"/>` + grab(x + 13, L[1], 28));
    o += k.label(x + 13, L[1] - HH - 10, 'meter', { size: 'md', anchor: 'middle', color: 'ink' });
    // the distance scale
    const yb = 300;
    o += k.ray(L[0], yb, xOf(D1) + 10, yb, 'line', { head: 'none' });
    for (let m = 0; m <= D1; m++) o += k.ray(xOf(m), yb, xOf(m), yb + 5, 'line', { head: 'none' }) + k.label(xOf(m), yb + 20, `${m} m`, { size: 'sm', anchor: 'middle' });
    // a brightness bar, top right
    const bx = 330, by = 24, bw = 260;
    o += k.label(bx, by, 'brightness at the meter', { size: 'md', color: 'ink' });
    o += `<rect x="${bx}" y="${by + 8}" width="${bw}" height="12" rx="3" fill="none" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1"/>`;
    o += `<rect x="${bx}" y="${by + 8}" width="${f(bw * b)}" height="12" rx="3" fill="#f4b43a"/>`;
    o += k.label(bx + bw, by + 38, `${sig(b * 100, 2)}% of the brightness at 1 m`, { size: 'md', anchor: 'end', color: 'ink' });
    o += k.label(8, 24, 'dotted lines: the same light', { size: 'sm' }) + k.label(8, 42, 'at 1, 2 and 3 m', { size: 'sm' });
    return o;
  },
  readout(s) {
    const A = 4 * Math.PI * s.d * s.d, B = P / A;
    return `<p>At <b>${s.d.toFixed(1)} m</b> the lamp’s 100 W has spread over a sphere of area 4π<i>d</i>² = ${sig(A, 3)} m², so the brightness is ` +
      `${frac('100 W', `${sig(A, 3)} m²`)} = <b>${sig(B, 2)} W/m²</b>: ${frac(1, String(+(s.d * s.d).toFixed(2)))} of what it is at 1 m.</p>` +
      `<p>Turn it round. You know the lamp gives 100 W and you measure ${sig(B, 2)} W/m², so <i>d</i> = √${frac('100 W', `4π × ${sig(B, 2)} W/m²`)} ≈ <b>${sig(Math.sqrt(P / (4 * Math.PI * +sig(B, 2))), 2)} m</b>.</p>`;
  },
});
