// observe/equipment.js: the observatory's telescope, reducer, mount and cameras, as numbers the simulator uses.
// The list of what the observatory owns is the Cosmos Astronomy equipment page (cosmos-astronomy, src/pages/equipment.astro).
// Every number says where it comes from. "UNVERIFIED" = not found in the maker's own text (an assumption, a graph read by
// eye, or a third-party page): check it before anyone relies on it. Looked up 2026-12-21. No DOM: tools/check-observe.mjs loads it.

import { TELESCOPES } from '../imaging/sites.js';

// ZWO manuals (official PDFs):
const SRC = {
  zwo071: 'ZWO ASI071MC Pro manual V1.5, https://i.zwoastro.com/zwo-website/manuals/ASI071MC_Pro_Manual_EN_V1.5.pdf',
  zwo183: 'ZWO ASI183 manual V1.4, https://i.zwoastro.com/zwo-website/manuals/ASI183_Manual_EN_V1.4.pdf',
  zwo290: 'ZWO ASI290 manual V1.3, https://i.zwoastro.com/zwo-website/manuals/ASI290_Manual_EN_V1.3.pdf',
  zwo174: 'ZWO ASI174MM manual rev 1.3 and product page, https://www.zwoastro.com/product/asi174mm/',
  zwo220: 'ZWO Guide Camera Manual (ASI120MM/220MM/174MM Mini), https://i.zwoastro.com/wp-content/uploads/2026/06/9e36d9764abc28224eb8fa5a948c9b9d.pdf',
  cosmos: 'Cosmos Astronomy equipment page (cosmos-astronomy/src/pages/equipment.astro)',
  reducer: 'Celestron 0.7x Reducer Lens for EdgeHD 1400, item #94240, https://www.celestron.com/products/reducer-lens-7x-edgehd-1400; reduced focal length 2737 mm from the #94240 instruction sheet (dealer copy: https://www.pierro-astro.com/images/fichiers/edgehd1400reduc.pdf)',
  cgxl: 'Celestron CGX-L product page, item #91532: "9 slew speeds - max speed 3°/second", https://celestron.com/products/cgx-l-equatorial-mount-without-tripod',
};

export const TELESCOPE = {
  id: 'c14', label: 'Celestron C14 Edge HD',
  aperture: 356,                      // mm (Cosmos page; Celestron)
  focal: 3910,                        // mm, f/11 (Cosmos page; Celestron)
  obstruction: 114,                   // mm, diameter of the central obstruction. UNVERIFIED (about 32 % of the aperture, as usually quoted for the C14)
  sources: [SRC.cosmos],
};

