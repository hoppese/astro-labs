// VENDORED COPY from telescope-control (Seth Hopper's private repo), file server/safety.js, version 0.0.1, commit 9035170 (2026-12-21).
// Do not edit here: change it in telescope-control and copy it again. Copied unchanged (it imports ./astro.js, the copy beside it).
// The copy's own tests: planetarium/tools/observe/tc-tests (copies of telescope-control's tests, run with node --test).
// ----------------------------------------------------------------------------------------------------------------
// THE SAFETY GATE. Every command that could move anything passes through evaluate() before it is sent.
// Pure functions only: no network, no clock reads (the time is passed in), so every rule is unit-tested.
//
// evaluate(command, ctx) -> { allowed, reasons[], warnings[], details }
//   reasons  = why it is refused (empty when allowed); plain English, shown in the panel and the log.
//   warnings = allowed, but worth knowing (e.g. "will reach the meridian limit in 12 minutes").
//
// ctx = { config, now, status, lockout, devices }
//   status: the controller's latest mount reading (see controller.js, mountStatus()).
//   lockout: null, or { reason } after a dead-man action; motion stays locked until a person presses Resume.

import {
  pointing, separation, sunRaDec, altAz, counterweightUp, counterweightPhi, hoursUntilCounterweightLimit,
  normalPierSide, mechanicalFromPointing, pointingFromMechanical, lstHours, hourAngle, separationAltAz,
  PIER_EAST, PIER_WEST,
} from './astro.js';

const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const fmt = (x, d = 1) => (fin(x) ? x.toFixed(d) : String(x));
const sideName = (s) => (s === PIER_EAST ? 'east side of the pier (looking west)' : s === PIER_WEST ? 'west side of the pier (looking east)' : 'unknown pier side');

export const MOTION_COMMANDS = new Set(['slew', 'unpark', 'park', 'tracking', 'jog']);

// ---------------------------------------------------------------------------------------------
// 1. Is the mount's reported state fresh, complete and self-consistent?
// ---------------------------------------------------------------------------------------------
export function statusProblems(status, config, now) {
  const L = config.limits;
  const p = [];
  if (!status || !fin(status.readAt)) return ['There has been no successful reading from the mount yet.'];
  const age = now - status.readAt;
  if (!(age >= -1000)) p.push('The last mount reading is time-stamped in the future: the clocks disagree.');
  if (age > config.connection.staleAfterMs) p.push(`The last good mount reading is ${fmt(age / 1000, 1)} s old (must be under ${fmt(config.connection.staleAfterMs / 1000, 1)} s).`);
  const m = status.mount || {};
  if (!fin(m.ra) || m.ra < 0 || m.ra >= 24) p.push(`The mount reported an impossible right ascension (${fmt(m.ra, 3)}).`);
  if (!fin(m.dec) || m.dec < -90 || m.dec > 90) p.push(`The mount reported an impossible declination (${fmt(m.dec, 3)}).`);
  if (m.sideOfPier !== PIER_EAST && m.sideOfPier !== PIER_WEST) p.push('The mount does not report which side of the pier the tube is on.');
  if (status.motionImplausible) p.push(`The reported position jumped faster than the mount can move (${status.motionImplausible}).`);
  // Site: the mount's idea of where it is must match ours, or its horizon and meridian are not ours.
  if (status.site) {
    if (!fin(status.site.latitude) || !fin(status.site.longitude)) p.push('The mount did not report its site latitude/longitude.');
    else {
      const dLat = Math.abs(status.site.latitude - config.site.latitude);
      let dLon = Math.abs(status.site.longitude - config.site.longitude); if (dLon > 180) dLon = 360 - dLon;
      if (dLat > L.siteToleranceDeg || dLon > L.siteToleranceDeg) {
        p.push(`The mount thinks it is at latitude ${fmt(status.site.latitude, 3)}, longitude ${fmt(status.site.longitude, 3)}; this server is set to ${fmt(config.site.latitude, 3)}, ${fmt(config.site.longitude, 3)}.`);
      }
    }
  } else p.push('The mount\'s site latitude/longitude has not been read.');
  if (p.length) return p;
  // Sidereal time: catches a wrong clock or time zone in the mount (which makes its hour angles wrong).
  const lst = lstHours(status.readAt, config.site.longitude);
  if (fin(m.siderealTime)) {
    let d = Math.abs(m.siderealTime - lst) * 60; if (d > 720) d = 1440 - d;
    if (d > L.siderealTimeToleranceMin) p.push(`The mount's sidereal time differs from ours by ${fmt(d, 1)} minutes: its clock, date or longitude is wrong.`);
  } else p.push('The mount did not report its sidereal time.');
  // Its own alt/az must agree with ours (computed from its RA/Dec at the moment of the reading).
  if (fin(m.alt) && fin(m.az)) {
    const ours = altAz(hourAngle(lst, m.ra), m.dec, config.site.latitude);
    const d = separationAltAz(m.alt, m.az, ours.alt, ours.az);
    if (d > L.positionToleranceDeg) p.push(`The mount's altitude/azimuth (${fmt(m.alt)}°, ${fmt(m.az)}°) disagree with its RA/Dec by ${fmt(d, 2)}°.`);
  } else p.push('The mount did not report altitude/azimuth.');
  return p;
}

