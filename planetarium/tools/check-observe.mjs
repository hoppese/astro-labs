// Checks for Observe, the observing simulator (js/observe/): the field and pixel scale of every camera with the reducer on and
// off (against the same hand numbers as check-scope.mjs), the camera formulas, star brightness against magnitude and exposure,
// the noise of a blank frame, saturation, binning, which way north and east lie on each side of the pier (and the FITS file's
// coordinates agreeing with the picture), slew times, and the FITS header. Stage 2: the bundled deep-sky fields (size, credits,
// photometry against published magnitudes, places and brightness against Gaia, signal to noise against exposure), the three
// reducers, debayering and white balance, halo, vignetting and dark current. Stage 3: the four kinds of frame, dust, calibration, stacking and the
// noise laws (tools/observe/frames-checks.mjs). The safety gate's own tests run on the vendored copy:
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
  // the vendored files are telescope-control's, unchanged: compared with that repository AT THE COMMIT their headers name (its
  // working copy may be ahead of the copy; read-only git, checked when that repository is beside this one)
  const here = fileURLToPath(new URL('../js/observe/vendor/', import.meta.url)), tcRoot = fileURLToPath(new URL('../../../telescope-control/', import.meta.url));
  if (fs.existsSync(tcRoot + '.git')) {
    const { execFileSync } = await import('node:child_process');
    for (const f of ['astro.js', 'safety.js']) {
      const text = fs.readFileSync(here + f, 'utf8'), commit = (text.match(/commit ([0-9a-f]{7,40})/) || [])[1];
      let theirs = null; try { theirs = execFileSync('git', ['-C', tcRoot, 'show', `${commit}:server/${f}`], { encoding: 'utf8' }); } catch (e) { /* not there */ }
      ok(theirs !== null && text.split('\n').slice(4).join('\n') === theirs, `vendor/${f} holds telescope-control's server/${f} at commit ${commit} unchanged`);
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

// ================================================================ stage 2: bundled deep-sky fields, color step, reducers, realism
const F2 = await import('../js/observe/fields.js');
const C2 = await import('../js/observe/color.js');
const DATA = fileURLToPath(new URL('../data/observe/', import.meta.url));
const readBytes = async (name) => { const b = fs.readFileSync(DATA + name); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const IDX = await F2.loadFieldIndex(async (name) => fs.readFileSync(DATA + name, 'utf8'));
const fieldOf = (id) => IDX.fields.find((f) => f.id === id);
// a test camera with big pixels: 5.5" each through the reducer, 480 x 480 (the whole 44' field), so deep it never clips, almost
// no read noise: what it counts is the light itself
const big = { ...EQ.cameraById('asi174'), w: 480, h: 480, pix: 73, fullWell: 6.5535e7, bits: 16, readNoiseMin: 0.01, readNoiseMax: 0.01 };
const fieldJob = async (id, o) => { const f = fieldOf(id), c = vec(f.ra, f.dec); return job({ cam: big, centre: c, centreEnd: c, skyMu: 99, truth: [await F2.loadTruth(f, readBytes)], ...o }); };

console.log('== three reducers: focal length, field and pixel scale (ASI071) ==');
for (const [id, f, w, h, sc] of [['none', 3910, 20.778, 13.802, 0.2522], ['edge07', 2737, 29.683, 19.716, 0.3602], ['f63', 2463.3, 32.981, 21.907, 0.4003]]) {
  const o = EQ.optics('asi071', id, 1);
  ok(near(o.focal, f, 0.5) && near(o.wDeg * 60, w, 0.003) && near(o.hDeg * 60, h, 0.003) && near(o.scale, sc, 0.0001), `${id}: ${o.focal.toFixed(0)} mm, f/${o.fRatio.toFixed(2)}, ${(o.wDeg * 60).toFixed(2)}′ × ${(o.hDeg * 60).toFixed(2)}′, ${o.scale.toFixed(4)}″/px`);
}
ok(EQ.DEFAULT_REDUCER === 'edge07' && EQ.reducerById(true).id === 'edge07' && EQ.reducerById(false).id === 'none', 'the 0.7× EdgeHD reducer is the default, and stage 1\'s saved on / off still means the same');

console.log('== the bundle: size, files, credits ==');
{
  const files = fs.readdirSync(DATA), size = files.reduce((s, f) => s + fs.statSync(DATA + f).size, 0), pngs = files.filter((f) => f.endsWith('.png'));
  ok(size < 15e6, `data/observe/ holds ${(size / 1e6).toFixed(2)} MB (limit 15)`);
  const listed = new Set(IDX.fields.flatMap((f) => [f.file, f.colorFile]));
  ok(pngs.length === listed.size && pngs.every((f) => listed.has(f)), `${IDX.fields.length} fields, ${pngs.length} pictures, all in the index and none left over`);
  const credits = fs.readFileSync(DATA + 'CREDITS.md', 'utf8'), missing = pngs.filter((f) => !credits.includes('`' + f + '`'));
  ok(missing.length === 0, `every picture is listed in CREDITS.md${missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''}`);
  ok(/public domain/.test(credits) && /CC BY/.test(credits) && /ODbL/.test(credits) && /Funding for SDSS-III/.test(credits) && /hips2fits/.test(credits), 'CREDITS.md gives the survey\'s terms, its acknowledgment and the service used');
  const worst = Math.max(...IDX.fields.flatMap((f) => Object.values(f.calibration.gaiaMinusSurvey).map(Math.abs)));
  const nebula = new Set(['m42', 'm78', 'n2264', 'ic5146', 'm35']), wp = Math.max(...IDX.fields.filter((f) => !nebula.has(f.id)).flatMap((f) => Object.values(f.calibration.gaiaMinusSurvey).map(Math.abs)));
  ok(wp < 0.03 && worst < 0.12, `the survey pictures against Gaia photometry, every band: within ${wp.toFixed(3)} mag (limit 0.03); within ${worst.toFixed(3)} (limit 0.12) where stars shine through nebulosity or dust (M 42, M 78, NGC 2264, IC 5146, M 35)`);
}

console.log('== a bundled object\'s light: counts against its published V magnitude (OpenNGC, data/dso.json) ==');
{
  // the frame's counts inside the catalog's ellipse (its long and short diameters at B = 25 mag/arcsec²), less the median level of
  // a ring outside it, against the counts of a star of that V and of a galaxy's color. Tolerance 0.25 mag: the ellipse leaves out the outermost light,
  // faint foreground stars are let in, and catalogs differ from each other by about 0.1 mag.
  const dso = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../data/dso.json', import.meta.url)), 'utf8')), col = Object.fromEntries(dso.fields.map((k, i) => [k, i]));
  for (const [id, m, why] of [['m63', 63], ['m64', 64], ['m81', 81], ['m101', 101], ['m87', 87], ['m51', 51, 'its ellipse here takes in the companion NGC 5195 too'], ['m106', 106, 'the catalog\'s V is fainter than its own B, which no galaxy is'], ['m77', 77, 'the catalog\'s B − V, 0.45, is far bluer than such a galaxy: its V is doubtful']]) {
    const row = dso.rows.find((r) => r[col.m] === m), V = row[col.vmag], a = row[col.maj] / 2, b = row[col.min] / 2, pa = row[col.pa] * D2R;
    const T = 60, j = await fieldJob(id, { exposure: T }), fr = M.makeFrame(j), sc = fr.stats.scale;
    const q = [0, 0], P = M.makeProjector(j.centre, 0, j.focal, big.pix, big.w, big.h); P(vec(row[col.ra], row[col.dec]), q);
    const ring = [], g = fr.stats.ePerAdu; let s = 0, k = 0;
    for (let y = 0; y < fr.h; y++) for (let x = 0; x < fr.w; x++) {
      const dx = (x + 0.5 - q[0]) * sc / 60, dy = (y + 0.5 - q[1]) * sc / 60;            // arcmin, right = west, down = south
      const along = -dx * Math.sin(pa) - dy * Math.cos(pa), across = -dx * Math.cos(pa) + dy * Math.sin(pa), r = Math.hypot(along / a, across / b), el = (fr.data[y * fr.w + x] - bias16) * g;
      if (r < 1) { s += el; k++; } else if (r > 1.3 && r < 1.6) ring.push(el);
    }
    ring.sort((x, y) => x - y); const total = s - k * ring[ring.length >> 1];
    const want = M.starRate(big, V, row[col.bmag] - row[col.vmag] || 0.8, j)[0] * T, dm = -2.5 * Math.log10(total / want);
    const say = `M ${m}: ${total.toExponential(3)} e⁻ in ${T} s; a V ${V} object should give ${want.toExponential(3)}: ${dm >= 0 ? '+' : ''}${dm.toFixed(2)} mag`;
    if (why) console.log(`  (not counted) ${say}: ${why}`); else ok(Math.abs(dm) < 0.25, say);
  }
}

console.log('== stars in the survey pictures against the Gaia catalog: place and brightness ==');
for (const id of ['m51', 'm13', 'm67', 'm97']) {
  const f = fieldOf(id); if (!f) { ok(false, id + ' is not bundled'); continue; }
  const fine = { ...big, w: 1700, h: 1700, pix: 13.27, fullWell: 6.5535e6 }, j = await fieldJob(id, { cam: fine, exposure: 60, seeing: 2.0 }), fr = M.makeFrame(j), sc = fr.stats.scale, g = fr.stats.ePerAdu;
  const P = M.makeProjector(j.centre, 0, j.focal, fine.pix, fine.w, fine.h), dx = [], dy = [], dm = [], q = [0, 0];
  for (const [ra, dec, G, c] of f.check) {
    if (!P(vec(ra, dec), q) || q[0] < 20 || q[1] < 20 || q[0] > fine.w - 20 || q[1] > fine.h - 20) continue;
    const X = Math.floor(q[0]), Y = Math.floor(q[1]), ring = []; let s = 0, sx = 0, sy = 0, k = 0;
    const at = (x, y) => (fr.data[y * fr.w + x] - bias16) * g;
    for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) { const r = Math.hypot(X + x + 0.5 - q[0], Y + y + 0.5 - q[1]) * sc; if (r > 8 && r < 11) ring.push(at(X + x, Y + y)); }
    ring.sort((a, b) => a - b); const bg = ring[ring.length >> 1];
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const r = Math.hypot(X + x + 0.5 - q[0], Y + y + 0.5 - q[1]) * sc; if (r > 7) continue; const e = at(X + x, Y + y) - bg; k += e; if (r < 4) { s += e; sx += e * (X + x + 0.5 - q[0]); sy += e * (Y + y + 0.5 - q[1]); } }
    dx.push(sx / s * sc); dy.push(sy / s * sc);
    dm.push(-2.5 * Math.log10(k / (M.starRate(fine, M.vFromG(G, c), M.bvFromBpRp(c), j)[0] * 60)));
  }
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  ok(dx.length >= 8 && Math.abs(med(dx)) < 0.3 && Math.abs(med(dy)) < 0.3, `${id}: ${dx.length} Gaia stars found in the frame ${med(dx) >= 0 ? '+' : ''}${med(dx).toFixed(2)}″, ${med(dy) >= 0 ? '+' : ''}${med(dy).toFixed(2)}″ from their catalog places (limit 0.3″)`);
  ok(Math.abs(med(dm)) < 0.15, `${id}: the same stars from the survey picture are ${med(dm) >= 0 ? '+' : ''}${med(dm).toFixed(2)} mag from what the simulator draws for a catalog star (limit 0.15)`);
  ok(f.stars.every((s) => s[5] <= f.starCut) && f.check.every((s) => s[2] > f.starCut), `${id}: ${f.stars.length} stars brighter than G ${f.starCut} are drawn by the simulator, the rest are in the picture (none twice)`);
}

console.log('== emission nebulae: line light lands in the right color ==');
{
  const c = EQ.cameraById('asi071'), nm = [468.6, 616.5, 748.1], W = M.bandWeights(c, nm), L = M.bandWeights(c, nm, true), sum = (w) => w.reduce((a, b) => a + b, 0);
  ok([0, 1, 2].every((ch) => near(sum(L[ch]) / sum(W[ch]), 1, 1e-9)), 'light with the same level in every band counts the same with and without the line treatment');
  ok(L[0][1] > 5 * L[1][1] && L[0][1] > 5 * L[2][1] && L[1][0] > L[0][0] && L[2][0] > L[0][0], `H-alpha goes to the red pixels (${L[0][1].toFixed(1)} against green ${L[1][1].toFixed(2)}, blue ${L[2][1].toFixed(2)}), [O III] to green and blue`);
}

console.log('== signal to noise of a faint patch grows as the square root of the exposure ==');
{
  // the ASI174 on the outer disk of M 101 under a suburban sky, exposures long enough for the sky to outweigh the read noise
  const cam = { ...EQ.cameraById('asi174'), w: 400, h: 400 }, f = fieldOf('m101') || fieldOf('m63'), t = [await F2.loadTruth(f, readBytes)], c = vec(f.ra + 0.05, f.dec + 0.03), sn = {};
  for (const T of [60, 240]) {
    const o = { cam, centre: c, centreEnd: c, skyMu: 19.5, gain: 200, exposure: T }, a = M.makeFrame(job({ ...o, truth: t, seed: 11 })), b = M.makeFrame(job({ ...o, truth: t, seed: 12 })), sky = M.makeFrame(job({ ...o, seed: 13 }));
    let s = 0, d2 = 0; const N = a.data.length; for (let i = 0; i < N; i++) { s += a.data[i] - sky.data[i]; const d = a.data[i] - b.data[i]; d2 += d * d; }
    sn[T] = (s / N) / Math.sqrt(d2 / N / 2); sn[T + 'sky'] = a.stats.skyE[0]; sn[T + 'rn'] = a.stats.readNoise;
  }
  ok(near(sn[240] / sn[60], 2, 0.1), `${f.label}: S/N per pixel ${sn[60].toFixed(3)} at 60 s, ${sn[240].toFixed(3)} at 240 s: ratio ${(sn[240] / sn[60]).toFixed(3)} (√4 = 2; sky ${sn['60sky'].toFixed(0)} e⁻, read noise ${sn['60rn'].toFixed(1)} e⁻)`);
}

console.log('== debayer and white balance ==');
{
  // a color picture that changes in straight lines, seen through each Bayer pattern, comes back exactly (inside the edges)
  const w = 40, h = 30, val = [(x, y) => 1000 + 20 * x + 10 * y, (x, y) => 3000 - 12 * x + 8 * y, (x, y) => 500 + 6 * x - 4 * y];
  for (const pat of ['RGGB', 'BGGR', 'GRBG', 'GBRG']) {
    const d = new Uint16Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = val[M.bayerChannel(pat, x, y)](x, y);
    const c = C2.demosaic(d, w, h, pat); let worst = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) [c.r, c.g, c.b].forEach((ch, k) => { worst = Math.max(worst, Math.abs(ch[y * w + x] - val[k](x, y))); });
    ok(worst < 1e-3, `${pat}: a smooth color picture is recovered from its mosaic (largest error ${worst.toExponential(1)})`);
  }
  const raw = M.makeFrame(job({ cam: { ...color, w: 400, h: 300 }, gain: 90, skyMu: 19.5, exposure: 120 })), m0 = C2.channelMedians(raw.data, raw.w, raw.h, 'RGGB'), g = C2.backgroundGains(raw.data, raw.w, raw.h, 'RGGB', 512);
  const after = m0.map((v, k) => C2.balance(v, g[k], 512));
  ok(m0[1] - 512 > (m0[0] - 512) * 1.02 && m0[1] - 512 > (m0[2] - 512) * 1.02, `an empty sky frame before balancing is greenish: medians ${m0.join(', ')}`);
  ok(after.every((v) => Math.abs(v - m0[1]) < 1) && g[1] === 1, `"Balance on the background": red × ${g[0].toFixed(2)}, blue × ${g[2].toFixed(2)}, medians now ${after.map((v) => v.toFixed(0)).join(', ')}`);
  ok(C2.balance(512, 3, 512) === 512 && C2.balance(65000, 3, 512) === 65535, 'a gain leaves the camera\'s offset where it is and stops at the top value');
}

