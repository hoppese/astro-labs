// Checks for the telescope link (js/scope-link/): the camera field's corners from center, size and angle; where a frame's picture goes from its
// plate solution; the marker's motion between the mount's reports; and that the link holds no telescope commands.
//   node tools/check-scope-link.mjs                       (exit code 1 if a check fails)
import fs from 'node:fs';
import './check-env.mjs';
const G = await import('../js/scope-link/geometry.js');
const { frameCorners } = await import('../js/scope.js');

let fails = 0, n = 0;
const ok = (cond, what) => { n++; console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const arcsec = (a, b) => G.angle(a, b) * 3600;
const D2R = Math.PI / 180;

console.log('== the camera field ==');
{
  const W = 0.4947, H = 0.3286;                                           // the ASI071 with the 0.7x reducer, degrees
  const up = G.fieldCorners({ raDeg: 0, decDeg: 0, wDeg: W, hDeg: H, paDeg: 0 }), [tl, tr, br, bl] = up.corners.map(G.raDec);
  ok(near(tl.raDeg, W / 2, 1e-4) && near(tl.decDeg, H / 2, 1e-4) && near(tr.raDeg, 360 - W / 2, 1e-4) && near(br.decDeg, -H / 2, 1e-4) && near(bl.raDeg, W / 2, 1e-4), 'angle 0 on the equator: north up, east (larger RA) on the left, half the width and height from the center');
  const q = G.raDec(G.fieldCorners({ raDeg: 0, decDeg: 0, wDeg: W, hDeg: H, paDeg: 90 }).top);
  ok(near(q.raDeg, H / 2, 1e-5) && near(q.decDeg, 0, 1e-9), 'angle 90: the top side is toward the east');
  let worst = 0;
  for (const [ra, dec, pa] of [[202.47, 47.2, 12], [202.47, 47.2, 192], [10.7, 41.3, 0], [56.75, -24.1, 251.3], [300, 89.2, 33]]) {
    const a = G.fieldCorners({ raDeg: ra, decDeg: dec, wDeg: W, hDeg: H, paDeg: pa }), b = frameCorners(G.vec(ra, dec), W, H, pa);
    a.corners.forEach((c, i) => { worst = Math.max(worst, arcsec(c, b.corners[i])); }); worst = Math.max(worst, arcsec(a.top, b.top));
  }
  ok(worst < 0.001, `agrees with the planetarium's own telescope frame (js/scope.js) at 5 places and angles, near the pole too: within ${worst.toExponential(1)}″`);
  const f = G.fieldCorners({ raDeg: 80, decDeg: 30, wDeg: W, hDeg: H, paDeg: 40 }), g = G.fieldCorners({ raDeg: 80, decDeg: 30, wDeg: W, hDeg: H, paDeg: 220 });
  ok(arcsec(f.corners[0], g.corners[2]) < 1e-3 && arcsec(f.corners[1], g.corners[3]) < 1e-3, 'after a pier flip (180° more) the same rectangle, corners exchanged');
  const m = G.fieldCorners({ raDeg: 80, decDeg: 30, wDeg: W, hDeg: H, paDeg: 40, mirrored: true });
  ok(arcsec(m.corners[0], f.corners[1]) < 1e-3 && arcsec(m.top, f.top) < 1e-3, 'a mirrored view: left and right exchanged, the top the same');
}

console.log('== frames on the sky ==');
{
  const s = 0.72 / 3600, cdFor = (pa) => { const p = pa * D2R; return [[-s * Math.cos(p), -s * Math.sin(p)], [s * Math.sin(p), -s * Math.cos(p)]]; };
  const fr = { width: 2472, height: 1642, display: { width: 1236, height: 821, factor: 2 }, place: { raDeg: 202.47, decDeg: 47.2, cd: cdFor(192) } };
  const c = G.pictureCorners(fr), size = [2472, 1642].map((x) => 2 * Math.atan(x * s * D2R / 2) / D2R), f = G.fieldCorners({ raDeg: 202.47, decDeg: 47.2, wDeg: size[0], hDeg: size[1], paDeg: 192 });
  ok(c.every((v, i) => arcsec(v, f.corners[i]) < 0.01), 'a solved frame fills exactly the field rectangle of its own scale and rotation, corner for corner');
  ok(arcsec(G.pixelDirection(fr.place, 2472, 1642, 1235.5, 820.5), G.vec(202.47, 47.2)) < 1e-6, 'the middle of the frame is at the solved center');
  const odd = { ...fr, width: 4944, height: 3284, display: { width: 1236, height: 821, factor: 4 } }, half = { ...fr, width: 1003, height: 607, display: { width: 334, height: 202, factor: 3 } };
  ok(near(arcsec(G.pictureCorners(odd)[0], G.pictureCorners(odd)[1]), 4944 * 0.72, 0.2), 'the width on the sky is pixels × scale (within a third of a pixel: the plane is flat, the sky is not), whatever the picture was reduced by');
  ok(near(arcsec(G.pictureCorners(half)[0], G.pictureCorners(half)[1]), 1002 * 0.72, 0.02), 'pixels left over by the reduction are left out, not stretched over');
  const T = G.pictureTransform([100, 50], [300, 90], [60, 250], 400, 200), at = (x, y) => [T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5]];
  ok(near(at(400, 0)[0], 300, 1e-9) && near(at(400, 0)[1], 90, 1e-9) && near(at(0, 200)[0], 60, 1e-9) && near(at(0, 200)[1], 250, 1e-9), 'the canvas transform puts the picture\'s corners on their screen points');
  const wcs = new URL('../../../telescope-control/server/wcs.js', import.meta.url);
  if (fs.existsSync(wcs)) {
    const W = await import(wcs.href); let worst = 0;
    for (const [ra, dec, pa, mirrored] of [[202.47, 47.2, 192, false], [10.7, 41.3, 12, true], [300, 88.9, 77, false]]) {
      const sol = { raDeg: ra, decDeg: dec, cd: W.cdFrom({ scaleArcsec: 0.72, paDeg: pa, mirrored }) };
      for (const [x, y] of [[0, 0], [2471, 0], [2471, 1641], [700, 1200]]) { const q = W.pixelToSky(sol, x, y, 2472, 1642); worst = Math.max(worst, arcsec(G.pixelDirection(sol, 2472, 1642, x, y), G.vec(q.ra, q.dec))); }
    }
    ok(worst < 1e-4, `the same pixel lands at the same place as in telescope-control's server/wcs.js (within ${worst.toExponential(1)}″)`);
  } else console.log('  (telescope-control is not beside this repository: its pixel convention was not compared)');
}

