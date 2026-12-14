// guide/book/ix/binaries.js: the interactive figures of the chapter 'Binary stars and the masses of stars'
// (tools/guide/book/binaries.html). Loaded on that chapter only; built on ./kit.js (shared: do not edit it).
import { define, kk, f, sig, starColour, frac } from './kit.js';

// ------------------------------------------------------------------ binaries-com
// One idea: two stars orbit their balance point (the centre of mass), and the heavier one stays closer to it, on a smaller,
// slower orbit: a1 / a2 = M2 / M1. Left, from above; right, the same pair as a balanced stick (the class's meter-stick demo).
// Star A is fixed at 2 Suns; the slider sets star B. Generic: no real system (the binaries lab weighs Spica).
const C = [228, 170], SEP = 150, MA = 2;
const tempOf = (m) => m >= 2 ? 9000 : m >= 1 ? 5800 + (m - 1) * 3200 : 3600 + (m - 0.2) / 0.8 * 2200;
const rOf = (m) => 5 + 5.5 * Math.sqrt(m);
const keyStroke = 'stroke="#d2691e" style="stroke:var(--f-key,#d2691e)"';

define('binaries-com', {
  title: 'Two stars orbiting their balance point: change the lighter star’s mass', w: 760, h: 330,
  panes: [[0, 0, 470, 330], [470, 40, 290, 250]], stackBelow: 640,
  state: { mb: 0.5, t: 0.1 },
  sliders: [
    { key: 'mb', label: 'Mass of star B (star A is 2 Suns)', min: 0.2, max: 2, step: 0.1, fmt: (v) => `${v.toFixed(1)} Suns` },
    { key: 't', label: 'Time', min: 0, max: 2, step: 0.01, fmt: (v) => `${v.toFixed(2)} orbits` },
  ],
  play: { key: 't', rate: 0.22, max: 2 },
  render(s) {
    const k = kk(s), mb = s.mb, tot = MA + mb, aA = SEP * mb / tot, aB = SEP * MA / tot, th = 2 * Math.PI * s.t + 0.6;
    let o = '';
    o += k.label(14, 24, 'From above', { size: 'md' });
    o += k.orbit(...C, aA) + k.orbit(...C, aB);
    const A = [C[0] + aA * Math.cos(th), C[1] - aA * Math.sin(th)], Bp = [C[0] - aB * Math.cos(th), C[1] + aB * Math.sin(th)];
    o += `<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(Bp[0])}" y2="${f(Bp[1])}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1" stroke-dasharray="2 4"/>`;
    o += `<path d="M${C[0] - 7},${C[1]}h14M${C[0]},${C[1] - 7}v14" ${keyStroke} stroke-width="2.4"/>`;
    o += `<circle cx="${f(A[0])}" cy="${f(A[1])}" r="${f(rOf(MA))}" fill="${starColour(tempOf(MA))}" stroke="#000" stroke-opacity="0.35"/>`;
    o += `<circle cx="${f(Bp[0])}" cy="${f(Bp[1])}" r="${f(rOf(mb))}" fill="${starColour(tempOf(mb))}" stroke="#000" stroke-opacity="0.35"/>`;
    o += k.label(A[0], A[1] - rOf(MA) - 7, 'A', { size: 'md', anchor: 'middle' }) + k.label(Bp[0], Bp[1] - rOf(mb) - 7, 'B', { size: 'md', anchor: 'middle' });
    o += k.label(C[0] + 10, C[1] + 22, 'balance point', { size: 'sm', color: 'key' });
    o += k.label(14, 318, 'star sizes are symbols; their orbits are to scale with each other', { size: 'sm' });
    // the balanced stick
    const x0 = 494, x1 = 736, y = 150, fx = x0 + (x1 - x0) * mb / tot;
    o += k.label(x0, 64, 'The same pair as a balanced stick', { size: 'md' });
    o += `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="3.5" stroke-linecap="round"/>`;
    o += `<path d="M${f(fx)},${y + 3}l-12,24h24z" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>`;
    o += `<circle cx="${x0}" cy="${f(y - rOf(MA) - 1)}" r="${f(rOf(MA))}" fill="${starColour(tempOf(MA))}" stroke="#000" stroke-opacity="0.35"/>`;
    o += `<circle cx="${x1}" cy="${f(y - rOf(mb) - 1)}" r="${f(rOf(mb))}" fill="${starColour(tempOf(mb))}" stroke="#000" stroke-opacity="0.35"/>`;
    o += k.label(x0, y - 2 * rOf(MA) - 8, 'A', { size: 'md', anchor: 'middle' }) + k.label(x1, y - 2 * rOf(mb) - 8, 'B', { size: 'md', anchor: 'middle' });
    o += `<path d="M${x0},${y + 40}v8M${x0},${y + 44}H${f(fx)}M${f(fx)},${y + 40}v8" fill="none" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.2"/>`;
    o += `<path d="M${f(fx)},${y + 62}v8M${f(fx)},${y + 66}H${x1}M${x1},${y + 62}v8" fill="none" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.2"/>`;
    o += k.label((x0 + fx) / 2, y + 40 - 4, `${Math.round(100 * mb / tot)}%`, { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label((fx + x1) / 2, y + 86, `${Math.round(100 * MA / tot)}%`, { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label((x0 + x1) / 2, y + 110, 'of the distance between them', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const mb = s.mb, tot = MA + mb, pA = 100 * mb / tot, pB = 100 * MA / tot;
    const same = Math.abs(mb - MA) < 1e-9;
    return `<p>Star A: <b>2 Suns</b>, ${sig(pA, 2)}% of the way to B. Star B: <b>${mb.toFixed(1)} Suns</b>, ${sig(pB, 2)}% of the way to A.</p>` +
      (same ? '<p>Equal masses: the balance point is halfway, and both stars move on the same orbit at the same speed.</p>'
        : `<p class="ix-eq">${frac('orbit of A', 'orbit of B')} = ${frac('speed of A', 'speed of B')} = ${frac('mass of B', 'mass of A')} = ${frac(mb.toFixed(1), '2')} = ${sig(mb / MA, 2)}</p>` +
          `<p>The ${mb < MA ? 'lighter star, B,' : 'heavier star'} swings ${sig(Math.max(MA, mb) / Math.min(MA, mb), 2)} times as far and as fast as its partner. Both take the same time to go round.</p>`);
  },
});
