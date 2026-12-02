// scope.js: the telescope and camera frame (what imagers call a framing reticle). The rectangle a camera's sensor
// covers through a telescope, drawn on the sky at its true size, so a night's imaging can be planned: does M31 fit,
// which way to turn the camera. This module is the model only: the built-in telescopes and cameras, the field of
// view and pixel scale, the corners of the frame on the sky, and the frame's URL parameters. Drawing is in
// render/scope.js, the controls in ui.js (Settings > Telescope frame). No DOM here, so tools/check-scope.mjs can
// load it in Node.
//
// Size: a sensor side s (mm) at focal length f (mm) covers 2 atan(s / 2f) of sky. The frame is the sensor
// projected through the lens's centre onto the sky, i.e. a rectangle in the TANGENT PLANE at the frame's centre
// with half-sides s / 2f (gnomonic projection, which is what a lens without distortion does). Its sides are
// therefore great-circle arcs, and it looks right at any zoom and at the pole.
// Angle: the camera angle is the position angle of the frame's top side, from celestial north (J2000, as the
// angle tool and plate solvers use) through east, 0 to 360 degrees.

import { DEG, RAD, mod, unit, cross, toSph, sph } from './astro.js';

// focal length and aperture in mm. The Dwarf 3 is a camera and telescope in one: choosing it fixes the camera.
// Dwarf 3 telephoto: 35 mm aperture, 150 mm focal length, 3840 x 2160 pictures (help.dwarflab.com, "DWARF 3 Unboxing
// and Quick Setup"), Sony IMX678 with 2 µm pixels (dwarflab.com, the DWARF 3 pages); looked up 2026-12-01. NOTES.md.
export const TELESCOPES = [
  { id: 'c14', label: 'C14 Edge HD', focal: 3910, aperture: 356 },
  { id: 'c14r', label: 'C14 Edge HD + 0.7× reducer', focal: 2737, aperture: 356 },
  { id: 'lunt', label: 'Lunt 100 mm solar', focal: 714, aperture: 100 },
  { id: 'dwarf3', label: 'Dwarf 3 (telephoto)', focal: 150, aperture: 35, camera: { label: 'Dwarf 3 camera', w: 3840, h: 2160, pix: 2.0 } },
];
// pixels across, pixels down, pixel size in µm
export const CAMERAS = [
  { id: 'asi071', label: 'ASI071MC-Pro', w: 4944, h: 3284, pix: 4.78 },
  { id: 'asi183', label: 'ASI183MC', w: 5496, h: 3672, pix: 2.4 },
  { id: 'asi290', label: 'ASI290MC', w: 1936, h: 1096, pix: 2.9 },
  { id: 'asi174', label: 'ASI174MM', w: 1936, h: 1216, pix: 5.86 },
  { id: 'asi220', label: 'ASI220MM Mini', w: 1920, h: 1080, pix: 4.0 },
];
export const SCOPE_DEFAULT = { tel: 'c14r', cam: 'asi071' };
const telById = (id) => TELESCOPES.find((t) => t.id === id) || null;
const camById = (id) => CAMERAS.find((c) => c.id === id) || null;

/** A fresh frame setting: off, the default telescope and camera, top side to the north, following. */
export function scopeDefaults() {
  return { on: false, tel: SCOPE_DEFAULT.tel, cam: SCOPE_DEFAULT.cam, pa: 0, pin: null,
    focal: 1000, aperture: 0,                  // "Custom…" telescope (aperture 0: not given, so no focal ratio)
    cw: 1920, ch: 1080, pix: 3.76,             // "Custom…" camera
    fw: 60, fh: 40 };                          // "Custom field…", arcminutes
}

/** Angle on the sky (degrees) covered by a sensor side of `size` mm at focal length `focal` mm. */
export const fovDeg = (size, focal) => 2 * Math.atan(size / (2 * focal)) * RAD;
/** Pixel scale, arcseconds per pixel, at the middle of the field. */
export const pixelScale = (pixUm, focal) => 2 * Math.atan(pixUm / 1000 / (2 * focal)) * RAD * 3600;

