// Section of tools/check.mjs: the places of js/frontier.js (black holes, gravitational waves): found by name, in the right
// constellation, and the altitudes quoted in the activities' notes. A failure throws.
export async function checkFrontier({ line }) {
  const need = (ok, t) => { if (!ok) throw new Error('frontier: ' + t); };
  const F = await import('../js/frontier.js'), X = await import('../js/search.js'), C = await import('../js/catalog.js');
  const { toSph, angleBetween, sph, RAD } = await import('../js/astro.js'), { makeFrame } = await import('../js/skyframe.js'), O = await import('../js/objects.js');
  await C.loadAllTiers(); await F.frontierReady; X.dropIndex();
  const A = globalThis.Astronomy, out = [];
  const at = (q) => { const r = X.search(q, 1)[0]; need(r && r.ref, q + ' not found'); return r.ref; };
  for (const [q, id] of [['Sagittarius A*', 'SgrA'], ['Sgr A*', 'SgrA'], ['galactic center', 'SgrA'], ['S0-2', 'SgrA'], ['GW170817', 'GW170817'], ['AT 2017gfo', 'GW170817'], ['GW150914', 'GW150914'], ['GRB 170817A', 'GW170817area'], ['CMB dipole', 'CMBdipole']]) need(at(q).id === id, `"${q}" finds ${JSON.stringify(at(q))}`);
  for (const q of ['Cygnus X-1', 'Cyg X-1', 'V1357 Cygni']) { const r = at(q); need(r.kind === 'star' && C.starRecord(r.k, r.i).hip === 98298, q); }
  need(X.search('M 31', 1)[0].ref.kind === 'dso' && X.search('Sagittarius', 1)[0].ref.kind === 'con' && X.search('Cygnus', 1)[0].ref.kind === 'con', 'the constellations still come first');
  const con = { SgrA: 'Sagittarius', GW170817: 'Hydra' };
  for (const o of F.FRONTIER) {
    need(o.vec && Math.abs(Math.hypot(...o.vec) - 1) < 1e-9 && O.refName({ kind: 'fr', id: o.id }) === o.name, o.id);
    const s = toSph(o.vec), c = A.Constellation(s.lon / 15, s.lat).name;
    if (con[o.id]) need(c === con[o.id], `${o.id} in ${c}`);
    out.push(`${o.name} ${s.lon.toFixed(3)} ${s.lat.toFixed(3)} (${c})`);
  }
  const gw = F.frontierById.GW150914, sq = gw.cells.length * gw.cell ** 2;
  need(sq > 580 && sq < 660, 'band ' + sq); need(gw.cells.every((v) => toSph(v).lat < 20), 'band in the south');
  // 17 August 2017: the two regions, each worked out alone, both hold the place of the flash; the smaller is inside the larger
  { const a = F.frontierById.GW170817area, near = (cs, v, d) => cs.some((c) => angleBetween(c, v) < d), a1 = a.cells.length * a.cell ** 2, a2 = a.cells2.length * a.cell2 ** 2;
    need(a1 > 30 && a1 < 37 && a2 > 2900 && a2 < 3200, `regions ${a1} ${a2}`); need(near(a.cells, a.vec, a.cell) && near(a.cells2, a.vec, a.cell2), 'the flash is in both');
    out.push(`17 August 2017: waves ${a1.toFixed(0)} sq deg, gamma rays ${a2.toFixed(0)}; ${(100 * a.cells.filter((v) => near(a.cells2, v, a.cell2)).length / a.cells.length).toFixed(0)}% of the first lies in the second`);
    // the dipole: the direction agrees with galactic l 264.021, b 48.253
    const d = F.frontierById.CMBdipole.vec, g = A.RotateVector(A.Rotation_EQJ_GAL(), new A.Vector(d[0], d[1], d[2], A.MakeTime(new Date())));
    need(Math.abs(((Math.atan2(g.y, g.x) * RAD + 360) % 360) - 264.021) < 0.01 && Math.abs(Math.asin(g.z) * RAD - 48.253) < 0.01, 'dipole direction'); }
  // GW150914's ring: 10.01 ms between the sites; one delay is one ring, and the published band is a piece of one
  { const d = gw.cells.map((v) => F.LIGHT_MS * (v[0] * F.baseline[0] + v[1] * F.baseline[1] + v[2] * F.baseline[2])).sort((x, y) => x - y);
    need(Math.abs(F.LIGHT_MS - 10.013) < 0.002 && d[d.length - 1] - d[0] < 1.6 && d[0] > 0, 'ring');
    need(F.ringCircle(3).every((v) => Math.abs(angleBetween(v, F.baseline) - Math.acos(3 / F.LIGHT_MS) * RAD) < 1e-6) && F.ringCircle(10.5) === null, 'circle');
    F.setRing(12); need(F.ring.ms === null, 'too long'); const s = toSph(F.baseline);
    out.push(`GW150914: light takes ${F.LIGHT_MS.toFixed(2)} ms between the sites; from Hanford toward Livingston was ${s.lon.toFixed(1)} ${s.lat.toFixed(1)}; the delays inside the published band differ by at most ${(d[d.length - 1] - d[0]).toFixed(1)} ms`); }
  const loc = { lat: 39.829, lon: -84.89, elev: 290 }, alt = (v, t) => Math.asin(makeFrame(t, loc).starHor(v)[2]) * RAD;
  const cyg = X.search('HIP 98298', 1)[0].ref, cv = C.starRecord(cyg.k, cyg.i).vec;
  need(angleBetween(cv, sph(299.5903, 35.2016)) < 0.01, 'Cygnus X-1');
  for (const [name, v] of [['Sgr A*', F.frontierById.SgrA.vec], ['GW170817', F.frontierById.GW170817.vec], ['GW150914 best', gw.vec], ['Cygnus X-1', cv]]) {
    let best = -90; for (let h = 0; h < 24; h += 0.1) best = Math.max(best, alt(v, Date.UTC(2027, 3, 1, h)));
    const ev = []; for (const [m, d] of [[0, 20], [1, 15], [2, 15], [3, 15], [4, 5], [8, 1], [9, 15], [10, 15]]) { const dst = (m > 2 || (m === 2 && d >= 14)) && !(m === 10 && d > 7); ev.push(`${m + 1}/${d} 9pm ${alt(v, Date.UTC(2027, m, d, 21 + (dst ? 4 : 5))).toFixed(0)}`); }
    out.push(`${name}: highest ${best.toFixed(1)}; ${ev.join(', ')}`);
  }
  const up = gw.cells.filter((v) => toSph(v).lat > -50).length / gw.cells.length;
  out.push(`GW150914 band: ${gw.cells.length} pixels, ${sq.toFixed(0)} sq deg; ${(100 * up).toFixed(0)}% of its area ever rises at Richmond`);
  line('  ' + out.join('\n  '));
}
