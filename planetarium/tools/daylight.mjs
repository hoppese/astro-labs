// Numbers for planetarium/DAYLIGHT.md (the daylight-astronomy instructor key).
//   node daylight.mjs  (run from anywhere; loads the planetarium's vendored astronomy-engine through tools/check-env.mjs)
// Richmond, Indiana (Earlham College): 39.83 N, 84.89 W, 300 m. Clock: EST = UTC-5 until Sun 14 March 2027 2:00, then EDT = UTC-4.
// Fall 2027: EDT until Sun 7 November 2027, then EST.
// 2026-12-20: Spring 2027 class days are Tuesdays and Thursdays, 2:30 to 3:50 pm (astro-book src/schedule.py); the
// hands-on half of a class, Project time, runs about 3:10 to 3:50 pm. The tables use those days and times.
const REPO = process.env.HOME + '/Documents/GitHub/astro-labs/planetarium/tools/check-env.mjs';
const { A } = await import(REPO);
const OBS = new A.Observer(39.83, -84.89, 300);
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const RSUN_KM = 695700, AU_KM = 149597870.7;

const dstStart = Date.UTC(2027, 2, 14, 7), dstEnd = Date.UTC(2027, 10, 7, 6);
const off = (ms) => (ms >= dstStart && ms < dstEnd ? -4 : -5);
const zone = (ms) => (off(ms) === -4 ? 'EDT' : 'EST');
const clock = (ms, sec = true) => {
  const d = new Date(ms + off(ms) * 3600e3);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}${sec ? ':' + p(d.getUTCSeconds()) : ''}`;
};
// a clock time on a local date -> ms (UTC)
const at = (y, m, d, hh, mm = 0) => { const guess = Date.UTC(y, m - 1, d, hh, mm) + 5 * 3600e3; return Date.UTC(y, m - 1, d, hh, mm) - off(guess) * 3600e3; };
const sunHor = (ms, refr = false) => {
  const t = A.MakeTime(new Date(ms));
  const eq = A.Equator(A.Body.Sun, t, OBS, true, true);
  const h = A.Horizon(t, OBS, eq.ra, eq.dec, refr ? 'normal' : undefined);
  return { alt: h.altitude, az: h.azimuth, dec: eq.dec, dist: eq.dist };
};
const noon = (y, m, d) => {
  const start = A.MakeTime(new Date(Date.UTC(y, m - 1, d, 12)));      // 7 or 8 am local: the next upper transit is that day's noon
  const ev = A.SearchHourAngle(A.Body.Sun, OBS, 0, start, +1);
  return ev.time.date.getTime();
};
const fmtDeg = (x, n = 2) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(n) + '°';
const dms = (x) => { const s = x < 0 ? '−' : ''; x = Math.abs(x); let d = Math.floor(x), m = Math.floor((x - d) * 60), sc = Math.round(((x - d) * 60 - m) * 60); if (sc === 60) { sc = 0; m++; } if (m === 60) { m = 0; d++; } return `${s}${d}° ${String(m).padStart(2, '0')}′ ${String(sc).padStart(2, '0')}″`; };
const mmss = (min) => { const s = min < 0 ? '−' : '+'; const a = Math.abs(min) * 60; return `${s}${Math.floor(a / 60)} min ${String(Math.round(a % 60)).padStart(2, '0')} s`; };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const label = (y, m, d) => `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MON[m - 1]} ${y}`;
// mean noon at this longitude, in UTC: 12:00 + 84.89/15 h
const MEAN_NOON_UTC_MIN = 12 * 60 + 84.89 / 15 * 60;
const row = (y, m, d) => {
  const n = noon(y, m, d), s = sunHor(n), sr = sunHor(n, true);
  const utcMin = (n - Date.UTC(y, m - 1, d)) / 60e3;
  const eot = MEAN_NOON_UTC_MIN - utcMin;                         // apparent minus mean solar time, minutes
  const diam = 2 * Math.asin(RSUN_KM / (s.dist * AU_KM)) * R2D * 60;  // arcminutes
  return { y, m, d, n, alt: s.alt, altR: sr.alt, dec: s.dec, eot, diam, dist: s.dist };
};

console.log('## Table 1: local apparent noon in Richmond (39.83 N, 84.89 W), Spring 2027 class days and the equinox');
console.log('| Date | Local noon (clock) | Noon altitude (no refraction) | with refraction | Declination | Equation of time | Sun’s diameter |');
console.log('|---|---|---|---|---|---|---|');
const spring = [];
for (let t = Date.UTC(2027, 0, 26); t <= Date.UTC(2027, 4, 6); t += 86400e3) {
  const dt = new Date(t), y = 2027, m = dt.getUTCMonth() + 1, d = dt.getUTCDate(), w = dt.getUTCDay();
  const breakDay = (m === 3 && d >= 6 && d <= 14);
  if ((w === 2 || w === 4) && !breakDay || (m === 3 && d === 20)) spring.push(row(y, m, d));
}
for (const r of spring) console.log(`| ${label(r.y, r.m, r.d)} | ${clock(r.n)} ${zone(r.n)} | ${dms(r.alt)} | ${dms(r.altR)} | ${fmtDeg(r.dec)} | ${mmss(r.eot)} | ${r.diam.toFixed(2)}′ |`);

console.log('\n## Table 2: other dates (perihelion, solstices, Fall 2027 rerun)');
console.log('| Date | Local noon (clock) | Noon altitude (no refraction) | Declination | Equation of time | Sun’s diameter |');
console.log('|---|---|---|---|---|---|');
for (const [y, m, d] of [[2027, 1, 3], [2027, 2, 11], [2027, 4, 15], [2027, 5, 14], [2027, 6, 21], [2027, 7, 5], [2027, 8, 25], [2027, 9, 1], [2027, 9, 22], [2027, 9, 24], [2027, 10, 15], [2027, 11, 3], [2027, 11, 8], [2027, 12, 10], [2027, 12, 22]]) {
  const r = row(y, m, d);
  console.log(`| ${label(y, m, d)} | ${clock(r.n)} ${zone(r.n)} | ${dms(r.alt)} | ${fmtDeg(r.dec)} | ${mmss(r.eot)} | ${r.diam.toFixed(2)}′ |`);
}
const sea = A.Seasons(2027);
console.log(`\nSeasons 2027 (UTC): March equinox ${sea.mar_equinox.date.toISOString()}, June solstice ${sea.jun_solstice.date.toISOString()}, September equinox ${sea.sep_equinox.date.toISOString()}, December solstice ${sea.dec_solstice.date.toISOString()}`);
const ap = A.SearchPlanetApsis(A.Body.Earth, A.MakeTime(new Date(Date.UTC(2026, 11, 20))));
console.log(`Earth apsis after 2026-12-20: ${ap.kind === 0 ? 'perihelion' : 'aphelion'} ${ap.time.date.toISOString()} ${ap.dist_au.toFixed(5)} AU`);

// ---- class time relative to noon
console.log('\n## Table 3: the class period (2:30 to 3:50 pm clock time; Project time about 3:10 to 3:50) against local noon, and the Sun then');
console.log('| Date | noon | 2:30 pm is noon + | Sun at 2:30 alt / az | Sun at 3:10 alt / az | Sun at 3:50 alt / az |');
console.log('|---|---|---|---|---|---|');
for (const [m, d] of [[1, 26], [2, 9], [2, 25], [3, 4], [3, 16], [3, 18], [3, 23], [4, 13], [4, 29], [5, 6]]) {
  const n = noon(2027, m, d), a = at(2027, m, d, 14, 30), c = at(2027, m, d, 15, 10), b = at(2027, m, d, 15, 50);
  const sa = sunHor(a), sc = sunHor(c), sb = sunHor(b);
  console.log(`| ${label(2027, m, d)} | ${clock(n, false)} ${zone(n)} | ${((a - n) / 60e3).toFixed(0)} min | ${sa.alt.toFixed(1)}° / ${sa.az.toFixed(1)}° | ${sc.alt.toFixed(1)}° / ${sc.az.toFixed(1)}° | ${sb.alt.toFixed(1)}° / ${sb.az.toFixed(1)}° |`);
}

// ---- the pinhole board: spot positions. x east, y north of the foot (the point under the hole), metres
const spot = (ms, h) => { const s = sunHor(ms, true); const r = h / Math.tan(s.alt * D2R); const az = s.az * D2R; return { x: -r * Math.sin(az), y: -r * Math.cos(az), r, alt: s.alt, az: s.az }; };
for (const H of [0.30, 0.40]) {
  console.log(`\n## Table 4 (hole ${H * 100} cm above the board): spot distance from the foot, and the spot's size`);
  console.log('| Date | noon: spot distance | at 3:10 pm | at 3:50 pm | spot across (noon) | spot long (noon) |');
  console.log('|---|---|---|---|---|---|');
  for (const [m, d] of [[1, 26], [2, 9], [2, 25], [3, 18], [3, 23], [4, 13], [4, 29], [5, 6]]) {
    const n = noon(2027, m, d), s0 = spot(n, H), sa = spot(at(2027, m, d, 15, 10), H), sb = spot(at(2027, m, d, 15, 50), H);
    const slant = H / Math.sin(s0.alt * D2R), across = slant * 0.0093 * 1000 + 3, along = (slant * 0.0093 * 1000) / Math.sin(s0.alt * D2R) + 3;
    console.log(`| ${label(2027, m, d)} | ${(s0.r * 100).toFixed(1)} cm | ${(sa.r * 100).toFixed(1)} cm (x ${(sa.x * 100).toFixed(0)}, y ${(sa.y * 100).toFixed(0)}) | ${(sb.r * 100).toFixed(1)} cm (x ${(sb.x * 100).toFixed(0)}, y ${(sb.y * 100).toFixed(0)}) | ${across.toFixed(0)} mm | ${along.toFixed(0)} mm |`);
  }
}

