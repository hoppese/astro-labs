// Checks for Observe, the observing simulator (js/observe/): the field and pixel scale of every camera with the reducer on and
// off (against the same hand numbers as check-scope.mjs), the camera formulas, star brightness against magnitude and exposure,
// the noise of a blank frame, saturation, binning, which way north and east lie on each side of the pier (and the FITS file's
// coordinates agreeing with the picture), slew times, and the FITS header. The safety gate's own tests run on the vendored copy:
//   node tools/check-observe.mjs                          (exit code 1 if a check fails)
//   node --test tools/observe/tc-tests/*.test.mjs         (telescope-control's tests of the vendored gate)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const EQ = await import('../js/observe/equipment.js');
const M = await import('../js/observe/model.js');
const MT = await import('../js/observe/mount.js');
const FT = await import('../js/observe/fits.js');
const { loadConfig } = await import('../js/observe/vendor/config.js');

let fails = 0, n = 0;
const ok = (cond, what) => { n++; console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const D2R = Math.PI / 180;
const vec = (raDeg, decDeg) => [Math.cos(decDeg * D2R) * Math.cos(raDeg * D2R), Math.cos(decDeg * D2R) * Math.sin(raDeg * D2R), Math.sin(decDeg * D2R)];
const meanVar = (a, from = 0) => { let s = 0, q = 0, k = 0; for (let i = from; i < a.length; i++) { s += a[i]; q += a[i] * a[i]; k++; } const m = s / k; return [m, q / k - m * m]; };

console.log('== field and pixel scale, reducer on and off, every camera (hand numbers as in check-scope.mjs) ==');
const HAND = {
  off: { f: 3910, asi071: [20.778, 13.802, 0.2522], asi183: [11.597, 7.748, 0.1266], asi290: [4.936, 2.795, 0.1530], asi174: [9.975, 6.265, 0.3091], asi220: [6.752, 3.798, 0.2110] },
  on: { f: 2737, asi071: [29.683, 19.716, 0.3602], asi183: [16.567, 11.069, 0.1809], asi290: [7.052, 3.992, 0.2185], asi174: [14.250, 8.950, 0.4416], asi220: [9.646, 5.426, 0.3014] },
};
for (const [red, row] of Object.entries(HAND)) {
  for (const id of ['asi071', 'asi183', 'asi290', 'asi174', 'asi220']) {
    const o = EQ.optics(id, red === 'on', 1), [w, h, sc] = row[id];
    ok(near(o.focal, row.f, 0.5) && near(o.wDeg * 60, w, 0.0015) && near(o.hDeg * 60, h, 0.0015) && near(o.scale, sc, 0.00006),
      `reducer ${red}, ${id}: ${(o.wDeg * 60).toFixed(3)}′ × ${(o.hDeg * 60).toFixed(3)}′ (hand ${w} × ${h}), ${o.scale.toFixed(4)}″/px (hand ${sc}), ${o.focal.toFixed(0)} mm`);
  }
}
{
  const c = EQ.cameraById('asi071'), b2 = EQ.optics('asi071', true, 2), m = EQ.cameraById('asi174'), m3 = EQ.optics('asi174', false, 3);
  ok(b2.wPx === 2 * Math.floor(c.w / 4) && b2.hPx === 2 * Math.floor(c.h / 4) && near(b2.scale, 2 * 0.3602, 0.0002), `color 2 × 2: ${b2.wPx} × ${b2.hPx} px (whole Bayer cells kept), ${b2.scale.toFixed(4)}″/px`);
  ok(m3.wPx === Math.floor(m.w / 3) && m3.hPx === Math.floor(m.h / 3), `mono 3 × 3: ${m3.wPx} × ${m3.hPx} px`);
}

console.log('== camera formulas (equipment.js and the copies in model.js agree; unity gains as ZWO publishes) ==');
for (const c of EQ.CAMERAS) {
  let same = true;
  for (let g = 0; g <= c.gainMax; g += 7) same = same && near(EQ.ePerAdu(c, g), M.ePerAdu(c, g), 1e-12) && near(EQ.readNoise(c, g), M.readNoise(c, g), 1e-12);
  ok(same && near(EQ.readNoise(c, 0), c.readNoiseMax, 1e-9) && EQ.readNoise(c, c.gainMax) < c.readNoiseMin * 1.05, `${c.id}: e-/ADU and read noise agree at every gain; read noise ${EQ.readNoise(c, 0).toFixed(2)} at gain 0 to ${EQ.readNoise(c, c.gainMax).toFixed(2)} e- at ${c.gainMax}; unity gain ${EQ.unityGain(c).toFixed(1)}`);
}
ok(near(EQ.unityGain(EQ.cameraById('asi071')), 90, 1) && near(EQ.unityGain(EQ.cameraById('asi183')), 111, 3) && near(EQ.unityGain(EQ.cameraById('asi290')), 110, 3), 'unity gain: ASI071 near 90, ASI183 near 111, ASI290 near 110 (ZWO graphs)');

// a small camera for frames: the ASI174's sensor numbers, 160 x 120 pixels (and a color one like the ASI071)
const mono = { ...EQ.cameraById('asi174'), w: 160, h: 120 }, color = { ...EQ.cameraById('asi071'), w: 160, h: 120 };
const centre = vec(56.75, 24.12);
const job = (o) => ({ cam: mono, tel: EQ.TELESCOPE, focal: EQ.focalLength(true), reducerT: EQ.REDUCER.transmission, bin: 1, gain: 0, exposure: 10, pa: 0,
  centre, centreEnd: centre, stars: { n: 0, vec: [], v: [], bv: [] }, skyMu: 99, seeing: 3, airmass: 1, seed: 7, ...o });
const one = (v, bv = 0.6, at = centre) => ({ n: 1, vec: at, v: [v], bv: [bv] });
const bias16 = M.MODEL.BIAS16;
// electrons in a frame: (ADU - bias) x e-/ADU, summed
const electrons = (f, cam, gain) => { const g = M.ePerAdu(cam, gain) / 2 ** (16 - cam.bits); let s = 0; for (const a of f.data) s += (a - bias16) * g; return s; };

console.log('== light: star counts against magnitude and exposure ==');
{
  const o = { tel: EQ.TELESCOPE, reducerT: 0.95, airmass: 1 };
  const r10 = M.starRate(mono, 10, 0.6, o)[0], r15 = M.starRate(mono, 15, 0.6, o)[0];
  ok(near(r10 / r15, 100, 1e-6), `5 magnitudes = 100 times the electrons (${(r10 / r15).toFixed(6)})`);
  const x1 = M.starRate(mono, 12, 0.6, { ...o, airmass: 2 })[0] / M.starRate(mono, 12, 0.6, o)[0];
  ok(near(x1, 10 ** (-0.4 * M.MODEL.EXTINCTION_K), 1e-9), `one more airmass dims by ${M.MODEL.EXTINCTION_K} mag (${x1.toFixed(4)})`);
  const rate = M.starRate(mono, 12, 0.6, o)[0];
  const e10 = electrons(M.makeFrame(job({ stars: one(12), exposure: 10 })), mono, 0);
  const e40 = electrons(M.makeFrame(job({ stars: one(12), exposure: 40 })), mono, 0);
  ok(near(e10 / (rate * 10), 1, 0.03), `V 12 star, 10 s: ${e10.toFixed(0)} e- in the frame, expected ${(rate * 10).toFixed(0)} (${((e10 / rate / 10 - 1) * 100).toFixed(2)}%)`);
  ok(near(e40 / e10, 4, 0.05), `four times the exposure: ${(e40 / e10).toFixed(3)} times the electrons`);
  const e13 = electrons(M.makeFrame(job({ stars: one(13), exposure: 40 })), mono, 0);
  ok(near(e40 / e13, 10 ** 0.4, 0.04), `one magnitude fainter: ${(e40 / e13).toFixed(3)} times fewer (2.512)`);
}

console.log('== noise: a blank frame of sky ==');
for (const [cam, gain, mu] of [[mono, 0, 19.5], [mono, 300, 21], [{ ...EQ.cameraById('asi220'), w: 160, h: 120 }, 200, 18]]) {
  const big = { ...cam, w: 400, h: 300 };
  const f = M.makeFrame(job({ cam: big, gain, skyMu: mu, exposure: 30, seed: 3 }));
  const g16 = M.ePerAdu(big, gain) / 2 ** (16 - big.bits), rn = M.readNoise(big, gain), sky = f.stats.skyE[0];
  const [m, v] = meanVar(f.data);
  const eMean = (m - bias16) * g16, eVar = v * g16 * g16, quant = (g16 * 2 ** (16 - big.bits)) ** 2 / 12;
  ok(near(eMean, sky, 0.02 * sky + 0.05) && near(eVar, sky + rn * rn + quant, 0.05 * (sky + rn * rn)),
    `${big.id}, gain ${gain}, sky ${mu}: mean ${eMean.toFixed(2)} e- (sky ${sky.toFixed(2)}), variance ${eVar.toFixed(2)} e-² (sky + read noise² ${(sky + rn * rn).toFixed(2)})`);
}

console.log('== saturation: full well and the ADC, no blooming ==');
{
  const f = M.makeFrame(job({ stars: one(5), exposure: 30, gain: 0 }));
  const top = 4095 * 16; let mx = 0, nTop = 0; for (const a of f.data) { mx = Math.max(mx, a); if (a >= top) nTop++; }
  ok(mx === top && nTop > 10, `mono 12-bit, V 5 star, 30 s: brightest pixel ${mx} (top value ${top}), ${nTop} pixels there`);
  // every pixel at the top lies inside the radius where the star's light reaches the full well: no spill along columns
  const fw = M.fwhmArcsec(3, EQ.TELESCOPE) / f.stats.scale, beta = M.MODEL.MOFFAT_BETA, alpha = fw / (2 * Math.sqrt(2 ** (1 / beta) - 1));
  const F = M.starRate(mono, 5, 0.6, { tel: EQ.TELESCOPE, reducerT: 0.95, airmass: 1 })[0] * 30, norm = (beta - 1) / (Math.PI * alpha * alpha);
  const rSat = alpha * Math.sqrt(Math.pow(F * norm / mono.fullWell, 1 / beta) - 1);
  let far = 0; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.data[y * f.w + x] >= top && Math.hypot(x + 0.5 - f.w / 2, y + 0.5 - f.h / 2) > rSat + 1.5) far++;
  ok(far === 0 && near(nTop, Math.PI * rSat * rSat, 0.25 * Math.PI * rSat * rSat + 6), `saturated core: ${nTop} pixels, a disc of radius ${rSat.toFixed(1)} px would hold ${(Math.PI * rSat * rSat).toFixed(0)}; ${far} saturated pixels outside it`);
  const c = M.makeFrame(job({ cam: color, stars: one(5), exposure: 30, gain: 0 }));
  let cm = 0; for (const a of c.data) cm = Math.max(cm, a);
  ok(cm === 16383 * 4, `color 14-bit: brightest pixel ${cm} (top value 65532)`);
  const hi = M.makeFrame(job({ stars: one(9), exposure: 10, gain: 400 }));
  let hm = 0; for (const a of hi.data) hm = Math.max(hm, a);
  const eTop = 4095 * M.ePerAdu(mono, 400);
  ok(hm === top && eTop < mono.fullWell / 10, `gain 400: the ADC fills at ${eTop.toFixed(0)} e-, long before the ${mono.fullWell} e- well (brightest ${hm})`);
}

