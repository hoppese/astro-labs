// guide/book/ix/clusters.js: the interactive figures of the chapter 'Star clusters and their ages'
// (tools/guide/book/clusters.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, num, seeded, starColour } from './kit.js';

// ------------------------------------------------------------------ clusters-turnoff
// One idea: all of a cluster's stars are born together, and the heaviest leave the main sequence first, so the top of the main
// sequence peels away with age and the turnoff slides down. A generic cluster of 140 stars (seeded masses, 0.3 to 30 Suns),
// main-sequence lifetime 10 Gyr × M^-2.5 (flatter above 15 Suns), a schematic giant phase lasting a tenth of that, then a white dwarf (below 8 Suns) or
// nothing. The temperature axis carries spectral letters only, and no real cluster is named: the lab reads its clusters' ages.
const MS = [[2700, 1e-4], [3200, 3e-3], [3800, 0.04], [4400, 0.15], [5200, 0.5], [5800, 1], [7000, 4], [8500, 15], [10000, 40],
  [15000, 500], [20000, 3000], [25000, 1e4], [32000, 6e4], [40000, 2e5]];
const BX = { x0: 40, x1: 470, y0: 30, y1: 300 };
const LT = [Math.log10(40000), Math.log10(2800)], LL = [-3.5, 6];
const X = (T) => BX.x0 + (Math.log10(T) - LT[0]) / (LT[1] - LT[0]) * (BX.x1 - BX.x0);
const Y = (L) => BX.y1 - (Math.log10(L) - LL[0]) / (LL[1] - LL[0]) * (BX.y1 - BX.y0);
const lumOf = (m) => m < 0.45 ? 0.23 * m ** 2.3 : m < 20 ? m ** 3.5 : 20 ** 3.5 * (m / 20) ** 2.5;   // continuous at 20 Suns
// main-sequence life: 10 billion years × M^-2.5 (the lab's rule) up to 15 Suns; above that the heaviest stars' lives shorten
// more slowly (about 6 million years at 30 Suns, as in the star-birth chapter's figure), so nothing leaves in the first few million years
const M15 = 15, T15 = 1e10 * M15 ** -2.5;
const life = (m) => m <= M15 ? 1e10 * m ** -2.5 : T15 * (m / M15) ** -0.9;
const turnMass = (age) => age >= T15 ? (age / 1e10) ** -0.4 : M15 * (age / T15) ** (-1 / 0.9);
function tempOf(L) {                       // along the main sequence, by luminosity
  const l = Math.log10(L);
  for (let i = 1; i < MS.length; i++) {
    const [T0, L0] = MS[i - 1], [T1, L1] = MS[i], a = Math.log10(L0), b = Math.log10(L1);
    if (l <= b || i === MS.length - 1) { const t = Math.max(0, Math.min(1, (l - a) / (b - a))); return 10 ** (Math.log10(T0) + t * (Math.log10(T1) - Math.log10(T0))); }
  }
  return MS[0][0];
}
const STARS = (() => {
  const r = seeded(27), out = [];
  for (let i = 0; i < 140; i++) {
    const m = 0.3 * (100 ** (r() ** 1.9));          // most stars light, a few heavy: 0.3 to 30 Suns
    out.push({ m, j: (r() - 0.5) * 0.18, k: r() });
  }
  return out.sort((a, b) => b.m - a.m);
})();
const fmtAge = (la) => { const a = 10 ** la; return a >= 1e9 ? `${num(a / 1e9, a < 1e10 ? 1 : 0)} billion years` : `${num(a / 1e6, 0)} million years`; };

