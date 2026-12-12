// guide/guide.js: the interactive figures of the lab guides. A guide page marks one with
//   <figure class="ix" data-ix="NAME" [data-…]> <p class="ix-ask">prompt</p> <div class="ix-fallback">text</div> <figcaption>…</figcaption> </figure>
// and this script replaces the fallback with an SVG (drawn with the same classes as the static figures, so it follows the
// light and dark themes), its sliders and a live readout. Points marked data-h in a widget's drawing can be dragged
// (mouse, touch) or, once focused with Tab, moved with the arrow keys (Shift: bigger steps). With JavaScript off the
// fallback text stays, and the page's static figures still tell the story. No library.
// The figures are deliberately not to scale where scale would hand over a lab's measured answer.

const NS = 'http://www.w3.org/2000/svg';
const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const f = (x, n = 1) => Number(x).toFixed(n);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const W = {};
import { kit } from './bodies.js';     // the figure kit: Earth, Moon, Sun, planets, rays, labels (tools/guide/FIGURES.md)

// ---------------------------------------------------------------- the frame
function mount(fig) {
  const spec = W[fig.dataset.ix];
  if (!spec) return;
  const s = Object.assign({}, spec.state, spec.init ? spec.init(fig.dataset) : {});
  const fb = fig.querySelector('.ix-fallback');
  const body = document.createElement('div'); body.className = 'ix-body';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'fig ix-svg'); svg.setAttribute('viewBox', `0 0 ${spec.w} ${spec.h}`);
  svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', spec.title);
  const ctrls = document.createElement('div'); ctrls.className = 'ix-ctrls';
  const out = document.createElement('div'); out.className = 'ix-out'; out.setAttribute('aria-live', 'polite');
  body.append(svg, ctrls, out);
  if (fb) fb.replaceWith(body); else fig.insertBefore(body, fig.querySelector('figcaption'));
  const inputs = {};
  for (const sl of spec.sliders || []) {
    const lab = document.createElement('label'); lab.className = 'ix-slider';
    const id = `ix-${fig.dataset.ix}-${sl.key}-${Math.random().toString(36).slice(2, 7)}`;
    lab.innerHTML = `<span class="ix-lab">${sl.label}</span><input type="range" id="${id}" min="${sl.min}" max="${sl.max}" step="${sl.step}"><output for="${id}"></output>`;
    const inp = lab.querySelector('input');
    inp.value = s[sl.key];
    inp.addEventListener('input', () => { s[sl.key] = +inp.value; if (spec.onSlide) spec.onSlide(sl.key, s); update(); });
    inputs[sl.key] = [inp, lab.querySelector('output'), sl];
    ctrls.append(lab);
  }
  let timer = null;
  if (spec.play && !REDUCE) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ix-btn'; b.textContent = '▶ Run';
    b.addEventListener('click', () => {
      if (timer) { cancelAnimationFrame(timer); timer = null; b.textContent = '▶ Run'; return; }
      const { key, rate, max } = spec.play; let last = performance.now();
      if (s[key] >= max) s[key] = inputs[key][2].min;
      b.textContent = '❚❚ Pause';
      const tick = (now) => {
        s[key] = Math.min(max, s[key] + rate * (now - last) / 1000); last = now; update();
        if (s[key] >= max) { timer = null; b.textContent = '▶ Run'; return; }
        timer = requestAnimationFrame(tick);
      };
      timer = requestAnimationFrame(tick);
    });
    ctrls.append(b);
  }
  if (spec.buttons) for (const [label, fn] of spec.buttons) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ix-btn'; b.textContent = label;
    b.addEventListener('click', () => { fn(s); update(); }); ctrls.append(b);
  }
  let active = null;
  const toSvg = (e) => { const m = svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
  svg.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('[data-h]'); if (!h) return;
    active = h.dataset.h; svg.setPointerCapture(e.pointerId); e.preventDefault();
    h.focus({ preventScroll: true });
    const p = toSvg(e); if (p) { spec.drag(active, p, s); update(); }
  });
  svg.addEventListener('pointermove', (e) => { if (!active) return; const p = toSvg(e); if (p) { spec.drag(active, p, s); update(); } });
  const up = () => { active = null; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', (e) => {
    const h = e.target.closest('[data-h]'); if (!h || !spec.key) return;
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); spec.key(h.dataset.h, d * (e.shiftKey ? 10 : 1), s); update();
  });
  function update() {
    const focused = document.activeElement && svg.contains(document.activeElement) ? document.activeElement.dataset.h : null;
    svg.innerHTML = spec.render(s);
    for (const h of svg.querySelectorAll('[data-h]')) {
      h.setAttribute('tabindex', '0'); h.setAttribute('class', (h.getAttribute('class') || '') + ' ix-h');
      h.setAttribute('aria-label', h.dataset.label || 'drag me; arrow keys move it');
      if (h.dataset.h === focused) h.focus({ preventScroll: true });
    }
    for (const k in inputs) { const [inp, o, sl] = inputs[k]; if (+inp.value !== s[k]) inp.value = s[k]; o.textContent = sl.fmt ? sl.fmt(s[k]) : s[k]; }
    out.innerHTML = spec.readout ? spec.readout(s) : '';
  }
  update();
}

// ------------------------------------------------------------- drawing helpers
const circ = (x, y, r, cls, extra = '') => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${extra}/>`;
const line = (x1, y1, x2, y2, cls, extra = '') => `<line class="${cls}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" ${extra}/>`;
const text = (x, y, t, cls = 'lbl sm', anchor = 'start', extra = '') => `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" ${extra}>${t}</text>`;
const handle = (name, label, inner) => `<g data-h="${name}" data-label="${label}">${inner}</g>`;
/** A disc lit on one side: k = lit fraction 0..1, the lit limb toward angle `dir` (radians, screen: 0 = right, + = up). */
function phase(cx, cy, r, k, dir, idp) {
  const ex = r * Math.abs(2 * k - 1), lit = k >= 0.5;
  const rot = -dir * R2D;
  // in the rotated frame the lit limb is the right half (x > 0); the terminator is an ellipse of half-width ex
  const half = `M0,${-r} A${r},${r} 0 0,1 0,${r}`;
  const term = `A${f(ex)},${r} 0 0,${lit ? 1 : 0} 0,${-r}`;
  return `<g transform="translate(${f(cx)},${f(cy)}) rotate(${f(rot)})"><circle class="ix-dark" r="${r}"/><path class="ix-lit" d="${half} ${term} Z"/></g>`;
}

