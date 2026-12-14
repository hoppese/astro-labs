// guide/book/ix/spectra.js: the interactive figures of the chapter 'Spectra and the Doppler effect'
// (tools/guide/book/spectra.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, sig, num, frac } from './kit.js';

// ------------------------------------------------------------------ spectra-doppler
// One idea: a source's speed along the line of sight shifts every line by the same fraction, v/c. Left, zoomed in on hydrogen's
// red line (646 to 666 nm), where the shift shows; right, the whole visible spectrum, where the same shift is almost nothing
// (a redshifted star does not look red). The star's spectrum (dark lines on a rainbow) under the lab's, both drawn here.
// Generic: no real star, and the speed range (±3,000 km/s) reaches the speeds of nearby galaxies so the zoomed shift is easy
// to see; the read-out says what stars do.
const C_KMS = 299792;
const H = [656.28, 486.13, 434.05, 410.17];

/** The colour of light of wavelength l (nm): the same formula as chartkit.spectrum_rgb (and the planetarium's Spectrograph). */
function rgb(l) {
  if (l < 380 || l > 750) return '#3a3440';
  let r, g, b;
  if (l < 440) [r, g, b] = [-(l - 440) / 60, 0, 1];
  else if (l < 490) [r, g, b] = [0, (l - 440) / 50, 1];
  else if (l < 510) [r, g, b] = [0, 1, -(l - 510) / 20];
  else if (l < 580) [r, g, b] = [(l - 510) / 70, 1, 0];
  else if (l < 645) [r, g, b] = [1, -(l - 645) / 65, 0];
  else [r, g, b] = [1, 0, 0];
  const kk_ = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 645 ? 0.3 + 0.7 * (750 - l) / 105 : 1;
  return '#' + [r, g, b].map((v) => Math.round(255 * (v * kk_) ** 0.8).toString(16).padStart(2, '0')).join('');
}

/** A spectrum strip from lo to hi nm at x0..x1, with dark lines at the wavelengths ls. */
function strip(k, x0, x1, y, h, lo, hi, ls, name) {
  const gid = k.id(name), X = (l) => x0 + (l - lo) / (hi - lo) * (x1 - x0);
  const n = 40, stops = Array.from({ length: n + 1 }, (_, i) => { const l = lo + (hi - lo) * i / n; return `<stop offset="${f(i / n, 3)}" stop-color="${rgb(l)}"/>`; }).join('');
  let o = `<defs><linearGradient id="${gid}" x1="0" x2="1" y1="0" y2="0">${stops}</linearGradient></defs>` +
    `<rect x="${f(x0)}" y="${f(y)}" width="${f(x1 - x0)}" height="${f(h)}" fill="url(#${gid})"/>`;
  for (const l of ls) if (l > lo && l < hi) o += `<rect x="${f(X(l) - 1.7)}" y="${f(y)}" width="3.4" height="${f(h)}" fill="#07090d" fill-opacity="0.92"/>`;
  return o + `<rect x="${f(x0)}" y="${f(y)}" width="${f(x1 - x0)}" height="${f(h)}" fill="none" stroke="#2a323d" stroke-opacity="0.5" stroke-width="0.8"/>`;
}

/** Tick marks and labels under a strip. */
function axis(k, x0, x1, y, lo, hi, ticks) {
  const X = (l) => x0 + (l - lo) / (hi - lo) * (x1 - x0);
  return ticks.map((t) => k.ray(X(t), y, X(t), y + 5, 'line', { head: 'none' }) + k.label(X(t), y + 19, `${t}`, { size: 'sm', anchor: 'middle', halo: false })).join('') +
    k.label(x1, y + 36, 'wavelength in nm', { size: 'sm', anchor: 'end' });
}

/** A short arrow in the key colour (the kit's arrows are fixed kinds; this one scales with the speed). */
function keyArrow(x1, y, x2) {
  const d = Math.sign(x2 - x1), L = 11, h = 5.5;
  if (Math.abs(x2 - x1) < L + 2) return '';
  return `<line x1="${f(x1)}" y1="${y}" x2="${f(x2 - d * L * 0.7)}" y2="${y}" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M${f(x2)},${y}L${f(x2 - d * L)},${y - h}L${f(x2 - d * L * 0.72)},${y}L${f(x2 - d * L)},${y + h}Z" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>`;
}

const Z = { x0: 70, x1: 368, lo: 646, hi: 666 };          // the zoomed strip (left pane)
const V = { x0: 452, x1: 750, lo: 400, hi: 700 };         // the whole visible spectrum (right pane)

