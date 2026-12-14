// guide/book/ix/brightness.js: the interactive figures of the chapter 'Brightness and luminosity'
// (tools/guide/book/brightness.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, sig } from './kit.js';

// ------------------------------------------------------------------ brightness-inverse-square
// The class's flashlight demonstration: a lamp, a card with a square hole one unit away, and a screen you drag from 1 to 4
// units. Left, from the side: the beam through the hole widens in proportion to the distance. Right, the screen face-on: the
// lit patch covers d × d squares, each lit 1/d² as brightly. Generic units, no real star.
const L = [44, 150], U = 92, HOLE = 17;               // the lamp; one distance unit in drawing units; the hole's half-width at d = 1
const G = { cx: 616, cy: 158, sq: 44, n: 4 };        // the face-on grid: 4 × 4 squares
const gold = (op) => `fill="#f2b632" fill-opacity="${f(op, 3)}"`;

define('brightness-inverse-square', {
  title: 'The inverse square law: drag the screen away from the lamp', w: 760, h: 300,
  panes: [[0, 0, 476, 300], [476, 0, 284, 300]], stackBelow: 640,
  state: { d: 2 },
  drag(h, p, s) { s.d = +clamp((p.x - L[0]) / U, 1, 4).toFixed(1); },
  key(h, d, s) { s.d = +clamp(s.d + d * 0.1, 1, 4).toFixed(1); },
  render(s) {
    const k = kk(s), d = s.d, xs = L[0] + U * d, hw = HOLE * d, xh = L[0] + U;
    let o = '';
    // the beam, from the lamp through the hole to the screen
    o += `<path d="M${L[0]},${L[1]}L${f(xs)},${f(L[1] - hw)}L${f(xs)},${f(L[1] + hw)}Z" ${gold(0.28)}/>`;
    o += k.ray(L[0], L[1], xs, L[1] - hw, 'light', { head: 'none' }) + k.ray(L[0], L[1], xs, L[1] + hw, 'light', { head: 'none' });
    // the card with the hole (fixed at 1 unit)
    o += `<rect x="${xh - 3}" y="${L[1] - 86}" width="6" height="${86 - HOLE}" fill="#8a8f98"/><rect x="${xh - 3}" y="${L[1] + HOLE}" width="6" height="${86 - HOLE}" fill="#8a8f98"/>`;
    o += k.label(xh, L[1] - 112, 'card with a', { size: 'sm', anchor: 'middle' });
    o += k.label(xh, L[1] - 96, 'square hole', { size: 'sm', anchor: 'middle' });
    o += k.star(...L, 6, { temp: 5200 }) + k.label(L[0], L[1] + 26, 'lamp', { size: 'sm', anchor: 'middle' });
    // the screen (the handle)
    const scr = `<rect x="${f(xs - 3)}" y="${L[1] - 92}" width="6" height="184" rx="2" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>` +
      `<rect x="${f(xs - 1)}" y="${f(L[1] - hw)}" width="4" height="${f(2 * hw)}" ${gold(clamp(1 / (d * d), 0.12, 1))}/>`;
    o += handle('screen', 'the screen: left and right arrow keys move it', scr + grab(xs, L[1], 26) + `<rect x="${f(xs - 16)}" y="${L[1] - 92}" width="32" height="184" fill="transparent"/>`);
    const near = xs < L[0] + U * 1.7;
    o += k.label(xs + (near ? 6 : 0), L[1] - (near ? 128 : 100), 'screen: drag me', { size: 'sm', anchor: near ? 'start' : xs > 400 ? 'end' : 'middle', color: 'ink' });
    // the distance axis
    const ya = 254;
    o += k.ray(L[0], ya, L[0] + U * 4 + 12, ya, 'line', { head: 'none' });
    for (let i = 0; i <= 4; i++) o += k.ray(L[0] + U * i, ya, L[0] + U * i, ya + 5, 'line', { head: 'none' }) + k.label(L[0] + U * i, ya + 20, i ? `${i}` : '0', { size: 'sm', anchor: 'middle', halo: false });
    o += k.label(L[0] + U * 4 + 12, ya + 38, 'distance from the lamp (hole = 1)', { size: 'sm', anchor: 'end' });
    o += `<path d="M${f(xs)},${ya - 7}l-5,-8h10z" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>`;
    // the screen, face-on
    const g0x = G.cx - G.sq * G.n / 2, g0y = G.cy - G.sq * G.n / 2, w = G.sq * d;
    o += k.label(G.cx, 22, 'the screen, face-on', { size: 'md', anchor: 'middle' });
    o += `<rect x="${g0x}" y="${g0y}" width="${G.sq * G.n}" height="${G.sq * G.n}" fill="#fbf8f0" stroke="#8a8f98" stroke-width="1"/>`;
    o += `<rect x="${f(G.cx - w / 2)}" y="${f(G.cy - w / 2)}" width="${f(w)}" height="${f(w)}" ${gold(clamp(1 / (d * d), 0.1, 1))}/>`;
    let gl = '';
    for (let i = 1; i < G.n; i++) gl += `M${g0x + i * G.sq},${g0y}v${G.sq * G.n}M${g0x},${g0y + i * G.sq}h${G.sq * G.n}`;
    o += `<path d="${gl}" stroke="#8a8f98" stroke-width="1" fill="none"/>`;
    o += `<rect x="${f(G.cx - w / 2)}" y="${f(G.cy - w / 2)}" width="${f(w)}" height="${f(w)}" fill="none" stroke="#c98a12" stroke-width="1.6"/>`;
    o += k.label(G.cx, g0y + G.sq * G.n + 22, 'the light lands on the gold patch', { size: 'sm', anchor: 'middle' });
    o += k.label(G.cx, g0y + G.sq * G.n + 38, 'one square = the hole’s size', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const d = s.d, a = d * d;
    return `<p>Screen at <b>${d.toFixed(1)}</b> times the hole’s distance. The light covers <b>${sig(a, 3)} squares</b>, so each square gets</p>` +
      `<p class="ix-eq">${frac('1', `${d.toFixed(1)}<sup>2</sup>`)} = ${frac('1', sig(a, 3))} ≈ <b>${sig(1 / a, 2)}</b> of the light it gets at distance 1</p>` +
      `<p>The total light on the screen never changes: ${sig(a, 3)} squares × ${sig(1 / a, 2)} = all of it.</p>`;
  },
});