// ---- equal altitudes: circle crossings, and the bias of the midpoint from true noon
const crossTimes = (y, m, d, H, R) => {
  const n = noon(y, m, d);
  const f = (ms) => { const p = spot(ms, H); return p.alt < 1 ? 1e9 : p.r - R; };
  if (f(n) > 0) return null;
  const out = (dir) => { let a = n, b = n; while (f(b) < 0) { a = b; b += dir * 60e3; if (Math.abs(b - n) > 8 * 3600e3) return null; }
    for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (f(c) < 0) a = c; else b = c; } return (a + b) / 2; };
  const am = out(-1), pm = out(+1); if (am === null || pm === null) return null;
  return { n, am, pm, mid: (am + pm) / 2 };
};
{
  const H = 0.30;
  console.log(`\n## Table 5 (hole ${H * 100} cm): equal-altitude circles crossed DURING Project time (3:10 to 3:50 pm), their morning partners, the midpoint against true noon`);
  console.log('| Date | circle radius | morning crossing | afternoon crossing | midpoint − true noon | spot speed across the circle (afternoon) | bisector of the two marks |');
  console.log('|---|---|---|---|---|---|---|');
  for (const [m, d] of [[2, 9], [2, 25], [3, 18], [3, 23], [4, 13], [4, 29]]) {
    const ra = spot(at(2027, m, d, 15, 10), H).r, rb = spot(at(2027, m, d, 15, 50), H).r;
    const Rs = []; for (let R = Math.ceil(ra * 50) / 50; R <= rb; R += 0.02) Rs.push(R);
    const pick = [Rs[0], Rs[Math.floor(Rs.length / 2)], Rs[Rs.length - 1]];
    for (const R of [...new Set(pick)]) {
      const c = crossTimes(2027, m, d, H, R); if (!c) continue;
      const s1 = spot(c.pm, H), s2 = spot(c.pm + 60e3, H), s0 = spot(c.am, H);
      const speed = Math.hypot(s2.x - s1.x, s2.y - s1.y) * 1000, radial = Math.abs(s2.r - s1.r) * 1000;
      const bis = Math.atan2((s0.x + s1.x) / 2, (s0.y + s1.y) / 2) * R2D;
      console.log(`| ${label(2027, m, d)} | ${(R * 100).toFixed(0)} cm | ${clock(c.am)} | ${clock(c.pm)} | ${((c.mid - c.n) / 1e3).toFixed(0)} s | ${speed.toFixed(1)} mm/min (${radial.toFixed(1)} outward) | ${bis.toFixed(2)}° east of north |`);
    }
  }
}
// ---- precision of altitude from the board
{
  const H = 0.30;
  console.log('\n## Precision of the noon altitude (hole 30 cm): change of altitude for 1 mm in r or in h');
  for (const [m, d] of [[1, 26], [3, 18], [4, 29]]) {
    const r = spot(noon(2027, m, d), H).r;
    const a = (h, rr) => Math.atan2(h, rr) * R2D;
    console.log(`${label(2027, m, d)}: r = ${(r * 100).toFixed(1)} cm; 1 mm in r -> ${(Math.abs(a(H, r + 0.001) - a(H, r)) * 60).toFixed(1)}′; 1 mm in h -> ${(Math.abs(a(H + 0.001, r) - a(H, r)) * 60).toFixed(1)}′`);
  }
}

