// imaging/sites.js: the observatories and telescopes a night can be planned at, and the filters. One table each: to add a site or a telescope, add a line. No imports, no DOM.
//
// SITES are real places; coordinates and elevations are the published ones, rounded. Sky brightness (V magnitudes per square arcsecond, no Moon) and seeing are TYPICAL values, ASSUMED.
// TELESCOPES other than Earlham's are examples built for teaching, not the instruments that stand at those sites (rc16 is modeled on the PROMPT telescopes of Skynet:
// 16 inches, f/11.3, 1024 x 1024 pixels of 13 micrometers). Apertures, sensors and pixel sizes are those of common equipment; the rest is ASSUMED.
export const SITES = [
  { id: 'earlham', name: 'Earlham Observatory', region: 'Richmond, Indiana, USA', lat: 39.8244, lon: -84.9142, elev: 300, tz: 'America/Indiana/Indianapolis', sky: 19.5, seeing: 3, telescopes: ['c14'] },
  { id: 'ctio', name: 'Cerro Tololo', region: 'Chile', lat: -30.1690, lon: -70.8063, elev: 2207, tz: 'America/Santiago', sky: 21.8, seeing: 1.3, telescopes: ['rc16', 'wide106'] },
  { id: 'lapalma', name: 'Roque de los Muchachos', region: 'La Palma, Canary Islands', lat: 28.7606, lon: -17.8816, elev: 2396, tz: 'Atlantic/Canary', sky: 21.9, seeing: 1.2, telescopes: ['fork14', 'rc16'] },
  { id: 'kittpeak', name: 'Kitt Peak', region: 'Arizona, USA', lat: 31.9583, lon: -111.5967, elev: 2096, tz: 'America/Phoenix', sky: 21.5, seeing: 1.6, telescopes: ['cdk20', 'wide106'] },
  { id: 'sutherland', name: 'Sutherland', region: 'South Africa', lat: -32.3783, lon: 20.8105, elev: 1798, tz: 'Africa/Johannesburg', sky: 21.8, seeing: 1.8, telescopes: ['cdk20', 'fork14'] },
  { id: 'sso', name: 'Siding Spring', region: 'New South Wales, Australia', lat: -31.2733, lon: 149.0644, elev: 1165, tz: 'Australia/Sydney', sky: 21.6, seeing: 2, telescopes: ['wide106', 'rc16'] },
];

/** Filters: what passes (nm), and how much of it. `narrow`: a few nanometers around one line of glowing gas. Bands: the usual ones, as plain boxes. ASSUMED */
export const FILTERS = [
  { id: 'color', label: 'Color', title: 'One-shot color camera, no filter', band: null },
  { id: 'L', label: 'L', title: 'Luminance: all visible light', band: [400, 700], peak: 0.95 },
  { id: 'R', label: 'R', title: 'Red, for color pictures', band: [580, 690], peak: 0.95 }, { id: 'G', label: 'G', title: 'Green, for color pictures', band: [490, 575], peak: 0.95 }, { id: 'B', label: 'B', title: 'Blue, for color pictures', band: [400, 510], peak: 0.95 },
  { id: 'Ha', label: 'Hα', title: 'Hydrogen, 656 nm', band: [653, 659.5], peak: 0.9, narrow: true }, { id: 'OIII', label: 'O III', title: 'Oxygen, 501 nm', band: [497, 504], peak: 0.9, narrow: true }, { id: 'SII', label: 'S II', title: 'Sulfur, 672 nm', band: [668.5, 675.5], peak: 0.9, narrow: true },
  { id: 'jB', label: 'B phot', title: 'Johnson B, for measuring brightness', band: [390, 490], peak: 0.7 }, { id: 'jV', label: 'V phot', title: 'Johnson V, for measuring brightness', band: [500, 590], peak: 0.9 }, { id: 'jR', label: 'R phot', title: 'Cousins R, for measuring brightness', band: [570, 720], peak: 0.85 }, { id: 'jI', label: 'I phot', title: 'Cousins I, for measuring brightness', band: [730, 880], peak: 0.9 },
];
export const filterById = (id) => FILTERS.find((f) => f.id === id) || null;

