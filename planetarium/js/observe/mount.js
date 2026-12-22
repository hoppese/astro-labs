// observe/mount.js: the simulated German equatorial mount (the CGX-L): two axes, pier side, slews that take time, tracking.
// Pure (no DOM); the geometry and the safety gate are the vendored copies from telescope-control (vendor/astro.js, vendor/safety.js),
// so the pier sides, the counterweight limit and every refusal are the ones the real control software uses.
//
// Axis angles (vendor/astro.js): phi = the RA axis, the counterweight bar's angle from straight down (+-90 = horizontal);
// psi = the Dec axis (psi <= 90: tube on the WEST side of the pier, looking east; psi > 90: the EAST side, looking west).
// Coordinates: the mount works in RA/Dec of the date (as real mounts do), turned from and back to J2000 with the same
// precession formula both ways (vendor/astro.js precessFromJ2000 and its inverse below), so a slew lands exactly on its J2000 target.

import {
  lstHours, hourAngle, altAz, norm24, precessFromJ2000, pointingFromMechanical, mechanicalFromPointing, normalPierSide,
  counterweightUp, SIDEREAL_RATE_DEG_PER_SEC, PIER_EAST, PIER_WEST,
} from './vendor/astro.js';
import { evaluate } from './vendor/safety.js';
import { MOUNT } from './equipment.js';

export { PIER_EAST, PIER_WEST };
export const PARK = { phi: 0, psi: 90 };        // counterweight down, tube along the polar axis (Celestron's "index" position)
/** The mount in use: its top speed, and the pole it parks at (the south one in the south). The planetarium has one telescope at a time. */
let rate = MOUNT.maxRateDegPerSec;
export function fitMount({ south = false, rate: r = MOUNT.maxRateDegPerSec } = {}) { PARK.psi = south ? -90 : 90; rate = r; }
const D2R = Math.PI / 180;