// ---- shadow speed in class: spot every 10 min, hole 30 cm
for (const [m, d] of [[2, 17], [3, 19], [3, 22], [4, 14]]) {
  const H = 0.30; const pts = [];
  for (let k = 0; k <= 5; k++) pts.push(spot(at(2027, m, d, 14, 30 + 10 * k), H));
  const segs = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y) * 1000 / 10);
  console.log(`\nShadow speed, ${label(2027, m, d)} (hole 30 cm), spot every 10 min from 2:30: ` + pts.map((p) => `(${(p.x * 100).toFixed(1)}, ${(p.y * 100).toFixed(1)})`).join(' ') + ' cm (x east, y north); speeds ' + segs.map((v) => v.toFixed(1)).join(', ') + ' mm/min');
  // straightness: distance of the middle point from the chord of the ends
  const [p0, p5] = [pts[0], pts[5]]; const L = Math.hypot(p5.x - p0.x, p5.y - p0.y);
  const dev = Math.max(...pts.map((p) => Math.abs((p5.x - p0.x) * (p0.y - p.y) - (p0.x - p.x) * (p5.y - p0.y)) / L));
  console.log(`  bow of the track (largest distance of a mark from the straight line through the first and last): ${(dev * 1000).toFixed(1)} mm; equinox-line prediction y = h tan(lat) = ${(H * Math.tan(39.83 * D2R) * 100).toFixed(1)} cm north of the foot`);
}
// over a whole day near the equinox: how far the spot is from the line y = h tan(lat)
for (const [m, d] of [[3, 19], [3, 20], [3, 22]]) {
  const H = 0.30, n = noon(2027, m, d); const ys = [];
  for (let k = -3; k <= 3; k++) ys.push(spot(n + k * 3600e3, H).y);
  console.log(`  ${label(2027, m, d)}: spot's distance north of the foot at noon −3 h … +3 h: ${ys.map((v) => (v * 100).toFixed(1)).join(', ')} cm`);
}

