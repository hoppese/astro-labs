// imaging/night.js: an unattended night: its forecast, the weather that then comes, and what a job left running makes of it. No imports but the job's own
// steps (plan.js) and the table of telescopes and filters (sites.js), no DOM, no clock, no random numbers but those from the night's number: the same night, job and settings always give the same morning.
// It knows no simulator: the mount and the Moon are objects the caller supplies, so the checklist and the limits can be used by the real telescope software later.
//
// FIVE PARTS
//   1. makeNight()    a night's number -> its date, forecast hour by hour, and the weather that really comes (kept under `truth`: never show it beforehand)
//   2. skyFlux ...    how bright moonlight, twilight and lit clouds make the sky
//   3. runNight()     job + night + settings -> every frame with its circumstances, the events, the night log, the state in the morning
//   4. CHECKS, MORNING   the two checklists
//   5. reportOf()     what went wrong, what it cost, and the one check that would have caught it
//
// FAIRNESS, the rule everything here keeps: nothing goes wrong that the forecast, the altitude curve or a setting did not show beforehand. It rains only within
// half an hour of hours whose forecast gave a chance of rain, as often as the forecast says, and Weather watch closes the roof at the first drops: a careful student loses
// frames to rain, never the telescope. Clouds follow the forecast within half an hour and 10 %, and a sky forecast 10 % cloudy or less is clear. There are no surprise breakdowns.
//
// UNITS as in plan.js: ms since 1970, seconds, hours of RA, degrees; temperatures in deg C, wind in km/h, cloud and rain chance in percent, sky brightness in
// V magnitudes per square arcsecond, loss of light in magnitudes.
import { jobSteps } from './plan.js';
import { fieldFault, filterById } from './sites.js';

/** Every number the night's physics rests on. All ASSUMED unless a source is given; to be replaced by what the observatory measures. */
export const RULES = {
  cloudShiftMin: 25, cloudScatter: 10,      // the clouds come up to so many minutes earlier or later than forecast, and so many percent more or fewer
  overcastMag: 6,                           // light lost under thick cloud (6 magnitudes: 1/250 is left)
  surfaceBelowAirC: 2.5,                    // the corrector plate, facing the cold sky, is this much colder than the air: it dews when the dew point is that close
  fogMinutes: 60, fogMag: 3, fogHalo: 0.4,  // wet through after so many minutes; then so much light is lost, and such a part of a star's light is in a wide halo
  focusPerC: 0.8,                           // arcseconds of blur for each deg C since the last focus run
  neverFocusedC: 5,                         // no focus run at all: as if focused last on an evening so much warmer or colder
  gust: 1.5, windFrom: 17, windTrail: 0.004,// gusts over the mean wind; no trouble below windFrom (km/h; a forecast under 15 is always safe); a gust g moves the picture windTrail g^2 arcseconds
  wrongGuide: 0.15,                         // arcseconds per second: the drift when the guider still has the other side's calibration
  flipErrorDeg: 0.15,                       // how far off the telescope lands after a flip, before it is centered again (9 arcminutes)
  calibrateSec: 120,                        // guiding calibration (Seth, 2026-12-22: about 2 minutes)
  coolPerMin: 2, uncooledAbove: 5, steadyC: 1,   // the cooler's pace, a switched-off sensor's warmth above the air, and what counts as steady
  altitudeLimit: 15, obstacleBelow: 2,      // the mount's lowest altitude if the mount does not say (mount.floor); trees and walls begin so many degrees below it
  collisionUpDeg: 25, limitUpDeg: 5,        // counterweight bar above horizontal: where the camera meets the pier (depends on the declination), and the mount's limit
  dawnStopSun: -12,                         // telescope-control's sequence.sunMaxAltitudeDeg
  reserveGB: 2,                             // telescope-control's frames.minFreeGB: no exposure is started with less room than this on the disk
  closeSec: 120,                            // parking and closing the roof
  extinction: 0.2,                          // magnitudes per airmass (as in the image model)
  // when a frame counts as flawed (usable with care) and when as lost
  dim: [0.4, 1.5], bright: [17.9, 16.6], brightTimes: 2 /* (and at least so many times as bright as the dark sky) */, soft: [1.3, 2], trail: [2, 4], warmC: 2,
  narrowGain: 2.5,                          // through a narrow filter moonlight and twilight count so many magnitudes less against the glowing gas
};
const HOUR = 3600e3, D2R = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mixOf = (a, b, f) => a + (b - a) * f;

// ---------------------------------------------------------------- numbers from numbers
const hash = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** A smooth random line through time, 0 to 1, evenly spread, that changes over about `scale` ms. */
function wander(seed, t, scale) { const x = t / scale, i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f), v = mixOf(hash(seed, i), hash(seed, i + 1), s); const q = Math.abs(v - 0.5) * 2, w = q ** 0.8 / 2; return v < 0.5 ? 0.5 - w : 0.5 + w; }

// ================================================================ 1. the night
/** The teaching nights. date: the evening's. Each brings a job, which the student may change. temp: [lowest of the night, how much warmer at dusk]; spread: how far the dew point
 *  stays below that lowest; `clouds`, `rain`, `wind`: hours after noon -> the forecast. */