// ---------------------------------------------------------------------------------------------
// 2. Is a given pointing (RA/Dec on a given pier side, at a given moment) inside every limit?
// ---------------------------------------------------------------------------------------------
export function pointingProblems({ ra, dec, pierSide }, config, now) {
  const L = config.limits;
  const p = [];
  const where = pointing(now, config.site, ra, dec);
  const cwUp = counterweightUp(where.ha, pierSide);
  if (where.alt < L.altitudeFloorDeg) {
    p.push(where.alt < 0
      ? `That is below the horizon (altitude ${fmt(where.alt)}°).`
      : `That is only ${fmt(where.alt)}° above the horizon; the lowest allowed is ${fmt(L.altitudeFloorDeg, 0)}°.`);
  }
  if (dec < L.decMinDeg) p.push(`Declination ${fmt(dec)}° is south of the limit (${fmt(L.decMinDeg, 0)}°).`);
  if (dec > L.decMaxDeg) p.push(`Declination ${fmt(dec)}° is north of the limit (${fmt(L.decMaxDeg, 1)}°).`);
  if (cwUp > L.counterweightUpLimitDeg) {
    p.push(`On the ${sideName(pierSide)} the counterweight would be ${fmt(cwUp)}° above horizontal (limit ${fmt(L.counterweightUpLimitDeg, 0)}°): the tube would be past the meridian, toward the pier.`);
  }
  return { problems: p, ...where, counterweightUp: cwUp, phi: counterweightPhi(where.ha, pierSide) };
}

export function sunInfo(config, now) {
  const s = sunRaDec(now);
  const w = pointing(now, config.site, s.ra, s.dec);
  const up = w.alt > config.sun.sunUpAltitudeDeg;
  return { ra: s.ra, dec: s.dec, alt: w.alt, az: w.az, up, guarded: config.sun.avoidanceEnabled && up };
}

// ---------------------------------------------------------------------------------------------
// 3. The slew path. We do not know exactly how the mount's firmware moves its two axes, so we try three
//    plausible paths in mechanical axis angles: both axes together, RA axis first, Dec axis first.
//    Because each axis moves monotonically and the counterweight/declination limits are a box in axis angles,
//    a path between two in-limit end points stays in limits. What CAN happen in between: the tube may sweep low,
//    or near the Sun. Low sweeps are reported as a warning, the Sun as a refusal.
// ---------------------------------------------------------------------------------------------
export function slewPathSamples(from, to, steps = 40) {
  const a = mechanicalFromPointing(from.ha, from.dec, from.pierSide);
  const b = mechanicalFromPointing(to.ha, to.dec, to.pierSide);
  const out = [];
  const lerp = (x, y, t) => x + (y - x) * t;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    out.push([lerp(a.phi, b.phi, t), lerp(a.psi, b.psi, t)]);                          // together
    out.push([lerp(a.phi, b.phi, Math.min(1, 2 * t)), lerp(a.psi, b.psi, Math.max(0, 2 * t - 1))]); // RA first
    out.push([lerp(a.phi, b.phi, Math.max(0, 2 * t - 1)), lerp(a.psi, b.psi, Math.min(1, 2 * t))]); // Dec first
  }
  return out.map(([phi, psi]) => pointingFromMechanical(phi, psi));
}

