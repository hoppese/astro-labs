// Correctness checks, run in Node against the same modules the page uses.
//   node tools/check.mjs
// Prints numbers to compare with astronomy-engine's own Horizon() and with published values.
import { readFileSync } from 'node:fs';
import { A } from './check-env.mjs';

const netFetch = globalThis.fetch;         // the real one, for the hosted-tile section (tools/check-deep.mjs)
// catalog.js loads data with fetch(); serve file: URLs from disk
globalThis.fetch = async (url) => {
  const buf = readFileSync(new URL(url));
  return { ok: true, status: 200, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
};
const { makeFrame } = await import('../js/skyframe.js');
const E = await import('../js/ephem.js');
const C = await import('../js/catalog.js');
const X = await import('../js/astro.js');
const { state } = await import('../js/state.js');

await C.loadCore();
await (await import('../js/jpl.js')).loadAll();
const RICHMOND = { lat: 39.83, lon: -84.89, elev: 300 };
const star = (name) => { for (const i of Object.keys(C.stars.names.name)) if (C.stars.names.name[i] === name) return C.starRecord(0, +i); throw new Error(name); };
const utc = (s) => Date.parse(s);
const f2 = (v, n = 2) => v.toFixed(n);
const line = (s = '') => console.log(s);
/** Apparent alt/az of a catalogue star through the app's own pipeline. */
function appAltAz(s, frame, refr = true) {
  let h = frame.starHor(s.vec);
  h = X.unit(h);
  if (refr) h = X.refractHor(h);
  return X.horToAzAlt(h);
}
/** The same star through astronomy-engine alone: DefineStar -> Equator(of date, aberration) -> Horizon('normal'). */
function aeAltAz(s, frame) {
  const j = X.toSph(s.vec);
  A.DefineStar(A.Body.Star1, j.lon / 15, j.lat, 1000);
  const eq = A.Equator(A.Body.Star1, frame.time, frame.obs, true, true);
  const h = A.Horizon(frame.time, frame.obs, eq.ra, eq.dec, 'normal');
  return { az: h.azimuth, alt: h.altitude };
}

line('== 1. Polaris altitude vs latitude (Richmond, 39.83 N) ==');
{
  const t0 = utc('2026-11-24T02:00:00Z'); C.setStarEpoch(makeFrame(t0, RICHMOND).years);
  const pol = star('Polaris');
  let lo = 99, hi = -99, sum = 0, n = 0;
  for (let k = 0; k < 96; k++) { const a = appAltAz(pol, makeFrame(t0 + k * 86164090.5 / 96, RICHMOND), false).alt; lo = Math.min(lo, a); hi = Math.max(hi, a); sum += a; n++; }
  line(`  altitude now ${f2(appAltAz(pol, makeFrame(t0, RICHMOND)).alt, 3)} deg; over a sidereal day (no refraction) min ${f2(lo, 3)}  max ${f2(hi, 3)}  mean ${f2(sum / n, 3)}  (latitude 39.830)`);
}

line('== 2. Star alt/az: app pipeline vs astronomy-engine Horizon() at 2026-11-24 04:00 UTC ==');
{
  const fr = makeFrame(utc('2026-11-24T04:00:00Z'), RICHMOND); C.setStarEpoch(fr.years);
  for (const nm of ['Sirius', 'Vega', 'Betelgeuse', 'Polaris', 'Capella']) {
    const s = star(nm), a = appAltAz(s, fr), b = aeAltAz(s, fr);
    line(`  ${nm.padEnd(11)} app az ${f2(a.az, 4)} alt ${f2(a.alt, 4)} | AE az ${f2(b.az, 4)} alt ${f2(b.alt, 4)} | diff az ${f2((a.az - b.az) * 3600 * Math.cos(a.alt * X.DEG), 1)}" alt ${f2((a.alt - b.alt) * 3600, 1)}"`);
  }
  line('  planets: app (Equator J2000 vector -> Mjh -> refraction) vs AE Horizon(of-date RA/Dec)');
  const bodies = E.compute(fr, true);
  for (const id of ['Moon', 'Jupiter', 'Saturn', 'Mars']) {
    const a = X.horToAzAlt(X.refractHor(bodies.byId[id].hor));
    const eq = A.Equator(id, fr.time, fr.obs, true, true), h = A.Horizon(fr.time, fr.obs, eq.ra, eq.dec, 'normal');
    line(`  ${id.padEnd(11)} app az ${f2(a.az, 4)} alt ${f2(a.alt, 4)} | AE az ${f2(h.azimuth, 4)} alt ${f2(h.altitude, 4)} | diff az ${f2((a.az - h.azimuth) * 3600 * Math.cos(a.alt * X.DEG), 1)}" alt ${f2((a.alt - h.altitude) * 3600, 1)}"`);
  }
}

line('== 3. Sun rise/set at Richmond, 2026-06-21 and 2026-12-21 (local = UTC-4 / UTC-5) ==');
for (const [d, off] of [['2026-06-21', -4], ['2026-12-21', -5]]) {
  const fr = makeFrame(utc(d + 'T08:00:00Z'), RICHMOND);
  const rise = A.SearchRiseSet('Sun', fr.obs, +1, fr.time, 1), set = A.SearchRiseSet('Sun', fr.obs, -1, fr.time, 1);
  const loc = (t) => new Date(t.date.getTime() + off * 3600000).toISOString().slice(11, 19);
  // the app's own picture at the rise instant: apparent altitude of the Sun's upper limb should be 0
  const b = E.compute(makeFrame(rise.date.getTime(), RICHMOND), true).byId.Sun;
  const upper = X.horToAzAlt(X.refractHor(b.hor)).alt + b.angRadius;
  line(`  ${d}: sunrise ${loc(rise)}  sunset ${loc(set)} local; app's upper-limb apparent altitude at that sunrise ${f2(upper * 60, 2)} arcmin`);
}

line('== 4. Moon phase ==');
for (const d of ['2026-11-24T14:53:00Z', '2026-12-09T00:52:00Z', '2026-11-17T11:48:00Z']) {
  const fr = makeFrame(utc(d), RICHMOND), m = E.compute(fr, true).byId.Moon;
  line(`  ${d}: elongation in ecliptic longitude ${f2(A.MoonPhase(fr.time), 2)} deg, illuminated ${f2(m.phaseFrac * 100, 2)}%, phase angle ${f2(m.phaseAngle, 2)} deg`);
}
{
  const q = A.SearchMoonQuarter(A.MakeTime(new Date(utc('2026-11-01T00:00:00Z'))));
  let mq = q; const out = [];
  for (let i = 0; i < 5; i++) { out.push(['new', 'first quarter', 'full', 'last quarter'][mq.quarter] + ' ' + mq.time.date.toISOString().slice(0, 16)); mq = A.NextMoonQuarter(mq); }
  line('  astronomy-engine quarters: ' + out.join('; '));
}

line('== 5. Total solar eclipse 2024-04-08 at Richmond (39.83 N, 84.89 W) ==');
{
  let best = null;
  for (let t = utc('2024-04-08T18:30:00Z'); t <= utc('2024-04-08T19:40:00Z'); t += 5000) {
    const b = E.compute(makeFrame(t, RICHMOND), true), sep = X.angleBetween(b.byId.Sun.u, b.byId.Moon.u);
    if (!best || sep < best.sep) best = { t, sep, rs: b.byId.Sun.angRadius, rm: b.byId.Moon.angRadius };
  }
  let t1 = null, t2 = null;
  for (let t = utc('2024-04-08T19:00:00Z'); t <= utc('2024-04-08T19:20:00Z'); t += 1000) {
    const b = E.compute(makeFrame(t, RICHMOND), true), sep = X.angleBetween(b.byId.Sun.u, b.byId.Moon.u);
    if (sep < b.byId.Moon.angRadius - b.byId.Sun.angRadius) { if (!t1) t1 = t; t2 = t; }
  }
  const hh = (t) => new Date(t).toISOString().slice(11, 19);
  line(`  closest approach ${hh(best.t)} UTC: centres ${f2(best.sep * 3600, 1)}" apart; Sun radius ${f2(best.rs * 3600, 1)}", Moon radius ${f2(best.rm * 3600, 1)}"`);
  line(t1 ? `  Moon fully covers the Sun from ${hh(t1)} to ${hh(t2)} UTC (${(t2 - t1) / 1000 + 1} s)` : '  NOT total at this site');
  const le = A.SearchLocalSolarEclipse(A.MakeTime(new Date(utc('2024-04-01T00:00:00Z'))), new A.Observer(RICHMOND.lat, RICHMOND.lon, RICHMOND.elev));
  line(`  astronomy-engine SearchLocalSolarEclipse: ${le.kind}, total ${le.total_begin ? hh(le.total_begin.time.date.getTime()) : '-'} to ${le.total_end ? hh(le.total_end.time.date.getTime()) : '-'} UTC, peak ${hh(le.peak.time.date.getTime())}`);
}

line("== 6. Jupiter's moons, 2026-11-24 09:00 UTC: offsets east(+)/west(-) and north(+) of Jupiter, arcsec ==");
{
  const fr = makeFrame(utc('2026-11-24T09:00:00Z'), RICHMOND), b = E.compute(fr, true), J = b.byId.Jupiter;
  const jr = X.toSph(J.u);
  const rows = J.moons.filter((m) => m.id !== 'Amalthea').map((m) => {      // the four that astronomy-engine has
    const s = X.toSph(m.u);
    return { id: m.id, dx: (X.mod(s.lon - jr.lon + 180, 360) - 180) * Math.cos(jr.lat * X.DEG) * 3600, dy: (s.lat - jr.lat) * 3600, behind: m.behind };
  });
  // independent route: astronomy-engine's jovicentric vectors added to GeoVector, no app code
  const lt = A.GeoVector('Jupiter', fr.time, true), jm = A.JupiterMoons(fr.time.AddDays(-Math.hypot(lt.x, lt.y, lt.z) / X.C_AU_PER_DAY));
  const ref = ['io', 'europa', 'ganymede', 'callisto'].map((k) => {
    const v = [lt.x + jm[k].x, lt.y + jm[k].y, lt.z + jm[k].z], s = X.toSph(v), j0 = X.toSph([lt.x, lt.y, lt.z]);
    return { id: k, dx: (X.mod(s.lon - j0.lon + 180, 360) - 180) * Math.cos(j0.lat * X.DEG) * 3600, dy: (s.lat - j0.lat) * 3600 };
  });
  rows.forEach((r, i) => line(`  ${r.id.padEnd(9)} app dx ${f2(r.dx, 1).padStart(7)} dy ${f2(r.dy, 1).padStart(7)} ${r.behind ? 'far side ' : 'near side'} | AE geocentric dx ${f2(ref[i].dx, 1).padStart(7)} dy ${f2(ref[i].dy, 1).padStart(7)}`));
  line('  order west -> east (app): ' + rows.slice().sort((a, c) => a.dx - c.dx).map((r) => r.id).join(', ') + '   (AE): ' + ref.slice().sort((a, c) => a.dx - c.dx).map((r) => r.id).join(', '));
}

line("== 7. Saturn's ring tilt (sub-Earth latitude from Saturn's pole; + = north face) ==");
for (const d of ['2017-10-15T00:00:00Z', '2025-03-23T12:00:00Z', '2026-11-24T02:00:00Z', '2032-05-01T00:00:00Z']) {
  const fr = makeFrame(utc(d), RICHMOND), s = E.compute(fr, true).byId.Saturn;
  line(`  ${d.slice(0, 10)}: app ${f2(s.ringTilt, 2)} deg | astronomy-engine Illumination().ring_tilt ${f2(A.Illumination('Saturn', fr.time).ring_tilt, 2)} deg (its sign convention is opposite)`);
}

line('== 8. Angular distances from the star catalogue ==');
{
  C.setStarEpoch(0);
  const sep = (a, b) => X.angleBetween(star(a).vec, star(b).vec);
  line(`  Dubhe-Merak ${f2(sep('Dubhe', 'Merak'), 3)} deg (expected 5.37);  Pollux-Castor ${f2(sep('Pollux', 'Castor'), 3)} deg (expected 4.5);  Betelgeuse-Rigel ${f2(sep('Betelgeuse', 'Rigel'), 3)} deg (expected 18.6)`);
}

line('== 9. Light-travel time ==');
{
  let lo = 1e9, hi = 0;
  for (let t = utc('2026-01-01T00:00:00Z'); t < utc('2027-06-01T00:00:00Z'); t += 5 * 86400000) { const l = E.compute(makeFrame(t, RICHMOND), true).byId.Jupiter.lightMin; lo = Math.min(lo, l); hi = Math.max(hi, l); }
  const b = E.compute(makeFrame(utc('2026-11-24T02:00:00Z'), RICHMOND), true).byId;
  line(`  Jupiter ${f2(lo, 1)} to ${f2(hi, 1)} min over 2026-01..2027-05;  now: Jupiter ${f2(b.Jupiter.lightMin, 1)} min, Sun ${f2(b.Sun.lightMin, 2)} min, Moon ${f2(b.Moon.lightMin * 60, 2)} s`);
  line(`  seen-vs-geometric shift now: Sun ${f2(b.Sun.shiftDeg * 3600, 1)}", Jupiter ${f2(b.Jupiter.shiftDeg * 3600, 1)}", Saturn ${f2(b.Saturn.shiftDeg * 3600, 1)}", Moon ${f2(b.Moon.shiftDeg * 3600, 2)}"`);
}

line('== 11. Precession, parallax of the observer, transit of Venus ==');
{
  for (const [y, nm] of [[-2700, 'Thuban'], [2026, 'Polaris'], [2026, 'Thuban']]) {
    const d = new Date(Date.UTC(2000, 0, 1)); d.setUTCFullYear(y);
    const fr = makeFrame(d.getTime(), RICHMOND); C.setStarEpoch(fr.years);
    const s = X.toSph(X.mulMV(fr.Mjd, star(nm).vec));
    line(`  year ${y}: ${nm} declination of date ${f2(s.lat, 2)} deg (${f2(90 - s.lat, 2)} deg from the pole)`);
  }
  const t = utc('2026-11-24T02:00:00Z');
  const a = E.compute(makeFrame(t, RICHMOND), true).byId.Moon, b = E.compute(makeFrame(t, { lat: -33.92, lon: 18.42, elev: 0 }), true).byId.Moon;
  line(`  Moon seen from Richmond vs Cape Town at the same instant: ${f2(X.angleBetween(a.u, b.u), 3)} deg apart; angular diameter ${f2(a.angRadius * 120, 2)}' vs ${f2(b.angRadius * 120, 2)}'`);
  // Venus transit 2012-06-05/06: minimum Sun-Venus separation for two sites
  for (const [nm, loc] of [['Richmond', RICHMOND], ['Honolulu', { lat: 21.31, lon: -157.86, elev: 0 }], ['Sydney', { lat: -33.87, lon: 151.21, elev: 0 }]]) {
    let best = null, c1 = null, c4 = null;
    for (let tt = utc('2012-06-05T21:30:00Z'); tt <= utc('2012-06-06T05:30:00Z'); tt += 10000) {
      const bb = E.compute(makeFrame(tt, loc), true).byId, sep = X.angleBetween(bb.Sun.u, bb.Venus.u);
      if (!best || sep < best.sep) best = { tt, sep, rs: bb.Sun.angRadius, rv: bb.Venus.angRadius };
      if (sep < bb.Sun.angRadius + bb.Venus.angRadius) { if (!c1) c1 = tt; c4 = tt; }
    }
    const hh = (x) => new Date(x).toISOString().slice(11, 19);
    line(`  Venus transit 2012 from ${nm}: contact I ${hh(c1)}, contact IV ${hh(c4)} UTC, least separation ${f2(best.sep * 3600, 1)}" at ${hh(best.tt)}; Venus diameter ${f2(best.rv * 7200, 1)}", Sun ${f2(best.rs * 120, 2)}'`);
  }
  const tr = A.SearchTransit('Venus', A.MakeTime(new Date(utc('2012-01-01T00:00:00Z'))));
  line(`  astronomy-engine SearchTransit (geocentric): start ${tr.start.date.toISOString().slice(11, 19)}, peak ${tr.peak.date.toISOString().slice(11, 19)}, finish ${tr.finish.date.toISOString().slice(11, 19)}, separation ${f2(tr.separation * 60, 1)}"`);
}

line('== 10. Data ==');
line(`  stars tier 0: ${C.stars.tiers[0].n};  tiers: ${C.stars.tiers.map((t) => t.n + ' to mag ' + t.magMax).join(' | ')}`);
line(`  constellations ${C.constellations.length};  DSO (start set) ${C.dso.rows.length}, with redshift ${C.dso.rows.filter((o) => o.z != null).length}`);

// =====================================================================================================
// Tier 4 (measurement labs): numerical checks of the tools in js/labs/ and of the effects they switch.
// =====================================================================================================
globalThis.document = globalThis.document || { createElement: () => ({}) };
const SH = await import('../js/labs/shadow.js');
const hms = (t) => new Date(t).toISOString().slice(11, 19);
/** First instant in [a, b] (ms) at which f(t) becomes true, to the second (f false at a, true at b). */
function cross(f, a, b) { while (b - a > 1000) { const m = Math.round((a + b) / 2000) * 1000; if (f(m)) b = m; else a = m; } return b; }

line('== 12. Lunar eclipse contacts: app shadow model vs astronomy-engine SearchLunarEclipse (UTC) ==');
for (const d of ['2018-07-01', '2019-01-01', '2000-07-01', '2029-06-01', '2025-03-01']) {
  const e = A.SearchLunarEclipse(A.MakeTime(new Date(d + 'T00:00:00Z')));
  const p = e.peak.date.getTime(), site = { lat: 0, lon: 0, elev: 0 };
  const sh = (t) => SH.earthShadow(makeFrame(t, site), false);
  const inU = (t) => { const s = sh(t); return s.moonOffKm < s.umbraKm + 1737.4; }, tot = (t) => { const s = sh(t); return s.moonOffKm < s.umbraKm - 1737.4; };
  const u1 = cross(inU, p - 4 * 3600e3, p), u4 = cross((t) => !inU(t), p, p + 4 * 3600e3);
  let txt = `  ${e.peak.date.toISOString().slice(0, 10)} ${e.kind}: U1 app ${hms(u1)} AE ${hms(p - e.sd_partial * 60000)} | U4 app ${hms(u4)} AE ${hms(p + e.sd_partial * 60000)}`;
  if (e.sd_total > 0) { const u2 = cross(tot, p - 2 * 3600e3, p), u3 = cross((t) => !tot(t), p, p + 2 * 3600e3); txt += ` | U2 app ${hms(u2)} AE ${hms(p - e.sd_total * 60000)} | U3 app ${hms(u3)} AE ${hms(p + e.sd_total * 60000)}`; }
  const s0 = sh(p);
  line(txt + ` | umbra / Moon diameter at greatest eclipse ${f2(s0.umbraKm / 1737.4, 3)}, penumbra ${f2(s0.penumbraKm / 1737.4, 3)}`);
}
{
  // what is drawn (angles seen from a site, light time on) against the same contact defined in km at the Earth's centre
  const NAI = { lat: -1.29, lon: 36.82, elev: 0 };
  const drawn = (t) => { const fr = makeFrame(t, NAI), s = SH.earthShadow(fr, true), m = E.compute(fr, true).byId.Moon; return X.angleBetween(s.u, m.u) < s.umbra + m.angRadius; };
  const t = cross(drawn, utc('2018-07-27T18:00:00Z'), utc('2018-07-27T19:00:00Z'));
  line(`  2018-07-27 from Nairobi, as drawn (topocentric angles, Moon's 1.3 s light time): U1 ${hms(t)} (geocentric, no light time: 18:24:06)`);
}

line('== 13. Transit contacts: app criterion (centre distance = Sun radius +/- planet radius) vs SearchTransit, geocentric ==');
for (const [body, d, rkm] of [['Venus', '2012-01-01', 6051.8], ['Venus', '1769-01-01', 6051.8], ['Mercury', '2019-01-01', 2439.7], ['Venus', '1639-01-01', 6051.8]]) {
  const tr = A.SearchTransit(body, A.MakeTime(new Date(d + 'T00:00:00Z')));
  const g = (t) => { const tm = A.MakeTime(new Date(t)), s = X.vecOf(A.GeoVector('Sun', tm, true)), v = X.vecOf(A.GeoVector(body, tm, true));
    return { sep: X.angleBetween(s, v), rs: Math.asin(695700 / X.AU_KM / X.len(s)) * X.RAD, rv: Math.asin(rkm / X.AU_KM / X.len(v)) * X.RAD }; };
  const on = (t) => { const q = g(t); return q.sep < q.rs + q.rv; };
  const p = tr.peak.date.getTime(), c1 = cross(on, p - 6 * 3600e3, p), c4 = cross((t) => !on(t), p, p + 6 * 3600e3);
  line(`  ${body} ${tr.peak.date.toISOString().slice(0, 10)}: I app ${hms(c1)} AE ${hms(tr.start.date.getTime())} | IV app ${hms(c4)} AE ${hms(tr.finish.date.getTime())} | least separation ${f2(g(p).sep * 3600, 1)}" (AE ${f2(tr.separation * 60, 1)}")`);
}
{
  const TA = { lat: -17.50, lon: -149.50, elev: 0 }, VA = { lat: 70.37, lon: 31.11, elev: 0 };
  const dur = (loc) => { const ins = (t) => { const b = E.compute(makeFrame(t, loc), true).byId; return X.angleBetween(b.Sun.u, b.Venus.u) < b.Sun.angRadius - b.Venus.angRadius; };
    const mid = utc('1769-06-03T22:25:00Z'); const c2 = cross(ins, mid - 4 * 3600e3, mid), c3 = cross((t) => !ins(t), mid, mid + 4 * 3600e3); return [c2, c3]; };
  const a = dur(TA), b = dur(VA);
  line(`  Venus 1769, internal contacts II-III: Tahiti ${hms(a[0])}-${hms(a[1])} (${(a[1] - a[0]) / 1000} s), Vardo ${hms(b[0])}-${hms(b[1])} (${(b[1] - b[0]) / 1000} s); difference ${((b[1] - b[0]) - (a[1] - a[0])) / 1000} s`);
}

line("== 14. Io in Jupiter's shadow: app half-light instant vs JPL Horizons (geocentric visibility codes, 10 s steps) ==");
{
  const io = (t) => E.compute(makeFrame(t, RICHMOND), true).byId.Io;
  const dis = cross((t) => io(t).light < 0.5, utc('2025-10-01T14:50:00Z'), utc('2025-10-01T15:20:00Z'));
  const re = cross((t) => io(t).light >= 0.5, utc('2026-03-01T03:30:00Z'), utc('2026-03-01T04:10:00Z'));
  line(`  2025-10-01 disappearance: app ${hms(dis)}; Horizons partial-umbral phase 15:02:05-15:05:35 (middle 15:03:50)`);
  line(`  2026-03-01 reappearance:  app ${hms(re)}; Horizons partial-umbral phase 03:46:15-03:49:55 (middle 03:48:05)`);
  line('  (the app\'s half-light point sits half a penumbra width, about 15 s, outside Horizons\' purely umbral limits)');
  // Roemer: the same eclipse with light time off happens earlier by Jupiter's light time
  const off = (t) => E.compute(makeFrame(t, RICHMOND), false).byId.Io;
  const disOff = cross((t) => off(t).light < 0.5, utc('2025-10-01T14:00:00Z'), utc('2025-10-01T14:50:00Z'));
  const J = E.compute(makeFrame(dis, RICHMOND), true).byId.Jupiter;
  line(`  light time on vs off, 2025-10-01: ${(dis - disOff) / 1000} s apart; Jupiter's light time ${f2(J.lightMin * 60, 0)} s at ${f2(J.dist, 4)} au -> c = ${f2(J.dist * X.AU_KM / ((dis - disOff) / 1000), 0)} km/s`);
}

line('== 15. Aberration, parallax, proper motion (catalog.starApparentEqj) ==');
{
  const hipStar = async (hip) => { await C.loadAllTiers(); for (const t of C.stars.tiers) for (let i = 0; i < t.n; i++) if (t.data[i * C.stars.NF + 4] === hip) return { k: t.k, i, rec: C.starRecord(t.k, i) }; };
  const place = (s, t, { ab = true, par = true, pm = true }) => { const fr = makeFrame(t, RICHMOND); fr.parallax = par; if (!ab) fr.beta[0] = fr.beta[1] = fr.beta[2] = 0; state.fx.properMotion = pm; const v = C.starApparentEqj(s.k, s.i, fr); state.fx.properMotion = true; return v; };
  const t0 = utc('2026-01-01T00:00:00Z'), DAYMS = 86400000;
  const swing = (s, opt, ref) => { let lo = 1e9, hi = 0; const mean = place(s, t0, ref); for (let d = 0; d < 366; d += 2) { const a = X.angleBetween(place(s, t0 + d * DAYMS, opt), place(s, t0 + d * DAYMS, ref)) * 3600; lo = Math.min(lo, a); hi = Math.max(hi, a); } return [lo, hi]; };
  const gd = await hipStar(87833);
  const ab = swing(gd, { ab: true, par: false, pm: false }, { ab: false, par: false, pm: false });
  line(`  annual aberration of gamma Dra over 2026: ${f2(ab[0], 2)}" to ${f2(ab[1], 2)}" from its mean place (constant of aberration 20.50")`);
  for (const [nm, hip, pTrue] of [['61 Cyg A', 104214, '0.286'], ['alpha Cen A', 71683, '0.75'], ["Barnard's star", 87937, '0.547']]) {
    const s = await hipStar(hip);
    const p = swing(s, { ab: false, par: true, pm: false }, { ab: false, par: false, pm: false });
    line(`  annual parallax of ${nm}: ${f2(p[0], 3)}" to ${f2(p[1], 3)}" (1 / catalogue distance ${f2(1 / s.rec.dist, 3)}"; published ${pTrue}")`);
  }
  const bs = await hipStar(87937);
  const pmv = X.angleBetween(place(bs, t0, { ab: false, par: false, pm: true }), place(bs, t0 + 3652.5 * DAYMS, { ab: false, par: false, pm: true })) * 3600 / 10;
  line(`  proper motion of Barnard's star: ${f2(pmv, 3)}"/yr (Gaia DR3: 10.393"/yr in 2016, growing 1.3 mas/yr every year as the star approaches; mean of 2026-2036 expected 10.412)`);
}

line('== 16. Half Moon as seen from the site; ecliptic of date ==');
{
  const TOK = { lat: 35.68, lon: 139.69, elev: 0 };
  const ph = (t) => E.compute(makeFrame(t, TOK), true).byId.Moon;
  const td = cross((t) => ph(t).phaseFrac >= 0.5, utc('2026-12-16T12:00:00Z'), utc('2026-12-17T12:00:00Z'));
  const b = E.compute(makeFrame(td, TOK), true).byId;
  line(`  dichotomy at Tokyo ${new Date(td).toISOString().slice(0, 19)}: Sun-Moon angle ${f2(X.angleBetween(b.Sun.u, b.Moon.u), 4)} deg; 90 - asin(d_Moon / d_Sun) = ${f2(90 - Math.asin(b.Moon.dist / b.Sun.dist) * X.RAD, 4)} deg; distance ratio ${f2(b.Sun.dist / b.Moon.dist, 1)}`);
  const q = A.SearchMoonQuarter(A.MakeTime(new Date(utc('2026-12-10T00:00:00Z'))));
  line(`  astronomy-engine first quarter (geocentric longitudes 90 deg apart): ${q.time.date.toISOString().slice(0, 19)}`);
  const s = A.Seasons(2026).mar_equinox.date.getTime(), fr = makeFrame(s, RICHMOND), sun = E.compute(fr, true).byId.Sun;
  const ecl = X.toSph(X.mulMV(fr.Mjt, X.vecOf(A.GeoVector('Sun', fr.time, true))));
  line(`  March equinox 2026: geocentric Sun in the app's ecliptic of date: longitude ${f2(ecl.lon > 180 ? ecl.lon - 360 : ecl.lon, 5)} deg, latitude ${f2(ecl.lat * 3600, 2)}"`);
  const y = (yr) => { const d = new Date(Date.UTC(2000, 8, 25)); d.setUTCFullYear(yr); return makeFrame(d.getTime(), RICHMOND); };
  C.setStarEpoch(0); const sp = star('Spica');
  const lam = (yr) => { const f = y(yr); C.setStarEpoch(f.years); return X.toSph(X.mulMV(f.Mjt, C.starRecord(sp.k, sp.i).vec)).lon; };
  line(`  Spica's ecliptic longitude of date: ${f2(lam(-293), 2)} (294 BC), ${f2(lam(-128), 2)} (129 BC), ${f2(lam(2026), 2)} (2026): ${f2((lam(2026) - lam(-128)) / 21.54 * 36, 1)}"/yr`);
}

line();
line('== 17. Gaia layers: HEALPix numbering, tile requests, the bundled tiles (js/healpix.js, js/deepstars.js) ==');
{
  const { existsSync } = await import('node:fs');
  const HP = await import('../js/healpix.js');
  const D = await import('../js/deepstars.js');
  // real Gaia DR3 rows (ESA archive, 2026-11-23): source_id, ra, dec. source_id >> 35 is the source's nested pixel at order 12.
  const rows = [['2306216916182228224', 358.66306047507965, -40.2999246476269], ['1737404401122124672', 314.2988695457744, 6.604775509124999],
    ['2074262603186614912', 299.98492062881826, 40.046327462166374], ['137339074009308288', 45.078942785206046, 35.32353215535138],
    ['377480758635720320', 12.760573068437326, 44.58674487716579], ['1018776176872261248', 143.20753978122536, 51.67490604097004]];
  let ok = 0;
  for (const [id, ra, dec] of rows) { const v = X.sph(ra, dec); if (HP.vec2pix(12, v[0], v[1], v[2]) === Number(BigInt(id) >> 35n)) ok++; }
  line(`  vec2pix(order 12) equals source_id >> 35 for ${ok} of ${rows.length} real Gaia sources`);
  const v = [0, 0, 0]; let bad = 0, n = 0;
  for (const o of [0, 3, 6, 9, 12]) for (let p = 0; p < 12 * 4 ** o; p += Math.max(1, Math.floor(12 * 4 ** o / 5000))) { HP.pix2vec(o, p, v); n++; if (HP.vec2pix(o, v[0], v[1], v[2]) !== p) bad++; }
  line(`  pix2vec -> vec2pix round trip: ${bad} failures in ${n} pixels (orders 0, 3, 6, 9, 12)`);
  // a tile's request must be the id range of its pixel: the first row above, G = 5.89, is not in a G 12-12.5 tile, but its pixel's range must hold its id
  const id = BigInt(rows[1][0]), order = 7, ipix = Number(id >> BigInt(35 + 2 * (12 - order)));
  const q = D.tileQuery({ L: 2, order, ipix }), m = /BETWEEN (\d+) AND (\d+)/.exec(q);
  line(`  tile request for order ${order}, pixel ${ipix}, level ${D.NET_LEVELS[2].join('-')}: id range holds the source: ${BigInt(m[1]) <= id && id <= BigInt(m[2])}; ${q.length} characters`);
  line(`  colour for the disc: BP-RP 0.0 -> B-V ${f2(D.bprpToBv(0))}, 0.82 (Sun) -> ${f2(D.bprpToBv(0.82))}, 2.0 -> ${f2(D.bprpToBv(2))}  (Gaia DR3 documentation, table 5.9)`);
  const root = new URL('../data/gaia/', import.meta.url);
  if (!existsSync(new URL('index.json', root))) line('  data/gaia/ is not present: bundled-tile checks skipped');
  else {
    const man = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
    const counts = new Uint16Array(readFileSync(new URL('counts.bin', root)).buffer.slice(0));
    let mono = true; for (let b = 1; b < man.map.n; b++) if (man.map.allsky[b] < man.map.allsky[b - 1]) mono = false;
    line(`  bundle: ${man.levels.map((l) => l.id + ' ' + l.n).join(', ')} stars; ${man.special.length} in the manifest; ends at G ${man.magEnd}`);
    line(`  count map: ${counts.length / man.map.n} cells x ${man.map.n} magnitudes; all-sky N(<12) ${man.map.allsky[8]}, N(<21.5) ${man.map.allsky[man.map.n - 1]}; rising: ${mono}`);
    // one tile of each record size: sorted by G, inside its magnitude range, record count as the manifest says
    for (const lv of [man.levels[0], man.levels[3]]) {
      const j = Math.floor(lv.counts.length / 2), c = 3, buf = readFileSync(new URL(`${lv.id}/${j}_${c}.bin`, root)), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      const nrec = buf.byteLength / lv.rec; let sorted = true, inRange = true, prev = -9;
      for (let i = 0; i < nrec; i++) { const g = dv.getUint16(i * lv.rec + 4, true) / 1000 - 2; if (g < prev) sorted = false; if (g < lv.magMin - 0.0006 || g >= lv.magMax + 0.0006) inRange = false; prev = g; }
      line(`  tile ${lv.id}/${j}_${c}: ${nrec} records of ${lv.rec} bytes (manifest ${lv.counts[j][c]}), sorted by G: ${sorted}, all within ${lv.magMin}-${lv.magMax}: ${inRange}`);
    }
  }
}

line();
line('== 18. Bright-star astrometry against SIMBAD (data/stars-*.bin, tools/build_stars.py) ==');
{
  // Reference: SIMBAD (simbad.cfa.harvard.edu, TAP, table "basic"), queried 2026-11-24: ICRS coordinates at epoch J2000
  // (degrees), proper motion (mas/yr), parallax (mas), radial velocity (km/s), and where SIMBAD took the place from
  // (G = Gaia DR3, 2020yCat.1350....0G; H = Hipparcos new reduction, 2007A&A...474..653V). Typed in, not computed here.
  const REF = [
    ['theta UMa', 46853, 143.21429555749293, 51.67731480847444, -942.567, -542.016, 73.8284, 14.356, 'G'],
    ['eta Cas', 3821, 12.276227476217503, 57.81517728880999, 1078.609, -551.133, 168.8322, 8.404, 'G'],
    ['chi Dra', 89937, 275.2640939542736, 72.73284772361531, 531.21, -349.71, 124.11, 31.9, 'H'],
    ['61 Cyg A', 104214, 316.7247482895925, 38.74941731943694, 4164.209, 3249.614, 285.9949, -65.82, 'G'],
    ['61 Cyg B', 104217, 316.7302660185276, 38.74204403329556, 4105.976, 3155.942, 286.0054, -64.248, 'G'],
    ["Barnard's star", 87937, 269.4520769586187, 4.693364966576667, -801.551, 10362.394, 546.9759, -110.11, 'G'],
    ['alpha Cen A', 71683, 219.90205833170774, -60.83399268831004, -3679.25, 473.67, 742.12, -15.252, 'H'],
    ['alpha Cen B', 71681, 219.89609628987276, -60.83752756558407, -3614.39, 802.98, 742.12, -22.586, 'H'],
    ['Proxima Cen', 70890, 217.42894222160578, -62.67949018907555, -3781.741, 769.465, 768.0665, -20.578199, 'G'],
    ['Sirius', 32349, 101.28715533333335, -16.71611586111111, -546.01, -1223.07, 379.21, -5.5, 'H'],
    ['Vega', 91262, 279.234734787025, 38.783688956244, 200.94, 286.23, 130.23, -13.5, 'H'],
    ['Polaris', 11767, 37.954560670189856, 89.26410896994187, 44.48, -11.85, 7.54, -16.42, 'H'],
    ['Arcturus', 69673, 213.915300294925, 19.1824091615312, -1093.39, -2000.06, 88.83, -5.229, 'H'],
    ["Kapteyn's star", 24186, 77.91912433145708, -45.01843381524333, 6491.223, -5708.614, 254.1986, 245.234, 'G'],
    ['Groombridge 1830', 57939, 178.2448639115646, 37.718681698090286, 4002.655, -5817.8, 109.0296, -98.008, 'G'],
    ['Dubhe', 54061, 165.9319646738126, 61.751034687818226, -134.11, -34.7, 26.54, -9.4, 'H'],
    ['Merak', 53910, 165.46033229797294, 56.382433649496384, 79.959, 32.365, 38.6031, -13.1, 'G'],
    ['Pollux', 37826, 116.32895777437875, 28.02619889009357, -626.55, -45.8, 96.54, 3.391, 'H'],
    ['Castor', 36850, 113.64947163976585, 31.88828221646326, -191.45, -145.19, 64.12, -11.23, 'H'],
    ['Betelgeuse', 27989, 88.79293899077537, 7.407063995272694, 27.54, 11.3, 6.55, 21.91, 'H'],
    ['Rigel', 24436, 78.63446706693006, -8.201638364722209, 1.31, 0.5, 3.78, 17.8, 'H'],
  ];
  // Gaia DR3 itself (ESA archive, gaiadr3.gaia_source, downloaded 2026-11-24) for the rows SIMBAD takes from Gaia:
  // ICRS at Gaia's own epoch, 2016.0. SIMBAD's J2000 place of these is Gaia's moved back 16 years in a straight line
  // WITHOUT the radial-velocity term (checked: Barnard's star reproduces to 1e-12 deg), so for a fast, near star with a
  // large radial velocity it is not where the star was in 2000: Barnard's star 0.16", Kapteyn's star 0.14". The app
  // carries that term, so it is compared with Gaia at 2016.0 directly, and "today" is reckoned from there.
  const GAIA2016 = {
    46853: [143.20753978122536, 51.67490604097004], 3821: [12.285227381524425, 57.81272812559009],
    104214: [316.7484792940004, 38.76386244649797], 104217: [316.753662752556, 38.75607277205679],
    87937: [269.44850252543836, 4.739420051112412], 70890: [217.39232147200883, -62.67607511676666],
    24186: [77.9599373502188, -45.0438126993602], 57939: [178.26735320817272, 37.69282694689086],
  };
  // A star's direction t years after the epoch of (ra, dec), written independently of js/catalog.js: the standard
  // space-motion model (ESA SP-1200 vol. 1, 1.5.5) from SIMBAD's proper motion, parallax and radial velocity.
  const refPlace = ([, , ra, dec, pa, pd, plx, rv], t) => {
    const k = Math.PI / 648e6, a = ra * X.DEG, d = dec * X.DEG;
    const r = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)], p = [-Math.sin(a), Math.cos(a), 0];
    const q = [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)];
    const zeta = rv * plx / 4.740470446 * k;
    return X.unit(r.map((ri, i) => ri * (1 + zeta * t) + (pa * p[i] + pd * q[i]) * k * t));
  };
  await C.loadAllTiers();
  const byHip = new Map();
  for (const t of C.stars.tiers) for (let i = 0; i < t.n; i++) { const h = t.data[i * C.stars.NF + 4]; if (h) byHip.set(h, { k: t.k, i }); }
  const tNow = utc('2026-11-24T00:00:00Z');
  const app = (s, t, pm) => { const fr = makeFrame(t, RICHMOND); fr.parallax = false; fr.beta[0] = fr.beta[1] = fr.beta[2] = 0; state.fx.properMotion = pm; const v = C.starApparentEqj(s.k, s.i, fr); state.fx.properMotion = true; return { v, years: fr.years }; };
  const SRC = ['HYG', 'Hipparcos-2', 'Gaia DR3', 'Gaia DR3 (id.)'];
  let worst0 = 0, worstNow = 0, worstDraw = 0, worst16 = 0, n01 = 0;
  const t2016 = Date.UTC(2000, 0, 1, 12) + 16 * 365.25 * 86400000 - 68184;       // J2016.0 (TT) as UTC ms
  line('  star (SIMBAD source) | app source | app - SIMBAD at J2000 | app - Gaia DR3 at 2016.0 | on 2026-11-24, proper motion applied: app vs the reference');
  line('  (reference for today: Gaia\'s 2016.0 place where listed, else SIMBAD\'s J2000 place, carried forward with SIMBAD\'s motion, parallax and radial velocity)');
  C.setStarEpoch(0);
  for (const ref of REF) {
    const s = byHip.get(ref[1]), rec = C.starRecord(s.k, s.i);
    const d0 = X.angleBetween(app(s, tNow, false).v, refPlace(ref, 0)) * 3600;
    const now = app(s, tNow, true), g = GAIA2016[ref[1]];
    const g16 = g ? [0, 0, g[0], g[1], ...ref.slice(4, 8)] : null;
    const d16 = g ? X.angleBetween(app(s, t2016, true).v, refPlace(g16, 0)) * 3600 : null;
    const d1 = X.angleBetween(now.v, g ? refPlace(g16, now.years - 16) : refPlace(ref, now.years)) * 3600;
    const moved = X.angleBetween(now.v, refPlace(ref, 0)) * 3600;
    // the size of the term SIMBAD leaves out over 16 years: mu * (rv * parallax / 4.74) * t^2
    const persp = g ? Math.hypot(ref[4], ref[5]) / 1000 * Math.abs(ref[7] * ref[6] / 4.740470446) * Math.PI / 648e6 * 256 : 0;
    worst0 = Math.max(worst0, d0); worstNow = Math.max(worstNow, d1); if (g) worst16 = Math.max(worst16, d16); if (d0 > 0.1) n01++;
    worstDraw = Math.max(worstDraw, X.angleBetween(rec.vec, refPlace(ref, 0)) * 3600);
    line(`  ${ref[0].padEnd(17)} (${ref[8]}) | ${(SRC[rec.src] ?? 'old file').padEnd(14)} | ${f2(d0, 3).padStart(7)}"${g ? ` (radial term ${f2(persp, 3)}")` : ''.padEnd(22)} | ${g ? f2(d16, 4).padStart(8) + '"' : '        -'} | ${f2(d1, 3).padStart(7)}"  (has moved ${f2(moved, 2)}" since 2000)`);
  }
  line(`  largest difference from SIMBAD at J2000: ${f2(worst0, 3)}" (${n01} of ${REF.length} stars over 0.1"); from Gaia at 2016.0: ${f2(worst16, 4)}"; on 2026-11-24: ${f2(worstNow, 3)}"`);
  line(`  the drawing arrays (Float64 unit vectors) at J2000: largest difference ${f2(worstDraw, 3)}"`);
  const sepHip = (a, b, t, pm) => X.angleBetween(app(byHip.get(a), t, pm).v, app(byHip.get(b), t, pm).v);
  const sepRef = (a, b, t) => X.angleBetween(refPlace(REF.find((r) => r[1] === a), t), refPlace(REF.find((r) => r[1] === b), t));
  const yrs = app(byHip.get(54061), tNow, true).years;
  for (const [nm, a, b] of [['Dubhe-Merak', 54061, 53910], ['Pollux-Castor', 37826, 36850], ['Betelgeuse-Rigel', 27989, 24436], ['61 Cyg A-B', 104214, 104217], ['alpha Cen A-B', 71683, 71681]]) {
    const small = sepRef(a, b, 0) < 0.1, u = small ? '"' : ' deg', m = small ? 3600 : 1, n = small ? 2 : 5;
    line(`  ${nm}: J2000 ${f2(sepHip(a, b, tNow, false) * m, n)}${u} (SIMBAD ${f2(sepRef(a, b, 0) * m, n)}${u}); 2026-11-24 ${f2(sepHip(a, b, tNow, true) * m, n)}${u} (SIMBAD carried forward ${f2(sepRef(a, b, yrs) * m, n)}${u})`);
  }
  if (C.stars.astrometry) line('  catalogue: ' + C.stars.astrometry.map((a) => `${a.n} ${SRC[a.src]}`).join(', '));
  // every star: the stored Float32 pair + its remainder must give back a place inside the sky, and src must be 0-3
  let bad = 0, n = 0; const cnt = [0, 0, 0, 0];
  for (const t of C.stars.tiers) for (let i = 0; i < t.n; i++) { const r = C.starRecord(t.k, i); n++; if (!(r.ra >= 0 && r.ra < 360 && Math.abs(r.dec) <= 90 && Number.isFinite(r.pmra) && Number.isFinite(r.pmdec) && Number.isFinite(r.vec[0]))) bad++; if (r.src != null) cnt[r.src]++; }
  line(`  ${n} stars read, ${bad} with an impossible place or motion; by source (0 HYG, 1 Hipparcos-2, 2 Gaia, 3 Gaia matched): ${cnt.join(', ')}`);
}

line();
line('== 20. Lab notebook: units, numbers, formulas, models, CSV (js/notebook/; a failure throws) ==');
{ const NB = await import('./check-notebook.mjs'); NB.checkNotebookUnits({ line });
  line();
  line('== 21. Lab notebook: the astrometry the parallax labs rely on ==');
  await NB.checkNotebookPhysics({ line, f2, X, C, makeFrame, state }); }

line();
line('== 22. Selected / centred / marked = drawn, for every Corrections switch (tools/check-centre.mjs; a failure throws) ==');
await (await import('./check-centre.mjs')).checkCentre({ line, f2 });

line();
line('== 23. Look-it-up links and deep-sky pictures (tools/check-links.mjs; a failure throws) ==');
await (await import('./check-links.mjs')).checkLinks({ line });

line();
line('== 19. Hosted deep tiles, G 12-17 (tools/build_deep.py, js/deepstars.js) against the ESA archive and GAVO ==');
await (await import('./check-deep.mjs')).checkDeep({ line, f2, X, netFetch: process.argv.includes('--net') ? netFetch : null });      // --net: also ask the ESA archive and GAVO (about 3 minutes)
line(); line('== 24. Solar-system bodies: places, orientations, Great Red Spot (tools/check-bodies.mjs; a failure throws) ==');
globalThis.__catFetch = true;
await (await import('./check-bodies.mjs')).checkBodies(line);
await (await import('./check-jpl.mjs')).default(line);
await (await import('./check-sun.mjs')).default(line);
line(); line('== 25. Following with an offset, the middle of the free sky (tools/check-track.mjs; a failure throws) ==');
await (await import('./check-track.mjs')).checkTrack({ line });
line(); line('== 31. Dragging the sky: over the zenith and the pole, on a phone (tools/check-drag.mjs; a failure throws) ==');
await (await import('./check-drag.mjs')).checkDrag({ line });
line(); line('== 26. Moons crossing their planets, their shadows, occultations and eclipses (tools/check-moons.mjs; a failure throws) ==');
await (await import('./check-moons.mjs')).checkMoons(line);
line(); line('== 27. What students type and click (tools/check-student.mjs; a failure throws) ==');
await (await import('./check-student.mjs')).checkStudent({ line });
// the development-only modules are never loaded by the checks above: at least make sure they parse (js/dev/, the dev-voice panel)
{ const { execFileSync } = await import('node:child_process'), { readdirSync } = await import('node:fs');
  const dir = new URL('../js/dev/', import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) execFileSync(process.execPath, ['--check', new URL(f, dir).pathname], { stdio: 'pipe' });
  line(); line('== Development modules (js/dev/): they parse =='); }
line(); line('== 28. Labs: prompts, stopwatch, angle tool, what gives answers away (private: check-labs.mjs; a failure throws) ==');
// this check knows the results, so it stands in the private course repository: PLANETARIUM_KEYS=<that repository>/planetarium-keys
if (process.env.PLANETARIUM_KEYS) { const { pathToFileURL } = await import('node:url'); await (await import(pathToFileURL(process.env.PLANETARIUM_KEYS + '/check-labs.mjs').href)).checkLabs({ line, root: new URL('../', import.meta.url) }); }
else line('  SKIPPED: set PLANETARIUM_KEYS to the folder planetarium-keys of the private course repository');
line(); line('== 35. Undo for a jump, Back to this step: what is put back (tools/check-undo.mjs; a failure throws) ==');
await (await import('./check-undo.mjs')).checkUndo({ line });
line(); line('== 30. Spectrograph: model spectra (Wien, Balmer at A, Doppler) and the Hipparcos types (tools/check-spectro.mjs; a failure throws) ==');
await (await import('./check-spectro.mjs')).checkSpectro({ line });
line(); line('== 34. The Hubble-law lab: model galaxy spectra and the key (tools/check-hubble.mjs; a failure throws) ==');
await (await import('./check-hubble.mjs')).checkHubble({ line });
line(); line('== 29. Pointing a phone at the sky: attitude, compass, calibration, WMM2025, targets (tools/check-point.mjs; a failure throws) ==');
await (await import('./check-point.mjs')).checkPoint({ line });
line(); line('== 37. Black holes and gravitational waves: the places of js/frontier.js (tools/check-frontier.mjs; a failure throws) ==');
await (await import('./check-frontier.mjs')).checkFrontier({ line });
line(); line('== 38. The lab-guide link: message, allowed addresses, clipboard line (tools/check-lab-link.mjs; a failure throws) ==');
(await import('./check-lab-link.mjs')).checkLabLink({ line });