// ---- window analemma: pinhole 2.0 m above the floor in a window facing due south; mark at 12:00 EST (= 1:00 pm EDT)
console.log('\n## Table 7: window analemma, pinhole 2.0 m above the floor, mark at 12:00 EST = 1:00 pm EDT, once a week');
console.log('| Date | clock | Sun alt / az | spot: east of the line under the hole, distance into the room |');
console.log('|---|---|---|---|');
for (let t = Date.UTC(2027, 0, 25); t <= Date.UTC(2027, 4, 7); t += 7 * 86400e3) {
  const dt = new Date(t), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
  const ms0 = at(2027, m, d, 12, 0); const ms = off(ms0) === -4 ? at(2027, m, d, 13, 0) : ms0;
  const s = spot(ms, 2.0);
  console.log(`| ${label(2027, m, d)} | ${clock(ms, false)} ${zone(ms)} | ${s.alt.toFixed(1)}° / ${s.az.toFixed(1)}° | ${(s.x * 100).toFixed(0)} cm east, ${(s.y * 100).toFixed(0)} cm in |`);
}
console.log('If the marks were made at 12:00 on the clock in both zones (the mistake), the first EDT mark would jump by the Sun’s motion in one hour (about 15° of hour angle).');

// ---- the Sun's diameter, Jan to May
{
  const a = row(2027, 1, 25), b = row(2027, 5, 7), c = row(2027, 1, 3), e = row(2027, 5, 3), f = row(2027, 1, 27);
  console.log(`\n## Sun's diameter: Mon 25 Jan ${a.diam.toFixed(3)}′, Wed 27 Jan ${f.diam.toFixed(3)}′, Mon 3 May ${e.diam.toFixed(3)}′, Fri 7 May ${b.diam.toFixed(3)}′; perihelion 3 Jan ${c.diam.toFixed(3)}′`);
  console.log(`change 27 Jan -> 3 May: ${((f.diam - e.diam) / f.diam * 100).toFixed(2)}% ; 25 Jan -> 7 May ${((a.diam - b.diam) / a.diam * 100).toFixed(2)}% ; daily change near 1 Feb ${((row(2027, 2, 1).diam - row(2027, 2, 8).diam) / 7 / row(2027, 2, 1).diam * 100).toFixed(3)} %/day`);
  for (const [name, scale] of [['Lunt 714 mm + ASI174MM (1.69″/px)', 1.69], ['Lunt 714 mm + ASI183MC (0.69″/px)', 0.69], ['Lunt 714 mm + ASI071 (1.38″/px)', 1.38], ['Dwarf 3 telephoto (2.75″/px)', 2.75]])
    console.log(`  ${name}: 27 Jan ${(f.diam * 60 / scale).toFixed(0)} px, 3 May ${(e.diam * 60 / scale).toFixed(0)} px, difference ${((f.diam - e.diam) * 60 / scale).toFixed(1)} px`);
}

