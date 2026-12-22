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

import { DEG, RAD, mod, unit, cross, toSph, sph, dot } from './astro.js';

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
    fw: 60, fh: 40,                            // "Custom field…", arcminutes
    mc: 1, mr: 1, ov: 15 };                    // mosaic: columns, rows (1 x 1: a single frame), overlap in percent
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

// ---------- mosaic panels ----------
// A mosaic is laid out in the TANGENT PLANE about its centre c (the place the single frame would sit), with the axes of
// the camera angle there: columns along `right`, rows along `up`. Panel centres are points of that plane, de-projected
// onto the sky (never angles added to RA and Dec, which goes wrong near the pole and for wide mosaics). Each panel is
// then drawn as what the camera really sees when pointed at its centre: a frame of the camera's size in the panel's
// own tangent plane, its top side along the mosaic's columns. That direction, seen from the panel's centre, is the
// panel's own position angle, a little different from the mosaic's away from the middle (meridians converge).
// Steps between panel centres in the plane: 2 tan((1 − overlap) w / 2) across and the same with h down, so the two
// panels either side of the middle overlap by exactly the overlap; further out the plane's scale shrinks the steps
// on the sky a little, so outer panels overlap a little more (never less).
export const MOSAIC_MAX = 6, OVERLAP_MAX = 50, OVERLAP_DEFAULT = 15;
const clampInt = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(+v) || lo));
/** Columns, rows (1 to 6) and overlap (0 to 50 percent) of a setting, made safe. */
export function mosaicOf(sc) {
  const ov = +sc.ov;
  return { cols: clampInt(sc.mc, 1, MOSAIC_MAX), rows: clampInt(sc.mr, 1, MOSAIC_MAX), ov: isFinite(ov) ? Math.min(OVERLAP_MAX, Math.max(0, ov)) : OVERLAP_DEFAULT };
}
/** Steps and size of a cols x rows mosaic of wDeg x hDeg frames with ov percent overlap: sx, sy (plane units, the
 *  distance to the plane being 1), the outer panels' centres xMax, yMax, and the whole mosaic's size on the sky through
 *  its middle (deg): the outer panels' centres plus half a frame each side. */
export function mosaicLayout(wDeg, hDeg, cols, rows, ov) {
  const k = 1 - ov / 100, sx = 2 * Math.tan(k * wDeg * DEG / 2), sy = 2 * Math.tan(k * hDeg * DEG / 2);
  const xMax = (cols - 1) * sx / 2, yMax = (rows - 1) * sy / 2;
  return { sx, sy, xMax, yMax, wDeg: 2 * Math.atan(xMax) * RAD + wDeg, hDeg: 2 * Math.atan(yMax) * RAD + hDeg };
}
/** Position angle (deg) at P of the tangent direction t (a unit vector perpendicular to P). */
export function paOfDir(P, t) {
  const { n, e } = northEast(P);
  return mod(Math.atan2(dot(t, e), dot(t, n)) * RAD, 360);
}
/** The panels of the mosaic set by `sc` about centre c (unit vector, J2000) for frames wDeg x hDeg: numbered row by row
 *  from the top left as the camera sees it. Each: n, row, col, x, y (plane), v (its centre), ax (its own up and right),
 *  pa (its own position angle, deg). A 1 x 1 mosaic is the single frame: one panel at c with the camera angle. */
