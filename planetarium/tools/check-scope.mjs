// Checks for the telescope and camera frame (js/scope.js): the field of every built-in telescope and camera against
// numbers worked out by hand (2 atan(size / 2f)), the corners of a turned frame, the frame at the celestial poles,
// the URL parameters there and back, and what is kept between visits.
//   node tools/check-scope.mjs        (exit code 1 if a check fails)
import './check-env.mjs';
// a visitor who left the frame on, pinned, with the Lunt and a custom camera: only the equipment may come back
globalThis.localStorage = { getItem: () => JSON.stringify({ scope: { on: true, pin: { ra: 1, dec: 2 }, tel: 'lunt', cam: 'custom', cw: 1000, ch: 800, pix: 3, pa: 45 } }), setItem: () => {} };
const S = await import('../js/scope.js');
const { state, load } = await import('../js/state.js');
const X = await import('../js/astro.js');

let fails = 0;
const ok = (cond, what) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails++; };
const sep = (a, b) => X.angleBetween(a, b);            // degrees
const f3 = (v) => v.toFixed(3);

console.log('== field of view, pixel scale and focal ratio of each built-in pair ==');
// by hand: sensor side = pixels x pixel size; field = 2 atan(side / 2f) in arcminutes; scale = 206264.8 x pixel / f (to 1e-9)
const HAND = {
  c14: { f: 3910, ratio: 10.98, asi071: [20.778, 13.802, 0.2522], asi183: [11.597, 7.748, 0.1266], asi290: [4.936, 2.795, 0.1530], asi174: [9.975, 6.265, 0.3091], asi220: [6.752, 3.798, 0.2110] },
  c14r: { f: 2737, ratio: 7.69, asi071: [29.683, 19.716, 0.3602], asi183: [16.567, 11.069, 0.1809], asi290: [7.052, 3.992, 0.2185], asi174: [14.250, 8.950, 0.4416], asi220: [9.646, 5.426, 0.3014] },
  lunt: { f: 714, ratio: 7.14, asi071: [113.774, 75.577, 1.3809], asi183: [63.507, 42.431, 0.6933], asi290: [27.032, 15.303, 0.8378], asi174: [54.622, 34.309, 1.6929], asi220: [36.977, 20.800, 1.1555] },
};
for (const [tel, row] of Object.entries(HAND)) {
  for (const cam of ['asi071', 'asi183', 'asi290', 'asi174', 'asi220']) {
    const s = S.scopeSpec({ ...S.scopeDefaults(), tel, cam }), [w, h, sc] = row[cam];
    ok(Math.abs(s.wDeg * 60 - w) < 0.0015 && Math.abs(s.hDeg * 60 - h) < 0.0015 && Math.abs(s.scale - sc) < 0.00006 && Math.abs(s.fRatio - row.ratio) < 0.005,
      `${tel} + ${cam}: ${f3(s.wDeg * 60)}′ × ${f3(s.hDeg * 60)}′ (hand ${w} × ${h}), ${s.scale.toFixed(4)}″/px (hand ${sc}), f/${s.fRatio.toFixed(2)}  read-out "${S.scopeReadout(s)}"`);
  }
}
{
  const s = S.scopeSpec({ ...S.scopeDefaults(), tel: 'dwarf3', cam: 'asi183' });      // the Dwarf 3 brings its own camera: the camera menu is ignored
  ok(s.ownCamera && s.wPx === 3840 && s.hPx === 2160 && Math.abs(s.wDeg - 2.9329) < 0.0001 && Math.abs(s.hDeg - 1.6500) < 0.0001 && Math.abs(s.scale - 2.7502) < 0.0001 && Math.abs(s.fRatio - 4.2857) < 0.0001,
    `dwarf3: its own 3840 × 2160 camera, 2 µm: ${s.wDeg.toFixed(4)}° × ${s.hDeg.toFixed(4)}° (hand 2.9329 × 1.6500), ${s.scale.toFixed(4)}″/px (hand 2.7502), f/${s.fRatio.toFixed(2)}  read-out "${S.scopeReadout(s)}"`);
  ok(S.fmtField(s.wDeg, s.hDeg) === '2.93° × 1.65°' && S.fmtField(29.683 / 60, 19.716 / 60) === '29.7′ × 19.7′' && S.fmtField(1.99, 1) === '119.4′ × 60.0′', 'field written in arcminutes, in degrees once the long side passes 2°');
  const fld = S.scopeSpec({ ...S.scopeDefaults(), tel: 'c14', cam: 'field', fw: 30, fh: 20 });
  ok(Math.abs(fld.wDeg - 0.5) < 1e-12 && Math.abs(fld.hDeg - 1 / 3) < 1e-12 && fld.scale === null && Math.abs(fld.fRatio - 10.983) < 0.001, `custom field 30′ × 20′ on the C14: as typed, no pixel scale ("${S.scopeReadout(fld)}")`);
  const cus = S.scopeSpec({ ...S.scopeDefaults(), tel: 'custom', focal: 1000, aperture: 0, cam: 'custom', cw: 1000, ch: 1000, pix: 10 });
  ok(Math.abs(cus.wDeg - 2 * Math.atan(5 / 1000) * X.RAD) < 1e-12 && cus.fRatio === null && Math.abs(cus.scale - 2.0626) < 0.0001, `custom 1000 mm, 10 mm sensor: ${cus.wDeg.toFixed(5)}° (2 atan 0.005), no aperture so no focal ratio`);
  ok(!S.scopeValid({ ...S.scopeDefaults(), tel: 'custom', focal: 10, cam: 'custom', cw: 100000, ch: 100000, pix: 100 }), 'a frame over 90° is refused');
}

