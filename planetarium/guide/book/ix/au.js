// guide/book/ix/au.js: the interactive figure of the chapter 'How big is the solar system? The astronomical unit'
// (tools/guide/book/au.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, sig, seeded } from './kit.js';

// ------------------------------------------------------------------ au-two-sites
// Two observers far apart on the Earth look at a nearby body (a generic asteroid or planet) at the same moment. Left: the
// geometry, far from to scale (the body is drawn hundreds of times too close; the note says how many). Right: what each
// observer sees against the distant stars, zoomed in, with a scale bar. Slide the baseline, drag the body nearer or farther:
// the shift is baseline / distance. Generic distances only: no real asteroid, no transit, no value of the au.
const E = [86, 170], RE = 62, KM_PX = 6371 / RE;           // the Earth: 6,371 km radius drawn as 62 units
const X0 = 262, X1 = 440, DMIN = 5, DMAX = 50;              // the body's x for 5 and 50 million km
const BOX = [482, 42, 262, 250], FOV = 600;                // the sky box: 600″ across

define('au-two-sites', {
  title: 'Two observers see a nearby body shifted against the stars: change the baseline and the distance',
  w: 760, h: 336,
  panes: [[0, 0, 470, 336], [470, 0, 290, 336]], stackBelow: 620,
  state: { d: 20, b: 8000 },
  sliders: [{ key: 'b', label: 'Baseline: the distance between the two observers', min: 2000, max: 12000, step: 500, fmt: (v) => `${v.toLocaleString('en-US')} km` }],
  drag(h, p, s) { s.d = Math.round(clamp(DMIN + (p.x - X0) / (X1 - X0) * (DMAX - DMIN), DMIN, DMAX)); },
  key(h, d, s) { s.d = clamp(s.d + d, DMIN, DMAX); },
  render(s) {
    const k = kk(s), xa = X0 + (s.d - DMIN) / (DMAX - DMIN) * (X1 - X0), A = [xa, E[1]];
    const hb = s.b / 2 / KM_PX, ox = E[0] + Math.sqrt(RE * RE - hb * hb);
    const N = [ox, E[1] - hb], S = [ox, E[1] + hb], XE = 466;
    const past = (P) => [XE, P[1] + (A[1] - P[1]) * (XE - P[0]) / (A[0] - P[0])];
    let o = '';
    o += k.earth(...E, RE, { lat: 10, lon: -60, map: false });
    o += k.ray(...N, ...past(N), 'sight') + k.ray(...S, ...past(S), 'sight');
    o += k.marker(...N) + k.marker(...S);
    o += k.ray(...N, ...S, 'onbody');
    o += k.label(ox - 8, E[1] + 5, 'baseline', { size: 'md', anchor: 'end', color: 'white', halo: 'dark' });
    o += k.label(N[0] + 10, Math.min(N[1] - 10, E[1] - 24), 'observer A', { size: 'md' });
    o += k.label(S[0] + 10, Math.max(S[1] + 22, E[1] + 36), 'observer B', { size: 'md' });
    o += handle('body', 'the nearby body: left and right arrow keys move it farther or nearer',
      k.asteroid(...A, 7, { seed: 3, sun: 90 }) + grab(...A, 24));
    o += k.label(A[0] + (xa < 340 ? 26 : 0), A[1] - (xa < 340 ? 40 : 18), 'nearby body', { size: 'md', anchor: 'middle' });
    o += k.label(XE, 22, 'on to the distant stars', { size: 'sm', anchor: 'end' });
    const shrink = (s.d * 1e6 / KM_PX) / (xa - E[0]);
    o += k.label(8, 304, 'not to scale: the body is drawn', { size: 'sm' }) + k.label(8, 322, `about ${sig(shrink, 2)} times too close`, { size: 'sm' });
    // the sky box
    const [bx, by, bw, bh] = BOX, sc = bw / FOV, cx = bx + bw / 2, cy = by + bh / 2;
    const p = s.b / (s.d * 1e6) * 206265;                    // the shift in arcseconds
    const cid = k.id('sky');
    o += `<defs><clipPath id="${cid}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/></clipPath></defs>`;
    o += `<rect class="ix-skybox" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8" fill="#0b1422" stroke="#3a4a63" stroke-width="1"/><g clip-path="url(#${cid})">`;
    const rnd = seeded(11);
    for (let i = 0; i < 26; i++) { const x = bx + 8 + rnd() * (bw - 16), y = by + 8 + rnd() * (bh - 16), m = rnd(); if (Math.abs(x - cx) < 22) continue; o += k.star(x, y, 0.7 + 0.9 * m * m, { temp: 6000 + 4000 * rnd(), glow: 2 }); }
    const ya = cy + p * sc / 2, yb = cy - p * sc / 2;      // A (north) sees the body lower against the stars, B higher
    o += k.asteroid(cx, ya, 4, { seed: 3, sun: 90 }) + k.asteroid(cx, yb, 4, { seed: 3, sun: 90 });
    o += k.label(cx + 12, Math.max(ya, cy + 11) + 5, 'from A', { size: 'sm', color: 'onsky', halo: false });
    o += k.label(cx + 12, Math.min(yb, cy - 11) + 5, 'from B', { size: 'sm', color: 'onsky', halo: false });
    o += '</g>';
    o += `<path d="M${f(cx - 20)},${f(Math.min(ya, by + bh))}H${f(cx - 8)}M${f(cx - 20)},${f(Math.max(yb, by))}H${f(cx - 8)}M${f(cx - 14)},${f(Math.min(ya, by + bh))}V${f(Math.max(yb, by))}" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="2" fill="none"/>`;
    o += k.label(cx - 26, cy + 5, `${sig(p, 2)}″`, { size: 'md', anchor: 'end', color: 'key', halo: 'dark' });
    o += `<path d="M${bx + 14},${by + bh - 16}h${f(60 * sc)}" stroke="#e9e4d6" stroke-width="2"/><path d="M${bx + 14},${by + bh - 21}v10M${f(bx + 14 + 60 * sc)},${by + bh - 21}v10" stroke="#e9e4d6" stroke-width="1.4"/>`;
    o += k.label(bx + 14 + 30 * sc, by + bh - 24, '60″', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    o += k.label(cx, 26, 'what they see, zoomed in', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label(bx + bw - 8, by + 18, `${FOV}″ across`, { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    return o;
  },
  readout(s) {
    const p = s.b / (s.d * 1e6) * 206265;
    return `<p>Baseline <b>${s.b.toLocaleString('en-US')} km</b> · distance <b>${s.d} million km</b> · shift <b>${sig(p, 2)}″</b></p>` +
      `<p>Shift in radians:</p><p class="ix-eq">${frac('baseline', 'distance')} = ${frac(s.b.toLocaleString('en-US') + ' km', s.d + ' million km')}</p>`;
  },
});
