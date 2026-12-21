// VENDORED COPY from telescope-control (Seth Hopper's private repo), file server/astro.js, version 0.0.1, commit 9035170 (2026-12-21).
// Do not edit here: change it in telescope-control and copy it again. Copied unchanged.
// The copy's own tests: planetarium/tools/observe/tc-tests (copies of telescope-control's tests, run with node --test).
// ----------------------------------------------------------------------------------------------------------------
// Coordinate math: time, sidereal time, hour angle, altitude/azimuth, the Sun, precession.
// Pure functions, no imports, so the browser can load this same file (served at /lib/astro.js).
//
// Conventions used everywhere in this project:
//   RA and hour angle in HOURS; declination, altitude, azimuth, latitude, longitude in DEGREES.
//   Longitude is positive EAST (Richmond, Indiana is about -84.9).
//   Azimuth is measured from north through east (N = 0, E = 90, S = 180, W = 270).
//   Hour angle is normalized to [-12, +12): negative = east of the meridian (rising), positive = west (setting).
// Sources: Jean Meeus, "Astronomical Algorithms" (2nd ed.), chapters 12 (sidereal time), 13 (transformations),
// 21 (precession); the Astronomical Almanac's low-precision Sun formula.

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

export const SIDEREAL_RATE_DEG_PER_SEC = 360.98564736629 / 86400; // about 15.04 arcseconds per second

export function norm360(d) { return ((d % 360) + 360) % 360; }
export function norm24(h) { return ((h % 24) + 24) % 24; }
export function normHA(h) { const x = norm24(h + 12) - 12; return x; } // [-12, 12)

export function julianDate(ms) { return ms / 86400000 + 2440587.5; }

/** Greenwich mean sidereal time in hours (Meeus 12.4). */
export function gmstHours(ms) {
  const jd = julianDate(ms);
  const T = (jd - 2451545.0) / 36525;
  const deg = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000;
  return norm360(deg) / 15;
}

/** Local mean sidereal time in hours; longitude positive east. */
export function lstHours(ms, lonDeg) { return norm24(gmstHours(ms) + lonDeg / 15); }

/** Hour angle in hours, [-12, 12). */
export function hourAngle(lst, ra) { return normHA(lst - ra); }

/** Altitude and azimuth (degrees) from hour angle (hours), declination and latitude (degrees). Geometric, no refraction. */
export function altAz(haHours, decDeg, latDeg) {
  const H = haHours * 15 * D2R, d = decDeg * D2R, p = latDeg * D2R;
  const sinAlt = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  // Azimuth from north through east.
  const y = -Math.cos(d) * Math.sin(H);
  const x = Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p);
  return { alt: alt * R2D, az: norm360(Math.atan2(y, x) * R2D) };
}

/** Inverse of altAz: hour angle (hours) and declination (degrees) of a point at alt/az. */
export function haDecFromAltAz(altDeg, azDeg, latDeg) {
  const a = altDeg * D2R, A = azDeg * D2R, p = latDeg * D2R;
  const sinD = Math.sin(p) * Math.sin(a) + Math.cos(p) * Math.cos(a) * Math.cos(A);
  const dec = Math.asin(Math.max(-1, Math.min(1, sinD)));
  const y = -Math.sin(A) * Math.cos(a);
  const x = Math.sin(a) * Math.cos(p) - Math.cos(a) * Math.cos(A) * Math.sin(p);
  return { ha: normHA(Math.atan2(y, x) * R2D / 15), dec: dec * R2D };
}

/** Everything about where an RA/Dec points from a site at a moment. */
export function pointing(ms, site, raHours, decDeg) {
  const lst = lstHours(ms, site.longitude);
  const ha = hourAngle(lst, raHours);
  const { alt, az } = altAz(ha, decDeg, site.latitude);
  return { lst, ha, alt, az };
}