// ---- Polaris
{
  const t = A.MakeTime(new Date(Date.UTC(2027, 1, 1, 2)));
  A.DefineStar(A.Body.Star1, 2 + 31 / 60 + 49.09 / 3600, 89 + 15 / 60 + 50.8 / 3600, 433);
  console.log('\n## Polaris from Richmond (refraction on)');
  for (const [m, d, hh] of [[1, 28, 19], [1, 28, 21], [1, 28, 23], [2, 17, 21], [3, 22, 21], [4, 14, 21.5]]) {
    const ms = at(2027, m, d, Math.floor(hh), (hh % 1) * 60);
    const tt = A.MakeTime(new Date(ms)), eq = A.Equator(A.Body.Star1, tt, OBS, true, true), h = A.Horizon(tt, OBS, eq.ra, eq.dec, 'normal');
    console.log(`  ${label(2027, m, d)} ${clock(ms, false)} ${zone(ms)}: Polaris alt ${h.altitude.toFixed(2)}°, az ${h.azimuth.toFixed(2)}°, its declination of date ${eq.dec.toFixed(3)}° (distance from the pole ${(90 - eq.dec).toFixed(3)}°)`);
  }
  console.log(`  refraction at 40° altitude: ${(A.Refraction('normal', 40) * 60).toFixed(2)}′; at 30°: ${(A.Refraction('normal', 30) * 60).toFixed(2)}′; at 20°: ${(A.Refraction('normal', 20) * 60).toFixed(2)}′`);
}

// ---- declination rate near the equinox
{
  const r1 = row(2027, 3, 18), r2 = row(2027, 3, 23), r0 = row(2027, 3, 16);
  console.log(`\nDeclination at noon: Tue 16 Mar ${r0.dec.toFixed(3)}°, Thu 18 Mar ${r1.dec.toFixed(3)}°, Sat 20 Mar ${row(2027, 3, 20).dec.toFixed(3)}°, Tue 23 Mar ${r2.dec.toFixed(3)}°; rate ${((r2.dec - r1.dec) / 5).toFixed(3)}°/day`);
}