export function mosaicPanels(c, wDeg, hDeg, sc) {
  const { cols, rows, ov } = mosaicOf(sc), L = mosaicLayout(wDeg, hDeg, cols, rows, ov), ax = frameAxes(c, sc.pa), out = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) / 2) * L.sx, y = ((rows - 1) / 2 - j) * L.sy;
      const v = planePoint(c, ax, x, y), pu = dot(v, ax.up);
      const up = cols * rows === 1 ? ax.up : unit([ax.up[0] - v[0] * pu, ax.up[1] - v[1] * pu, ax.up[2] - v[2] * pu]);
      out.push({ n: j * cols + i + 1, row: j + 1, col: i + 1, x, y, v, ax: { up, right: cross(v, up) }, pa: cols * rows === 1 ? wrap(+sc.pa) : paOfDir(v, up) });
    }
  }
  return out;
}
/** Corners of one panel (wDeg x hDeg): top left, top right, bottom right, bottom left as seen on the sky. */
export function panelCorners(p, wDeg, hDeg) {
  const a = Math.tan(wDeg * DEG / 2), b = Math.tan(hDeg * DEG / 2);
  return [planePoint(p.v, p.ax, -a, b), planePoint(p.v, p.ax, a, b), planePoint(p.v, p.ax, a, -b), planePoint(p.v, p.ax, -a, -b)];
}
/** The mosaic read-out: "3 × 2 panels, 15% overlap: 81.2′ × 36.6′" (nothing for a single frame). */
export function mosaicReadout(s, sc) {
  const { cols, rows, ov } = mosaicOf(sc);
  if (cols * rows === 1) return '';
  const L = mosaicLayout(s.wDeg, s.hDeg, cols, rows, ov);
  return `${cols} × ${rows} = ${cols * rows} panels, ${n4(ov)}% overlap: ${fmtField(L.wDeg, L.hDeg)}`;
}

// ---------- the plan, written out for the telescope ----------
/** Everything the panel list shows, for frame setting sc centred at J2000 unit vector c. name: the target ('' if none);
 *  when: a time stamp (text) for the positions, which matters for anything that moves. */
export function scopePlan(sc, c, name = '', when = '') {
  const s = scopeSpec(sc), m = mosaicOf(sc), L = mosaicLayout(s.wDeg, s.hDeg, m.cols, m.rows, m.ov);
  const panels = mosaicPanels(c, s.wDeg, s.hDeg, sc).map((p) => { const q = pinOf(p.v); return { n: p.n, row: p.row, col: p.col, ra: q.ra, dec: q.dec, pa: p.pa }; });
  const cc = pinOf(c);
  return { name, when, spec: s, cols: m.cols, rows: m.rows, ov: m.ov, pa: mod(sc.pa, 360), wDeg: L.wDeg, hDeg: L.hDeg, ra: cc.ra, dec: cc.dec, panels };
}
/** RA (deg) as "00h 42m 44.3s" and Dec as "+41° 16′ 09″" (fmt), or in ASCII for a script ("00h42m44.3s", "+41d16m09s"). */
export function raHMS(deg, ascii = false) {
  let t = Math.round(mod(deg, 360) / 15 * 36000) / 10; if (t >= 86400) t -= 86400;
  const h = Math.floor(t / 3600), m = Math.floor((t - h * 3600) / 60), x = (t - h * 3600 - m * 60).toFixed(1).padStart(4, '0');
  return ascii ? `${pad2(h)}h${pad2(m)}m${x}s` : `${pad2(h)}h ${pad2(m)}m ${x}s`;
}
export function decDMS(deg, ascii = false) {
  const t = Math.round(Math.abs(deg) * 3600), d = Math.floor(t / 3600), m = Math.floor((t - d * 3600) / 60), x = t - d * 3600 - m * 60;
  const sg = deg < 0 && t > 0 ? (ascii ? '-' : '−') : '+';
  return ascii ? `${sg}${pad2(d)}d${pad2(m)}m${pad2(x)}s` : `${sg}${pad2(d)}° ${pad2(m)}′ ${pad2(x)}″`;
}
const pad2 = (v) => String(v).padStart(2, '0');
const paTxt = (pa) => { const v = mod(Math.round(pa * 10) / 10, 360); return v.toFixed(1); };
function planHead(P) {
  const s = P.spec, one = P.cols * P.rows === 1;
  return {
    title: (P.name ? P.name + ': ' : '') + (one ? 'single frame' : `mosaic of ${P.cols} × ${P.rows} = ${P.cols * P.rows} panels, ${n4(P.ov)}% overlap`),
    gear: `Telescope: ${s.telLabel}. Camera: ${s.camLabel}.`,
    field: `Field of one frame: ${fmtField(s.wDeg, s.hDeg)}${s.scale ? `, ${s.scale.toFixed(s.scale < 1 ? 2 : 1)}″/px` : ''}.` + (one ? '' : ` Whole mosaic: ${fmtField(P.wDeg, P.hDeg)}.`),
    angle: `Camera angle: ${paTxt(P.pa)}° (position angle of the top side, from north through east).`,
  };
}
/** "Copy as text": a plain list to print or keep in notes. */
export function planText(P) {
  const h = planHead(P), L = [h.title, h.gear, h.field, h.angle];
  if (P.cols * P.rows > 1) L.push(`Center: RA ${raHMS(P.ra)}, Dec ${decDMS(P.dec)}.`);
  L.push(`Positions J2000${P.when ? ', worked out for ' + P.when : ''}. Panels row by row from the top left as the camera sees it.`, '');
  L.push('Panel  RA (J2000)      Dec (J2000)     Angle');
  for (const p of P.panels) L.push(`${String(p.n).padEnd(5)}  ${raHMS(p.ra)}   ${decDMS(p.dec)}   ${paTxt(p.pa).padStart(5)}°`);
  return L.join('\n') + '\n';
}
const asciiOnly = (t) => t.replace(/×/g, 'x').replace(/′/g, "'").replace(/″/g, '"').replace(/°/g, ' deg').replace(/[^\x20-\x7e]/g, '?');
const jsStr = (t) => '"' + t.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[^\x20-\x7e]/g, (ch) => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')) + '"';
/** "Copy script for TheSkyX": a JavaScript for TheSkyX Professional's Run Java Script window (Tools menu). As pasted it only
 *  centres TheSkyX's star chart on one panel and lists the panels; slewing the mount and turning the rotator are commented-out
 *  lines the user must switch on. Coordinates are J2000 (RA in hours, Dec in degrees): sky6StarChart.RightAscension and
 *  .Declination are Epoch 2000 (Software Bisque's scripting reference), while sky6RASCOMTele.SlewToRaDec expects the current
 *  epoch, so the slew line first precesses with sky6Utils.Precess2000ToNow. ASCII only. See NOTES.md for the sources. */
