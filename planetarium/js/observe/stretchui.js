// observe/stretchui.js: the stretch controls under a frame. All the mathematics is in imaging/stretch.js; this file is the menu,
// the sliders, and the histogram with the stretch drawn over it, whose nodes can be pulled about by hand ("Curve").
//  * Presets: picking one sets its number so that the background comes out equally bright (25 % of white) in each, so the
//    presets can be compared. The black point goes just below the background unless it was already set.
//  * "Linear, darkest to brightest" is a straight line over the numbers the frame has (all but the lowest and highest thousandth): for flats.
//  * Curve: starts from the shape of the stretch that was in use. Nodes: drag; click the curve to add one; double-click, or
//    drag well outside the plot, to remove one. With the keyboard: Tab to a node, arrows to nudge (Shift: finer), Delete.
//    The two end nodes only go up and down: the triangles under the plot are the black and white points.
//  * The histogram's axis can be zoomed (buttons or wheel) and moved (drag an empty place), since a night-sky frame has nearly
//    all of its pixels within the first few percent of the range.
//  * A color picture: one stretch for the three colors, or one each ("Same for all colors" off).
import { STRETCHES, MAX16, MIN_GAP, cleanStretch, autoStretch, toCurve, stretchFunction, colorLuts, pooledStats, percentile } from '../imaging/stretch.js';
import { el, readNumber, selectAllOnFocus } from '../xui.js';

const MENU = [['linear', 'Linear'], ['auto', 'Auto'], ['fit', 'Linear, darkest to brightest'], ['asinh', 'Arcsinh'], ['atan', 'Arctangent'], ['log', 'Logarithm'], ['gamma', 'Square root (gamma)'], ['mtf', 'Midtone'], ['curve', 'Curve (by hand)']];
const TARGET = { key: 'target', label: 'Background', min: 0.02, max: 0.7, scale: 'linear' };      // Auto's own number: how bright the background becomes
const TARGET0 = 0.25, SLIDER = 1000, OFF = 40;                                                     // OFF: px outside the plot that remove a node
const COLORS = ['#f08a7c', '#8fdc9a', '#86b4ff'], NAMES = ['red', 'green', 'blue'], PADX = 9, PADY = 8;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fmt = (v) => Math.round(v).toLocaleString('en-US');

// a slider's place (0 to 1) <-> the number: even steps, even steps in the logarithm, or in log(m / (1 - m)); black and white by cubes
const SCALES = {
  linear: [(v) => v, (s) => s], log: [Math.log, Math.exp], logit: [(v) => Math.log(v / (1 - v)), (s) => 1 / (1 + Math.exp(-s))], cube: [Math.cbrt, (s) => s * s * s],
};
const toSlider = (p, v) => { const f = SCALES[p.scale][0], a = f(p.min), b = f(p.max); return (f(clamp(v, p.min, p.max)) - a) / (b - a); };
const fromSlider = (p, s) => { const [f, g] = SCALES[p.scale], a = f(p.min), b = f(p.max); return clamp(g(a + s * (b - a)), p.min, p.max); };
const POINT = { min: 0, max: MAX16, scale: 'cube' };