// ============================================================== eclipse-timing
// The face-on shadow (not to scale: the same umbra and penumbra sizes as the guide's figures, 2.2 and 3.9 Moon diameters).
W['eclipse-contacts'] = {
  title: 'The Moon crossing the Earth’s shadow', w: 760, h: 270,
  state: { x: 730, b: 0 },
  sliders: [{ key: 'b', label: 'Path off the centre', min: 0, max: 1.6, step: 0.05, fmt: (v) => v ? `${f(v, 2)} Moon diameters` : 'through the centre' }],
  md: 44,
  geom(s) {
    const md = this.md, rm = md / 2, cx = 380, cy = 125, Ru = 2.2 * md / 2, Rp = 3.9 * md / 2, b = s.b * md;
    const at = (R, out) => { const q = (R + (out ? rm : -rm)) ** 2 - b * b; return q >= 0 ? Math.sqrt(q) : null; };
    const c = [];       // moving left: first contacts at +x
    const P = at(Rp, true), U = at(Ru, true), Ui = Ru - rm >= 0 ? at(Ru, false) : null;
    if (P != null) c.push(['P1', cx + P]);
    if (U != null) c.push(['U1', cx + U]);
    if (Ui != null) c.push(['U2', cx + Ui], ['U3', cx - Ui]);
    if (U != null) c.push(['U4', cx - U]);
    if (P != null) c.push(['P4', cx - P]);
    return { md, rm, cx, cy, Ru, Rp, b, c };
  },
  drag(h, p, s) { s.x = clamp(p.x, 30, 730); },
  key(h, d, s) { s.x = clamp(s.x - d * 2, 30, 730); },
  tmin(s, x) { return (730 - x) / this.md * 60; },     // minutes since the start, at one Moon diameter an hour
  render(s) {
    const g = this.geom(s), y = g.cy + g.b;
    let o = `<defs><clipPath id="ixm"><circle cx="${f(s.x)}" cy="${f(y)}" r="${g.rm}"/></clipPath></defs>`;
    o += circ(g.cx, g.cy, g.Rp, 'pen face') + circ(g.cx, g.cy, g.Ru, 'umb face');
    o += line(20, y, 740, y, 'ix-path');
    for (const [n, x] of g.c) {
      const hit = s.x <= x + 0.01;
      o += line(x, y - 8, x, y + 8, hit ? 'ix-tick hit' : 'ix-tick') + text(x, y - 13 - (n[0] === 'P' ? 0 : 0), n, hit ? 'lbl sm ix-hit' : 'lbl sm', 'middle');
    }
    o += handle('moon', 'the Moon: left and right arrow keys move it', circ(s.x, y, g.rm, 'moon') +
      `<circle class="moon eclipsed" cx="${g.cx}" cy="${g.cy}" r="${f(g.Ru)}" clip-path="url(#ixm)" style="opacity:.85"/>` + circ(s.x, y, g.rm + 10, 'ix-grab'));
    o += text(740, 262, 'face-on · the Moon moves to the left · not to scale', 'lbl sm', 'end');
    o += text(g.cx, g.cy - g.Rp - 6, 'penumbra', 'lbl sm', 'middle') + text(g.cx, g.cy - g.Ru + 14, 'umbra', 'lbl sm ix-onumb', 'middle');
    return o;
  },
  readout(s) {
    const g = this.geom(s), t = this.tmin(s, s.x), hm = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min`;
    const seen = g.c.filter(([, x]) => s.x <= x + 0.01).map(([n, x]) => [n, this.tmin(s, x)]);
    let o = `<p><b>Time since the start:</b> ${hm(t)}</p>`;
    if (!g.c.length) return o + '<p>The Moon misses the shadow altogether on this path.</p>';
    if (!g.c.find(([n]) => n === 'U2')) o += '<p>On this path the Moon is never wholly inside the umbra: only a partial eclipse.</p>';
    o += '<p>' + (seen.length ? seen.map(([n, m]) => `<span class="ix-chip">${n} at ${hm(m)}</span>`).join(' ') : 'Drag the Moon to the left, into the shadow.') + '</p>';
    const T = Object.fromEntries(seen);
    if (T.U1 != null && T.U2 != null && T.U3 != null) {
      const r = (T.U3 - T.U1) / (T.U2 - T.U1);
      o += `<p class="ix-eq">${frac('<i>t</i><sub>3</sub> − <i>t</i><sub>1</sub>', '<i>t</i><sub>2</sub> − <i>t</i><sub>1</sub>')} = ${frac(f(T.U3 - T.U1, 0) + ' min', f(T.U2 - T.U1, 0) + ' min')} = <b>${f(r, 2)}</b></p>`
        + `<p>${s.b ? 'Off-centre, this is the length of a <i>chord</i> of the umbra in Moon diameters, not its full width. Slide the path back to the centre and compare.' : 'Through the centre this is the umbra’s width in Moon diameters (here, the drawing’s made-up size).'}</p>`;
    }
    return o;
  },
};

// ================================================================== moonrise
W['moonrise-slant'] = {
  title: 'The Moon rising at different latitudes', w: 640, h: 290,
  state: { lat: 40, u: 0 },
  sliders: [{ key: 'lat', label: 'Latitude', min: 0, max: 70, step: 1, fmt: (v) => v ? `${v}° north` : 'the equator' }],
  rm: 26,
  path(s) { const a = (90 - s.lat) * D2R, hy = 190, cx = 320; return { a, hy, cx, dx: Math.cos(a), dy: -Math.sin(a) }; },
  pos(s, u) { const p = this.path(s); return [p.cx + p.dx * u, p.hy + p.dy * u]; },
  drag(h, q, s) { const p = this.path(s); s.u = clamp((q.x - p.cx) * p.dx + (q.y - p.hy) * p.dy, -140, 150); },
  key(h, d, s) { s.u = clamp(s.u + d * 2, -140, 150); },
  render(s) {
    const p = this.path(s), rm = this.rm, L = rm / Math.sin(p.a);
    let o = line(p.cx - p.dx * 170, p.hy - p.dy * 170, p.cx + p.dx * 170, p.hy + p.dy * 170, 'ix-path');
    const [x1, y1] = this.pos(s, -L), [x2, y2] = this.pos(s, L), [x, y] = this.pos(s, s.u);
    o += circ(x, y, rm, 'moon');
    o += `<rect class="ground" x="0" y="${p.hy}" width="640" height="100"/>` + line(0, p.hy, 640, p.hy, 'horizon');
    o += circ(x1, y1, rm, 'ix-ghost') + circ(x2, y2, rm, 'ix-ghost');
    o += handle('moon', 'the Moon: arrow keys move it along its path', circ(x, y, rm, 'ix-moonedge') + circ(x, y, rm + 10, 'ix-grab'));
    o += text(x1 + rm + 6, Math.min(y1, p.hy + 40) + 4, 'mark 1', 'lbl sm onground') + text(x2 + rm + 6, y2 + 4, 'mark 2', 'lbl sm');
    o += text(12, 22, s.lat ? `${s.lat}° north, looking east` : 'on the equator, looking east', 'lbl') + text(628, 282, 'not to scale', 'lbl sm onground', 'end');
    return o;
  },
  readout(s) {
    const k = 1 / Math.cos(s.lat * D2R), y = this.pos(s, s.u)[1], top = y - this.rm, bot = y + this.rm, hy = 190;
    const where = bot <= hy ? 'Bottom edge has cleared the horizon (mark 2 is behind it).' : top <= hy ? 'Rising: partly above the horizon.' : 'Still below the horizon.';
    return `<p>${where}</p><p>From mark 1 to mark 2 the Moon travels <b>${f(k, 2)}</b> Moon diameters along its tilted path, so the rise takes <b>${f(k, 2)} times</b> as long as on the equator. ` +
      `${frac('1', 'cos(latitude)')} = ${f(k, 2)}.</p>`;
  },
};

W['lunar-day'] = {
  title: 'The extra turn: why the lunar day is longer than 24 hours', w: 640, h: 330,
  state: { step: 12 },
  sliders: [{ key: 'step', label: 'How far the Moon moves along its orbit in one day', min: 0, max: 60, step: 1, fmt: (v) => `${v}°` }],
  render(s) {
    const cx = 220, cy = 165, re = 40, R = 140, a1 = -8 * D2R, a2 = a1 + s.step * D2R, P = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    let o = circ(cx, cy, R, 'orbitc') + circ(cx, cy, re, 'earth') + text(cx, cy + 4, 'NP', 'lbl sm', 'middle', 'style="fill:#fff"');
    const m1 = P(R, a1), m2 = P(R, a2);
    o += circ(...m1, 13, 'moon faint') + circ(...m2, 13, 'moon') + text(m1[0] + 18, m1[1] + 14, 'the Moon today') + text(m2[0] + 18, m2[1] - 6, 'one day later');
    const r0 = re + 26, r1 = re + 62, tot = 2 * Math.PI + (a2 - a1), pts = (t0, t1, n) => {
      let d = ''; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, [x, y] = P(r0 + (r1 - r0) * t / tot, a1 + t); d += (i ? ' L' : 'M') + f(x) + ',' + f(y); } return d; };
    o += `<path class="arrow" d="${pts(0.05, 2 * Math.PI, 120)}"/>`;
    if (s.step > 0) o += `<path class="extra" d="${pts(2 * Math.PI, tot, 16)}"/>`;
    o += text(630, 320, 'looking down on the North Pole (NP) · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const min = s.step * 4;
    return `<p>The Earth must turn one full turn <b>plus ${s.step}°</b> (orange) to bring the Moon back overhead. ` +
      `It turns 1° in about 4 minutes, so the extra turn takes about <b>${min} minutes</b>.</p>` +
      (s.step > 30 ? '<p>(The real Moon moves much less than this in a day: slide back to find a step that matches the guide’s “about 50 minutes”.)</p>' : '');
  },
};

// =================================================================== half-moon
W['half-moon'] = {
  title: 'Sun, Earth and Moon from above: when is the Moon exactly half lit?', w: 760, h: 330,
  state: { phi: 70, D: 4 },
  sliders: [{ key: 'D', label: 'Sun’s distance (in Earth–Moon distances; drawn far too close)', min: 1.6, max: 6.5, step: 0.1, fmt: (v) => `${f(v, 1)}` }],
  E: [120, 175], r: 92,
  g(s) {
    const [ex, ey] = this.E, r = this.r, a = s.phi * D2R, M = [ex + r * Math.cos(a), ey - r * Math.sin(a)], S = [ex + s.D * r, ey];
    const ang = (u, v) => Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v), -1, 1));
    const MS = [S[0] - M[0], S[1] - M[1]], ME = [ex - M[0], ey - M[1]], EM = [M[0] - ex, M[1] - ey], ES = [S[0] - ex, S[1] - ey];
    const alpha = ang(MS, ME), theta = ang(EM, ES), k = (1 + Math.cos(alpha)) / 2;
    return { ex, ey, r, M, S, alpha, theta, k, sunDir: Math.atan2(-(MS[1]), MS[0]) };
  },
  drag(h, p, s) { const [ex, ey] = this.E; s.phi = (Math.atan2(-(p.y - ey), p.x - ex) * R2D + 360) % 360; },
  key(h, d, s) { s.phi = (s.phi + d * 0.2 + 360) % 360; },
  render(s) {
    const g = this.g(s);
    let o = circ(g.ex, g.ey, g.r, 'orbitc') + circ(g.ex, g.ey, 16, 'earth') + text(g.ex, g.ey + 34, 'Earth', 'lbl sm', 'middle');
    o += circ(...g.S, 24, 'sun') + text(g.S[0], g.S[1] + 42, 'Sun', 'lbl sm', 'middle');
    o += line(g.ex, g.ey, ...g.M, 'sight') + line(g.ex, g.ey, ...g.S, 'sight') + line(...g.M, ...g.S, 'ix-sunray');
    const half = Math.abs(g.alpha * R2D - 90) < 0.6;
    if (half) {                       // the right angle at the Moon
      const u = [(g.S[0] - g.M[0]), (g.S[1] - g.M[1])], v = [g.ex - g.M[0], g.ey - g.M[1]], nu = Math.hypot(...u), nv = Math.hypot(...v), q = 14;
      const a = [g.M[0] + u[0] / nu * q, g.M[1] + u[1] / nu * q], b = [g.M[0] + v[0] / nv * q, g.M[1] + v[1] / nv * q], c = [a[0] + v[0] / nv * q, a[1] + v[1] / nv * q];
      o += `<path class="ix-right" d="M${f(a[0])},${f(a[1])} L${f(c[0])},${f(c[1])} L${f(b[0])},${f(b[1])}"/>`;
    }
    o += handle('moon', 'the Moon: arrow keys move it round its orbit', phase(...g.M, 13, 0.5, g.sunDir) + circ(...g.M, 24, 'ix-grab'));
    // an arc for the angle at the Earth
    const aM = Math.atan2(-(g.M[1] - g.ey), g.M[0] - g.ex), rr = 34;
    o += `<path class="dim" d="M${f(g.ex + rr)},${f(g.ey)} A${rr},${rr} 0 0,${aM > 0 ? 0 : 1} ${f(g.ex + rr * Math.cos(aM))},${f(g.ey - rr * Math.sin(aM))}"/>`;
    o += text(g.ex + rr + 6, g.ey - 8, 'θ', 'lbl');
    // the phase as seen from the Earth
    o += `<rect class="ix-skybox" x="620" y="14" width="126" height="106" rx="8"/>` + phase(683, 62, 30, g.k, aM > 0 ? 0 : Math.PI) + text(683, 112, 'seen from the Earth', 'lbl sm ix-onsky', 'middle');
    o += text(750, 322, 'from above · not to scale: the Sun is really much farther', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.g(s), half = Math.abs(g.alpha * R2D - 90) < 0.6;
    return `<p>Sun–Moon angle seen from the Earth: <b>θ = ${f(g.theta * R2D, 1)}°</b> · lit: <b>${f(g.k * 100, 1)}%</b> · angle at the Moon: ${f(g.alpha * R2D, 1)}°</p>` +
      (half ? `<p class="ix-good">Exactly half lit: the angle at the Moon is 90°. Here cos θ = ${frac('Moon’s distance', 'Sun’s distance')} = ${frac('1', f(s.D, 1))}.</p>` : '<p>Drag the Moon until it is exactly half lit.</p>') +
      `<p>Predict first: with the Sun farther away, does the half Moon come at a bigger θ or a smaller one? Then slide the Sun out and find the half Moon again. What does θ approach as the Sun gets very far away?</p>`;
  },
};

// ============================================================ parallax (line, orbit)
// data-mode="line": two places on the Earth (lunar parallax, eclipse two sites); data-mode="orbit": the Earth round the Sun (stellar parallax).
W['parallax'] = {
  title: 'Parallax: a near object shifts against far ones', w: 760, h: 330,
  state: { y: 0, d: 300, mode: 'line', t: 0 },
  init(ds) { return { mode: ds.mode || 'line', a: ds.a || 'you', near: ds.near || 'near object', far: ds.far || 'far background' }; },
  sliders: [{ key: 'd', label: 'Distance of the near object', min: 120, max: 560, step: 5, fmt: (v) => `${v} units` }],
  base: 70,       // half-baseline (line) or orbit radius (orbit), drawing units
  obs(s) { return s.mode === 'orbit' ? [150 + this.base * Math.cos(s.t * D2R), 150 - this.base * Math.sin(s.t * D2R)] : [150, 150 - s.y]; },
  drag(h, p, s) { if (s.mode === 'orbit') s.t = (Math.atan2(-(p.y - 150), p.x - 150) * R2D + 360) % 360; else s.y = clamp(150 - p.y, -this.base, this.base); },
  key(h, d, s) { if (s.mode === 'orbit') s.t = (s.t + d * 2 + 360) % 360; else s.y = clamp(s.y + d * 2, -this.base, this.base); },
  hit(s, o) { const N = [150 + s.d, 150], BX = 730; return o[1] + (N[1] - o[1]) * (BX - o[0]) / (N[0] - o[0]); },
  render(s) {
    const o = this.obs(s), N = [150 + s.d, 150], BX = 730, hy = this.hit(s, o);
    let g = '';
    if (s.mode === 'orbit') g += circ(150, 150, this.base, 'orbitc') + circ(150, 150, 14, 'sun') + text(150, 182, 'Sun', 'lbl sm', 'middle');
    else g += line(150, 150 - this.base, 150, 150 + this.base, 'ix-base') + text(140, 150 + this.base + 18, 'baseline', 'lbl sm', 'end');
    for (let i = 0; i < 9; i++) { const y = 22 + i * 32; g += `<path class="ix-star" d="M${BX},${y - 5} L${BX + 2},${y - 1} L${BX + 6},${y} L${BX + 2},${y + 1} L${BX},${y + 5} L${BX - 2},${y + 1} L${BX - 6},${y} L${BX - 2},${y - 1} Z"/>`; }
    g += text(BX, 315, s.far, 'lbl sm', 'end');
    g += line(...o, BX, hy, 'sight') + circ(...N, 9, 'ix-near') + text(N[0], N[1] - 16, s.near, 'lbl sm', 'middle');
    g += circ(BX - 18, hy, 5, 'ix-near') + text(BX - 28, hy + 4, 'seen here', 'lbl sm', 'end');
    g += handle('obs', s.mode === 'orbit' ? 'the Earth: arrow keys move it round its orbit' : 'the observer: arrow keys move them along the baseline',
      (s.mode === 'orbit' ? circ(...o, 8, 'earth') : circ(...o, 7, 'dotc2')) + circ(...o, 20, 'ix-grab'));
    g += text(o[0] - 14, o[1] + (s.mode === 'orbit' ? -14 : 4), s.mode === 'orbit' ? 'Earth' : s.a, 'lbl sm', 'end');
    g += text(750, 326, 'not to scale', 'lbl sm', 'end');
    return g;
  },
  readout(s) {
    const p = 2 * Math.atan(this.base / s.d) * R2D, now = this.obs(s);
    const shift = Math.atan2(150 - now[1], s.d - (now[0] - 150)) * R2D;
    return `<p>${s.mode === 'orbit' ? 'Move the Earth round its orbit' : 'Drag the observer along the baseline'}: the near object’s place among the far ones moves${Math.abs(shift) > 0.05 ? ` (now ${f(Math.abs(shift), 1)}° from where it is seen from the ${s.mode === 'orbit' ? 'Sun' : 'middle'})` : ''}.</p>` +
      `<p>From one end of the baseline to the other it shifts by <b>${f(p, 1)}°</b> in this drawing. Make the object twice as far and the shift is about half: ` +
      `${frac('shift (radians)', '1')} ≈ ${frac('baseline', 'distance')}.</p>`;
  },
};

// ================================================================ eratosthenes
// Drawn with the figure kit (bodies.js). The Earth is drawn as a cut, with no map on purpose: the angle is exaggerated, and a
// map would put the real Alexandria at the real angle (the lab's answer).
W['eratosthenes'] = {
  title: 'Parallel sunlight on a round Earth', w: 640, h: 360,
  state: { R: 130, th: 18 },
  sliders: [{ key: 'R', label: 'Size of the Earth (drawing)', min: 70, max: 170, step: 1, fmt: (v) => `${v}` }],
  C: [230, 200],
  drag(h, p, s) { const [cx, cy] = this.C; s.th = clamp(Math.atan2(-(p.y - cy), p.x - cx) * R2D, 2, 60); },
  key(h, d, s) { s.th = clamp(s.th + d * 0.5, 2, 60); },
  render(s) {
    const k = s.$k || (s.$k = kit()); k.reset();
    const [cx, cy] = this.C, R = s.R, a = s.th * D2R, P = (r, ang) => [cx + r * Math.cos(ang), cy - r * Math.sin(ang)];
    let o = '';
    for (let i = 0; i < 9; i++) {           // sunlight from the right, parallel
      const y = 30 + i * 38, dy = y - cy;
      o += k.ray(630, y, Math.abs(dy) < R ? cx + Math.sqrt(R * R - dy * dy) : 10, y, 'light', { head: 'none' }) + k.head(596, y, Math.PI, 'light');
    }
    o += k.earth(cx, cy, R, { cut: true });
    o += k.ray(cx, cy, ...P(R, 0), 'oncut') + k.ray(cx, cy, ...P(R, a), 'oncut');
    const S = P(R, 0), A = P(R, a), st = 26;
    o += line(...S, ...P(R + st, 0), 'ix-stick') + line(...A, ...P(R + st, a), 'ix-stick');
    o += k.ray(...P(R + st, a), ...P(R + st + 60, a), 'guide');                       // the vertical at Alexandria, extended
    const top = P(R + st, a);
    o += k.ray(top[0] + 70, top[1], top[0], top[1], 'light', { width: 2.2 });       // the ray through the stick's top
    o += k.arc(cx, cy, 34, 0, s.th, { kind: 'key' }) + k.label(cx + 40, cy - 6, 'θ', { color: 'dark', halo: '#efe3cc' });
    o += k.arc(top[0], top[1], 30, 0, s.th, { kind: 'key' }) + k.label(top[0] + 34, top[1] - 10, 'θ');
    o += handle('alex', 'Alexandria: arrow keys move it along the Earth', k.marker(...A, 5.5) + circ(...A, 18, 'ix-grab'));
    o += k.label(S[0] + 6, S[1] + 18, 'Syene', { size: 'sm' }) + k.label(A[0] - 10, A[1] - 10, 'Alexandria', { size: 'sm', anchor: 'end', color: 'dark', halo: '#efe3cc' });
    o += k.note(640, 362, 'cut through the Earth · sunlight from the right · not to scale');
    return o;
  },
  readout(s) {
    const d = s.R * s.th * D2R, C = 2 * Math.PI * s.R;
    return `<p>θ = <b>${f(s.th, 1)}°</b>: the shadow angle at Alexandria and the angle at the Earth’s centre are the same, because the sunlight is parallel.</p>` +
      `<p>The cities are ${f(d, 0)} drawing units apart, ${frac(f(s.th, 1) + '°', '360°')} of the way round, so the whole way round is ${frac('360°', f(s.th, 1) + '°')} × ${f(d, 0)} = <b>${f(360 / s.th * d, 0)}</b> units ` +
      `(check: 2π × radius = ${f(C, 0)}). Make the Earth bigger with the cities the same distance apart: what happens to θ?</p>`;
  },
};

// ===================================================================== months
// Model numbers, NOT the real months: the Moon goes round in 20 model days and the Earth's motion is exaggerated.
// Drawn with the figure kit (bodies.js): the Earth seen from above the North Pole, the Moon lit from the Sun's side.
W['months'] = {
  title: 'Star to star, and full Moon to full Moon', w: 760, h: 380,
  state: { t: 0 },
  sliders: [{ key: 't', label: 'Time (model days)', min: 0, max: 30, step: 0.1, fmt: (v) => f(v, 1) }],
  play: { key: 't', rate: 3, max: 30 },
  PM: 20, EW: 3,      // the Moon: 360° in 20 model days; the Earth: 3° a model day round the Sun
  render(s) {
    const k = s.$k || (s.$k = kit()); k.reset();
    const S = [110, 350], RE = 270, psi = s.t * this.EW * D2R, E = [S[0] + RE * Math.cos(psi), S[1] - RE * Math.sin(psi)];
    const lam = s.t * 360 / this.PM * D2R, rm = 58, M = [E[0] + rm * Math.cos(lam), E[1] - rm * Math.sin(lam)];
    let o = k.path(`M${S[0] + RE},${S[1]} A${RE},${RE} 0 0,0 ${f(S[0] + RE * Math.cos(1.7))},${f(S[1] - RE * Math.sin(1.7))}`, 'orbit');
    o += k.sun(...S, 26) + k.label(S[0] + 42, S[1] + 5, 'Sun', { size: 'sm' });
    const away = Math.atan2(-(E[1] - S[1]), E[0] - S[0]);
    o += `<rect class="ix-skybox" x="618" y="40" width="128" height="100" rx="8"/>`;
    o += k.orbit(...E, rm);
    o += k.ray(E[0] + 20, E[1], 750, E[1], 'sight') + k.label(748, E[1] < 165 ? E[1] + 17 : E[1] - 7, 'to a far-off star', { size: 'sm', anchor: 'end' });   // below the line when the sky box is in the way
    o += k.ray(E[0] + 19 * Math.cos(away), E[1] - 19 * Math.sin(away), E[0] + 90 * Math.cos(away), E[1] - 90 * Math.sin(away), 'light', { head: 'none' });
    o += k.earth(...E, 16, { lat: 90, lon: 0, sun: away * R2D + 180 }) + k.label(E[0], E[1] + 3.5, 'NP', { size: 10, anchor: 'middle', color: 'white', halo: 'dark', weight: 700 });
    const kk = (1 + Math.cos(lam - away)) / 2;
    o += k.moon(...M, 11, { top: true, sun: Math.atan2(-(S[1] - M[1]), S[0] - M[0]) * R2D });
    o += k.moon(682, 82, 26, { sun: (((lam - away) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) < Math.PI ? 180 : 0, lit: kk }) +
      k.label(682, 131, 'the Moon from Earth', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    o += k.label(12, 22, 'looking down on the North Pole (NP) · model numbers, the Earth’s motion exaggerated', { size: 'sm' });
    return o;
  },
  readout(s) {
    const Psid = this.PM, Psyn = 1 / (1 / this.PM - this.EW / 360);
    const reached = (P) => s.t >= P - 0.05;
    return `<p>Model day <b>${f(s.t, 1)}</b>. The Moon has gone ${f(s.t * 360 / this.PM, 0)}° round the Earth, measured against the far-off star.</p>` +
      `<p>${reached(Psid) ? `<span class="ix-chip">back by the same star: day ${f(Psid, 1)}</span>` : 'Run time on until the Moon is back on the line to the far-off star…'} ` +
      `${reached(Psyn) ? `<span class="ix-chip">full again: day ${f(Psyn, 1)}</span>` : (reached(Psid) ? '…is it full yet? Keep going until it is.' : '')}</p>` +
      (reached(Psyn) ? `<p>The rule holds here too: ${frac('1', f(Psid, 1))} − ${frac('1', f(360 / this.EW, 0))} = ${frac('1', f(Psyn, 1))} (the “year” of this model is ${f(360 / this.EW, 0)} days).</p>` : '');
  },
};

// ============================================================== sun-moon-size
W['sun-moon-size'] = {
  title: 'Moon in front of Sun: total or annular?', w: 640, h: 230,
  state: { m: 1.0 },
  sliders: [{ key: 'm', label: 'Moon’s distance (compared with an average month)', min: 0.9, max: 1.1, step: 0.005, fmt: (v) => `× ${f(v, 3)}` }],
  render(s) {
    const rs = 70, rmn = 70 * 0.972 / s.m;     // on average the Moon looks about 3% smaller than the Sun (31.1' and 32.0')
    let o = `<rect class="ix-skybox" x="140" y="10" width="360" height="200" rx="10"/>`;
    o += circ(320, 110, rs, 'sun') + circ(320, 110, rmn, 'ix-moondark');
    o += text(320, 222, rmn >= rs ? 'total: the Moon covers the Sun' : 'annular: a ring of Sun is left', 'lbl sm', 'middle');
    return o;
  },
  readout(s) {
    const ratio = 0.972 / s.m;
    return `<p>Angular size of the Moon compared with the Sun’s: <b>${f(ratio, 3)}</b>. Both look about the same size because ${frac('Sun’s diameter', 'Moon’s diameter')} ≈ ${frac('Sun’s distance', 'Moon’s distance')}; ` +
      `a few percent either way, set by where the Moon is in its oval orbit, makes the difference between total and annular.</p>`;
  },
};

// =============================================================== moon-apsides
W['moon-apsides'] = {
  title: 'The Moon round an oval orbit', w: 760, h: 300,
  state: { nu: 30, e: 0.4 },
  sliders: [{ key: 'e', label: 'How oval (eccentricity; the real orbit is much rounder)', min: 0, max: 0.6, step: 0.01, fmt: (v) => f(v, 2) }],
  g(s) { const a = 150, F = [260, 150], r = a * (1 - s.e * s.e) / (1 + s.e * Math.cos(s.nu * D2R)); return { a, F, r, M: [F[0] - r * Math.cos(s.nu * D2R), F[1] - r * Math.sin(s.nu * D2R)] }; },
  drag(h, p, s) { const g = this.g(s); s.nu = (Math.atan2(-(p.y - g.F[1]), -(p.x - g.F[0])) * R2D + 360) % 360; },
  key(h, d, s) { s.nu = (s.nu + d * 2 + 360) % 360; },
  render(s) {
    const g = this.g(s), b = g.a * Math.sqrt(1 - s.e * s.e), C = [g.F[0] + g.a * s.e, g.F[1]];
    let o = `<ellipse class="orbitc" cx="${f(C[0])}" cy="${f(C[1])}" rx="${g.a}" ry="${f(b)}"/>` + circ(...g.F, 14, 'earth') + text(g.F[0], g.F[1] + 30, 'Earth', 'lbl sm', 'middle');
    o += text(C[0] - g.a - 6, C[1] - 8, 'perigee', 'lbl sm', 'end') + text(C[0] + g.a + 6, C[1] - 8, 'apogee');
    o += line(...g.F, ...g.M, 'sight');
    o += handle('moon', 'the Moon: arrow keys move it round its orbit', circ(...g.M, 10, 'moon') + circ(...g.M, 22, 'ix-grab'));
    o += `<rect class="ix-skybox" x="590" y="20" width="156" height="156" rx="10"/>` + circ(668, 98, Math.min(70, 26 * (g.a / g.r)), 'moon') + text(668, 168, 'its size in the sky', 'lbl sm ix-onsky', 'middle');
    o += text(750, 292, 'from above · the oval exaggerated', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.g(s), near = g.a * (1 - s.e), far = g.a * (1 + s.e);
    return `<p>Distance now: ${f(g.r / g.a, 2)} × the average. Size in the sky is ${frac('1', 'distance')}: ${f(g.a / g.r, 2)} × the average size.</p>` +
      `<p>At perigee and apogee the sizes compare as ${frac('far', 'near')} = ${frac(f(1 + s.e, 2), f(1 - s.e, 2))} = <b>${f(far / near, 2)}</b>, and ` +
      `${frac('big − small', 'big + small')} gives back e = ${f(s.e, 2)}.</p>`;
  },
};

// =========================================================== polaris-latitude
W['polaris-latitude'] = {
  title: 'Your latitude and the height of the celestial pole', w: 640, h: 320,
  state: { lat: 40 },
  sliders: [{ key: 'lat', label: 'Your latitude', min: -30, max: 90, step: 1, fmt: (v) => v >= 0 ? `${v}° N` : `${-v}° S` }],
  render(s) {
    const C = [200, 175], R = 110, a = s.lat * D2R, Y = [C[0] + R * Math.cos(a), C[1] - R * Math.sin(a)];
    let o = circ(...C, R, 'earth') + line(C[0] - R - 10, C[1], C[0] + R + 10, C[1], 'ix-radius', 'stroke-dasharray="4 3"');
    o += line(C[0], C[1] + R + 20, C[0], C[1] - R - 40, 'ix-radius') + text(C[0] + 6, C[1] - R - 30, 'axis');
    o += line(...C, ...Y, 'ix-radius');
    const t = [-Math.sin(a), -Math.cos(a)];        // the horizon at you, pointing north (screen)
    o += line(Y[0] - t[0] * 120, Y[1] - t[1] * 120, Y[0] + t[0] * 120, Y[1] + t[1] * 120, 'horizon');
    o += line(...Y, Y[0], Y[1] - 110, 'ix-pole') + text(Y[0] + 6, Y[1] - 100, 'to the celestial pole', 'lbl sm');
    o += circ(...Y, 5, 'dotc2') + text(Y[0] + 10, Y[1] + 16, 'you');
    if (s.lat > 2) { const r = 42, h0 = Math.atan2(-t[1], t[0]); o += `<path class="extra" d="M${f(Y[0] + r * Math.cos(h0))},${f(Y[1] - r * Math.sin(h0))} A${r},${r} 0 0,1 ${f(Y[0])},${f(Y[1] - r)}"/>` + text(Y[0] - 22, Y[1] - 46, `${s.lat}°`, 'lbl sm', 'end'); }
    o += `<path class="extra" d="M${f(C[0] + 30)},${f(C[1])} A30,30 0 0,${a >= 0 ? 0 : 1} ${f(C[0] + 30 * Math.cos(a))},${f(C[1] - 30 * Math.sin(a))}"/>`;
    o += text(630, 312, 'cut through the Earth · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    return s.lat < 0 ? `<p>South of the equator the north celestial pole is <b>${-s.lat}° below</b> your horizon: you can never see Polaris.</p>`
      : `<p>Your latitude is ${s.lat}°, and the celestial pole stands <b>${s.lat}°</b> above your north horizon. ${s.lat === 90 ? 'At the North Pole it is straight overhead.' : s.lat === 0 ? 'On the equator it sits on the horizon.' : ''}</p>`;
  },
};

// ---------------------------------------------------------------- start
// ================================================= GROUP A widgets (added by the A guide writer)
// ---------------------------------------------------------- obliquity (seasons and time)
// Made-up tilt and latitude (sliders); the Sun's declination is the simple model tilt × sin(season), good to a degree or so.
const gaDoyLabel = (d) => { const t = new Date(Date.UTC(2026, 0, 1) + Math.round(d) * 864e5); return t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
W['obliquity-noon'] = {
  title: 'The noon Sun through the year: tilt and latitude', w: 760, h: 345,
  state: { day: 172, tilt: 30, lat: 50 },
  sliders: [
    { key: 'day', label: 'Date', min: 0, max: 364, step: 1, fmt: (v) => gaDoyLabel(v) },
    { key: 'tilt', label: 'Tilt of the axis (made up)', min: 0, max: 40, step: 1, fmt: (v) => `${v}°` },
    { key: 'lat', label: 'Your latitude (made up)', min: 0, max: 80, step: 1, fmt: (v) => `${v}° N` },
  ],
  dec(s, day = s.day) { return s.tilt * Math.sin(2 * Math.PI * (day - 80) / 365.25); },
  render(s) {
    const dec = this.dec(s), C = [165, 170], R = 92, P = (r, a) => [C[0] + r * Math.cos(a), C[1] - r * Math.sin(a)];
    let o = '';
    for (let i = 0; i < 8; i++) { const y = 40 + i * 37, dy = y - C[1]; o += line(330, y, Math.abs(dy) < R ? C[0] + Math.sqrt(R * R - dy * dy) : 0, y, 'ix-sunray'); }
    o += text(328, 22, 'sunlight', 'lbl sm', 'end');
    o += circ(...C, R, 'earth');
    const ax = (90 - dec) * D2R;
    o += line(...P(R + 30, ax + Math.PI), ...P(R + 30, ax), 'ix-stick') + text(...P(R + 40, ax), 'N', 'lbl sm', 'middle');
    o += line(...P(R, -dec * D2R), ...P(R, Math.PI - dec * D2R), 'ix-radius');
    const me = (s.lat - dec) * D2R, Y = P(R, me);
    o += line(...C, ...Y, 'ix-radius') + line(...Y, ...P(R + 50, me), 'ix-vert');
    o += circ(...Y, 5, 'dotc2') + text(Y[0] + 8, Y[1] - 8, 'you, at noon');
    o += text(165, 336, 'cut through the Earth', 'lbl sm', 'middle');
    // the local sky, looking south
    const ox = 560, oy = 270, r = 160, alt = 90 - s.lat + dec, Q = (a, rr = r) => [ox - rr * Math.cos(a * D2R), oy - rr * Math.sin(a * D2R)];
    o += `<path d="M${ox - r},${oy} A${r},${r} 0 0,1 ${ox + r},${oy}" style="fill:none;stroke:#2e9e4f;stroke-width:2"/>`;
    for (const [d, lab] of [[s.tilt, 'June'], [0, 'equinoxes'], [-s.tilt, 'December']]) {
      const a = 90 - s.lat + d, q = Q(a);
      o += circ(...q, 9, 'ix-ghost') + text(q[0] - 14, q[1] + 4, lab, 'lbl sm', 'end');
    }
    const q = Q(alt);
    o += line(ox, oy, ...q, 'dim') + circ(...q, 13, 'sun');
    o += `<rect class="ground" x="${ox - r - 20}" y="${oy}" width="${2 * r + 40}" height="40"/>` + line(ox - r - 20, oy, ox + r + 20, oy, 'horizon');
    o += text(ox - r, oy + 24, 'south', 'lbl sm onground') + text(ox + r, oy + 24, 'north', 'lbl sm onground', 'end') + text(ox, 336, 'your sky at noon, looking south', 'lbl sm', 'middle');
    o += text(750, 22, 'made-up numbers · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const alt = 90 - s.lat + this.dec(s), hi = 90 - s.lat + s.tilt, lo = 90 - s.lat - s.tilt, fa = (a) => `${f(a, 1)}°`;
    return `<p>Noon Sun on ${gaDoyLabel(s.day)}: altitude <b>${fa(alt)}</b>${alt <= 0 ? ' (it does not rise today)' : alt > 90 ? ' (north of the zenith)' : ''}.</p>` +
      `<p>Highest noon Sun (June solstice) <span class="ix-chip">${fa(hi)}</span> lowest (December solstice) <span class="ix-chip">${fa(lo)}</span></p>` +
      `<p class="ix-eq">${frac('highest − lowest', '2')} = ${fa((hi - lo) / 2)} · ${frac('highest + lowest', '2')} = ${fa((hi + lo) / 2)}</p>` +
      `<p>Compare those two numbers with the sliders. Which one depends on the tilt? Which one on the latitude?</p>`;
  },
};

// The analemma for a place in the middle of its time zone, with a made-up tilt and a made-up oval (both sliders). Flat map, no scale.
W['analemma-model'] = {
  title: 'The Sun at clock noon through the year', w: 640, h: 380,
  state: { tilt: 30, e: 0.03, day: 0 },
  sliders: [
    { key: 'tilt', label: 'Tilt of the axis (made up)', min: 0, max: 40, step: 1, fmt: (v) => `${v}°` },
    { key: 'e', label: 'How oval the orbit (made up)', min: 0, max: 0.2, step: 0.01, fmt: (v) => v ? f(v, 2) : 'a circle' },
    { key: 'day', label: 'Date', min: 0, max: 364, step: 1, fmt: (v) => gaDoyLabel(v) },
  ],
  play: { key: 'day', rate: 40, max: 364 },
  sun(s, d) {           // [hour angle in degrees (west +), declination in degrees] at clock noon
    const M = 2 * Math.PI * (d - 3) / 365.25, e = s.e, eps = s.tilt * D2R, w = 283 * D2R;
    const nu = M + 2 * e * Math.sin(M) + 1.25 * e * e * Math.sin(2 * M), lam = nu + w, L = M + w;
    const a = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
    const H = ((L - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    return [H * R2D, Math.asin(Math.sin(eps) * Math.sin(lam)) * R2D];
  },
  xy(p) { return [320 + 8 * p[0], 190 - 3.6 * p[1]]; },          // east–west stretched
  render(s) {
    let o = `<rect class="ix-skybox" x="0" y="0" width="640" height="380" rx="8"/>` + line(320, 8, 320, 372, 'ix-vert', 'style="stroke:#2e9e4f;stroke-dasharray:none;opacity:.8"');
    o += text(326, 22, 'the meridian (due south)', 'lbl sm ix-onsky');
    for (let d = 0; d < 365; d += 5) o += circ(...this.xy(this.sun(s, d)), d % 10 ? 1.6 : 3, 'ix-dot', 'style="fill:#f4c64e;opacity:.75"');
    for (const [d, lab] of [[0, 'Jan 1'], [90, 'Apr 1'], [181, 'Jul 1'], [273, 'Oct 1']]) { const p = this.xy(this.sun(s, d)); o += text(p[0] + 14, p[1] + 4, lab, 'lbl sm ix-onsky'); }
    const p = this.xy(this.sun(s, s.day));
    o += circ(...p, 9, 'sun');
    o += text(12, 368, '← east', 'lbl sm ix-onsky') + text(628, 368, 'west →', 'lbl sm ix-onsky', 'end') + text(320, 368, 'made-up tilt and oval · east–west stretched · no scale', 'lbl sm ix-onsky', 'middle');
    return o;
  },
  readout(s) {
    const [H] = this.sun(s, s.day), m = H * 4;
    const side = Math.abs(m) < 0.5 ? 'on the meridian: a sundial agrees with the clock' : m > 0 ? 'west of the meridian (already past): a sundial is <b>ahead</b> of the clock' : 'east of the meridian (not there yet): a sundial is <b>behind</b> the clock';
    return `<p>${gaDoyLabel(s.day)}, 12:00 on the clock: the Sun is ${side}.</p>` +
      `<p>Set the oval to a circle, then the tilt to 0: which one makes the figure tall, and which ones make it wide? Is the figure 8 symmetric when only the tilt is on?</p>`;
  },
};

// Sidereal and solar days on a made-up planet with a very short year (slider), so the turns can be counted.
W['sidereal-turns'] = {
  title: 'Turns by the stars and days by the Sun', w: 700, h: 360,
  state: { N: 5, y: 0 },
  sliders: [
    { key: 'N', label: 'Year (made up)', min: 2, max: 10, step: 1, fmt: (v) => `${v} days` },
    { key: 'y', label: 'Time', min: 0, max: 1, step: 0.001, fmt: (v) => `${f(v, 3)} year` },
  ],
  play: { key: 'y', rate: 0.07, max: 1 },
  onSlide(k, s) { if (k === 'N') s.y = 0; },
  render(s) {
    const S = [350, 175], R = 130, th = 2 * Math.PI * s.y, E = [S[0] + R * Math.cos(th), S[1] - R * Math.sin(th)], re = 24;
    const phi = Math.PI + 2 * Math.PI * (s.N + 1) * s.y;
    let o = circ(...S, R, 'orbitc') + line(E[0] - re, E[1], 0, E[1], 'ix-star-line') + text(4, E[1] - 6, '← to a far-off star');
    o += circ(...S, 26, 'sun') + text(S[0], S[1] + 44, 'Sun', 'lbl sm', 'middle');
    o += line(...E, ...S, 'ix-sunray');
    o += circ(...E, re, 'earth');
    const tip = [E[0] + (re + 18) * Math.cos(phi), E[1] - (re + 18) * Math.sin(phi)];
    o += line(...E, ...tip, 'ix-stick') + circ(...tip, 4, 'dotc2');
    o += text(690, 352, 'looking down on the north pole · the planet spins and orbits counterclockwise · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const eps = 1e-6, turns = Math.floor((s.N + 1) * s.y + eps), days = Math.floor(s.N * s.y + eps);
    return `<p>The arrow is a person standing on the planet. It points at the star once every <b>turn</b>; at the Sun once every <b>day</b> (noon).</p>` +
      `<p><span class="ix-chip">turns by the star: ${turns}</span> <span class="ix-chip">noons: ${days}</span>${s.y >= 1 - eps ? ' · one whole year' : ''}</p>` +
      `<p>Run a whole year for a few different year lengths. Then predict: in the Earth’s year, how many more turns than days?</p>`;
  },
};

// ------------------------------------------------------------- precession-pole
// A sketch of the sky round the ecliptic pole (in Draco), looking up. Star places from their ecliptic coordinates, roughly; the
// pole's circle drawn with the obliquity. No years and no distances are given: only fractions of the circle.
W['precession-circle'] = {
  title: 'The pole wanders round a circle', w: 640, h: 400,
  state: { lam: 90 },
  C: [320, 200], k: 5.6,
  stars: [['Polaris', 88.6, 23.9], ['Thuban', 157.5, 23.6], ['Vega', 285.3, 28.3], ['Deneb', 335.3, 30.1], ['Alderamin', 12.8, 21.1], ['Errai', 60.1, 25.3], ['Kochab', 133.3, 17.0]],
  P(lam, p) { return [this.C[0] + this.k * p * Math.cos(lam * D2R), this.C[1] - this.k * p * Math.sin(lam * D2R)]; },
  drag(h, q, s) { s.lam = (Math.atan2(-(q.y - this.C[1]), q.x - this.C[0]) * R2D + 360) % 360; },
  key(h, d, s) { s.lam = (s.lam - d + 360) % 360; },
  render(s) {
    let o = `<rect class="ix-skybox" x="0" y="0" width="640" height="400" rx="8"/>`;
    o += `<circle cx="${this.C[0]}" cy="${this.C[1]}" r="${f(this.k * 23.44)}" style="fill:none;stroke:#e8b86a;stroke-width:1.4;stroke-dasharray:5 5"/>`;
    o += circ(...this.C, 3, 'ix-star', 'style="fill:#c9d3df"') + text(this.C[0] + 6, this.C[1] + 16, 'ecliptic pole', 'lbl sm ix-onsky');
    for (const [n, l, p] of this.stars) { const q = this.P(l, p); o += circ(...q, 4, 'ix-star', 'style="fill:#fff"') + text(q[0] + 7, q[1] - 6, n, 'lbl sm ix-onsky'); }
    const now = this.P(90, 23.44);
    o += circ(...now, 8, 'ix-ghost') + text(now[0] - 12, now[1] - 10, 'today', 'lbl sm ix-onsky', 'end');
    const q = this.P(s.lam, 23.44);
    o += handle('pole', 'the celestial pole: arrow keys move it round the circle', circ(...q, 7, 'ix-near') + circ(...q, 20, 'ix-grab'));
    o += text(630, 390, 'looking up · star places sketched, roughly', 'lbl sm ix-onsky', 'end');
    return o;
  },
  readout(s) {
    let d = ((90 - s.lam) % 360 + 360) % 360;
    const back = d > 180, deg = back ? 360 - d : d;
    let best = null, bd = 1e9;
    for (const [n, l, p] of this.stars) { const a = this.P(l, p), b = this.P(s.lam, 23.44), dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dd < bd) { bd = dd; best = n; } }
    return `<p>Drag the pole (gold dot) round the circle. It moves clockwise as time goes on.</p>` +
      `<p>${deg < 0.5 ? 'The pole is where it is today.' : `${f(deg, 0)}° round the circle ${back ? 'into the past' : 'into the future'}: ${frac(f(deg, 0) + '°', '360°')} of one full cycle.`} ` +
      `${bd < 22 ? `The nearest bright star in this sketch is <b>${best}</b>.` : 'No bright star in this sketch is close to the pole here.'}</p>`;
  },
};

// ------------------------------------------------------------- canopus
// A made-up southern star (declination slider) seen from two made-up latitudes (drag the two places).
W['canopus-star'] = {
  title: 'A southern star from two latitudes', w: 700, h: 380,
  state: { dec: -45, a: 40, b: 15 },
  sliders: [{ key: 'dec', label: 'The star’s declination (made up)', min: -70, max: -20, step: 1, fmt: (v) => `${v}°` }],
  C: [240, 190], R: 120,
  drag(h, q, s) { s[h] = clamp(Math.round(Math.atan2(-(q.y - this.C[1]), q.x - this.C[0]) * R2D), -10, 80); },
  key(h, d, s) { s[h] = clamp(s[h] + d, -10, 80); },
  render(s) {
    const [cx, cy] = this.C, R = this.R, u = [Math.cos(s.dec * D2R), -Math.sin(s.dec * D2R)], n = [-u[1], u[0]];
    const P = (r, a) => [cx + r * Math.cos(a * D2R), cy - r * Math.sin(a * D2R)];
    let o = '';
    for (let k = -5; k <= 6; k++) {
      const x0 = cx + n[0] * k * 30 + u[0] * 700, y0 = cy + n[1] * k * 30 + u[1] * 700;
      const b = (x0 - cx) * u[0] + (y0 - cy) * u[1], c = (x0 - cx) ** 2 + (y0 - cy) ** 2 - R * R, disc = b * b - c, t = disc > 0 ? b - Math.sqrt(disc) : 900;
      o += line(x0, y0, x0 - u[0] * t, y0 - u[1] * t, 'ix-star-line', 'style="stroke:#7d8fb3;stroke-dasharray:none;opacity:.55"');
    }
    o += text(690, 372, 'starlight: parallel rays from far to the south', 'lbl sm', 'end');
    o += circ(cx, cy, R, 'earth') + line(cx - R, cy, cx + R, cy, 'ix-radius', 'style="stroke:#fff"') + text(cx - R + 6, cy - 6, 'equator', 'lbl sm', 'start', 'style="fill:#fff"');
    for (const [h, lab] of [['a', 'place A'], ['b', 'place B']]) {
      const lat = s[h], Y = P(R, lat), hz = [Math.sin(lat * D2R), Math.cos(lat * D2R)], alt = 90 - lat + s.dec;
      o += line(cx, cy, ...Y, 'ix-radius', 'style="stroke:#fff"');
      o += line(Y[0] - hz[0] * 50, Y[1] - hz[1] * 50, Y[0] + hz[0] * 90, Y[1] + hz[1] * 90, 'horizon', 'style="stroke:var(--f-ink);stroke-width:1.6"');
      if (alt > 0) {
        o += line(...Y, Y[0] + u[0] * 110, Y[1] + u[1] * 110, 'ix-sunray ix-strong', 'style="stroke:#d9a400"');
        const ah = Math.atan2(-hz[1], hz[0]), au = Math.atan2(-u[1], u[0]), rr = 58;
        o += `<path class="extra" style="stroke-width:2" d="M${f(Y[0] + rr * Math.cos(ah))},${f(Y[1] - rr * Math.sin(ah))} A${rr},${rr} 0 0,0 ${f(Y[0] + rr * Math.cos(au))},${f(Y[1] - rr * Math.sin(au))}"/>`;
      }
      o += handle(h, `${lab}: arrow keys move it north and south`, circ(...Y, 6, 'dotc2') + circ(...Y, 18, 'ix-grab'));
      o += text(Y[0] - 12, Y[1] - 10, lab, 'lbl', 'end', 'style="paint-order:stroke;stroke:var(--paper);stroke-width:5px;stroke-linejoin:round"');
    }
    o += text(12, 22, 'cut through the Earth, north up · made-up numbers · not to scale', 'lbl sm');
    return o;
  },
  readout(s) {
    const alt = (lat) => 90 - lat + s.dec, show = (lat) => alt(lat) > 0 ? `${f(alt(lat), 0)}° up` : '<b>never rises</b>';
    const both = alt(s.a) > 0 && alt(s.b) > 0;
    return `<p>On the meridian, the star stands: at place A (latitude ${s.a}°) ${show(s.a)}; at place B (latitude ${s.b}°) ${show(s.b)}.</p>` +
      (both ? `<p>Difference of the altitudes: <b>${f(Math.abs(alt(s.a) - alt(s.b)), 0)}°</b>. Difference of the latitudes: <b>${Math.abs(s.a - s.b)}°</b>.</p>`
        : '<p>Drag the place where the star never rises south until the star just skims its horizon.</p>');
  },
};
// ================================================= end GROUP A

// ================================================= GROUP B widgets (added by the B guide writer)
// All these use made-up model planets and moons (none has the period, orbit or angle a lab measures).
const PLANET = 'style="fill:#c8643c;stroke:#8a3a1c;stroke-width:1"', JUPST = 'style="fill:#d6b98a;stroke:#8f7650;stroke-width:1"';
const ang360 = (a) => ((a % 360) + 360) % 360;

// =================================================================== synodic
W['synodic'] = {
  title: 'The Earth and a model planet going round the Sun', w: 760, h: 360,
  state: { t: 0, pi: 6 },
  P: [0.4, 0.55, 0.75, 1.5, 2, 2.5, 3, 4, 6],
  sliders: [
    { key: 'pi', label: 'Planet’s period P', min: 0, max: 8, step: 1, fmt: (v) => `${W.synodic.P[v]} years` },
    { key: 't', label: 'Time (years)', min: 0, max: 8, step: 0.01, fmt: (v) => f(v, 2) },
  ],
  play: { key: 't', rate: 0.5, max: 8 },
  onSlide(k, s) { if (k === 'pi') s.t = 0; },
  g(s) {
    const P = this.P[s.pi], a = Math.pow(P, 2 / 3), u = 150 / Math.max(1, a), S = 1 / Math.abs(1 - 1 / P);
    return { P, a, u, S, inner: P < 1, C: [200, 180] };
  },
  render(s) {
    const g = this.g(s), [cx, cy] = g.C, aE = 360 * s.t * D2R, aP = 360 * s.t / g.P * D2R;
    const E = [cx + g.u * Math.cos(aE), cy - g.u * Math.sin(aE)], Q = [cx + g.u * g.a * Math.cos(aP), cy - g.u * g.a * Math.sin(aP)];
    let o = circ(cx, cy, g.u, 'orbitc') + circ(cx, cy, g.u * g.a, 'orbitc') + circ(cx, cy, 16, 'sun');
    o += line(cx, cy, cx + 170, cy, 'ix-star-line') + text(cx + 172, cy + 4, 'start line');
    const lined = Math.abs(Math.sin((aE - aP) / 2)) < 0.03;
    o += line(cx, cy, ...(g.a > 1 ? Q : E), lined ? 'ix-sunray ix-strong' : 'sight', lined ? '' : 'style="opacity:.5"');
    o += circ(...E, 8, 'earth') + text(E[0] + 10, E[1] - 8, 'Earth') + `<circle cx="${f(Q[0])}" cy="${f(Q[1])}" r="8" ${PLANET}/>` + text(Q[0] + 10, Q[1] + 16, 'planet');
    // lap counters on the right
    const lE = s.t, lP = s.t / g.P;
    o += text(420, 60, 'Laps so far', 'lbl');
    const bar = (y, n, lab, cls) => { let b = text(420, y - 6, `${lab}: ${f(n, 2)}`); b += `<rect x="420" y="${y}" width="${f(Math.min(1, n / 8) * 320)}" height="12" class="${cls}"/>`; return b; };
    o += bar(100, lE, 'the Earth', 'earth') + `<g>${bar(150, lP, 'the planet', 'ix-near')}</g>`;
    o += text(420, 200, `difference: ${f(Math.abs(lE - lP), 2)} laps`, 'lbl');
    for (let k = 1; k * g.S <= 8; k++) o += line(420 + k * g.S / 8 * 320, 222, 420 + k * g.S / 8 * 320, 232, s.t >= k * g.S - 0.005 ? 'ix-tick hit' : 'ix-tick');
    o += line(420, 227, 740, 227, 'ix-path') + text(420, 250, g.inner ? 'ticks: inferior conjunctions (Sun, planet, Earth in a line)' : 'ticks: oppositions (Sun, Earth, planet in a line)');
    o += text(750, 352, 'from above · model planets · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.g(s), n = Math.floor(s.t / g.S + 0.0025), ev = g.inner ? 'inferior conjunction' : 'opposition';
    let o = `<p>Year <b>${f(s.t, 2)}</b>. ${n ? `<span class="ix-chip">${n} ${ev}${n > 1 ? 's' : ''} after the start</span>` : `Run time on until the next ${ev}, when the three are in a line again.`}</p>`;
    if (n) {
      o += `<p>${ev[0].toUpperCase() + ev.slice(1)}s come every <b>S = ${f(g.S, 3)} years</b>: in that time the ${g.inner ? 'planet' : 'Earth'} gains exactly one lap on the ${g.inner ? 'Earth' : 'planet'}.</p>`;
      o += g.inner ? `<p class="ix-eq">${frac('1', 'P')} = ${frac('1', '1 yr')} + ${frac('1', 'S')} = 1 + ${frac('1', f(g.S, 3))} = ${f(1 + 1 / g.S, 3)}, so P = ${f(1 / (1 + 1 / g.S), 2)} years ✓</p>`
        : `<p class="ix-eq">${frac('1', 'P')} = ${frac('1', '1 yr')} − ${frac('1', 'S')} = 1 − ${frac('1', f(g.S, 3))} = ${f(1 - 1 / g.S, 3)}, so P = ${f(1 / (1 - 1 / g.S), 2)} years ✓</p>`;
    }
    return o + '<p>Try a slow planet (6 years) and a fast one (1.5 years): which has the shorter synodic period? Why does a very slow planet come to opposition about once a year?</p>';
  },
};

// ================================================================ retrograde
W['retrograde'] = {
  title: 'The Earth overtakes a model outer planet', w: 760, h: 360,
  state: { t: -0.5, ri: 1 },
  R: [1.3, 1.8, 2.5, 3.5, 5],
  sliders: [
    { key: 'ri', label: 'Planet’s orbit', min: 0, max: 4, step: 1, fmt: (v) => `${W.retrograde.R[v]} au` },
    { key: 't', label: 'Years from opposition', min: -0.5, max: 0.5, step: 0.005, fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v), 3) },
  ],
  play: { key: 't', rate: 0.12, max: 0.5 },
  onSlide(k, s) { if (k === 'ri') s.t = -0.5; },
  pos(r, t) { const P = Math.pow(r, 1.5), aE = 2 * Math.PI * t, aP = 2 * Math.PI * t / P; return [[Math.cos(aE), Math.sin(aE)], [r * Math.cos(aP), r * Math.sin(aP)]]; },
  lam(r, t) { const [E, Q] = this.pos(r, t); return Math.atan2(Q[1] - E[1], Q[0] - E[0]) * R2D; },     // the planet's direction from the Earth (degrees, increasing eastward)
  stations(r) {        // the two times the planet stands still against the stars (model)
    const out = []; let prev = null;
    for (let t = -0.5; t <= 0.5; t += 0.0005) { const d = this.lam(r, t + 0.0005) - this.lam(r, t); if (prev != null && Math.sign(d) !== Math.sign(prev)) out.push(t); prev = d; }
    return out;
  },
  render(s) {
    const r = this.R[s.ri], u = Math.min(70, 150 / r), C = [190, 180], [E, Q] = this.pos(r, s.t);
    const sc = (p) => [C[0] + u * p[0], C[1] - u * p[1]], e = sc(E), q = sc(Q);
    let o = circ(...C, u, 'orbitc') + circ(...C, u * r, 'orbitc') + circ(...C, 12, 'sun');
    const dx = q[0] - e[0], dy = q[1] - e[1], L = Math.hypot(dx, dy);
    o += line(...e, e[0] + dx / L * 420, e[1] + dy / L * 420, 'sight');
    o += circ(...e, 7, 'earth') + text(e[0] - 10, e[1] + 4, 'Earth', 'lbl sm', 'end') + `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="7" ${PLANET}/>`;
    // the sky strip: the planet's direction from the Earth against the far stars, east to the left; the track slopes down with time
    const X0 = 600, Y0 = 70;
    let lo = Infinity, hi = -Infinity; for (let t = -0.5; t <= 0.5; t += 0.01) { const l = this.lam(r, t); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    const mid = (lo + hi) / 2, k = 260 / Math.max(10, hi - lo), X = (l) => X0 - (l - mid) * k;
    o += `<rect class="ix-skybox" x="455" y="40" width="290" height="250" rx="8"/>`;
    for (let i = 0; i < 26; i++) { const x = 465 + ((i * 97) % 270), y = 52 + ((i * 53) % 228); o += circ(x, y, 1.2, 'ix-star'); }
    let d = '';
    for (let t = -0.5; t <= s.t + 1e-9; t += 0.005) d += (d ? ' L' : 'M') + f(X(this.lam(r, t))) + ',' + f(Y0 + (t + 0.5) * 200);
    o += `<path d="${d}" style="fill:none;stroke:#e9a38a;stroke-width:2"/>`;
    o += `<circle cx="${f(X(this.lam(r, s.t)))}" cy="${f(Y0 + (s.t + 0.5) * 200)}" r="5" ${PLANET}/>`;
    o += text(465, 284, '← east', 'lbl sm ix-onsky') + text(735, 284, 'west →', 'lbl sm ix-onsky', 'end');
    o += text(600, 30, 'the planet against the stars', 'lbl sm', 'middle');
    o += text(750, 312, 'track drawn sloping down with time so the turn-backs show', 'lbl sm', 'end');
    o += text(750, 352, 'from above, the Earth and the planet going counterclockwise · model planet · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const r = this.R[s.ri], st = this.stations(r), d1 = this.lam(r, s.t + 0.001) - this.lam(r, s.t);
    let o = `<p>${s.t < -0.001 ? `${f(-s.t * 365.25, 0)} days before opposition` : s.t > 0.001 ? `${f(s.t * 365.25, 0)} days after opposition` : '<b>Opposition</b>: Sun, Earth and planet in a line'}. ` +
      `The planet is moving <b>${d1 > 0 ? 'eastward (forward, the usual way)' : 'westward: retrograde'}</b> against the stars.</p>`;
    if (st.length === 2) {
      const arc = Math.abs(this.lam(r, st[0]) - this.lam(r, st[1]));
      o += `<p>For this model planet it stands still ${f(-st[0] * 365.25, 0)} days before opposition and ${f(st[1] * 365.25, 0)} days after, and goes backward for <b>${f((st[1] - st[0]) * 365.25, 0)} days</b>, through <b>${f(arc, 1)}°</b>. ` +
        `Try a farther planet: is its backward arc bigger or smaller? Its backward stretch longer or shorter?</p>`;
    }
    return o;
  },
};

// ================================================================ elongation
W['elongation'] = {
  title: 'An inner planet seen from the Earth', w: 760, h: 400,
  state: { th: 120, ri: 2 },
  R: [0.25, 0.35, 0.5, 0.6, 0.8, 0.9],
  sliders: [{ key: 'ri', label: 'Planet’s orbit', min: 0, max: 5, step: 1, fmt: (v) => `${W.elongation.R[v]} au` }],
  C: [260, 185], U: 180,
  g(s) {
    const r = this.R[s.ri], [cx, cy] = this.C, U = this.U, a = s.th * D2R;
    const S = [cx, cy], E = [cx, cy + U], Q = [cx + r * U * Math.cos(a), cy - r * U * Math.sin(a)];
    const v1 = [S[0] - E[0], S[1] - E[1]], v2 = [Q[0] - E[0], Q[1] - E[1]];
    const ang = (u, v) => Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v), -1, 1));
    const eps = ang(v1, v2), atP = ang([S[0] - Q[0], S[1] - Q[1]], [E[0] - Q[0], E[1] - Q[1]]);
    return { r, S, E, Q, eps, atP, dist: Math.hypot(...v2) / U, k: (1 + Math.cos(atP)) / 2, east: Q[0] < S[0] };
  },
  drag(h, p, s) { const [cx, cy] = this.C; s.th = (Math.atan2(-(p.y - cy), p.x - cx) * R2D + 360) % 360; },
  key(h, d, s) { s.th = (s.th + d * 0.25 + 360) % 360; },
  render(s) {
    const g = this.g(s), U = this.U;
    let o = circ(...g.S, g.r * U, 'orbitc') + line(...g.E, ...g.S, 'dim') + line(...g.E, g.E[0] + (g.Q[0] - g.E[0]) * 1.6, g.E[1] + (g.Q[1] - g.E[1]) * 1.6, 'sight');
    o += circ(...g.S, 16, 'sun') + circ(...g.E, 9, 'earth') + text(g.E[0] + 14, g.E[1] + 5, 'Earth');
    if (Math.abs(g.atP * R2D - 90) < 0.6) {
      const u = [(g.S[0] - g.Q[0]), (g.S[1] - g.Q[1])], v = [g.E[0] - g.Q[0], g.E[1] - g.Q[1]], nu = Math.hypot(...u), nv = Math.hypot(...v), q = 12;
      const a = [g.Q[0] + u[0] / nu * q, g.Q[1] + u[1] / nu * q], b = [g.Q[0] + v[0] / nv * q, g.Q[1] + v[1] / nv * q], c = [a[0] + v[0] / nv * q, a[1] + v[1] / nv * q];
      o += `<path class="ix-right" d="M${f(a[0])},${f(a[1])} L${f(c[0])},${f(c[1])} L${f(b[0])},${f(b[1])}"/>`;
    }
    const aQ = Math.atan2(-(g.Q[1] - g.E[1]), g.Q[0] - g.E[0]) * R2D, rr = 50;
    o += `<path class="extra" d="M${f(g.E[0])},${f(g.E[1] - rr)} A${rr},${rr} 0 0,${aQ < 90 ? 1 : 0} ${f(g.E[0] + rr * Math.cos(aQ * D2R))},${f(g.E[1] - rr * Math.sin(aQ * D2R))}"/>`;
    o += handle('pl', 'the planet: arrow keys move it round its orbit', phase(...g.Q, 8, 0.5, Math.atan2(-(g.S[1] - g.Q[1]), g.S[0] - g.Q[0])) + circ(...g.Q, 20, 'ix-grab'));
    // the view from the Earth: east on the left, the lit side toward the Sun
    const rad = Math.min(46, 10 / g.dist);
    o += `<rect class="ix-skybox" x="520" y="30" width="226" height="170" rx="8"/>` + phase(633, 110, rad, g.k, g.east ? 0 : Math.PI);
    o += text(633, 190, 'through a telescope', 'lbl sm ix-onsky', 'middle') + text(530, 48, 'east', 'lbl sm ix-onsky') + text(736, 48, 'west', 'lbl sm ix-onsky', 'end');
    o += text(750, 392, 'from above · model orbits · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.g(s), right = Math.abs(g.atP * R2D - 90) < 0.6;
    return `<p>Angle from the Sun, seen from the Earth: <b>ε = ${f(g.eps * R2D, 1)}°</b> ${g.east ? '(east of the Sun: an evening star)' : '(west of the Sun: a morning star)'} · angle at the planet: ${f(g.atP * R2D, 1)}° · lit: ${f(g.k * 100, 0)}% · distance from the Earth: ${f(g.dist, 2)} au</p>` +
      (right ? `<p class="ix-good">The sight line grazes the orbit: a right angle at the planet, and ε is as big as it gets. sin ε = sin ${f(g.eps * R2D, 1)}° = ${f(Math.sin(g.eps), 3)}, the orbit’s radius in au.</p>`
        : '<p>Drag the planet round. Where is ε biggest? How lit is the planet there, and how lit is it when it is far beyond the Sun?</p>');
  },
};

// =============================================================== kepler-mars
// A model Mars 2 au from the Sun; the Earth's second place 60 degrees short of two laps (made-up numbers, not Mars's).
W['kepler-tri'] = {
  title: 'Two sight lines a Mars year apart', w: 760, h: 380,
  state: { a1: 330 },
  C: [300, 195], U: 88, M: [2.0 * Math.cos(115 * D2R), 2.0 * Math.sin(115 * D2R)], GAP: 60,
  g(s) {
    const [cx, cy] = this.C, U = this.U, sc = (p) => [cx + U * p[0], cy - U * p[1]];
    const e1 = [Math.cos(s.a1 * D2R), Math.sin(s.a1 * D2R)], e2 = [Math.cos((s.a1 - this.GAP) * D2R), Math.sin((s.a1 - this.GAP) * D2R)];
    const dir = (e) => Math.atan2(this.M[1] - e[1], this.M[0] - e[0]);
    const elong = (e) => { const a = dir(e), b = Math.atan2(-e[1], -e[0]); let d = Math.abs(a - b) * R2D % 360; return d > 180 ? 360 - d : d; };
    let cross = Math.abs(dir(e1) - dir(e2)) * R2D % 180; if (cross > 90) cross = 180 - cross;
    const meet = (d1, d2) => {        // crossing of the line from e1 at angle d1 and from e2 at angle d2
      const u = [Math.cos(d1), Math.sin(d1)], v = [Math.cos(d2), Math.sin(d2)], den = u[0] * v[1] - u[1] * v[0];
      if (Math.abs(den) < 1e-9) return null;
      const t = ((e2[0] - e1[0]) * v[1] - (e2[1] - e1[1]) * v[0]) / den; return [e1[0] + t * u[0], e1[1] + t * u[1]];
    };
    let err = 0; const h = 0.5 * D2R;
    for (const [a, b] of [[h, h], [h, -h], [-h, h], [-h, -h]]) { const m = meet(dir(e1) + a, dir(e2) + b); err = Math.max(err, m ? Math.hypot(m[0] - this.M[0], m[1] - this.M[1]) : 99); }
    return { sc, e1, e2, el1: elong(e1), el2: elong(e2), cross, err };
  },
  drag(h, p, s) { const [cx, cy] = this.C; s.a1 = (Math.atan2(-(p.y - cy), p.x - cx) * R2D + 360) % 360; },
  key(h, d, s) { s.a1 = (s.a1 + d + 360) % 360; },
  render(s) {
    const g = this.g(s), S = this.C, M = g.sc(this.M), E1 = g.sc(g.e1), E2 = g.sc(g.e2);
    let o = circ(...S, this.U, 'orbitc') + circ(...S, this.U * 2, 'orbitc', 'style="opacity:.5"') + circ(...S, 14, 'sun');
    for (const E of [E1, E2]) {
      const dx = M[0] - E[0], dy = M[1] - E[1], L = Math.hypot(dx, dy);
      o += line(...E, ...S, 'dim', 'style="opacity:.6"') + line(E[0] - dx / L * 60, E[1] - dy / L * 60, E[0] + dx / L * 600, E[1] + dy / L * 600, 'sight');
    }
    o += `<circle cx="${f(M[0])}" cy="${f(M[1])}" r="8" ${PLANET}/>` + text(M[0] + 12, M[1] - 8, 'Mars (model)');
    o += handle('e1', 'the Earth on date 1: arrow keys move it round its orbit', circ(...E1, 8, 'earth') + circ(...E1, 20, 'ix-grab')) + text(E1[0] + 12, E1[1] + 18, 'E1: date 1', 'lbl');
    o += circ(...E2, 8, 'earth') + text(E2[0] + 12, E2[1] + 18, 'E2: one Mars year later');
    o += text(750, 372, 'from above · model Mars and model gap of 60°, not the real ones · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.g(s), bad = g.cross < 10;
    return `<p>Sun to Mars in the sky: <b>${f(g.el1, 1)}°</b> from E1, <b>${f(g.el2, 1)}°</b> from E2. The two sight lines meet at <b>${f(g.cross, 1)}°</b>.</p>` +
      `<p>If each direction were off by just 0.5°, the crossing could move by up to <b>${g.err > 9 ? 'a huge distance' : f(g.err, 2) + ' au'}</b> (Mars is ${f(Math.hypot(...this.M), 1)} au from the Sun here).</p>` +
      (bad ? '<p class="ix-good">The sight lines are nearly parallel: a tiny error moves the crossing a long way. Choose dates where they cross more squarely.</p>' : '<p>Drag E1 round. Where are the sight lines nearly parallel? Where is Mars then, seen from the Earth?</p>');
  },
};

// The law of areas on a model orbit (eccentricity exaggerated; Mars's is far smaller).
W['kepler-areas'] = {
  title: 'Equal areas in equal times', w: 760, h: 320,
  state: { t: 0.05, e: 0.4 },
  sliders: [
    { key: 'e', label: 'Eccentricity', min: 0, max: 0.7, step: 0.01, fmt: (v) => f(v, 2) },
    { key: 't', label: 'Time (periods)', min: 0, max: 1, step: 0.005, fmt: (v) => f(v, 3) },
  ],
  play: { key: 't', rate: 0.08, max: 1 },
  DT: 1 / 12, A: 150, F: [330, 160],
  at(e, t) {          // Kepler's equation: mean anomaly -> position relative to the focus (Sun)
    const Mn = 2 * Math.PI * t; let E = Mn; for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - Mn) / (1 - e * Math.cos(E));
    return [this.A * (Math.cos(E) - e), this.A * Math.sqrt(1 - e * e) * Math.sin(E)];
  },
  wedge(e, t0, cls) {
    const [fx, fy] = this.F; let d = `M${fx},${fy}`;
    for (let i = 0; i <= 30; i++) { const [x, y] = this.at(e, t0 + this.DT * i / 30); d += ` L${f(fx + x)},${f(fy - y)}`; }
    return `<path d="${d} Z" style="fill:${cls};opacity:.45;stroke:none"/>`;
  },
  render(s) {
    const [fx, fy] = this.F, a = this.A, b = a * Math.sqrt(1 - s.e * s.e);
    let o = `<ellipse class="orbitc" cx="${f(fx - a * s.e)}" cy="${fy}" rx="${a}" ry="${f(b)}"/>`;
    o += this.wedge(s.e, 0, '#d2691e') + this.wedge(s.e, s.t, 'var(--accent)');
    o += circ(fx, fy, 10, 'sun');
    const [x, y] = this.at(s.e, s.t), [x2, y2] = this.at(s.e, s.t + this.DT);
    o += line(fx, fy, fx + x, fy - y, 'dim') + line(fx, fy, fx + x2, fy - y2, 'dim');
    o += `<circle cx="${f(fx + x2)}" cy="${f(fy - y2)}" r="7" ${PLANET}/>`;
    o += text(fx + a * (1 - s.e) + 8, fy + 18, 'nearest the Sun') + text(fx - a * (1 + s.e) - 8, fy + 18, 'farthest', 'lbl sm', 'end');
    o += text(750, 312, `orange: the first twelfth of a period · the other wedge: a twelfth from now on · model orbit, oval exaggerated`, 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const p = (t) => this.at(s.e, t), [x1, y1] = p(s.t), [x2, y2] = p(s.t + this.DT);
    const dth = Math.acos(clamp((x1 * x2 + y1 * y2) / Math.hypot(x1, y1) / Math.hypot(x2, y2), -1, 1)) * R2D;
    const area = (t0) => { let A = 0; for (let i = 0; i < 200; i++) { const [a1, b1] = p(t0 + this.DT * i / 200), [a2, b2] = p(t0 + this.DT * (i + 1) / 200); A += (a1 * b2 - a2 * b1) / 2; } return A; };
    const A0 = area(0);
    return `<p>In this twelfth of a period the planet turns <b>${f(dth, 1)}°</b> round the Sun (30.0° would be steady motion), and sweeps an area <b>${f(area(s.t) / A0, 3)}</b> times the orange one.</p>` +
      '<p>The angle changes as the planet goes round; the area does not. That is Kepler’s second law.</p>';
  },
};

// ============================================================== jupiter-mass
// A made-up moon: greatest elongation 400″ from a planet 4 au away, period 6 days.
W['jupiter-moons'] = {
  title: 'A moon going round Jupiter, seen from the Earth', w: 760, h: 340,
  state: { t: 0.6 },
  sliders: [{ key: 't', label: 'Time (days)', min: 0, max: 15, step: 0.05, fmt: (v) => f(v, 2) }],
  play: { key: 't', rate: 1.5, max: 15 },
  T: 6, TH: 400,
  render(s) {
    const ph = 2 * Math.PI * s.t / this.T, J = [150, 140], a = 90, m = [J[0] + a * Math.cos(ph), J[1] - a * Math.sin(ph)];
    let o = text(150, 22, 'from above', 'lbl', 'middle') + circ(...J, a, 'orbitc') + `<circle cx="${J[0]}" cy="${J[1]}" r="18" ${JUPST}/>` + circ(...m, 6, 'moon');
    o += text(150, 262, 'to the Earth, far away ↓', 'lbl sm', 'middle');
    // the Earth's view: x offset only; seen from below the drawing, its left is east in our sky
    const X0 = 520, Y0 = 70, k = 0.32, off = -this.TH * Math.cos(ph), behind = Math.sin(ph) > 0 && Math.abs(off) < 30;      // off: how far east of Jupiter
    o += `<rect class="ix-skybox" x="320" y="30" width="400" height="80" rx="8"/>` + `<circle cx="${X0}" cy="${Y0}" r="9" ${JUPST}/>`;
    if (!behind) o += circ(X0 - off * k, Y0, 3.5, 'moon');
    o += text(330, 104, 'east', 'lbl sm ix-onsky') + text(710, 104, 'west', 'lbl sm ix-onsky', 'end') + text(520, 22, 'from the Earth', 'lbl', 'middle');
    // the graph of the offset against time
    const gx = 330, gy = 220, gw = 400, gh = 60, X = (t) => gx + t / 15 * gw, Y = (v) => gy - v / this.TH * gh;
    o += line(gx, gy, gx + gw, gy, 'dim') + line(gx, gy - gh - 6, gx, gy + gh + 6, 'dim') + text(gx - 6, gy - gh + 4, '+400″', 'lbl sm', 'end') + text(gx - 6, gy + gh + 4, '−400″', 'lbl sm', 'end');
    let d = ''; for (let t = 0; t <= s.t + 1e-9; t += 0.05) d += (d ? ' L' : 'M') + f(X(t)) + ',' + f(Y(-this.TH * Math.cos(2 * Math.PI * t / this.T)));
    o += `<path d="${d}" style="fill:none;stroke:#d2691e;stroke-width:2"/>` + text(gx + gw, gy + gh + 22, 'time (days)', 'lbl sm', 'end') + text(gx + 4, gy - gh - 10, 'east of Jupiter (+) or west (−)');
    o += text(750, 332, 'a made-up moon · not to scale', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const off = -this.TH * Math.cos(2 * Math.PI * s.t / this.T);
    return `<p>Day <b>${f(s.t, 2)}</b>: the moon is <b>${f(Math.abs(off), 0)}″ ${off >= 0 ? 'east' : 'west'}</b> of Jupiter.</p>` +
      '<p>Run it and watch the graph. Where is the moon in its orbit when it is farthest from Jupiter in our sky? How long from one eastern greatest elongation to the next?</p>';
  },
};
// ================================================= end GROUP B

// ================================================= GROUP C widgets (added by the C guide writer)
// Model numbers throughout: none of these figures shows a value that a lab measures.
const gcArrow = (id, cls = 'ahead') => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="${cls}"/></marker></defs>`;

// --------------------------------------------------------- venus-transit-1769: Halley's chords
// The Sun's face, north up. The northern observer sees Venus shifted south, the southern one north. The shift is a made-up,
// hugely exaggerated fraction of the Sun's radius, inversely proportional to the model "size of the solar system".
W['transit-chords'] = {
  title: 'Two observers, two chords across the Sun', w: 760, h: 320,
  state: { x: 140, b: 0.4, au: 1 },
  sliders: [
    { key: 'b', label: 'Venus’s path: how far north of the Sun’s centre (Sun radii)', min: -0.8, max: 0.8, step: 0.02, fmt: (v) => v ? `${v > 0 ? '+' : '−'}${f(Math.abs(v), 2)}` : 'through the centre' },
    { key: 'au', label: 'Size of the solar system (model: × the drawing’s)', min: 0.5, max: 2, step: 0.05, fmt: (v) => `× ${f(v, 2)}` },
  ],
  C: [300, 160], R: 130, r: 7,
  g(s) {
    const [cx, cy] = this.C, R = this.R, r = this.r, sh = 0.24 * R / s.au, y0 = cy - s.b * R;
    const paths = [['north', y0 + sh / 2, '#c98a12'], ['south', y0 - sh / 2, '#3f78c4']].map(([who, y, col]) => {
      const q = (R - r) ** 2 - (y - cy) ** 2;
      return { who, y, col, half: q > 0 ? Math.sqrt(q) : null };
    });
    return { cx, cy, R, r, sh, paths };
  },
  drag(h, p, s) { s.x = clamp(p.x, 120, 480); },
  key(h, d, s) { s.x = clamp(s.x + d * 2, 120, 480); },
  render(s) {
    const g = this.g(s);
    let o = `<rect class="ix-skybox" x="120" y="4" width="360" height="300" rx="10"/>` + circ(g.cx, g.cy, g.R, 'sun');
    o += text(g.cx, 22, 'north', 'lbl sm ix-onsky', 'middle');
    for (const p of g.paths) {
      o += line(130, p.y, 470, p.y, 'ix-path', `style="stroke:${p.col};opacity:.9"`);
      if (p.half != null) for (const [n, x] of [['II', g.cx - p.half], ['III', g.cx + p.half]]) {
        const hit = s.x >= x - 0.01;
        o += line(x, p.y - 7, x, p.y + 7, hit ? 'ix-tick hit' : 'ix-tick');
      }
    }
    const [pn, ps] = g.paths;
    o += circ(s.x, ps.y, g.r, 'ix-ghost', `style="stroke:${ps.col};stroke-width:1.6"`);
    o += handle('venus', 'Venus: left and right arrow keys move it across the Sun',
      `<circle cx="${f(s.x)}" cy="${f(pn.y)}" r="${g.r}" style="fill:#111823;stroke:${pn.col};stroke-width:1.6"/>` + circ(s.x, (pn.y + ps.y) / 2, 22, 'ix-grab'));
    o += text(490, 40, 'solid: Venus seen from the north', 'lbl sm') + text(490, 60, 'dashed: from the south', 'lbl sm');
    o += text(490, 92, 'The northern observer sees', 'lbl sm') + text(490, 110, 'Venus a little farther south', 'lbl sm') + text(490, 128, 'on the Sun, and vice versa.', 'lbl sm');
    o += text(750, 314, 'face-on, north up · Venus moves left to right · the gap hugely exaggerated', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.g(s), dur = (p) => p.half == null ? null : 2 * p.half / g.R;      // model speed: one Sun radius per model hour
    const [pn, ps] = g.paths, dn = dur(pn), ds = dur(ps);
    const fmt = (d) => d == null ? 'no second contact: Venus never gets wholly inside' : `<b>${f(d, 2)}</b> model hours`;
    let o = `<p>Second to third contact, seen from the north: ${fmt(dn)}; from the south: ${fmt(ds)}.</p>`;
    if (dn != null && ds != null) {
      o += `<p>Difference: <b>${f(Math.abs(dn - ds) * 60, 1)}</b> model minutes${Math.abs(dn - ds) < 0.005 ? ' (the paths are equally far from the centre)' : `; the ${dn > ds ? 'northern' : 'southern'} observer sees the longer transit`}.</p>`;
      const h = (d) => Math.sqrt(Math.max(0, 1 - this.r / g.R) ** 2 - (d / 2) ** 2);
      o += `<p>Halley’s way back: each duration gives its chord’s length, and Pythagoras gives how far that chord is from the centre (` +
        `${f(h(dn), 3)} and ${f(h(ds), 3)} Sun radii). The paths are ${f(g.sh / g.R, 3)} Sun radii apart: that gap is the shift. ` +
        `Make the solar system bigger: the gap, and the difference in time, both shrink.</p>`;
    }
    return o;
  },
};

// --------------------------------------------------------------- the square-on baseline (Mars, transits)
// A cut through the Earth with the target far off to the right; two places on the circle. Real Earth radius, made-up places.
W['square-on'] = {
  title: 'The straight line between two places, and the part square-on to the target', w: 760, h: 320,
  state: { a1: -25, a2: 55 },
  init(ds) { return { target: ds.target || 'the Sun', p1: ds.p1 || 'place 1', p2: ds.p2 || 'place 2' }; },
  C: [240, 160], R: 115, RE: 6371,
  pos(a) { return [this.C[0] + this.R * Math.cos(a * D2R), this.C[1] - this.R * Math.sin(a * D2R)]; },
  drag(h, p, s) { const a = Math.atan2(-(p.y - this.C[1]), p.x - this.C[0]) * R2D; s[h] = a; },
  key(h, d, s) { s[h] = ((s[h] + d + 540) % 360) - 180; },
  render(s) {
    const A = this.pos(s.a1), B = this.pos(s.a2), px = 470;
    let o = gcArrow('gcsq') + circ(...this.C, this.R, 'earth', 'style="opacity:.85"');
    o += line(this.C[0], this.C[1] - this.R - 8, this.C[0], this.C[1] + this.R + 8, 'ix-radius') + text(this.C[0] - 6, this.C[1] - this.R - 12, 'the edge of the Earth as the target sees it', 'lbl sm', 'middle');
    o += line(...A, ...B, '', 'style="stroke:#fff;stroke-width:2;stroke-dasharray:6 4"');
    o += line(px, 20, px, 300, 'ix-radius');
    for (const P of [A, B]) o += line(...P, px, P[1], 'ix-vert');
    o += line(px, A[1], px, B[1], '', 'style="stroke:#c98a12;stroke-width:5"');
    o += text(px + 10, (A[1] + B[1]) / 2 + 4, 'square-on baseline', 'lbl');
    o += `<path class="arrow" marker-end="url(#gcsq)" d="M${px + 150},250 h${750 - px - 160}"/>` + text(750, 240, `to ${s.target}`, 'lbl sm', 'end');
    for (const [k, P, name] of [['a1', A, s.p1], ['a2', B, s.p2]]) {
      const up = Math.cos(s[k] * D2R) >= 0;
      o += handle(k, `${name}: arrow keys move it round the Earth`, circ(...P, 7, '', `style="fill:${up ? '#c98a12' : '#888'};stroke:#fff;stroke-width:1.4"`) + circ(...P, 20, 'ix-grab'));
      o += text(P[0] + (P[0] >= this.C[0] ? 12 : -12), P[1] + (P[1] < this.C[1] ? -10 : 20), name, 'lbl sm', P[0] >= this.C[0] ? 'start' : 'end');
    }
    o += text(750, 314, 'a cut through the Earth · drag the two places', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const d = Math.abs(s.a1 - s.a2) * D2R, chord = 2 * this.RE * Math.sin(Math.min(d, 2 * Math.PI - d) / 2);
    const sq = this.RE * Math.abs(Math.sin(s.a1 * D2R) - Math.sin(s.a2 * D2R));
    const hidden = [[s.a1, s.p1], [s.a2, s.p2]].filter(([a]) => Math.cos(a * D2R) < 0).map(([, n]) => n);
    let o = `<p>Straight line through the Earth: <b>${f(chord, 0)} km</b> · square-on to ${s.target}: <b>${f(sq, 0)} km</b> (${f(chord ? 100 * sq / chord : 0, 0)}% of it).</p>`;
    o += `<p>Only the square-on part makes the shift: ${frac('shift (radians)', '1')} = ${frac('square-on baseline', `distance of ${s.target}`)}.</p>`;
    if (hidden.length) o += `<p>${hidden.join(' and ')} ${hidden.length > 1 ? 'are' : 'is'} on the far side of the Earth: ${s.target} is below ${hidden.length > 1 ? 'their' : 'its'} horizon there.</p>`;
    return o;
  },
};

// ------------------------------------------------------------------ romer: the light's journey from Jupiter
// Circular orbits, the Earth at 1 au and Jupiter at 5.2 au (drawn much closer); the time starts at a conjunction.
W['romer-delay'] = {
  title: 'How far the light from Io has to come, through a year', w: 760, h: 320,
  state: { t: 0 },
  sliders: [{ key: 't', label: 'Time since Jupiter was behind the Sun (months)', min: 0, max: 13, step: 0.05, fmt: (v) => f(v, 1) }],
  play: { key: 't', rate: 1.2, max: 13 },
  aJ: 5.2, PJ: 11.86,
  geo(t) {
    const e = Math.PI + 2 * Math.PI * t / 12, j = 2 * Math.PI * t / 12 / this.PJ;
    const E = [Math.cos(e), Math.sin(e)], J = [this.aJ * Math.cos(j), this.aJ * Math.sin(j)];
    const d = Math.hypot(J[0] - E[0], J[1] - E[1]);
    const elong = Math.acos(clamp(((-E[0]) * (J[0] - E[0]) + (-E[1]) * (J[1] - E[1])) / d, -1, 1)) * R2D;
    return { e, j, d, elong };
  },
  render(s) {
    const S = [160, 160], rE = 48, rJ = 125, g = this.geo(s.t);
    const E = [S[0] + rE * Math.cos(g.e), S[1] - rE * Math.sin(g.e)], J = [S[0] + rJ * Math.cos(g.j), S[1] - rJ * Math.sin(g.j)];
    let o = circ(...S, rE, 'orbitc') + circ(...S, rJ, 'orbitc') + circ(...S, 13, 'sun');
    o += line(...J, ...E, 'sight', 'style="stroke-dasharray:6 4"');
    o += circ(...J, 9, '', 'style="fill:#d9a86c"') + text(J[0] + 12, J[1] - 10, 'Jupiter') + circ(...E, 7, 'earth') + text(E[0] - 10, E[1] + 20, 'Earth', 'lbl sm', 'end');
    o += text(12, 312, 'from above · orbits not to scale', 'lbl sm');
    // the graph: distance against time
    const gx = 350, gw = 390, gy = 40, gh = 220, dmin = 4, dmax = 6.4, X = (t) => gx + gw * t / 13, Y = (d) => gy + gh * (dmax - d) / (dmax - dmin);
    o += `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" style="fill:none;stroke:var(--f-muted);stroke-width:1"/>`;
    for (let t = 0; t <= 13.001; t += 0.1) {
      const q = this.geo(t);
      if (q.elong < 18) o += `<rect x="${f(X(t))}" y="${gy}" width="${f(gw * 0.1 / 13 + 0.3)}" height="${gh}" style="fill:var(--f-muted);opacity:.18"/>`;
      else if (q.elong > 172) o += `<rect x="${f(X(t))}" y="${gy}" width="${f(gw * 0.1 / 13 + 0.3)}" height="${gh}" style="fill:#c98a12;opacity:.18"/>`;
    }
    let d = '';
    for (let i = 0; i <= 130; i++) { const t = i / 10; d += (i ? ' L' : 'M') + f(X(t)) + ',' + f(Y(this.geo(t).d)); }
    o += `<path d="${d}" style="fill:none;stroke:var(--f-ray-u);stroke-width:2"/>`;
    for (const v of [4, 5, 6]) o += line(gx - 4, Y(v), gx, Y(v), 'ix-tick') + text(gx - 8, Y(v) + 4, `${v} au`, 'lbl sm', 'end');
    for (const m of [0, 3, 6, 9, 12]) o += text(X(m), gy + gh + 16, `${m}`, 'lbl sm', 'middle');
    o += text(gx + gw / 2, gy + gh + 34, 'months', 'lbl sm', 'middle') + text(gx, gy - 10, 'distance from the Earth to Jupiter', 'lbl sm');
    o += circ(X(s.t), Y(g.d), 6, '', 'style="fill:var(--accent)"');
    o += text(gx + 6, gy + 16, 'grey: too near the Sun', 'lbl sm') + text(gx + gw - 6, gy + 16, 'orange: near opposition', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const g = this.geo(s.t), g2 = this.geo(s.t + 0.01), away = g2.d > g.d;
    let note = '';
    if (g.elong < 18) note = '<p>Jupiter is too close to the Sun in the sky to watch.</p>';
    else if (g.elong > 172) note = '<p>Near opposition Jupiter’s shadow lies almost straight behind the planet, so Io slips behind Jupiter’s edge before it can fade.</p>';
    return `<p>The Earth is <b>${f(g.d, 2)} au</b> from Jupiter, so you see Io’s eclipses ${f(g.d, 2)} × τ late, where τ is the time light takes to cross 1 au (the lab finds it).</p>` +
      `<p>Jupiter seen ${f(g.elong, 0)}° from the Sun. The Earth is moving ${away ? '<b>away from</b>' : '<b>towards</b>'} Jupiter: each eclipse comes a little ${away ? 'later' : 'earlier'} than a steady schedule says.</p>` + note;
  },
};

// ------------------------------------------------------------------- aberration: the tilted telescope
// Left: rain (light) falling on a moving telescope, the speed hugely exaggerated. Right: the Earth's orbit from above, and where a
// star far above the orbit seems to be, pushed by aberration (the way the Earth moves) and by parallax (away from where the Earth is).
W['aberration'] = {
  title: 'A moving telescope must lean into the light', w: 760, h: 330,
  state: { v: 0.35, t: 30 },
  sliders: [{ key: 'v', label: 'Telescope’s speed compared with the light’s (exaggerated)', min: 0, max: 0.8, step: 0.01, fmt: (v) => f(v, 2) }],
  O: [500, 165], RO: 80,
  drag(h, p, s) { s.t = (Math.atan2(-(p.y - this.O[1]), p.x - this.O[0]) * R2D + 360) % 360; },
  key(h, d, s) { s.t = (s.t + d * 3 + 360) % 360; },
  render(s) {
    const a = Math.atan(s.v), bx = 150, by = 270, H = 190, L = H / Math.cos(a);
    let o = gcArrow('gcab') + gcArrow('gcab2', 'aheado');
    for (let i = 0; i < 10; i++) { const x = 40 + (i * 31) % 230, y = 20 + (i * 47) % 200; o += line(x, y, x, y + 12, '', 'style="stroke:#3f78c4;stroke-width:1.5"'); }
    o += `<g transform="rotate(${f(a * R2D)} ${bx} ${by})"><rect x="${bx - 14}" y="${f(by - L)}" width="28" height="${f(L)}" rx="3" style="fill:none;stroke:var(--f-ink);stroke-width:2"/></g>`;
    o += line(bx, by - H - 10, bx, by, '', 'style="stroke:#c98a12;stroke-width:2;stroke-dasharray:5 4"');
    if (s.v > 0.02) o += line(bx, by - H, bx + H * s.v, by - H, 'dim', 'style="stroke-dasharray:2 3"');
    o += `<path class="arrow" marker-end="url(#gcab)" d="M${bx - 40},${by + 22} h70"/>` + text(bx + 38, by + 26, 'moving');
    o += text(bx, 312, `tilt α = ${f(a * R2D, 1)}°`, 'lbl', 'middle');
    // the orbit
    const [cx, cy] = this.O, R = this.RO, t = s.t * D2R, E = [cx + R * Math.cos(t), cy - R * Math.sin(t)];
    const V = [-Math.sin(t), -Math.cos(t)];
    o += circ(cx, cy, R, 'orbitc') + circ(cx, cy, 12, 'sun');
    o += `<line class="arrow" x1="${f(E[0])}" y1="${f(E[1])}" x2="${f(E[0] + 40 * V[0])}" y2="${f(E[1] + 40 * V[1])}" marker-end="url(#gcab2)" style="stroke:#d2691e;stroke-width:2.4"/>`;
    o += handle('earth', 'the Earth: arrow keys move it round its orbit', circ(...E, 8, 'earth') + circ(...E, 22, 'ix-grab'));
    o += text(cx, cy + R + 26, 'the Earth’s orbit, from above', 'lbl sm', 'middle');
    // the star's place (same directions as the orbit drawing)
    const bxs = 640, bys = 40, w = 112, k = 34, c = [bxs + w / 2, bys + w / 2];
    o += `<rect class="ix-skybox" x="${bxs}" y="${bys}" width="${w}" height="${w}" rx="8"/>`;
    o += circ(...c, k, '', 'style="fill:none;stroke:#d2691e;stroke-width:1;stroke-dasharray:3 3;opacity:.8"') + circ(...c, k * 0.55, '', 'style="fill:none;stroke:#93a1b1;stroke-width:1;stroke-dasharray:3 3;opacity:.8"');
    o += `<path d="M${f(c[0] - 4)},${f(c[1])} h8 M${f(c[0])},${f(c[1] - 4)} v8" style="stroke:#93a1b1;stroke-width:1"/>`;
    o += circ(c[0] + k * V[0], c[1] + k * V[1], 4.5, '', 'style="fill:#d2691e"') + circ(c[0] - k * 0.55 * Math.cos(t), c[1] + k * 0.55 * Math.sin(t), 3.5, '', 'style="fill:#c9d3df"');
    o += text(c[0], bys + w + 16, 'the star’s place', 'lbl sm', 'middle') + text(c[0], bys + w + 32, 'orange: aberration', 'lbl sm', 'middle') + text(c[0], bys + w + 48, 'grey: parallax', 'lbl sm', 'middle');
    o += text(750, 324, 'sizes hugely exaggerated · the cross is the star’s true place', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const a = Math.atan(s.v);
    return `<p>The light falls the tube’s length while the tube moves sideways, so tan α = ${frac('telescope’s speed', 'speed of light')} = ${f(s.v, 2)}, α = <b>${f(a * R2D, 1)}°</b>` +
      `${s.v > 0 ? ` (${f(a, 3)} radians; for a small angle α in radians is just ${frac('telescope’s speed', 'speed of light')})` : ''}.</p>` +
      '<p>Drag the Earth round its orbit. The star seems pushed the way the Earth is moving (orange); parallax pushes it away from where the Earth is (grey), a quarter of a turn behind. The real Earth moves so slowly compared with light that the tilt is only seconds of arc.</p>';
  },
};
// ================================================= end GROUP C

// ================================================= GROUP D widgets (added by the D guide writer)
// The semester-2 star guides: parallax.html#proper-motion, star-colors.html (#spectra), hr-diagram.html, binaries.html, clusters.html.
// Every number these widgets show is a made-up model (a made-up star, pair or cluster), never a lab star's value.
{
  const WIEN = 2.898e6, LOG = Math.log10;
  const kfmt = (T) => (Math.round(T / 10) * 10).toLocaleString('en-US');
  const sig = (x, n = 2) => { if (!isFinite(x)) return '—'; const a = Math.abs(x); if (a === 0) return '0'; const d = Math.max(0, n - 1 - Math.floor(LOG(a))); return d > 6 ? x.toExponential(n - 1) : x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 }); };
  const P = (pts) => 'M' + pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' L');
  const sty = (x) => `style="${x}"`;
  /** the photometer's model (js/photometer.js): photons through Gaussian bands, scaled so an A0 star (9,700 K) gives B = G = R */
  const BANDS = { B: [440, 40, '#3d7be0'], G: [550, 36, '#3fa34d'], R: [640, 64, '#d9483b'] };
  const phot = (l, T) => { const x = l * 1e-9, e = 0.0143877735 / (x * T); return e > 700 ? 0 : 1 / (x ** 4 * Math.expm1(e)); };
  const band = (b, T) => { const [c, w] = BANDS[b]; let s = 0; for (let l = 300; l <= 1000; l += 2) s += Math.exp(-0.5 * ((l - c) / w) ** 2) * phot(l, T); return s; };
  const KB = band('G', 9700) / band('B', 9700), KR = band('G', 9700) / band('R', 9700);
  const counts = (T) => ({ B: KB * band('B', T), G: band('G', T), R: KR * band('R', T) });
  const planck = (l, T) => { const x = l * 1e-9, e = 0.0143877735 / (x * T); return e > 700 ? 0 : 1 / (x ** 5 * Math.expm1(e)); };
  /** wavelength (nm) to a colour, after Dan Bruton (as the Spectrograph card) */
  const wlRgb = (l) => {
    if (l < 380 || l > 750) return '#3a3440';
    let r, g, b;
    if (l < 440) [r, g, b] = [-(l - 440) / 60, 0, 1]; else if (l < 490) [r, g, b] = [0, (l - 440) / 50, 1]; else if (l < 510) [r, g, b] = [0, 1, -(l - 510) / 20];
    else if (l < 580) [r, g, b] = [(l - 510) / 70, 1, 0]; else if (l < 645) [r, g, b] = [1, -(l - 645) / 65, 0]; else [r, g, b] = [1, 0, 0];
    const k = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 645 ? 0.3 + 0.7 * (750 - l) / 105 : 1;
    return `rgb(${[r, g, b].map((c) => Math.round(255 * (c * k) ** 0.8)).join(',')})`;
  };
  const rainbow = (x0, x1, y, h, lo, hi) => { let o = ''; for (let l = Math.max(lo, 380); l < Math.min(hi, 750); l += 4) { const xa = x0 + (x1 - x0) * (l - lo) / (hi - lo); o += `<rect x="${f(xa)}" y="${y}" width="${f((x1 - x0) * 4 / (hi - lo) + 0.6)}" height="${h}" ${sty('fill:' + wlRgb(l + 2))}/>`; } return o; };
  /** the colour a star of temperature T looks: its B, G, R counts as blue, green, red */
  const starRgb = (T) => { const c = counts(T), m = Math.max(c.B, c.G, c.R); return `rgb(${[c.R, c.G, c.B].map((v) => Math.round(255 * (v / m) ** 0.55)).join(',')})`; };
  const axisX = (x0, x1, y, lo, hi, step, lab) => { let o = line(x0, y, x1, y, 'dim'); for (let l = lo; l <= hi; l += step) { const x = x0 + (x1 - x0) * (l - lo) / (hi - lo); o += line(x, y, x, y + 5, 'dim') + text(x, y + 19, String(l), 'lbl sm', 'middle'); } return o + text((x0 + x1) / 2, y + 36, lab, 'lbl sm', 'middle'); };
  const tempSlider = (label) => ({ key: 'lt', label, min: 3.4, max: 4.6, step: 0.002, fmt: (v) => `${kfmt(10 ** v)} K` });
  // a little pseudo-random sequence, the same every time (for made-up scatter)
  const rnd = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

  // ======================================================= parallax.html#proper-motion
  W['d-proper-motion'] = {
    title: 'A star’s motion through space, and its drift on the sky', w: 760, h: 300,
    state: { d: 5, vx: 60, vy: 80 },
    sliders: [{ key: 'd', label: 'Distance of the (made-up) star', min: 1, max: 20, step: 0.5, fmt: (v) => `${f(v, 1)} pc` }],
    g(s) { const sy = 160, xs = 120 + (s.d - 1) / 19 * 260; return { sy, xs }; },
    drag(h, p, s) { const g = this.g(s); let vx = p.x - g.xs, vy = g.sy - p.y; const v = Math.hypot(vx, vy); if (v > 140) { vx *= 140 / v; vy *= 140 / v; } s.vx = Math.round(vx); s.vy = Math.round(vy); },
    key(h, d, s) { const v = Math.hypot(s.vx, s.vy) || 1, a = Math.atan2(s.vy, s.vx) + d * 3 * D2R; s.vx = Math.round(v * Math.cos(a)); s.vy = Math.round(v * Math.sin(a)); },
    render(s) {
      const g = this.g(s), sx = 40, tip = [g.xs + s.vx, g.sy - s.vy];
      let o = `<defs><marker id="dpmh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>`;
      o += circ(sx, g.sy, 14, 'sun') + text(sx, g.sy + 32, 'Sun', 'lbl sm', 'middle');
      o += line(sx, g.sy, g.xs, g.sy, 'ix-path') + text((sx + g.xs) / 2, g.sy + 20, `d = ${f(s.d, 1)} pc`, 'lbl sm', 'middle');
      if (s.vx) o += line(g.xs, g.sy, tip[0], g.sy, '', `${sty('stroke:#4f8fd6;stroke-width:2.2')} marker-end="url(#dpmh)"`);
      if (s.vy) o += line(g.xs, g.sy, g.xs, tip[1], '', `${sty('stroke:#d2691e;stroke-width:2.2')} marker-end="url(#dpmh)"`);
      o += line(tip[0], g.sy, ...tip, 'ix-vert') + line(g.xs, tip[1], ...tip, 'ix-vert');
      o += line(g.xs, g.sy, ...tip, '', `${sty('stroke:var(--f-ink);stroke-width:2.6')} marker-end="url(#dpmh)"`);
      o += circ(g.xs, g.sy, 6, '', sty('fill:#ffb36b;stroke:#9a5a10'));
      o += handle('v', 'the tip of the velocity arrow: drag it; arrow keys turn it', circ(...tip, 5, '', sty('fill:var(--f-ink)')) + circ(...tip, 16, 'ix-grab'));
      o += text(g.xs + 4, g.sy + 36, 'along', 'lbl sm', 'start', sty('fill:#4f8fd6')) + text(g.xs - 8, g.sy - 10, 'across', 'lbl sm', 'end', sty('fill:#d2691e'));
      o += text(12, 22, 'seen from above', 'lbl') + text(12, 290, 'drag the arrow’s tip · not to scale', 'lbl sm');
      // the sky, over ten years: the across part moves the star up (or down) the picture
      const bx = 530, by = 20, bw = 220, bh = 260, cx = bx + bw / 2, cy = by + bh / 2, k = 0.4, mu = Math.abs(s.vy) / (4.74 * s.d);
      o += `<rect class="ix-skybox" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8"/>`;
      for (const [dx, dy] of [[24, 30], [190, 52], [40, 214], [170, 230], [120, 20], [200, 150], [16, 120], [90, 246], [150, 96]]) o += circ(bx + dx, by + dy, 1.6, '', sty('fill:#c9d3e0'));
      const sgn = s.vy >= 0 ? -1 : 1;
      for (let yr = 0; yr <= 10; yr++) o += circ(cx, cy + sgn * k * mu * yr, yr === 0 || yr === 10 ? 4 : 2, '', sty(`fill:#ffb36b;opacity:${yr === 0 || yr === 10 ? 1 : 0.55}`));
      o += text(cx + 10, cy + 4, 'now', 'lbl sm ix-onsky') + (mu * 10 * k > 14 ? text(cx + 10, cy + sgn * k * mu * 10 + 4, '10 years later', 'lbl sm ix-onsky') : '');
      o += line(bx + 14, by + bh - 14, bx + 14 + 100 * k, by + bh - 14, '', sty('stroke:#c9d3e0;stroke-width:2')) + text(bx + 14 + 50 * k, by + bh - 20, '100″', 'lbl sm ix-onsky', 'middle');
      o += text(cx, by - 6, 'on the sky, a dot a year', 'lbl sm', 'middle');
      return o;
    },
    readout(s) {
      const vt = Math.abs(s.vy), vr = s.vx, mu = vt / (4.74 * s.d);
      return `<p>Across the line of sight <b>${vt} km/s</b>; along it <b>${Math.abs(vr)} km/s</b> ${vr > 0 ? 'away from us' : vr < 0 ? 'toward us' : ''} (that part only a Doppler shift can measure).</p>` +
        `<p class="ix-eq">μ = ${frac('<i>v</i><sub>across</sub>', '4.74 × <i>d</i>')} = ${frac(`${vt} km/s`, `4.74 × ${f(s.d, 1)}`)} = <b>${f(mu, 2)}″ per year</b>, so ${f(10 * mu, 1)}″ in ten years.</p>`;
    },
  };

  // ======================================================= star-colors.html: the filters
  W['d-filters'] = {
    title: 'A glowing body seen through the blue, green and red filters', w: 760, h: 320,
    state: { lt: LOG(6000) },
    sliders: [tempSlider('Temperature of the glowing body')],
    render(s) {
      const T = 10 ** s.lt, x0 = 60, x1 = 520, y0 = 250, y1 = 30, X = (l) => x0 + (x1 - x0) * (l - 300) / 700;
      let mx = 0; const pts = [];
      for (let l = 300; l <= 1000; l += 5) { const v = phot(l, T); pts.push([l, v]); mx = Math.max(mx, v); }
      let o = '';
      for (const [b, [c, w, col]] of Object.entries(BANDS)) {
        const bell = []; for (let l = 300; l <= 1000; l += 5) bell.push([X(l), y0 - 70 * Math.exp(-0.5 * ((l - c) / w) ** 2)]);
        o += `<path d="${P(bell)} Z" ${sty(`fill:${col};opacity:.15;stroke:${col};stroke-width:1`)}/>` + text(X(c), y0 - 76, b, 'lbl', 'middle', sty('fill:' + col));
      }
      o += `<path d="${P(pts.map(([l, v]) => [X(l), y0 - (y0 - y1) * v / mx]))}" ${sty('fill:none;stroke:var(--f-ink);stroke-width:2.4')}/>`;
      o += rainbow(x0, x1, y0 + 1, 8, 300, 1000) + axisX(x0, x1, y0 + 9, 300, 1000, 100, 'wavelength (nm)');
      o += text(x0, y1 - 10, 'photons per nm (scaled to fit)', 'lbl sm');
      // the three filters' counts, as bars (A0 star = equal)
      const c = counts(T), m = Math.max(c.B, c.G, c.R);
      [['B', 580], ['G', 635], ['R', 690]].forEach(([b, x]) => {
        const h = 170 * c[b] / m;
        o += `<rect x="${x}" y="${f(y0 - h)}" width="40" height="${f(h)}" rx="3" ${sty(`fill:${BANDS[b][2]};opacity:.85`)}/>` + text(x + 20, y0 + 18, b, 'lbl', 'middle', sty('fill:' + BANDS[b][2]));
      });
      o += text(655, y0 + 38, 'counts through each filter', 'lbl sm', 'middle');
      o += circ(655, 40, 16, '', sty(`fill:${starRgb(T)};stroke:var(--f-muted)`)) + text(680, 45, 'its colour', 'lbl sm');
      return o;
    },
    readout(s) {
      const T = 10 ** s.lt, c = counts(T), r = c.B / c.R;
      return `<p>At ${kfmt(T)} K: ${frac('B counts', 'R counts')} = <b>${f(r, 2)}</b>. ${r > 1.02 ? 'More blue than red: hotter than the A0 star (9,700 K) that gives equal counts.' : r < 0.98 ? 'More red than blue: cooler than the A0 star (9,700 K) that gives equal counts.' : 'About equal: the temperature of an A0 star, which the filters are scaled to.'}</p>` +
        `<p>Slide from 3,000 to 4,000 K, then from 20,000 to 30,000 K. Which change moves the ratio more?</p>`;
    },
  };

  // ======================================================= star-colors.html#spectra: Wien's law
  W['d-wien'] = {
    title: 'Where a glowing body is brightest: Wien’s law', w: 760, h: 300,
    state: { lt: LOG(5000) },
    sliders: [tempSlider('Temperature')],
    g() { return { x0: 70, x1: 720, y0: 230, y1: 46 }; },
    X(l) { const g = this.g(); return g.x0 + (g.x1 - g.x0) * (l - 300) / 700; },
    drag(h, p, s) { const g = this.g(), l = clamp(300 + (p.x - g.x0) / (g.x1 - g.x0) * 700, 300, 1000); s.lt = clamp(LOG(WIEN / l), 3.4, 4.6); },
    key(h, d, s) { s.lt = clamp(s.lt - d * 0.004, 3.4, 4.6); },
    render(s) {
      const T = 10 ** s.lt, g = this.g(), lp = WIEN / T, top = planck(lp, T), Y = (v) => g.y0 - (g.y0 - g.y1) * v / top;
      const pts = []; for (let l = 300; l <= 1000; l += 4) pts.push([this.X(l), Y(planck(l, T))]);
      let o = rainbow(g.x0, g.x1, g.y0 + 1, 8, 300, 1000) + axisX(g.x0, g.x1, g.y0 + 9, 300, 1000, 100, 'wavelength (nm): the Spectrograph’s Wide view');
      o += line(g.x0, g.y0, g.x0, g.y1 - 6, 'dim') + text(g.x0 - 6, g.y1 + 4, '1', 'lbl sm', 'end') + text(g.x0 - 6, g.y0 + 4, '0', 'lbl sm', 'end');
      o += text(g.x0 - 6, 16, 'brightness, as a share of this body’s peak', 'lbl sm');
      o += `<path d="${P(pts)}" ${sty('fill:none;stroke:var(--f-ink);stroke-width:2.4')}/>`;
      if (lp >= 300) {
        const x = this.X(lp);
        o += line(x, g.y1, x, g.y0, 'ix-path') + handle('peak', 'the peak: drag it; arrow keys move it', circ(x, g.y1, 6, '', sty('fill:#d2691e')) + circ(x, g.y1, 16, 'ix-grab'));
        o += text(x + (lp > 850 ? -10 : 10), g.y1 - 10, `peak ${Math.round(lp)} nm`, 'lbl', lp > 850 ? 'end' : 'start', sty('fill:#d2691e'));
      } else {
        o += `<path d="M${g.x0 + 30},${g.y1 + 30} h-22 m8,-6 l-8,6 l8,6" ${sty('fill:none;stroke:#d2691e;stroke-width:2')}/>` + text(g.x0 + 36, g.y1 + 35, 'the peak is off the left end, in the ultraviolet', 'lbl', 'start', sty('fill:#d2691e'));
      }
      return o;
    },
    readout(s) {
      const T = 10 ** s.lt, lp = WIEN / T, r = planck(300, T) / planck(700, T);
      const a = lp >= 300 ? `<p class="ix-eq">λ<sub>peak</sub> = ${frac('2.898 × 10<sup>6</sup> nm K', `${kfmt(T)} K`)} = <b>${Math.round(lp)} nm</b></p>`
        : `<p>The peak is at ${Math.round(lp)} nm, off the left end: on the card the curve is still rising at 300 nm, and all you could say is <i>T</i> &gt; ${frac('2.898 × 10<sup>6</sup> nm K', '300 nm')} ≈ 9,660 K.</p>`;
      return a + `<p>Brightness at 300 nm compared with 700 nm: ${frac('at 300 nm', 'at 700 nm')} = <b>${sig(r, 2)}</b>. The hotter the body, the bigger this ratio.</p>`;
    },
  };

  // ======================================================= hr-diagram.html: sizes from L and T
  W['d-hr-size'] = {
    title: 'A star on the H–R diagram, and its size', w: 760, h: 340,
    state: { lt: LOG(4500), ll: 2 },
    sliders: [tempSlider('Temperature (across)'), { key: 'll', label: 'Luminosity (up)', min: -4, max: 6, step: 0.02, fmt: (v) => `${sig(10 ** v, 2)} L☉` }],
    g() { return { x0: 70, x1: 450, y0: 290, y1: 20 }; },
    X(lt) { const g = this.g(); return g.x0 + (g.x1 - g.x0) * (4.6 - lt) / 1.2; },
    Y(ll) { const g = this.g(); return g.y0 - (g.y0 - g.y1) * (ll + 4) / 10; },
    drag(h, p, s) { const g = this.g(); s.lt = clamp(4.6 - (p.x - g.x0) / (g.x1 - g.x0) * 1.2, 3.4, 4.6); s.ll = clamp((g.y0 - p.y) / (g.y0 - g.y1) * 10 - 4, -4, 6); },
    key(h, d, s) { s.ll = clamp(s.ll + d * 0.05, -4, 6); },
    R(s) { return Math.sqrt(10 ** s.ll) / (10 ** s.lt / 5772) ** 2; },
    render(s) {
      const g = this.g(), T = 10 ** s.lt;
      let o = `<rect x="${g.x0}" y="${g.y1}" width="${g.x1 - g.x0}" height="${g.y0 - g.y1}" ${sty('fill:none;stroke:var(--f-ink);stroke-width:1')}/>`;
      for (const t of [30000, 10000, 5000, 3000]) o += line(this.X(LOG(t)), g.y0, this.X(LOG(t)), g.y0 + 5, 'dim') + text(this.X(LOG(t)), g.y0 + 19, t.toLocaleString('en-US'), 'lbl sm', 'middle');
      for (let e = -4; e <= 6; e += 2) o += line(g.x0 - 5, this.Y(e), g.x0, this.Y(e), 'dim') + text(g.x0 - 8, this.Y(e) + 4, e === 0 ? '1' : `10<tspan dy="-5" font-size="10">${e}</tspan>`, 'lbl sm', 'end');
      o += text((g.x0 + g.x1) / 2, g.y0 + 36, 'temperature (K), hot on the left', 'lbl sm', 'middle') + text(g.x0 + 4, g.y1 - 6, 'luminosity, in Suns', 'lbl sm');
      const sx = this.X(LOG(5772)), sy = this.Y(0);
      o += circ(sx, sy, 5, 'sun') + text(sx + 8, sy + 16, 'Sun', 'lbl sm');
      const px = this.X(s.lt), py = this.Y(s.ll);
      o += line(px, py, px, g.y0, 'ix-vert') + line(px, py, g.x0, py, 'ix-vert');
      o += handle('star', 'the star: drag it; arrow keys change its luminosity', circ(px, py, 7, '', sty(`fill:${starRgb(T)};stroke:var(--f-ink);stroke-width:1.2`)) + circ(px, py, 16, 'ix-grab'));
      // the sizes, side by side: the Sun 18 px across
      const R = this.R(s), r0 = 9, r = r0 * R, cx = 610, cy = 160;
      o += `<defs><clipPath id="dhrc"><rect x="480" y="20" width="270" height="270" rx="10"/></clipPath></defs><rect class="ix-skybox" x="480" y="20" width="270" height="270" rx="10"/>`;
      o += `<g clip-path="url(#dhrc)">` + circ(cx, cy, Math.max(r, 0.8), '', sty(`fill:${starRgb(T)};opacity:.92`)) + `</g>`;
      o += `<g clip-path="url(#dhrc)">` + circ(cx, cy, Math.max(r, 0.8), '', sty('fill:none;stroke:var(--f-ink);stroke-width:1')) + `</g>`;
      o += circ(500 + r0, 270 - r0, r0, '', sty('fill:#fff1c9;stroke:#9a6a10;stroke-width:1.5')) + text(480, 310, 'bottom left: the Sun, to the same scale', 'lbl sm');
      o += text(cx, 12, r > 135 ? 'the star: too big to fit, only part of it shows' : r < 2 ? 'the star: a dot, far smaller than the Sun' : 'the star, beside the Sun', 'lbl sm', 'middle');
      return o;
    },
    readout(s) {
      const T = 10 ** s.lt, Lr = 10 ** s.ll, R = this.R(s);
      return `<p class="ix-eq">${frac('<i>R</i>', '<i>R</i><sub>☉</sub>')} = ${frac(`√${frac('<i>L</i>', '<i>L</i><sub>☉</sub>')}`, `(${frac('<i>T</i>', '5772 K')})<sup>2</sup>`)} = ${frac(`√${sig(Lr, 3)}`, `(${frac(kfmt(T), '5772')})<sup>2</sup>`)} = <b>${sig(R, 2)}</b> Suns across` +
        (R < 0.05 ? ` (${sig(R * 109, 2)} Earths)` : '') + `</p><p>Drag the star round the diagram. Keep its size the same: when you make it hotter, what must its luminosity do?</p>`;
    },
  };

  // ======================================================= binaries.html: an eclipsing pair
  const overlap = (d, r1, r2) => {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    return a + b - 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
  };
  W['d-eclipse'] = {
    title: 'A made-up eclipsing pair and its light curve', w: 760, h: 340,
    state: { ph: 0.3, inc: 86 },
    sliders: [{ key: 'inc', label: 'Tilt of the orbit (90° = edge-on)', min: 70, max: 90, step: 0.5, fmt: (v) => `${f(v, 1)}°` }],
    play: { key: 'ph', rate: 0.06, max: 1 },
    rA: 20, rB: 30, SB: 0.12, a: 110,
    pos(s, ph) { const t = 2 * Math.PI * (ph - 0.5); return { x: this.a * Math.sin(t), y: this.a * Math.cos(t) * Math.cos(s.inc * D2R), front: Math.cos(t) > 0 }; },
    light(s, ph) {
      const p = this.pos(s, ph), LA = Math.PI * this.rA ** 2, LB = this.SB * Math.PI * this.rB ** 2, ov = overlap(Math.hypot(p.x, p.y), this.rA, this.rB);
      return (LA + LB - (p.front ? ov : this.SB * ov)) / (LA + LB);
    },
    X(ph) { return 50 + 670 * ph; },
    Y(v) { return 320 - 140 * (v - 0.1) / 0.9; },
    drag(h, p, s) { s.ph = clamp((p.x - 50) / 670, 0, 1); },
    key(h, d, s) { s.ph = clamp(s.ph + d * 0.004, 0, 1); },
    render(s) {
      const cx = 380, cy = 75, p = this.pos(s, s.ph), ci = Math.cos(s.inc * D2R);
      let o = `<rect class="ix-skybox" x="0" y="0" width="760" height="150" rx="8"/>`;
      o += `<ellipse cx="${cx}" cy="${cy}" rx="${this.a}" ry="${f(Math.max(0.5, this.a * ci))}" ${sty('fill:none;stroke:#6f86a3;stroke-width:1;stroke-dasharray:4 4')}/>`;
      const A = circ(cx, cy, this.rA, '', sty('fill:#e6eeff;stroke:#9fb4dc')), B = circ(cx + p.x, cy + p.y, this.rB, '', sty('fill:#d9823f;stroke:#f0b27a'));
      o += p.front ? A + B : B + A;
      o += text(12, 20, 'as we see it: the big, dim star goes round the small, bright one', 'lbl sm ix-onsky');
      // the light curve
      const pts = []; for (let i = 0; i <= 400; i++) pts.push([this.X(i / 400), this.Y(this.light(s, i / 400))]);
      o += line(50, this.Y(1), 720, this.Y(1), 'ix-path') + text(46, this.Y(1) + 4, 'full', 'lbl sm', 'end') + text(46, this.Y(0.1) + 4, '10%', 'lbl sm', 'end');
      o += line(50, 324, 720, 324, 'dim') + text(720, 338, 'time: one turn of the orbit →', 'lbl sm', 'end');
      o += `<path d="${P(pts)}" ${sty('fill:none;stroke:var(--f-ink);stroke-width:2')}/>`;
      const x = this.X(s.ph), y = this.Y(this.light(s, s.ph));
      o += line(x, 170, x, 324, 'ix-vert') + handle('t', 'the moment shown: drag it along the curve; arrow keys step it', circ(x, y, 6, '', sty('fill:#d2691e')) + circ(x, y, 16, 'ix-grab'));
      return o;
    },
    readout(s) {
      const v = this.light(s, s.ph), p = this.pos(s, s.ph);
      return `<p>Light now: <b>${Math.round(100 * v)}%</b> of full, so ${Math.round(100 * (1 - v))}% lost (1 − ${frac('now', 'full')}). ${1 - v > 0.005 ? (p.front ? 'The big dim star is covering the bright one: the deep eclipse.' : 'The bright star is covering part of the dim one: the shallow eclipse.') : 'No eclipse at this moment.'}</p>` +
        `<p>Made up: the small star gives about ${Math.round(1 / this.SB)} times as much light per square metre of surface as the big one.</p>`;
    },
  };

  // ======================================================= binaries.html: a double-lined pair
  W['d-sb2'] = {
    title: 'A made-up double-lined pair: two stars, two velocity curves, two lines', w: 760, h: 360,
    state: { ph: 0.1, q: 1.6, inc: 60 },
    sliders: [{ key: 'q', label: 'Star 1 is this many times heavier', min: 1, max: 3, step: 0.05, fmt: (v) => f(v, 2) },
      { key: 'inc', label: 'Tilt (90° = edge-on)', min: 10, max: 90, step: 1, fmt: (v) => `${v}°` }],
    play: { key: 'ph', rate: 0.15, max: 1 },
    K(s) { const k = 300 * Math.sin(s.inc * D2R); return [k / (1 + s.q), k * s.q / (1 + s.q)]; },
    drag(h, p, s) {
      if (h === 'orb') { s.ph = ((Math.atan2(-(p.y - 170), p.x - 150) / (2 * Math.PI)) + 1) % 1; return; }
      s.ph = clamp((p.x - 340) / 400, 0, 1);
    },
    key(h, d, s) { s.ph = ((s.ph + d * 0.005) % 1 + 1) % 1; },
    render(s) {
      const [K1, K2] = this.K(s), th = 2 * Math.PI * s.ph, A = 110, a1 = A / (1 + s.q), a2 = A * s.q / (1 + s.q), C = [150, 170];
      const p1 = [C[0] + a1 * Math.cos(th), C[1] - a1 * Math.sin(th)], p2 = [C[0] - a2 * Math.cos(th), C[1] + a2 * Math.sin(th)];
      let o = `<defs><marker id="dsbh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>`;
      o += circ(...C, a1, 'orbitc') + circ(...C, a2, 'orbitc') + line(C[0] - 4, C[1], C[0] + 4, C[1], 'dim') + line(C[0], C[1] - 4, C[0], C[1] + 4, 'dim');
      o += text(12, 22, 'from above the orbit', 'lbl') + `<path class="arrow" d="M150,${C[1] + A + 14} v22" marker-end="url(#dsbh)"/>` + text(160, C[1] + A + 34, 'to the Earth', 'lbl sm');
      o += circ(...p2, 9, '', sty('fill:#ffd9a8;stroke:#9a6a10')) + text(p2[0], p2[1] + 4, '2', 'lbl sm', 'middle', sty('fill:#1d232b'));
      o += handle('orb', 'star 1: drag it round its orbit; arrow keys move it', circ(...p1, 13, '', sty('fill:#dfe9ff;stroke:#7b93c4')) + text(p1[0], p1[1] + 5, '1', 'lbl', 'middle', sty('fill:#1d232b')) + circ(...p1, 20, 'ix-grab'));
      // velocity curves: v1 = K1 cos th (away +), v2 = -K2 cos th
      const x0 = 340, x1 = 740, ym = 110, k = 80 / 300, X = (u) => x0 + (x1 - x0) * u, Y = (v) => ym - k * v;
      o += line(x0, ym, x1, ym, 'ix-path') + line(x0, 20, x0, 200, 'dim') + text(x0 - 6, 30, 'away', 'lbl sm', 'end') + text(x0 - 6, 196, 'toward', 'lbl sm', 'end');
      o += text(x1, 16, 'velocity along the line of sight, one turn (dashed: 0)', 'lbl sm', 'end');
      const c1 = [], c2 = []; for (let i = 0; i <= 200; i++) { const u = i / 200, t = 2 * Math.PI * u; c1.push([X(u), Y(K1 * Math.cos(t))]); c2.push([X(u), Y(-K2 * Math.cos(t))]); }
      o += `<path d="${P(c1)}" ${sty('fill:none;stroke:#4f8fd6;stroke-width:2')}/><path d="${P(c2)}" ${sty('fill:none;stroke:#d2691e;stroke-width:2')}/>`;
      const xc = X(s.ph), v1 = K1 * Math.cos(th), v2 = -K2 * Math.cos(th);
      o += line(xc, 20, xc, 200, 'ix-vert') + circ(xc, Y(v1), 4.5, '', sty('fill:#4f8fd6')) + handle('t', 'the moment shown: drag it; arrow keys step it', circ(xc, Y(v2), 4.5, '', sty('fill:#d2691e')) + circ(xc, Y(v2), 14, 'ix-grab'));
      // the helium line, split in two
      const lo = 586.8, hi = 588.3, l0 = 587.56, sx0 = 340, sx1 = 740, sy0 = 335, sy1 = 235, LX = (l) => sx0 + (sx1 - sx0) * (l - lo) / (hi - lo);
      const l1 = l0 * (1 + v1 / 299792), l2 = l0 * (1 + v2 / 299792), prof = (l) => 1 - 0.55 * Math.exp(-0.5 * ((l - l1) / 0.05) ** 2) - 0.2 * Math.exp(-0.5 * ((l - l2) / 0.05) ** 2);
      const sp = []; for (let i = 0; i <= 300; i++) { const l = lo + (hi - lo) * i / 300; sp.push([LX(l), sy0 - (sy0 - sy1) * prof(l)]); }
      o += line(LX(l0), sy1 - 6, LX(l0), sy0, 'ix-vert') + text(sx1, 226, 'dotted: 587.56 nm, at rest', 'lbl sm', 'end');
      o += `<path d="${P(sp)}" ${sty('fill:none;stroke:var(--f-ink);stroke-width:1.8')}/>` + line(sx0, sy0 + 2, sx1, sy0 + 2, 'dim');
      o += text(LX(l1), sy0 + 16, '1', 'lbl sm', 'middle', sty('fill:#4f8fd6')) + text(LX(l2), sy0 + 16, '2', 'lbl sm', 'middle', sty('fill:#d2691e'));
      o += text(sx0, 226, 'the helium line, divided by the continuum', 'lbl sm');
      return o;
    },
    readout(s) {
      const [K1, K2] = this.K(s), th = 2 * Math.PI * s.ph, v1 = K1 * Math.cos(th), v2 = -K2 * Math.cos(th);
      return `<p>Now: star 1 <b>${f(v1, 0)} km/s</b>, star 2 <b>${f(v2, 0)} km/s</b> (+ away, − toward). Shifts of the line: ${f(587.56 * v1 / 299792, 3)} nm and ${f(587.56 * v2 / 299792, 3)} nm.</p>` +
        `<p>The heights of the two waves: <i>K</i><sub>1</sub> = ${f(K1, 0)} km/s, <i>K</i><sub>2</sub> = ${f(K2, 0)} km/s, and ${frac('<i>K</i><sub>2</sub>', '<i>K</i><sub>1</sub>')} = <b>${f(K2 / K1, 2)}</b>, the same as ${frac('<i>M</i><sub>1</sub>', '<i>M</i><sub>2</sub>')}. ` +
        `At this tilt we see only sin ${s.inc}° = ${f(Math.sin(s.inc * D2R), 2)} of each star’s true speed. (A made-up pair.)</p>`;
    },
  };

  // ======================================================= clusters.html: main-sequence fitting
  const MS = (c) => 1.0 + 7.5 * c + 2.0 * c * c;        // a made-up main sequence: magnitude against a made-up colour 0..1
  const NEAR = (() => { const r = rnd(7), out = []; for (let c = 0.3; c <= 1.001; c += 0.045) out.push([c + (r() - 0.5) * 0.02, MS(c) + (r() - 0.5) * 0.3]); out.push([0.2, 1.2], [0.26, 1.5]); return out; })();
  const FAR = (() => { const r = rnd(11), out = []; for (let c = 0.06; c <= 1.001; c += 0.05) out.push([c + (r() - 0.5) * 0.02, MS(c) + 1.7 + (r() - 0.5) * 0.3]); return out; })();
  W['d-msfit'] = {
    title: 'Sliding a far cluster’s main sequence onto a near one’s (made-up clusters)', w: 760, h: 330,
    state: { dm: 0 },
    sliders: [{ key: 'dm', label: 'Subtract from the far cluster’s magnitudes', min: 0, max: 3.5, step: 0.02, fmt: (v) => f(v, 2) }],
    g() { return { x0: 70, x1: 730, y0: 290, y1: 20 }; },
    X(c) { const g = this.g(); return g.x0 + (g.x1 - g.x0) * c; },
    Y(m) { const g = this.g(); return g.y1 + (g.y0 - g.y1) * m / 13; },
    drag(h, p, s) { const g = this.g(); s.dm = clamp(Math.round(((MS(0.75) + 1.7) - (p.y - g.y1) / (g.y0 - g.y1) * 13) * 50) / 50, 0, 3.5); },
    key(h, d, s) { s.dm = clamp(Math.round((s.dm + d * 0.02) * 50) / 50, 0, 3.5); },
    render(s) {
      const g = this.g();
      let o = `<rect x="${this.X(0.4)}" y="${g.y1}" width="${this.X(1) - this.X(0.4)}" height="${g.y0 - g.y1}" ${sty('fill:var(--accent-soft);opacity:.6')}/>` + text(this.X(0.42), g.y0 - 8, 'fit here, where both clusters are still on the main sequence', 'lbl sm');
      o += line(g.x0, g.y0, g.x1, g.y0, 'dim') + line(g.x0, g.y0, g.x0, g.y1, 'dim') + text((g.x0 + g.x1) / 2, g.y0 + 22, 'colour: bluer ←  → redder', 'lbl sm', 'middle');
      for (let m = 0; m <= 12; m += 2) o += line(g.x0 - 5, this.Y(m), g.x0, this.Y(m), 'dim') + text(g.x0 - 8, this.Y(m) + 4, String(m), 'lbl sm', 'end');
      o += text(g.x0 - 30, 12, 'magnitude (brighter up)', 'lbl sm');
      for (const [c, m] of NEAR) o += circ(this.X(c), this.Y(m), 4.5, '', sty('fill:#4f8fd6'));
      for (const [c, m] of FAR) o += circ(this.X(c), this.Y(m - s.dm), 4.5, '', sty('fill:none;stroke:#d2691e;stroke-width:2'));
      const hc = 0.75, hy = this.Y(MS(hc) + 1.7 - s.dm);
      o += handle('far', 'the far cluster: drag it up or down; arrow keys move it', circ(this.X(hc) + 30, hy, 8, '', sty('fill:#d2691e')) + circ(this.X(hc) + 30, hy, 18, 'ix-grab'));
      o += text(this.X(0.03), this.Y(10), '● near cluster', 'lbl', 'start', sty('fill:#4f8fd6')) + text(this.X(0.03), this.Y(11.2), '○ far cluster', 'lbl', 'start', sty('fill:#d2691e'));
      return o;
    },
    readout(s) {
      let n = 0, sum = 0;
      for (const [c, m] of FAR) if (c >= 0.4) { sum += (m - s.dm - MS(c)) ** 2; n++; }
      const rms = Math.sqrt(sum / n), r = 10 ** (s.dm / 5);
      return `<p>Shifted by Δ<i>m</i> = <b>${f(s.dm, 2)}</b>: the far cluster’s stars sit, on average, ${f(rms, 2)} magnitudes off the near cluster’s band in the shaded part.</p>` +
        `<p class="ix-eq">${frac('<i>d</i><sub>far</sub>', '<i>d</i><sub>near</sub>')} = 10<sup>${frac('Δ<i>m</i>', '5')}</sup> = 10<sup>${frac(f(s.dm, 2), '5')}</sup> = <b>${f(r, 2)}</b></p>`;
    },
  };

  // ======================================================= clusters.html: the turnoff
  const MASSES = Array.from({ length: 28 }, (_, i) => 0.7 * (20 / 0.7) ** (i / 27));
  W['d-turnoff'] = {
    title: 'A made-up cluster growing old: the heaviest stars leave the main sequence first', w: 760, h: 320,
    state: { la: 7.5 },
    sliders: [{ key: 'la', label: 'Age of the cluster', min: 6.5, max: 10.1, step: 0.01, fmt: (v) => { const a = 10 ** v; return a >= 1e9 ? `${f(a / 1e9, 1)} billion years` : `${Math.round(a / 1e6)} million years`; } }],
    play: { key: 'la', rate: 0.4, max: 10.1 },
    X(T) { return 70 + 660 * (LOG(40000) - LOG(T)) / (LOG(40000) - LOG(2500)); },
    Y(L) { return 280 - 260 * (LOG(L) + 1) / 7; },
    render(s) {
      const age = 10 ** s.la;
      let o = `<rect x="70" y="20" width="660" height="260" ${sty('fill:none;stroke:var(--f-ink);stroke-width:1')}/>`;
      for (const t of [30000, 10000, 5000, 3000]) o += line(this.X(t), 280, this.X(t), 285, 'dim') + text(this.X(t), 299, t.toLocaleString('en-US'), 'lbl sm', 'middle');
      for (let e = 0; e <= 6; e += 2) o += line(65, this.Y(10 ** e), 70, this.Y(10 ** e), 'dim') + text(62, this.Y(10 ** e) + 4, e === 0 ? '1' : `10<tspan dy="-5" font-size="10">${e}</tspan>`, 'lbl sm', 'end');
      o += text(400, 316, 'temperature (K), hot on the left', 'lbl sm', 'middle') + text(74, 14, 'luminosity, in Suns', 'lbl sm');
      let gone = 0;
      for (const m of MASSES) {
        const L = m ** 3.5, T = 5772 * m ** 0.55, life = 1e10 * m ** -2.5;
        if (life >= age) o += circ(this.X(T), this.Y(L), 3 + m ** 0.35, '', sty(`fill:${starRgb(T)};stroke:var(--f-muted);stroke-width:.6`));
        else if (life > age / 1.3) { const Tg = 4300 - 600 * (1 - life / age) * 3, Lg = L * 1.6; o += circ(this.X(Tg), this.Y(Lg), 3 + m ** 0.35, '', sty(`fill:${starRgb(Tg)};stroke:var(--f-muted);stroke-width:.6`)); gone++; }
        else { o += circ(this.X(T), this.Y(L), 3 + m ** 0.35, '', sty('fill:none;stroke:var(--f-muted);stroke-width:.8;stroke-dasharray:2 2')); gone++; }
      }
      const mT = (age / 1e10) ** -0.4;
      if (mT < MASSES[MASSES.length - 1] && mT > MASSES[0]) { const T = 5772 * mT ** 0.55; o += line(this.X(T), 20, this.X(T), 280, 'ix-path') + text(this.X(T) + 6, 36, 'turnoff', 'lbl', 'start', sty('fill:#d2691e')); }
      o += text(730, 14, 'dashed rings: stars that have left the main sequence', 'lbl sm', 'end');
      return o;
    },
    readout(s) {
      const age = 10 ** s.la, mT = (age / 1e10) ** -0.4, T = 5772 * mT ** 0.55;
      return `<p>A star’s time on the main sequence, roughly: 10 billion years × (${frac('<i>M</i>', '<i>M</i><sub>☉</sub>')})<sup>−2.5</sup>. At this age every star heavier than about <b>${sig(mT, 2)}</b> Suns has used up the hydrogen in its core.` +
        (mT <= MASSES[MASSES.length - 1] ? ` The main sequence now ends near <b>${kfmt(T)} K</b>.` : ' None has left yet.') + `</p><p>A toy model with rough rules (<i>L</i> ∝ <i>M</i><sup>3.5</sup>), not the stellar models behind the lab’s table: use it for the idea, the lab’s table for the numbers.</p>`;
    },
  };
}
// ================================================= end GROUP D

// ================================================= GROUP E widgets (added by the E guide writer)
// Standard candles (cepheid-distance with rr-lyrae and calibrate, sn-ia with sn-types) and the Hubble law (hubble).
// Every number in these widgets is a made-up model number: none is a lab star's, supernova's or galaxy's.
const candCeph = (phi, rise = 0.28) => {      // Cepheid-like brightness, 1 at maximum, 0 at minimum; phi in cycles from a maximum
  phi = ((phi % 1) + 1) % 1;
  return phi < 1 - rise ? 0.5 * (1 + Math.cos(Math.PI * phi / (1 - rise))) : 0.5 * (1 - Math.cos(Math.PI * (phi - (1 - rise)) / rise));
};
const candAxes = (x0, y0, x1, y1) => line(x0, y1, x1, y1, 'dim') + line(x0, y1, x0, y0, 'dim');

// ------------------------------------------------------------ cand-sampling: how often to read a variable star
W['cand-sampling'] = {
  title: 'Reading a variable star: how often is often enough?', w: 760, h: 300,
  state: { P: 2.6, dt: 24, fold: false },
  sliders: [
    { key: 'P', label: 'Period (made-up star)', min: 0.3, max: 8, step: 0.05, fmt: (v) => `${f(v, 2)} days` },
    { key: 'dt', label: 'Time between readings', min: 0.5, max: 48, step: 0.5, fmt: (v) => v < 24 ? `${f(v, 1)} hours` : `${f(v / 24, v % 24 ? 2 : 0)} day${v === 24 ? '' : 's'}` },
  ],
  buttons: [['Fold on the period', (s) => { s.fold = true; }], ['Unfold', (s) => { s.fold = false; }]],
  T: 20,
  render(s) {
    const x0 = 60, x1 = 740, yt = 34, yb = 250, X = (u, span) => x0 + u / span * (x1 - x0), Y = (b) => yb - 14 - b * (yb - yt - 34);
    let o = candAxes(x0, yt - 10, x1, yb);
    const span = s.fold ? 2 : this.T;
    // the true curve, faint
    let d = '';
    const n = s.fold ? 400 : 2400;
    for (let i = 0; i <= n; i++) { const u = span * i / n, b = candCeph(s.fold ? u : u / s.P); d += (i ? 'L' : 'M') + f(X(u, span)) + ',' + f(Y(b)); }
    o += `<path d="${d}" style="fill:none;stroke:var(--f-muted);stroke-width:1;opacity:.45"/>`;
    // the readings
    const pts = [];
    for (let t = 0; t <= this.T + 1e-9; t += s.dt / 24) pts.push([t, candCeph(t / s.P)]);
    if (!s.fold) {
      o += `<path d="${pts.map(([t, b], i) => (i ? 'L' : 'M') + f(X(t, span)) + ',' + f(Y(b))).join('')}" style="fill:none;stroke:var(--accent);stroke-width:1.6"/>`;
      o += pts.map(([t, b]) => circ(X(t, span), Y(b), 3.2, 'ix-near')).join('');
      for (let k = 0; k <= this.T; k += 5) o += line(X(k, span), yb, X(k, span), yb + 5, 'ix-tick') + text(X(k, span), yb + 20, String(k), 'lbl sm', 'middle');
      o += text(x1, yb + 38, 'days', 'lbl sm', 'end');
    } else {
      for (const [t, b] of pts) { const ph = ((t / s.P) % 1 + 1) % 1; o += circ(X(ph, span), Y(b), 3.2, 'ix-near') + circ(X(ph + 1, span), Y(b), 3.2, 'ix-near', 'style="opacity:.5"'); }
      for (const k of [0, 0.5, 1, 1.5, 2]) o += line(X(k, span), yb, X(k, span), yb + 5, 'ix-tick') + text(X(k, span), yb + 20, String(k), 'lbl sm', 'middle');
      o += text(x1, yb + 38, 'phase: cycles since a maximum (two cycles shown)', 'lbl sm', 'end');
    }
    o += text(x0 - 14, (yt + yb) / 2, 'brighter ↑', 'lbl sm', 'middle', `transform="rotate(-90 ${x0 - 14} ${(yt + yb) / 2})"`);
    o += text(x0 + 8, yt - 14, s.fold ? 'folded: each reading placed by where in its cycle it was taken' : 'faint: what the star does · orange: your readings, joined up', 'lbl sm');
    return o;
  },
  readout(s) {
    const per = s.P * 24 / s.dt, n = Math.floor(this.T / (s.dt / 24)) + 1, cyc = this.T / s.P;
    let o = `<p><b>${f(per, 1)}</b> readings per cycle · ${n} readings in ${this.T} days · ${f(cyc, 1)} cycles covered.</p>`;
    if (s.fold) o += `<p>Folded: the time of each reading divided by the period, keeping only the fraction of a cycle. ${per < 2 ? 'Even with too few readings per cycle, folding on the right period brings back the shape, because the readings fall at different points of the cycle. With a wrong period they scatter: try nudging the period.' : 'The readings fall on one curve: the right period.'}</p>`;
    else if (per < 2) o += '<p class="ix-good">Fewer than two readings per cycle: joining the dots draws a slower wave that is not there. Read more often, or fold.</p>';
    else if (per < 6) o += '<p>Enough to see that it varies, but the fast rise is easy to miss. More readings per cycle, or several cycles folded together, show the shape.</p>';
    else o += '<p>Plenty of readings per cycle: the shape and the moments of maximum are clear.</p>';
    return o;
  },
};

// ------------------------------------------------------------ cand-modulus: distance, brightness and magnitudes
W['cand-modulus'] = {
  title: 'The same star, farther away', w: 760, h: 300,
  state: { lg: 2 },
  x0: 150, x1: 700,
  X(lg) { return this.x0 + (lg - 1) / 4 * (this.x1 - this.x0); },
  drag(h, p, s) { s.lg = clamp(1 + (p.x - this.x0) / (this.x1 - this.x0) * 4, 1, 5); },
  key(h, d, s) { s.lg = clamp(s.lg + d * 0.01, 1, 5); },
  render(s) {
    const ya = 230, x = this.X(s.lg), r = Math.pow(10, s.lg - 1);
    let o = '';
    // the two stars in the sky: the same star at 10 pc and at d
    const disc = (cx, cy, k) => { const rad = clamp(22 * Math.sqrt(k), 1.1, 22); return circ(cx, cy, rad, 'sun', `style="opacity:${f(clamp(0.35 + 0.65 * Math.sqrt(k) * 4, 0.35, 1), 2)}"`); };
    o += `<rect class="ix-skybox" x="80" y="16" width="250" height="120" rx="8"/><rect class="ix-skybox" x="450" y="16" width="250" height="120" rx="8"/>`;
    o += disc(205, 70, 1) + text(205, 128, 'the star at 10 pc', 'lbl sm ix-onsky', 'middle');
    o += disc(575, 70, 1 / (r * r)) + text(575, 128, 'the same star at your distance', 'lbl sm ix-onsky', 'middle');
    // the distance axis (log) and the magnitude-difference axis under it
    o += line(this.x0, ya, this.x1, ya, 'dim');
    for (let k = 1; k <= 5; k++) {
      const X = this.X(k), lab = ['10 pc', '100 pc', '1,000 pc', '10,000 pc', '100,000 pc'][k - 1];
      o += line(X, ya - 6, X, ya + 6, 'ix-tick') + text(X, ya - 12, lab, 'lbl sm', 'middle') + text(X, ya + 24, String(5 * (k - 1)), 'lbl sm', 'middle');
    }
    o += text(this.x0 - 42, ya - 12, 'distance', 'lbl sm', 'end') + text(this.x0 - 42, ya + 24, '<tspan font-style="italic">m</tspan> − <tspan font-style="italic">M</tspan>', 'lbl sm', 'end');
    o += line(this.x0, ya, x, ya, 'ix-base');
    o += handle('star', 'the star: left and right arrow keys move it nearer or farther', circ(x, ya, 8, 'sun') + circ(x, ya, 20, 'ix-grab'));
    o += text(740, 292, 'each tenfold step in distance is the same length · drag the star', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const r = Math.pow(10, s.lg - 1), d = 10 * r, mM = 5 * (s.lg - 1);
    const big = (v) => v >= 100 ? Math.round(v).toLocaleString('en-US') : f(v, v >= 10 ? 1 : 2).replace(/\.0+$/, '');
    return `<p>Distance <b>${big(d)} pc</b>: ${frac('<i>d</i>', '10 pc')} = ${big(r)}. The star looks ${r < 1.005 ? 'as bright as' : `${frac('1', big(r * r))} as bright as`} it would at 10 pc ` +
      `(${big(r)}² = ${big(r * r)}).</p><p class="ix-eq"><i>m</i> − <i>M</i> = 5 log ${frac('<i>d</i>', '10 pc')} = 5 × ${f(Math.log10(r), 3)} = <b>${f(mM, 2)}</b> magnitudes fainter.</p>` +
      '<p>Ten times farther is a hundred times fainter, which is 5 magnitudes: so every tenfold step in distance adds 5 to <i>m</i> − <i>M</i>.</p>';
  },
};

// ------------------------------------------------------------ sn-stretch: the brighter Type Ia supernovae fade more slowly
// A schematic template (not any real supernova) and a made-up Phillips-like slope of 2 magnitudes of peak per magnitude of fade
// (exaggerated over a narrow range of fades, so that the change in the peak shows).
const snTemplate = (t) => {
  if (t < -18) return null;
  if (t <= 0) { const fl = Math.sin(Math.PI / 2 * (t + 18) / 18) ** 2; return fl < 0.025 ? null : -2.5 * Math.log10(fl); }
  return 1.9 * (1 - Math.exp(-t / 22)) + 0.012 * t;
};
W['sn-stretch'] = {
  title: 'Type Ia supernovae: the brighter, the slower', w: 760, h: 320,
  state: { s: 1.15, t: 15 },
  sliders: [{ key: 's', label: 'How slowly it evolves (1 = standard)', min: 0.8, max: 1.25, step: 0.01, fmt: (v) => `× ${f(v, 2)}` }],
  x0: 70, x1: 740, yt: 30, yb: 270, T0: -20, T1: 60,
  X(t) { return this.x0 + (t - this.T0) / (this.T1 - this.T0) * (this.x1 - this.x0); },
  Y(m) { return this.yt + (m + 0.6) / 4.1 * (this.yb - this.yt); },
  dm15(s) { return snTemplate(15 / s); },
  delta(s) { return 2.0 * (this.dm15(s) - this.dm15(1)); },        // the peak, in magnitudes relative to the standard one (negative: brighter)
  mag(s, t) { const m = snTemplate(t / s.s); return m == null ? null : m + this.delta(s.s); },
  drag(h, p, s) { s.t = clamp(Math.round(this.T0 + (p.x - this.x0) / (this.x1 - this.x0) * (this.T1 - this.T0)), -12, 60); },
  key(h, d, s) { s.t = clamp(s.t + d, -12, 60); },
  curve(fn) { let d = '', on = false; for (let i = 0; i <= 800; i++) { const t = this.T0 + (this.T1 - this.T0) * i / 800, m = fn(t); if (m == null || m > 3.4) { on = false; continue; } d += (on ? 'L' : 'M') + f(this.X(t)) + ',' + f(this.Y(m)); on = true; } return d; },
  render(s) {
    let o = candAxes(this.x0, this.yt - 8, this.x1, this.yb);
    for (let t = -20; t <= 60; t += 10) o += line(this.X(t), this.yb, this.X(t), this.yb + 5, 'ix-tick') + text(this.X(t), this.yb + 20, String(t), 'lbl sm', 'middle');
    o += text(this.x1, this.yb + 38, 'days from the peak', 'lbl sm', 'end');
    o += text(this.x0 - 16, (this.yt + this.yb) / 2, 'brighter ↑', 'lbl sm', 'middle', `transform="rotate(-90 ${this.x0 - 16} ${(this.yt + this.yb) / 2})"`);
    o += `<path d="${this.curve((t) => snTemplate(t))}" style="fill:none;stroke:var(--f-muted);stroke-width:1.5;stroke-dasharray:6 4"/>`;
    o += `<path d="${this.curve((t) => this.mag(s, t))}" style="fill:none;stroke:var(--accent);stroke-width:2.6"/>`;
    o += text(this.X(28), this.Y(3.25), 'dashed: a standard one', 'lbl sm');
    const pk = this.mag(s, 0), m15 = this.mag(s, 15);
    o += line(this.X(0), this.Y(pk), this.X(26), this.Y(pk), 'ix-vert') + line(this.X(15), this.Y(m15), this.X(26), this.Y(m15), 'ix-vert');
    o += line(this.X(24), this.Y(pk), this.X(24), this.Y(m15), 'ix-pole') + text(this.X(25.5), (this.Y(pk) + this.Y(m15)) / 2 + 5, 'fade in 15 days', 'lbl sm');
    const mt = this.mag(s, s.t);
    o += handle('t', 'the cursor: left and right arrow keys move it a day', line(this.X(s.t), this.yt, this.X(s.t), this.yb, 'ix-star-line') +
      (mt != null ? circ(this.X(s.t), this.Y(mt), 5, 'ix-near') : '') + `<rect x="${f(this.X(s.t) - 12)}" y="${this.yt}" width="24" height="${this.yb - this.yt}" class="ix-grab"/>`);
    o += text(this.x1, this.yt - 12, 'made-up model · no real supernova’s magnitudes', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const dl = this.delta(s.s), mt = this.mag(s, s.t), fac = Math.pow(10, -0.4 * dl), dist = Math.pow(10, 0.2 * dl);
    const cmp = Math.abs(dl) < 0.005 ? 'exactly as bright as the standard one' : `${f(Math.abs(dl), 2)} magnitudes ${dl < 0 ? 'brighter' : 'fainter'} at its peak than the standard one: ${f(fac, 2)} times its light`;
    return `<p>Cursor: day ${s.t}${mt != null ? `, ${f(mt - this.mag(s, 0), 2)} magnitudes below this one’s peak` : ''}. This supernova fades <b>${f(this.dm15(s.s), 2)}</b> magnitudes in the 15 days after its peak, and is ${cmp}.</p>` +
      `<p>Treat it as a standard one and the distance you work out is ${Math.abs(dist - 1) < 0.005 ? 'right' : `<b>${f(dist, 2)}</b> times the true distance`}. Measuring the fade tells you which kind you have, and lets you correct for it.</p>`;
  },
};

// ------------------------------------------------------------ hub-redshift: pin a line, get a velocity
W['hub-redshift'] = {
  title: 'Measure a galaxy’s velocity from its calcium lines', w: 760, h: 300,
  state: { v: 4170, pin: 400, show: false },
  buttons: [['Another galaxy', (s) => { s.v = 600 + Math.round(Math.random() * 84) * 100 + Math.round(Math.random() * 99); s.show = false; }], ['Show the model’s velocity', (s) => { s.show = !s.show; }]],
  L0: 385, L1: 420, x0: 50, x1: 740, yt: 40, yb: 220, K: 393.37, H: 396.85, C: 3.0e5,
  X(l) { return this.x0 + (l - this.L0) / (this.L1 - this.L0) * (this.x1 - this.x0); },
  lam(x) { return this.L0 + (x - this.x0) / (this.x1 - this.x0) * (this.L1 - this.L0); },
  flux(l, s) {
    const z = s.v / this.C, cont = 0.55 + 0.35 * (l - this.L0) / (this.L1 - this.L0);
    let t = 1; for (const [lab, dep, w] of [[this.K, 0.62, 0.9], [this.H, 0.55, 0.9]]) t *= 1 - dep * Math.exp(-0.5 * ((l - lab * (1 + z)) / w) ** 2);
    const nz = Math.sin(l * 91.7 + s.v) * 0.005 + Math.sin(l * 37.3) * 0.004;
    return cont * t * (1 + nz);
  },
  drag(h, p, s) { s.pin = clamp(this.lam(p.x), this.L0, this.L1); },
  key(h, d, s) { s.pin = clamp(s.pin + d * 0.01, this.L0, this.L1); },
  render(s) {
    const Y = (v) => this.yb - v * (this.yb - this.yt);
    let o = candAxes(this.x0, this.yt - 10, this.x1, this.yb);
    for (let l = 385; l <= 420; l += 5) o += line(this.X(l), this.yb, this.X(l), this.yb + 5, 'ix-tick') + text(this.X(l), this.yb + 20, String(l), 'lbl sm', 'middle');
    o += text(this.x1, this.yb + 38, 'wavelength (nm)', 'lbl sm', 'end');
    let d = ''; for (let i = 0; i <= 700; i++) { const l = this.L0 + (this.L1 - this.L0) * i / 700; d += (i ? 'L' : 'M') + f(this.X(l)) + ',' + f(Y(this.flux(l, s))); }
    o += `<path d="${d}" style="fill:none;stroke:var(--f-ink);stroke-width:1.4"/>`;
    for (const [lab, n] of [[this.K, 'K'], [this.H, 'H']]) o += line(this.X(lab), this.yt - 6, this.X(lab), this.yb, 'ix-vert') + text(this.X(lab), this.yt - 12, `${n} in the lab`, 'lbl sm', n === 'K' ? 'end' : 'start');
    const xp = this.X(s.pin);
    o += handle('pin', 'the pin: left and right arrow keys move it 0.01 nm', line(xp, this.yt, xp, this.yb, 'ix-pole') + circ(xp, this.yt + 4, 6, 'ix-near') +
      `<rect x="${f(xp - 12)}" y="${this.yt}" width="24" height="${this.yb - this.yt}" class="ix-grab"/>`);
    o += text(this.x0 + 6, this.yb - 8, 'a model spectrum, made-up velocity', 'lbl sm');
    return o;
  },
  readout(s) {
    const dl = s.pin - this.K, v = this.C * dl / this.K;
    let o = `<p>Pin at <b>${f(s.pin, 2)} nm</b>. If it is on the K line: Δλ = ${f(s.pin, 2)} − 393.37 = <b>${f(dl, 2)} nm</b>.</p>` +
      `<p class="ix-eq"><i>v</i> = <i>c</i> × ${frac('Δλ', 'λ<sub>lab</sub>')} = 3.00 × 10<sup>5</sup> km/s × ${frac(f(dl, 2) + ' nm', '393.37 nm')} = <b>${Math.round(v).toLocaleString('en-US')} km/s</b></p>` +
      `<p>A pin 0.01 nm off changes this by ${f(this.C * 0.01 / this.K, 0)} km/s. Check with the H line: does it give the same velocity?</p>`;
    if (s.show) o += `<p class="ix-good">This model galaxy was given ${s.v.toLocaleString('en-US')} km/s.</p>`;
    return o;
  },
};

// ------------------------------------------------------------ hub-expand: no centre, and v proportional to d from anywhere
W['hub-expand'] = {
  title: 'A stretching universe, seen from any galaxy', w: 760, h: 360,
  state: { a: 1.0, home: 0 },
  sliders: [{ key: 'a', label: 'Time: how much it has stretched', min: 1, max: 1.6, step: 0.01, fmt: (v) => `× ${f(v, 2)}` }],
  play: { key: 'a', rate: 0.12, max: 1.6 },
  G: [[0, 0], [-120, -60], [95, -95], [150, 40], [-60, 85], [-210, 30], [40, 120], [230, -40], [-170, -110], [120, 125], [-260, -60], [280, 90], [-40, -130], [200, -120]],
  names: 'ABCDEFGHIJKLMN',
  pos(s, i) { const [hx, hy] = this.G[s.home], [x, y] = this.G[i]; return [380 + 0.6 * s.a * (x - hx), 175 + 0.6 * s.a * (y - hy)]; },
  start(s, i) { const [hx, hy] = this.G[s.home], [x, y] = this.G[i]; return [380 + 0.6 * (x - hx), 175 + 0.6 * (y - hy)]; },
  drag(h, p, s) { s.home = +h.slice(1); },
  key(h, d, s) { s.home = +h.slice(1); },
  render(s) {
    let o = '';
    this.G.forEach((g, i) => {
      if (i === s.home) return;
      const [x0, y0] = this.start(s, i), [x, y] = this.pos(s, i);
      if (s.a > 1.005) o += line(x0, y0, x, y, 'ix-sunray ix-strong');
    });
    this.G.forEach((g, i) => {
      const [x, y] = this.pos(s, i), me = i === s.home;
      o += handle('g' + i, `galaxy ${this.names[i]}: click to watch from here`, circ(x, y, me ? 9 : 6, me ? 'ix-near' : 'ix-star') + circ(x, y, 16, 'ix-grab')) +
        text(x + 10, y - 8, this.names[i], me ? 'lbl' : 'lbl sm');
    });
    o += text(12, 22, `watching from galaxy ${this.names[s.home]} (click another galaxy to move there)`, 'lbl sm');
    o += text(748, 352, 'yellow: how far each galaxy has moved · made-up positions', 'lbl sm', 'end');
    return o;
  },
  readout(s) {
    const [hx, hy] = this.G[s.home];
    const others = this.G.map(([x, y], i) => [i, Math.hypot(x - hx, y - hy)]).filter(([i]) => i !== s.home).sort((p, q) => p[1] - q[1]);
    const pick = [others[0], others[Math.floor(others.length / 2)], others[others.length - 1]];
    const rows = pick.map(([i, r0]) => `<tr><td>${this.names[i]}</td><td>${f(r0 * s.a, 0)}</td><td>${f(r0 * (s.a - 1), 0)}</td><td>${s.a > 1.005 ? f((s.a - 1) / s.a, 3) : '–'}</td></tr>`).join('');
    return `<p>From galaxy <b>${this.names[s.home]}</b>, three others (distances in made-up units):</p>` +
      `<table class="rec"><tr><th>Galaxy</th><th>Distance now</th><th>How far it moved</th><th>${frac('moved', 'distance now')}</th></tr>${rows}</table>` +
      '<p>The last column is the same for every galaxy: in the same time, a galaxy twice as far moves twice as far, so it moves twice as fast. Move to another galaxy: is it any different?</p>';
  },
};
// ================================================= end GROUP E

for (const fig of document.querySelectorAll('figure.ix[data-ix]')) mount(fig);

// The book (guide/book/book.js) adds its own widgets to these and mounts them.
export { W, mount, NS, D2R, R2D, f, clamp, frac, circ, line, text, handle, phase };
