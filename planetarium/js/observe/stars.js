// observe/stars.js: the real stars of a camera field, from the planetarium's own catalogs: the bright stars (catalog.js:
// Hipparcos/Gaia places, V magnitudes, to about V 9.5) and Gaia DR3 below them (deepstars.js fieldStars: bundled to G 12,
// our own tiles to G 17, the online service beyond; offline, the bundled stars carry on alone). Returned as V magnitudes
// and B-V colors (Gaia G and BP-RP turned into them with the formulas in model.js), J2000 places for the date.
import { stars, loadTier, F } from '../catalog.js';
import { fieldStars } from '../deepstars.js';
import { vFromG, bvFromBpRp } from './model.js';

/** Stars within `rad` radians of J2000 unit vector c, to V = vLim. years: since J2000 (proper motion). */
export async function gatherStars(c, rad, vLim, years, { budgetMs = 12000 } = {}) {
  await Promise.all(stars.tiers.filter((t) => t.magMin < vLim).map((t) => loadTier(t.k).catch(() => null)));
  const V = [], M = [], B = [], cr = Math.cos(rad);
  let brightDepth = -99;
  for (const t of stars.tiers) {
    if (!t.loaded || t.magMin >= vLim) continue;
    brightDepth = Math.max(brightDepth, t.magMax);
    const d = t.data, v = t.vec, NF = stars.NF;
    for (let i = 0; i < t.n; i++) {
      const x = v[3 * i], y = v[3 * i + 1], z = v[3 * i + 2];
      if (c[0] * x + c[1] * y + c[2] * z < cr) continue;
      const mag = d[i * NF + F.mag]; if (!(mag <= vLim)) continue;
      V.push(x, y, z); M.push(mag); B.push(d[i * NF + F.bv]);
    }
  }
  const g = await fieldStars(c, rad, Math.min(21, vLim + 0.2), { years, budgetMs });
  for (let i = 0; i < g.n; i++) {
    const bprp = g.col[i], v = vFromG(g.mag[i], bprp);
    if (v > vLim) continue;
    V.push(g.vec[3 * i], g.vec[3 * i + 1], g.vec[3 * i + 2]); M.push(v); B.push(bprp === bprp ? bvFromBpRp(bprp) : NaN);
  }
  return { n: M.length, vec: Float64Array.from(V), v: Float32Array.from(M), bv: Float32Array.from(B),
    complete: g.complete, sources: ['bright-star catalog (Hipparcos / HYG)', ...g.sources] };
}