define('clusters-turnoff', {
  title: 'A cluster ages: watch the top of the main sequence peel away', w: 760, h: 340,
  panes: [[0, 0, 490, 340], [490, 20, 270, 300]], stackBelow: 640,
  state: { la: 8 },
  sliders: [{ key: 'la', label: 'Age of the cluster', min: 6, max: 10.1, step: 0.02, fmt: fmtAge }],
  play: { key: 'la', rate: 0.45, max: 10.1 },
  render(s) {
    const k = kk(s), age = 10 ** s.la;
    let o = `<rect x="${BX.x0}" y="${BX.y0}" width="${BX.x1 - BX.x0}" height="${BX.y1 - BX.y0}" fill="none" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.2"/>`;
    for (const [T, ltr] of [[36000, 'O'], [17000, 'B'], [8700, 'A'], [6700, 'F'], [5500, 'G'], [4400, 'K'], [3200, 'M']]) o += k.label(X(T), BX.y1 + 18, ltr, { size: 'sm', anchor: 'middle', halo: false });
    o += k.label((BX.x0 + BX.x1) / 2, BX.y1 + 36, 'color: blue and hot on the left, red and cool on the right', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label(BX.x0, BX.y0 - 10, 'brightness ↑', { size: 'sm', color: 'ink' });
    const cid = k.id('clip');
    o += `<defs><clipPath id="${cid}"><rect x="${BX.x0}" y="${BX.y0}" width="${BX.x1 - BX.x0}" height="${BX.y1 - BX.y0}"/></clipPath></defs><g clip-path="url(#${cid})">`;
    // the zero-age main sequence, faint, for reference
    o += `<path d="M${MS.map(([T, L]) => `${f(X(T))},${f(Y(L))}`).join('L')}" fill="none" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="7" stroke-opacity="0.18" stroke-linecap="round"/>`;
    let giants = 0, wds = 0, gone = 0, top = 0, gpos = null;
    for (const st of STARS) {
      const L0 = lumOf(st.m) * 10 ** st.j, T0 = tempOf(lumOf(st.m)), tl = life(st.m);
      let T, L, r = 2.2 + 0.8 * Math.log10(1 + st.m);
      if (age < tl) { T = T0; L = L0; top = Math.max(top, st.m); }
      else if (age < 1.15 * tl) {                    // the giant phase, schematic: right along a subgiant branch, then up
        const g = (age / tl - 1) / 0.15; giants++;
        T = 10 ** (Math.log10(T0) + Math.min(1, g / 0.35) * (Math.log10(Math.min(T0, 4200) * (1 - 0.12 * st.k)) - Math.log10(T0)));
        L = L0 * 10 ** (g > 0.35 ? 2.2 * (g - 0.35) / 0.65 : 0.25 * g / 0.35); r += 0.8; if (!gpos) gpos = [X(T), Y(L)];
      } else if (st.m < 8) {                          // a white dwarf, cooling
        wds++; const c = Math.log10(age / (1.15 * tl) + 1);
        T = Math.max(6000, 30000 - 9000 * c - 5000 * st.k); L = Math.max(1.2e-3, 1.5e-2 * 10 ** (-1.2 * c) * (0.6 + st.k)); r = 1.6;
      } else { gone++; continue; }
      o += `<circle cx="${f(X(T))}" cy="${f(Y(L))}" r="${f(r)}" fill="${starColour(T)}" stroke="#1d232b" stroke-opacity="0.5" stroke-width="0.6"/>`;
    }
    o += '</g>';
    const mto = turnMass(age);
    // the turnoff mark
    let tlab = null;                                  // where the turnoff's label goes
    if (top && mto < 29) {
      const L = lumOf(mto), T = tempOf(L), x = X(T), y = Y(L); tlab = [x + 54, y - 20];   // to the right and a little up, clear of the giants climbing above the turnoff
      o += `<path d="M${f(x + 10)},${f(y - 5)}l40,-16" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="1.6"/>`;
      o += k.label(...tlab, 'turnoff', { size: 'md', color: 'key' });
    }
    if (wds) o += k.label(X(22000), Y(0.06), 'white dwarfs', { size: 'sm', anchor: 'middle' });
    if (gpos) o += k.label(Math.min(gpos[0] + 10, BX.x1 - 40), Math.max(gpos[1] - 10, BX.y0 + 34), 'giant', { size: 'sm', color: 'ink' });
    o += k.label(BX.x1 - 6, BX.y0 + 16, 'grey band: the main sequence at birth', { size: 'sm', anchor: 'end' });
    // the side panel: counts
    const px = 506;
    o += k.label(px, 50, 'Age', { size: 'sm' }) + k.label(px, 74, fmtAge(s.la), { size: 'lg', color: 'ink' });
    o += k.label(px, 112, 'The main sequence now', { size: 'sm' }) + k.label(px, 128, 'stops at stars of', { size: 'sm' }) +
      k.label(px, 152, mto < 30 ? `about ${num(mto, mto < 2 ? 1 : 0)} Suns` : 'none has left yet', { size: 'lg', color: 'key' });
    o += k.label(px, 192, `giants: ${giants}`, { size: 'md', color: 'ink' });
    o += k.label(px, 216, `white dwarfs: ${wds}`, { size: 'md', color: 'ink' });
    o += k.label(px, 240, `exploded: ${gone}`, { size: 'md', color: 'ink' });
    o += k.label(px, 272, 'a made-up cluster of 140 stars;', { size: 'sm' }) + k.label(px, 288, 'giant tracks drawn roughly', { size: 'sm' });
    return o;
  },
  readout(s) {
    const age = 10 ** s.la, m = turnMass(age);
    if (m >= 30) return `<p>At <b>${fmtAge(s.la)}</b>, even this cluster’s heaviest stars, of up to about 30 Suns, are still fusing hydrogen in their cores: none has left the main sequence yet.</p>`;
    return `<p>At <b>${fmtAge(s.la)}</b>, stars heavier than about <b>${num(m, m < 2 ? 1 : 0)} Suns</b> have used up the hydrogen in their cores and left the main sequence. ` +
      'The stars just leaving it now have main-sequence lives exactly as long as the cluster’s age: that is why the turnoff is a clock.</p>';
  },
});
