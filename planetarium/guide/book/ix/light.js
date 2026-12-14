// guide/book/ix/light.js: the interactive figure of the chapter 'Light' (tools/guide/book/light.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, frac, sig, REDUCE } from './kit.js';

// ------------------------------------------------------------------ light-wave
// A stretch of a light beam, 3,000 nm long, drawn 480 units wide. The wavelength slider runs over the visible band; the wave
// is drawn in its own color. Run moves every wave at the same (hugely slowed) speed past a dashed line, and counts the crests
// that cross it. The read-out gives f = c / λ and the frequency compared with 750 nm red light: ratios only, since the value
// of c is what the Rømer and aberration labs measure.
const X0 = 20, X1 = 500, NM = 3000, PXNM = (X1 - X0) / NM, MID = 110, AMP = 40, LINE = 260, V = 56;   // V: drawing units per second

/** The color of visible light of wavelength l (nm), as an sRGB string (a common piecewise approximation). */
function wlColour(l) {
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else { r = 1; }
  const a = l < 420 ? 0.35 + 0.65 * (l - 380) / 40 : l > 700 ? 0.35 + 0.65 * (750 - l) / 50 : 1;
  const c = (x) => Math.round(255 * Math.pow(Math.max(0, x * a), 0.8));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}
const NAMES = [[450, 'violet'], [485, 'blue'], [500, 'blue-green'], [565, 'green'], [590, 'yellow'], [625, 'orange'], [751, 'red']];
const name = (l) => NAMES.find(([m]) => l < m)[1];

define('light-wave', {
  title: 'Light as a wave: change the wavelength; all colors travel at the same speed', w: 520, h: 236,
  state: { lam: 650, t: 0 },
  sliders: [{ key: 'lam', label: 'Wavelength', min: 380, max: 750, step: 10, fmt: (v) => `${v} nm (${name(v)})` }],
  play: { key: 't', rate: 1, max: 600 },
  onSlide(key, s) { if (key === 'lam') s.t = 0; },
  render(s) {
    const k = kk(s), L = s.lam * PXNM, off = (V * s.t) % L, col = wlColour(s.lam);
    let d = '';
    for (let x = X0; x <= X1; x += 2) d += (x === X0 ? 'M' : 'L') + f(x) + ',' + f(MID - AMP * Math.cos(2 * Math.PI * (x - X0 - V * s.t) / L));
    let o = k.ray(X0, MID, X1, MID, 'guide');
    o += `<path d="${d}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linejoin="round"/>`;
    // one wavelength, marked crest to crest (the first whole one after the left edge)
    const c1 = X0 + ((V * s.t) % L + L) % L, cA = c1 < X0 + 10 ? c1 + L : c1, cB = cA + L;
    if (cB < X1) {
      o += k.ray(cA, MID - AMP - 4, cA, MID - AMP - 22, 'line', { head: 'none' }) + k.ray(cB, MID - AMP - 4, cB, MID - AMP - 22, 'line', { head: 'none' });
      o += k.ray(cA, MID - AMP - 14, cB, MID - AMP - 14, 'line', { head: 'both' });
      o += k.label((cA + cB) / 2, MID - AMP - 22, 'λ', { size: 'lg', anchor: 'middle', italic: true });
    }
    // the counting line
    o += k.ray(LINE, MID - AMP - 30, LINE, MID + AMP + 12, 'sight');
    const n = Math.floor((LINE - X0) / L + 1e-9) - Math.ceil((LINE - X0 - V * s.t) / L - 1e-9) + 1;
    o += k.label(LINE, MID + AMP + 32, s.t > 0 ? `crests past the line: ${n} in ${s.t.toFixed(1)} s` : 'Run counts the crests that pass this line', { size: 'md', anchor: 'middle' });
    // the scale and the direction
    o += k.ray(X0, 214, X0 + 1000 * PXNM, 214, 'line', { head: 'none' }) + k.ray(X0, 208, X0, 220, 'line', { head: 'none' }) + k.ray(X0 + 1000 * PXNM, 208, X0 + 1000 * PXNM, 220, 'line', { head: 'none' });
    o += k.label(X0 + 500 * PXNM, 204, '1,000 nm', { size: 'sm', anchor: 'middle' });
    o += k.arrow(X1 - 60, 214, X1, 214, 'ink') + k.label(X1 - 66, 219, 'all colors: one speed', { size: 'md', anchor: 'end' });
    if (REDUCE) o += k.label(X1, 16, 'reduced motion: the wave is still', { size: 'sm', anchor: 'end' });
    return o;
  },
  readout(s) {
    const r = 750 / s.lam;
    return `<p>Wavelength <b>${s.lam} nm</b> (${name(s.lam)}): <b>${sig(NM / s.lam, 2)}</b> waves fit in this 3,000 nm stretch of the beam.</p>` +
      `<p class="ix-eq"><i>f</i> = ${frac('<i>c</i>', '<i>λ</i>')}: the shorter the wavelength, the higher the frequency.</p>` +
      `<p class="ix-eq">Compared with red light at 750 nm: ${frac('750 nm', `${s.lam} nm`)} = <b>${sig(r, 3)}</b> times the frequency</p>`;
  },
});
