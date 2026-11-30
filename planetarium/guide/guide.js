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
W['eratosthenes'] = {
  title: 'Parallel sunlight on a round Earth', w: 640, h: 360,
  state: { R: 130, th: 18 },
  sliders: [{ key: 'R', label: 'Size of the Earth (drawing)', min: 70, max: 170, step: 1, fmt: (v) => `${v}` }],
  C: [230, 200],
  drag(h, p, s) { const [cx, cy] = this.C; s.th = clamp(Math.atan2(-(p.y - cy), p.x - cx) * R2D, 2, 60); },
  key(h, d, s) { s.th = clamp(s.th + d * 0.5, 2, 60); },
  render(s) {
    const [cx, cy] = this.C, R = s.R, a = s.th * D2R, P = (r, ang) => [cx + r * Math.cos(ang), cy - r * Math.sin(ang)];
    let o = '';
    for (let i = 0; i < 9; i++) { const y = 30 + i * 38, dy = y - cy; o += line(630, y, Math.abs(dy) < R ? cx + Math.sqrt(R * R - dy * dy) : 0, y, 'ix-sunray'); }
    o += circ(cx, cy, R, 'earth') + line(cx, cy, ...P(R, 0), 'ix-radius') + line(cx, cy, ...P(R, a), 'ix-radius');
    const S = P(R, 0), A = P(R, a), st = 26;
    o += line(...S, ...P(R + st, 0), 'ix-stick') + line(...A, ...P(R + st, a), 'ix-stick');
    o += line(...P(R + st, a), ...P(R + st + 60, a), 'ix-vert');                       // the vertical at Alexandria, extended
    const top = P(R + st, a);
    o += line(top[0], top[1], top[0] + 70, top[1], 'ix-sunray ix-strong');            // a ray through the stick's top
    o += `<path class="extra" d="M${f(cx + 34)},${f(cy)} A34,34 0 0,0 ${f(cx + 34 * Math.cos(a))},${f(cy - 34 * Math.sin(a))}"/>` + text(cx + 40, cy - 6, 'θ', 'lbl');
    const tA = (a > 0) ? `M${f(top[0] + 30)},${f(top[1])} A30,30 0 0,0 ${f(top[0] + 30 * Math.cos(a))},${f(top[1] - 30 * Math.sin(a))}` : '';
    o += `<path class="extra" d="${tA}"/>` + text(top[0] + 34, top[1] - 10, 'θ', 'lbl');
    o += handle('alex', 'Alexandria: arrow keys move it along the Earth', circ(...A, 6, 'dotc2') + circ(...A, 18, 'ix-grab'));
    o += text(S[0] + 6, S[1] + 18, 'Syene') + text(A[0] - 10, A[1] - 10, 'Alexandria', 'lbl sm', 'end');
    o += text(630, 352, 'cut through the Earth · sunlight from the right · not to scale', 'lbl sm', 'end');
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
W['months'] = {
  title: 'Star to star, and full Moon to full Moon', w: 760, h: 380,
  state: { t: 0 },
  sliders: [{ key: 't', label: 'Time (model days)', min: 0, max: 30, step: 0.1, fmt: (v) => f(v, 1) }],
  play: { key: 't', rate: 3, max: 30 },
  PM: 20, EW: 3,      // the Moon: 360° in 20 model days; the Earth: 3° a model day round the Sun
  render(s) {
    const S = [110, 350], RE = 270, psi = s.t * this.EW * D2R, E = [S[0] + RE * Math.cos(psi), S[1] - RE * Math.sin(psi)];
    const lam = s.t * 360 / this.PM * D2R, rm = 58, M = [E[0] + rm * Math.cos(lam), E[1] - rm * Math.sin(lam)];
    let o = `<path class="orbitc" d="M${S[0] + RE},${S[1]} A${RE},${RE} 0 0,0 ${f(S[0] + RE * Math.cos(1.7))},${f(S[1] - RE * Math.sin(1.7))}"/>`;
    o += circ(...S, 26, 'sun') + text(S[0] + 34, S[1] + 4, 'Sun', 'lbl sm');
    o += circ(...E, rm, 'orbitc') + circ(...E, 16, 'earth') + text(E[0], E[1] + 4, 'NP', 'lbl sm', 'middle', 'style="fill:#fff"');
    o += line(E[0] + 18, E[1], 750, E[1], 'ix-star-line') + text(748, E[1] - 6, 'to a far-off star', 'lbl sm', 'end');
    const away = Math.atan2(-(E[1] - S[1]), E[0] - S[0]);
    o += line(...E, E[0] + 90 * Math.cos(away), E[1] - 90 * Math.sin(away), 'ix-sunray');
    const kk = (1 + Math.cos(lam - away)) / 2;
    o += phase(...M, 11, 0.5, Math.atan2(-(S[1] - M[1]), S[0] - M[0]));
    o += `<rect class="ix-skybox" x="618" y="40" width="128" height="100" rx="8"/>` + phase(682, 82, 26, kk, (((lam - away) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) < Math.PI ? Math.PI : 0) + text(682, 130, 'the Moon from Earth', 'lbl sm ix-onsky', 'middle');
    o += text(12, 22, 'looking down on the North Pole (NP) · model numbers, the Earth’s motion exaggerated', 'lbl sm');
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
    const g = this.g(s), b = g.a * Math.sqrt(1 - s.e * s.e), C = [g.F[0] - g.a * s.e, g.F[1]];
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
for (const fig of document.querySelectorAll('figure.ix[data-ix]')) mount(fig);