console.log('== the viewer\'s quick picture (picture.js) against debayering every pixel and shrinking ==');
{
  const P = await import('../js/observe/picture.js');
  for (const [pat, w, h] of [['RGGB', 200, 150], ['BGGR', 200, 150], ['GRBG', 201, 151], ['GBRG', 201, 151]]) {
    const f = M.makeFrame(job({ cam: { ...color, w: 200, h: 150 }, gain: 90, skyMu: 19.5, exposure: 60, stars: one(9) })), d = new Uint16Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = f.data[Math.min(y, 149) * 200 + Math.min(x, 199)];
    const F = { data: d, w, h, bayer: pat }, full = C2.demosaic(d, w, h, pat), ch = [full.r, full.g, full.b], cells = P.cellsOf(d, w, h, pat); let e1 = 0;
    const line = new Uint16Array(3 * w); for (let y = 0; y < h; y++) { P.demosaicRow(d, w, h, pat, y, 0, w, line); for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) e1 = Math.max(e1, Math.abs(line[3 * x + c] - ch[c][y * w + x])); }
    ok(e1 <= 0.5, `${pat} ${w} × ${h}: a row debayered quickly is demosaicAt's, to the nearest whole number (largest difference ${e1.toFixed(2)})`);
    // shrunk 10 times: the mean of the debayered pixels of each block (blocks away from the edges and the star)
    const z = 0.1, v = P.shrink(F, cells, { cx: 100, cy: 75, z }, 20, 15), sky = []; let q = 0;
    for (let j = 1; j < 14; j++) for (let i = 1; i < 19; i++) { if (Math.hypot(i - 9.5, j - 7) < 4) continue; for (let c = 0; c < 3; c++) { let s = 0; for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) s += ch[c][(10 * j + y) * w + 10 * i + x]; const e = v.px[3 * (j * 20 + i) + c] - s / 100; sky.push(e); q += e * e; } }
    const noise = Math.sqrt(meanVar(Float64Array.from({ length: 1500 }, (_, k) => ch[1][15 * w + 10 + (k % 180) + w * Math.floor(k / 180)]))[1]), rms = Math.sqrt(q / sky.length), mean = sky.reduce((a, b) => a + b) / sky.length;
    ok(rms < noise / 8 && Math.abs(mean) < noise / 40, `${pat}: shrunk 10 times, it is debayer-then-shrink: mean difference ${mean.toFixed(2)}, rms ${rms.toFixed(2)} (one pixel's noise ${noise.toFixed(0)})`);
  }
  const f = M.makeFrame(job({ cam: { ...color, w: 200, h: 150 }, gain: 90, skyMu: 19.5, exposure: 60 })), F = { ...f, bayer: 'RGGB' }, raw = P.shrink(F, null, { cx: 100, cy: 75, z: 3 }, 90, 60);
  let same = true; for (let j = 0; j < 60; j++) for (let i = 0; i < 90; i++) same = same && raw.px[j * 90 + i] === f.data[Math.floor(65 + (j + 0.5) / 3) * 200 + Math.floor(85 + (i + 0.5) / 3)];
  ok(same && raw.nc === 1, 'raw, zoomed in 3 times: every screen pixel is one camera pixel\'s own number (the checkerboard)');
  const lut = Uint8Array.from({ length: 65536 }, (_, k) => k >> 8), t = P.balancedTable(lut, 1.7, 512), cc = P.cellCounts(P.cellsOf(f.data, 200, 150, 'RGGB')), b = P.balanceCounts(cc[0], 1.7, 512);
  ok([0, 512, 900, 20000, 65535].every((k) => t[k] === lut[Math.round(C2.balance(k, 1.7, 512))]) && b.reduce((x, y) => x + y) === 7500 && b[Math.round(C2.balance(f.data[0], 1.7, 512))] > 0, 'white balance folded into the table and the histogram: same values, no pixel lost');
  // files: strips give the same picture as one pixel at a time
  const id = [0, 1, 2].map(() => lut), out = new Uint32Array(200 * 150), px = [0, 0, 0]; P.renderRows(F, true, id, [0, 0, 200, 150], out); let bad = 0;
  for (let y = 0; y < 150; y++) for (let x = 0; x < 200; x++) { C2.demosaicAt(f.data, 200, 150, 'RGGB', x, y, px); const o = out[y * 200 + x]; for (let c = 0; c < 3; c++) if (((o >>> (8 * c)) & 255) !== lut[Math.floor(px[c] + 0.5)]) bad++; }
  ok(bad === 0, 'a saved picture is every camera pixel debayered, balanced and stretched');
}