// Reducers: a three-way choice. The Cosmos page lists a "0.7× focal reducer"; an f/6.3 one is also possible. Which one the observatory
// has is being checked (read the label on it). Each factor is ONE value here: change it and every field of view, pixel scale and
// focal ratio follows. Vignetting: the illumination at the ASI071's corner, 14.2 mm from the middle, relative to the
// middle, as a gentle quadratic falloff (model.js). ASSUMED numbers, not measured: a real flat frame would replace them.
export const REDUCERS = [
  { id: 'none', label: 'None (f/11)', short: 'no reducer', factor: 1, transmission: 1, vignetteCorner: 0.93,
    sources: [SRC.cosmos] },
  { id: 'edge07', label: '0.7× EdgeHD (f/7.7)', short: '0.7× EdgeHD reducer', factor: 0.7, transmission: 0.95, vignetteCorner: 0.85,
    // 3910 mm x 0.7 = 2737 mm, f/7.7: Celestron's instruction sheet gives 2737 mm. Transmission: a five-element coated lens. ASSUMED
    sources: [SRC.reducer, SRC.cosmos] },
  { id: 'f63', label: 'f/6.3 for SCTs', short: 'f/6.3 reducer', factor: 0.63, transmission: 0.95, vignetteCorner: 0.65,
    // 3910 mm x 0.63 = 2463 mm (about 2,460 mm). DESIGNED FOR NON-EDGE SCHMIDT-CASSEGRAINS (#94175): on an EdgeHD it does not
    // correct the field as the EdgeHD reducer does, and its usable circle is smaller, hence the stronger vignetting assumed here.
    // Which reducer the observatory has is being checked. UNVERIFIED: transmission, vignetting, the exact reduced focal length
    // (it depends on the spacing to the sensor).
    sources: ['Celestron Reducer/Corrector f/6.3 for Celestron SCTs, item #94175, https://www.celestron.com/products/reducer-corrector-f-6-3-for-celestron-sct-telescopes'] },
];
export const DEFAULT_REDUCER = 'edge07';
// The telescopes of the other observatories (imaging/sites.js): each is one fixed set of tube and camera, so it is kept as one more "reducer" that carries its own tube
// (`tel`), under the telescope's id. A set of frames that knows its reducer so knows its telescope. Not offered on the Camera tab.
const TUBES = TELESCOPES.filter((t) => !t.home).map((t) => ({ id: t.id, label: 'none', short: 'no reducer', factor: 1, transmission: 1, vignetteCorner: t.vignetteCorner, tel: { id: t.id, label: t.label, aperture: t.aperture, focal: t.focal, obstruction: t.obstruction }, overheads: t.overheads, sources: [] }));
const FAR_CAMERAS = TELESCOPES.filter((t) => !t.home).map((t) => t.camera);
/** A reducer by id. Also takes stage 1's saved setting (true = the 0.7× reducer, false = none). */
export function reducerById(id) {
  if (id === true) id = 'edge07'; else if (id === false || id == null) id = 'none';
  return REDUCERS.find((r) => r.id === id) || TUBES.find((r) => r.id === id) || REDUCERS.find((r) => r.id === DEFAULT_REDUCER);
}
/** Stage 1's one reducer, kept for code that asks for it (the 0.7× EdgeHD reducer). */
export const REDUCER = reducerById('edge07');

/** Focal length (mm) with a reducer (an id; true / false as in stage 1). */
export const focalLength = (reducer) => { const r = reducerById(reducer); return (r.tel || TELESCOPE).focal * r.factor; };

export const MOUNT = {
  label: 'Celestron CGX-L (German equatorial)',
  maxRateDegPerSec: 3,                // per axis: Celestron's product page. (A manual page says a custom rate can reach 4°/s: UNVERIFIED.)
  accelDegPerSec2: 1.5,               // how fast an axis gets up to speed. ASSUMED (no published figure)
  firmwarePastMeridianDeg: 20,        // the CGX-L manual: the RA limit "allows you to track 20 degrees past the meridian" (quoted in telescope-control)
  sources: [SRC.cgxl],
};