const cam = (id, label, w, h, pix, fullWell, readNoise, qePeak, more = {}) => ({ id, maker: '', label, w, h, pix, color: false, bits: 16, fullWell, readNoiseMin: readNoise, readNoiseMax: readNoise, qePeak, gainMax: 0, maxExposure: 3600, cooled: true, unverified: ['typical values'], sources: [], ...more });
/** mount: floor = lowest altitude (degrees); fork = no meridian flip; rate = degrees per second. overheads: seconds, by the names of plan.js OVERHEADS. ruin: what replacing it would cost, in words. */
export const TELESCOPES = [
  { id: 'c14', label: 'Celestron C14 Edge HD', home: true, filters: ['color'], mount: { floor: 15, rate: 3 }, overheads: {}, ruin: 'about $15,000' },
  { id: 'rc16', label: '16-inch reflector', aperture: 406, focal: 4588, obstruction: 165, vignetteCorner: 1, filters: ['L', 'jB', 'jV', 'jR', 'jI'], mount: { floor: 20, rate: 5 }, overheads: { download: 5 }, ruin: 'tens of thousands of dollars',
    camera: cam('ccd47', 'CCD 1024', 1024, 1024, 13, 100000, 9, 0.9) },
  { id: 'wide106', label: '4-inch wide-field refractor', aperture: 106, focal: 530, obstruction: 0, vignetteCorner: 0.93, filters: ['L', 'R', 'G', 'B', 'Ha', 'OIII', 'SII'], mount: { floor: 15, rate: 3 }, overheads: { download: 2 }, ruin: 'about $15,000',
    camera: cam('cmos1600', 'CMOS 4656', 4656, 3520, 3.8, 20000, 1.7, 0.6) },
  { id: 'cdk20', label: '20-inch reflector', aperture: 508, focal: 3454, obstruction: 200, vignetteCorner: 0.97, filters: ['L', 'R', 'G', 'B'], mount: { floor: 25, rate: 2 }, overheads: { download: 12 }, ruin: 'tens of thousands of dollars',
    camera: cam('ccd16803', 'CCD 4096', 4096, 4096, 9, 100000, 9, 0.6) },
  { id: 'fork14', label: '14-inch reflector on a fork', aperture: 356, focal: 2563, obstruction: 125, vignetteCorner: 0.95, filters: ['Ha', 'OIII', 'SII'], mount: { floor: 20, rate: 4, fork: true }, overheads: { download: 8 }, ruin: 'tens of thousands of dollars',
    camera: cam('ccd6303', 'CCD 3072', 3072, 2048, 9, 100000, 9, 0.65) },
];
export const siteById = (id) => SITES.find((s) => s.id === id) || SITES[0];
export const telescopeById = (id) => TELESCOPES.find((t) => t.id === id) || TELESCOPES[0];

/** What stands wrong between a target and a field, or null. field: [w, h] in degrees (of the whole mosaic); scale: arcseconds per pixel; size: [longer, shorter] in arcminutes or null (a star).
 *  'small': the target reaches far outside the frame; 'large': it is only a dot in it. */
export const FIELD_RULES = { over: 1.7, dotPixels: 40 };          // ASSUMED: a galaxy's or a cluster's outermost parts may be cut; under 40 pixels no shape is seen
export function fieldFault({ field, scale, size }) {
  if (!size || !size[0]) return null; const [a, b] = [size[0], size[1] || size[0]], w = 60 * Math.max(...field), h = 60 * Math.min(...field);
  if (a > FIELD_RULES.over * w || b > FIELD_RULES.over * h) return 'small'; return a * 60 / scale < FIELD_RULES.dotPixels ? 'large' : null;
}

/** The instructor's choice in the page's address: ?night=clear | ?night=3 | ?night=real, for every site, or by site: ?night=ctio:clear,earlham:3 . A plain entry beside others is for the sites not named.
 *  -> { kind: 'clear' | 'real' | 'no', no } or null (nothing set, or not understood) */
export function nightRule(search, siteId, maxNo = 99999) {
  const text = new URLSearchParams(search).get('night'); if (!text) return null; let all = null, own = null;
  const read = (s) => (/^clear$/i.test(s) ? { kind: 'clear', no: 1 } : /^real$/i.test(s) ? { kind: 'real', no: 0 } : /^\d+$/.test(s) && +s >= 1 && +s <= maxNo ? { kind: 'no', no: +s } : null);
  for (const part of text.split(',')) { const m = part.trim().split(':'); if (m.length === 1) all = read(m[0]) || all; else if (m[0].trim().toLowerCase() === siteId) own = read(m[1].trim()) || own; }
  return own || all;
}
