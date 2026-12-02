// Checks for the telescope and camera frame (js/scope.js): the field of every built-in telescope and camera against
// numbers worked out by hand (2 atan(size / 2f)), the corners of a turned frame, the frame at the celestial poles,
// the URL parameters there and back, and what is kept between visits; mosaic panels (centres, position angles, overlap,
// size) against the textbook gnomonic formulas, and the panel list carried to the telescope (text and TheSkyX script).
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

console.log('== mosaic panels ==');
{
  // Hand formulas, independent of js/scope.js: the textbook inverse gnomonic projection about (α0, δ0), ξ toward the east,
  // η toward the north: δ = asin((sin δ0 + η cos δ0) / √(1 + ξ² + η²)), α = α0 + atan2(ξ, cos δ0 − η sin δ0). The mosaic's
  // plane axes at camera angle p: x (right on the sky) has ξ = −cos p, η = sin p; y (up) has ξ = sin p, η = cos p.
  // Steps between panel centres: 2 tan((1 − overlap) w / 2) across, the same with h down. Position angle from A to B by
  // spherical trigonometry: atan2(sin Δα cos δB, cos δA sin δB − sin δA cos δB cos Δα).
  const D = X.DEG, R = X.RAD;
  const gnom = (a0, d0, xi, eta) => {
    const r = Math.sqrt(1 + xi * xi + eta * eta);
    return { ra: X.mod(a0 + Math.atan2(xi, Math.cos(d0 * D) - eta * Math.sin(d0 * D)) * R, 360), dec: Math.asin((Math.sin(d0 * D) + eta * Math.cos(d0 * D)) / r) * R };
  };
  const paAB = (A, B) => { const da = (B.ra - A.ra) * D, a = A.dec * D, b = B.dec * D; return X.mod(Math.atan2(Math.sin(da) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(da)) * R, 360); };
  const hand = (ra0, dec0, pa, w, h, cols, rows, ov) => {
    const sx = 2 * Math.tan((1 - ov / 100) * w * D / 2), sy = 2 * Math.tan((1 - ov / 100) * h * D / 2), cp = Math.cos(pa * D), sp = Math.sin(pa * D), out = [];
    const at = (x, y) => gnom(ra0, dec0, -x * cp + y * sp, x * sp + y * cp);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) / 2) * sx, y = ((rows - 1) / 2 - j) * sy, P = at(x, y), Q = at(x, y + 1e-7);
      out.push({ ...P, pa: paAB(P, Q) });
    }
    return out;
  };
  const dAng = (a, b) => Math.abs(X.mod(a - b + 180, 360) - 180);
  const ref = S.scopeSpec({ ...S.scopeDefaults(), tel: 'c14r', cam: 'asi071' }), w = ref.wDeg, h = ref.hDeg;      // 29.683′ × 19.716′
  const cases = [
    ['equator', 0, 0, 0, 2, 2, 15], ['equator', 0, 0, 0, 3, 2, 15], ['equator, turned 30°', 150, 0, 30, 3, 2, 15],
    ['Dec +60°', 45, 60, 0, 2, 2, 15], ['Dec +60°', 45, 60, 0, 3, 2, 15], ['Dec +60°, turned 75°', 45, 60, 75, 3, 2, 20],
    ['Dec +89.9° (over the pole)', 37, 89.9, 0, 2, 2, 15], ['Dec +89.9° (over the pole)', 37, 89.9, 0, 3, 2, 15], ['Dec −89.95°, turned 200°', 300, -89.95, 200, 3, 2, 10],
    ['wide: Lunt 6 × 6 at Dec +70°', 200, 70, 40, 6, 6, 15],
  ];
  for (const [what, ra0, dec0, pa, cols, rows, ov] of cases) {
    const lunt = what.startsWith('wide'), s = lunt ? S.scopeSpec({ ...S.scopeDefaults(), tel: 'lunt', cam: 'asi071' }) : ref;
    const sc = { ...S.scopeDefaults(), tel: lunt ? 'lunt' : 'c14r', pa, mc: cols, mr: rows, ov };
    const P = S.mosaicPanels(X.sph(ra0, dec0), s.wDeg, s.hDeg, sc), H = hand(ra0, dec0, pa, s.wDeg, s.hDeg, cols, rows, ov);
    let dPos = 0, dPa = 0;
    P.forEach((p, k) => { dPos = Math.max(dPos, X.angleBetween(p.v, X.sph(H[k].ra, H[k].dec)) * 3600); dPa = Math.max(dPa, dAng(p.pa, H[k].pa)); });
    const p1 = S.pinOf(P[0].v), pN = S.pinOf(P[P.length - 1].v);
    ok(P.length === cols * rows && P.every((p, k) => p.n === k + 1) && dPos < 1e-6 && dPa < 1e-4,
      `${what}, ${cols} × ${rows}, ${ov}%: panel 1 at RA ${p1.ra.toFixed(5)}°, Dec ${p1.dec.toFixed(5)}°, PA ${P[0].pa.toFixed(3)}° (hand ${H[0].ra.toFixed(5)}, ${H[0].dec.toFixed(5)}, ${H[0].pa.toFixed(3)}); panel ${P.length} PA ${P[P.length - 1].pa.toFixed(3)}° (hand ${H[H.length - 1].pa.toFixed(3)}); worst ${dPos.toExponential(1)}″, ${dPa.toExponential(1)}°`);
  }
  // numbers worked out on paper: equator, camera angle 0, 2 × 2, 15%, frame 29.6827′ × 19.7165′. Panel 1 (top left, so
  // north-east) sits at ξ = tan(0.85 w / 2), η = tan(0.85 h / 2): α = atan ξ = 0.85 w / 2 = 12.6151′, δ = atan(η / √(1 + ξ²)) = 8.3794′
  {
    const P = S.mosaicPanels(X.sph(0, 0), w, h, { ...S.scopeDefaults(), mc: 2, mr: 2, ov: 15 }), q = S.pinOf(P[0].v);
    const xi = Math.tan(0.85 * w * D / 2), eta = Math.tan(0.85 * h * D / 2);
    const raHand = 0.85 * w / 2, decHand = Math.atan(eta / Math.sqrt(1 + xi * xi)) * R;
    ok(Math.abs(q.ra - raHand) < 1e-10 && Math.abs(q.dec - decHand) < 1e-10 && Math.abs(q.ra * 60 - 12.61513) < 1e-5 && Math.abs(q.dec * 60 - 8.37944) < 1e-5,
      `2 × 2 on the equator: panel 1 at RA +${(q.ra * 60).toFixed(4)}′ (= 0.85 × 29.6827′ / 2 = 12.6151′), Dec +${(q.dec * 60).toFixed(4)}′ (paper 8.3794′)`);
  }
  // overlap arithmetic: the two panels either side of the middle overlap by exactly the overlap (on the sky); outer ones by a little more
  {
    for (const [cols, ov] of [[2, 15], [4, 15], [2, 0], [6, 50]]) {
      const P = S.mosaicPanels(X.sph(80, 20), w, h, { ...S.scopeDefaults(), pa: 0, mc: cols, mr: 1, ov });
      const seps = P.slice(1).map((p, k) => X.angleBetween(P[k].v, p.v)), mid = seps[(cols - 2) / 2];
      const ovs = seps.map((d) => (1 - d / w) * 100);
      ok(Math.abs(mid - (1 - ov / 100) * w) < 1e-9 && ovs.every((o) => o >= ov - 1e-7),
        `${cols} × 1 at ${ov}%: middle pair ${(mid * 60).toFixed(4)}′ apart (hand (1 − ${ov / 100}) × 29.683′ = ${((1 - ov / 100) * w * 60).toFixed(4)}′); overlaps ${ovs.map((o) => o.toFixed(3) + '%').join(', ')}`);
    }
    // the two middle panels' facing edges, along the middle row: the overlap measured edge to edge on the sky
    const P = S.mosaicPanels(X.sph(10, 41), w, h, { ...S.scopeDefaults(), pa: 0, mc: 2, mr: 1, ov: 15 });
    const eL = S.panelCorners(P[0], w, h), eR = S.panelCorners(P[1], w, h);
    const rightOfLeft = X.unit([0, 1, 2].map((i) => eL[1][i] + eL[2][i])), leftOfRight = X.unit([0, 1, 2].map((i) => eR[0][i] + eR[3][i]));
    const over = X.angleBetween(rightOfLeft, leftOfRight);
    ok(Math.abs(over - 0.15 * w) < 1e-9, `2 × 1 at 15%: facing edges overlap ${(over * 60).toFixed(4)}′ (hand 0.15 × 29.683′ = ${(0.15 * w * 60).toFixed(4)}′)`);
    // every panel is a true rectangle: its corners equally far from its centre
    const Q = S.mosaicPanels(X.sph(37, 89.9), w, h, { ...S.scopeDefaults(), pa: 0, mc: 3, mr: 2, ov: 15 }), A = Math.tan(w * D / 2), B = Math.tan(h * D / 2);
    ok(Q.every((p) => S.panelCorners(p, w, h).every((v) => Math.abs(X.angleBetween(p.v, v) - Math.atan(Math.hypot(A, B)) * R) < 1e-9)), 'over the pole, every panel is a true rectangle of the camera\'s field');
  }
  // the whole mosaic's size: the outer panels' centres plus half a frame each side
  {
    const L = S.mosaicLayout(w, h, 3, 2, 15);
    const W = 2 * Math.atan(Math.tan(0.85 * w * D / 2) * 2) * R + w, Hh = 2 * Math.atan(Math.tan(0.85 * h * D / 2)) * R + h;
    const L1 = S.mosaicLayout(w, h, 1, 1, 15);
    ok(Math.abs(L.wDeg - W) < 1e-12 && Math.abs(L.hDeg - Hh) < 1e-12 && Math.abs(L.wDeg * 60 - 80.142) < 0.001 && Math.abs(L.hDeg * 60 - 36.475) < 0.001 && L1.wDeg === w && L1.hDeg === h,
      `3 × 2 at 15%: ${(L.wDeg * 60).toFixed(3)}′ × ${(L.hDeg * 60).toFixed(3)}′ (paper 80.142′ × 36.475′); 1 × 1 is the frame itself`);
    const s = S.scopeSpec({ ...S.scopeDefaults() });
    ok(S.mosaicReadout(s, { ...S.scopeDefaults(), mc: 3, mr: 2 }) === '3 × 2 = 6 panels, 15% overlap: 80.1′ × 36.5′' && S.mosaicReadout(s, S.scopeDefaults()) === '', `read-out "${S.mosaicReadout(s, { ...S.scopeDefaults(), mc: 3, mr: 2 })}"`);
    // a single frame: one panel at the centre with the camera angle itself
    const one = S.mosaicPanels(X.sph(10, 41), w, h, { ...S.scopeDefaults(), pa: 123.4 });
    ok(one.length === 1 && X.angleBetween(one[0].v, X.sph(10, 41)) < 1e-12 && one[0].pa === 123.4, '1 × 1: one panel, at the centre, at the camera angle');
    const bad = S.mosaicOf({ mc: 9, mr: 0, ov: 80 });
    ok(bad.cols === 6 && bad.rows === 1 && bad.ov === 50, 'columns and rows held to 1 to 6, overlap to 0 to 50%');
  }
}