// ---------------------------------------------------------------------------------------------
// 4. The gate.
// ---------------------------------------------------------------------------------------------
export function evaluate(command, ctx) {
  const { config, now } = ctx;
  const reasons = [];
  const warnings = [];
  const details = {};
  const done = () => ({ allowed: reasons.length === 0, reasons, warnings, details });
  const type = command && command.type;

  if (!fin(now)) { reasons.push('Internal error: no valid clock time.'); return done(); }

  // Stop and "turn things off" are never blocked.
  if (type === 'stop') return done();
  if (type === 'tracking' && command.on === false) return done();
  if (type === 'jog' && command.rate === 0) return done();

  if (config.readOnly === true) {
    reasons.push('The server is in read-only mode (readOnly in telescope.config.json): it only reads the devices. Stop still works.');
    return done();
  }
  const isMotion = MOTION_COMMANDS.has(type);
  if (isMotion && ctx.lockout) {
    reasons.push(`Motion is locked: ${ctx.lockout.reason} Check the telescope, then press Resume.`);
  }
  const mountStatusChecks = () => {
    if (ctx.connection && ctx.connection !== 'connected') reasons.push(`The mount connection is ${ctx.connection}.`);
    reasons.push(...statusProblems(ctx.status, config, now));
  };
  const m = (ctx.status && ctx.status.mount) || {};

  switch (type) {
    case 'slew': {
      const { ra, dec } = command;
      if (!fin(ra) || ra < 0 || ra >= 24) reasons.push(`Right ascension must be a number from 0 to 24 hours (got ${JSON.stringify(ra)}).`);
      if (!fin(dec) || dec < -90 || dec > 90) reasons.push(`Declination must be a number from -90 to +90 degrees (got ${JSON.stringify(dec)}).`);
      if (reasons.length && !ctx.lockout) return done();
      if (!fin(ra) || !fin(dec)) return done();
      mountStatusChecks();
      if (m.atPark === true) reasons.push('The mount is parked. Unpark it first.');
      // Which side of the pier will the mount use? Prefer the mount's own answer; otherwise the normal state.
      const ha = pointing(now, config.site, ra, dec).ha;
      let side = command.destinationSideOfPier;
      if (side !== PIER_EAST && side !== PIER_WEST) {
        side = normalPierSide(ha);
        warnings.push('The mount did not say which side of the pier it will use; assuming the normal side for this hour angle.');
      }
      const t = pointingProblems({ ra, dec, pierSide: side }, config, now);
      reasons.push(...t.problems);
      Object.assign(details, { alt: t.alt, az: t.az, ha: t.ha, pierSide: side, counterweightUp: t.counterweightUp });
      if (!t.problems.length) {
        const h = hoursUntilCounterweightLimit(t.ha, side, config.limits.counterweightUpLimitDeg);
        details.minutesOfTracking = h * 60;
        if (h * 60 < config.limits.trackingWarnMinutes) {
          warnings.push(`Only ${fmt(h * 60, 0)} minutes of tracking before the meridian limit stops it.`);
        }
      }
      // Sun.
      const sun = sunInfo(config, now);
      details.sun = { alt: sun.alt, guarded: sun.guarded };
      if (sun.guarded) {
        const sep = separation(ra, dec, sun.ra, sun.dec);
        details.sunSeparation = sep;
        if (sep < config.sun.avoidanceDeg) reasons.push(`The Sun is up and the target is only ${fmt(sep)}° from it (keep-away zone ${fmt(config.sun.avoidanceDeg, 0)}°).`);
      }
      // Path from where the mount is now (only if we know where that is).
      if (fin(m.ra) && fin(m.dec) && (m.sideOfPier === PIER_EAST || m.sideOfPier === PIER_WEST)) {
        const lst = lstHours(now, config.site.longitude);
        const from = { ha: hourAngle(lst, m.ra), dec: m.dec, pierSide: m.sideOfPier };
        const startCW = counterweightUp(from.ha, from.pierSide);
        if (startCW > config.limits.counterweightUpLimitDeg) warnings.push(`The mount is already outside the counterweight limit (${fmt(startCW)}° above horizontal); this slew brings it back inside.`);
        const samples = slewPathSamples(from, { ha, dec, pierSide: side });
        let minAlt = Infinity, minSun = Infinity;
        for (const s of samples) {
          const aa = altAz(s.ha, s.dec, config.site.latitude);
          minAlt = Math.min(minAlt, aa.alt);
          if (sun.guarded) minSun = Math.min(minSun, separation(lst - s.ha, s.dec, sun.ra, sun.dec));
        }
        details.pathMinAlt = minAlt;
        if (minAlt < 0) warnings.push(`On the way the tube may sweep as low as ${fmt(minAlt)}° (below the horizon) while the axes turn.`);
        if (sun.guarded && minSun < config.sun.avoidanceDeg && !reasons.some((r) => r.includes('Sun'))) {
          reasons.push(`The Sun is up and the slew path may pass within ${fmt(minSun)}° of it.`);
        }
      }
      return done();
    }

    case 'unpark':
      mountStatusChecks();
      if (m.atPark === false) warnings.push('The mount is not parked.');
      return done();

    case 'park':
      mountStatusChecks();
      return done();

    case 'tracking': {
      if (command.on !== true) { reasons.push('Tracking must be turned on or off.'); return done(); }
      mountStatusChecks();
      if (m.atPark === true) reasons.push('The mount is parked. Unpark it first.');
      if (fin(m.ra) && fin(m.dec)) {
        const t = pointingProblems({ ra: m.ra, dec: m.dec, pierSide: m.sideOfPier }, config, now);
        if (t.problems.length) reasons.push('Tracking would move the telescope from a position that is already outside the limits:', ...t.problems);
      }
      return done();
    }

    case 'jog': {
      const { axis, rate } = command;
      if (axis !== 0 && axis !== 1) reasons.push('The axis must be 0 (right ascension) or 1 (declination).');
      if (!fin(rate)) reasons.push(`The speed must be a number (got ${JSON.stringify(rate)}).`);
      else if (Math.abs(rate) > config.limits.maxManualRateDegPerSec) reasons.push(`${fmt(Math.abs(rate), 2)}°/s is faster than the allowed hand-paddle speed (${fmt(config.limits.maxManualRateDegPerSec, 2)}°/s).`);
      mountStatusChecks();
      if (m.atPark === true) reasons.push('The mount is parked. Unpark it first.');
      if (fin(m.ra) && fin(m.dec)) {
        const t = pointingProblems({ ra: m.ra, dec: m.dec, pierSide: m.sideOfPier }, config, now);
        if (t.problems.length) reasons.push('The telescope is outside the limits; use Park (or the hand controller) to bring it back:', ...t.problems);
      }
      return done();
    }

    case 'focuser.move': {
      const f = (ctx.devices && ctx.devices.focuser) || {};
      const pos = command.position;
      if (!Number.isInteger(pos)) reasons.push(`The focuser position must be a whole number (got ${JSON.stringify(pos)}).`);
      else {
        if (!fin(f.maxStep)) reasons.push('The focuser\'s range is not known yet.');
        else if (pos < 0 || pos > f.maxStep) reasons.push(`Focuser position ${pos} is outside its range (0 to ${f.maxStep}).`);
        if (!fin(f.position)) reasons.push('The focuser\'s current position is not known.');
        else if (Math.abs(pos - f.position) > config.focuser.maxStepPerMove) reasons.push(`That is a move of ${Math.abs(pos - f.position)} steps; the most allowed in one move is ${config.focuser.maxStepPerMove}.`);
      }
      return done();
    }

    case 'filter.set': {
      const names = (ctx.devices && ctx.devices.filterwheel && ctx.devices.filterwheel.names) || [];
      const pos = command.position;
      if (!Number.isInteger(pos) || pos < 0 || pos >= names.length) reasons.push(`Filter slot ${JSON.stringify(pos)} does not exist (the wheel has ${names.length}).`);
      return done();
    }

    case 'camera.expose': {
      const cam = (ctx.devices && ctx.devices.camera) || {};
      const { duration, gain, bin } = command;
      if (!fin(duration) || duration < 0.001 || duration > config.camera.maxExposureSec) reasons.push(`Exposure must be from 0.001 to ${config.camera.maxExposureSec} seconds (got ${JSON.stringify(duration)}).`);
      if (!fin(gain) || !Number.isInteger(gain) || (fin(cam.gainMin) && gain < cam.gainMin) || (fin(cam.gainMax) && gain > cam.gainMax)) reasons.push(`Gain must be a whole number from ${cam.gainMin ?? '?'} to ${cam.gainMax ?? '?'} (got ${JSON.stringify(gain)}).`);
      const maxBin = Math.min(config.camera.maxBin, fin(cam.maxBin) ? cam.maxBin : config.camera.maxBin);
      if (!Number.isInteger(bin) || bin < 1 || bin > maxBin) reasons.push(`Binning must be 1 to ${maxBin} (got ${JSON.stringify(bin)}).`);
      if (cam.exposing) reasons.push('The camera is already taking a picture.');
      return done();
    }

    case 'switch.set': {
      const n = (ctx.devices && ctx.devices.switch && ctx.devices.switch.count) || 0;
      if (!Number.isInteger(command.id) || command.id < 0 || command.id >= n) reasons.push(`Switch ${JSON.stringify(command.id)} does not exist.`);
      if (typeof command.on !== 'boolean') reasons.push('A switch must be set on or off.');
      return done();
    }

    default:
      reasons.push(`Unknown command ${JSON.stringify(type)}: refused.`);
      return done();
  }
}

