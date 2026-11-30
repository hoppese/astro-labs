// guide/book/book.js: the book's interactive figures. It loads the lab guides' widget kit (../guide.js, which mounts
// its own widgets, such as 'months' or 'moon-apsides', wherever a chapter uses them), adds the book's widgets (names
// starting 'bk-') and mounts those. It also turns each sim card (<figure class="sim" data-sim>) into the sim on request.
import { W, mount, D2R, R2D, f, clamp, frac, circ, line, text, handle, phase } from '../guide.js';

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
    const [cx, cy] = this.C, RE = this.RE, pm = Math.PI + s.E, M = [cx + this.RO * Math.cos(pm), cy - this.RO * Math.sin(pm)];
    let o = '';
    for (const y of [70, 130, 195, 260, 320]) o += line(56, y, 100, y, 'ix-sunray') + `<path class="ahead" d="M100,${y - 4} L108,${y} L100,${y + 4} Z" style="fill:var(--f-sun-line)"/>`;
    o += `<path class="sun" d="M0,${cy - 70} A70,70 0 0,1 0,${cy + 70} Z"/>` + text(8, cy - 80, 'sunlight', 'lbl sm');
    o += circ(cx, cy, this.RO, 'orbitc');
    o += circ(cx, cy, RE, 'earth') + `<path d="M${cx},${cy - RE} A${RE},${RE} 0 0,1 ${cx},${cy + RE} Z" style="fill:rgba(5,10,20,.55)"/>`;
    const pp = this.phiP(s), u = [Math.cos(pp), -Math.sin(pp)], t = [-u[1], u[0]], P = [cx + RE * u[0], cy + RE * u[1]];
    o += line(P[0] - t[0] * 46, P[1] - t[1] * 46, P[0] + t[0] * 46, P[1] + t[1] * 46, 'ix-path');
    o += `<g class="person"><path d="M${f(P[0])},${f(P[1])} L${f(P[0] + u[0] * 15)},${f(P[1] + u[1] * 15)}"/>${circ(P[0] + u[0] * 19, P[1] + u[1] * 19, 4, '')}</g>`;
    o += phase(M[0], M[1], 15, 0.5, Math.PI) + handle('moon', 'the Moon: left and right arrow keys move it round its orbit', circ(M[0], M[1], 26, 'ix-grab'));
    o += text(cx, cy + this.RO + 26, 'looking down on the North Pole · not to scale', 'lbl sm', 'middle');
    // the person's sky: a dome over their horizon, east on the left, west on the right
    const bx = 470, by = 40, bw = 276, bh = 250, gx = bx + bw / 2, gy = by + bh - 46, R = 108;
    const dS = signed(Math.PI - pp), dM = signed(pm - pp), sunUp = Math.abs(dS) < Math.PI / 2;
    o += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" class="ix-skybox" ${sunUp ? 'style="fill:#5f8fc4"' : ''}/>`;
    const at = (d) => [gx - R * Math.sin(d), gy - R * Math.cos(d)];
    o += `<path d="M${gx - R},${gy} A${R},${R} 0 0,1 ${gx + R},${gy}" fill="none" stroke="#c9d3df" stroke-width="1" stroke-dasharray="3 5" opacity=".6"/>`;
    if (sunUp) { const S = at(dS); o += circ(S[0], S[1], 13, 'sun'); }
    if (Math.abs(dM) < Math.PI / 2) {
      const Mm = at(dM), S = at(dS), dir = Math.atan2(-(S[1] - Mm[1]), S[0] - Mm[0]);
      o += phase(Mm[0], Mm[1], 15, (1 - Math.cos(s.E)) / 2, dir);
    }
    o += `<rect x="${bx}" y="${gy}" width="${bw}" height="${by + bh - gy}" class="ground" rx="0"/>`;
    o += text(bx + 12, gy + 20, 'E', 'lbl sm onground') + text(gx, gy + 20, 'looking south', 'lbl sm onground', 'middle') + text(bx + bw - 12, gy + 20, 'W', 'lbl sm onground', 'end');
    o += text(gx, by + bh + 20, 'what the person sees', 'lbl sm', 'middle');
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
  title: 'Why we always see the same face of the Moon', w: 680, h: 270,
  state: { th: 40, spin: 1 },
  sliders: [{ key: 'th', label: 'Orbit position', min: 0, max: 360, step: 1, fmt: (v) => `${v}°` },
            { key: 'spin', label: 'Spins per orbit', min: 0, max: 2, step: 0.25, fmt: (v) => v === 0 ? 'none' : `${v}` }],
  play: { key: 'th', rate: 40, max: 360 },
  render(s) {
    const C = [230, 150], R = 112, a = s.th * D2R, M = [C[0] + R * Math.cos(a), C[1] - R * Math.sin(a)];
    const m = Math.PI + s.spin * a, mk = [M[0] + 17 * Math.cos(m), M[1] - 17 * Math.sin(m)];
    let o = circ(...C, R, 'orbitc') + circ(...C, 22, 'earth') + text(C[0], C[1] + 40, 'Earth', 'lbl sm', 'middle');
    o += circ(...M, 22, 'moon') + line(...M, ...mk, 'ix-right') + circ(...mk, 5, 'aheado');
    o += line(...C, ...M, 'ix-path');
    // the near side seen from the Earth: where is the mark?
    const d = signed(m - (a + Math.PI)), bx = 520, by = 70, r = 56;
    o += `<rect x="${bx - 80}" y="${by - 50}" width="160" height="200" rx="10" class="ix-skybox"/>` + circ(bx, by + 50, r, 'moon');
    if (Math.cos(d) > 0) o += circ(bx - r * Math.sin(d), by + 50, 7, 'aheado');
    o += text(bx, by + 140, Math.cos(d) > 0 ? 'the mark faces us' : 'the mark is round the back', 'lbl sm ix-onsky', 'middle');
    o += text(12, 22, 'from above · the orbit not to scale', 'lbl sm');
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