/** J2000 RA (h), Dec (deg) from RA/Dec of the date: precessFromJ2000 inverted by iteration (exact to 1e-9 degree). */
export function toJ2000(raHours, decDeg, ms) {
  // worked as vectors (an RA/Dec iteration overshoots near the pole): move the guess by the error until precessing it lands
  const goal = vecFromRaDec(raHours, decDeg);
  let v = goal.slice();
  for (let k = 0; k < 6; k++) {
    const g = raDecFromVec(v), p = precessFromJ2000(g.ra, g.dec, ms), q = vecFromRaDec(p.ra, p.dec);
    v = unit3([v[0] + goal[0] - q[0], v[1] + goal[1] - q[1], v[2] + goal[2] - q[2]]);
  }
  return raDecFromVec(v);
}
const unit3 = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
export const vecFromRaDec = (raHours, decDeg) => { const a = raHours * 15 * D2R, d = decDeg * D2R; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
export function raDecFromVec(v) { let ra = Math.atan2(v[1], v[0]) / D2R / 15; if (ra < 0) ra += 24; return { ra, dec: Math.asin(Math.max(-1, Math.min(1, v[2]))) / D2R }; }

/** The position angle of the frame's top side: the camera angle set on the rotator, measured with the tube west of the pier
 *  (looking east); after a meridian flip (tube east of the pier) the whole optical train has turned half round, and so has the frame. */
export const framePA = (angle, side) => (((angle + (side === PIER_EAST ? 180 : 0)) % 360) + 360) % 360;

export function createMount(t0) {
  return { phi: PARK.phi, psi: PARK.psi, vphi: 0, vpsi: 0, tracking: false, parked: true, target: null, t: t0, slewStart: null, rule: 'auto' };
}

/** Where the mount points at time t: hour angle (h), RA/Dec of the date, pier side, alt/az, J2000 RA/Dec and unit vector. */
export function pointingOf(m, site, t = m.t) {
  const p = pointingFromMechanical(m.phi, m.psi), lst = lstHours(t, site.longitude);
  const ra = norm24(lst - p.ha), aa = altAz(p.ha, p.dec, site.latitude), j = toJ2000(ra, p.dec, t);
  return { ha: p.ha, dec: p.dec, ra, pierSide: p.pierSide, alt: aa.alt, az: aa.az, raJ: j.ra, decJ: j.dec, vec: vecFromRaDec(j.ra, j.dec), counterweightUp: counterweightUp(p.ha, p.pierSide) };
}

/** The pier side the mount will use for a target at hour angle ha. 'auto': the normal side for the hour angle (what the
 *  telescope-control simulator does). 'current': stay on the side it is on while the firmware's own limit allows (the CGX-L
 *  tracks up to 20 degrees past the meridian), as Celestron's "favor current side" setting does. */
export function chooseSide(m, ha) {
  if (m.rule === 'current' && !m.parked) {
    const side = pointingFromMechanical(m.phi, m.psi).pierSide;
    if (counterweightUp(ha, side) <= MOUNT.firmwarePastMeridianDeg) return side;
  }
  return normalPierSide(ha);
}

/** A fresh, consistent reading of the mount, in the form the safety gate reads (telescope-control's controller status). */
export function statusOf(m, site, t) {
  const p = pointingOf(m, site, t);
  return { readAt: t, mount: { ra: p.ra, dec: p.dec, alt: p.alt, az: p.az, sideOfPier: p.pierSide, slewing: !!m.target, tracking: m.tracking, atPark: false, siderealTime: lstHours(t, site.longitude) },
    site: { latitude: site.latitude, longitude: site.longitude } };
}

/** Ask the safety gate whether the mount may slew to J2000 (raJ hours, decJ degrees) at time t. The parked mount is
 *  treated as unparked at its park position (the simulator unparks it with the slew, as the control panel's Go does).
 *  want: a pier side, when the caller (a job, imaging/plan.js) has chosen one; the gate judges it all the same.
 *  Returns the gate's {allowed, reasons, warnings, details} plus side (the pier side) and the target of date. */
export function checkSlew(m, config, raJ, decJ, t, want = null) {
  const d = precessFromJ2000(raJ, decJ, t), ha = hourAngle(lstHours(t, config.site.longitude), d.ra);
  const side = want === null ? chooseSide(m, ha) : want;
  const r = evaluate({ type: 'slew', ra: d.ra, dec: d.dec, destinationSideOfPier: side },
    { config, now: t, status: statusOf(m, config.site, t), lockout: null, connection: 'connected' });
  return { ...r, side, raD: d.ra, decD: d.dec };
}

/** Start a slew (call only after checkSlew allowed it). Tracking comes on, as the mount's GoTo does. */
export function startSlew(m, raD, decD, side, t) {
  m.parked = false; m.tracking = true; m.target = { kind: 'radec', ra: raD, dec: decD, side }; m.slewStart = t;
}
export function park(m, t) { m.target = { kind: 'park', ...PARK }; m.tracking = false; m.slewStart = t; }
export function stop(m) { m.target = null; m.vphi = 0; m.vpsi = 0; }

function goalOf(m, site, t) {
  if (!m.target) return null;
  if (m.target.kind === 'park') return { phi: PARK.phi, psi: PARK.psi };
  return mechanicalFromPointing(hourAngle(lstHours(t, site.longitude), m.target.ra), m.target.dec, m.target.side);
}
/** Run the mount forward to time t. Each axis speeds up at the mount's acceleration to its top rate and slows to stop on the goal
 *  (both axes at once, as the CGX-L slews). Tracking turns the RA axis at the sidereal rate. A jump of the clock longer than
 *  `snapAfterSec` finishes a slew at once (the "Skip" button). */
export function advance(m, site, t, { snapAfterSec = 300, cwLimitDeg = Infinity } = {}) {
  let dt = (t - m.t) / 1000;
  if (dt <= 0) { if (m.tracking && !m.target) m.phi += SIDEREAL_RATE_DEG_PER_SEC * dt; m.t = t; return null; }      // the clock run backwards: a tracked target stays put
  let event = null;
  if (m.target && dt > snapAfterSec) { const g = goalOf(m, site, t); m.phi = g.phi; m.psi = g.psi; arrive(m); dt = 0; }
  const vmax = rate, acc = MOUNT.accelDegPerSec2;
  let now = m.t;
  while (dt > 0) {
    const h = Math.min(dt, m.target ? 0.02 : 60);
    now += h * 1000; dt -= h;
    if (m.target) {
      const g = goalOf(m, site, now);
      const glide = m.target.kind === 'radec' ? SIDEREAL_RATE_DEG_PER_SEC : 0;      // the goal itself moves while the sky turns
      m.vphi = axisStep(m.phi, m.vphi, g.phi, glide, vmax, acc, h);
      m.vpsi = axisStep(m.psi, m.vpsi, g.psi, 0, vmax, acc, h);
      m.phi += m.vphi * h; m.psi += m.vpsi * h;
      if (Math.abs(g.phi - m.phi) < 3e-4 && Math.abs(g.psi - m.psi) < 3e-4 && Math.abs(m.vphi - glide) < 0.05 && Math.abs(m.vpsi) < 0.05) { m.phi = g.phi; m.psi = g.psi; arrive(m); }
    } else if (m.tracking) {
      m.phi += SIDEREAL_RATE_DEG_PER_SEC * h;
      // tracking runs into the counterweight limit: stop there (what telescope-control's guard does on every reading)
      const p = pointingFromMechanical(m.phi, m.psi), cw = counterweightUp(p.ha, p.pierSide);
      if (cw > cwLimitDeg && m.phi > 0) { m.phi -= (cw - cwLimitDeg); m.tracking = false; event = 'meridian'; }
    }
  }
  m.t = t;
  return event;
}
function arrive(m) {
  if (m.target && m.target.kind === 'park') { m.parked = true; m.tracking = false; }
  m.target = null; m.vphi = 0; m.vpsi = 0;
}
// velocity for the next step of one axis: as fast as allowed toward the goal, but slow enough to stop there (v^2 = 2 a d)
function axisStep(x, v, goal, glide, vmax, acc, h) {
  const d = goal - x, want = glide + Math.sign(d) * Math.min(vmax, Math.sqrt(2 * acc * Math.abs(d)), Math.abs(d) / h);
  const dv = want - v, lim = acc * h;
  return v + (Math.abs(dv) <= lim ? dv : Math.sign(dv) * lim);
}

/** Time (s) a slew of `deg` degrees on one axis takes from rest to rest: accelerate, coast, slow down. */
export function axisTime(deg, vmax = rate, acc = MOUNT.accelDegPerSec2) {
  const d = Math.abs(deg);
  return d > vmax * vmax / acc ? d / vmax + vmax / acc : 2 * Math.sqrt(d / acc);
}
/** Expected time (s) of a slew from the mount's present axes to J2000 (raJ, decJ) starting at time t (both axes together; the
 *  slower one decides). Ignores the few seconds the sky turns during the slew. */
export function slewEstimate(m, site, raD, decD, side, t) {
  const g = mechanicalFromPointing(hourAngle(lstHours(t, site.longitude), raD), decD, side);
  return Math.max(axisTime(g.phi - m.phi), axisTime(g.psi - m.psi));
}

/** When the slew under way will have arrived, from the mount as it stands at time t (ms): a copy of it is run ahead, by quarters of a second. */
export function arrivalTime(m, site, t) {
  const c = { ...m, target: { ...m.target } }; let at = t; while (c.target && at < t + 600e3) { at += 250; advance(c, site, at); } return at;
}

/** Where the tube and counterweight point, in alt-az (unit vectors: x north, y east, z up), for the side-view drawing. */
export function mountVectors(m, site) {
  const lat = site.latitude * D2R;
  // the polar axis points to the celestial pole: north, up by the latitude
  const pole = [Math.cos(lat), 0, Math.sin(lat)];
  // in the equatorial frame of the axis: hour angle h, declination d -> alt-az vector
  const eqToHor = (haDeg, decDeg) => {
    const H = haDeg * D2R, d = decDeg * D2R;
    const x = Math.cos(d) * Math.cos(H), y = -Math.cos(d) * Math.sin(H), z = Math.sin(d);       // y toward the east is -sin(H)
    // rotate about the east-west axis so that the pole (z) goes to `pole`: north = z cos(lat) ... standard: alt-az from (H, d)
    return [-x * Math.sin(lat) + z * Math.cos(lat), y, x * Math.cos(lat) + z * Math.sin(lat)];
  };
  const p = pointingFromMechanical(m.phi, m.psi);
  const tube = eqToHor(p.ha * 15, p.dec);
  // the counterweight bar lies along the declination axis, square to the polar axis and the tube, on the side away from the
  // tube; it is below horizontal (z < 0) exactly when the gate's counterweight-up angle is negative
  const d = [pole[1] * tube[2] - pole[2] * tube[1], pole[2] * tube[0] - pole[0] * tube[2], pole[0] * tube[1] - pole[1] * tube[0]];
  const dn = Math.hypot(d[0], d[1], d[2]) || 1, up = counterweightUp(p.ha, p.pierSide);
  let cw = d.map((x) => x / dn);
  if (dn < 1e-6) cw = [Math.sin(lat), 0, -Math.cos(lat)];          // tube along the pole (parked): the bar hangs down, square to the polar axis
  else if ((cw[2] < 0) !== (up < 0)) cw = cw.map((x) => -x);
  return { pole, tube, cw, pierSide: p.pierSide };
}
