// guide/book/ix/relativity.js: the interactive figures of the chapter 'Relativity' (tools/guide/book/relativity.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, sig } from './kit.js';

// ------------------------------------------------------------------ relativity-light-clock
// A light clock: a pulse of light bouncing between two mirrors; one trip up and down is one tick. On the left, Alice's view:
// the clock is at rest with her, and the light goes straight up and down. On the right, Bob's view: the clock flies past at
// speed v, so the light runs along a zigzag. The light's speed is c in both views, so in Bob's view each tick takes longer,
// by the ratio of the zigzag's length to the straight path: γ = 1 / √(1 − v²/c²). Two ticks are drawn in each view.
const H = 72, TOP = 74, W0 = 214;                 // mirror gap (drawing units), top mirror's y, width of Alice's pane
const mirror = (x, y, w) => `<rect x="${f(x - w / 2)}" y="${f(y - 3)}" width="${f(w)}" height="6" rx="2" fill="#9aa5b1" stroke="#3d4650" stroke-width="1"/>`;

define('relativity-light-clock', {
  title: 'A light clock, at rest and moving: slide the speed and watch the light’s path and the tick get longer', w: 760, h: 270,
  panes: [[0, 0, W0, 270], [W0, 0, 760 - W0, 270]], stackBelow: 600,
  state: { b: 0.6 },
  sliders: [{ key: 'b', label: 'Speed of the clock past Bob, as a fraction of the speed of light', min: 0.1, max: 0.95, step: 0.05, fmt: (v) => `${v.toFixed(2)} c` }],
  render(s) {
    const k = kk(s), g = 1 / Math.sqrt(1 - s.b * s.b), dx = s.b * g * H, y0 = TOP, y1 = TOP + H;
    let o = '';
    // Alice's view
    const ax = W0 / 2;
    o += k.label(ax, 26, 'Alice: the clock at rest', { size: 'md', anchor: 'middle' });
    o += mirror(ax, y0 - 4, 54) + mirror(ax, y1 + 4, 54);
    o += k.ray(ax - 6, y1, ax - 6, y0, 'light') + k.ray(ax + 6, y0, ax + 6, y1, 'light');
    o += k.label(ax + 34, (y0 + y1) / 2 + 5, 'c', { size: 'md', italic: true, color: 'light' });
    o += k.label(ax, y1 + 40, 'one tick: up and down', { size: 'sm', anchor: 'middle' });
    o += k.label(ax, y1 + 58, 'the light travels 2 × gap', { size: 'sm', anchor: 'middle' });
    o += `<line x1="${W0}" y1="14" x2="${W0}" y2="256" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-opacity="0.35" stroke-width="1"/>`;
    // Bob's view: the clock at three moments (start, after one trip up, after one tick), the light's zigzag
    const bx0 = W0 + 40;
    o += k.label(W0 + (760 - W0) / 2, 26, 'Bob: the clock flies past', { size: 'md', anchor: 'middle' });
    const xs = [bx0, bx0 + dx, bx0 + 2 * dx, bx0 + 3 * dx, bx0 + 4 * dx].filter((x) => x <= 740);
    xs.forEach((x, i) => {
      const op = i % 2 ? 0.45 : 1;
      o += `<g opacity="${op}">` + mirror(x, y0 - 4, 54) + mirror(x, y1 + 4, 54) + '</g>';
    });
    for (let i = 0; i + 1 < xs.length; i++) {
      const up = i % 2 === 0;
      o += k.ray(xs[i], up ? y1 : y0, xs[i + 1], up ? y0 : y1, 'light');
    }
    // the clock's motion, under it
    o += k.arrow(bx0, y1 + 34, bx0 + 70, y1 + 34, 'ink') + k.label(bx0 + 78, y1 + 39, `speed v = ${s.b.toFixed(2)} c`, { size: 'md' });
    // one tick in each view, as a bar: Bob's is γ times longer
    const yb = 232, unit = 64;
    o += k.label(W0 + 16, yb - 12, 'time for one tick:', { size: 'sm', color: 'ink' });
    o += `<rect x="${W0 + 140}" y="${yb - 24}" width="${unit}" height="10" rx="3" fill="#3f7fcf"/>` + k.label(W0 + 140 + unit + 8, yb - 14, 'Alice’s view', { size: 'sm' });
    o += `<rect x="${W0 + 140}" y="${yb - 2}" width="${f(unit * g)}" height="10" rx="3" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>` + k.label(W0 + 140 + unit * g + 8, yb + 8, `Bob’s view: ${sig(g, 3)} times longer`, { size: 'sm', color: 'key' });
    return o;
  },
  readout(s) {
    const g = 1 / Math.sqrt(1 - s.b * s.b);
    return `<p>At <b>${s.b.toFixed(2)} c</b> the zigzag is <b>γ = ${sig(g, 3)}</b> times as long as the straight up-and-down path. Light goes at <i>c</i> for both of them, so Bob sees each tick of Alice’s clock take ${sig(g, 3)} times as long: one second on her clock lasts ${sig(g, 3)} seconds of his.</p>`;
  },
});
