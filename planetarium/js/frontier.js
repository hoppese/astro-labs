// frontier.js: a few places in the sky that no star or deep-sky catalog lists, for the activities on black holes and gravitational
// waves. Reference: {kind: 'fr', id}. Found by search and by ?target=; drawn (render/frontier.js) as a small open diamond while the
// deep-sky objects are shown and the field is under FR_FOV degrees, or whenever one is selected.
// Every position is published; `src` says where. No distance, mass or other result is given here: the activities ask for those.
// Cygnus X-1 is not here: it is a star of the catalog (HIP 98298), named in catalog.js FAINT_NAMES.
//
// To add an object: one line in FRONTIER (id, name, aka, type, in, ra, dec in degrees J2000, fov, note, src). Nothing else.

import { sph, unit } from './astro.js';
import { pix2vec } from './healpix.js';

export const FRONTIER = [
  { id: 'SgrA', name: 'Sagittarius A*', aka: 'Sgr A* · the center of the Milky Way', type: 'Radio source at the center of the Milky Way', in: 'the Milky Way',
    alt: ['Sgr A*', 'Sag A*', 'Galactic center', 'Galactic centre', 'S2', 'S0-2'], ra: 266.416837, dec: -29.007811, fov: 5,
    note: 'Nothing shows here in visible light: dust hides the center of the Galaxy. The star S2, which circles it, was followed in infrared light, always within 0.2″ of this place.',
    src: 'Position: Reid & Brunthaler 2004 (radio, J2000).' },
  { id: 'GW170817', name: 'GW170817', aka: 'AT 2017gfo', type: 'Gravitational waves and a flash of light, 17 August 2017', in: 'the galaxy NGC 4993',
    alt: ['AT2017gfo', 'AT 2017gfo', 'SSS17a'], ra: 197.450354, dec: -23.381484, fov: 0.25,
    note: 'The place of the flash, 10″ from the middle of the galaxy NGC 4993. The flash faded within weeks; it is not drawn.',
    src: 'Position: Coulter et al. 2017 (13h 09m 48.085s, −23° 22′ 53.34″).' },
  { id: 'GW150914', name: 'GW150914', aka: 'the first gravitational wave, 14 September 2015', type: 'Gravitational waves; no light was seen', in: null,
    alt: ['GW 150914'], ra: null, dec: null, fov: 110, region: 'data/frontier-gw150914.json',
    note: 'Nobody knows the exact place. The shaded band is where the waves came from, with 90% probability, from the arrival times at two detectors. The marker is only its most probable spot.',
    src: 'Sky map: LIGO Scientific and Virgo Collaborations, GWOSC (CC BY 4.0).' },
];
export const FR_FOV = 30;

export const frontierById = Object.fromEntries(FRONTIER.map((o) => [o.id, o]));
for (const o of FRONTIER) if (o.ra != null) o.vec = sph(o.ra, o.dec);

// GW150914's band: the list of HEALPix pixels made by tools/build_frontier.py
const V = [0, 0, 0];
export const frontierReady = Promise.all(FRONTIER.filter((o) => o.region).map(async (o) => {
  try {
    const f = await (await fetch(new URL('../' + o.region, import.meta.url))).json();
    const at = (i) => { pix2vec(f.order, i, V); return unit([V[0], V[1], V[2]]); };
    o.vec = at(f.best); o.cells = f.pixels.map(at); o.cell = 58.63 / (1 << f.order);      // the width of a pixel, degrees
  } catch (e) { /* no band: the object is simply not found */ }
}));