/** Angle between two points on the sky (degrees). RA in hours, Dec in degrees. */
export function separation(ra1, dec1, ra2, dec2) {
  const a1 = ra1 * 15 * D2R, a2 = ra2 * 15 * D2R, d1 = dec1 * D2R, d2 = dec2 * D2R;
  // Haversine form: accurate for small and large angles.
  const s = Math.sin((d2 - d1) / 2) ** 2 + Math.cos(d1) * Math.cos(d2) * Math.sin((a2 - a1) / 2) ** 2;
  return 2 * Math.asin(Math.min(1, Math.sqrt(s))) * R2D;
}

/** Angle between two alt/az directions (degrees). */
export function separationAltAz(alt1, az1, alt2, az2) {
  return separation(az1 / 15, alt1, az2 / 15, alt2);
}

/** Apparent RA (hours) and Dec (degrees) of the Sun, accurate to about 0.01 degree (Astronomical Almanac low-precision formula). */
export function sunRaDec(ms) {
  const n = julianDate(ms) - 2451545.0;
  const L = norm360(280.460 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n) * D2R;
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 0.0000004 * n) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) * R2D / 15;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) * R2D;
  return { ra: norm24(ra), dec };
}

/** Precess J2000 RA/Dec to the mean equinox of date (Meeus 21.2-21.4). No nutation or aberration (under 0.01 degree). */
export function precessFromJ2000(raHours, decDeg, ms) {
  const T = (julianDate(ms) - 2451545.0) / 36525;
  const as = (x) => (x / 3600) * D2R;
  const zeta = as(2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3);
  const z = as(2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3);
  const theta = as(2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3);
  const a0 = raHours * 15 * D2R, d0 = decDeg * D2R;
  const A = Math.cos(d0) * Math.sin(a0 + zeta);
  const B = Math.cos(theta) * Math.cos(d0) * Math.cos(a0 + zeta) - Math.sin(theta) * Math.sin(d0);
  const C = Math.sin(theta) * Math.cos(d0) * Math.cos(a0 + zeta) + Math.cos(theta) * Math.sin(d0);
  const ra = norm24((Math.atan2(A, B) + z) * R2D / 15);
  const dec = Math.asin(Math.max(-1, Math.min(1, C))) * R2D;
  return { ra, dec };
}

// ---------------------------------------------------------------------------------------------
// German equatorial mount geometry.
//
// ASCOM SideOfPier: 0 = pierEast ("normal" state: tube on the east side of the pier, looking WEST, hour angle > 0),
//                   1 = pierWest (tube on the west side, looking EAST, hour angle < 0), -1 = unknown.
// The quantity that matters for hitting the pier is how far the counterweight bar rises ABOVE horizontal.
// With the counterweight straight down the tube looks along the 6h hour circle (due east or west);
// with the bar horizontal it looks along the meridian. So, in degrees:
//   pierWest: counterweight angle from straight down  phi = (HA + 6h) * 15
//   pierEast:                                          phi = (HA - 6h) * 15
// |phi| = 90 is horizontal; |phi| > 90 means the counterweight is up (the tube is past the meridian, low side).
// "counterweightUp" below is |phi| - 90: negative = below horizontal (normal), positive = above.
// ---------------------------------------------------------------------------------------------
export const PIER_EAST = 0;
export const PIER_WEST = 1;

export function counterweightPhi(haHours, pierSide) {
  const off = pierSide === PIER_WEST ? 6 : -6;
  return normHA(haHours + off) * 15; // [-180, 180)
}

export function counterweightUp(haHours, pierSide) {
  return Math.abs(counterweightPhi(haHours, pierSide)) - 90;
}

/** The pier side a GEM normally uses for a target at this hour angle (the "normal" pointing state). */
export function normalPierSide(haHours) { return haHours >= 0 ? PIER_EAST : PIER_WEST; }

/**
 * Hours of tracking left before the counterweight rises `limitDeg` above horizontal.
 * Tracking increases the hour angle, which increases phi on both sides.
 * phi grows with time on both pier sides, so the limit tracking runs into is always phi = +(90 + limitDeg).
 * (A counterweight that is up on the other side, phi < -(90 + limitDeg), comes DOWN as tracking continues.)
 * Returns 0 if already past it.
 */