const calm = () => 6, NONE = () => 0;
const ramp = (h, a, b) => clamp((h - a) / (b - a), 0, 1);
export const NIGHTS = [
  { no: 1, name: 'Clear and easy', date: [2027, 3, 6], job: { name: 'M 81', ra: 9.9259, dec: 69.0653, count: 60, exposure: 120 }, temp: [6, 5], spread: 6 },
  { no: 2, name: 'Clouds at 1 a.m.', date: [2027, 5, 4], job: { name: 'M 82', ra: 9.9312, dec: 69.6797, count: 100, exposure: 180 }, temp: [11, 5], spread: 6, clouds: (h) => 100 * ramp(h, 12.5, 14) },
  { no: 3, name: 'Rain before dawn', date: [2027, 4, 5], job: { name: 'M 101', ra: 14.0535, dec: 54.3489, count: 90, exposure: 180 }, temp: [12, 3], spread: 5, clouds: (h) => 100 * ramp(h, 12.5, 15), rain: (h) => (h >= 18 ? 80 : h >= 16 ? 90 : h >= 15 ? 50 : 0) },
  { no: 4, name: 'Windy evening', date: [2027, 4, 7], job: { name: 'M 101', ra: 14.0535, dec: 54.3489, count: 45, exposure: 120 }, temp: [11, 4], spread: 7, wind: (h) => mixOf(34, 6, ramp(h, 9.5, 12.5)) },
  { no: 5, name: 'Dewy', date: [2027, 5, 5], job: { name: 'M 13', ra: 16.6949, dec: 36.4613, count: 100, exposure: 120 }, temp: [15, 4], spread: 0.3 },
  { no: 6, name: 'Bright Moon', date: [2027, 2, 19], job: { name: 'M 67', ra: 8.8557, dec: 11.8144, count: 60, exposure: 120 }, temp: [-4, 5], spread: 6 },
  { no: 7, name: 'Over the top', date: [2027, 4, 9], job: { name: 'M 64', ra: 12.9455, dec: 21.6830, count: 75, exposure: 300 }, temp: [10, 5], spread: 6 },
  { no: 8, name: 'Low in the west', date: [2027, 3, 11], job: { name: 'M 78', ra: 5.7794, dec: 0.0792, count: 100, exposure: 180 }, temp: [4, 4], spread: 6 },
];
export const MAX_NIGHT = 99999;

/** What the numbers after the teaching nights stand for: a night of 2027 with weather drawn from the number. */
function drawn(no) {
  const r = (k) => hash(no * 7919, k), day = new Date(Date.UTC(2027, 0, 1 + Math.floor(365 * r(1)))), month = day.getUTCMonth(), warm = 9 - 13 * Math.cos((month + 0.5 - 1) / 6 * Math.PI);
  const kind = r(2), a = 7 + 9 * r(3), b = a + 1 + 2 * r(4); let clouds = NONE, rain = NONE;
  if (kind > 0.45 && kind <= 0.72) { clouds = (h) => 100 * ramp(h, a, b); if (r(5) < 0.6) { const top = 10 * (2 + Math.floor(8 * r(6))), from = b + 2 * r(7), to = from + 1.5 + 4 * r(8); rain = (h) => (h >= from && h < to ? top : h >= from - 1 && h < to + 1 ? 10 * Math.ceil(top / 20) : 0); } }
  else if (kind > 0.72 && kind <= 0.84) clouds = (h) => 100 * (1 - ramp(h, a, b));
  else if (kind > 0.84) { const mean = 25 + 40 * r(5); clouds = (h) => clamp(mean + 25 * Math.sin(h * (0.6 + r(6)) + 6 * r(7)), 0, 100); }
  const blow = r(9), top = 20 + 25 * r(10), wind = blow < 0.6 ? () => 4 + 10 * r(11) : (h) => mixOf(top, 7, blow < 0.8 ? ramp(h, a - 2, a + 1) : 1 - ramp(h, a - 2, a + 1));
  return { name: `Night ${no}`, date: [day.getUTCFullYear(), month + 1, day.getUTCDate()], job: null, temp: [warm + 6 * (r(12) - 0.5), 3 + 6 * r(13)], spread: r(14) < 0.35 ? 0.4 + r(15) : 3.5 + 5 * r(15), clouds, rain, wind, diskGB: r(16) < 0.25 ? 3 + Math.round(2 * r(17)) : 40 + Math.round(80 * r(17)) };
}
/** A night by its number. noonOf([y, m, d]) -> ms: local noon of the evening's date at the observatory.
 *  { no, name, date, noon, job, diskGB, hours: [{ t, h (hours after noon), cloud, rain, wind, temp, dew, humidity }] (the forecast, 17:00 to 9:00), truth } */
export function makeNight(no, noonOf, { date = null, name = null } = {}) {
  // date, name: the same weather on another date (an instructor's "clear tonight"); the teaching night's own job then stays out
  no = clamp(Math.round(no) || 1, 1, MAX_NIGHT); const own = NIGHTS.find((n) => n.no === no) || drawn(no), N = { ...own, date: date || own.date, name: name || own.name, job: date ? null : own.job }, noon = noonOf(N.date), hours = [];
  const { clouds = NONE, rain = NONE, wind = calm, temp: [T0, drop], spread } = N;
  // the air cools through the night and warms after dawn; the dew point stays about the same, so the two come together: closest at `spread`
  const tempAt = (h) => T0 + drop * (1 - ramp(h, 5, 18) ** 0.6) + (h > 18.7 ? 1.2 * (h - 18.7) : 0), dewPoint = T0 - spread;
  for (let h = 5; h <= 21; h++) {
    const T = tempAt(h), c = clamp(5 * Math.round(clouds(h) / 5), 0, 100);
    hours.push({ t: noon + h * HOUR, h, cloud: c, rain: 10 * Math.round(rain(h) / 10), wind: Math.round(wind(h)), temp: Math.round(10 * T) / 10, dew: Math.round(10 * dewPoint) / 10, humidity: Math.round(100 * Math.exp(17.62 * dewPoint / (243.12 + dewPoint) - 17.62 * T / (243.12 + T))) });
  }
  return { no, name: N.name, date: N.date, noon, job: N.job ? { ...N.job } : null, diskGB: N.diskGB || 60, hours, truth: truthOf(no, hours, !!own.job) };
}
/** A night made from a real forecast's hours (observe/weather.js). no: a number of its own, so that the same site and date always give the same night. */
export const nightFrom = ({ no, name, date, noon, hours }) => ({ no, name, date, noon, real: true, job: null, diskGB: 60, hours, truth: truthOf(no, hours, false) });
/** What really comes, given the forecast. `sure`: rain that is forecast falls (a teaching night keeps its promise). */
function truthOf(no, hours, sure) {
  // the rain is one spell or none, with the chance of its likeliest hour
  const chance = Math.max(...hours.map((x) => x.rain)), wet = hours.filter((x) => x.rain === chance), u = hash(no * 104729, 3); let spell = null;
  const falls = chance > 0 && (sure || u * 100 < chance);
  if (falls) { const off = 30 * 60e3 * (2 * hash(no * 104729, 4) - 1); spell = { from: wet[0].t + 0.5 * HOUR + off, to: wet[wet.length - 1].t + HOUR + off }; }
  return { shift: RULES.cloudShiftMin * 60e3 * (2 * hash(no * 104729, 1) - 1), windier: 0.9 + 0.2 * hash(no * 104729, 2), rain: spell };
}
/** The forecast's value of `key` at time t (straight lines between the hours). */
export function forecastAt(night, key, t) { const H = night.hours, x = clamp((t - H[0].t) / HOUR, 0, H.length - 1), i = Math.min(H.length - 2, Math.floor(x)); return mixOf(H[i][key], H[i + 1][key], x - i); }
/** The weather that really comes at time t: { cloud (percent), mag (light lost in cloud just now), rain, wind, gust, temp, dew }. */
export function weatherAt(night, t) {
  const W = night.truth, f = forecastAt(night, 'cloud', t - W.shift), raining = !!W.rain && t >= W.rain.from && t < W.rain.to;
  // a sky forecast clear is clear; otherwise somewhat more or less cloud than forecast
  let cloud = f <= 10 ? f : clamp(f + RULES.cloudScatter * (2 * wander(night.no * 31, t, 1.5 * HOUR) - 1), 0, 100); if (raining) cloud = 100;
  const c = cloud / 100, n = wander(night.no * 17, t, 8 * 60e3), d = f <= 10 && !raining ? 0 : Math.max(clamp((c - n) / 0.3, 0, 1), clamp((c - 0.85) / 0.1, 0, 1)), wind = forecastAt(night, 'wind', t) * W.windier;
  return { cloud, mag: RULES.overcastMag * d, rain: raining, wind, gust: RULES.gust * wind, temp: forecastAt(night, 'temp', t), dew: forecastAt(night, 'dew', t) };
}