define('spectra-doppler', {
  title: 'The Doppler shift: slide the star’s speed and watch its spectral lines move', w: 760, h: 300,
  panes: [[0, 0, 380, 300], [380, 76, 380, 224]], stackBelow: 640,
  state: { v: 300 },
  sliders: [{ key: 'v', label: 'Speed of the star: + away from you, − toward you', min: -3000, max: 3000, step: 10,
    fmt: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v))} km/s` }],
  render(s) {
    const k = kk(s), z = s.v / C_KMS, ls = H.map((l) => l * (1 + z));
    let o = '';
    // the scene: the star, its motion, and you
    const sy = 34, sx = 190, len = 22 + Math.abs(s.v) / 3000 * 110;
    o += k.star(sx, sy, 7, { temp: 6000 });
    if (s.v > 0) o += keyArrow(sx - 14, sy, sx - 14 - len);
    if (s.v < 0) o += keyArrow(sx + 14, sy, sx + 14 + len);
    o += k.label(372, sy + 5, 'to you ➝', { size: 'sm', anchor: 'end', color: 'ink' });
    o += k.label(sx, sy + 26, s.v > 0 ? 'moving away from you' : s.v < 0 ? 'moving toward you' : 'not moving toward or away', { size: 'sm', anchor: 'middle' });
    // the zoomed strip
    const Xz = (l) => Z.x0 + (l - Z.lo) / (Z.hi - Z.lo) * (Z.x1 - Z.x0);
    o += k.label(Z.x0, 96, 'Zoomed in: hydrogen’s red line', { size: 'md' });
    o += strip(k, Z.x0, Z.x1, 108, 26, Z.lo, Z.hi, [H[0]], 'zl') + k.label(Z.x0 - 8, 126, 'lab', { size: 'sm', anchor: 'end', color: 'ink' });
    o += strip(k, Z.x0, Z.x1, 152, 26, Z.lo, Z.hi, [ls[0]], 'zs') + k.label(Z.x0 - 8, 170, 'star', { size: 'sm', anchor: 'end', color: 'ink' });
    o += k.ray(Xz(H[0]), 134, Xz(H[0]), 152, 'guide');
    if (Math.abs(ls[0] - H[0]) > 0.05) {
      const a = Xz(H[0]), b = Math.max(Z.x0 + 2, Math.min(Z.x1 - 2, Xz(ls[0])));
      o += `<path d="M${f(a)},188v8M${f(a)},192H${f(b)}M${f(b)},188v8" fill="none" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="2"/>`;
      o += k.label((a + b) / 2, 210, `shift ${sig(ls[0] - H[0], 2)} nm`.replace('-', '−'), { size: 'sm', anchor: 'middle', color: 'key' });
    }
    o += axis(k, Z.x0, Z.x1, 236, Z.lo, Z.hi, [646, 651, 656, 661, 666]).replace('wavelength in nm', 'wavelength in nm (20 nm across)');
    // the whole visible spectrum
    o += k.label(V.x0, 96, 'The whole visible spectrum', { size: 'md' });
    o += strip(k, V.x0, V.x1, 108, 26, V.lo, V.hi, H, 'vl') + k.label(V.x0 - 8, 126, 'lab', { size: 'sm', anchor: 'end', color: 'ink' });
    o += strip(k, V.x0, V.x1, 152, 26, V.lo, V.hi, ls, 'vs') + k.label(V.x0 - 8, 170, 'star', { size: 'sm', anchor: 'end', color: 'ink' });
    o += k.label(V.x0, 210, 'the same shift, at this scale', { size: 'sm' });
    o += axis(k, V.x0, V.x1, 236, V.lo, V.hi, [400, 500, 600, 700]);
    return o;
  },
  readout(s) {
    const v = s.v, z = v / C_KMS, d = 656.28 * z, av = num(Math.abs(v));
    if (!v) return '<p>Speed <b>0 km/s</b> along your line of sight: every line sits exactly where it does in the lab. A star moving only <i>across</i> the sky looks like this too.</p>';
    const way = v > 0 ? 'moving away: a <b>redshift</b> (longer wavelengths)' : 'moving toward you: a <b>blueshift</b> (shorter wavelengths)';
    return `<p>Speed <b>${av} km/s</b>, ${way}. Every line moves by the same fraction:</p>` +
      `<p class="ix-eq">${frac('Δλ', 'λ')} = ${frac('<i>v</i>', '<i>c</i>')} = ${frac2(av, '300,000')} ≈ ${sig(Math.abs(z), 2)}</p>` +
      `<p>Hydrogen’s red line: 656.3 nm in the lab, <b>${(656.28 + d).toFixed(1)} nm</b> from this star (a shift of ${sig(Math.abs(d), 2)} nm). Most stars move at tens of km/s, a shift of a few hundredths of a nanometer; galaxies can reach thousands.</p>`;
  },
});

function frac2(a, b) { return `<span class="frac"><span>${a} km/s</span><span>${b} km/s</span></span>`; }