export function createStretchUI({ onChange }) {
  const left = el('div', 'obi-plotbox', `
    <div class="obi-plot" id="obiPlot"><canvas class="obi-hist" id="obiHist" role="img" aria-label="Histogram: how many pixels have each value, with the stretch drawn over it"></canvas></div>
    <div class="obi-plotbar"><span class="obi-range" id="obiRange"></span>
      <label class="obi-chk" title="Draw the counts on a logarithmic scale, so that small numbers of pixels show"><input type="checkbox" id="obiLog" checked> Log counts</label>
      <span class="obi-zoom" role="group" aria-label="Histogram axis"><button type="button" class="btn quiet ob-small" id="obiZOut" title="Show more of the range" aria-label="Zoom the histogram out">−</button><button type="button" class="btn quiet ob-small" id="obiZIn" title="Zoom in on the background" aria-label="Zoom the histogram in">+</button><button type="button" class="btn quiet ob-small" id="obiZAll" title="Show the whole range, 0 to 65,535">All</button></span></div>`);
  const row = (id, label) => `<div class="obi-row" id="${id}Row"><label for="${id}" id="${id}L">${label}</label><input type="range" id="${id}" min="0" max="${SLIDER}" step="1"><input type="text" class="field obi-num" id="${id}V" inputmode="decimal" autocomplete="off" aria-labelledby="${id}L"></div>`;
  const right = el('div', 'obi-sl', `
    <div class="obi-pick"><label for="obiPreset">Stretch</label><select class="field" id="obiPreset">${MENU.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select>
      <button type="button" class="btn quiet ob-small" id="obiToCurve" title="Turn this stretch into a curve with nodes you can pull">Edit by hand</button>
      <button type="button" class="btn quiet ob-small" id="obiReset">Reset</button></div>
    ${row('obiPar', 'Strength')}${row('obiBlack', 'Black')}${row('obiWhite', 'White')}
    <div class="obi-hint" id="obiHint">Drag a node. Click the curve to add one; double-click a node, or drag it off the plot, to remove it.</div>
    <div class="obi-link" id="obiLinkRow" hidden><label class="obi-chk"><input type="checkbox" id="obiLinked" checked> Same for all colors</label>
      <span class="obi-seg" id="obiCh" role="group" aria-label="Color whose stretch the controls change">${NAMES.map((n, c) => `<button type="button" class="btn quiet ob-small" data-ch="${c}">${n[0].toUpperCase() + n.slice(1)}</button>`).join('')}</span></div>`);
  const $ = (id) => left.querySelector('#' + id) || right.querySelector('#' + id);
  const plot = $('obiPlot'), cv = $('obiHist');

  // the stretch in use: one description per color (all the same when linked; a gray picture uses the green one)
  const U = { preset: 'linear', target: TARGET0, ch: [], linked: true, cur: 1, from: null, view: [0, MAX16], log: true };
  let D = { counts: [new Uint32Array(65536)], stats: [], color: false, step: [1] };
  const linear = () => cleanStretch({ type: 'linear' });
  U.ch = [linear(), linear(), linear()];
  const act = () => U.ch[U.cur];
  const split = () => D.color && !U.linked;
  const statsFor = (c) => (split() ? D.stats[c] : D.stats.length > 1 ? pooledStats(D.stats) : D.stats[0]);
  /** Change the stretch: fn(old, color) -> new, for the colors the controls act on (every: all three, even when unlinked). */
  function put(fn, every = false) {
    if (split()) U.ch = U.ch.map((s, c) => (every || c === U.cur ? cleanStretch(fn(s, c)) : s));
    else { const s = cleanStretch(fn(act(), U.cur)); U.ch = [s, s, s]; }
  }

  // ---------------------------------------------------------------- presets
  const untouched = (s) => s.black === 0 && s.white === MAX16;
  function solve(kind, s, c, fresh = false) {
    if (kind === 'linear') return linear();
    if (kind === 'fit') { const L = split() ? [D.counts[c]] : D.counts; return cleanStretch({ type: 'linear', black: Math.min(...L.map((x) => percentile(x, 0.001))) - 1, white: Math.max(...L.map((x) => percentile(x, 0.999))) + 1 }); }
    if (kind === 'auto') return autoStretch(statsFor(c), { target: U.target });
    const keep = !fresh && !untouched(s);
    return autoStretch(statsFor(c), { type: kind, black: keep ? s.black : null, white: keep ? s.white : MAX16 });
  }
  function pick(kind) {
    if (kind === 'curve') {
      if (U.preset === 'curve') return;
      put((s) => toCurve(s), true); U.from = U.ch;
    } else { if (kind === 'auto' && U.preset !== 'auto') U.target = TARGET0; put((s, c) => solve(kind, s, c), true); }
    U.preset = kind;
    if (kind === 'linear') U.view = [0, MAX16]; else fitView();
    changed();
  }
  /** Auto and "darkest to brightest" are worked out again for every frame. */
  const self = () => U.preset === 'auto' || U.preset === 'fit';
  function reset() {
    if (U.preset === 'curve') { put((s, c) => U.from[c]); fitView(); } else { U.target = TARGET0; put((s, c) => solve(U.preset, s, c, true)); if (U.preset === 'linear') U.view = [0, MAX16]; else fitView(); }
    changed();
  }
  /** The part of the axis where the picture is: from a little below the black point to where the stretch is nearly white. */
  function fitView() {
    if (untouched(act()) && toCurve(act()).nodes.every((p) => p[0] === p[1])) { U.view = [0, MAX16]; return; }
    let lo = MAX16, hi = 0;
    for (const s of split() ? U.ch : [act()]) {
      const f = stretchFunction(s); let a = s.black, b = s.white;
      for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (f(m) < 0.88) a = m; else b = m; }
      lo = Math.min(lo, s.black); hi = Math.max(hi, b);
    }
    for (const c of D.counts) hi = Math.max(hi, Math.min(percentile(c, 0.99), lo + 3 * (hi - lo)));
    const w = Math.max(64, hi - lo); setView(lo - 0.08 * w, hi + 0.04 * w);
  }
  function setView(lo, hi) {
    const w = clamp(hi - lo, 32, MAX16); lo = clamp(lo, 0, MAX16 - w); U.view = [lo, lo + w];
  }
  function zoom(k, at) { const [lo, hi] = U.view, a = clamp(at, lo, hi); setView(a - (a - lo) * k, a + (hi - a) * k); draw(); }

  // ---------------------------------------------------------------- the plot
  const box = { w: 1, h: 1 };
  const px = (v) => PADX + (v - U.view[0]) / (U.view[1] - U.view[0]) * (box.w - 2 * PADX);
  const val = (x) => U.view[0] + (x - PADX) / (box.w - 2 * PADX) * (U.view[1] - U.view[0]);
  const py = (y) => box.h - PADY - y * (box.h - 2 * PADY);
  const lev = (y) => (box.h - PADY - y) / (box.h - 2 * PADY);
  const nodeV = (s, x) => s.black + x * (s.white - s.black);
  function draw() {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    box.w = r.width; box.h = r.height;
    const dpr = window.devicePixelRatio || 1, W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, box.w, box.h);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, box.w, box.h);
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; g.beginPath();
    for (const y of [0, 0.25, 0.5, 0.75, 1]) { const Y = Math.round(py(y)) + 0.5; g.moveTo(PADX, Y); g.lineTo(box.w - PADX, Y); } g.stroke();
    // the histogram: bars at least one pixel wide and at least one step of the camera's numbers
    const [lo, hi] = U.view, n = D.counts.length, bars = D.counts.map((c, k) => {
      const wide = Math.max(D.step[k], (hi - lo) / (box.w - 2 * PADX)), out = [];
      for (let a = Math.floor(lo / wide) * wide; a < hi; a += wide) { let s = 0; for (let v = Math.max(0, Math.ceil(a)), e = Math.min(65536, a + wide); v < e; v++) s += c[v]; out.push([a, wide, s]); }
      return out;
    });
    let mx = 1; for (const b of bars) for (const x of b) mx = Math.max(mx, x[2]);
    const tall = (s) => (U.log ? Math.log10(1 + s) / Math.log10(1 + mx) : s / mx);
    g.save(); g.beginPath(); g.rect(PADX, 0, box.w - 2 * PADX, box.h); g.clip();
    g.globalCompositeOperation = n > 1 ? 'lighter' : 'source-over';
    bars.forEach((b, k) => { g.fillStyle = n > 1 ? ['#5c2621', '#1f4d2b', '#20386c'][k] : '#6f8197'; for (const [a, w, s] of b) if (s) { const h = Math.max(1, tall(s) * (box.h - 2 * PADY)), x0 = px(a), x1 = px(a + w); g.fillRect(x0, box.h - PADY - h, Math.max(1, x1 - x0), h); } });
    g.globalCompositeOperation = 'source-over';
    // black and white points, then the stretch (each color's own, when they differ; the one being changed on top)
    const line = (s, color, w) => { const f = stretchFunction(s); g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let x = PADX; x <= box.w - PADX; x += 0.5) { const y = py(f(val(x))); x === PADX ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); };
    g.fillStyle = 'rgba(232,184,106,0.45)'; for (const v of [act().black, act().white]) g.fillRect(px(v) - 0.5, 0, 1, box.h);
    if (split()) for (const c of [0, 1, 2]) if (c !== U.cur) line(U.ch[c], COLORS[c] + '99', 1);
    line(act(), split() ? COLORS[U.cur] : '#e8b86a', 2);
    g.restore();
    $('obiRange').textContent = `${fmt(lo)} to ${fmt(hi)}${D.color ? '' : ' ADU'}`;
    handles();
  }

  // --- handles are real elements, so that the keyboard reaches them: the curve's nodes, and the black and white triangles
  const pool = [], tri = ['black', 'white'].map((key) => { const h = el('div', 'obi-tri'); h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-label', key === 'black' ? 'Black point' : 'White point'); h.setAttribute('aria-valuemin', 0); h.setAttribute('aria-valuemax', MAX16); h.dataset.key = key; plot.appendChild(h); return h; });
  function nodeEl(i) {
    if (!pool[i]) { const d = el('div', 'obi-node'); d.tabIndex = 0; d.setAttribute('role', 'slider'); d.setAttribute('aria-orientation', 'vertical'); d.setAttribute('aria-valuemin', 0); d.setAttribute('aria-valuemax', 100); d.dataset.i = i; plot.appendChild(d); pool[i] = d; }
    return pool[i];
  }
  let drag = null;
  const seen = (x) => x >= PADX - 1 && x <= box.w - PADX + 1;
  function handles() {
    const s = act(), N = s.type === 'curve' ? s.nodes : [];
    N.forEach(([x, y], i) => {
      const d = nodeEl(i), v = nodeV(s, x), X = px(v);
      d.hidden = !seen(X); d.style.left = X + 'px'; d.style.top = py(y) + 'px'; d.classList.toggle('end', i === 0 || i === N.length - 1);
      d.setAttribute('aria-valuenow', Math.round(100 * y)); d.setAttribute('aria-valuetext', `value ${fmt(v)} becomes ${Math.round(100 * y)} % of white`);
      d.setAttribute('aria-label', i === 0 ? 'Curve, black end' : i === N.length - 1 ? 'Curve, white end' : `Curve node ${i} of ${N.length - 2}`);
      d.title = `${fmt(v)} becomes ${Math.round(100 * y)} % of white`;
    });
    for (let i = N.length; i < pool.length; i++) pool[i].hidden = true;
    for (const h of tri) { const v = s[h.dataset.key], X = px(v); h.hidden = !seen(X); h.style.left = X + 'px'; h.setAttribute('aria-valuenow', Math.round(v)); h.title = `${h.dataset.key === 'black' ? 'Black' : 'White'} point: ${fmt(v)}`; }
  }
  /** Node i to (x, y), kept between its neighbors (so the curve cannot turn back); an end node only moves up and down. */
  function moveNode(i, x, y) {
    put((s) => {
      const N = s.nodes.map((p) => [...p]), a = N[i - 1], b = N[i + 1], gap = Math.max(2 * MIN_GAP, 1 / (s.white - s.black));
      N[i][1] = clamp(y, a ? a[1] : 0, b ? b[1] : 1);
      if (a && b) N[i][0] = b[0] - a[0] > 2 * gap ? clamp(x, a[0] + gap, b[0] - gap) : N[i][0];
      return { ...s, nodes: N };
    });
  }
  const dropNode = (i) => put((s) => ({ ...s, nodes: s.nodes.filter((p, k) => k !== i) }));
  const inner = (i) => i > 0 && i < act().nodes.length - 1;
  function setPoint(key, v) {
    if (U.preset === 'auto') U.preset = 'mtf'; else if (U.preset === 'fit') U.preset = 'linear';          // no longer what it chose
    put((s) => ({ ...s, [key]: key === 'black' ? clamp(v, 0, s.white - 1) : clamp(v, s.black + 1, MAX16) }));
  }

  // --- the pointer
  const at = (ev) => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  let lastTap = { i: -1, t: 0 };
  plot.addEventListener('pointerdown', (ev) => {
    if (ev.button || drag) return;
    ev.preventDefault();
    const [x, y] = at(ev), t = ev.target, s = act();
    if (t.dataset.key) { drag = { kind: 'point', key: t.dataset.key, el: t, dx: x - px(s[t.dataset.key]) }; t.focus({ preventScroll: true }); }
    else if (t.dataset.i !== undefined) {
      const i = +t.dataset.i;
      if (lastTap.i === i && ev.timeStamp - lastTap.t < 400 && inner(i)) { lastTap = { i: -1, t: 0 }; dropNode(i); changed(); return; }
      lastTap = { i, t: ev.timeStamp };
      drag = { kind: 'node', i, dx: x - px(nodeV(s, s.nodes[i][0])), dy: y - py(s.nodes[i][1]), x0: x, y0: y, moved: false }; t.focus({ preventScroll: true });
    } else {
      const v = val(x), f = stretchFunction(s), reach = ev.pointerType === 'mouse' ? 10 : 20;
      let near = Infinity; for (let u = -reach; u <= reach; u++) near = Math.min(near, Math.hypot(u, py(f(val(x + u))) - y));
      const X = (v - s.black) / (s.white - s.black);
      if (s.type === 'curve' && near <= reach && X > MIN_GAP && X < 1 - MIN_GAP && !s.nodes.some((p) => Math.abs(p[0] - X) < 2 * MIN_GAP)) {
        const Y = f(v), i = s.nodes.findIndex((p) => p[0] > X);
        put((c) => ({ ...c, nodes: [...c.nodes.slice(0, i), [X, Y], ...c.nodes.slice(i)] }));
        drag = { kind: 'node', i, dx: 0, dy: y - py(Y), x0: x, y0: y, moved: false }; lastTap = { i: -1, t: 0 }; changed(); pool[i].focus({ preventScroll: true });
      } else drag = { kind: 'pan', x, view: [...U.view] };
    }
    plot.setPointerCapture(ev.pointerId); drag.id = ev.pointerId;
    plot.classList.toggle('pan', drag.kind === 'pan');
  });
  plot.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const [x, y] = at(ev);
    if (drag.kind === 'pan') { const k = (drag.view[1] - drag.view[0]) / (box.w - 2 * PADX); setView(drag.view[0] - (x - drag.x) * k, drag.view[1] - (x - drag.x) * k); draw(); return; }
    if (drag.kind === 'point') { setPoint(drag.key, val(x - drag.dx)); changed(); return; }
    if (!drag.moved && Math.hypot(x - drag.x0, y - drag.y0) < 3) return;
    drag.moved = true; lastTap = { i: -1, t: 0 };
    const s = act(), away = inner(drag.i) && (y < -OFF || y > box.h + OFF || x < -OFF || x > box.w + OFF);
    drag.away = away; pool[drag.i].classList.toggle('away', away);
    moveNode(drag.i, (val(x - drag.dx) - s.black) / (s.white - s.black), lev(y - drag.dy)); changed();
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; drag = null; plot.classList.remove('pan');
    if (d.kind === 'node') { pool[d.i].classList.remove('away'); if (d.away && ev.type === 'pointerup') { dropNode(d.i); changed(); } }
  };
  plot.addEventListener('pointerup', end); plot.addEventListener('pointercancel', end);
  plot.addEventListener('wheel', (ev) => { ev.preventDefault(); if (!drag) zoom(Math.exp(ev.deltaY * 0.002), val(at(ev)[0])); }, { passive: false });
  // --- the keyboard (the sky's own shortcuts must not get these keys)
  plot.addEventListener('keydown', (ev) => {
    const t = ev.target, dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key], k = ev.shiftKey ? 0.2 : 1, dv = 2 * k * (U.view[1] - U.view[0]) / (box.w - 2 * PADX);
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (t.dataset.key && dir) { setPoint(t.dataset.key, act()[t.dataset.key] + (dir[0] + dir[1]) * Math.max(1, dv)); }
    else if (t.dataset.i !== undefined && dir) { const s = act(), i = +t.dataset.i, [x, y] = s.nodes[i]; moveNode(i, x + dir[0] * dv / (s.white - s.black), y + dir[1] * 0.02 * k); }
    else if (t.dataset.i !== undefined && (ev.key === 'Delete' || ev.key === 'Backspace')) { const i = +t.dataset.i; if (inner(i)) { dropNode(i); changed(); if (pool[i].hidden) plot.querySelector('.obi-node:not([hidden])')?.focus(); } ev.preventDefault(); ev.stopPropagation(); return; }
    else return;
    ev.preventDefault(); ev.stopPropagation(); changed();
  });

  // ---------------------------------------------------------------- the sliders and boxes
  const par = () => (U.preset === 'auto' ? TARGET : STRETCHES[act().type].param);
  const parValue = () => (U.preset === 'auto' ? U.target : act()[par().key]);
  function setPar(v) {
    const p = par(); v = clamp(v, p.min, p.max);
    if (U.preset === 'auto') { U.target = v; put((s, c) => solve('auto', s, c), true); } else put((s) => ({ ...s, [p.key]: v }));
  }
  const showPar = (v) => (U.preset === 'auto' ? `${Math.round(100 * v)} %` : v >= 1000 ? String(Math.round(v)) : String(+v.toPrecision(3)));
  $('obiPar').addEventListener('input', (e) => { setPar(fromSlider(par(), e.target.value / SLIDER)); changed(); });
  for (const [id, key] of [['obiBlack', 'black'], ['obiWhite', 'white']]) {
    $(id).addEventListener('input', (e) => { setPoint(key, Math.round(fromSlider(POINT, e.target.value / SLIDER))); changed(); });
    box_(id + 'V', (v) => setPoint(key, v));
  }
  selectAllOnFocus(right, '.obi-num');
  box_('obiParV', (v) => setPar(U.preset === 'auto' ? v / 100 : v), /%/);
  /** A box takes what was typed on Enter or on leaving it, never while typing; what cannot be read puts the old number back. */
  let typing = null;                       // the box with something half typed in it: left alone until Enter or leaving it
  function box_(id, take, unit) {
    const b = $(id);
    b.addEventListener('input', () => { typing = b; }); b.addEventListener('blur', () => { typing = null; controls(); });
    b.addEventListener('change', () => { typing = null; const r = readNumber(b.value, unit); if (r.v !== undefined) take(r.v); changed(true); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Escape') { typing = null; controls(true); b.blur(); } e.stopPropagation(); });
  }
  function controls(force = false) {
    const s = act(), p = par(), curve = U.preset === 'curve';
    const text = (id, t) => { if (force || typing !== $(id)) $(id).value = t; };
    $('obiPreset').value = U.preset; $('obiToCurve').hidden = curve; $('obiHint').hidden = !curve;
    $('obiReset').title = curve ? 'Put the curve back to the shape it started from' : 'Put this stretch back to its starting numbers';
    $('obiParRow').hidden = curve; $('obiParRow').classList.toggle('none', !p);       // Linear has no number: the row stays, empty
    if (p) { $('obiParL').textContent = p.label; $('obiPar').value = SLIDER * toSlider(p, parValue()); $('obiPar').setAttribute('aria-valuetext', showPar(parValue())); text('obiParV', showPar(parValue())); }
    for (const [id, key] of [['obiBlack', 'black'], ['obiWhite', 'white']]) { $(id).value = SLIDER * toSlider(POINT, s[key]); $(id).setAttribute('aria-valuetext', fmt(s[key])); text(id + 'V', String(Math.round(s[key]))); }
    $('obiLinkRow').hidden = !D.color; $('obiLinked').checked = U.linked; $('obiCh').hidden = !split();
    for (const b of $('obiCh').children) { b.classList.toggle('on', +b.dataset.ch === U.cur); b.setAttribute('aria-pressed', +b.dataset.ch === U.cur); }
  }
  function changed(force) { controls(force); draw(); onChange(); }
  $('obiPreset').addEventListener('change', (e) => pick(e.target.value));
  $('obiToCurve').addEventListener('click', () => pick('curve'));
  $('obiReset').addEventListener('click', reset);
  $('obiLog').addEventListener('change', (e) => { U.log = e.target.checked; draw(); });
  const middle = () => { const m = statsFor(U.cur).median; return m >= U.view[0] && m <= U.view[1] ? m : (U.view[0] + U.view[1]) / 2; };
  $('obiZIn').addEventListener('click', () => zoom(0.5, middle())); $('obiZOut').addEventListener('click', () => zoom(2, middle())); $('obiZAll').addEventListener('click', () => { U.view = [0, MAX16]; draw(); });
  $('obiLinked').addEventListener('change', (e) => {
    if (e.target.checked) { const s = act(); U.linked = true; U.ch = [s, s, s]; if (U.from) U.from = [U.from[U.cur], U.from[U.cur], U.from[U.cur]]; if (self()) put((x, c) => solve(U.preset, x, c)); }
    else { U.linked = false; if (self()) { put((x, c) => solve(U.preset, x, c), true); fitView(); } }
    changed();
  });
  $('obiCh').addEventListener('click', (e) => { const b = e.target.closest('[data-ch]'); if (b) { U.cur = +b.dataset.ch; controls(true); draw(); } });
  new ResizeObserver(() => draw()).observe(cv);

  /** The spacing of the camera's numbers (a 14-bit camera's 16-bit numbers go in fours): the smallest histogram bar that makes sense. */
  function spacing(c) { let g = 0, last = -1; for (let v = 0; v < 65535; v++) if (c[v]) { if (last >= 0) { let a = v - last, b = g; while (b) [a, b] = [b, a % b]; g = a; if (g === 1) return 1; } last = v; } return g || 1; }

  return {
    left, right,
    /** What is being stretched: counts (65,536 per color, or one for a gray picture) and their statistics. */
    setData({ counts, stats }) {
      const color = counts.length > 1;
      if (!color && !U.linked) { U.linked = true; U.ch = [U.ch[1], U.ch[1], U.ch[1]]; if (U.from) U.from = [U.from[1], U.from[1], U.from[1]]; }
      if (!color) U.cur = 1;
      D = { counts, stats, color, step: counts.map(spacing) };
      if (self()) { put((s, c) => solve(U.preset, s, c), true); fitView(); }
      controls(); draw();
    },
    /** A new frame: linear, the whole range, one stretch for all colors. */
    clear() { drag = null; Object.assign(U, { preset: 'linear', target: TARGET0, ch: [linear(), linear(), linear()], linked: true, cur: 1, from: null, view: [0, MAX16] }); },
    /** The stretch in use as JSON (imaging/stretch.js colorLuts reads it), and its three tables. */
    get: () => (split() ? { linked: false, channels: U.ch } : { linked: true, stretch: act() }),
    luts() { return colorLuts(this.get()); },
    /** Choose a preset, as from the menu. */
    preset: pick,
    redraw: draw, _state: U,
  };
}