console.log('== realism: halo, vignetting, dark current, hot pixels ==');
{
  const cam = { ...EQ.cameraById('asi174'), w: 900, h: 900, fullWell: 6.5535e7, bits: 16, readNoiseMin: 0.01, readNoiseMax: 0.01 }, o = { cam, stars: one(4), exposure: 1 };
  const w = M.makeFrame(job(o)); M.REALISM.halo = false; const n0 = M.makeFrame(job(o)); M.REALISM.halo = true;
  const ew = electrons(w, cam, 0), en = electrons(n0, cam, 0);
  ok(ew / en < 1 && ew / en > 0.985, `the halo moves light, it does not add any: ${(100 * ew / en).toFixed(1)} % of the star's light is still on this chip`);
  const flat = { ...cam, w: 4944, h: 200, pix: 4.78, fullWell: 6.5535e5 }, fj = { cam: flat, skyMu: 16, exposure: 200, vignetteCorner: 0.85 }, v = M.makeFrame(job(fj)), mean = (x0) => { let s = 0, k = 0; for (let y = 0; y < 200; y++) for (let x = x0; x < x0 + 40; x++) { s += v.data[y * v.w + x] - bias16; k++; } return s / k; };
  const want = M.vignette((4924 - 2472) * 0.00478, 0.85), got = mean(4904) / mean(2452);
  ok(near(got, want, 0.01), `vignetting: the sky at the ASI071's edge is ${(100 * got).toFixed(1)} % of the middle (formula ${(100 * want).toFixed(1)} %)`);
  const c = EQ.cameraById('asi071');
  ok(near(M.darkRate(c, 0, EQ.DARK) / M.darkRate(c, -EQ.DARK.doublingC, EQ.DARK), 2, 1e-9), `dark current doubles every ${EQ.DARK.doublingC} °C: ${M.darkRate(c, 25, EQ.DARK).toFixed(2)} e⁻/s at 25 °C, ${M.darkRate(c, -10, EQ.DARK).toFixed(4)} at −10 °C`);
  const dcam = { ...EQ.cameraById('asi174'), w: 400, h: 400 }, dk = (T, tempC) => M.makeFrame(job({ cam: dcam, exposure: T, tempC, dark: EQ.DARK, gain: 200 })), md = (f) => { const a = Uint16Array.from(f.data).sort(); return a[a.length >> 1]; };
  const d1 = dk(100, 25), d3 = dk(300, 25), rate = M.darkRate(dcam, 25, EQ.DARK), e3 = (md(d3) - bias16) * d3.stats.ePerAdu / 16, e1 = (md(d1) - bias16) * d1.stats.ePerAdu / 16;
  ok(near(e1, 100 * rate, 4) && near(e3, 300 * rate, 8), `a dark frame at 25 °C: median ${e1.toFixed(0)} e⁻ in 100 s, ${e3.toFixed(0)} e⁻ in 300 s (rate ${rate.toFixed(2)} e⁻/s)`);
  const hot = (f) => { const m = md(f); return f.data.reduce((s, x) => s + (x > m + 1500 ? 1 : 0), 0); };
  ok(hot(d3) >= hot(d1) && hot(d3) > 3 && hot(d3) < 160000 * EQ.DARK.hotFraction * 3, `hot pixels: ${hot(d1)} stand out at 100 s, ${hot(d3)} at 300 s, of 160,000`);
}

