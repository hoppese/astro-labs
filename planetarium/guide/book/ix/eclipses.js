// guide/book/ix/eclipses.js: the interactive figures of the chapter 'Eclipses' (tools/guide/book/eclipses.html).
// Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, clamp, at } from './kit.js';

// ------------------------------------------------------------------ eclipses-nodes
// One idea: eclipse seasons. Left, from above: the Earth goes round the Sun over a (made-up) year; the Moon's tilted orbit keeps
// its line of nodes pointing the same way in space (its slow turning over 18.6 years is left out). Right, from the side: the
// Sun, the new Moon, the Earth and the full Moon, with the Moon's height above or below the Earth's orbit plane (much
// exaggerated). An eclipse happens only when a new or full Moon falls near a node, which happens in two seasons half a year
// apart. The months are model months, not calendar dates, so nothing here predicts a real eclipse.
const S = [150, 160], RE = 112, RM = 34, NODE = 20;            // the Sun; the Earth's orbit; the Moon's orbit (drawn big); the node line's direction (°)
const B = { x: 330, y: 20, w: 420, h: 270 }, YE = 150, K = 62; // the side view; its ecliptic line; the height scale (drawing units for the full tilt)
const LIM = 16;                                                  // |height| below which the shadows meet (drawing units)
const lat = (dir) => Math.sin((dir - NODE) * Math.PI / 180);   // the Moon's height above the ecliptic, as a fraction of the most it can be, at screen direction dir
define('eclipses-nodes', {
  title: 'Eclipse seasons: drag the Earth round the Sun and watch where the new and full Moons fall', w: 760, h: 320,
  panes: [[0, 0, 316, 320], [322, 0, 438, 320]], stackBelow: 640,
  state: { th: 60 },                      // starts out of season, with the Earth clear of the notes at the bottom left
  sliders: [{ key: 'th', label: 'Time of year (model)', min: 0, max: 360, step: 2, fmt: (v) => `month ${Math.floor(((v + 360 - 250) % 360) / 30) + 1}` }],
  drag(h, p, s) { s.th = Math.round(((Math.atan2(-(p.y - S[1]), p.x - S[0]) * 180 / Math.PI + 360) % 360) / 2) * 2; },
  key(h, d, s) { s.th = ((s.th + 2 * d) % 360 + 360) % 360; },
  render(s) {
    const k = kk(s), E = at(...S, RE, s.th), toSun = (s.th + 180) % 360;
    const N = at(...E, RM, toSun), F = at(...E, RM, s.th);     // the new Moon (toward the Sun) and the full Moon (away)
    let o = '';
    // ---- from above
    o += k.label(12, 22, 'from above', { size: 'md' });
    o += k.orbit(...S, RE, { arrow: 60 });
    o += k.sun(...S, 22);
    // the Moon's orbit: the half above the Earth's orbit plane solid, the half below dashed; the line of nodes through the Earth
    const arcPath = (lo) => { let d = ''; for (let a = lo; a <= lo + 180; a += 6) { const q = at(...E, RM, a); d += (a === lo ? 'M' : 'L') + f(q[0]) + ',' + f(q[1]); } return d; };
    o += `<path d="${arcPath(NODE)}" fill="none" stroke="#8a94a3" stroke-width="1.6"/>`;
    o += `<path d="${arcPath(NODE + 180)}" fill="none" stroke="#8a94a3" stroke-width="1.6" stroke-dasharray="1.5 3.5" stroke-linecap="round"/>`;
    const n1 = at(...E, RM + 16, NODE), n2 = at(...E, RM + 16, NODE + 180);
    o += k.ray(...n2, ...n1, 'key', { head: 'none', width: 1.8 });
    o += k.ray(...E, ...at(...E, RE - 30, toSun), 'guide');
    o += handle('earth', 'the Earth: arrow keys move it round its orbit', k.earth(...E, 11, { lat: 90, sun: toSun }) + grab(...E, 22));
    o += k.moon(...N, 6, { top: true, sun: toSun }) + k.moon(...F, 6, { top: true, sun: toSun });
    o += k.label(12, 284, 'line of nodes', { size: 'sm', color: 'key' }) + k.label(12, 300, 'Moon’s orbit: solid above the plane, dotted below', { size: 'sm' }) + k.label(12, 316, '(drawn far too big)', { size: 'sm' });
    // ---- from the side: the Sun far to the left, the Earth, the new Moon between, the full Moon beyond
    const { x, y, w, h } = B, ex = x + 300, hn = K * lat(toSun), hf = -hn;   // screen up is "north of the Earth's orbit plane"
    o += k.label(x + 8, y + 2, 'side view: the Sun, the Moon, the Earth', { size: 'md' });
    o += k.ray(x + 4, YE, x + w, YE, 'guide', { head: 'none' }) + k.label(x + 72, YE - 8, 'plane of the Earth’s orbit', { size: 'sm' });
    o += k.sun(x + 20, YE, 30, { glow: false });
    const EARTH = 16, MOON = 6, mxN = ex - 62, mxF = ex + 62;
    // the Earth's umbra (a tapering wedge to the right) and the new Moon's umbra (a cone toward the Earth)
    o += `<path d="M${ex},${YE - EARTH} L${ex + 104},${YE - 9} L${ex + 104},${YE + 9} L${ex},${YE + EARTH} Z" fill="#7b8494" fill-opacity="0.5"/>`;
    const nyN = YE - hn, nyF = YE - hf;
    o += `<path d="M${mxN},${f(nyN - MOON)} L${ex + 4},${f(nyN - 1)} L${ex + 4},${f(nyN + 1)} L${mxN},${f(nyN + MOON)} Z" fill="#7b8494" fill-opacity="0.5"/>`;
    o += k.earth(ex, YE, EARTH, { lon: 20, lat: 10, sun: 180 });
    const solar = Math.abs(hn) < LIM, lunar = solar;
    o += k.moon(mxN, nyN, MOON, { sun: 180, lit: 0.5 }) + k.moon(mxF, nyF, MOON, { sun: 180, lit: 0.5 });
    if (lunar) o += `<circle cx="${mxF}" cy="${f(nyF)}" r="${MOON}" fill="#7a2a14" fill-opacity="0.55"/>`;
    o += k.label(mxN, nyN + (hn > 0 ? -14 : 22), 'new Moon', { size: 'sm', anchor: 'middle', color: solar ? 'key' : 'muted' });
    o += k.label(mxF + 4, nyF + (hf > 0 ? -14 : 22), 'full Moon', { size: 'sm', anchor: 'middle', color: lunar ? 'key' : 'muted' });
    o += k.label(ex, YE + EARTH + 20, 'Earth', { size: 'sm', anchor: 'middle' });
    o += k.label(x + w, y + h + 14, 'heights much exaggerated · not to scale', { size: 'sm', anchor: 'end' });
    return o;
  },
  readout(s) {
    const hn = lat((s.th + 180) % 360);
    if (Math.abs(K * hn) < LIM) return `<p><b>Eclipse season.</b> The line of nodes points nearly at the Sun, so eclipses can happen: the new Moon can pass in front of the Sun ` +
      `(a <b>solar eclipse</b>) and the full Moon through the Earth’s shadow (a <b>lunar eclipse</b>).</p>`;
    return `<p><b>No eclipse this month.</b> The new Moon passes ${hn > 0 ? 'above' : 'below'} the Sun as seen from the Earth, and the full Moon passes ${hn > 0 ? 'below' : 'above'} the Earth’s shadow. Move on through the year until the line of nodes points at the Sun.</p>`;
  },
});
