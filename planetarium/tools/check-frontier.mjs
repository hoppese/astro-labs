// Section of tools/check.mjs: the places of js/frontier.js (black holes, gravitational waves): found by name, in the right
// constellation, and the altitudes quoted in the activities' notes. A failure throws.
export async function checkFrontier({ line }) {
  const need = (ok, t) => { if (!ok) throw new Error('frontier: ' + t); };
  const F = await import('../js/frontier.js'), X = await import('../js/search.js'), C = await import('../js/catalog.js');
  const { toSph, angleBetween, sph, RAD } = await import('../js/astro.js'), { makeFrame } = await import('../js/skyframe.js'), O = await import('../js/objects.js');
  await C.loadAllTiers(); await F.frontierReady; X.dropIndex();
  const A = globalThis.Astronomy, out = [];
  const at = (q) => { const r = X.search(q, 1)[0]; need(r && r.ref, q + ' not found'); return r.ref; };
  for (const [q, id] of [['Sagittarius A*', 'SgrA'], ['Sgr A*', 'SgrA'], ['galactic center', 'SgrA'], ['S0-2', 'SgrA'], ['GW170817', 'GW170817'], ['AT 2017gfo', 'GW170817'], ['GW150914', 'GW150914']]) need(at(q).id === id, `"${q}" finds ${JSON.stringify(at(q))}`);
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