console.log('== the marker between reports ==');
{
  const a = G.vec(10, 40), b = G.vec(40, 60), t = new G.Track();
  ok(t.at(0) === null, 'nothing before the first report');
  t.add(1000, a); t.add(2000, b);
  const m = t.at(1500);
  ok(arcsec(t.at(1000), a) < 1e-6 && arcsec(t.at(2000), b) < 1e-6 && near(arcsec(m, a), arcsec(m, b), 1e-3) && near(arcsec(m, a) * 2, arcsec(a, b), 1e-3), 'on each report at its time, and half way along the shortest arc between them');
  ok(arcsec(t.at(9000), b) < 1e-9 && arcsec(t.at(0), a) < 1e-9, 'never ahead of the last report, nor before the first');
  const wrap = G.raDec(G.between(G.vec(359, 0), G.vec(1, 0), 0.5)); ok(near(wrap.raDeg % 360, 0, 1e-9) || near(wrap.raDeg, 360, 1e-9), 'across RA 0h the short way');
  t.add(12000, a);
  ok(arcsec(t.at(7000), b) < 1e-9 && arcsec(t.at(12000), a) < 1e-6, 'over a gap in the reports nothing is made up: it holds, then jumps');
  ok(t.moving(7000) && !t.moving(12000), 'moving until it has reached the last report');
  ok(t.add(12000, b) === false && arcsec(t.at(12000), a) < 1e-6, 'the same report twice counts once');
  t.add(500, b); ok(t.list.length === 1, 'the clock going back begins anew');
}

console.log('== it can only draw and report ==');
{
  const src = ['index.js', 'geometry.js'].map((f) => fs.readFileSync(new URL('../js/scope-link/' + f, import.meta.url), 'utf8')).join('\n');
  ok(!/fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(src), 'no network calls of its own (the frames\' pictures apart, which are images)');
  ok((src.match(/\/api\//g) || []).length === 1 && src.includes('/api/sky/frame.png'), 'the only server address in it is the frame picture');
  const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  ok(!/import .*scope-link/.test(main.replace(/if \(TELESCOPE_ASKED\) import\(/, '')) && /if \(TELESCOPE_ASKED\) import\('\.\/scope-link\/index\.js'\)/.test(main), 'main.js loads it only when the address asks (?telescope=1)');
}
console.log(`\n${n - fails} of ${n} telescope-link checks passed`);
if (fails) { console.log(`${fails} FAILED`); process.exit(1); }
console.log('all telescope-link checks passed');
