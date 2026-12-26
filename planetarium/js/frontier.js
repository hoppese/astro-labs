// frontier.js: a few places in the sky that no star or deep-sky catalog lists, for the activities on black holes and gravitational
// waves. Reference: {kind: 'fr', id}. Found by search and by ?target=; drawn (render/frontier.js) as a small open diamond while the
// deep-sky objects are shown and the field is under FR_FOV degrees, or whenever one is selected.
// Every position is published; `src` says where. No distance, mass or other result is given here: the activities ask for those.
// Cygnus X-1 is not here: it is a star of the catalog (HIP 98298), named in catalog.js FAINT_NAMES.
//
// To add an object: one line in FRONTIER (id, name, aka, type, in, ra, dec in degrees J2000, fov, note, src). Nothing else. A region: `region` (and `region2`, drawn under it in orange).

import { sph, unit } from './astro.js';
import { pix2vec } from './healpix.js';

export const FRONTIER = [
  { id: 'SgrA', name: 'Sagittarius A*', aka: 'Sgr A* · the center of the Milky Way', type: 'Radio source at the center of the Milky Way', in: 'the Milky Way',
    alt: ['Sgr A*', 'Sag A*', 'Galactic center', 'Galactic centre', 'S2', 'S0-2'], ra: 266.416837, dec: -29.007811, fov: 5,
    note: 'Nothing shows here in visible light: dust hides the center of the Galaxy. The star S2, which circles it, was followed in infrared light, always within 0.2″ of this place.',
    src: 'Position: Reid & Brunthaler 2004 (radio, J2000).' },
  { id: 'GW170817', name: 'GW170817', aka: 'AT 2017gfo', type: 'Gravitational waves and a flash of light, August 17, 2017', in: 'the galaxy NGC 4993',
    alt: ['AT2017gfo', 'AT 2017gfo', 'SSS17a'], ra: 197.450354, dec: -23.381484, fov: 0.25,
    note: 'The place of the flash, 10″ from the middle of the galaxy NGC 4993. The flash faded within weeks; it is not drawn.',
    src: 'Position: Coulter et al. 2017 (13h 09m 48.085s, −23° 22′ 53.34″).' },
  { id: 'GW170817area', name: 'GW170817 search area', aka: 'August 17, 2017: where to look?', type: 'Two regions of sky, worked out before anyone saw the flash', in: null,
    alt: ['GRB 170817A', 'GRB170817A', 'GW170817 region', 'GW170817 band'], ra: 197.450354, dec: -23.381484, fov: 110, region: 'data/frontier-gw170817.json', region2: 'data/frontier-grb170817a.json',
    note: 'Large orange region: where the Fermi satellite says the gamma-ray burst came from. Small violet region: where the gravitational waves came from. Each was worked out without the other, and each holds its source with 99% probability. The marker is where the flash of light was then found.',
    src: 'Fermi GBM location map (NASA); LIGO Scientific and Virgo Collaborations, GWTC-1 sky map (CC BY 4.0).' },
  { id: 'CMBdipole', name: 'Where the Sun is headed', aka: 'the warm end of the microwave dipole', type: 'A direction, measured with the microwave background', in: null,
    alt: ['CMB dipole', 'Microwave dipole', 'Solar apex, microwave background', 'Dipole'], ra: 167.941908, dec: -6.944264, fov: 100,
    note: 'Measured against the microwave background, the Sun and all its planets move toward this place. The background is slightly warmer here and slightly cooler in the opposite direction. Settings, “… with the Sun’s motion left in”, shows it.',
    src: 'Direction: Planck 2018 results I (galactic longitude 264.021°, latitude 48.253°).' },
  { id: 'GW150914', name: 'GW150914', aka: 'the first gravitational wave, September 14, 2015', type: 'Gravitational waves; no light was seen', in: null,
    alt: ['GW 150914'], ra: null, dec: null, fov: 110, region: 'data/frontier-gw150914.json',
    note: 'Nobody knows the exact place. The shaded band is where the waves came from, with 90% probability, from the arrival times at two detectors. The marker is only its most probable spot.',
    src: 'Sky map: LIGO Scientific and Virgo Collaborations, GWOSC (CC BY 4.0).' },
];
export const FR_FOV = 30;

export const frontierById = Object.fromEntries(FRONTIER.map((o) => [o.id, o]));
for (const o of FRONTIER) if (o.ra != null) o.vec = sph(o.ra, o.dec);

// the regions: lists of HEALPix pixels made by tools/build_frontier.py (GW150914) and tools/build_frontier_170817.py
const V = [0, 0, 0];
export const frontierReady = Promise.all(FRONTIER.filter((o) => o.region).map(async (o) => {
  try {
    const f = await (await fetch(new URL('../' + o.region, import.meta.url))).json();
    const at = (i) => { pix2vec(f.order, i, V); return unit([V[0], V[1], V[2]]); };
    if (o.ra == null) o.vec = at(f.best);
    o.cells = f.pixels.map(at); o.cell = 58.63 / (1 << f.order);      // the width of a pixel, degrees
    if (o.region2) { const g = await (await fetch(new URL('../' + o.region2, import.meta.url))).json(), a2 = (i) => { pix2vec(g.order, i, V); return unit([V[0], V[1], V[2]]); }; o.cells2 = g.pixels.map(a2); o.cell2 = 58.63 / (1 << g.order); }
  } catch (e) { /* no band: the object is simply not found */ }
}));

// GW150914's ring. The waves passed Livingston before Hanford. The delay is (light-travel time between the sites) x cos(angle between the source and the
// line from Hanford to Livingston), so one delay means one angle: a ring on the sky. The student types the delay (info panel, or ?gwdelay=ms).
// Sites: LIGO-T980044 (Earth-fixed meters, H1 and L1 corner stations); sidereal time for 2015-09-14 09:50:45.4 UTC.
const SITE_H = [-2161414.926, -3834695.179, 4600350.227], SITE_L = [-74276.045, -5496283.720, 3224257.017];
const bl = SITE_L.map((x, i) => x - SITE_H[i]), len = Math.hypot(...bl), GMST = 140.748967 * Math.PI / 180;
export const LIGHT_MS = len / 299792.458;       // 10.01 ms for 3,002 km
export const baseline = [(bl[0] * Math.cos(GMST) - bl[1] * Math.sin(GMST)) / len, (bl[0] * Math.sin(GMST) + bl[1] * Math.cos(GMST)) / len, bl[2] / len];      // from Hanford toward Livingston, at that moment
export const ring = { ms: null, err: 0.5 };
export const setRing = (ms) => { ring.ms = ms != null && isFinite(ms) && Math.abs(ms) <= LIGHT_MS ? ms : null; };
/** The circle of directions with a delay of `ms` milliseconds, as unit vectors (null when no direction has it). */
export function ringCircle(ms, n = 180) {
  const c = ms / LIGHT_MS; if (Math.abs(c) > 1) return null;
  const s = Math.sqrt(1 - c * c), a = baseline, q = Math.hypot(a[0], a[1]), u = [-a[1] / q, a[0] / q, 0], w = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return Array.from({ length: n + 1 }, (_, i) => { const t = 2 * Math.PI * i / n, x = s * Math.cos(t), y = s * Math.sin(t); return [0, 1, 2].map((k) => c * a[k] + x * u[k] + y * w[k]); });
}
