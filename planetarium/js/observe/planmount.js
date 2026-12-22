// observe/planmount.js: the simulated mount as the job planner sees it (the "mount" of imaging/plan.js). Every "may it go there" is the vendored safety
// gate's answer (through mount.js checkSlew), and every limit is worked out with the vendored coordinate math and the gate's own numbers. Pure (no DOM).
// The real telescope software would write its own such object around its own gate and its own mount.
import { precessFromJ2000, hourAngle, lstHours, altAz, normalPierSide, mechanicalFromPointing, hoursUntilCounterweightLimit, sunRaDec, pointing, PIER_EAST, PIER_WEST } from './vendor/astro.js';
import { createMount, checkSlew, startSlew, park, arrivalTime, PARK } from './mount.js';

const D2R = Math.PI / 180, SIDEREAL_HOUR_MS = 3600e3 * 86164.0905 / 86400;      // an hour of hour angle, in clock time
/** The settings of the safety gate for a site and a telescope of imaging/sites.js. A fork mount has no meridian limit; in the south the declination limit is the north's, mirrored. */
export function configFor(site, tel, loadConfig) {
  const south = site.lat < 0, c = loadConfig({ overrides: { site: { name: site.name, latitude: site.lat, longitude: site.lon, elevationM: site.elev }, limits: { altitudeFloorDeg: tel.mount.floor, ...(south ? { decMinDeg: -90, decMaxDeg: 35 } : {}) } } });
  if (tel.mount.fork) { c.fork = true; c.limits.counterweightUpLimitDeg = 200; } return c;
}
export function createPlanMount(config) {
  const site = config.site, floor = config.limits.altitudeFloorDeg, cw = config.limits.counterweightUpLimitDeg;
  const ofDate = (to, t) => { const d = precessFromJ2000(to.ra, to.dec, t); return { ...d, ha: hourAngle(lstHours(t, site.longitude), d.ra) }; };
  const axes = (p, t) => { if (p.parked) return PARK; const d = ofDate(p, t); return mechanicalFromPointing(d.ha, d.dec, p.side); };
  const at = (from, t) => { const m = createMount(t); if (!from.parked) { Object.assign(m, axes(from, t)); m.parked = false; m.tracking = true; } return m; };
  /** The hour angle at which this declination crosses the altitude limit: 12 = always above it, null = never above it. */
  const crossing = (dec) => { const p = site.latitude * D2R, d = dec * D2R, c = (Math.sin(floor * D2R) - Math.sin(p) * Math.sin(d)) / (Math.cos(p) * Math.cos(d)); return c <= -1 ? 12 : c >= 1 ? null : Math.acos(c) / D2R / 15; };
  const sunAltitude = (t) => { const s = sunRaDec(t); return pointing(t, site, s.ra, s.dec).alt; };
  /** From t on, when the gate begins to count the Sun as up (a day at most). Kept for the night: it is asked for at every frame. */
  let kept = null;
  function sunUp(t) {
    const lim = config.sun.sunUpAltitudeDeg; if (kept && t >= kept.from && t < kept.at) return kept.at;
    if (sunAltitude(t) > lim) return t;
    let a = t; while (a < t + 86400e3 && sunAltitude(a + 600e3) <= lim) a += 600e3;
    if (a >= t + 86400e3) { kept = { from: t, at: Infinity }; return Infinity; }
    let b = a + 600e3; while (b - a > 1000) { const m = (a + b) / 2; if (sunAltitude(m) > lim) b = m; else a = m; }
    kept = { from: t, at: b }; return b;
  }
  return {
    floor, fork: !!config.fork,
    sides: (to, t) => { if (config.fork) return [PIER_WEST]; const s = normalPierSide(ofDate(to, t).ha); return [s, s === PIER_EAST ? PIER_WEST : PIER_EAST]; },
    check(from, to, t) {
      return checkSlew(at(from, t), config, to.ra, to.dec, t, to.side);
    },
    /** The slew carried out by a copy of the simulated mount, so that the plan and the run agree to a fraction of a second. */
    slewSeconds(from, to, t) {
      const m = at(from, t); if (to.parked) park(m, t); else { const d = ofDate(to, t); startSlew(m, d.ra, d.dec, to.side, t); }
      return (arrivalTime(m, site, t) - t) / 1000;
    },
    limits(to, t) {
      const d = ofDate(to, t), H = crossing(d.dec), out = [{ kind: 'sun', at: sunUp(t) }, { kind: 'meridian', at: t + 3600e3 * hoursUntilCounterweightLimit(d.ha, to.side, cw) }];
      if (H === null || d.ha < -H) out.push({ kind: 'altitude', at: t }); else if (H < 12) out.push({ kind: 'altitude', at: t + (H - d.ha) * SIDEREAL_HOUR_MS });
      return out;
    },
    lowUntil(to, t) { const d = ofDate(to, t), H = crossing(d.dec); return H !== null && d.ha < -H ? t + (-H - d.ha) * SIDEREAL_HOUR_MS : null; },
    /** The next time after t that the target crosses the meridian: { t, lower: true when it does so under the pole }. */
    crossing(to, t) { const ha = ofDate(to, t).ha; return ha < 0 ? { t: t - ha * SIDEREAL_HOUR_MS, lower: false } : { t: t + (12 - ha) * SIDEREAL_HOUR_MS, lower: true }; },
    /** A simulated mount standing on `pos` at time t (for a night played back). */
    stand: at,
    /** Position angle of the zenith at the target (the parallactic angle, degrees). */
    zenithAngle(to, t) { const d = ofDate(to, t), H = d.ha * 15 * D2R, p = site.latitude * D2R, e = d.dec * D2R; return Math.atan2(Math.sin(H), Math.tan(p) * Math.cos(e) - Math.sin(e) * Math.cos(H)) / D2R; },
    altitude: (to, t) => { const d = ofDate(to, t); return altAz(d.ha, d.dec, site.latitude).alt; },
    sunAltitude,
  };
}