console.log('== planets and the Moon: size, light, orientation, moons, saturation, never the Sun ==');
{
  await import('./check-env.mjs');
  const BD = await import('../js/observe/bodies.js'), DC = await import('../js/observe/discs.js'), OR = await import('../js/orient.js'), { state } = await import('../js/state.js'), SF = await import('../js/observe/vendor/safety.js');
  Object.assign(state.loc, { lat: 39.8244, lon: -84.9142, elev: 300 });
  const T1 = Date.parse('2026-12-22T01:00:00Z'), JUP = Date.parse('2026-12-22T08:00:00Z'), un = (a) => { const r = Math.hypot(...a); return a.map((x) => x / r); }, dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // a frame centred on a body: a perfect mono camera (no read noise, a huge full well) unless told otherwise
  const big = { ...EQ.cameraById('asi174'), w: 400, h: 400, fullWell: 6.5535e8, bits: 16, readNoiseMin: 0.01, readNoiseMax: 0.01 };
  const shoot = (id, t, o = {}) => {
    const { frame, bodies } = BD.bodiesAt(t), b = bodies.byId[id], c = un(b.u.map((x, i) => x - frame.beta[i])), cam = { ...(o.cam || big) }, focal = o.focal || EQ.focalLength('none'), pa = o.pa || 0, T = o.exposure || 0.1;
    const rad = Math.hypot(cam.w, cam.h) / 2 * cam.pix / 1000 / focal, g = BD.gatherBodies(c, rad, pa, t, t + T * 1000), scale = cam.pix / 1000 / focal * 206264.8;
    if (o.only) g.points.n = 0;
    // the perfect camera's full well: about eight times the mean light of the disc, so that its 65,536 steps are fine enough
    if (cam.readNoiseMin === 0.01) { const d = g.discs.find((x) => x.id === id), k = focal / (cam.pix / 1000); cam.fullWell = Math.max(65535, 8 * T * M.planetRate(cam, d.mag, d.refl, { tel: EQ.TELESCOPE, airmass: 1 })[0] / (Math.PI * (d.angR * k) ** 2)); }
    const f = M.makeFrame(job({ cam, focal, reducerT: 1, exposure: T, pa, centre: c, centreEnd: c, bodies: g.discs, points: g.points, seeing: 0.5, ...(o.job || {}) }));
    return { b, bodies, frame, g, f, scale, c, cam, d: g.discs.find((x) => x.id === id) };
  };
  for (const [id, t] of [['Saturn', T1], ['Jupiter', JUP], ['Mars', JUP], ['Venus', JUP]]) {
    // width along the equator: the pole turned to the top of the frame; the chord across the middle, where the light passes 4 % of the peak
    const p0 = shoot(id, t).b.pole, s0 = shoot(id, t), cb = M.cameraBasis(s0.c, 0), pole = p0 || OR.bodyAxes(id, s0.b.ttSeen).z, pa = Math.atan2(dt(pole, cb.east), dt(pole, cb.north)) / D2R;
    const s = shoot(id, t, { pa, only: true, focal: 8000 }), { w, h, data } = s.f, want = 2 * s.b.angRadius * 3600, k = 206264.8 * s.cam.pix / 1000 / 8000;
    if (id === 'Saturn') { let y0 = h, y1 = 0; const col = w / 2, top = data.reduce((a, x) => Math.max(a, x), 0); for (let y = 0; y < h; y++) if (data[y * w + col] - bias16 > 0.04 * top) { y0 = Math.min(y0, y); y1 = y; } const got = (y1 - y0 + 1) * k, tilt = s.b.subEarthLat * D2R, polar = want * Math.hypot(54364 / 60268 * Math.cos(tilt), Math.sin(tilt)); ok(near(got, polar, 0.05 * want), `Saturn's globe, pole to pole: ${got.toFixed(1)}″ in the frame, ${polar.toFixed(1)}″ from the ephemeris (equator ${want.toFixed(1)}″)`); continue; }
    let x0 = w, x1 = 0; const top = data.reduce((a, x) => Math.max(a, x), 0) - bias16;
    for (let x = 0; x < w; x++) { let v = 0; for (let y = 0; y < h; y++) v = Math.max(v, data[y * w + x] - bias16); if (v > 0.04 * top) { x0 = Math.min(x0, x); x1 = x; } }
    const got = (x1 - x0 + 1) * k;
    // the unlit side of a body with a phase is dark: its width is that of the lit part
    const lit = id === 'Jupiter' ? want : null;
    if (lit) ok(near(got, lit, 0.03 * lit), `${id}'s equator: ${got.toFixed(1)}″ in the frame, ${want.toFixed(1)}″ from the ephemeris (${(want / 0.3602).toFixed(0)} px on the ASI071 at f/7.7)`);
    else ok(got < want * 1.1 && got > want * (s.b.phaseFrac * 0.75), `${id}, ${(100 * s.b.phaseFrac).toFixed(0)} % lit: ${got.toFixed(1)}″ of its ${want.toFixed(1)}″ shows light`);
  }
  for (const [id, t] of [['Jupiter', JUP], ['Saturn', T1], ['Mars', JUP], ['Uranus', T1]]) {
    const s = shoot(id, t, { only: true, job: { seeing: 2 } }), got = electrons(s.f, s.cam, 0), want = M.planetRate(s.cam, s.b.mag, BD.DISCS[id].refl, { tel: EQ.TELESCOPE, airmass: 1 })[0] * 0.1;
    ok(got / want > 0.97 && got / want < 1.01, `${id}: the disc adds up to ${got.toExponential(3)} e⁻, its magnitude ${s.b.mag.toFixed(2)} predicts ${want.toExponential(3)} (${(100 * got / want).toFixed(1)} %; the rest of the halo is off this small chip)`);
  }
  {
    // hand numbers: V 0 gives 1.0e8 photons /s/m²/nm; 0.0893 m² x 0.80 optics; the color ASI071's green pixels: 0.55 x 40 nm x 2.507 = 55 nm
    const c = EQ.cameraById('asi071'), s = shoot('Saturn', T1), hand = 1e8 * 10 ** (-0.4 * (s.b.mag + 0.2)) * 0.0893 * 0.80 * 55, got = M.planetRate(c, s.b.mag, BD.DISCS.Saturn.refl, { tel: EQ.TELESCOPE, airmass: 1 })[1];
    ok(near(got / hand, 1, 0.1), `Saturn's green light by hand ${hand.toExponential(2)} e⁻/s, by the model ${got.toExponential(2)}`);
    const cam = { ...c, w: 400, h: 400 }, peak = (id, t, T) => { const f = shoot(id, t, { cam, focal: 2737, exposure: T, job: { gain: 90, seeing: 3, reducerT: 0.95 } }).f; return { max: f.data.reduce((a, x) => Math.max(a, x), 0), sat: f.stats.saturatedPixels, n: f.data.reduce((a, x) => a + (x >= 65532 ? 1 : 0), 0) }; };
    // by hand: that light over the globe and rings, about 265 square arcsec of even brightness, 0.130 square arcsec a pixel (reducer, f/7.7)
    const row = (id, t, area) => { const { b } = shoot(id, t), rate = M.planetRate(c, b.mag, BD.DISCS[id].refl, { tel: EQ.TELESCOPE, reducerT: 0.95, airmass: 1 })[1], mean = rate / area(b) * 0.1297, full = M.ePerAdu(c, 90) * 16383; return full / mean; };
    const disc = (b) => Math.PI * (b.angRadius * 3600) ** 2 * b.polarKm / b.radiusKm, tS = row('Saturn', T1, (b) => disc(b) * 1.15), tJ = row('Jupiter', JUP, disc);
    const a = peak('Saturn', T1, tS / 3), b = peak('Saturn', T1, tS * 1.5), j = peak('Jupiter', JUP, tJ / 3), j2 = peak('Jupiter', JUP, tJ * 1.5), ten = peak('Saturn', T1, 10);
    ok(tS < 0.5 && tJ < 0.1 && a.n === 0 && b.n > 500 && j.n === 0 && j2.n > 3000, `saturation at gain 90, f/7.7: the mean disc fills the ADC in ${tS.toFixed(2)} s (Saturn) and ${tJ.toFixed(3)} s (Jupiter); at a third of that no pixel is full, at 1.5 times ${b.n} and ${j2.n} are`);
    ok(ten.max === 65532 && ten.n > 2500 && ten.n < 12000, `Saturn, 10 s: a blob of ${ten.n} full pixels, clipped, nothing spilled down the columns`);
    const jm = shoot('Jupiter', JUP).bodies.byId.Ganymede, moonPeak = M.starRate(c, jm.mag, 0.83, { tel: EQ.TELESCOPE, reducerT: 0.95, airmass: 1 })[1] / (1.13 * (3.02 / 0.36) ** 2), discMean = M.ePerAdu(c, 90) * 16383 / tJ;
    ok(moonPeak < discMean / 3, `Jupiter's moons are fainter on the sensor than its disc: Ganymede's peak ${moonPeak.toExponential(1)} e⁻/s a pixel, the disc ${discMean.toExponential(1)}`);
  }
  {
    const tilt = (iso) => BD.bodiesAt(Date.parse(iso)).bodies.byId.Saturn.subEarthLat;
    ok(near(tilt('2017-06-15T04:00:00Z'), 26.6, 0.5) && tilt('2026-12-22T01:00:00Z') < -3, `ring tilt: ${tilt('2017-06-15T04:00:00Z').toFixed(1)}° in June 2017 (north face, 26.6° published), ${tilt('2026-12-22T01:00:00Z').toFixed(1)}° in December 2026 (south face)`);
    // north face toward us: the near half of the rings crosses the globe south of its middle
    const s = shoot('Saturn', Date.parse('2017-06-15T04:00:00Z')), up = s.b.pole, V = un(s.c), nUp = un(up.map((x, i) => x - dt(up, V) * V[i])), right = [nUp[1] * -V[2] + nUp[2] * V[1], nUp[2] * -V[0] + nUp[0] * V[2], nUp[0] * -V[1] + nUp[1] * V[0]];
    const pr = DC.painter(s.d, right, nUp), pg = DC.painter({ ...s.d, rings: false }, right, nUp), o = [0, 0, 0], q = [0, 0, 0], diff = (y) => { pr(0, y, 0.01, o); pg(0, y, 0.01, q); return Math.abs(o[1] - q[1]) / Math.max(q[1], 0.01); };
    ok(diff(-0.76) > 0.1 && diff(0.6) < 0.02 && diff(0) < 0.02, `June 2017: the rings pass in front of the globe on its south side only (change ${(100 * diff(-0.76)).toFixed(0)} % south, ${(100 * diff(0.6)).toFixed(0)} % north)`);
    // the long axis of the rings in frames at three camera angles is square to Saturn's pole on the sky
    for (const pa of [0, 35, 215]) {
      const f = shoot('Saturn', T1, { pa, only: true }), { w, h, data } = f.f; let a = 0, b = 0, c = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = data[y * w + x] - bias16; if (v < 200) continue; const X = x + 0.5 - w / 2, Y = h / 2 - y - 0.5; a += v * X * X; b += v * X * Y; c += v * Y * Y; }
      const cb = M.cameraBasis(f.c, pa), P = Math.atan2(dt(f.b.pole, cb.up), dt(f.b.pole, cb.right)) / D2R, major = 0.5 * Math.atan2(2 * b, a - c) / D2R, off = (((major - P) % 180) + 180) % 180;
      ok(near(off, 90, 1.5), `rings square to the pole at camera angle ${pa}° (${off.toFixed(1)}°)`);
    }
  }
  {
    // the lit side: the light's middle lies toward the Sun
    for (const [id, t] of [['Venus', JUP], ['Mars', JUP]]) {
      const s = shoot(id, t, { only: true }), { w, h, data } = s.f; let sx = 0, sy = 0, m = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = data[y * w + x] - bias16; if (v < 200) continue; m += v; sx += v * (x + 0.5 - w / 2); sy += v * (h / 2 - y - 0.5); }
      const cb = M.cameraBasis(s.c, 0), S = un(s.b.toSun), want = Math.atan2(dt(S, cb.up), dt(S, cb.right)), got = Math.atan2(sy, sx), d = Math.abs(((got - want) / D2R + 540) % 360 - 180);
      ok(d < 12, `${id}: the lit side faces the Sun (within ${d.toFixed(1)}°)`);
    }
    const mo = BD.bodiesAt(T1), sun = mo.bodies.byId.Sun, moon = mo.bodies.byId.Moon, m = shoot('Moon', T1, { cam: { ...big, w: 300, h: 300, pix: 60 } });
    const { w, h, data } = m.f; let sx = 0, sy = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = data[y * w + x] - bias16; sx += v * (x + 0.5 - w / 2); sy += v * (h / 2 - y - 0.5); }
    const cb = M.cameraBasis(m.c, 0), S = un(m.b.toSun), d = Math.abs(((Math.atan2(sy, sx) - Math.atan2(dt(S, cb.up), dt(S, cb.right))) / D2R + 540) % 360 - 180);
    ok(d < 15 && near(m.f.stats.discs[0].r * 2 * m.scale / 60, 2 * moon.angRadius * 60, 0.05), `the Moon: ${(m.f.stats.discs[0].r * 2 * m.scale / 60).toFixed(1)}′ across (it overfills the ASI071's ${(EQ.optics('asi071', 'edge07').hDeg * 60).toFixed(1)}′), its bright side toward the Sun (within ${d.toFixed(1)}°)`);
    // never the Sun
    const near0 = BD.gatherBodies(un(sun.u), 0.5, 0, JUP, JUP + 1000), forced = M.makeFrame(job({ exposure: 1, bodies: [{ ...m.d, id: 'Sun', vec0: centre, vec1: centre }] })), blank = M.makeFrame(job({ exposure: 1 }));
    ok(!near0.discs.some((x) => x.id === 'Sun') && !('Sun' in near0.seen) && Buffer.compare(Buffer.from(forced.data.buffer), Buffer.from(blank.data.buffer)) === 0, 'the Sun is never in the list, and a job that names it draws nothing');
    const star = un(m.c.map((x, i) => x + 0.001 * cb.up[i])), hid = (bodies) => M.makeFrame(job({ exposure: 1, centre: m.c, centreEnd: m.c, focal: 3910, cam: { ...big, w: 1000, h: 1000, pix: 10 }, stars: one(3, 0.6, star), bodies })).stats.starsDrawn;
    ok(hid([]) === 1 && hid(m.g.discs) === 0, 'a star behind the Moon is not in the picture');
  }
  {
    // Jupiter's moons: their light in the frame against the planetarium's own places, and which are hidden at an instant
    const cam = { ...big, w: 1500, h: 1500, pix: 10 }, s = shoot('Jupiter', JUP, { cam, exposure: 0.5 }), cb = M.cameraBasis(s.c, 0), { w, h, data } = s.f; let worst = 0, n2 = 0;
    const list = ['Io', 'Europa', 'Ganymede', 'Callisto'].map((id) => s.bodies.byId[id]);
    for (const m of list) {
      if (m.occulted || m.transit || m.eclipsed) continue;
      const off = m.u.map((x, i) => x - s.b.u[i]), X = w / 2 + dt(off, cb.right) * 206264.8 / s.scale, Y = h / 2 - dt(off, cb.up) * 206264.8 / s.scale; if (X < 12 || Y < 12 || X > w - 12 || Y > h - 12) continue;
      let sx = 0, sy = 0, t = 0; const base = data[Math.round(Y) * w + Math.round(X) + 11]; for (let y = Math.round(Y) - 5; y <= Math.round(Y) + 5; y++) for (let x = Math.round(X) - 5; x <= Math.round(X) + 5; x++) { const v = Math.max(0, data[y * w + x] - base); sx += v * (x + 0.5); sy += v * (y + 0.5); t += v; }
      worst = Math.max(worst, Math.hypot(sx / t - X, sy / t - Y) * s.scale); n2++;
    }
    ok(n2 >= 3 && worst < 0.3, `Jupiter's moons: ${n2} measured in the frame, within ${worst.toFixed(2)}″ of the planetarium's places`);
    let occ = 0, tra = 0, bad = 0;
    for (let t = JUP; t < JUP + 6 * 86400e3; t += 1800e3) {
      const { frame, bodies } = BD.bodiesAt(t), j = bodies.byId.Jupiter, c = un(j.u.map((x, i) => x - frame.beta[i])), g = BD.gatherBodies(c, 0.006, 0, t, t), jd = g.discs.find((x) => x.id === 'Jupiter'), io = bodies.byId.Io, at = (() => { for (let i = 0; i < g.points.n; i++) { const v = g.points.vec0.slice(3 * i, 3 * i + 3), u = un(io.u.map((x, q) => x - frame.beta[q])); if (Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]) < 1e-9) return true; } return false; })();
      if (io.behind && io.occFrac === 0) { occ++; if (at) bad++; } else if (io.transit) { tra++; if (at || !jd.front.some((x) => x.id === 'Io')) bad++; } else if (!io.eclipsed && !(io.behind && io.occFrac < 1) && !at) bad++;
    }
    ok(occ > 3 && tra > 3 && bad === 0, `Io over six days: hidden behind Jupiter ${occ} times, in front of it ${tra} times of 288, each drawn so`);
  }
  {
    const r = SF.evaluate({ type: 'camera.expose', duration: 0.001, gain: 90, bin: 1 }, { config: loadConfig({}), now: T1, devices: { camera: { gainMin: 0, gainMax: 300, maxBin: 4, exposing: false } } });
    ok(r.allowed, 'an exposure of 0.001 s is accepted');
    // with tracking off: the same light along a trail
    const still = shoot('Jupiter', JUP, { only: true, focal: 3910, job: { seeing: 3 } }), end = un(still.c.map((x, i) => x + 40 / 206265 * M.cameraBasis(still.c, 0).right[i])), trail = shoot('Jupiter', JUP, { only: true, focal: 3910, job: { seeing: 3, centreEnd: end } }), r2 = electrons(trail.f, trail.cam, 0) / electrons(still.f, still.cam, 0);
    ok(near(r2, 1, 0.02) && trail.f.data.reduce((a, x) => Math.max(a, x), 0) < still.f.data.reduce((a, x) => Math.max(a, x), 0), `tracking off: Jupiter's trail holds the same light (${(100 * r2).toFixed(1)} %), spread out`);
    const g4 = DC.GAUSS4, mof = (x) => (M.MODEL.MOFFAT_BETA - 1) / Math.PI * (1 + x * x) ** -M.MODEL.MOFFAT_BETA, gs = (x) => g4.reduce((a, [q, sg]) => a + q * Math.exp(-x * x / 2 / sg / sg) / (2 * Math.PI * sg * sg), 0); let e = 0; for (let x = 0; x <= 3; x += 0.05) e = Math.max(e, Math.abs(gs(x) / mof(x) - 1));
    ok(e < 0.04 && near(g4.reduce((a, x) => a + x[0], 0), 1, 1e-4), `the discs' blur is the stars' Moffat profile within ${(100 * e).toFixed(1)} %`);
  }
}

