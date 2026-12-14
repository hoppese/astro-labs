// guide/book/ix/star-distances.js: the interactive figures of the chapter 'How far are the stars?'
// (tools/guide/book/star-distances.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, angleArc, sig, seeded } from './kit.js';

// ------------------------------------------------------------------ star-distances-parallax
// From above: the Sun, the Earth in January and in July, a nearby star you drag nearer or farther, and the baseline (the
// radius of the orbit you watch from) on a slider. Beside it, the sky toward the star, zoomed in so that the true shift
// shows at its true size: the box is 3″ across, and its scale bar is 1″. The top view cannot be to scale (a star is more
// than 200,000 au away), and its note says how far it is from it. No real star is named, so nothing here is a lab's answer.
const S = [92, 172], PX_AU = 55, PX_PC = 37, BOX = [488, 40, 260, 250], FOV = 3;      // FOV: the sky box's width in arcseconds
const SQ = PX_PC / PX_AU, SHRINK = Math.round(206265 / SQ / 10000) * 10000;          // how many times too close the star is drawn

define('star-distances-parallax', {
  title: 'Parallax: drag the nearby star nearer or farther, and change the baseline', w: 760, h: 340,
  panes: [[0, 0, 476, 340], [476, 0, 284, 340]], stackBelow: 620,
  state: { d: 5, b: 1 },
  sliders: [{ key: 'b', label: 'Baseline: the radius of the orbit you watch from', min: 0.5, max: 2, step: 0.1, fmt: (v) => `${v.toFixed(1)} au` }],
  drag(h, p, s) { s.d = +clamp((p.x - S[0]) / PX_PC, 3, 10).toFixed(1); },
  key(h, d, s) { s.d = +clamp(s.d + d * 0.1, 3, 10).toFixed(1); },
  render(s) {
    const k = kk(s), b = s.b * PX_AU, N = [S[0] + s.d * PX_PC, S[1]], J = [S[0], S[1] - b], L = [S[0], S[1] + b], X = 468;
    const past = (P) => [X, P[1] + (N[1] - P[1]) * (X - P[0]) / (N[0] - P[0])];      // a line of sight from P through the star, on to the page edge
    let o = '';
    // the top view
    o += k.orbit(...S, b);
    o += k.ray(...S, ...N, 'guide');
    o += k.ray(...J, ...past(J), 'sight') + k.ray(...L, ...past(L), 'sight');
    o += k.ray(...S, ...J, 'line', { head: 'none' });
    o += k.bracket(...S, ...J, { off: 20, label: `${s.b.toFixed(1)} au`, lo: 26, size: 'sm' });
    o += k.sun(...S, 12) + k.label(S[0] + 15, S[1] + 21, 'Sun', { size: 'sm' });
    o += k.earth(...J, 8, { lat: 90, sun: -90 }) + k.label(J[0], J[1] - 15, 'Earth in January', { size: 'sm', anchor: 'middle' });
    o += k.earth(...L, 8, { lat: 90, sun: 90 }) + k.label(L[0], L[1] + 24, 'in July', { size: 'sm', anchor: 'middle' });
    o += angleArc(k, N, S, J, 56, { label: 'p', lr: 70 });
    o += handle('star', 'the nearby star: left and right arrow keys move it farther or nearer',
      k.star(...N, 5.5, { temp: 5600 }) + grab(...N, 24));
    o += k.label(N[0], N[1] - 18, 'nearby star', { size: 'sm', anchor: 'middle' });
    o += k.label(X, 22, 'lines of sight, on to the distant stars', { size: 'sm', anchor: 'end' });
    o += k.label(10, 312, 'from above · not to scale:', { size: 'sm' }) +
      k.label(10, 330, `the star is drawn about ${sig(SHRINK, 2)} times too close`, { size: 'sm' });
    // the sky toward the star, zoomed in
    const [bx, by, bw, bh] = BOX, sc = bw / FOV, cx = bx + bw / 2, cy = by + bh / 2, p = s.b / s.d;
    const cid = k.id('sky');
    o += `<defs><clipPath id="${cid}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/></clipPath></defs>`;
    o += `<rect class="ix-skybox" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8" fill="#0b1422" stroke="#3a4a63" stroke-width="1"/><g clip-path="url(#${cid})">`;
    const rnd = seeded(7);
    for (let i = 0; i < 24; i++) { const x = bx + 8 + rnd() * (bw - 16), y = by + 8 + rnd() * (bh - 16), m = rnd(); if (Math.abs(y - cy) < 26 && Math.abs(x - cx) < 90) continue; o += k.star(x, y, 0.7 + 0.9 * m * m, { temp: 6500 + 4000 * rnd(), glow: 2 }); }
    const Jx = cx + p * sc, Lx = cx - p * sc;
    o += k.star(Lx, cy, 4, { temp: 5600, glow: 3.6 }) + k.star(Jx, cy, 4, { temp: 5600, glow: 3.6 });
    o += k.label(Jx, cy - 16, 'January', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    o += k.label(Lx, cy + 26, 'July', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    o += '</g>';
    // the shift (2p) under the box, and a 1″ scale bar in it
    const yb = by + bh + 20;
    o += k.ray(Lx, yb - 8, Lx, by + bh, 'guide') + k.ray(Jx, yb - 8, Jx, by + bh, 'guide');
    o += `<path d="M${f(Lx)},${yb - 4}V${yb + 4}M${f(Lx)},${yb}H${f(Jx)}M${f(Jx)},${yb - 4}V${yb + 4}" fill="none" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="2"/>`;
    o += k.label(cx, yb + 20, `shift 2p = ${sig(2 * p, 2)}″`, { size: 'sm', anchor: 'middle', color: 'key' });
    o += `<path d="M${bx + 14},${by + bh - 16}h${f(sc)}" stroke="#e9e4d6" stroke-width="2"/><path d="M${bx + 14},${by + bh - 21}v10M${f(bx + 14 + sc)},${by + bh - 21}v10" stroke="#e9e4d6" stroke-width="1.4"/>`;
    o += k.label(bx + 14 + sc / 2, by + bh - 24, '1″', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    o += k.label(cx, 24, 'what you see, zoomed in', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label(bx + bw - 8, by + 18, `${FOV}″ across`, { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    return o;
  },
  readout(s) {
    const p = s.b / s.d, ly = s.d * 3.26;
    const base = s.b === 1 ? ' (the Earth’s orbit)' : s.b === 1.5 ? ' (about Mars’s orbit)' : '';
    return `<p>Distance <b>${s.d.toFixed(1)} pc</b> (${sig(ly, 2)} light-years) · baseline <b>${s.b.toFixed(1)} au</b>${base}</p>` +
      `<p>Parallax <b><i>p</i> = ${sig(p, 2)}″</b>: from January to July the star shifts by 2<i>p</i> = ${sig(2 * p, 2)}″ against the distant stars.</p>` +
      `<p class="ix-eq"><i>p</i> in arcseconds = ${frac('baseline in au', 'distance in pc')} = ${frac(s.b.toFixed(1), s.d.toFixed(1))}</p>`;
  },
});