export function hoursUntilCounterweightLimit(haHours, pierSide, limitDeg) {
  const phi = counterweightPhi(haHours, pierSide);
  const lim = 90 + limitDeg;
  if (phi >= lim) return 0;
  return (lim - phi) / 15 * (86164.0905 / 86400); // sidereal hours of hour angle -> clock hours
}

/** Mechanical axis angles (degrees) for a pointing on a given pier side: phi = RA axis (counterweight angle), psi = Dec axis. */
export function mechanicalFromPointing(haHours, decDeg, pierSide) {
  const phi = counterweightPhi(haHours, pierSide);
  const psi = pierSide === PIER_WEST ? decDeg : 180 - decDeg;
  return { phi, psi };
}

/** Inverse of mechanicalFromPointing. psi <= 90 is pierWest, psi > 90 is pierEast. */
export function pointingFromMechanical(phi, psi) {
  if (psi <= 90) return { ha: normHA(phi / 15 - 6), dec: psi, pierSide: PIER_WEST };
  return { ha: normHA(phi / 15 + 6), dec: 180 - psi, pierSide: PIER_EAST };
}

// ---------------------------------------------------------------------------------------------
// Parsing and formatting coordinates typed by a person.
// ---------------------------------------------------------------------------------------------

/** Parse sexagesimal or decimal: "16h41m41s", "16 41 41.2", "16:41:41", "16.69", "-05 23 28", "+36°27′36″". Returns NaN if unreadable. */
export function parseSexagesimal(text) {
  if (typeof text !== 'string' && typeof text !== 'number') return NaN;
  const s = String(text).trim();
  if (!s) return NaN;
  const neg = /^\s*[-−]/.test(s);
  const nums = s.replace(/[−]/g, '-').match(/\d+(?:\.\d*)?|\.\d+/g);
  if (!nums || nums.length > 3) return NaN;
  // Reject stray letters other than unit markers.
  if (/[a-ln-rt-z]/i.test(s.replace(/[hdms]/gi, ''))) return NaN;
  const [a, b = 0, c = 0] = nums.map(Number);
  if (nums.length > 1 && (b >= 60 || c >= 60)) return NaN;
  const v = a + b / 60 + c / 3600;
  return neg ? -v : v;
}

export function parseRA(text) {
  const v = parseSexagesimal(text);
  if (!Number.isFinite(v) || v < 0 || v >= 24) return NaN;
  return v;
}

export function parseDec(text) {
  const v = parseSexagesimal(text);
  if (!Number.isFinite(v) || v < -90 || v > 90) return NaN;
  return v;
}

function pad(n, w = 2) { return String(n).padStart(w, '0'); }

/** 16.6948 -> "16h 41m 41s" */
export function formatRA(h) {
  if (!Number.isFinite(h)) return '—';
  let t = Math.round(norm24(h) * 3600);
  if (t >= 86400) t -= 86400;
  return `${pad(Math.floor(t / 3600))}h ${pad(Math.floor(t / 60) % 60)}m ${pad(t % 60)}s`;
}

/** Hour angle with sign: "+1h 05m" (west) or "-0h 30m" (east). */
export function formatHA(h) {
  if (!Number.isFinite(h)) return '—';
  const sign = h < 0 ? '-' : '+';
  const t = Math.round(Math.abs(h) * 60);
  return `${sign}${Math.floor(t / 60)}h ${pad(t % 60)}m`;
}

/** 36.46 -> "+36° 27′ 36″" */
export function formatDec(d) {
  if (!Number.isFinite(d)) return '—';
  const sign = d < 0 ? '-' : '+';
  const t = Math.round(Math.abs(d) * 3600);
  return `${sign}${pad(Math.floor(t / 3600))}° ${pad(Math.floor(t / 60) % 60)}′ ${pad(t % 60)}″`;
}
