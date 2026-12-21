// COPY of telescope-control test/safety.test.mjs (version 0.0.1, commit 9035170), run on the vendored copy in js/observe/vendor/. Only the import paths differ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, statusProblems, continuousGuards, externalControlSigns, slewPathSamples } from '../../../js/observe/vendor/safety.js';
import { testConfig, statusAt, raAt, NIGHT, DAY, PIER_EAST, PIER_WEST } from './helpers.mjs';
import { haDecFromAltAz, sunRaDec, pointing } from '../../../js/observe/vendor/astro.js';

const config = testConfig();
const ctxAt = (now, statusOpts = { ha: -2, dec: 30 }, extra = {}) => ({ config, now, status: statusAt(config, now, statusOpts), lockout: null, connection: 'connected', ...extra });
const slew = (now, ha, dec, extra = {}) => ({ type: 'slew', ra: raAt(config, now, ha), dec, ...extra });
const refused = (r, pattern) => { assert.equal(r.allowed, false, 'should be refused'); if (pattern) assert.ok(r.reasons.some((x) => pattern.test(x)), `reasons ${JSON.stringify(r.reasons)} should match ${pattern}`); };
const allowed = (r) => assert.equal(r.allowed, true, `should be allowed, but: ${JSON.stringify(r.reasons)}`);

// ---------------------------------------------------------------- the happy path
test('a high target east of the meridian, at night, with a fresh reading, is allowed', () => {
  const r = evaluate(slew(NIGHT, -2, 40), ctxAt(NIGHT));
  allowed(r);
  assert.equal(r.details.pierSide, PIER_WEST);
  assert.ok(r.details.alt > 40);
});

test('Stop is allowed with no reading at all, while locked, and while lost', () => {
  allowed(evaluate({ type: 'stop' }, { config, now: NIGHT, status: null, lockout: { reason: 'x' }, connection: 'lost' }));
  allowed(evaluate({ type: 'tracking', on: false }, { config, now: NIGHT, status: null, connection: 'lost' }));
  allowed(evaluate({ type: 'jog', axis: 0, rate: 0 }, { config, now: NIGHT, status: null, connection: 'lost' }));
});

// ---------------------------------------------------------------- where it points
test('REFUSED: a target below the horizon', () => {
  refused(evaluate(slew(NIGHT, 0, -60), ctxAt(NIGHT)), /below the horizon/);
});

test('REFUSED: a target above the horizon but under the altitude floor', () => {
  const low = haDecFromAltAz(8, 100, config.site.latitude); // 8 degrees up in the east
  refused(evaluate(slew(NIGHT, low.ha, low.dec), ctxAt(NIGHT)), /only 8\.0° above the horizon/);
});

test('a target exactly at the floor is allowed; just under it is refused', () => {
  const at = haDecFromAltAz(15.05, 120, config.site.latitude);
  const under = haDecFromAltAz(14.95, 120, config.site.latitude);
  allowed(evaluate(slew(NIGHT, at.ha, at.dec), ctxAt(NIGHT)));
  refused(evaluate(slew(NIGHT, under.ha, under.dec), ctxAt(NIGHT)), /above the horizon/);
});

test('REFUSED: declination outside the configured limits', () => {
  const c2 = testConfig({ limits: { decMinDeg: -10 } });
  const r = evaluate({ type: 'slew', ra: raAt(c2, NIGHT, 0), dec: -20 }, { config: c2, now: NIGHT, status: statusAt(c2, NIGHT, { ha: -2, dec: 30 }), connection: 'connected' });
  refused(r, /south of the limit/);
});

// ---------------------------------------------------------------- the pier and the meridian
test('REFUSED: past the meridian on the wrong side (tube toward the pier)', () => {
  // Target 1 hour WEST of the meridian, but the mount says it will stay on the west side of the pier (looking east).
  refused(evaluate(slew(NIGHT, 1, 30, { destinationSideOfPier: PIER_WEST }), ctxAt(NIGHT)), /counterweight would be 15\.0° above horizontal/);
});

test('the same target on the normal side is allowed', () => {
  allowed(evaluate(slew(NIGHT, 1, 30, { destinationSideOfPier: PIER_EAST }), ctxAt(NIGHT)));
});