console.log('== binning ==');
{
  const big = { ...mono, w: 400, h: 300 };
  const f1 = M.makeFrame(job({ cam: big, gain: 100, skyMu: 19.5, exposure: 30, seed: 11 }));
  const f2 = M.makeFrame(job({ cam: big, gain: 100, skyMu: 19.5, exposure: 30, seed: 11, bin: 2 }));
  const [m1, v1] = meanVar(f1.data), [m2, v2] = meanVar(f2.data);
  ok(f2.w === 200 && f2.h === 150, `mono 2 × 2: ${f2.w} × ${f2.h}`);
  ok(near(m2, 4 * m1, 0.01 * m1 * 4) && near(v2, 4 * v1, 0.08 * 4 * v1), `2 × 2 sums four pixels: mean ${m2.toFixed(1)} (4 × ${m1.toFixed(1)}), variance ${v2.toFixed(0)} (4 × ${v1.toFixed(0)}: read noise ×2)`);
  const c2 = M.makeFrame(job({ cam: { ...color, w: 400, h: 300 }, gain: 100, skyMu: 19.5, exposure: 30, bin: 2 }));
  ok(c2.w === 200 && c2.h === 150 && c2.bayer === color.bayer, `color 2 × 2: ${c2.w} × ${c2.h}, still ${c2.bayer} (each pixel sums four of one color)`);
  // a color frame's 2 x 2 sums: the top-left pixel of the binned frame is the sum of the four red pixels it covers
  const c1 = M.makeFrame(job({ cam: { ...color, w: 400, h: 300 }, gain: 100, skyMu: 19.5, exposure: 30, seed: 5 }));
  const c1b = M.makeFrame(job({ cam: { ...color, w: 400, h: 300 }, gain: 100, skyMu: 19.5, exposure: 30, seed: 5, bin: 2 }));
  const W = 400, sumR = c1.data[0] + c1.data[2] + c1.data[2 * W] + c1.data[2 * W + 2];
  ok(c1b.data[0] === Math.min(65535, sumR) && M.bayerChannel(color.bayer, 0, 0) === 0, `color 2 × 2, top-left (red) pixel ${c1b.data[0]} = red pixels (0,0) (2,0) (0,2) (2,2) summed (${sumR})`);
  const sat = M.makeFrame(job({ cam: big, stars: one(5), exposure: 30, gain: 0, bin: 2 }));
  let sm = 0; for (const a of sat.data) sm = Math.max(sm, a);
  ok(sm === 65535, `a binned sum past 16 bits is clipped at 65535 (${sm})`);
}

