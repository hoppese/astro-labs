// guide/book/ix/blackbodies.js: the interactive figure of the chapter 'Color and temperature'
// (tools/guide/book/blackbodies.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, frac, sig, poly, starColour } from './kit.js';

// ------------------------------------------------------------------ blackbodies-curve
// A temperature slider; the blackbody curve (Planck's law, per unit wavelength) redrawn on the same scale as the Sun's
// (5,800 K, dashed), so "hotter is brighter at every wavelength" shows; the peak marked (Wien); the color of the glow as a
// disc; the read-out gives the peak and the flux per square meter compared with the Sun's, (T / 5,800)^4. Generic: no star
// is named but the Sun, so no lab's answer is shown.
const X0 = 64, X1 = 450, Y0 = 250, Y1 = 58, LMAX = 2000, SUN = 5800;
const planck = (l, T) => 1 / (Math.pow(l, 5) * (Math.exp(1.4388e7 / (l * T)) - 1));
const X = (l) => X0 + (X1 - X0) * l / LMAX;
const RAIN = [[0, '#6a3fbf'], [0.18, '#3c5fe0'], [0.36, '#2fb3c9'], [0.52, '#43b84a'], [0.68, '#e8d63a'], [0.84, '#f08a2c'], [1, '#d8352a']];

define('blackbodies-curve', {
  title: 'A blackbody: change its temperature and watch its curve, its peak and its color', w: 560, h: 310,
  state: { T: 4000 },
  sliders: [{ key: 'T', label: 'Temperature', min: 2500, max: 12000, step: 100, fmt: (v) => `${v.toLocaleString('en-US')} K` }],
  render(s) {
    const k = kk(s), top = 1.08 * Math.max(planck(2.898e6 / s.T, s.T), planck(2.898e6 / SUN, SUN));
    const Y = (v) => Y0 - (Y0 - Y1) * Math.min(v / top, 1.02);
    const gid = k.id('vis');
    let o = `<defs><linearGradient id="${gid}">${RAIN.map(([a, c]) => `<stop offset="${a}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`;
    o += `<rect x="${f(X(380))}" y="${Y1}" width="${f(X(750) - X(380))}" height="${Y0 - Y1}" fill="url(#${gid})" fill-opacity="0.13"/>`;
    o += `<rect x="${f(X(380))}" y="${Y0 + 2}" width="${f(X(750) - X(380))}" height="7" fill="url(#${gid})"/>`;
    o += k.label((X(380) + X(750)) / 2, Y1 - 8, 'visible', { size: 'sm', anchor: 'middle' });
    o += k.ray(X0, Y0, X1, Y0, 'line', { head: 'none' }) + k.ray(X0, Y0, X0, Y1 - 16, 'line', { head: 'none' });
    for (const l of [0, 500, 1000, 1500, 2000]) o += k.ray(X(l), Y0, X(l), Y0 + 13, 'line', { head: 'none' }) + k.label(X(l), Y0 + 29, l.toLocaleString('en-US'), { size: 'sm', anchor: 'middle' });
    o += k.label((X0 + X1) / 2, Y0 + 52, 'wavelength (nm)', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label(X0 - 6, Y1 - 26, 'brightness at each wavelength', { size: 'sm', color: 'ink' });
    const pts = (T) => { const p = []; for (let l = 30; l <= LMAX; l += 8) p.push([X(l), Y(planck(l, T))]); return p; };
    o += `<path d="${poly(pts(SUN))}" fill="none" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1.8" stroke-dasharray="6 4"/>`;
    const ls = 1650; o += k.label(X(ls), Y(planck(ls, SUN)) - 8, 'the Sun', { size: 'sm', anchor: 'middle' });
    o += `<path d="${poly(pts(s.T))}" fill="none" stroke="#2f6db5" style="stroke:var(--ix-a,#2f6db5)" stroke-width="2.8" stroke-linejoin="round"/>`;
    const lp = 2.898e6 / s.T, px = X(lp), py = Y(planck(lp, s.T));
    o += k.ray(px, py, px, Y0, 'guide');
    o += `<circle cx="${f(px)}" cy="${f(py)}" r="5.5" fill="#d2691e" style="fill:var(--f-key,#d2691e)" stroke="#fff" stroke-width="1.2"/>`;
    o += k.label(px + 10, py - 8, `peak ${Math.round(lp / 10) * 10} nm`, { size: 'md', color: 'key' });
    // the glow
    const gx = 508, gy = 130;
    o += `<circle cx="${gx}" cy="${gy}" r="30" fill="#0b1422"/>` + k.star(gx, gy, 13, { temp: s.T, glow: 2.1 });
    o += k.label(gx, gy + 52, 'its glow', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const lp = 2.898e6 / s.T, r = s.T / SUN, band = lp < 380 ? 'ultraviolet' : lp > 750 ? 'infrared' : 'visible';
    return `<p>Temperature <b>${s.T.toLocaleString('en-US')} K</b> · peak <b>${Math.round(lp / 10) * 10} nm</b> (${band})</p>` +
      `<p class="ix-eq"><i>λ</i><sub>peak</sub> = ${frac('2.9 × 10<sup>6</sup> nm K', `${s.T.toLocaleString('en-US')} K`)}</p>` +
      `<p class="ix-eq">each square meter, compared with the Sun’s: (${frac(s.T.toLocaleString('en-US'), '5,800')})<sup>4</sup> = <b>${sig(Math.pow(r, 4), 2)}</b> times</p>`;
  },
});
