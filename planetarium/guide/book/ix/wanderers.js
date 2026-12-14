// guide/book/ix/wanderers.js: the interactive figure of the chapter 'The wanderers: planets in the sky'
// (tools/guide/book/wanderers.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, sig, D2R, R2D, at, skybox, starfield } from './kit.js';

// ------------------------------------------------------------------ wanderers-overtake
// From above: the Sun, the Earth on a 1 au orbit and a MADE-UP outer planet on a 2.4 au orbit (period 3.7 years, orbit tilted 4°;
// not 2 au, where the distance at opposition would be exactly 1 au),
// the same model as the still figure figs/wanderers.py. Time runs over one year, with opposition in the middle. Right: the sky
// toward the planet, east on the left, with the planet's trail among the stars (up and down stretched 5 times, said).
// Not Mars: Mars's loop and periods are the labs' answers.
const A = 2.4, INC = 4 * D2R, P = A ** 1.5, PH = Math.PI - Math.PI / P;
const C = [190, 188], RE = 62, RP = 62 * A;
function model(t) {
  const e = 2 * Math.PI * t, p = 2 * Math.PI * t / P + PH;
  const ex = Math.cos(e), ey = Math.sin(e), px = A * Math.cos(p), py = A * Math.sin(p), pz = A * Math.sin(INC) * Math.cos(p - Math.PI + 0.25);
  const dx = px - ex, dy = py - ey;
  let lam = Math.atan2(dy, dx) * R2D; lam = ((lam % 360) + 360) % 360;
  return { e, p, lam, lat: Math.atan2(pz, Math.hypot(dx, dy)) * R2D, dist: Math.hypot(dx, dy, pz) };
}
const BOX = [394, 44, 354, 250], LC = 180, SX = 3.55, SY = 3.55 * 5, LATC = 4.0;
const SXY = (lam, lat) => [BOX[0] + BOX[2] / 2 - (lam - LC) * SX, BOX[1] + BOX[3] / 2 - (lat - LATC) * SY];
/** The made-up planet: a plain tan disc with a soft limb (not any real planet's markings). */
function disc(k, x, y, r) {
  const g = k.id('pl');
  return `<defs><radialGradient id="${g}" cx="0.4" cy="0.38" r="0.7"><stop offset="0" stop-color="#f3d9a4"/><stop offset="1" stop-color="#b58440"/></radialGradient></defs><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="url(#${g})"/>`;
}
const month = (t) => `month ${Math.min(12, Math.floor(t * 12) + 1)}`;

define('wanderers-overtake', {
  title: 'The Earth overtakes an outer planet: drag the Earth or run time, and watch the planet among the stars', w: 760, h: 380,
  panes: [[0, 0, 382, 380], [382, 0, 378, 380]], stackBelow: 620,
  state: { t: 1 },
  sliders: [{ key: 't', label: 'Time, over one year', min: 0, max: 1, step: 0.005, fmt: (v) => month(v) }],
  play: { key: 't', rate: 0.1, max: 1 },
  drag(h, p, s) { const a = Math.atan2(-(p.y - C[1]), p.x - C[0]) * R2D; s.t = +(((a % 360) + 360) % 360 / 360).toFixed(3); },
  key(h, d, s) { s.t = clamp(+(s.t + d * 0.005).toFixed(3), 0, 1); },
  render(s) {
    const k = kk(s), m = model(s.t), E = at(...C, RE, m.e * R2D), Pl = at(...C, RP, m.p * R2D);
    let o = k.orbit(...C, RE, { arrow: 300 }) + k.orbit(...C, RP, { arrow: 240 });
    // the line of sight from the Earth through the planet, on to the distant stars
    const ux = Pl[0] - E[0], uy = Pl[1] - E[1], L = Math.hypot(ux, uy), far = 400;
    o += k.ray(...E, E[0] + ux / L * far, E[1] + uy / L * far, 'sight');
    o += k.sun(...C, 16);
    o += disc(k, ...Pl, 8);
    o += k.label(Pl[0], Pl[1] - 16, 'planet', { size: 'md', anchor: 'middle' });
    o += handle('earth', 'the Earth: left and right arrow keys move it along its orbit (time)',
      k.earth(...E, 9, { lat: 90, sun: Math.atan2(-(C[1] - E[1]), C[0] - E[0]) * R2D }) + grab(...E, 24));
    o += k.label(E[0], E[1] + 26, 'Earth', { size: 'md', anchor: 'middle' });
    o += k.label(10, 372, 'from above · a made-up planet · not to scale', { size: 'sm' });
    // the sky
    const [bx, by, bw, bh] = BOX, cid = k.id('sky');
    o += `<defs><clipPath id="${cid}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/></clipPath></defs>`;
    o += skybox(k, bx, by, bw, bh) + `<g clip-path="url(#${cid})">` + starfield(bx, by, bw, bh, 34, 5);
    for (let t = 0; t <= s.t + 1e-9; t += 1 / 52) {                       // one dot a week
      const q = model(t), [x, y] = SXY(q.lam, q.lat);
      o += `<circle cx="${f(x)}" cy="${f(y)}" r="2.4" fill="#f0b46a" fill-opacity="0.85"/>`;
    }
    const [x, y] = SXY(m.lam, m.lat);
    o += disc(k, x, y, 5.5) + '</g>';
    o += k.label(bx + 12, by + 22, 'east', { size: 'md', color: 'onsky', halo: false }) + k.label(bx + bw - 12, by + 22, 'west', { size: 'md', color: 'onsky', halo: false, anchor: 'end' });
    o += k.label(bx + bw - 12, by + bh - 12, 'one dot a week', { size: 'sm', color: 'onsky', halo: false, anchor: 'end' });
    o += k.label(bx + bw / 2, 26, 'the planet among the stars, from the Earth', { size: 'md', anchor: 'middle' });
    o += k.label(bx + bw, by + bh + 22, 'up and down drawn 5 times too big', { size: 'sm', anchor: 'end' });
    return o;
  },
  readout(s) {
    const m = model(s.t), a = model(Math.max(0, s.t - 0.004)).lam, b = model(Math.min(1, s.t + 0.004)).lam, rate = (b - a + 540) % 360 - 180;
    const dir = Math.abs(rate) < 0.15 ? 'standing still among the stars, about to turn' : rate > 0 ? 'moving <b>east</b> among the stars, as usual' : 'moving <b>west</b> among the stars: <b>retrograde</b>';
    const opp = Math.abs(s.t - 0.5) < 0.02;
    return `<p>${month(s.t).replace('m', 'M')} of the year. The planet is ${dir}.</p>` +
      `<p>Earth to planet: <b>${sig(m.dist, 2)} au</b>${opp ? ': the Earth is passing it, and the planet is opposite the Sun in our sky (opposition), as close and bright as it gets' : ''}.</p>`;
  },
});