console.log('== orientation: north and east on the picture, each side of the pier ==');
{
  const c = vec(56.75, 24.12), north = vec(56.75, 24.12 + 0.05), east = vec(56.75 + 0.05 / Math.cos(24.12 * D2R), 24.12), out = [0, 0];
  for (const [side, name] of [[MT.PIER_WEST, 'tube west of the pier'], [MT.PIER_EAST, 'tube east of the pier (flipped)']]) {
    for (const angle of [0, 30]) {
      const pa = MT.framePA(angle, side), P = M.makeProjector(c, pa, 2737, 4.78, 4944, 3284);
      const [nx, ny] = P(north, [0, 0]).map((v, i) => v - [2472, 1642][i]), [ex, ey] = P(east, out).map((v, i) => v - [2472, 1642][i]);
      // north's direction on the picture: up is -y; its angle clockwise from up should be -pa (the frame is turned by pa)
      const angN = Math.atan2(nx, -ny) / D2R, angE = Math.atan2(ex, -ey) / D2R;
      // north lies pa clockwise from up (the frame's top is turned pa toward the east, and east starts on the left); east 90 behind it
      const want = pa, wantE = pa - 90, diff = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
      ok(diff(angN, want) < 0.05 && diff(angE, wantE) < 0.05,
        `${name}, camera angle ${angle}°: frame top at PA ${pa}°; north ${angN.toFixed(1)}° clockwise from up (want ${want}), east ${angE.toFixed(1)}° (want ${wantE}: ${pa === 0 ? 'left' : pa === 180 ? 'right, north down' : 'turned'})`);
    }
  }
  // the FITS coordinates put a star where the picture has it (to a hundredth of a pixel)
  for (const pa of [0, 37, 180]) {
    const scale = 2 * Math.atan(4.78e-3 / (2 * 2737)) * 206264.8, P = M.makeProjector(c, pa, 2737, 4.78, 4944, 3284), cd = FT.cdMatrix(pa, scale);
    let worst = 0;
    for (const [dr, dd] of [[0.1, 0.05], [-0.12, 0.07], [0.03, -0.15]]) {
      const s = vec(56.75 + dr, 24.12 + dd), [x, y] = P(s, [0, 0]);
      const p1 = x + 0.5 - (4944 / 2 + 0.5), p2 = y + 0.5 - (3284 / 2 + 0.5);
      const xi = (cd.cd11 * p1 + cd.cd12 * p2) * D2R, eta = (cd.cd21 * p1 + cd.cd22 * p2) * D2R;
      // gnomonic projection of the star about the reference point (xi east, eta north)
      const a0 = 56.75 * D2R, d0 = 24.12 * D2R, a = (56.75 + dr) * D2R, d = (24.12 + dd) * D2R;
      const cc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
      const X = Math.cos(d) * Math.sin(a - a0) / cc, Y = (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0)) / cc;
      worst = Math.max(worst, Math.hypot(X - xi, Y - eta) / (scale / 206264.8));
    }
    ok(worst < 0.01, `FITS TAN coordinates at PA ${pa}° agree with the picture to ${worst.toFixed(4)} px`);
  }
}