/** Everything the frame needs, from a setting `sc` (see scopeDefaults): sizes in degrees, pixel scale, focal ratio, names. */
export function scopeSpec(sc) {
  const t = sc.tel === 'custom' ? { label: 'Custom telescope', focal: +sc.focal, aperture: +sc.aperture || 0 } : telById(sc.tel) || telById(SCOPE_DEFAULT.tel);
  const own = t.camera || null;
  let w, h, pix = null, wPx = null, hPx = null, camLabel;
  if (!own && sc.cam === 'field') { w = sc.fw / 60; h = sc.fh / 60; camLabel = 'Custom field'; }
  else {
    const c = own || (sc.cam === 'custom' ? { label: 'Custom camera', w: +sc.cw, h: +sc.ch, pix: +sc.pix } : camById(sc.cam) || camById(SCOPE_DEFAULT.cam));
    wPx = c.w; hPx = c.h; pix = c.pix; camLabel = c.label;
    w = fovDeg(c.w * c.pix / 1000, t.focal); h = fovDeg(c.h * c.pix / 1000, t.focal);
  }
  return { telLabel: t.label, camLabel, focal: t.focal, aperture: t.aperture || null, ownCamera: !!own, wDeg: w, hDeg: h, wPx, hPx, pix,
    scale: pix ? pixelScale(pix, t.focal) : null, fRatio: t.aperture ? t.focal / t.aperture : null };
}
/** Is the setting drawable (custom numbers typed sensibly)? */
export function scopeValid(sc) {
  const s = scopeSpec(sc);
  return isFinite(s.wDeg) && isFinite(s.hDeg) && s.wDeg > 0 && s.hDeg > 0 && s.wDeg < 90 && s.hDeg < 90;
}

/** "29.7′ × 19.7′", or in degrees once the longer side passes 2 degrees: "2.93° × 1.65°". */
export function fmtField(wDeg, hDeg) {
  if (Math.max(wDeg, hDeg) > 2) return `${wDeg.toFixed(2)}° × ${hDeg.toFixed(2)}°`;
  return `${(wDeg * 60).toFixed(1)}′ × ${(hDeg * 60).toFixed(1)}′`;
}
/** The read-out under the menus: field, pixel scale, focal ratio (what is known of them). */
export function scopeReadout(s) {
  const parts = [fmtField(s.wDeg, s.hDeg)];
  if (s.scale) parts.push(`${s.scale.toFixed(s.scale < 1 ? 2 : 1)}″/px`);
  if (s.fRatio) parts.push(`f/${s.fRatio.toFixed(1)}`);
  return parts.join(' · ');
}

// ---------- geometry (unit vectors in the J2000 frame: z to celestial north) ----------
/** North and east at direction c (unit vectors in the tangent plane). At the pole itself, where north has no direction,
 *  the limit along RA 0h is used, so the frame does not jump or vanish there. */
export function northEast(c) {
  let e = cross([0, 0, 1], c);
  const r = Math.hypot(e[0], e[1], e[2]);
  e = r > 1e-12 ? [e[0] / r, e[1] / r, e[2] / r] : [0, 1, 0];
  return { n: cross(c, e), e };
}
/** The frame's axes at c for camera angle pa (deg): `up` toward the top side (position angle pa), `right` toward the
 *  right-hand side as seen on the sky (position angle pa − 90: with north up, west is on the right). */
export function frameAxes(c, pa) {
  const { n, e } = northEast(c), cp = Math.cos(pa * DEG), sp = Math.sin(pa * DEG);
  const up = [n[0] * cp + e[0] * sp, n[1] * cp + e[1] * sp, n[2] * cp + e[2] * sp];
  const right = [n[0] * sp - e[0] * cp, n[1] * sp - e[1] * cp, n[2] * sp - e[2] * cp];
  return { up, right };
}
/** The direction at tangent-plane point (x, y) (in units of the distance to the plane) about centre c. */
export function planePoint(c, ax, x, y) {
  return unit([c[0] + x * ax.right[0] + y * ax.up[0], c[1] + x * ax.right[1] + y * ax.up[1], c[2] + x * ax.right[2] + y * ax.up[2]]);
}
/** The four corners of a frame wDeg × hDeg about c at camera angle pa: top left, top right, bottom right, bottom left
 *  (as seen on the sky), and the middle of the top side. */
