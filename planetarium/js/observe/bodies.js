// observe/bodies.js: which planets, moons and small bodies a frame holds, from the planetarium's own ephemeris (ephem.js, orient.js): their
// places at the start and the end of the exposure, magnitudes, how each is turned and lit, which moons are in front, behind or in shadow.
// Turned into plain numbers for the worker (discs.js draws the discs, model.js the points). On the page only. THE SUN IS NEVER IN THE LIST.
import { AU_KM, DEG, unit, sub, dot, len } from '../astro.js';
import { state } from '../state.js';
import { makeFrame } from '../skyframe.js';
import { compute } from '../ephem.js';
import { bodyAxes, figure, grsEast, GRS_MAP_EAST } from '../orient.js';
import { cameraBasis } from './model.js';

/** How each body reflects sunlight in blue, green (V), red and near infrared (B 438, V 545, Rc 641, Ic 798 nm), which gives its color through a camera's
 *  filters: geometric albedos of Mallama, Krobusek and Pavlov 2017 (Icarus 282, 19; arXiv:1609.05048, table 7). The Moon: from its mean color,
 *  B-V 0.92 and V-R about 0.5 (Allen's Astrophysical Quantities), relative to V. ASSUMED. gamma: map numbers to light. The Moon's 1.1 makes the
 *  highlands about twice as bright as the seas (their real albedos are near 0.13 and 0.07); Jupiter's 1.2 makes its zones about 1.6 times its belts. */
export const DISCS = {
  Moon: { refl: [0.78, 1, 1.15, 1.35], light: 'lunar', gamma: 1.1, map: 'moon.webp', relief: 'moon-n.webp' },
  Mercury: { refl: [0.105, 0.142, 0.158, 0.180], light: 'lunar', map: 'mercury-s.webp' },
  Venus: { refl: [0.658, 0.689, 0.658, 0.640], light: 'gas' },              // (in visible light its clouds are blank)
  Mars: { refl: [0.088, 0.170, 0.250, 0.285], light: 'mars', map: 'mars-s.webp' },
  Jupiter: { refl: [0.443, 0.538, 0.513, 0.389], light: 'gas', gamma: 1.2, map: 'jupiter-s.webp', graphic: true },
  Saturn: { refl: [0.339, 0.499, 0.646, 0.543], light: 'gas', map: 'saturn-s.webp', graphic: true, rings: true },
  Uranus: { refl: [0.561, 0.488, 0.264, 0.089], light: 'gas', map: 'uranus-s.webp', graphic: true },
  Neptune: { refl: [0.562, 0.442, 0.226, 0.072], light: 'gas', map: 'neptune-s.webp', graphic: true },
};
/** B-V of the bodies drawn as points (Astronomical Almanac values for the large moons, rounded); 0.7 for the rest, a little redder than the Sun. */
const POINT_BV = { Io: 1.15, Europa: 0.87, Ganymede: 0.83, Callisto: 0.86, Titan: 1.28, Triton: 0.72, Pluto: 0.87 };

/** The planetarium's bodies at an instant for the place in use, without touching what the sky is showing. */
export function bodiesAt(ms) {
  const frame = makeFrame(ms, state.loc);
  if (!state.fx.aberration) { frame.beta = [0, 0, 0]; frame.aberration = false; }
  return { frame, bodies: compute(frame, state.lightTime, frame.aberration) };
}
/** The catalog direction (as the mount and the star catalogs use it) of an apparent one: annual aberration taken off. */
const catalogVec = (u, frame) => unit([u[0] - frame.beta[0], u[1] - frame.beta[1], u[2] - frame.beta[2]]);

/** What a frame centred on J2000 unit vector c, `rad` radians in radius, top side at position angle pa, holds between t0 and t1 (ms):
 *  {discs, points: {n, vec0, vec1, v, bv}, seen: {id: {diam (arcsec), mag}}}. */
export function gatherBodies(c, rad, pa, t0, t1) {
  const { frame, bodies } = bodiesAt(t0), end = t1 - t0 > 500 ? bodiesAt(t1) : { frame, bodies };
  const discs = [], pts = { n: 0, vec0: [], vec1: [], v: [], bv: [] }, seen = {}, cb = cameraBasis(c, pa);
  const place = (b) => { const e = end.bodies.byId[b.id] || b; return { vec0: catalogVec(b.u, frame), vec1: catalogVec(e.u, end.frame) }; };
  const apart = (v) => Math.atan2(len(sub(v, c)), 1);                      // (small angles: near enough)
  const point = (b, mag) => { const { vec0, vec1 } = place(b); if (apart(vec0) > rad + 0.001 || !(mag < 21)) return; pts.n++; pts.vec0.push(...vec0); pts.vec1.push(...vec1); pts.v.push(mag); pts.bv.push(POINT_BV[b.id] ?? 0.7); };
  const moon = bodies.byId.Moon;
  for (const b of bodies.list) {
    if (b.kind === 'sun' || b.id === 'Sun') continue;
    const behindMoon = b !== moon && Math.acos(Math.min(1, dot(b.u, moon.u))) < moon.angRadius * DEG, d = DISCS[b.id];
    if (behindMoon) continue;
    if (d) {
      const at = place(b);
      // glare reaches in from outside the frame: from the Moon over three degrees, from a planet over a quarter of one
      if (apart(at.vec0) < rad + b.angRadius * DEG + (b.id === 'Moon' ? 3 : 0.25) * DEG) {
        const tt = b.ttSeen, ax = bodyAxes(b.id, tt), fig = figure(b.id), r = b.radiusKm, km = r / AU_KM;
        const o = { id: b.id, ...at, mag: b.mag, refl: d.refl, angR: b.angRadius * DEG, ratio: fig.map((x) => x / r), ax, sun: unit(b.toSun), light: d.light, gamma: d.gamma || 2.2, map: d.map || null, relief: d.relief || null, graphic: !!d.graphic, rings: !!d.rings, lonOff: b.id === 'Jupiter' ? -(grsEast(tt) - GRS_MAP_EAST) / 360 : 0, front: [] };
        const toBody = (v) => [dot(v, ax.x), dot(v, ax.y), dot(v, ax.z)], S = toBody(o.sun), sh = [];
        for (const m of b.moons) {
          if (m.transit) { const off = sub(m.u, b.u); o.front.push({ id: m.id, right: dot(off, cb.right), up: dot(off, cb.up), angR: m.angRadius * DEG, mag: m.mag, bv: POINT_BV[m.id] ?? 0.7 }); }
          const p = toBody(m.rel).map((x) => x / km), h = dot(p, S);
          if (h > 0 && len([p[0] - h * S[0], p[1] - h * S[1], p[2] - h * S[2]]) < (d.rings ? 2.3 : 1.1)) sh.push([...p, m.radiusKm / r]);
        }
        if (sh.length) { o.shadows = sh; o.alphaSun = 695700 / AU_KM / len(b.toSun); }
        discs.push(o);
        seen[b.id] = { diam: 2 * b.angRadius * 3600, mag: b.mag };
      }
    } else if (b.kind !== 'comet') point(b, b.mag);                        // (a comet's magnitude is its whole coma's: not a point)
    for (const m of b.moons) {
      const share = m.behind ? m.occFrac : 1;                              // the part of it not hidden behind the planet
      if (!m.transit && share > 0.01) point(m, m.mag - 2.5 * Math.log10(share));
    }
  }
  return { discs, points: pts, seen };
}
