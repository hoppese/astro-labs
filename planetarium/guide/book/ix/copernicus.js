// guide/book/ix/copernicus.js: the interactive figure of the chapter 'Copernicus, Galileo and the phases of Venus'
// (tools/guide/book/copernicus.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, handle, grab, f, sig, D2R, R2D, at, dirTo, skybox } from './kit.js';

// ------------------------------------------------------------------ copernicus-venus
// From above: the Sun, the Earth held still below it, Venus on its orbit (drag it). Right: Venus through a telescope, its size
// set by its distance from the Earth and its phase by the angle at Venus between the Sun and the Earth. The orbit is drawn at a
// MADE-UP size (0.6 of the Earth's), and no angles or arcseconds are shown: Venus's elongation and sizes are the labs' answers.
const S = [180, 160], RV = 84, RE = 140, E = [S[0], S[1] + RE], RATIO = RV / RE;
function look(a) {
  const V = at(...S, RV, a), d = Math.hypot(V[0] - E[0], V[1] - E[1]) / RE;     // distance from the Earth, in Earth-orbit radii
  const u = dirTo(V, S) * D2R, w = dirTo(V, E) * D2R, lit = (1 + Math.cos(u - w)) / 2;
  const el = Math.abs(((dirTo(E, V) - 90 + 540) % 360) - 180);                     // angle from the Sun in our sky (not shown)
  return { V, d, lit, el, east: V[0] < S[0] };
}
const DMIN = 1 - RATIO, ELMAX = Math.asin(RATIO) * R2D;

define('copernicus-venus', {
  title: 'Venus round the Sun: drag Venus and watch its phase and size through a telescope', w: 760, h: 340,
  panes: [[0, 0, 400, 340], [400, 0, 360, 340]], stackBelow: 620,
  state: { a: 165 },                     // starts beside the Sun, part lit (at 60 the size read-out would say 1.0 times)
  drag(h, p, s) { s.a = Math.round((Math.atan2(-(p.y - S[1]), p.x - S[0]) * R2D + 360) % 360); },
  key(h, d, s) { s.a = (s.a + d + 360) % 360; },
  render(s) {
    const k = kk(s), L = look(s.a);
    let o = k.orbit(...S, RV, { arrow: 135 });
    o += k.ray(...E, ...L.V, 'sight');
    o += k.sun(...S, 16) + k.label(S[0] + 22, S[1] + 5, 'Sun', { size: 'md' });
    o += k.earth(...E, 11, { lat: 90, sun: 90 }) + k.label(E[0] + 18, E[1] + 5, 'Earth', { size: 'md' });
    o += handle('venus', 'Venus: arrow keys move it round its orbit', k.venus(...L.V, 8, { sun: dirTo(L.V, S), lit: 0.5 }) + grab(...L.V, 24));
    o += k.label(L.V[0], L.V[1] - 16, 'Venus', { size: 'md', anchor: 'middle' });
    o += k.label(10, 332, 'from above · orbit at a made-up size · not to scale', { size: 'sm' });
    // the telescope view
    const cx = 580, cy = 160, R = 120, cid = k.id('eye');
    o += `<defs><clipPath id="${cid}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>`;
    o += `<g clip-path="url(#${cid})">` + skybox(k, cx - R, cy - R, 2 * R, 2 * R) + '</g>';
    o += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#3a4a63" stroke-width="2"/>`;
    const glare = L.el < 0.12 * ELMAX;
    if (!glare) o += k.venus(cx, cy, 15 / L.d, { sun: L.east ? 0 : 180, lit: L.lit });
    else o += k.label(cx, cy + 5, 'lost in the Sun’s glare', { size: 'md', color: 'onsky', halo: false, anchor: 'middle' });
    o += k.label(cx, cy + R + 26, 'through a telescope (the same zoom throughout)', { size: 'sm', anchor: 'middle' });
    o += k.label(cx, 22, L.east ? 'evening sky: the Sun is off to the right' : 'morning sky: the Sun is off to the left', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const L = look(s.a), far = L.d > 1;
    let where = far ? 'on the far side of the Sun' : 'on our side of the Sun';
    if (L.d > 1.55) where = 'behind the Sun: superior conjunction';
    else if (L.d < DMIN + 0.05) where = 'between us and the Sun: inferior conjunction';
    else if (Math.abs(L.el - ELMAX) < 1.2) where = `as far from the Sun in our sky as it gets: greatest ${L.east ? 'eastern' : 'western'} elongation`;
    return `<p>Venus is ${where}. We see <b>${f(L.lit * 100, 0)}%</b> of its face lit.</p>` +
      `<p>It is ${sig(L.d, 2)} times the Earth–Sun distance from us, so it looks <b>${sig((1 + RATIO) / L.d, 2)} times as wide</b> as at its farthest.</p>`;
  },
});
