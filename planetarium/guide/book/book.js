// guide/book/book.js: the book's interactive figures. It loads the lab guides' widget kit (../guide.js, which mounts
// its own widgets, such as 'months' or 'moon-apsides', wherever a chapter uses them), adds the book's widgets (names
// starting 'bk-') and mounts those. It also turns each sim card (<figure class="sim" data-sim>) into the sim on request.
import { W, mount, D2R, R2D, f, clamp, frac, handle, kk, at, skybox, grab, npTag } from '../guide.js';     // the widget frame and the figure kit's helpers

const TAU = 2 * Math.PI;
const norm = (a) => ((a % TAU) + TAU) % TAU;                 // 0..2π
const signed = (a) => { a = norm(a); return a > Math.PI ? a - TAU : a; };   // -π..π
const clock = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60) % 60, hh = Math.floor(h + (Math.round((h - H) * 60) === 60 ? 1 : 0)) % 24;
  const t = (hh % 12 || 12) + ':' + String(m).padStart(2, '0'); return hh === 12 && m === 0 ? 'noon' : hh === 0 && m === 0 ? 'midnight' : t + (hh < 12 ? ' am' : ' pm'); };
const near = (h) => clock(Math.round(h * 2) / 2);

// ============================================================ chapter: the Moon
// Phases from above the North Pole, with a person on the Earth for the time of day (the drawing method of the
// MoonPhases deck), and the sky that person sees. A simple model: an observer on the equator, the Moon on the
// celestial equator, the Moon held still while the Earth turns through one day.
function phaseName(E) {
  const d = E * R2D;
  if (d < 8 || d > 352) return 'new';
  if (d < 82) return 'waxing crescent';
  if (d <= 98) return 'first quarter';
  if (d < 172) return 'waxing gibbous';
  if (d <= 188) return 'full';
  if (d < 262) return 'waning gibbous';
  if (d <= 278) return 'third quarter';
  return 'waning crescent';
}
W['bk-phases'] = {
  title: 'The Moon’s phase and the time of day, from above the North Pole', w: 760, h: 380,
  state: { E: 60 * D2R, h: 18 },
  sliders: [{ key: 'h', label: 'Time of day for the person', min: 0, max: 24, step: 0.25, fmt: clock }],
  C: [250, 195], RO: 135, RE: 28,
  drag(hh, p, s) { s.E = norm(Math.atan2(-(p.y - this.C[1]), p.x - this.C[0]) - Math.PI); },
  key(hh, d, s) { s.E = norm(s.E + d * 2 * D2R); },
  phiP(s) { return Math.PI + (s.h - 12) * 15 * D2R; },
  render(s) {
    const k = kk(s), [cx, cy] = this.C, RE = this.RE, pm = Math.PI + s.E, M = [cx + this.RO * Math.cos(pm), cy - this.RO * Math.sin(pm)];
    let o = k.sun(0, cy, 70) + k.label(82, 56, 'sunlight', { size: 'sm', color: 'light' });
    for (const y of [70, 130, 195, 260, 320]) o += k.ray(82, y, 118, y, 'light');
    o += k.orbit(cx, cy, this.RO, { arrow: 45 });
    // the Earth from above the North Pole, turned to the time of day: the person stands on the equator in Ecuador (78° W)
    const pp = this.phiP(s), ppd = pp * R2D, P = at(cx, cy, RE, ppd);
    o += k.earth(cx, cy, RE, { lat: 90, lon: -78 + 270 - ppd, sun: 180 }) + npTag(k, cx, cy);
    const t = at(0, 0, 1, ppd + 90);
    o += k.ray(P[0] - t[0] * 46, P[1] - t[1] * 46, P[0] + t[0] * 46, P[1] + t[1] * 46, 'sight') + k.observer(...P, { up: ppd, h: 20 });
    o += handle('moon', 'the Moon: left and right arrow keys move it round its orbit', k.moon(...M, 15, { top: true, sun: 180 }) + grab(...M, 26));
    o += k.label(cx, cy + this.RO + 28, 'looking down on the North Pole · not to scale', { size: 'sm', anchor: 'middle' });
    // the person's sky: a dome over their horizon, east on the left, west on the right
    const bx = 470, by = 40, bw = 276, bh = 250, gx = bx + bw / 2, gy = by + bh - 46, R = 108;
    const dS = signed(Math.PI - pp), dM = signed(pm - pp), sunUp = Math.abs(dS) < Math.PI / 2;
    const cid = k.id('skyclip');
    o += `<defs><clipPath id="${cid}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/></clipPath></defs><g clip-path="url(#${cid})">`;
    o += k.horizon(bx, bx + bw, gy, { sky: sunUp ? 'day' : 'night', top: by, depth: by + bh - gy });
    const sat = (d) => [gx - R * Math.sin(d), gy - R * Math.cos(d)];
    o += `<path d="M${gx - R},${gy} A${R},${R} 0 0,1 ${gx + R},${gy}" fill="none" stroke="${sunUp ? '#ffffff' : '#c9d3df'}" stroke-width="1" stroke-dasharray="3 5" stroke-opacity="0.7"/>`;
    if (sunUp) { const S = sat(dS); o += k.sun(S[0], S[1], 13); }
    if (Math.abs(dM) < Math.PI / 2) {
      const Mm = sat(dM), S = sat(dS), dir = Math.atan2(-(S[1] - Mm[1]), S[0] - Mm[0]) * R2D;
      o += k.moon(Mm[0], Mm[1], 15, { sun: dir, lit: (1 - Math.cos(s.E)) / 2, earthshine: !sunUp });
    }
    o += k.horizon(bx, bx + bw, gy, { depth: by + bh - gy }) + '</g>';
    o += k.label(bx + 12, gy + 22, 'E', { size: 'sm', color: 'onsky', halo: false }) + k.label(gx, gy + 22, 'looking south', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false }) + k.label(bx + bw - 12, gy + 22, 'W', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    o += k.label(gx, by + bh + 22, 'what the person sees', { size: 'sm', anchor: 'middle' });
    return o;
  },
  readout(s) {
    const E = s.E, k = (1 - Math.cos(E)) / 2, rise = 12 + (E * R2D - 90) / 15, pp = this.phiP(s);
    const dM = signed(Math.PI + E - pp), up = Math.abs(dM) < Math.PI / 2, alt = 90 - Math.abs(dM) * R2D;
    const where = !up ? 'below the horizon' : alt > 75 ? 'nearly overhead' : `${f(alt, 0)}° up in the ${dM > 0 ? 'east' : 'west'}`;
    return `<p>Phase: <b>${phaseName(E)}</b>, ${f(k * 100, 0)}% of the face we see is lit. The Moon is ${f(E * R2D, 0)}° east of the Sun, as seen from the Earth.</p>` +
      `<p>It rises about <b>${near(rise)}</b>, is highest about <b>${near(rise + 6)}</b> and sets about <b>${near(rise + 12)}</b>. ` +
      `At ${clock(s.h)} it is ${where}${up && Math.abs(signed(Math.PI - pp)) < Math.PI / 2 ? ', in the daytime sky' : ''}.</p>`;
  },
};