// ---- bias, dark, flat and light frames; calibration; stacking
await (await import('./observe/frames-checks.mjs')).checkFrames(ok, near);

// ---- planning a job, its time budget, carrying it out; the mosaic preview
await (await import('./observe/plan-checks.mjs')).checkPlan(ok, near);

// ---- a night left to itself: forecast, weather, failures and their causes, sites and telescopes
await (await import('./observe/night-checks.mjs')).checkNight(ok, near);

// ---- the view follows the telescope, and lets go
{
  await import('./check-env.mjs');
  const nav = await import('../js/nav.js'), cm = await import('../js/camera.js'), { getFrame } = await import('../js/skyframe.js'), { state } = await import('../js/state.js'), { createFollow } = await import('../js/observe/follow.js');
  const { azAltToHor } = await import('../js/astro.js');
  const scope = azAltToHor(120, 50), sep = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180 / Math.PI;
  let told = 0; const f = createFollow({ step: (now, frame) => { cm.update(frame); cm.lookAtHor(scope); return false; }, onChange: () => told++ });
  const tick = (k = 3) => { for (let i = 0; i < k; i++) nav.stepNav(performance.now(), getFrame()); cm.update(getFrame()); return sep(cm.centerHor(), scope); };
  f.start(); ok(f.active() && tick() < 1e-4, 'View follows: the telescope is in the middle of the view');
  nav.releaseDriver('drag'); cm.cam.lon += 30; ok(!f.active() && !f.wanted && nav.driven() === null && tick(20) > 10 && told === 2, 'a drag lets go, the view does not snap back, and the button is told');
  f.start(); ok(f.active() && tick() < 1e-4, 'one press follows again');
  const there = azAltToHor(300, 30); nav.flyTo(there, { dur: 1 }); await new Promise((r) => setTimeout(r, 5)); tick(5); ok(!f.active() && sep(cm.centerHor(), there) < 0.01, 'going to something else (a search) lets go and arrives there');
  f.start(); state.tracking = false; f.stop(); ok(!f.active() && nav.driven() === null, 'the button switches it off');
}

console.log(`\n${n - fails} of ${n} observe checks passed`);
if (fails) { console.log(`${fails} FAILED`); process.exit(1); }
console.log('all observe checks passed');