test('REFUSED: through the pier: an east target with the tube on the east side', () => {
  refused(evaluate(slew(NIGHT, -1.5, 20, { destinationSideOfPier: PIER_EAST }), ctxAt(NIGHT)), /past the meridian, toward the pier/);
});

test('a little past the meridian (inside the 5 degree allowance) is allowed, with a tracking-time warning', () => {
  const r = evaluate(slew(NIGHT, 0.2, 30, { destinationSideOfPier: PIER_WEST }), ctxAt(NIGHT));
  allowed(r);
  assert.ok(r.warnings.some((w) => /minutes of tracking/.test(w)), JSON.stringify(r.warnings));
});

test('if the mount does not say which side it will use, the normal side is assumed and a warning given', () => {
  const r = evaluate(slew(NIGHT, -2, 40), ctxAt(NIGHT));
  assert.ok(r.warnings.some((w) => /did not say which side/.test(w)));
});

// ---------------------------------------------------------------- nonsense input
test('REFUSED: NaN, Infinity, text, null, absurd numbers', () => {
  for (const [ra, dec] of [[NaN, 10], [10, NaN], [Infinity, 10], [10, -Infinity], ['12', 10], [null, 10], [undefined, 10], [24, 10], [-0.001, 10], [10, 90.001], [10, -1e9], [1e300, 1e300]]) {
    const r = evaluate({ type: 'slew', ra, dec }, ctxAt(NIGHT));
    refused(r);
  }
});

test('REFUSED: unknown commands and missing commands', () => {
  refused(evaluate({ type: 'selfDestruct' }, ctxAt(NIGHT)), /Unknown command/);
  refused(evaluate(null, ctxAt(NIGHT)), /Unknown command/);
  refused(evaluate({}, ctxAt(NIGHT)), /Unknown command/);
});

test('REFUSED: no valid clock time', () => {
  refused(evaluate(slew(NIGHT, -2, 40), { ...ctxAt(NIGHT), now: NaN }), /clock/);
});

// ---------------------------------------------------------------- stale, unknown, inconsistent readings
test('REFUSED: no reading yet', () => {
  refused(evaluate(slew(NIGHT, -2, 40), { config, now: NIGHT, status: null, connection: 'connected' }), /no successful reading/);
  refused(evaluate({ type: 'unpark' }, { config, now: NIGHT, status: null, connection: 'connected' }), /no successful reading/);
});

test('REFUSED: a stale reading (unpark, slew, tracking on, jog, park)', () => {
  const ctx = ctxAt(NIGHT, { ha: -2, dec: 30, ageMs: 5000 });
  for (const cmd of [{ type: 'unpark' }, slew(NIGHT, -2, 40), { type: 'tracking', on: true }, { type: 'jog', axis: 0, rate: 0.5 }, { type: 'park' }]) refused(evaluate(cmd, ctx), /s old/);
});

test('REFUSED: connection not "connected"', () => {
  refused(evaluate({ type: 'unpark' }, ctxAt(NIGHT, undefined, { connection: 'stale' })), /connection is stale/);
});

test('REFUSED: a reading time-stamped in the future', () => {
  refused(evaluate({ type: 'unpark' }, ctxAt(NIGHT, { ha: -2, dec: 30, ageMs: -60000 })), /future/);
});

test('REFUSED: impossible or missing values in the reading', () => {
  const s = statusAt(config, NIGHT, { ha: -2, dec: 30 });
  for (const patch of [{ ra: NaN }, { ra: 25 }, { dec: 91 }, { dec: undefined }, { sideOfPier: -1 }, { sideOfPier: undefined }]) {
    const bad = { ...s, mount: { ...s.mount, ...patch } };
    assert.ok(statusProblems(bad, config, NIGHT).length > 0, `should object to ${JSON.stringify(patch)}`);
    refused(evaluate({ type: 'unpark' }, { config, now: NIGHT, status: bad, connection: 'connected' }));
  }
});

