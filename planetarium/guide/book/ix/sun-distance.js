// guide/book/ix/sun-distance.js: the interactive figure of the chapter 'How far and how big is the Sun?'
// (tools/guide/book/sun-distance.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, chart, sig, D2R, at, frac } from './kit.js';

// ------------------------------------------------------------------ sun-distance-halfmoon
// The angle theta at the Earth (between the half Moon and the Sun) on a slider, 80 to 89.9 degrees in tenths. Left: the triangle
// from above, the line to the Sun and the sunlight on the Moon running off to the right, nearly parallel (they meet at the Sun,
// far off the page). Right: 1 / cos(theta) against theta, with the current point: the answer runs away near 90 degrees.
// The slider's tenths step over the true angle (between 89.8 and 89.9), so it never offers the lab's answer.
const E = [56, 262], M = [56, 92], EDGE = 316;
const ratio = (t) => 1 / Math.cos(t * D2R);

define('sun-distance-halfmoon', {
  title: 'The half-Moon triangle: how the answer depends on the angle at the Earth', w: 760, h: 320,
  panes: [[0, 0, 340, 320], [340, 0, 420, 320]], stackBelow: 620,
  state: { t: 87 },
  sliders: [{ key: 't', label: 'θ: the angle between the Moon and the Sun in the sky', min: 80, max: 89.9, step: 0.1, fmt: (v) => `${v.toFixed(1)}°` }],
  render(s) {
    const k = kk(s), aS = 90 - s.t;                          // the line to the Sun, in screen degrees above the horizontal
    // where the line from the Earth toward the Sun leaves the left pane
    const L = (EDGE - E[0]) / Math.cos(aS * D2R), P = at(...E, L, aS), yEdge = Math.max(P[1], M[1] + 2);
    let o = '';
    o += k.ray(...E, ...M, 'line', { head: 'none' });
    o += k.ray(EDGE, M[1], M[0] + 13, M[1], 'light');
    o += k.ray(...E, EDGE, yEdge, 'sight');
    o += k.rightAngle(...M, 0, -90, 11);
    o += k.arc(...E, 70, aS, 90, { kind: 'key' }) + k.label(...((q) => [q[0], q[1] + 5])(at(...E, 88, (aS + 90) / 2)), 'θ', { color: 'key', italic: true, anchor: 'middle' });
    o += k.earth(...E, 15, { lat: 90, sun: aS }) + k.label(E[0], E[1] + 36, 'Earth', { size: 'md', anchor: 'middle' });
    o += k.moon(...M, 11, { top: true, sun: 0 }) + k.label(M[0], M[1] - 20, 'half Moon', { size: 'md', anchor: 'middle' });
    o += k.label(M[0] + 16, M[1] + 30, '90°', { size: 'md' });
    o += k.label(200, M[1] - 10, 'sunlight on the Moon', { size: 'sm', anchor: 'middle', color: 'light' });
    o += k.label(EDGE - 4, Math.max(yEdge + 22, M[1] + 40), 'toward the Sun', { size: 'sm', anchor: 'end' });
    o += k.label(EDGE - 4, 22, 'they meet at the Sun,', { size: 'sm', anchor: 'end' }) + k.label(EDGE - 4, 40, `${sig(ratio(s.t), 2)} Moon distances away →`, { size: 'sm', anchor: 'end', color: 'ink' });
    o += k.label(EDGE - 4, 314, 'from above · not to scale', { size: 'sm', anchor: 'end' });
    // the graph
    const g = chart(k, { x0: 400, x1: 736, y0: 266, y1: 40, x: [80, 90], y: [0, 600], xt: [80, 82, 84, 86, 88, [90, '90°']], yt: [0, 200, 400, 600], grid: true,
      xtitle: 'θ (degrees)', ytitle: 'how many times farther the Sun is', ytx: 40, yty: 24 });
    o += g.s;
    let d = '';
    for (let t = 80; t <= 89.905; t += 0.05) { const r = ratio(t); if (r > 600) break; d += (d ? 'L' : 'M') + `${f(g.X(t))},${f(g.Y(r))}`; }
    o += `<path d="${d}" fill="none" stroke="#2f6db5" style="stroke:var(--ix-a,#2f6db5)" stroke-width="2.2"/>`;
    const r = ratio(s.t), cx = g.X(s.t), cy = g.Y(Math.min(r, 600));
    o += k.ray(cx, g.Y(0), cx, cy, 'guide');
    o += `<circle cx="${f(cx)}" cy="${f(cy)}" r="6" fill="#d2691e" stroke="#fff" stroke-width="1.5" style="fill:var(--f-key,#d2691e)"/>`;
    o += k.label(cx + (s.t > 87.5 ? -10 : 10), cy - 10, sig(r, 2), { size: 'md', color: 'key', anchor: s.t > 87.5 ? 'end' : 'start' });
    return o;
  },
  readout(s) {
    const r = ratio(s.t), up = s.t < 89.85 ? ratio(+(s.t + 0.1).toFixed(1)) : null;
    return `<p>θ = <b>${s.t.toFixed(1)}°</b>, 90° − θ = ${sig(90 - s.t, 2)}°. The Sun is <b>${sig(r, 2)} times</b> farther than the Moon: ${frac('1', 'cos θ')} = ${sig(r, 2)}.</p>` +
      (up ? `<p>A tenth of a degree more, ${(s.t + 0.1).toFixed(1)}°, would make it ${sig(up, 2)}: ${sig((up / r - 1) * 100, 2)}% more.</p>`
        : '<p>Here the next tenth of a degree would run off the graph: the answer depends almost entirely on the last fraction of a degree.</p>');
  },
});