// ================================================================ 2. how bright the sky is
/** Surface brightness as an amount of light that can be added: V magnitudes per square arcsecond -> units of a 0-magnitude sky. */
export const fluxOf = (mu) => 10 ** (-0.4 * mu), muOf = (flux) => -2.5 * Math.log10(flux);
/** Scattered moonlight (Krisciunas and Schaefer 1991, PASP 103, 1033; good to about 20 %): sep = degrees from the Moon, phase = degrees from full. */
export function moonFlux({ sep, moonAlt, alt, phase, k = RULES.extinction }) {
  if (moonAlt <= 0 || alt <= 0) return 0;
  const X = (a) => 1 / Math.sqrt(1 - 0.96 * Math.cos(a * D2R) ** 2), p = Math.abs(phase), I = 10 ** (-0.4 * (3.84 + 0.026 * p + 4e-9 * p ** 4)), s = Math.max(sep, 0.5);
  const f = 10 ** 5.36 * (1.06 + Math.cos(s * D2R) ** 2) + (s < 10 ? 6.2e7 / (s * s) : 10 ** (6.15 - s / 40)), nL = f * I * 10 ** (-0.4 * k * X(moonAlt)) * (1 - 10 ** (-0.4 * k * X(alt)));
  return fluxOf((20.7233 - Math.log(nL / 34.08)) / 0.92104);
}
/** Twilight at the zenith (after Patat, Ugolnikov and Postylyakov 2006, A&A 455, 385, V band): none with the Sun 18 degrees down. */
export function twilightFlux(sunAlt) {
  if (sunAlt <= -18) return 0; const p = clamp(-sunAlt - 5, -5, 13), q = Math.min(p, 10), mu = 11.84 + 1.518 * q - 0.057 * q * q + (p > 10 ? 0.8 * (p - 10) : 0);
  return fluxOf(p < 0 ? 11.84 + 1.5 * p : mu);
}
/** The sky behind a frame: { mu, times: how many times as bright as the dark sky, by: 'moon' | 'twilight' | 'cloud' | null (what adds most) }. Over a town (sky brighter than 20.5) clouds
 *  send its light back down; over a dark place they hide what little there is. */
export function skyOf({ dark, moon = 0, twilight = 0, cloud = 0 }) {
  const base = fluxOf(dark), c = cloud / 100, lit = dark < 20.5 ? base * 1.5 * c : -base * 0.5 * c, all = base + lit + moon + twilight, top = Math.max(lit, moon, twilight);
  return { mu: muOf(all), times: all / base, by: top < 0.2 * base ? null : top === moon ? 'moon' : top === twilight ? 'twilight' : 'cloud' };
}
export const apart = (a, b) => { const A = a.ra * 15 * D2R, B = b.ra * 15 * D2R, c = Math.sin(a.dec * D2R) * Math.sin(b.dec * D2R) + Math.cos(a.dec * D2R) * Math.cos(b.dec * D2R) * Math.cos(A - B); return Math.acos(clamp(c, -1, 1)) / D2R; };

// ================================================================ 3. the run
/** What a student sets for the night, as it stands before anybody has touched it. endBy: ms or null. */
export const NIGHT_DEFAULTS = { watch: false, flip: 'none', recenter: false, recalibrate: false, limits: true, cooler: 'off', dewHeater: false, close: false, endBy: null };
export const CAUSES = {
  trees: 'behind trees', tracking: 'streaks: the mount stood still', offtarget: 'off target', guide: 'trailed: wrong guiding', cloud: 'clouds', wind: 'trailed by the wind', twilight: 'sky too bright: twilight', moon: 'bright sky: Moon',
  dew: 'fogged by dew', focus: 'out of focus', warm: 'camera not at its temperature',
};
/**
 * The whole night, from the moment the student leaves.
 *   job      a job of plan.js (its `start` is used; `park` is not: set.close decides)       set      see NIGHT_DEFAULTS
 *   mount    as plan.js describes it, with altitude(to, t) and sunAltitude(t)                 moon(t)  -> { ra, dec (J2000), alt, phase (degrees from full) }
 *   start    ms                                                                              camera   { cooled, setC, frameMB }
 *   filters  the filters the plan uses (ids of sites.js), taken in turn; wheel: those the telescope has; without them no filter is spoken of
 *   field    { field: [w, h] of the whole mosaic (degrees), scale, size: [longer, shorter] (arcminutes) or null }, to say whether the target suits the telescope
 *   dark     the dark sky's brightness        seeing  arcseconds        freeGB  room on the disk        clock  ms -> "02:10"
 * -> { frames: [{ panel, k, start, end, status: 'good' | 'flawed' | 'lost', why: [cause ids, worst first], dim, mu, fog, blur, trail, trailAngle, tracking, off, obstacle, tempC, side, sepMoon ... }],
 *      moves: [{ t, end, pos, tracking }], log: [{ t, word, text }], events: [{ t, kind, ... }], notTaken: [{ cause, frames }], cal: { dark, flat, bias }, wanted, start, end (morning), over, closed }
 */