export function planScript(P) {
  const h = planHead(P), base = P.name || 'Panel', N = P.panels.length;
  const fovChart = Math.max(0.05, Math.min(90, Math.round(Math.max(P.wDeg, P.hDeg) * 1.6 * 100) / 100));
  const L = [
    '/* Java Script */',
    `// ${asciiOnly(h.title)}`,
    `// From the astro-labs planetarium${P.when ? ', ' + asciiOnly(P.when) : ''}.`,
    `// ${asciiOnly(h.gear)}`,
    `// ${asciiOnly(h.field)}`,
    `// ${asciiOnly(h.angle)}`,
    '//',
    '// For TheSkyX Professional: Tools > Run Java Script, paste this in, then Run.',
    '// As it stands it only centers the star chart on panel SHOW and lists the panels.',
    '// It does NOT move the telescope or the camera rotator (see the end).',
    '//',
    '// Each panel: name, RA (J2000, hours), Dec (J2000, degrees), position angle (degrees, north through east).',
    'var PANELS = [',
  ];
  P.panels.forEach((p, i) => {
    const nm = N === 1 ? base : `${base} panel ${p.n}`;
    L.push(`  [${jsStr(nm)}, ${(mod(p.ra, 360) / 15).toFixed(6)}, ${p.dec.toFixed(5)}, ${paTxt(p.pa)}]${i < N - 1 ? ',' : ''}   // ${raHMS(p.ra, true)} ${decDMS(p.dec, true)}`);
  });
  L.push('];',
    `var SHOW = 1;        // the panel to center the chart on (1 to ${N})`,
    `var FOV = ${fovChart};      // the chart's field of view in degrees`,
    '',
    'var p = PANELS[SHOW - 1];',
    'sky6StarChart.RightAscension = p[1];',
    'sky6StarChart.Declination = p[2];',
    'sky6StarChart.FieldOfView = FOV;',
    'sky6StarChart.Refresh();',
    '',
    '// TO SLEW THE TELESCOPE to panel SHOW: delete the two slashes at the start of the next line. Check the mount is',
    '// ready and the slew is safe first. (The mount wants coordinates of today\'s date, so J2000 is precessed first.)',
    '// sky6RASCOMTele.Connect(); sky6Utils.Precess2000ToNow(p[1], p[2]); sky6RASCOMTele.SlewToRaDec(sky6Utils.dOut0, sky6Utils.dOut1, p[0]);',
    '',
    '// TO TURN THE CAMERA ROTATOR to the panel\'s angle: delete the slashes on the next line. Not yet checked: the',
    '// rotator\'s angle must first be matched to the sky (e.g. by a plate solve), or it may count from another zero.',
    '// ccdsoftCamera.rotatorConnect(); ccdsoftCamera.rotatorGotoPositionAngle(p[3]);',
    '',
    'var list = "";',
    'for (var i = 0; i < PANELS.length; i++) list += PANELS[i][0] + ": RA " + PANELS[i][1] + " h, Dec " + PANELS[i][2] + " deg, PA " + PANELS[i][3] + " deg\\n";',
    'out = "Chart centered on " + p[0] + "\\n" + list;',
    '');
  return L.join('\n');
}