console.log('== mosaic URL parameters ==');
{
  const D0 = S.scopeDefaults();
  for (const sc of [{ ...D0, on: true, mc: 3, mr: 2 }, { ...D0, on: true, tel: 'lunt', mc: 2, mr: 2, ov: 22.5, pa: 30, pin: { ra: 10.6847, dec: 41.269 } }, { ...D0, on: true, mc: 1, mr: 6, ov: 0 }]) {
    const q = S.scopeToQuery(sc, new URLSearchParams()), back = { ...S.scopeDefaults(), ...S.scopeFromQuery(new URLSearchParams(q.toString())) };
    ok(back.mc === sc.mc && back.mr === sc.mr && back.ov === sc.ov && back.pa === sc.pa && JSON.stringify(back.pin) === JSON.stringify(sc.pin), q.toString());
  }
  ok(!S.scopeToQuery({ ...D0, on: true, mc: 1, mr: 1, ov: 30 }, new URLSearchParams()).has('mosaic'), 'a single frame writes no mosaic or overlap');
  const a = S.scopeFromQuery(new URLSearchParams('mosaic=2x3'));
  ok(a && a.on && a.mc === 2 && a.mr === 3 && a.ov === 15, 'mosaic=2x3 alone shows the frame, 2 × 3 at 15%');
  const b = S.scopeFromQuery(new URLSearchParams('scope=c14&mosaic=7x2&overlap=60'));
  ok(b && b.mc === 1 && b.mr === 1 && b.ov === 15, 'mosaic=7x2 and overlap=60 refused (one frame, 15%)');
  const c = S.scopeFromQuery(new URLSearchParams('scope=c14'));
  ok(c.mc === 1 && c.mr === 1, 'a link with a frame but no mosaic is a single frame (whatever was kept from before)');
}