export function runNight({ job, night, set, mount, moon, start, camera, dark, seeing, filters = null, wheel = null, field = null, freeGB = night.diskGB, clock = (t) => new Date(t).toISOString().slice(11, 16) }) {
  const R = RULES, floor = mount.floor ?? R.altitudeLimit, obstacleAlt = floor - R.obstacleBelow, asked = filters && filters.length ? filters : [null], have = asked.filter((f) => f === null || !wheel || wheel.includes(f)), without = asked.filter((f) => !have.includes(f)), misfit = field && fieldFault(field);
  // the lights are shared out among the filters; those for a filter that is not there are never taken
  const planned = job, turns = new Map(); if (without.length) job = { ...job, panels: job.panels.map((p) => ({ ...p, frames: { ...p.frames, count: Math.floor(p.frames.count * have.length / asked.length) } })).filter((p) => p.frames.count > 0) };
  const log = [], events = [], frames = [], moves = [], lost = [], cal = { dark: 0, flat: 0, bias: 0 }, flips = [], focusRuns = [], wanted = planned.panels.reduce((s, p) => s + p.frames.count, 0), possible = job.panels.reduce((s, p) => s + p.frames.count, 0);
  const say = (t, word, text) => log.push({ t, word, text }), happen = (t, kind, more = {}) => { events.push({ t, kind, ...more }); };
  const cross = (test, from, to, step = 300e3) => { let a = from; while (a < to && !test(Math.min(to, a + step))) a += step; if (a >= to) return null; let b = Math.min(to, a + step); while (b - a > 1000) { const m = (a + b) / 2; if (test(m)) b = m; else a = m; } return b; };
  const middle = Math.max(night.noon + 12 * HOUR, start), sunrise = cross((t) => mount.sunAltitude(t) > -0.8, middle, middle + 14 * HOUR) || middle + 8 * HOUR, dawnStop = cross((t) => mount.sunAltitude(t) > R.dawnStopSun, middle, sunrise) || sunrise, morning = sunrise + 1800e3;
  let t = start, pos = { parked: true }, tracking = false, over = null, closed = null, limitOf = Infinity /* when the mount, as it stands, reaches its limit past the meridian */, fog = 0, foggedTo = start, focusT = null, wrongGuide = false, guided = false, off = 0, offAngle = 0, room = freeGB, afterFlip = false, rained = false;
  const rainAt = night.truth.rain && night.truth.rain.to > start ? Math.max(start, night.truth.rain.from) : Infinity;

  // the job's mount: the caller's, less what this night's settings do not plan for
  const limitAt = (p, now) => { const l = mount.limits(p, now).find((x) => x.kind === 'meridian'); return l ? l.at : Infinity; };
  const jobMount = {
    sides: (to, now) => (set.flip === 'auto' ? mount.sides(to, now) : pos.parked ? mount.sides(to, now).slice(0, 1) : []),
    check: (from, to, now) => (set.limits ? mount.check(from, to, now) : mount.altitude(to, now) > -5 ? { allowed: true, reasons: [] } : { allowed: false, reasons: ['The target is below the horizon.'] }),
    slewSeconds: mount.slewSeconds, lowUntil: mount.lowUntil, sunAltitude: mount.sunAltitude,
    limits: (to, now) => [{ kind: 'sun', at: set.limits ? dawnStop : sunrise }, ...mount.limits(to, now).filter((l) => (l.kind === 'meridian' ? set.flip === 'auto' : l.kind === 'altitude' ? set.limits : false))],
  };
  // the sensor: cooled at a steady pace from the moment the run starts, or warmer than the air
  const airTemp = (x) => forecastAt(night, 'temp', x), warm0 = airTemp(start) + R.uncooledAbove, cooling = camera.cooled && set.cooler !== 'off', steadyAt = cooling ? start + 60e3 * Math.max(0, warm0 - camera.setC) / R.coolPerMin : start;
  const sensor = (x) => (cooling ? Math.max(camera.setC, warm0 - R.coolPerMin * (x - start) / 60e3) : camera.cooled ? airTemp(x) + R.uncooledAbove : camera.setC);
  function wet(to) { for (; foggedTo < to; foggedTo += 60e3) { if (set.dewHeater || closed) continue; const w = weatherAt(night, foggedTo); fog = Math.min(1, fog + clamp((R.surfaceBelowAirC - (w.temp - w.dew)) / R.surfaceBelowAirC * 2, 0, 1) / R.fogMinutes); } }

  /** Time goes on to `to`; true if nothing stopped the night on the way. */
  function pass(to) {
    const stops = [[rainAt, 'rain']];
    if (tracking && !pos.parked) { const L = limitOf; if (set.limits) stops.push([L, 'limit']); else stops.push([L + (R.collisionUpDeg - R.limitUpDeg) / 15.041 * HOUR, 'collision']); }
    const [at, kind] = stops.sort((a, b) => a[0] - b[0])[0]; if (at >= to || rained && kind === 'rain') { t = to; return true; }
    t = Math.max(t, at);
    if (kind === 'rain') {
      rained = true;
      if (set.watch) { happen(t, 'watchClosed'); say(t, 'AUTOMATIC', 'Weather watch: first drops. The run ends, the mount parks, the roof closes.'); close(); over = over || 'watch'; }
      else { happen(t, 'rain'); say(t, 'ERROR', 'Rain. The roof is open.'); say(t + 240e3, 'ERROR', 'Mount, camera and computer stopped answering.'); tracking = false; moves.push({ t, end: t, pos, tracking }); over = 'rain'; }
    } else if (kind === 'limit') { tracking = false; moves.push({ t, end: t, pos, tracking }); happen(t, 'limit', { idle: over !== null }); say(t, 'AUTOMATIC', `The mount reached its limit past the meridian and stopped tracking.`); if (!over) over = 'limit'; else return pass(to); }
    else { tracking = false; moves.push({ t, end: t, pos, tracking }); happen(t, 'collision', { idle: over !== null }); say(t, 'ERROR', 'The mount stalled: the camera has run into the pier.'); over = 'collision'; }
    return false;
  }
  function close() { const s = pos.parked ? 0 : mount.slewSeconds(pos, { parked: true }, t); moves.push({ t, end: t + s * 1000, pos: { parked: true }, tracking: false }); pos = { parked: true }; tracking = false; wet(t); closed = t + 1000 * Math.max(s, R.closeSec); say(closed, 'COMMAND', 'Mount parked, roof closed, camera warming up slowly.'); }

  /** A light from t to t1 as the sky and the telescope make it. */
  function judge(p, s, t1, tracked) {
    const turn = turns.get(s.panel) || 0, filter = have[turn % have.length]; turns.set(s.panel, turn + 1); const narrow = !!filter && !!(filterById(filter) || {}).narrow;
    const at = [0.15, 0.5, 0.85].map((f) => mixOf(t, t1, f)), w = at.map((x) => weatherAt(night, x)), mean = (f) => w.reduce((a, x) => a + f(x), 0) / 3, mid = at[1], M = moon(mid), alt = mount.altitude(p, mid), sep = apart(p, M);
    wet(t1); const cloudMag = -2.5 * Math.log10(mean((x) => 10 ** (-0.4 * x.mag))), dewMag = R.fogMag * fog, cloud = mean((x) => x.cloud) * Math.min(1, cloudMag / 2 + (mean((x) => x.cloud) > 85 ? 1 : 0));
    const mf = moonFlux({ sep, moonAlt: M.alt, alt: Math.max(alt, 3), phase: M.phase }), tw = Math.max(twilightFlux(mount.sunAltitude(t)), twilightFlux(mount.sunAltitude(t1))), sky = skyOf({ dark, moon: mf, twilight: tw, cloud });
    const focusOff = focusT === null ? R.neverFocusedC : Math.abs(w[1].temp - focusT), blur = R.focusPerC * focusOff, softness = Math.hypot(seeing, blur) / seeing;
    // wind: the chance that a gust strikes during the exposure grows with its length, so short exposures lose fewer frames
    const rate = clamp((w[1].wind - R.windFrom) / 10, 0, 3), key = Math.round((t - night.noon) / 1000), hit = hash(night.no * 13, key) < 1 - Math.exp(-rate * s.exposure / 60), gustTrail = hit ? R.windTrail * w[1].gust ** 2 * (0.7 + 0.6 * hash(night.no * 19, key)) : 0, guideTrail = wrongGuide && guided ? R.wrongGuide * s.exposure : 0;
    const f = { panel: s.panel, k: s.k, filter, start: t, end: t1, exposure: s.exposure, alt, dim: cloudMag + dewMag, cloudMag, mu: sky.mu, times: sky.times, moonShare: mf / fluxOf(sky.mu), fog, blur, trail: Math.max(gustTrail, guideTrail), trailAngle: guideTrail > gustTrail ? 0 : 360 * hash(night.no * 23, key), tracking: tracked, off, offAngle, obstacle: obstacleAlt - alt, tempC: sensor(t), side: pos.side, sepMoon: sep, moonAlt: M.alt };
    const bad = [], flaw = [], put = (id, x, [a, b]) => { if (x >= b) bad.push(id); else if (x >= a) flaw.push(id); };
    if (f.obstacle > -0.15) bad.push('trees'); if (!tracked) bad.push('tracking'); if (off > 0) bad.push('offtarget');
    put('guide', guideTrail, R.trail); put('cloud', cloudMag, R.dim); put('wind', gustTrail, R.trail); if ((sky.by === 'twilight' || sky.by === 'moon') && sky.times >= R.brightTimes) put(sky.by, -sky.mu - (narrow ? R.narrowGain : 0), R.bright.map((x) => -x));
    put('dew', dewMag, R.dim); put('focus', softness, R.soft); if (camera.cooled && Math.abs(f.tempC - camera.setC) > R.warmC) flaw.push('warm'); if (misfit) flaw.push('field');
    f.why = [...bad, ...flaw]; f.status = bad.length ? 'lost' : flaw.length ? 'flawed' : 'good'; frames.push(f); return f;
  }

  // ---- the job, step by step
  say(t, 'COMMAND', `Roof open, run started: ${job.target.name || 'target'}, ${wanted} lights. Everybody has left.`); moves.push({ t, end: t, pos, tracking });
  if (without.length) say(t, 'REFUSED', `Not in the filter wheel: ${without.map((f) => (filterById(f) || { label: f }).label).join(', ')}. ${wanted - possible} lights not taken.`);
  const steps = possible ? jobSteps({ ...job, order: job.panels.map((p) => p.n), park: false }, jobMount, { t, from: pos, lost }) : [][Symbol.iterator](); let q = steps.next(), first = true, warnedLow = false;
  const extra = (seconds) => pass(t + seconds * 1000);
  while (!q.done && !over) {
    const s = q.value; let seconds = s.seconds;
    if (set.endBy !== null && s.kind !== 'wait' && !s.part && t + (s.kind === 'expose' ? seconds * 1000 : 0) >= set.endBy) { say(t, '', 'The time set for the end has come.'); over = 'time'; break; }
    if (s.kind === 'wait') { if (!pass(t + seconds * 1000)) break; q = steps.next({ t, refused: null }); continue; }
    if (first) { first = false; if (set.cooler === 'wait' && t < steadyAt) { say(t, '', `Waiting for the camera to reach ${camera.setC} °C.`); if (!pass(steadyAt)) break; } if (!camera.cooled) say(t, '', 'This camera has no cooler.'); else say(t, '', cooling ? `Camera at ${sensor(t).toFixed(0)} °C (set: ${camera.setC} °C).` : `The cooler is off: camera at ${sensor(t).toFixed(0)} °C.`); }
    if (s.kind === 'slew' || s.kind === 'flip') {
      moves.push({ t, end: t + seconds * 1000, pos: s.to, tracking: true }); pos = s.to; tracking = true; off = 0; limitOf = limitAt(pos, t); afterFlip = s.kind === 'flip';
      if (afterFlip) { flips.push(t); say(t, 'FLIP', 'Meridian flip: the tube goes to the other side of the pier.'); wrongGuide = !set.recalibrate; } else say(t, 'COMMAND', `Moving to ${job.panels.length > 1 ? `panel ${s.panel}` : job.target.name || 'the target'}.`);
    }
    if (s.kind === 'solve' && afterFlip && !set.recenter) { seconds = 0; off = R.flipErrorDeg; offAngle = 360 * hash(night.no * 29, 1); }
    if (s.kind === 'focus') { focusT = airTemp(t); focusRuns.push(t); say(t, 'FOCUS', `Focus run at ${focusT.toFixed(1)} °C.`); }
    if (s.kind === 'expose') {
      if (room - R.reserveGB < camera.frameMB / 1000) { happen(t, 'disk'); say(t, 'ERROR', `Only ${room.toFixed(1)} GB left on the disk: no more exposures.`); over = 'disk'; break; }
      if (s.part) { if (!pass(t + seconds * 1000)) break; cal[s.type]++; room -= camera.frameMB / 1000; q = steps.next({ t, refused: null }); continue; }
      const t0 = t, end = t + seconds * 1000, tracked = !(set.limits && limitOf < end), p = planned.panels[s.panel - 1], rain = rainAt < end && !rained;
      if (!rain) { const f = judge(p, s, end, tracked); if (f.obstacle > -0.15 && !warnedLow) { warnedLow = true; happen(t, 'trees'); } } room -= camera.frameMB / 1000;
      if (!pass(end)) { if (over === 'collision') frames.pop(); break; } q = steps.next({ t, refused: null }); continue;          // (the light that the crash cut short is none)
    }
    if (!pass(t + seconds * 1000)) break;
    if (s.kind === 'solve') { if (!guided || (afterFlip && set.recalibrate)) { guided = true; say(t, 'GUIDE', 'Guiding: calibrating, about 2 minutes.'); if (!extra(R.calibrateSec)) break; } else if (afterFlip) say(t, 'GUIDE', 'Guiding again, with the calibration from the other side of the pier.'); afterFlip = false; }
    q = steps.next({ t, refused: null });
  }
  if (!over) { over = 'done'; }
  // ---- what was never taken, and why
  const byCause = new Map(), miss = (cause, n) => { if (n > 0) byCause.set(cause, (byCause.get(cause) || 0) + n); }; let left = possible - frames.length; miss('filter', wanted - possible);
  for (const l of lost) { const c = l.kind === 'altitude' || (l.kind === 'refused' && mount.altitude(planned.panels[l.panel - 1], l.t) < floor) ? (l.up && l.at <= l.t ? 'rising' : 'low') : l.kind === 'sun' ? 'dawn' : 'limit', n = Math.min(left, l.frames); miss(c, n); left -= n; }
  miss({ watch: 'watch', rain: 'rain', limit: 'limit', collision: 'collision', time: 'time', disk: 'disk' }[over] || 'low', left);
  for (const l of lost) say(l.t, 'REFUSED', { sun: `It is getting light: ${l.frames} lights not taken.`, meridian: `The mount cannot go on past the meridian: ${l.frames} lights not taken.` }[l.kind] || `The target is below the ${floor}° limit: ${l.frames} lights not taken.`);
  // ---- the rest of the night
  if (over !== 'rain' && over !== 'collision' && !closed) {
    say(t, 'END', `The run ends: ${frames.length} of ${wanted} lights taken.`);
    if (set.close) close(); else { say(t, '', 'Nothing was set for the end: the roof stays open and the mount goes on tracking.'); while (t < sunrise && over !== 'rain' && over !== 'collision' && !closed) pass(sunrise); }
  }
  if (!closed) { if (over !== 'rain') { t = Math.max(t, sunrise); happen(sunrise, 'sunrise'); say(sunrise, 'SAFETY', 'Sunrise. The roof is open and the telescope is not parked.'); } } else say(sunrise, '', 'Sunrise. The telescope is parked under a closed roof.');
  log.sort((a, b) => a.t - b.t); wet(closed || sunrise);
  return { night: night.no, dark, start, end: morning, sunrise, dawnStop, over, closed, frames, moves, log, events, lost, notTaken: [...byCause].map(([cause, n]) => ({ cause, frames: n })), cal, flips, focusRuns, wanted, fog, set: { ...set }, runEnd: frames.length ? frames[frames.length - 1].end : start, calWanted: { ...job.calibration }, exposure: planned.panels[0].frames.exposure, floor, without, misfit, field, clock };
}
/** Where the telescope was at time t: the last move begun by then. */
export function poseAt(run, t) { let m = run.moves[0]; for (const x of run.moves) if (x.t <= t) m = x; else break; return m; }