export function frameCorners(c, wDeg, hDeg, pa) {
  const ax = frameAxes(c, pa), a = Math.tan(wDeg * DEG / 2), b = Math.tan(hDeg * DEG / 2);
  return { corners: [planePoint(c, ax, -a, b), planePoint(c, ax, a, b), planePoint(c, ax, a, -b), planePoint(c, ax, -a, -b)], top: planePoint(c, ax, 0, b), ax, a, b };
}
/** Position angle (deg, north through east) of direction v seen from c. */
export function paFrom(c, v) {
  const { n, e } = northEast(c), d = [v[0] - c[0], v[1] - c[1], v[2] - c[2]];
  return mod(Math.atan2(d[0] * e[0] + d[1] * e[1] + d[2] * e[2], d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) * RAD, 360);
}

// ---------- URL parameters ----------
//   scope=c14 | c14r | lunt | dwarf3 | <focal mm>[,<aperture mm>]       the telescope
//   cam=asi071 | asi183 | asi290 | asi174 | asi220 | <w>x<h>x<pixel µm>  the camera (e.g. 4944x3284x4.78)
//   field=<w>x<h>              a field typed directly, in arcminutes (in place of a camera)
//   angle=<deg>                camera angle (position angle of the top side)
//   pin=<ra>,<dec>             pinned at that J2000 place (degrees); without it the frame follows the selected object
// Any one of them shows the frame (with the defaults for the rest).
const n4 = (x) => String(+(+x).toFixed(4));
const wrap = (x) => (x >= 0 && x < 360 ? x : mod(x, 360));      // (mod() would turn 83.8221 into 83.82209999999998)
/** Write the frame's parameters into URLSearchParams `q` (nothing when it is off). */
export function scopeToQuery(sc, q) {
  if (!sc || !sc.on) return q;
  q.set('scope', sc.tel === 'custom' ? n4(sc.focal) + (+sc.aperture > 0 ? ',' + n4(sc.aperture) : '') : sc.tel);
  const own = telById(sc.tel) && telById(sc.tel).camera;
  if (!own) {
    if (sc.cam === 'field') q.set('field', n4(sc.fw) + 'x' + n4(sc.fh));
    else q.set('cam', sc.cam === 'custom' ? [sc.cw, sc.ch, sc.pix].map(n4).join('x') : sc.cam);
  }
  if (mod(sc.pa, 360) !== 0) q.set('angle', n4(mod(sc.pa, 360)));
  if (sc.pin) q.set('pin', n4(sc.pin.ra) + ',' + n4(sc.pin.dec));
  return q;
}
/** Read the frame's parameters: a partial setting (with on: true) or null when the link asks for no frame. */
export function scopeFromQuery(q) {
  const get = (k) => (q.get(k) || '').trim();
  if (!['scope', 'cam', 'field', 'angle', 'pin'].some((k) => get(k))) return null;
  const s = { on: true, pa: 0, pin: null };      // (no angle: 0; no pin: following)
  const tv = get('scope').toLowerCase();
  if (telById(tv)) s.tel = tv;
  else if (tv) { const [f, ap] = tv.split(',').map(Number); if (f > 0 && isFinite(f)) { s.tel = 'custom'; s.focal = f; s.aperture = ap > 0 && isFinite(ap) ? ap : 0; } }
  const cv = get('cam').toLowerCase();
  if (camById(cv)) s.cam = cv;
  else if (cv) { const [w, h, p] = cv.split('x').map(Number); if (w > 0 && h > 0 && p > 0 && [w, h, p].every(isFinite)) Object.assign(s, { cam: 'custom', cw: w, ch: h, pix: p }); }
  const fv = get('field').toLowerCase();
  if (fv) { const [w, h] = fv.split('x').map(Number); if (w > 0 && h > 0 && w < 5400 && h < 5400) Object.assign(s, { cam: 'field', fw: w, fh: h }); }
  const a = parseFloat(get('angle')); if (isFinite(a)) s.pa = wrap(a);
  const [ra, dec] = get('pin').split(',').map(Number);
  if (get('pin') && isFinite(ra) && Math.abs(dec) <= 90) s.pin = { ra: wrap(ra), dec };
  return s;
}
/** A J2000 unit vector from a pinned place, and back. */
export const pinVec = (pin) => sph(pin.ra, pin.dec);
export function pinOf(v) { const s = toSph(v); return { ra: mod(s.lon, 360), dec: s.lat }; }
