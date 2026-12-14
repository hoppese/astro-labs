// guide/book/ix/angles.js: the interactive figure of the chapter 'Angles and parallax' (tools/guide/book/angles.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, frac, angleArc, sig, R2D } from './kit.js';

// ------------------------------------------------------------------ angles-small-angle
// An eye on the left and a ball you drag nearer or farther; its size on a slider. Drawn to one scale in both directions, so the
// angle on the screen is the true angle. The read-out gives the small-angle rule and, for big angles, how far off it is.
// A generic ball, never the Moon: the Moon's angular size is what the labs measure.
const EYE = [40, 118], PX = 12, DMAX = 36;                               // drawing units per meter
const ballX = (d) => EYE[0] + d * PX;

define('angles-small-angle', {
  title: 'The small-angle rule: drag the ball nearer or farther, and change its size', w: 560, h: 250,
  state: { d: 15, s: 3 },
  sliders: [{ key: 's', label: 'Size of the ball', min: 1, max: 8, step: 0.1, fmt: (v) => `${v.toFixed(1)} m` }],
  drag(h, p, s) { s.d = +clamp((p.x - EYE[0]) / PX, 5, DMAX).toFixed(0); },
  key(h, d, s) { s.d = clamp(s.d + d, 5, DMAX); },
  render(s) {
    const k = kk(s), x = ballX(s.d), r = s.s * PX / 2, T = [x, EYE[1] - r], B = [x, EYE[1] + r];
    let o = '';
    // a piece of the circle round the eye, through the ball: the size is (nearly) a piece of it
    const ca = Math.min(24, Math.asin(Math.min(1, 96 / (s.d * PX))) * R2D);
    o += k.arc(...EYE, s.d * PX, -ca, ca, { kind: 'guide' });
    const cx_ = EYE[0] + s.d * PX * Math.cos(ca / R2D);
    o += k.label(cx_ + (x > 330 ? -8 : 8), EYE[1] - s.d * PX * Math.sin(ca / R2D) + 4, 'part of a circle round your eye', { size: 'sm', anchor: x > 330 ? 'end' : 'start' });
    o += k.ray(...EYE, ...T, 'sight') + k.ray(...EYE, ...B, 'sight');
    o += k.ray(...EYE, x, EYE[1], 'guide');
    o += k.bracket(EYE[0], EYE[1], x, EYE[1], { off: -(r + 28), label: `distance ${s.d} m`, lo: -18, size: 'md' });
    // the eye
    o += `<path d="M${EYE[0] - 16},${EYE[1]} Q${EYE[0] - 6},${EYE[1] - 11} ${EYE[0] + 6},${EYE[1]} Q${EYE[0] - 6},${EYE[1] + 11} ${EYE[0] - 16},${EYE[1]}Z" fill="#fff" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.4"/>` +
      `<circle cx="${EYE[0] - 3}" cy="${EYE[1]}" r="4" fill="#3d6e8f"/><circle cx="${EYE[0] - 3}" cy="${EYE[1]}" r="1.8" fill="#10161d"/>`;
    o += k.label(EYE[0] - 5, EYE[1] + 30, 'your eye', { size: 'md', anchor: 'middle' });
    o += angleArc(k, EYE, T, B, 60, { label: 'θ', lr: 76 });
    // the ball: a plain rubber ball, with a highlight
    const gid = k.id('ball');
    o += handle('ball', 'the ball: left and right arrow keys move it farther or nearer',
      `<defs><radialGradient id="${gid}" cx="0.35" cy="0.32" r="0.75"><stop offset="0" stop-color="#f08a6a"/><stop offset="0.6" stop-color="#c8553d"/><stop offset="1" stop-color="#7a2c1d"/></radialGradient></defs>` +
      `<circle cx="${f(x)}" cy="${EYE[1]}" r="${f(r)}" fill="url(#${gid})"/>` + grab(x, EYE[1], Math.max(24, r + 6)));
    o += k.bracket(...T, ...B, { off: r + 12, label: `${s.s.toFixed(1)} m`, lo: 30, size: 'md' });
    o += k.label(x, EYE[1] - r - 12, 'ball', { size: 'md', anchor: 'middle' });
    o += k.label(10, 242, 'side view · drawn to scale: the angle is the true angle', { size: 'sm' });
    return o;
  },
  readout(s) {
    const rad = s.s / s.d, deg = rad * R2D, tru = 2 * Math.atan(s.s / 2 / s.d) * R2D, off = Math.abs(deg - tru) / tru * 100;
    const inDeg = deg >= 1 ? `${sig(deg, deg >= 10 ? 3 : 2)}°` : `${sig(deg, 2)}°, or ${sig(deg * 60, 2)}′`;
    return `<p class="ix-eq">θ = ${frac('size', 'distance')} = ${frac(s.s.toFixed(1) + ' m', s.d + ' m')} = <b>${sig(rad, 2)} radian</b></p><p>In degrees: ${sig(rad, 2)} × 57.3 = <b>${inDeg}</b></p>` +
      (off >= 1 ? `<p>The true angle is ${sig(tru, 3)}°: the rule is off by ${sig(off, 2)}% here, because the angle is big. It works best for small angles.</p>`
        : `<p>The rule is good to better than 1% here: the angle is small.</p>`);
  },
});
