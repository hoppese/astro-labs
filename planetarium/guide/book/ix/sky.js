// guide/book/ix/sky.js: the interactive figures of the chapter 'The sky and the celestial sphere' (tools/guide/book/sky.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, at } from './kit.js';

// A line across a cut through the Earth (centre C, radius R): dark where it lies on the pale cut face, the given kind outside.
// (The same idea as guide.js's cutRay, which kit.js does not export.)
function cutRay(k, p, q, C, R, kind = 'line') {
  const dx = q[0] - p[0], dy = q[1] - p[1], fx = p[0] - C[0], fy = p[1] - C[1], a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * a * c, pt = (t) => [p[0] + dx * t, p[1] + dy * t];
  const seg = (t0, t1, kd) => t1 - t0 > 1e-6 ? k.ray(...pt(t0), ...pt(t1), kd, { head: 'none' }) : '';
  if (disc <= 0) return seg(0, 1, kind);
  const t1 = clamp((-b - Math.sqrt(disc)) / (2 * a), 0, 1), t2 = clamp((-b + Math.sqrt(disc)) / (2 * a), 0, 1);
  const inside = kind === 'guide'
    ? (t2 - t1 > 1e-6 ? `<line x1="${f(pt(t1)[0])}" y1="${f(pt(t1)[1])}" x2="${f(pt(t2)[0])}" y2="${f(pt(t2)[1])}" stroke="#2a323d" stroke-opacity="0.7" stroke-width="1.1" stroke-dasharray="2 4" stroke-linecap="round"/>` : '')
    : seg(t1, t2, 'oncut');
  return seg(0, t1, kind) + inside + seg(t2, 1, kind);
}
const latTxt = (v) => v > 0 ? `${v}° N` : v < 0 ? `${-v}° S` : '0° (the equator)';

// ------------------------------------------------------------------ sky-pole-latitude
// A cut through the Earth (no map: a map would put real places at real angles). You stand at a latitude you choose, by
// dragging yourself round the Earth or with the slider. Your horizon is the tangent at your feet; the direction to the
// celestial pole is parallel to the axis everywhere (the pole is very far away). The angle between them is your latitude.
// It starts at 30° N, a made-up place, so nothing here is the Polaris lab's answer.
const C = [180, 180], R = 108;
define('sky-pole-latitude', {
  title: 'Your latitude and the height of the celestial pole: drag yourself round the Earth', w: 500, h: 336,
  state: { lat: 30 },
  sliders: [{ key: 'lat', label: 'Your latitude', min: -30, max: 90, step: 1, fmt: latTxt }],
  drag(h, p, s) { s.lat = Math.round(clamp(Math.atan2(-(p.y - C[1]), p.x - C[0]) * 180 / Math.PI, -30, 90)); },
  key(h, d, s) { s.lat = clamp(s.lat + d, -30, 90); },
  render(s) {
    const k = kk(s), Y = at(...C, R, s.lat);
    let o = k.earth(...C, R, { cut: true });
    o += cutRay(k, [C[0] - R - 14, C[1]], [C[0] + R + 14, C[1]], C, R, 'guide') + k.label(C[0] - R + 10, C[1] - 7, 'equator', { size: 'md', color: 'dark', halo: '#efe3cc' });
    o += cutRay(k, [C[0], C[1] + R + 22], [C[0], C[1] - R - 40], C, R, 'line') + k.label(C[0] + 8, C[1] + R + 18, 'axis', { size: 'md' });
    o += k.ray(...C, ...Y, 'oncut');
    // your horizon (the tangent at your feet) and the direction to the celestial pole (parallel to the axis)
    const n = at(0, 0, 1, s.lat + 90);
    o += k.ray(Y[0] - n[0] * 120, Y[1] - n[1] * 120, Y[0] + n[0] * 120, Y[1] + n[1] * 120, 'line', { head: 'none', width: 1.8 });
    const hl = [Y[0] - n[0] * 124, Y[1] - n[1] * 124];
    o += k.label(hl[0] + (n[0] > 0 ? -4 : 4), hl[1] + 16, 'your horizon', { size: 'md', anchor: n[0] > 0 ? 'end' : 'start' });
    const top = Math.max(26, Y[1] - 112);
    o += k.ray(...Y, Y[0], top, 'key') + k.label(Y[0] + 9, top + 10, 'to the celestial pole', { size: 'md', color: 'key' });
    if (s.lat > 2) o += k.arc(...Y, 44, s.lat + 90, 90, { kind: 'key' }) + k.label(Y[0] - 22, Y[1] - 50, `${s.lat}°`, { size: 'md', anchor: 'end', color: 'key' });
    if (Math.abs(s.lat) > 2) o += k.arc(...C, 34, 0, s.lat, { kind: 'key' }) + k.label(...at(C[0], C[1] + 4, 50, s.lat / 2), 'latitude', { size: 'md', color: 'dark', halo: '#efe3cc' });
    o += handle('you', 'you: arrow keys move you north or south', k.marker(...Y, 6) + grab(...Y, 22));
    const yl = at(...C, R + 26, s.lat - 12);
    o += k.label(yl[0], yl[1] + 5, 'you', { size: 'md', anchor: 'middle' });
    o += k.label(10, 20, 'a cut through the Earth · not to scale', { size: 'sm' });
    return o;
  },
  readout(s) {
    if (s.lat < 0) return `<p>At ${latTxt(s.lat)} the north celestial pole is <b>${-s.lat}° below</b> your horizon: you can never see Polaris. The south celestial pole is ${-s.lat}° up in the south.</p>`;
    const extra = s.lat === 90 ? ' At the North Pole it is straight overhead.' : s.lat === 0 ? ' On the equator it sits on the horizon.' : '';
    return `<p>Your latitude: <b>${latTxt(s.lat)}</b>. The north celestial pole stands <b>${s.lat}°</b> above your north horizon.${extra}</p>`;
  },
});
