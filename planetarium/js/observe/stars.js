// observe/stars.js: the real stars of a camera field, from the planetarium's own catalogs: the bright stars (catalog.js:
// Hipparcos/Gaia places, V magnitudes, to about V 9.5) and Gaia DR3 below them (deepstars.js fieldStars: bundled to G 12,
// our own tiles to G 17, the online service beyond; offline, the bundled stars carry on alone). Returned as V magnitudes
// and B-V colors (Gaia G and BP-RP turned into them with the formulas in model.js), J2000 places for the date.
// Inside a bundled deep-sky field (observe/fields.js) the survey's picture already holds the stars fainter than G 14, so there
// the catalog stars are left out and the field's own list of the brighter ones (cut out of the picture) is drawn instead:
// no star is drawn twice.
import { stars, loadTier, F } from '../catalog.js';
import { fieldStars } from '../deepstars.js';
import { vFromG, bvFromBpRp } from './model.js';
import { fieldStarsOf, onField } from './fields.js';

/** Stars within `rad` radians of J2000 unit vector c, to V = vLim. years: since J2000 (proper motion). fields: the bundled
 *  fields the frame touches (nearest first). */
export async function gatherStars(c, rad, vLim, years, { budgetMs = 12000, fields = [] } = {}) {
  const inAny = (x, y, z) => { if (!fields.length) return false; const v = [x, y, z]; for (const f of fields) if (onField(f, v)) return true; return false; };
  await Promise.all(stars.tiers.filter((t) => t.magMin < vLim).map((t) => loadTier(t.k).catch(() => null)));
  const V = [], M = [], B = [], cr = Math.cos(rad);
  let inFields = 0;
  for (const t of stars.tiers) {
    if (!t.loaded || t.magMin >= vLim) continue;
    const d = t.data, v = t.vec, NF = stars.NF;
    for (let i = 0; i < t.n; i++) {
      const x = v[3 * i], y = v[3 * i + 1], z = v[3 * i + 2];
      if (c[0] * x + c[1] * y + c[2] * z < cr) continue;
      const mag = d[i * NF + F.mag]; if (!(mag <= vLim)) continue;
      if (inAny(x, y, z)) continue;
      V.push(x, y, z); M.push(mag); B.push(d[i * NF + F.bv]);
    }
  }
  // the whole frame inside one bundled field: no Gaia stars needed beyond the field's own list
  const allIn = fields.some((f) => Math.acos(Math.min(1, c[0] * f.vec[0] + c[1] * f.vec[1] + c[2] * f.vec[2])) + rad < (f.n / 2 - 4) * f.scale / 206264.8);
  const g = allIn ? { n: 0, vec: [], mag: [], col: [], complete: null, sources: [] } : await fieldStars(c, rad, Math.min(21, vLim + 0.2), { years, budgetMs });
  for (let i = 0; i < g.n; i++) {
    const bprp = g.col[i], v = vFromG(g.mag[i], bprp);
    if (v > vLim || inAny(g.vec[3 * i], g.vec[3 * i + 1], g.vec[3 * i + 2])) continue;
    V.push(g.vec[3 * i], g.vec[3 * i + 1], g.vec[3 * i + 2]); M.push(v); B.push(bprp === bprp ? bvFromBpRp(bprp) : NaN);
  }
  // the fields' own bright stars (each star once: a star on two fields is drawn from the first, as the picture is)
  fields.forEach((f, k) => {
    for (const s of fieldStarsOf(f, years)) {
      if (s.vec[0] * c[0] + s.vec[1] * c[1] + s.vec[2] * c[2] < cr || !onField(f, s.vec)) continue;
      if (fields.slice(0, k).some((o) => onField(o, s.vec))) continue;
      const v = vFromG(s.g, s.bprp);
      V.push(...s.vec); M.push(v); B.push(s.bprp === s.bprp ? bvFromBpRp(s.bprp) : NaN); inFields++;
    }
  });
  return { n: M.length, vec: Float64Array.from(V), v: Float32Array.from(M), bv: Float32Array.from(B), inFields,
    complete: g.complete, sources: ['bright-star catalog (Hipparcos / HYG)', ...g.sources, ...(fields.length ? ['SDSS DR9 pictures (stars fainter than G 14 in the bundled fields)'] : [])] };
}
