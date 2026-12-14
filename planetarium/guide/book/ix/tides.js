// guide/book/ix/tides.js: the interactive figure of the chapter 'Tides' (tools/guide/book/tides.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, at, dirTo, sig } from './kit.js';

// ------------------------------------------------------------------ tides-spring-neap
// From above the North Pole, the Sun far off to the left. Drag the Moon round its orbit. The ocean (blue) is stretched by the
// Moon's tide and, a little under half as much, by the Sun's: both bulges line up at new and full Moon (spring tides) and
// fight at the quarters (neap tides). Qualitative: the bulges are drawn millions of times too tall.
const E = [356, 180], RE = 46, RO = 138, AM = 24, AS = 0.46 * AM, R0 = RE + 8;
const phase = (a) => {             // a: the Moon's screen angle from the Earth; the Sun is at 180 (left)
  const d = ((a % 360) + 360) % 360;
  const names = [[0, 'full Moon'], [45, 'waning gibbous'], [90, 'third quarter'], [135, 'waning crescent'], [180, 'new Moon'],
    [225, 'waxing crescent'], [270, 'first quarter'], [315, 'waxing gibbous'], [360, 'full Moon']];
  let best = names[0];
  for (const n of names) if (Math.abs(d - n[0]) < Math.abs(d - best[0])) best = n;
  return best[1];
};

define('tides-spring-neap', {
  title: 'Spring and neap tides: drag the Moon round the Earth; the Sun is far off to the left',
  w: 600, h: 360,
  state: { a: 300, sep: false },
  toggles: [{ key: 'sep', label: 'Show the Moon’s and the Sun’s tides separately' }],
  drag(h, p, s) { s.a = Math.round(((dirTo(E, [p.x, p.y]) % 360) + 360) % 360); },
  key(h, d, s) { s.a = ((s.a + d * 5) % 360 + 360) % 360; },
  render(s) {
    const k = kk(s), M = at(E[0], E[1], RO, s.a);
    const shape = (am, as, r0) => {
      let d = '';
      for (let i = 0; i <= 120; i++) {
        const t = i * 3, r = r0 + am * Math.cos(2 * (t - s.a) * Math.PI / 180) + as * Math.cos(2 * (t - 180) * Math.PI / 180);
        const [x, y] = at(E[0], E[1], r, t); d += (i ? 'L' : 'M') + f(x) + ',' + f(y);
      }
      return d + 'Z';
    };
    let o = '';
    // sunlight from the left
    for (const y of [70, 125, 235, 290]) o += k.ray(96, y, 170, y, 'light');
    o += k.sun(30, E[1], 26) + k.label(30, E[1] + 50, 'Sun', { size: 'md', anchor: 'middle' });
    o += k.label(30, E[1] + 68, 'far away', { size: 15, weight: 400, color: 'muted', anchor: 'middle' });
    o += k.orbit(...E, RO, { arrow: 45 });
    o += `<path d="${shape(AM, AS, R0)}" fill="#3a7bd5" fill-opacity="0.32" stroke="#3a7bd5" stroke-width="1.6"/>`;
    if (s.sep) {
      o += `<path d="${shape(AM, 0, R0)}" fill="none" stroke="#7a8794" stroke-width="1.4" stroke-dasharray="5 4"/>`;
      o += `<path d="${shape(0, AS, R0)}" fill="none" stroke="#c98a12" stroke-width="1.4" stroke-dasharray="2 3"/>`;
    }
    o += k.earth(...E, RE, { lat: 90, sun: 180 });
    o += handle('moon', 'the Moon: arrow keys move it round its orbit',
      k.moon(M[0], M[1], 12, { top: true, sun: 180 }) + grab(M[0], M[1], 26));
    const lp = at(E[0], E[1], RO + 40, s.a);
    o += k.label(lp[0], lp[1] + 5, 'Moon', { size: 'md', anchor: 'middle' });
    o += k.label(590, 20, 'from above the North Pole', { size: 15, weight: 400, color: 'muted', anchor: 'end' });
    o += k.label(590, 38, 'bulges millions of times too tall', { size: 15, weight: 400, color: 'muted', anchor: 'end' }) + k.label(590, 56, 'not to scale', { size: 15, weight: 400, color: 'muted', anchor: 'end' });
    if (s.sep) {
      o += `<path d="M14,22h26" stroke="#7a8794" stroke-width="1.6" stroke-dasharray="5 4"/>` + k.label(46, 27, 'the Moon’s tide', { size: 15, weight: 400, color: 'muted' });
      o += `<path d="M14,42h26" stroke="#c98a12" stroke-width="1.6" stroke-dasharray="2 3"/>` + k.label(46, 47, 'the Sun’s tide', { size: 15, weight: 400, color: 'muted' });
    }
    return o;
  },
  readout(s) {
    const d = (s.a - 180) * Math.PI / 180;            // the angle between the Moon's and the Sun's directions
    const range = Math.sqrt(1 + 0.46 * 0.46 + 2 * 0.46 * Math.cos(2 * d));
    const kind = range > 1.35 ? 'spring tides: the Sun’s and the Moon’s bulges line up' : range < 0.65 ? 'neap tides: the two bulges are at right angles and partly cancel' : 'in between';
    return `<p>Moon: <b>${phase(s.a)}</b> · <b>${kind}</b></p>` +
      `<p>Height of the tide: about <b>${sig(range, 2)} ×</b> the Moon’s tide alone</p>`;
  },
});