test('REFUSED: the mount thinks it is somewhere else (site mismatch)', () => {
  const s = statusAt(config, NIGHT, { ha: -2, dec: 30 });
  s.site = { latitude: 40.5, longitude: config.site.longitude };
  refused(evaluate({ type: 'unpark' }, { config, now: NIGHT, status: s, connection: 'connected' }), /thinks it is at latitude 40\.500/);
});

test('REFUSED: the mount clock is wrong (sidereal time off by 10 minutes)', () => {
  const s = statusAt(config, NIGHT, { ha: -2, dec: 30 });
  s.mount.siderealTime += 10 / 60;
  refused(evaluate({ type: 'unpark' }, { config, now: NIGHT, status: s, connection: 'connected' }), /sidereal time differs/);
});

test('REFUSED: the mount\'s altitude/azimuth disagree with its RA/Dec', () => {
  const s = statusAt(config, NIGHT, { ha: -2, dec: 30 });
  s.mount.alt += 3;
  refused(evaluate({ type: 'unpark' }, { config, now: NIGHT, status: s, connection: 'connected' }), /disagree/);
});

test('REFUSED: the position jumped implausibly', () => {
  const s = statusAt(config, NIGHT, { ha: -2, dec: 30 });
  s.motionImplausible = '40°/s';
  refused(evaluate({ type: 'unpark' }, { config, now: NIGHT, status: s, connection: 'connected' }), /jumped/);
});

test('REFUSED: slewing while parked; tracking while parked', () => {
  const ctx = ctxAt(NIGHT, { ha: -6, dec: 90, atPark: true, tracking: false, pierSide: PIER_WEST });
  refused(evaluate(slew(NIGHT, -2, 40), ctx), /parked/);
  refused(evaluate({ type: 'tracking', on: true }, ctx), /parked/);
});

// ---------------------------------------------------------------- lockout
test('REFUSED: all motion while locked; Stop still allowed', () => {
  const ctx = ctxAt(NIGHT, undefined, { lockout: { reason: 'Another program appears to be controlling the mount.' } });
  for (const cmd of [slew(NIGHT, -2, 40), { type: 'unpark' }, { type: 'park' }, { type: 'tracking', on: true }, { type: 'jog', axis: 1, rate: 0.2 }]) refused(evaluate(cmd, ctx), /Motion is locked/);
  allowed(evaluate({ type: 'stop' }, ctx));
});

// ---------------------------------------------------------------- Sun
test('REFUSED: a slew near the Sun when the Sun is up', () => {
  const sun = sunRaDec(DAY);
  const r = evaluate({ type: 'slew', ra: sun.ra + 0.5, dec: sun.dec }, ctxAt(DAY, { ha: -2, dec: 50 }));
  refused(r, /Sun is up/);
});

test('a slew far from the Sun in daytime is allowed', () => {
  const sun = sunRaDec(DAY);
  const r = evaluate({ type: 'slew', ra: (sun.ra + 6) % 24, dec: 70 }, ctxAt(DAY, { ha: -2, dec: 70 }));
  // allowed unless it happens to be low; check only that the Sun was not the reason
  assert.ok(!r.reasons.some((x) => /Sun/.test(x)), JSON.stringify(r.reasons));
});

test('Sun avoidance can be turned off in the configuration (the future Lunt profile)', () => {
  const c2 = testConfig({ sun: { avoidanceEnabled: false } });
  const sun = sunRaDec(DAY);
  const r = evaluate({ type: 'slew', ra: sun.ra, dec: sun.dec }, { config: c2, now: DAY, status: statusAt(c2, DAY, { ha: -2, dec: 50 }), connection: 'connected' });
  assert.ok(!r.reasons.some((x) => /Sun/.test(x)));
});

test('REFUSED: a slew whose path sweeps past the Sun, even if both ends are far from it', () => {
  // Start and end straddle the Sun on the same declination; the path in between crosses it.
  const sun = sunRaDec(DAY);
  const sp = pointing(DAY, config.site, sun.ra, sun.dec);
  const start = statusAt(config, DAY, { ha: sp.ha - 3, dec: sun.dec, pierSide: PIER_WEST });
  const r = evaluate({ type: 'slew', ra: raAt(config, DAY, sp.ha + 2.5), dec: sun.dec, destinationSideOfPier: PIER_WEST }, { config, now: DAY, status: start, connection: 'connected' });
  refused(r, /Sun/);
});