console.log('== the mount: slew times, pier side, the gate ==');
{
  ok(near(MT.axisTime(60), 60 / 3 + 3 / 1.5, 1e-12) && near(MT.axisTime(2), 2 * Math.sqrt(2 / 1.5), 1e-12), `one axis: 60° in ${MT.axisTime(60).toFixed(2)} s (hand 60/3 + 3/1.5 = 22), 2° in ${MT.axisTime(2).toFixed(3)} s (hand 2√(2/1.5))`);
  const site = { name: 'Earlham', latitude: 39.8244, longitude: -84.9142, elevationM: 300 }, config = loadConfig({ overrides: { site } });
  const t0 = Date.parse('2026-12-22T03:00:00Z'), m = MT.createMount(t0);
  const v = MT.checkSlew(m, config, 3.79, 24.1, t0);
  const est = MT.slewEstimate(m, site, v.raD, v.decD, v.side, t0);
  MT.startSlew(m, v.raD, v.decD, v.side, t0);
  let t = t0; while (m.target && t < t0 + 300e3) { t += 100; MT.advance(m, site, t); }
  const took = (t - t0) / 1000, p = MT.pointingOf(m, site, t);
  ok(v.allowed && v.side === MT.PIER_WEST, `Pleiades at 03:00 UT: allowed, tube west of the pier (${v.allowed}, side ${v.side})`);
  ok(near(took, est, 0.03 * est + 0.3), `slew from park: ${took.toFixed(1)} s (estimate ${est.toFixed(1)} s)`);
  ok(near(p.raJ, 3.79, 2e-5) && near(p.decJ, 24.1, 3e-4), `arrived at RA ${p.raJ.toFixed(5)} h, Dec ${p.decJ.toFixed(4)}° (J2000)`);
  MT.advance(m, site, t + 600e3); const q = MT.pointingOf(m, site, t + 600e3);
  ok(near(q.raJ, 3.79, 3e-5) && near(q.decJ, 24.1, 3e-4), `ten minutes of tracking: still RA ${q.raJ.toFixed(5)} h, Dec ${q.decJ.toFixed(4)}°`);
  const below = MT.checkSlew(MT.createMount(t0), config, 16.49, -26.43, t0);
  ok(!below.allowed && /below the horizon/.test(below.reasons.join(' ')), `Antares at the same moment: refused ("${below.reasons[0]}")`);
  const park = MT.pointingOf(MT.createMount(t0), site, t0);
  ok(park.decJ > 89.5 && park.decJ <= 90, `parked: pointing at the pole (Dec ${park.decJ.toFixed(3)}° J2000)`);
  // the vendored files are telescope-control's, unchanged (checked when that repository is beside this one)
  const here = fileURLToPath(new URL('../js/observe/vendor/', import.meta.url)), tc = fileURLToPath(new URL('../../../telescope-control/server/', import.meta.url));
  if (fs.existsSync(tc)) {
    for (const f of ['astro.js', 'safety.js']) {
      const mine = fs.readFileSync(here + f, 'utf8').split('\n').slice(4).join('\n');         // after the four-line header
      ok(mine === fs.readFileSync(tc + f, 'utf8'), `vendor/${f} holds telescope-control's server/${f} unchanged`);
    }
  } else console.log('  (telescope-control is not beside this repository: the vendored files were not compared)');
}