console.log('== corners of a turned frame ==');
{
  // centre RA 0, Dec 0, 2° × 1°, top side toward the east (angle 90): right is north. Top left = centre − a·north + b·east
  const w = 2, h = 1, a = Math.tan(1 * X.DEG), b = Math.tan(0.5 * X.DEG), c = X.sph(0, 0);
  const f = S.frameCorners(c, w, h, 90), tl = X.toSph(f.corners[0]);
  const raW = Math.atan(b) * X.RAD, decW = -Math.asin(a / Math.sqrt(1 + a * a + b * b)) * X.RAD;
  ok(Math.abs(tl.lon - raW) < 1e-9 && Math.abs(tl.lat - decW) < 1e-9, `angle 90: top-left corner at RA ${tl.lon.toFixed(6)}°, Dec ${tl.lat.toFixed(6)}° (hand ${raW.toFixed(6)}, ${decW.toFixed(6)})`);
  // M31, 0.5° × 0.33°, turned 30°: every corner at the same distance, the sides at the right position angles and lengths
  const m31 = X.sph(10.6847, 41.2690);
  for (const pa of [0, 30, 135, 271.5]) {
    const g = S.frameCorners(m31, 0.5, 1 / 3, pa), A = Math.tan(0.25 * X.DEG), B = Math.tan(X.DEG / 6);
    const dC = g.corners.map((v) => sep(m31, v)), want = Math.atan(Math.hypot(A, B)) * X.RAD;
    const top = S.paFrom(m31, g.top), right = S.paFrom(m31, X.unit([0, 1, 2].map((i) => g.corners[1][i] + g.corners[2][i])));
    const topLen = sep(g.corners[0], g.corners[1]), topWant = Math.acos((1 + B * B - A * A) / (1 + A * A + B * B)) * X.RAD;
    const leftLen = sep(g.corners[0], g.corners[3]), leftWant = Math.acos((1 + A * A - B * B) / (1 + A * A + B * B)) * X.RAD;
    ok(dC.every((d) => Math.abs(d - want) < 1e-9) && Math.abs(sep(m31, g.top) - 1 / 6) < 1e-9 && Math.abs(X.mod(top - pa + 180, 360) - 180) < 1e-7 && Math.abs(X.mod(right - (pa - 90) + 180, 360) - 180) < 1e-6 &&
      Math.abs(topLen - topWant) < 1e-9 && Math.abs(leftLen - leftWant) < 1e-9,
    `M31, 30′ × 20′ at angle ${pa}: corners ${f3(want * 60)}′ out, top side at PA ${top.toFixed(4)}, right side at PA ${right.toFixed(4)}, sides ${f3(topLen * 60)}′ and ${f3(leftLen * 60)}′`);
  }
}