// ================================================================ 4. the checklists
// look: where on the screen; good: what a good night shows there; more: why, for the fold.
export const CHECKS = [
  { id: 'rain', title: 'Rain', look: 'Forecast, the Rain row, through to sunrise.', good: '0% until the roof is closed, or Weather watch on.', more: 'Water in the tube, the camera and the mount is the costliest thing that can happen here. A run that ends at midnight does not help if the roof stays open until six.' },
  { id: 'clouds', title: 'Clouds and wind', look: 'Forecast, the Clouds and Wind rows, under the orange job bar.', good: 'clouds 10% or less and wind under 15 km/h for the whole bar, with half an hour to spare. If not, change Start or Stop.', more: 'Cloud takes the stars away and sends the town’s light back down. The C14 is a big sail: gusts are about 1.5 times the wind given. A short exposure is less likely to be hit by a gust than a long one.' },
  { id: 'dark', title: 'Dark sky', look: 'Altitude chart, the shading behind the orange job bar.', good: 'the bar lies in the darkest part.', more: 'Twilight ends when the Sun is 18° below the horizon. With mount limits on, the run stops when the Sun is 12° below it.' },
  { id: 'height', title: 'Height of the target', look: 'Altitude chart, the blue curve and the red line.', good: 'the curve stays above the red line for the whole job bar, and Mount limits is on.', more: 'The red line is the mount’s lowest altitude. Below it stand trees and the observatory’s wall, and at 15° the light comes through four times as much air as from overhead.' },
  { id: 'field', title: 'Target and field', look: 'the field box under the altitude chart.', good: 'the target fits in the box (or in the mosaic), and is at least 40 pixels across.', more: 'A long telescope shows a small piece of sky in detail; a short one shows a wide piece. A target larger than the field needs a mosaic or a shorter telescope.' },
  { id: 'filter', title: 'Filters', look: 'the filters here, and “This telescope has”.', good: 'every filter that is lit is one the telescope has.', more: 'The lights are shared out among the filters that are lit, taken in turn. L, R, G and B make color pictures. Hα, O III and S II each pass one color of glowing gas. B, V, R and I phot are for measuring brightness. A one-shot color camera needs no filter: Color.' },
  { id: 'flip', title: 'Meridian flip', look: 'Altitude chart, the dashed Meridian line.', good: 'the job bar does not reach it; or the flip is planned, with both buttons lit. A fork mount needs no flip.', more: 'A German mount follows a star only a little past the meridian (about 20 minutes); then the camera end comes near the pier. A flip carries the telescope to the other side. It then points a little off, and the guider’s calibration no longer fits.' },
  { id: 'moon', title: 'Moon', look: 'Altitude chart, the pale Moon curve, and the Moon line under it.', good: 'the Moon is down, or a thin crescent, or more than 60° from the target.', more: 'Moonlight scatters in the air and brightens the whole sky, most of all near the Moon. Faint nebulae and galaxies suffer most, star clusters less. Hα, O III and S II filters keep most of it out.' },
  { id: 'camera', title: 'Camera temperature', look: 'the Cooler choice here, and Sensor temperature on the Sky tab.', good: 'on, and waiting until steady before the first light.', more: 'A warm sensor makes more dark current. Darks fit only lights taken at the same temperature.' },
  { id: 'focus', title: 'Focus', look: 'Forecast, the Air row: how far it falls during the job.', good: 'a focus run at the start and another for every 2 °C or so of cooling.', more: 'The tube shrinks as it cools and the focus moves with it.' },
  { id: 'dew', title: 'Dew', look: 'Forecast, the Air and Dew point rows.', good: 'more than 3 °C between them all night, or the dew heater on.', more: 'The front plate faces the cold sky and is a few degrees colder than the air, so it gets wet before the dew point is reached. It does not dry by itself.' },
  { id: 'disk', title: 'Room on the disk', look: 'the Disk line here.', good: 'the job needs less than what is free, with 2 GB to spare.', more: 'No exposure is started with less than 2 GB free.' },
  { id: 'cal', title: 'Darks, flats and biases', look: 'Plan tab, the row under the exposure.', good: 'ten or more of each.', more: 'They take out the amplifier’s glow, the hot pixels, dust shadows and the dark corners. They can be taken under clouds.' },
  { id: 'end', title: 'End of the night', look: 'the End choice here.', good: 'Park and close.', more: 'Someone has to put the telescope to bed. If it is not you, set it here.' },
];
export const MORNING = [
  { id: 'roof', title: 'Roof closed, telescope covered', look: 'the last lines of the night log.', good: 'it says “roof closed”.' },
  { id: 'park', title: 'Mount parked', look: 'Telescope tab.', good: 'it says Parked; if not, press Park.' },
  { id: 'warm', title: 'Camera warmed up slowly, then off', look: 'the night log.', good: 'it says “warming up slowly”.' },
  { id: 'frames', title: 'Frames looked at', look: 'First, Middle and Last in this report.', good: 'round stars in all three.' },
  { id: 'log', title: 'Night log saved', look: 'Save log in this report.', good: 'the file is with your notes.' },
];