console.log('== FITS file ==');
{
  const f = M.makeFrame(job({ cam: color, gain: 90, skyMu: 19.5, exposure: 5 }));
  const meta = { n: 1, object: "M 45 'test'", dateObs: '2026-12-22T03:00:00.000', exposure: 5, gain: 90, bin: 1, pixUm: 4.78, focal: 2737, aperture: 356, camera: 'ZWO ASI071MC Pro',
    telescope: 'C14', raJ: 56.75, decJ: 24.12, pa: 0, scale: 0.3602, pierSide: 'WEST', lat: 39.8244, lon: -84.9142, ePerAdu16: 0.25, crval1: 56.75, crval2: 24.12, crpix1: 80.5, crpix2: 60.5 };
  const b = FT.fitsBytes({ w: f.w, h: f.h, data: f.data, bayer: f.bayer, meta }), h = FT.readHeader(b);
  ok(b.length % 2880 === 0 && h._dataStart % 2880 === 0 && b.length >= h._dataStart + 2 * f.w * f.h, `size ${b.length} bytes, a whole number of 2880-byte blocks; data from byte ${h._dataStart}`);
  ok(h.SIMPLE === true && h.BITPIX === 16 && h.NAXIS1 === 160 && h.NAXIS2 === 120 && h.BZERO === 32768 && h.BAYERPAT === 'RGGB' && h.CTYPE1 === 'RA---TAN' && h.ROWORDER === 'TOP-DOWN' && h.OBJECT === "M 45 'test'",
    `header read back: BITPIX ${h.BITPIX}, ${h.NAXIS1} × ${h.NAXIS2}, BZERO ${h.BZERO}, BAYERPAT ${h.BAYERPAT}, OBJECT ${h.OBJECT}`);
  const dv = new DataView(b.buffer, h._dataStart); let same = true;
  for (let i = 0; i < f.w * f.h; i += 37) same = same && dv.getInt16(2 * i, false) + 32768 === f.data[i];
  ok(same, 'pixel values read back from the file (big-endian, offset by BZERO)');
}

console.log(`\n${n - fails} of ${n} observe checks passed`);
if (fails) { console.log(`${fails} FAILED`); process.exit(1); }
console.log('all observe checks passed');