// ---------------------------------------------------------------- jog, devices
test('jog: speed limit, axis check, NaN', () => {
  refused(evaluate({ type: 'jog', axis: 0, rate: 2 }, ctxAt(NIGHT)), /faster than the allowed/);
  refused(evaluate({ type: 'jog', axis: 2, rate: 0.5 }, ctxAt(NIGHT)), /axis/);
  refused(evaluate({ type: 'jog', axis: 0, rate: NaN }, ctxAt(NIGHT)), /must be a number/);
  allowed(evaluate({ type: 'jog', axis: 0, rate: -0.5 }, ctxAt(NIGHT)));
});

test('jog and tracking refused when already outside the limits', () => {
  const ctx = ctxAt(NIGHT, { ha: 1, dec: 30, pierSide: PIER_WEST });
  refused(evaluate({ type: 'jog', axis: 0, rate: 0.5 }, ctx), /outside the limits/);
  refused(evaluate({ type: 'tracking', on: true }, ctx), /outside the limits/);
});

test('focuser, filter wheel, camera, switch: ranges', () => {
  const devices = { focuser: { maxStep: 60000, position: 30000 }, filterwheel: { names: ['L', 'R', 'G', 'B', 'Ha'] }, camera: { gainMin: 0, gainMax: 300, maxBin: 4 }, switch: { count: 1 } };
  const ctx = { ...ctxAt(NIGHT), devices };
  allowed(evaluate({ type: 'focuser.move', position: 31000 }, ctx));
  refused(evaluate({ type: 'focuser.move', position: 60001 }, ctx), /outside its range/);
  refused(evaluate({ type: 'focuser.move', position: 40000 }, ctx), /most allowed/);
  refused(evaluate({ type: 'focuser.move', position: 30000.5 }, ctx), /whole number/);
  allowed(evaluate({ type: 'filter.set', position: 4 }, ctx));
  refused(evaluate({ type: 'filter.set', position: 5 }, ctx), /does not exist/);
  allowed(evaluate({ type: 'camera.expose', duration: 2, gain: 90, bin: 2 }, ctx));
  refused(evaluate({ type: 'camera.expose', duration: 0, gain: 90, bin: 1 }, ctx), /Exposure/);
  refused(evaluate({ type: 'camera.expose', duration: 2, gain: 301, bin: 1 }, ctx), /Gain/);
  refused(evaluate({ type: 'camera.expose', duration: 2, gain: 90, bin: 5 }, ctx), /Binning/);
  refused(evaluate({ type: 'camera.expose', duration: 2, gain: 90, bin: 1 }, { ...ctx, devices: { ...devices, camera: { ...devices.camera, exposing: true } } }), /already/);
  allowed(evaluate({ type: 'switch.set', id: 0, on: true }, ctx));
  refused(evaluate({ type: 'switch.set', id: 1, on: true }, ctx), /does not exist/);
  refused(evaluate({ type: 'switch.set', id: 0, on: 'yes' }, ctx), /on or off/);
});

// ---------------------------------------------------------------- continuous guards
test('guards: tracking stops at the meridian limit', () => {
  const s = statusAt(config, NIGHT, { ha: 0.5, dec: 30, pierSide: PIER_WEST, tracking: true });
  const g = continuousGuards(s, config, NIGHT);
  assert.deepEqual(g.map((x) => x.action), ['trackingOff']);
});

test('guards: tracking stops when it carries the telescope under the floor', () => {
  const low = haDecFromAltAz(10, 250, config.site.latitude);
  const s = statusAt(config, NIGHT, { ha: low.ha, dec: low.dec, tracking: true });
  assert.deepEqual(continuousGuards(s, config, NIGHT).map((x) => x.action), ['trackingOff']);
});