// Cameras: the five on the Cosmos page. For each: pixels, pixel size (µm), color (Bayer pattern) or mono, ADC bits, full well (e-),
// read noise (e-: lowest at high gain, highest at gain 0), peak QE, the camera's own limits.
// GAIN (ZWO's units are 0.1 dB): electrons per ADU of the camera's own ADC fall as 10^(-gain/200). ZWO gives the gain curves only as
// graphs, so: e-/ADU at gain 0 = full well / (2^bits - 1) (the full well just fills the ADC at gain 0; ASSUMED, and it reproduces the
// unity gains users quote: 90 for the 071, 111 for the 183, 110 for the 290). Gain ranges and the read noise at gain 0 marked
// UNVERIFIED are ours; ZWO's SDK reports the true ones (ASIGetControlCaps, ElecPerADU) at the telescope.
export const CAMERAS = [
  { id: 'asi071', label: 'ASI071MC Pro', w: 4944, h: 3284, pix: 4.78, color: true, bayer: 'RGGB', bits: 14, fullWell: 46000,
    readNoiseMin: 2.3, readNoiseMax: 3.3, qePeak: 0.55, gainMax: 300, maxExposure: 3600, cooled: true,
    unverified: ['Bayer pattern RGGB (third-party page)', 'read noise 3.3 e- at gain 0 (ZWO gives 2.3 e- at gain 240 only)', 'peak QE 55 % (ZWO: "TBD"; "we suppose more than 50 %")', 'gain range 0 to 300'],
    sources: [SRC.zwo071, 'ZWO announcement 2017-10-30, https://www.zwoastro.com/2017/10/30/asi071mc-pro-camera/'] },
  { id: 'asi183', label: 'ASI183MC', w: 5496, h: 3672, pix: 2.4, color: true, bayer: 'RGGB', bits: 12, fullWell: 15000,
    readNoiseMin: 1.6, readNoiseMax: 3.0, qePeak: 0.80, gainMax: 300, maxExposure: 2000, cooled: false,
    unverified: ['Bayer pattern RGGB', 'read noise 3.0 e- at gain 0 (ZWO gives 1.6 e- at gain 300)', 'peak QE 80 % for the color sensor (ZWO gives 84 % for the mono)', 'gain range 0 to 300'],
    sources: [SRC.zwo183] },
  { id: 'asi290', label: 'ASI290MC', w: 1936, h: 1096, pix: 2.9, color: true, bayer: 'RGGB', bits: 12, fullWell: 14600,
    readNoiseMin: 1.0, readNoiseMax: 3.2, qePeak: 0.80, gainMax: 600, maxExposure: 2000, cooled: false,
    unverified: ['Bayer pattern RGGB', 'peak QE 80 % (ZWO: "TBD")', 'gain range 0 to 600'],
    sources: [SRC.zwo290] },
  { id: 'asi174', label: 'ASI174MM', w: 1936, h: 1216, pix: 5.86, color: false, bits: 12, fullWell: 32000,
    readNoiseMin: 3.5, readNoiseMax: 6.0, qePeak: 0.77, gainMax: 400, maxExposure: 1000, cooled: false,
    unverified: ['gain range 0 to 400'],
    sources: [SRC.zwo174] },
  { id: 'asi220', label: 'ASI220MM Mini', w: 1920, h: 1080, pix: 4.0, color: false, bits: 12, fullWell: 8780,
    readNoiseMin: 0.6, readNoiseMax: 3.2, qePeak: 0.92, gainMax: 400, maxExposure: 10, cooled: false,
    unverified: ['gain range 0 to 400'],
    sources: [SRC.zwo220 + ' (SmartSens SC2210 sensor; exposures 32 µs to 10 s)'] },
];
export const DEFAULT_CAMERA = 'asi071';

// Dark current (electrons per second per pixel) at 25 °C, doubling every 6 °C (the usual figure for Sony CMOS sensors). ZWO
// publishes dark current only as graphs: these are read from them by eye or ASSUMED, and only meant to give the right size.
// Hot pixels: a fixed set (the same every frame, as on a real sensor), 1 in 5,000 pixels, 30 to 3,000 times the dark current.
// A cooled camera holds the temperature set (default -10 °C); an uncooled one runs at about the air temperature plus 5 °C.
export const DARK = { doublingC: 6, hotFraction: 2e-4, coolDefault: -10, uncooledDefault: 10,
  at25: { asi071: 0.3, asi183: 0.2, asi290: 0.5, asi174: 1.0, asi220: 0.4 } };     // e-/s/px at 25 °C: ASSUMED (order of magnitude)
// Amplifier glow: light from the sensor's own circuits, brightest at one place on its edge, growing with the exposure time (e-/s per pixel there; it
// falls to 1/e over `reach` of the frame's width). ZWO tells ASI071 owners to look for it in a 300 s dark; its owners' darks show some at the edges,
// and the ASI183's is well known. The AMOUNTS AND PLACES here are ASSUMED, and so is that the glow does not depend on the sensor's temperature.
export const AMP_GLOW = {
  asi071: { rate: 0.4, at: [1, 0], reach: 0.09 }, asi183: { rate: 1.2, at: [1, 0.5], reach: 0.1 }, asi290: { rate: 0.8, at: [1, 1], reach: 0.1 },
  asi174: { rate: 0.8, at: [1, 0], reach: 0.1 }, asi220: { rate: 0.8, at: [0, 1], reach: 0.1 } };