// ---------- URL parameters ----------
//   scope=c14 | c14r | lunt | dwarf3 | <focal mm>[,<aperture mm>]       the telescope
//   cam=asi071 | asi183 | asi290 | asi174 | asi220 | <w>x<h>x<pixel µm>  the camera (e.g. 4944x3284x4.78)
//   field=<w>x<h>              a field typed directly, in arcminutes (in place of a camera)
//   angle=<deg>                camera angle (position angle of the top side)
//   pin=<ra>,<dec>             pinned at that J2000 place (degrees); without it the frame follows the selected object
//   mosaic=<cols>x<rows>       a mosaic of panels, 1 to 6 each way (none, or 1x1: a single frame)
//   overlap=<percent>          the panels' overlap, 0 to 50 (none: 15)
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
  const m = mosaicOf(sc);
  if (m.cols * m.rows > 1) { q.set('mosaic', m.cols + 'x' + m.rows); if (m.ov !== OVERLAP_DEFAULT) q.set('overlap', n4(m.ov)); }
  return q;
}
/** Read the frame's parameters: a partial setting (with on: true) or null when the link asks for no frame. */
export function scopeFromQuery(q) {
  const get = (k) => (q.get(k) || '').trim();
  if (!['scope', 'cam', 'field', 'angle', 'pin', 'mosaic', 'overlap'].some((k) => get(k))) return null;
  const s = { on: true, pa: 0, pin: null, mc: 1, mr: 1, ov: OVERLAP_DEFAULT };      // (no angle: 0; no pin: following; no mosaic: one frame)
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
  const [mc, mr] = get('mosaic').toLowerCase().split('x').map(Number);
  if (Number.isInteger(mc) && Number.isInteger(mr) && mc >= 1 && mr >= 1 && mc <= MOSAIC_MAX && mr <= MOSAIC_MAX) Object.assign(s, { mc, mr });
  const ov = parseFloat(get('overlap')); if (isFinite(ov) && ov >= 0 && ov <= OVERLAP_MAX) s.ov = ov;
  return s;
}
/** A J2000 unit vector from a pinned place, and back. */
export const pinVec = (pin) => sph(pin.ra, pin.dec);
export function pinOf(v) { const s = toSph(v); return { ra: mod(s.lon, 360), dec: s.lat }; }