// ---------------------------------------------------------------------------------------------
// 5. Guards that run on EVERY reading (not just when a command is sent): what the server does by itself.
//    Returns a list of { action, reason } for the controller to carry out.
// ---------------------------------------------------------------------------------------------
export function continuousGuards(status, config, now, { slewDeadline = null } = {}) {
  const out = [];
  const m = status && status.mount;
  if (!m || !fin(m.ra) || !fin(m.dec)) return out;
  const moving = m.slewing === true;
  const w = pointing(now, config.site, m.ra, m.dec);
  if (moving && w.alt < config.limits.motionTripwireAltDeg) {
    out.push({ action: 'abort', reason: `the mount reports pointing at altitude ${fmt(w.alt)}° while moving (tripwire ${config.limits.motionTripwireAltDeg}°)` });
  }
  if (moving && fin(slewDeadline) && now > slewDeadline) {
    out.push({ action: 'abort', reason: 'the slew is taking much longer than it should' });
  }
  if (m.tracking === true && (m.sideOfPier === PIER_EAST || m.sideOfPier === PIER_WEST)) {
    const cw = counterweightUp(w.ha, m.sideOfPier);
    if (cw > config.limits.counterweightUpLimitDeg && !moving) {
      out.push({ action: 'trackingOff', reason: `tracking reached the meridian limit (counterweight ${fmt(cw)}° above horizontal)` });
    } else if (w.alt < config.limits.altitudeFloorDeg - 2 && !moving) {
      out.push({ action: 'trackingOff', reason: `tracking carried the telescope below the altitude floor (${fmt(w.alt)}°)` });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// 6. ONE CONTROLLER AT A TIME. Compare two consecutive readings; anything the mount did that this server
//    did not command means another program (TheSky, a hand controller, CPWI) is driving it.
//    `ours` = { lastCommandAt, parking } from the controller: changes within `graceMs` of our own command,
//    and the end of a park we asked for, are ours. Returns a list of plain-English reasons (empty = nothing odd).
// ---------------------------------------------------------------------------------------------
export function externalControlSigns(prev, cur, ours, config, graceMs = 2 * config.connection.pollMs + 1000) {
  const out = [];
  if (!prev || !cur || !prev.mount || !cur.mount || !fin(prev.readAt) || !fin(cur.readAt)) return out;
  const a = prev.mount, b = cur.mount;
  const recent = fin(ours && ours.lastCommandAt) && cur.readAt - ours.lastCommandAt <= graceMs;
  if (recent) return out;
  if (a.slewing === false && b.slewing === true) out.push('the mount started moving');
  if (a.atPark === true && b.atPark === false) out.push('the mount was unparked');
  if (a.atPark === false && b.atPark === true && !(ours && ours.parking)) out.push('the mount was parked');
  if (a.tracking !== b.tracking && typeof a.tracking === 'boolean' && typeof b.tracking === 'boolean' && !(ours && ours.parking && b.tracking === false)) {
    out.push(b.tracking ? 'tracking was turned on' : 'tracking was turned off (by another program, or the mount\'s own limit switch)');
  }
  // Position jumps while nothing should be moving: tracking holds RA/Dec still, not tracking holds HA/Dec still.
  if (a.slewing === false && b.slewing === false && fin(a.ra) && fin(b.ra) && fin(a.dec) && fin(b.dec)) {
    const lon = config.site.longitude;
    let moved;
    if (b.tracking) moved = separation(a.ra, a.dec, b.ra, b.dec);
    else moved = separation(hourAngle(lstHours(prev.readAt, lon), a.ra), a.dec, hourAngle(lstHours(cur.readAt, lon), b.ra), b.dec);
    if (moved > 0.1) out.push(`the telescope moved ${fmt(moved, 2)}° without a command from this server`);
  }
  return out;
}