// ---- Eratosthenes partners: north-south distances and the error budget
console.log('\n## Partner sites (latitude difference from Richmond 39.83 N; 1° of latitude ≈ 111.1 km)');
for (const [name, lat, lon] of [['Lexington KY', 38.04, -84.50], ['Knoxville TN', 35.96, -83.92], ['Chattanooga TN', 35.05, -85.31], ['Atlanta GA', 33.75, -84.39], ['Tallahassee FL', 30.44, -84.28], ['Fort Wayne IN', 41.08, -85.14], ['Ann Arbor MI', 42.28, -83.74], ['Mackinaw City MI', 45.78, -84.73], ['Sault Ste. Marie MI', 46.50, -84.35]]) {
  const dl = lat - 39.83;
  console.log(`  ${name} (${lat} N, ${-lon} W): Δlat ${dl.toFixed(2)}°, north–south ${(Math.abs(dl) * 111.1).toFixed(0)} km; with ±0.25° on the difference: ±${(0.25 / Math.abs(dl) * 100).toFixed(0)}% on the circumference`);
}

// ---- sunspot rotation (Snodgrass & Ulrich 1990 photospheric, sidereal deg/day: 14.713 − 2.396 sin^2 b − 1.787 sin^4 b)
console.log('\n## Sunspot rotation (sidereal rate from Snodgrass & Ulrich 1990; synodic = sidereal − the Earth’s motion round the Sun)');
{
  const t1 = A.MakeTime(new Date(Date.UTC(2027, 1, 15))), t2 = A.MakeTime(new Date(Date.UTC(2027, 2, 15)));
  const l1 = A.EclipticLongitude(A.Body.Earth, t1), l2 = A.EclipticLongitude(A.Body.Earth, t2);
  const earthRate = ((l2 - l1 + 360) % 360) / 28;
  for (const b of [0, 10, 15, 20, 25, 30]) {
    const s2 = Math.sin(b * D2R) ** 2, w = 14.713 - 2.396 * s2 - 1.787 * s2 * s2, syn = w - earthRate;
    console.log(`  latitude ${b}°: sidereal ${w.toFixed(2)}°/day (${(360 / w).toFixed(2)} d), synodic ${syn.toFixed(2)}°/day (${(360 / syn).toFixed(2)} d); crosses the disc in ${(180 / syn).toFixed(1)} d`);
  }
  console.log(`  the Earth's motion round the Sun, Feb–Mar 2027: ${earthRate.toFixed(3)}°/day`);
}

// ---- window analemma at 12:40 EST = 1:40 pm EDT (near mean noon), pinhole 2.0 m up, window due south
console.log('\n## Table 7b: window analemma at 12:40 pm EST = 1:40 pm EDT, hole 2.0 m above the floor, window facing due south');
console.log('| Date | Sun alt / az | spot: sideways (+ east), into the room |');
console.log('|---|---|---|');
const AN = [];
for (let t = Date.UTC(2027, 0, 25); t <= Date.UTC(2027, 4, 7); t += 7 * 86400e3) {
  const dt = new Date(t), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
  const ms0 = at(2027, m, d, 12, 40); const ms = off(ms0) === -4 ? at(2027, m, d, 13, 40) : ms0;
  const s = spot(ms, 2.0); AN.push(s);
  console.log(`| ${label(2027, m, d)} | ${s.alt.toFixed(1)}° / ${s.az.toFixed(1)}° | ${(s.x * 100).toFixed(0)} cm, ${(s.y * 100).toFixed(0)} cm |`);
}
{ const a = AN[0], b = AN[AN.length - 1]; const L = Math.hypot(b.x - a.x, b.y - a.y);
  console.log('sideways bow from the straight line first→last (cm, + = east side): ' + AN.map((p) => ((((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / L) * -100).toFixed(1)).join(', ')); }

// ---- shadow speed: angle turned at the foot per 10 min
for (const [m, d] of [[1, 27], [2, 10], [2, 17]]) {
  const pts = []; for (let k = 0; k <= 5; k++) pts.push(spot(at(2027, m, d, 14, 30 + 10 * k), 0.30));
  const ang = pts.map((p) => Math.atan2(p.x, p.y) * R2D);
  const sp = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y) * 100);
  console.log(`\nShadow speed ${label(2027, m, d)} (hole 30 cm): gaps per 10 min ${sp.map((v) => v.toFixed(1)).join(', ')} mm×10; angle steps at the foot ${ang.slice(1).map((a, i) => (a - ang[i]).toFixed(2)).join(', ')}°; directions from north ${ang.map((a) => a.toFixed(1)).join(', ')}°`);
}
