// guide/book/ix/earth-moon.js: the interactive figures of the chapter 'Measuring the Earth and the Moon'
// (tools/guide/book/earth-moon.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, at, frac, sig } from './kit.js';

// ------------------------------------------------------------------ earth-moon-proportion
// Eratosthenes's proportion on a made-up planet, 9,000 km round (drawn as a cut, no map: the angles are exaggerated and the
// places made up, so nothing here is the Eratosthenes lab's answer). Sunlight arrives from the right in parallel rays. At city A
// the noon Sun is straight overhead; drag city B north along the planet. The read-out shows the shadow angle θ at B, the
// distance between the cities, and the circumference worked out from them: the same for every B.
const C = [190, 190], R = 128, CIRC = 9000, STICK = 26;
define('earth-moon-proportion', {
  title: 'Eratosthenes on a made-up planet: drag the second city', w: 500, h: 360,
  state: { th: 24 },
  drag(h, p, s) { s.th = Math.round(clamp(Math.atan2(-(p.y - C[1]), p.x - C[0]) * 180 / Math.PI, 8, 60)); },
  key(h, d, s) { s.th = clamp(s.th + d, 8, 60); },
  render(s) {
    const k = kk(s), A = at(...C, R, 0), Bp = at(...C, R, s.th), At = at(...C, R + STICK, 0), Bt = at(...C, R + STICK, s.th);
    let o = '';
    for (let i = 0; i < 8; i++) {                                   // parallel sunlight from the right
      const y = 40 + i * 42, dy = y - C[1];
      const end = Math.abs(dy) < R ? C[0] + Math.sqrt(R * R - dy * dy) : 330;
      o += k.ray(490, y, end, y, 'light', { head: 'none' }) + k.head(Math.max(end, 330) + 12, y, Math.PI, 'light');
    }
    o += k.label(490, 26, 'sunlight, parallel', { size: 'md', anchor: 'end', color: 'light' });
    o += k.earth(...C, R, { cut: true });
    o += k.ray(...C, ...A, 'oncut') + k.ray(...C, ...Bp, 'oncut');
    o += `<path d="M${f(A[0])},${f(A[1])}L${f(At[0])},${f(At[1])}M${f(Bp[0])},${f(Bp[1])}L${f(Bt[0])},${f(Bt[1])}" stroke="currentColor" style="stroke:var(--f-ink,#1f2937)" stroke-width="3" stroke-linecap="round"/>`;
    o += k.ray(...Bt, ...at(...C, R + STICK + 70, s.th), 'guide');                              // the vertical at B, extended
    o += k.ray(Bt[0] + 92, Bt[1], ...Bt, 'light', { width: 2 });                                   // the ray past the stick's top
    o += k.ray(...At, At[0] + 70, At[1], 'guide');
    o += k.arc(...C, 40, 0, s.th, { kind: 'key' }) + k.label(...at(C[0], C[1] + 5, 56, s.th / 2), 'θ', { size: 'md', color: 'dark', halo: '#efe3cc', anchor: 'middle', italic: true });
    o += k.arc(...Bt, 34, 0, s.th, { kind: 'key' }) + k.label(...at(Bt[0], Bt[1] + 5, 50, s.th / 2), 'θ', { size: 'md', color: 'key', anchor: 'middle', italic: true });
    o += k.marker(...A, 5.5) + k.label(A[0] + 10, A[1] + 22, 'city A: Sun overhead', { size: 'sm' });
    o += handle('b', 'city B: arrow keys move it north or south', k.marker(...Bp, 6) + grab(...Bp, 22));
    const bl = at(...C, R - 22, s.th + 6);
    o += k.label(bl[0], bl[1] + 5, 'B', { size: 'md', color: 'dark', halo: '#efe3cc', anchor: 'middle' });
    o += k.label(10, 350, 'a made-up planet, cut through · not to scale', { size: 'sm' });
    return o;
  },
  readout(s) {
    const d = s.th / 360 * CIRC;
    return `<p>The shadow angle at B is <b>θ = ${s.th}°</b>, the same as the angle between the cities at the center. The cities are <b>${sig(d, 3)} km</b> apart.</p>` +
      `<p class="ix-eq">${frac('θ', '360°')} = ${frac('distance', 'circumference')}, so circumference = ${frac('360°', s.th + '°')} × ${sig(d, 3)} km = <b>${sig(360 / s.th * d, 2)} km</b></p>`;
  },
});