// Where dust sits, and how far that is from the sensor (mm), which sets the size of its shadow (model.js dustShadow). The sensor's window: a few
// millimeters, ASSUMED (ZWO gives only the 17.5 mm from the camera's front to the sensor). The reducer: Celestron's back focus for the 14-inch EdgeHD,
// 146 mm (5.75 inches: "Back Focus for Astrophotography" on celestron.com), the same with the 0.7x reducer; 105 mm for the f/6.3 is the usual figure, UNVERIFIED.
// A filter just in front of the camera: 40 mm, ASSUMED. Sizes of the specks: ASSUMED.
export const DUST_PLACES = [
  { id: 'window', label: 'Sensor window', dist: () => 3, size: [0.05, 0.14] },
  { id: 'filter', label: 'Filter', dist: () => 40, size: [0.4, 1.1] },
  { id: 'reducer', label: 'Reducer', dist: (red) => ({ edge07: 146, f63: 105 })[red] || 0, size: [2, 4] },      // (no reducer, no dust on it)
];
export const cameraById = (id) => CAMERAS.find((c) => c.id === id) || FAR_CAMERAS.find((c) => c.id === id) || CAMERAS.find((c) => c.id === DEFAULT_CAMERA);

/** Electrons per ADU of the camera's own ADC at a ZWO gain (0.1 dB units). */
export const ePerAdu = (cam, gain) => cam.fullWell / (2 ** cam.bits - 1) * Math.pow(10, -gain / 200);
/** The gain at which one ADU is one electron ("unity gain"). */
export const unityGain = (cam) => 200 * Math.log10(cam.fullWell / (2 ** cam.bits - 1));
/** Read noise (e-) at a gain: a floor in the sensor plus noise after the amplifier, which counts less as the gain rises:
 *  rn = sqrt(rnMin^2 + (a * e-/ADU)^2), with a set so that gain 0 gives readNoiseMax. (ASSUMED shape; its ends are the published range.) */
export function readNoise(cam, gain) {
  const g0 = ePerAdu(cam, 0), a = Math.sqrt(Math.max(0, cam.readNoiseMax ** 2 - cam.readNoiseMin ** 2)) / g0;
  return Math.sqrt(cam.readNoiseMin ** 2 + (a * ePerAdu(cam, gain)) ** 2);
}
/** Full well that the 16-bit file can show at this gain: the sensor's own, or less when the ADC runs out first. */
export const effectiveFullWell = (cam, gain) => Math.min(cam.fullWell, ePerAdu(cam, gain) * (2 ** cam.bits - 1));

/** Field of view (degrees) of each side, pixel scale (arcsec per pixel), focal length and ratio, for a camera and a reducer (id), at binning `bin`. */
export function optics(camId, reducer, bin = 1) {
  const cam = cameraById(camId), f = focalLength(reducer);
  const side = (n) => 2 * Math.atan(n * cam.pix / 1000 / (2 * f)) * 180 / Math.PI;
  const scale = 2 * Math.atan(cam.pix * bin / 1000 / (2 * f)) * 180 / Math.PI * 3600;
  const red = reducerById(reducer), tel = red.tel || TELESCOPE;
  return { cam, reducer: red, tel, focal: f, fRatio: f / tel.aperture, wDeg: side(cam.w), hDeg: side(cam.h), scale, wPx: binnedSize(cam, cam.w, bin), hPx: binnedSize(cam, cam.h, bin) };
}
/** Pixels along a side after binning: a color camera bins pixels of the same color, keeping its 2 x 2 Bayer cell. */
export function binnedSize(cam, n, bin) { return cam.color ? 2 * Math.floor(n / (2 * bin)) : Math.floor(n / bin); }
