// COPY of telescope-control test/astro.test.mjs (version 0.0.1, commit 9035170), run on the vendored copy in js/observe/vendor/. Only the import paths differ.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../../../js/observe/vendor/astro.js';

const EARLHAM = { latitude: 39.8244, longitude: -84.9142 };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (tolerance ${tol})`);
const t = (iso) => Date.parse(iso);

test('Greenwich mean sidereal time matches Meeus examples 12.a and 12.b', () => {
  // 1987 April 10, 0h UT: 13h 10m 46.3668s
  near(A.gmstHours(t('1987-04-10T00:00:00Z')), 13 + 10 / 60 + 46.3668 / 3600, 2e-6, 'example 12.a');
  // 1987 April 10, 19:21:00 UT: 8h 34m 57.0896s
  near(A.gmstHours(t('1987-04-10T19:21:00Z')), 8 + 34 / 60 + 57.0896 / 3600, 2e-6, 'example 12.b');
});

// Reference values computed with astronomy-engine (Don Cross, MIT licence) for the Earlham site.
// Its sidereal time is apparent (includes nutation, at most ~1.2 s), so the tolerance is 0.0005 h.
const REF = [
  { iso: '2026-12-21T03:00:00Z', gast: 8.980380995116366, sun: { ra: 17.944938246827284, dec: -23.436295251325237, alt: -53.069499260466216, az: 284.33002841886685 }, vega: { ra: 18.63082880992907, dec: 38.80632236134543, alt: 0.803792845523148, az: 323.54963431655426 } },
  { iso: '2027-03-15T02:30:00Z', gast: 13.998666209951384, sun: { ra: 23.64995392399823, dec: -2.2727297434549634, alt: -31.460894179173806, az: 296.72395537651073 }, vega: { ra: 18.630974955688774, dec: 38.80639241820189, alt: -7.953728201596917, az: 19.87660999687122 } },
  { iso: '2026-06-21T17:00:00Z', gast: 10.993778712880196, sun: { ra: 6.024819468870038, dec: 23.436898927719437, alt: 71.41357897167943, az: 148.7590287209064 }, vega: { ra: 18.63052399025156, dec: 38.80558196334415, alt: -9.377370507685711, az: 344.7398970273738 } },
];
const VEGA_J2000 = { ra: 18 + 36 / 60 + 56.3 / 3600, dec: 38 + 47 / 60 + 1 / 3600 };

for (const r of REF) {
  test(`Earlham, ${r.iso}: sidereal time, Sun, Vega precessed and its altitude/azimuth`, () => {
    const ms = t(r.iso);
    near(A.gmstHours(ms), r.gast, 0.0005, 'GMST vs GAST');
    const sun = A.sunRaDec(ms);
    near(sun.ra, r.sun.ra, 0.003, 'Sun RA (h)');
    near(sun.dec, r.sun.dec, 0.02, 'Sun Dec');
    const sp = A.pointing(ms, EARLHAM, sun.ra, sun.dec);
    near(sp.alt, r.sun.alt, 0.05, 'Sun altitude');
    near(sp.az, r.sun.az, 0.1, 'Sun azimuth');
    const v = A.precessFromJ2000(VEGA_J2000.ra, VEGA_J2000.dec, ms);
    near(v.ra, r.vega.ra, 0.0007, 'Vega RA of date (h)');
    near(v.dec, r.vega.dec, 0.01, 'Vega Dec of date');
    const vp = A.pointing(ms, EARLHAM, r.vega.ra, r.vega.dec);
    near(vp.alt, r.vega.alt, 0.02, 'Vega altitude');
    near(vp.az, r.vega.az, 0.05, 'Vega azimuth');
  });
}

test('altitude/azimuth basics: zenith, pole, meridian', () => {
  near(A.altAz(0, EARLHAM.latitude, EARLHAM.latitude).alt, 90, 1e-9, 'dec = latitude on the meridian is the zenith');
  near(A.altAz(5, 90, EARLHAM.latitude).alt, EARLHAM.latitude, 1e-9, 'the pole is at altitude = latitude');
  near(A.altAz(0, 0, EARLHAM.latitude).az, 180, 1e-9, 'equator on the meridian is due south');
  near(A.altAz(-6, 0, EARLHAM.latitude).az, 90, 1e-9, 'equator at HA -6h is due east');
  const back = A.haDecFromAltAz(30, 120, EARLHAM.latitude);
  const fwd = A.altAz(back.ha, back.dec, EARLHAM.latitude);
  near(fwd.alt, 30, 1e-9, 'round trip alt'); near(fwd.az, 120, 1e-9, 'round trip az');
});

test('hour angle normalization and separation', () => {
  near(A.hourAngle(1, 23), 2, 1e-12, 'wraps through 0h');
  near(A.hourAngle(23, 1), -2, 1e-12, 'wraps the other way');
  near(A.separation(0, 0, 6, 0), 90, 1e-9, '6h on the equator is 90 degrees');
  near(A.separation(1, 89.9, 13, 89.9), 0.2, 1e-9, 'across the pole');
});

test('German equatorial geometry: counterweight angle on each pier side', () => {
  // pierWest (looking east): counterweight down at HA -6h, horizontal at the meridian, up past it.
  near(A.counterweightUp(-6, A.PIER_WEST), -90, 1e-9, 'west side, HA -6h');
  near(A.counterweightUp(0, A.PIER_WEST), 0, 1e-9, 'west side, on the meridian');
  near(A.counterweightUp(1, A.PIER_WEST), 15, 1e-9, 'west side, 1h past');
  // pierEast (looking west): counterweight down at HA +6h, up when pointing east of the meridian.
  near(A.counterweightUp(6, A.PIER_EAST), -90, 1e-9, 'east side, HA +6h');
  near(A.counterweightUp(-0.5, A.PIER_EAST), 7.5, 1e-9, 'east side, 30 min east of the meridian');
  near(A.counterweightUp(11.9, A.PIER_EAST), -1.5, 1e-9, 'east side, near the lower meridian');
  assert.equal(A.normalPierSide(2), A.PIER_EAST);
  assert.equal(A.normalPierSide(-2), A.PIER_WEST);
});

test('mechanical axis angles round-trip', () => {
  for (const [ha, dec, side] of [[-3, 20, A.PIER_WEST], [4, -10, A.PIER_EAST], [0.2, 60, A.PIER_WEST], [-11, 80, A.PIER_EAST]]) {
    const m = A.mechanicalFromPointing(ha, dec, side);
    const p = A.pointingFromMechanical(m.phi, m.psi);
    near(p.ha, ha, 1e-9, 'ha'); near(p.dec, dec, 1e-9, 'dec'); assert.equal(p.pierSide, side);
  }
});

test('time until the meridian limit', () => {
  near(A.hoursUntilCounterweightLimit(-1, A.PIER_WEST, 0), 0.99727, 1e-4, 'one sidereal hour to the meridian');
  near(A.hoursUntilCounterweightLimit(-1, A.PIER_WEST, 15), 2 * 0.99727, 1e-4, 'plus one hour past it');
  assert.equal(A.hoursUntilCounterweightLimit(1, A.PIER_WEST, 5), 0, 'already past');
});

test('parsing typed coordinates', () => {
  near(A.parseRA('16h41m41.2s'), 16 + 41 / 60 + 41.2 / 3600, 1e-12, 'h m s');
  near(A.parseRA('16 41 41.2'), 16 + 41 / 60 + 41.2 / 3600, 1e-12, 'spaces');
  near(A.parseRA('16:41:41.2'), 16 + 41 / 60 + 41.2 / 3600, 1e-12, 'colons');
  near(A.parseRA('16.5'), 16.5, 1e-12, 'decimal');
  near(A.parseDec('-05 23 28'), -(5 + 23 / 60 + 28 / 3600), 1e-12, 'negative dec');
  near(A.parseDec('−0 30'), -0.5, 1e-12, 'unicode minus, -0 degrees');
  near(A.parseDec('+36°27′36″'), 36.46, 1e-12, 'degree signs');
  for (const bad of ['', 'abc', '24', '25 00 00', '12 61 00', '1 2 3 4', null, undefined, 'NaN', 'Infinity']) assert.ok(Number.isNaN(A.parseRA(bad)), `RA "${bad}" must be rejected`);
  for (const bad of ['91', '-90.5', 'north', '45 99']) assert.ok(Number.isNaN(A.parseDec(bad)), `Dec "${bad}" must be rejected`);
});

test('formatting', () => {
  assert.equal(A.formatRA(16 + 41 / 60 + 41 / 3600), '16h 41m 41s');
  assert.equal(A.formatRA(23.99999999), '00h 00m 00s');
  assert.equal(A.formatDec(-5.391), '-05° 23′ 28″');
  assert.equal(A.formatHA(-0.5), '-0h 30m');
  assert.equal(A.formatRA(NaN), '—');
});