console.log('== at the celestial poles ==');
for (const dec of [90, -90]) {
  const c = X.sph(0, dec), near = X.sph(0, dec - Math.sign(dec) * 1e-7), far = X.sph(137, dec - Math.sign(dec) * 0.01);
  const g = S.frameCorners(c, 0.5, 1 / 3, 30), gn = S.frameCorners(near, 0.5, 1 / 3, 30), gf = S.frameCorners(far, 0.5, 1 / 3, 30);
  const finite = [...g.corners, g.top].every((v) => v.every(Number.isFinite));
  const jump = Math.max(...g.corners.map((v, i) => sep(v, gn.corners[i]))) * 3600;
  const A = Math.tan(0.25 * X.DEG), B = Math.tan(X.DEG / 6);
  const size = [g, gf].every((h, k) => { const cc = k ? far : c; return Math.abs(sep(cc, h.top) - 1 / 6) < 1e-9 && h.corners.every((v) => Math.abs(sep(cc, v) - Math.atan(Math.hypot(A, B)) * X.RAD) < 1e-9); });
  ok(finite && size && jump < 0.001, `Dec ${dec}: corners defined, true size on the pole and 36″ from it (RA 9h08m), ${jump.toExponential(1)}″ from the frame 0.0004″ away along RA 0h`);
}

console.log('== URL parameters there and back ==');
{
  const D = S.scopeDefaults();
  const cases = [
    { ...D, on: true },
    { ...D, on: true, tel: 'lunt', cam: 'asi174', pa: 271.5 },
    { ...D, on: true, tel: 'dwarf3', pin: { ra: 83.8221, dec: -5.3911 } },
    { ...D, on: true, tel: 'custom', focal: 1250, aperture: 203, cam: 'custom', cw: 6248, ch: 4176, pix: 3.76, pa: 12.3 },
    { ...D, on: true, tel: 'custom', focal: 480, aperture: 0, cam: 'field', fw: 95, fh: 63.5, pin: { ra: 359.9, dec: 89.99 } },
  ];
  for (const sc of cases) {
    const q = S.scopeToQuery(sc, new URLSearchParams()), back = { ...S.scopeDefaults(), ...S.scopeFromQuery(new URLSearchParams(q.toString())) };
    const a = S.scopeSpec(sc), b = S.scopeSpec(back);
    const same = back.on && back.tel === sc.tel && Math.abs(a.wDeg - b.wDeg) < 1e-9 && Math.abs(a.hDeg - b.hDeg) < 1e-9 && (a.scale === b.scale || Math.abs(a.scale - b.scale) < 1e-9) && a.fRatio === b.fRatio &&
      back.pa === sc.pa && JSON.stringify(back.pin) === JSON.stringify(sc.pin);
    ok(same, `${q.toString()}`);
  }
  ok(S.scopeToQuery({ ...D, on: false, tel: 'lunt' }, new URLSearchParams()).toString() === '', 'frame off: no parameters');
  ok(S.scopeFromQuery(new URLSearchParams('lab=moonrise&t=2027-09-15T23:04:30Z&target=Moon')) === null, 'a link without frame parameters asks for no frame');
  const j = S.scopeFromQuery(new URLSearchParams('scope=banana&cam=-4x0x1&angle=-30&pin=10,95'));
  ok(j && j.on && !('tel' in j) && !('cam' in j) && j.pa === 330 && j.pin === null, 'nonsense is ignored (defaults kept), angle -30 is 330, Dec 95 refused');
}

console.log('== kept between visits ==');
load();
ok(state.scope.on === false && state.scope.pin === null && state.scope.tel === 'lunt' && state.scope.cam === 'custom' && state.scope.cw === 1000 && state.scope.pa === 45, 'the telescope, camera and angle come back; the frame stays off and unpinned');

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall frame checks passed');
process.exit(fails ? 1 : 0);