console.log('== what is carried to the telescope ==');
{
  // one known case, worked out by hand: centre RA 0, Dec 0, C14 with a typed 60′ × 40′ field, 2 × 1, no overlap, angle 0.
  // The panels sit at ξ = ±tan 0.5°, η = 0: α = ±0.5° (00h02m00.0s and 23h58m00.0s, 0.033333 h and 23.966667 h), δ = 0,
  // position angle 0 (on the equator, a column at η = 0 runs due north). Mosaic 2 × 0.5° + 1° = 120′ across, 40′ down;
  // the chart's field 1.6 × 2° = 3.2°.
  const sc = { ...S.scopeDefaults(), on: true, tel: 'c14', cam: 'field', fw: 60, fh: 40, mc: 2, mr: 1, ov: 0 };
  const P = S.scopePlan(sc, X.sph(0, 0), 'Test', '2026-12-01 20:00 UTC');
  const SCRIPT = `/* Java Script */
// Test: mosaic of 2 x 1 = 2 panels, 0% overlap
// From the astro-labs planetarium, 2026-12-01 20:00 UTC.
// Telescope: C14 Edge HD. Camera: Custom field.
// Field of one frame: 60.0' x 40.0'. Whole mosaic: 120.0' x 40.0'.
// Camera angle: 0.0 deg (position angle of the top side, from north through east).
//
// For TheSkyX Professional: Tools > Run Java Script, paste this in, then Run.
// As it stands it only centres the star chart on panel SHOW and lists the panels.
// It does NOT move the telescope or the camera rotator (see the end).
//
// Each panel: name, RA (J2000, hours), Dec (J2000, degrees), position angle (degrees, north through east).
var PANELS = [
  ["Test panel 1", 0.033333, 0.00000, 0.0],   // 00h02m00.0s +00d00m00s
  ["Test panel 2", 23.966667, 0.00000, 0.0]   // 23h58m00.0s +00d00m00s
];
var SHOW = 1;        // the panel to centre the chart on (1 to 2)
var FOV = 3.2;      // the chart's field of view in degrees

var p = PANELS[SHOW - 1];
sky6StarChart.RightAscension = p[1];
sky6StarChart.Declination = p[2];
sky6StarChart.FieldOfView = FOV;
sky6StarChart.Refresh();

// TO SLEW THE TELESCOPE to panel SHOW: delete the two slashes at the start of the next line. Check the mount is
// ready and the slew is safe first. (The mount wants coordinates of today's date, so J2000 is precessed first.)
// sky6RASCOMTele.Connect(); sky6Utils.Precess2000ToNow(p[1], p[2]); sky6RASCOMTele.SlewToRaDec(sky6Utils.dOut0, sky6Utils.dOut1, p[0]);

// TO TURN THE CAMERA ROTATOR to the panel's angle: delete the slashes on the next line. Not yet checked: the
// rotator's angle must first be matched to the sky (e.g. by a plate solve), or it may count from another zero.
// ccdsoftCamera.rotatorConnect(); ccdsoftCamera.rotatorGotoPositionAngle(p[3]);

var list = "";
for (var i = 0; i < PANELS.length; i++) list += PANELS[i][0] + ": RA " + PANELS[i][1] + " h, Dec " + PANELS[i][2] + " deg, PA " + PANELS[i][3] + " deg\\n";
out = "Chart centred on " + p[0] + "\\n" + list;
`;
  const got = S.planScript(P);
  let at = -1; for (let i = 0; i < Math.max(got.length, SCRIPT.length); i++) if (got[i] !== SCRIPT[i]) { at = i; break; }
  ok(at < 0, at < 0 ? `script for TheSkyX: ${got.length} characters, identical to the expected text` : `script differs at character ${at}: ${JSON.stringify(got.slice(Math.max(0, at - 20), at + 20))} vs ${JSON.stringify(SCRIPT.slice(Math.max(0, at - 20), at + 20))}`);
  ok(/^[\x20-\x7e\n]*$/.test(S.planScript(S.scopePlan({ ...sc, mc: 1 }, X.sph(10, 41), 'α Cen ×', 'now'))), 'the script is plain ASCII even for a name with Greek letters (written as \\u escapes)');
  // the script never moves anything as pasted: every line naming the mount or the rotator is a comment
  ok(got.split('\n').filter((l) => /SlewTo|rotatorGoto|Connect\(/.test(l)).every((l) => l.startsWith('//')), 'the slew and rotator lines are commented out');
  const TEXT = `Test: mosaic of 2 × 1 = 2 panels, 0% overlap
Telescope: C14 Edge HD. Camera: Custom field.
Field of one frame: 60.0′ × 40.0′. Whole mosaic: 120.0′ × 40.0′.
Camera angle: 0.0° (position angle of the top side, from north through east).
Centre: RA 00h 00m 00.0s, Dec +00° 00′ 00″.
Positions J2000, worked out for 2026-12-01 20:00 UTC. Panels row by row from the top left as the camera sees it.

Panel  RA (J2000)      Dec (J2000)     Angle
1      00h 02m 00.0s   +00° 00′ 00″     0.0°
2      23h 58m 00.0s   +00° 00′ 00″     0.0°
`;
  ok(S.planText(P) === TEXT, 'plain text list, identical to the expected text');
  const one = S.scopePlan({ ...S.scopeDefaults(), on: true }, X.sph(10.6847, 41.269), 'M31', 'now');
  ok(one.panels.length === 1 && S.planText(one).includes('M31: single frame') && S.planScript(one).includes('["M31", 0.712313, 41.26900, 0.0]'), 'a single frame: one row, both exports work');
  ok(S.raHMS(359.99999) === '00h 00m 00.0s' && S.decDMS(-0.00001) === '+00° 00′ 00″' && S.decDMS(-89.5) === '−89° 30′ 00″' && S.decDMS(-5.5, true) === '-05d30m00s', 'RA and Dec written right at the wrap-arounds');
}

console.log('== kept between visits ==');
load();
ok(state.scope.on === false && state.scope.pin === null && state.scope.tel === 'lunt' && state.scope.cam === 'custom' && state.scope.cw === 1000 && state.scope.pa === 45, 'the telescope, camera and angle come back; the frame stays off and unpinned');

console.log(fails ? `\n${fails} check(s) FAILED` : '\nall frame checks passed');
process.exit(fails ? 1 : 0);
