// COPY of telescope-control test/helpers.mjs (version 0.0.1, commit 9035170), run on the vendored copy in js/observe/vendor/. Only the import paths differ.
// Shared test helpers: a config like the real one, and a mount status that is consistent with a pointing.
import { loadConfig } from '../../../js/observe/vendor/config.js';
import { lstHours, altAz, hourAngle, norm24, PIER_EAST, PIER_WEST, normalPierSide } from '../../../js/observe/vendor/astro.js';

export const NIGHT = Date.parse('2026-12-21T03:00:00Z'); // Sun about 53 degrees below the horizon
export const DAY = Date.parse('2026-06-21T17:00:00Z');   // Sun 71 degrees up

export function testConfig(overrides = {}) {
  return loadConfig({ overrides: { log: { dir: null }, ...overrides } });
}

/** A fresh, consistent reading of a mount pointing at hour angle `ha` (h) and `dec` (deg) at time `now`. */
export function statusAt(config, now, { ha, dec, pierSide, slewing = false, tracking = true, atPark = false, ageMs = 500 } = {}) {
  const readAt = now - ageMs;
  const lst = lstHours(readAt, config.site.longitude);
  const ra = norm24(lst - ha);
  const { alt, az } = altAz(ha, dec, config.site.latitude);
  return {
    readAt,
    mount: { ra, dec, alt, az, sideOfPier: pierSide ?? normalPierSide(ha), slewing, tracking, atPark, siderealTime: lst },
    site: { latitude: config.site.latitude, longitude: config.site.longitude },
  };
}

/** RA (h) of a target at hour angle `ha` at time `now`. */
export function raAt(config, now, ha) { return norm24(lstHours(now, config.site.longitude) - ha); }

export { PIER_EAST, PIER_WEST, hourAngle };