test('guards: tripwire aborts a move that points below -10 degrees, and an overdue slew', () => {
  const low = haDecFromAltAz(-20, 180, config.site.latitude);
  const s = statusAt(config, NIGHT, { ha: low.ha, dec: low.dec, slewing: true });
  assert.ok(continuousGuards(s, config, NIGHT).some((x) => x.action === 'abort'));
  const ok = statusAt(config, NIGHT, { ha: -2, dec: 40, slewing: true });
  assert.deepEqual(continuousGuards(ok, config, NIGHT), []);
  assert.ok(continuousGuards(ok, config, NIGHT, { slewDeadline: NIGHT - 1 }).some((x) => /longer/.test(x.reason)));
});

test('guards: nothing to do for a normal tracking position', () => {
  assert.deepEqual(continuousGuards(statusAt(config, NIGHT, { ha: -2, dec: 40 }), config, NIGHT), []);
});

// ---------------------------------------------------------------- one controller at a time
test('external control: changes we did not command are flagged', () => {
  const a = statusAt(config, NIGHT, { ha: -2, dec: 40, tracking: true });
  const later = (patch, dt = 1000) => { const b = statusAt(config, NIGHT + dt, { ha: -2 + dt / 3600e3, dec: 40, tracking: true }); b.mount = { ...b.mount, ra: a.mount.ra, ...patch }; return b; };
  const none = { lastCommandAt: null, parking: false };
  assert.deepEqual(externalControlSigns(a, later({}), none, config), [], 'steady tracking is not suspicious');
  assert.match(externalControlSigns(a, later({ slewing: true }), none, config).join(), /started moving/);
  assert.match(externalControlSigns(a, later({ tracking: false }), none, config).join(), /tracking was turned off/);
  assert.match(externalControlSigns(a, later({ dec: 41 }), none, config).join(), /moved 1\.00°/);
  const parked = statusAt(config, NIGHT, { ha: -6, dec: 90, atPark: true, tracking: false, pierSide: PIER_WEST });
  const unparked = { ...parked, readAt: parked.readAt + 1000, mount: { ...parked.mount, atPark: false } };
  assert.match(externalControlSigns(parked, unparked, none, config).join(), /unparked/);
});

test('external control: our own recent command, or the end of our park, is not flagged', () => {
  const a = statusAt(config, NIGHT, { ha: -2, dec: 40, tracking: true });
  const b = { ...a, readAt: a.readAt + 1000, mount: { ...a.mount, slewing: true } };
  assert.deepEqual(externalControlSigns(a, b, { lastCommandAt: a.readAt + 200 }, config), []);
  const c = { ...a, mount: { ...a.mount, atPark: false, tracking: false, slewing: false } };
  const d = { ...c, readAt: c.readAt + 1000, mount: { ...c.mount, atPark: true } };
  assert.deepEqual(externalControlSigns(c, d, { lastCommandAt: c.readAt - 60000, parking: true }, config), []);
  assert.match(externalControlSigns(c, d, { lastCommandAt: c.readAt - 60000, parking: false }, config).join(), /was parked/);
});

test('slew path samples start and end at the end points', () => {
  const s = slewPathSamples({ ha: -2, dec: 10, pierSide: PIER_WEST }, { ha: 3, dec: 50, pierSide: PIER_EAST });
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(near(s[0].ha, -2) && near(s[0].dec, 10));
  const last = s[s.length - 1];
  assert.ok(near(last.ha, 3) && near(last.dec, 50) && last.pierSide === PIER_EAST);
});

test('read-only mode refuses everything except Stop and turning things off', () => {
  const ro = testConfig({ readOnly: true });
  const ctx = { config: ro, now: NIGHT, status: statusAt(ro, NIGHT, { ha: -2, dec: 30 }), connection: 'connected' };
  for (const cmd of [slew(NIGHT, -2, 40), { type: 'unpark' }, { type: 'park' }, { type: 'tracking', on: true }, { type: 'jog', axis: 0, rate: 0.1 }, { type: 'focuser.move', position: 1 }, { type: 'camera.expose', duration: 1, gain: 1, bin: 1 }]) {
    refused(evaluate(cmd, ctx), /read-only/);
  }
  allowed(evaluate({ type: 'stop' }, ctx));
  allowed(evaluate({ type: 'tracking', on: false }, ctx));
});