// Does the Moon spin? A mark on the Moon, an orbit, and how fast the Moon turns on its axis.
W['bk-one-face'] = {
  title: 'Why we always see the same face of the Moon', w: 680, h: 280,
  state: { th: 40, spin: 1 },
  sliders: [{ key: 'th', label: 'Position round the orbit', min: 0, max: 360, step: 1, fmt: (v) => `${v}°` },
            { key: 'spin', label: 'Spins per orbit', min: 0, max: 2, step: 0.25, fmt: (v) => v === 0 ? '0 (none)' : `${v}` }],
  play: { key: 'th', rate: 40, max: 360 },
  render(s) {
    const k = kk(s), C = [230, 150], R = 112, a = s.th * D2R, M = [C[0] + R * Math.cos(a), C[1] - R * Math.sin(a)];
    const m = Math.PI + s.spin * a, mk = [M[0] + 17 * Math.cos(m), M[1] - 17 * Math.sin(m)];
    let o = k.orbit(...C, R, { arrow: 120 }) + k.ray(...C, ...M, 'sight');
    o += k.earth(...C, 22, { lat: 90, lon: 0 }) + npTag(k, ...C) + k.label(C[0], C[1] + 40, 'Earth', { size: 'sm', anchor: 'middle' });
    o += k.moon(...M, 22, { top: true }) + k.ray(...M, ...mk, 'key', { head: 'none' }) + `<circle cx="${f(mk[0])}" cy="${f(mk[1])}" r="5" fill="#d2691e" stroke="#fff" stroke-width="1.2"/>`;
    // the Moon seen from the Earth: the face turned by how far the mark has swung from facing us; the mark when it is on our side
    const d = signed(m - (a + Math.PI)), bx = 540, by = 122, r = 56;
    o += skybox(k, bx - 82, 22, 164, 214, Math.cos(d) > 0 ? 'the mark faces us' : 'the mark is round the back') + k.moon(bx, by, r, { lon: d * R2D });
    if (Math.cos(d) > 0) o += `<ellipse cx="${f(bx - r * Math.sin(d))}" cy="${by}" rx="${f(7 * Math.max(0.25, Math.cos(d)))}" ry="7" fill="#d2691e" stroke="#fff" stroke-width="1.2"/>`;
    o += k.label(bx, 16, 'seen from the Earth', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label(12, 24, 'from above · not to scale', { size: 'sm' });
    return o;
  },
  readout(s) {
    if (s.spin === 1) return '<p>Turning once on its axis for each trip round the Earth, the Moon keeps the marked side toward us all the way round. That is the real Moon: it does spin, exactly in step with its orbit.</p>';
    if (s.spin === 0) return '<p>A Moon that did not spin at all would keep pointing the mark the same way <i>in space</i>, so over one orbit we would see every side of it. Run it round to check.</p>';
    return `<p>Turning ${s.spin} times per orbit, the mark drifts round to the back and returns. Only one rate keeps it facing us. Which?</p>`;
  },
};

// ------------------------------------------------------------------ mount the book's widgets, and the sims
for (const fig of document.querySelectorAll('figure.ix[data-ix^="bk-"]')) mount(fig);
for (const fig of document.querySelectorAll('figure.sim[data-sim]')) {
  const b = fig.querySelector('.sim-load');
  if (b) b.addEventListener('click', () => {
    const fr = document.createElement('iframe');
    fr.src = fig.dataset.sim; fr.title = fig.querySelector('.sim-head b').textContent; fr.loading = 'lazy';
    fr.setAttribute('allow', 'fullscreen');
    fig.querySelector('.sim-slot').replaceWith(fr);
  });
}
for (const fig of document.querySelectorAll('figure.vid[data-video]')) {
  const b = fig.querySelector('.vid-load');
  if (b) b.addEventListener('click', () => {
    const fr = document.createElement('iframe');
    fr.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(fig.dataset.video)}?autoplay=1&rel=0`;
    fr.title = fig.querySelector('.sim-head b').textContent.replace(/^▶ /, '');
    fr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    fig.querySelector('.sim-slot').replaceWith(fr);
  });
}

// the textbook: OpenStax's page in a frame, loaded the first time its fold is opened
for (const fig of document.querySelectorAll('figure.sim[data-os]')) {
  const fold = fig.closest('details');
  const load = () => {
    if (fig.querySelector('iframe')) return;
    const fr = document.createElement('iframe');
    fr.src = fig.dataset.os; fr.title = fig.querySelector('.sim-head b').textContent; fr.loading = 'lazy';
    fig.querySelector('.sim-slot').replaceWith(fr);
  };
  if (!fold) load(); else fold.addEventListener('toggle', () => { if (fold.open) load(); });
}
