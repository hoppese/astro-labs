// observe/nightsky.js: the Moon and the clock as imaging/night.js wants them, from the planetarium's own astronomy (js/astro.js). Pure (no DOM).
import { A } from '../astro.js';
import { makeNight } from '../imaging/night.js';
import { wallToMs, wallParts } from '../timeutil.js';

/** The Moon seen from a site ({ latitude, longitude, elevationM }): t (ms) -> { ra (h), dec (J2000), alt, phase (degrees from full), lit (0 to 1), waxing }. */
export function moonFrom(site) {
  const o = new A.Observer(site.latitude, site.longitude, site.elevationM || 0), kept = new Map();
  return (ms) => {
    const key = Math.round(ms / 1000); let m = kept.get(key); if (m) return m;
    const t = A.MakeTime(new Date(ms)), j = A.Equator(A.Body.Moon, t, o, false, true), d = A.Equator(A.Body.Moon, t, o, true, true), ill = A.Illumination(A.Body.Moon, t);
    m = { ra: j.ra, dec: j.dec, alt: A.Horizon(t, o, d.ra, d.dec, null).altitude, phase: ill.phase_angle, lit: ill.phase_fraction, waxing: A.MoonPhase(t) < 180 };
    if (kept.size > 4000) kept.clear(); kept.set(key, m); return m;
  };
}
/** A night at a place whose clocks keep zone tz. */
export const noonAt = ([y, m, d], tz) => wallToMs(y, m, d, 12, 0, 0, tz);
export const nightAt = (no, tz, more) => makeNight(no, (date) => noonAt(date, tz), more);
/** Today's date where the clocks keep zone tz: [year, month, day]. */
export const todayAt = (ms, tz) => { const w = wallParts(ms, tz); return [w.year, w.month, w.day]; };
/** When the student arrives: the Sun `below` degrees down in the evening of that night. */
export function eveningOf(night, sunAltitude, below = 9) { let t = night.noon + 3600e3; while (sunAltitude(t) > -below && t < night.noon + 12 * 3600e3) t += 60e3; return t; }