// ================================================================ 5. the morning report
const arc = (m) => (m >= 90 ? `${(m / 60).toFixed(1)}°` : `${m >= 10 ? m.toFixed(0) : m.toFixed(1)}′`), plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** { good, flawed, lost, notTaken, wanted, hoursLost, problems: [{ id, check (its id), grave: 3 equipment, 2 risk, 1 frames, t, title, text, frames }], timeline: [{ t, text, grave }] } */
export function reportOf(run) {
  const c = run.clock, count = (s) => run.frames.filter((f) => f.status === s).length, good = count('good'), flawed = count('flawed'), lostN = count('lost'), notTaken = run.wanted - run.frames.length, problems = [];
  const add = (id, check, grave, t, title, text, frames = 0) => problems.push({ id, check, grave, t, title, text, frames }), missing = (k) => (run.notTaken.find((x) => x.cause === k) || { frames: 0 }).frames, ev = (k) => run.events.find((e) => e.kind === k), never = (n) => (n ? ` ${plural(n, 'light')} never taken.` : '');
  const rain = ev('rain'), hit = ev('collision'), lim = run.events.find((e) => e.kind === 'limit' && !e.idle), sun = ev('sunrise');
  if (rain) add('rain', 'rain', 3, rain.t, 'It rained on the telescope', `From ${c(rain.t)} rain fell into the open tube, the camera, the mount’s electronics and the computer. A soaked telescope must be taken apart, cleaned and dried; electronics that were on are usually ruined. Buying this equipment again would cost ${run.ruin || 'about $15,000'}, and the observatory would be closed for months.${never(missing('rain'))}`, missing('rain'));
  if (hit) add('collision', hit.idle ? 'end' : 'flip', 3, hit.t, 'The camera ran into the pier', `Mount limits were off, so the mount went on past the meridian until the camera met the pier at ${c(hit.t)}. That can break the camera, the focuser and the mount’s gears: hundreds to thousands of dollars.${never(missing('collision'))}`, missing('collision'));
  if (lim || missing('limit')) add('limit', 'flip', 1, lim ? lim.t : run.runEnd, 'The mount stopped at the meridian', `The target crossed the meridian and no flip was planned. The mount stopped at its limit${lim ? ` at ${c(lim.t)}` : ''}, as it should.${never(missing('limit'))}`, missing('limit'));
  // frames, each under its worst cause
  const by = new Map(); for (const f of run.frames) if (f.why.length && f.why[0] !== 'field') { const w = f.why[0] === 'tracking' ? 'limit' : f.why[0]; if (!by.has(w)) by.set(w, []); by.get(w).push(f); }
  const TEXT = {
    trees: ['height', 'The target went behind the trees', 'The telescope went on pointing at the target after it had sunk too low, with mount limits off. The frames show trees.'], offtarget: ['flip', 'Off target after the flip', 'After the flip the telescope was about 9′ off, and nothing centered it again.'], guide: ['flip', 'Trailed after the flip', 'The guider kept the calibration from the other side of the pier and pushed the wrong way.'],
    cloud: ['clouds', 'Clouds', 'Clouds covered the target: faint stars or none, on a brighter sky.'], wind: ['clouds', 'Wind', 'Gusts shook the telescope during these exposures: the stars are trailed.'], twilight: ['dark', 'Twilight', 'The sky was not dark yet, or no longer.'], moon: ['moon', 'Moonlight', 'Moonlight brightened the sky behind the target and buried its faint parts.'],
    dew: ['dew', 'Dew on the telescope', 'The front plate got wet and slowly fogged. Every star has a haze around it and is fainter.'], focus: ['focus', 'Out of focus', 'The air cooled after the last focus run and the focus moved.'], warm: ['camera', 'Camera not at its temperature', 'These lights have more dark current, and darks taken at another temperature do not fit them.'],
  };
  for (const [w, L] of by) {
    const bad = L.filter((f) => f.status === 'lost').length, n = L.length - bad; if (w === 'limit') { const p = problems.find((x) => x.id === 'limit' || x.id === 'collision' || x.id === 'rain'); if (p) p.text += ` ${plural(bad, 'light')} spoiled.`; if (p) p.frames += bad; continue; }
    const [check, title, text] = TEXT[w]; add(w, check, 1, L[0].start, title, `${text} From ${c(L[0].start)}: ${[bad ? `${plural(bad, 'light')} lost` : '', n ? `${bad ? n : plural(n, 'light')} flawed` : ''].filter(Boolean).join(', ')}.`, bad);
  }
  const low = missing('low') + missing('rising'); if (low) add('low', 'height', 1, (run.lost.find((l) => l.kind === 'altitude' || l.kind === 'refused') || { t: run.runEnd }).t, missing('low') ? 'The target sank below the limit' : 'The target had not risen', `The mount does not point below ${run.floor}°.${never(low)}`, low);
  if (missing('filter')) add('filter', 'filter', 1, run.start, 'Filters the telescope does not have', `The plan used ${run.without.map((f) => (f === 'color' ? 'Color (no filter), but this camera is not a color camera' : (filterById(f) || { label: f }).label)).join(', ')}${run.without.includes('color') && run.without.length === 1 ? '' : ': not in this telescope’s filter wheel'}.${never(missing('filter'))}`, missing('filter'));
  if (run.misfit && run.frames.length) { const F = run.field, w = Math.max(...F.field) * 60, h = Math.min(...F.field) * 60, sz = `${arc(F.size[0])}${F.size[1] ? ` × ${arc(F.size[1])}` : ''}`; add('field', 'field', 1, run.frames[0].start, run.misfit === 'small' ? 'The target does not fit in the field' : 'The target is only a dot', run.misfit === 'small' ? `The target is ${sz}; the pictures cover ${arc(w)} × ${arc(h)}. Only a part of it is in them.` : `The target is ${sz}, only ${Math.round(F.size[0] * 60 / F.scale)} pixels across with this telescope. Its shape does not show.`); }
  if (missing('dawn')) add('dawn', 'dark', 1, run.dawnStop, 'The night was too short', `It got light before the job was done.${never(missing('dawn'))}`, missing('dawn'));
  if (missing('disk')) add('disk', 'disk', 1, ev('disk').t, 'The disk was full', `There was no room for more frames.${never(missing('disk'))}`, missing('disk'));
  const none = ['dark', 'flat', 'bias'].filter((k) => !run.calWanted[k]); if (none.length === 3 && run.frames.length) add('cal', 'cal', 1, run.runEnd, 'No calibration frames', 'No darks, flats or biases were planned, so the glow, the hot pixels and the dust shadows stay in the lights. Nothing is lost: they can still be taken.');
  if (sun && !hit) add('sunrise', 'end', 2, sun.t, 'Left open at sunrise', 'Nothing was set for the end. The Sun rose with the roof open and the telescope neither parked nor covered. Sunlight entering the tube can burn the camera in seconds. This time nothing was hit.');
  problems.sort((a, b) => b.grave - a.grave || b.frames - a.frames || a.t - b.t);
  const timeline = [{ t: run.start, text: 'Everybody left', grave: 0 }, ...(run.frames.length ? [{ t: run.frames[0].start, text: 'First light', grave: 0 }] : []), ...run.flips.map((t) => ({ t, text: 'Meridian flip', grave: 0 })), ...problems.filter((p) => p.id !== 'cal' && p.id !== 'field').map((p) => ({ t: p.t, text: p.title, grave: p.grave })), ...run.events.filter((e) => e.kind === 'watchClosed').map((e) => ({ t: e.t, text: 'First drops: Weather watch closed the roof', grave: 0 })), ...(run.frames.length ? [{ t: run.runEnd, text: 'Last light ended', grave: 0 }] : []), ...(run.closed ? [{ t: run.closed, text: 'Parked, roof closed', grave: 0 }] : [])].sort((a, b) => a.t - b.t);
  return { good, flawed, lost: lostN, notTaken, wanted: run.wanted, stoppedByPlan: missing('time') + missing('watch'), hoursLost: (lostN + notTaken) * run.exposure / 3600, problems, timeline };
}
/** The night log as text. */
export function logText(run, night, words = '') {
  const WORD = 10, L = run.log.map((e) => `${run.clock(e.t)}  ${(e.word || '').padEnd(WORD)}${e.text}`), r = reportOf(run);
  return `Night log   *** SIMULATED ***\n${/^Night/.test(night.name) ? '' : `Night ${night.no}, `}${night.name}${night.real ? ' (real forecast, made-up outcome)' : ''}, evening of ${night.date.map((x) => String(x).padStart(2, '0')).join('-')}${words ? `\n${words}` : ''}\n\n${L.join('\n')}\n\nLights wanted ${r.wanted}: good ${r.good}, flawed ${r.flawed}, lost ${r.lost}, not taken ${r.notTaken}.\n`;
}
