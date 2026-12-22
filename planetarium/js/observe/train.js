// observe/train.js: the state of the optical train that leaves its mark on every frame: dust, where the tube's axis falls, and which of the sensor's own
// marks are switched on. Pure. The state is a small JSON object kept with the page's settings; trainOf() makes of it what the image model reads
// (model.js dustOnSensor). A frame keeps the train it was taken with, so a flat stays what it was when the dust has since moved.
import { rng, mixSeed, dustOnSensor } from './model.js';
import { TELESCOPE, AMP_GLOW, DUST_PLACES, cameraById, optics } from './equipment.js';

export const MAX_DUST = 16;
/** This camera's own number: the same camera always has the same hot pixels, sensitivities and pattern. */
export const cameraSeed = (id) => { let s = 0; for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0; return mixSeed(s, 77); };

/** A new speck: { where, u, v (its shadow's place, fractions of the sensor's half width and height), size (mm) }. n: its number, which decides where it lands. */
export function speck(where, n, near = null) {
  const r = rng(mixSeed(n + 1, 4099)), p = DUST_PLACES.find((d) => d.id === where) || DUST_PLACES[0], [a, b] = p.size, u = 1.7 * (r() - 0.5), v = 1.7 * (r() - 0.5);
  return { where: p.id, u: near ? near[0] : u, v: near ? near[1] : v, size: a + (b - a) * r() };
}
export const newTrain = () => ({ dust: [speck('window', 1, [0.13, -0.17]), speck('window', 2, [-0.17, 0.2]), speck('window', 3), speck('window', 4), speck('filter', 5, [-0.42, 0.3]), speck('filter', 6, [0.6, -0.5]), speck('reducer', 7, [0.2, 0.3])], n: 7, axis: [0.3, -0.2], glow: true, hot: true });
/** A state from storage, made safe. */
export function cleanTrain(s) {
  const d = newTrain(); if (!s || typeof s !== 'object') return d;
  const num = (x) => typeof x === 'number' && Number.isFinite(x);
  return { dust: Array.isArray(s.dust) ? s.dust.filter((x) => x && DUST_PLACES.some((p) => p.id === x.where) && num(x.u) && num(x.v) && num(x.size) && x.size > 0).slice(0, MAX_DUST) : d.dust, n: num(s.n) ? s.n : d.n,
    axis: Array.isArray(s.axis) && num(s.axis[0]) && num(s.axis[1]) ? [s.axis[0], s.axis[1]] : d.axis, glow: s.glow !== false, hot: s.hot !== false };
}
export const addDust = (s, where) => (s.dust.length >= MAX_DUST ? s : { ...s, dust: [...s.dust, speck(where, s.n + 1)], n: s.n + 1 });
/** Every speck somewhere else (a puff of air that only moved the dust). */
export const moveDust = (s) => ({ ...s, n: s.n + s.dust.length, dust: s.dust.map((d, k) => ({ ...speck(d.where, s.n + 1 + k), size: d.size })) });
/** Focusing moves the C14's main mirror, which leans a little on its slide: the light's axis falls elsewhere on the sensor, by up to about half a millimeter. ASSUMED size */
export function refocus(s) { const r = rng(mixSeed(s.n + 1, 8191)), a = 2 * Math.PI * r(), q = 0.35 + 0.35 * r(); return { ...s, n: s.n + 1, axis: [q * Math.cos(a), q * Math.sin(a)] }; }

/** The train as the image model reads it, for a camera, a reducer and the camera's angle. */
export function trainOf(s, camId, reducer, angle) {
  const cam = cameraById(camId), o = optics(camId, reducer, 1), hw = cam.w * cam.pix / 2000, hh = cam.h * cam.pix / 2000;
  const dust = s.dust.map((d) => ({ where: d.where, x: d.u * hw, y: d.v * hh, size: d.size, dist: DUST_PLACES.find((p) => p.id === d.where).dist(o.reducer.id) }));
  return { seed: cameraSeed(camId), dust, axis: [...s.axis], angle: +angle || 0, fRatio: o.fRatio, obstruction: TELESCOPE.obstruction / TELESCOPE.aperture, glow: s.glow ? AMP_GLOW[camId] || null : null, hot: s.hot };
}
/** The shadow of a typical speck at each place: diameter in mm and in (unbinned) pixels, for the panel. */
export function shadowSizes(camId, reducer) {
  const cam = cameraById(camId), o = optics(camId, reducer, 1);
  return DUST_PLACES.map((p) => { const dist = p.dist(o.reducer.id), mm = dist / o.fRatio; return { id: p.id, label: p.label, dist, fRatio: o.fRatio, mm, px: mm / (cam.pix / 1000) }; });
}
export { dustOnSensor };
