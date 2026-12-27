// guide/guide.js: the interactive figures of the lab guides. A guide page marks one with
//   <figure class="ix" data-ix="NAME" [data-…]> <p class="ix-ask">prompt</p> <div class="ix-fallback">text</div> <figcaption>…</figcaption> </figure>
// and this script replaces the fallback with an SVG drawn with the figure kit (bodies.js: the Earth, the Moon, the Sun, planets,
// rays and labels, as in the static figures; tools/guide/FIGURES.md), its controls (sliders, buttons, all one style in guide.css)
// and a live readout. Points marked data-h in a widget's drawing can be dragged (mouse, touch) or, once focused with Tab, moved
// with the arrow keys (Shift: bigger steps). With JavaScript off the fallback text stays, and the page's static figures still
// tell the story. No library. The figures are deliberately not to scale where scale would hand over a lab's measured answer.

const NS = 'http://www.w3.org/2000/svg';
const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const f = (x, n = 1) => Number(x).toFixed(n);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const W = {};
import { kit, num, starColour } from './bodies.js';     // the figure kit: Earth, Moon, Sun, planets, rays, labels (tools/guide/FIGURES.md)

// ---------------------------------------------------------------- what was set stays set
/** A drawing is found again as it was left, in this browser: its state (numbers, words, true/false, lists) is kept under the page, its name and its place on the page.
 *  It starts afresh when the drawing itself has changed since. "Start over" in a guide clears it with the rest (steps/guide.js: every key that begins with astro-ix:<page>). */
function kept(fig, s) {
  const same = [...document.querySelectorAll('figure.ix[data-ix]')].filter((x) => x.dataset.ix === fig.dataset.ix).indexOf(fig), page = location.pathname.split('/').pop().replace(/\.html$/, '');
  const KEY = `astro-ix:${page}${new URLSearchParams(location.search).has('practice') ? ':practice' : ''}:${fig.dataset.ix}:${same}`, text = () => JSON.stringify(s, (k, v) => (k[0] === '$' || typeof v === 'function' ? undefined : v)), from = text(); let last = from, t = 0;
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.from === from) { Object.assign(s, o.s); last = text(); } } catch (e) { /* nothing kept, or a private window */ }
  const put = () => { t = 0; const now = text(); if (now === last) return; last = now; try { if (now === from) localStorage.removeItem(KEY); else localStorage.setItem(KEY, `{"from":${JSON.stringify(from)},"s":${now}}`); } catch (e) { /* not kept */ } };
  addEventListener('pagehide', () => { if (t) { clearTimeout(t); put(); } });
  return () => { if (!t) t = setTimeout(put, 300); };
}
// ---------------------------------------------------------------- the frame
function mount(fig) {
  const spec = W[fig.dataset.ix];
  if (!spec) return;
  const s = Object.assign({}, spec.state, spec.init ? spec.init(fig.dataset) : {});
  const keep = kept(fig, s);
  const fb = fig.querySelector('.ix-fallback');
  const body = document.createElement('div'); body.className = 'ix-body';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'fig ix-svg'); svg.setAttribute('viewBox', `0 0 ${spec.w} ${spec.h}`);
  svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', spec.title);
  const ctrls = document.createElement('div'); ctrls.className = 'ix-ctrls';
  // the readout sits in a holder: the holder keeps the tallest height so far (the text below does not jump), the box hugs its text
  const out = document.createElement('div'); out.className = 'ix-out'; out.setAttribute('aria-live', 'polite');
  const outw = document.createElement('div'); outw.className = 'ix-outw'; outw.append(out);
  // the drawing: one SVG; a widget with spec.panes (its parts, [x, y, w, h] in drawing units) shows each part as its own SVG,
  // one above the other, when the figure is too narrow to show them side by side at a readable size (see layout() below)
  const panes = document.createElement('div'); panes.className = 'ix-panes'; panes.append(svg);
  body.append(panes, ctrls, outw);
  if (fb) fb.replaceWith(body); else fig.insertBefore(body, fig.querySelector('figcaption'));
  const inputs = {};
  // sliders: the label (with its units) and the value on one line, the track below (guide.css .ix-slider)
  for (const sl of spec.sliders || []) {
    if (s.rel && sl.relHide) continue;
    const lab = document.createElement('label'); lab.className = 'ix-slider';
    const id = `ix-${fig.dataset.ix}-${sl.key}-${Math.random().toString(36).slice(2, 7)}`;
    lab.innerHTML = `<span class="ix-lab">${(s.rel && sl.relLabel) || sl.label}</span><output for="${id}"></output><input type="range" id="${id}" min="${sl.min}" max="${sl.max}" step="${sl.step}">`;
    const inp = lab.querySelector('input');
    inp.value = s[sl.key];
    inp.addEventListener('input', () => { s[sl.key] = +inp.value; if (spec.onSlide) spec.onSlide(sl.key, s); update(); });
    if (sl.typed) typedSlider(lab, inp, sl, s, () => update());
    inputs[sl.key] = [inp, lab.querySelector(sl.typed ? '.ix-num' : 'output'), sl];
    ctrls.append(lab);
  }
  const btns = document.createElement('div'); btns.className = 'ix-btns';
  let timer = null;
  if (spec.play && !REDUCE) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ix-btn'; b.setAttribute('aria-pressed', 'false');
    const show = (on) => { b.textContent = on ? '❚❚ Pause' : '▶ Run'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    show(false);
    b.addEventListener('click', () => {
      if (timer) { cancelAnimationFrame(timer); timer = null; show(false); return; }
      const { key, rate, max } = spec.play; let last = performance.now();
      if (s[key] >= max) s[key] = inputs[key] ? inputs[key][2].min : 0;
      show(true);
      const tick = (now) => {
        s[key] = Math.min(max, s[key] + rate * Math.min(0.1, (now - last) / 1000)); last = now; update();
        if (s[key] >= max) { timer = null; show(false); return; }
        timer = requestAnimationFrame(tick);
      };
      timer = requestAnimationFrame(tick);
    });
    btns.append(b);
  }
  // buttons: [label, action] or [label, action, key]: with a key the button is a toggle, shown pressed while s[key] is true
  const pressed = [];
  if (spec.buttons) for (const [label, fn, key] of spec.buttons) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ix-btn'; b.textContent = label;
    if (key) pressed.push([b, key]);
    b.addEventListener('click', () => { fn(s); update(); }); btns.append(b);
  }
  // tick boxes: { key, label } for a true/false part of the state
  const checks = {};
  for (const t of spec.toggles || []) {
    const lab = document.createElement('label'); lab.className = 'ix-check';
    lab.innerHTML = `<input type="checkbox"><span>${t.label}</span>`;
    const inp = lab.querySelector('input'); inp.checked = !!s[t.key];
    inp.addEventListener('change', () => { s[t.key] = inp.checked; update(); });
    checks[t.key] = inp; btns.append(lab);
  }
  if (btns.childNodes.length) ctrls.append(btns);
  let active = null;
  const toSvg = (e, sv) => { const m = sv.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y }; };
  const wire = (sv) => {
    sv.addEventListener('pointerdown', (e) => {
      const h = e.target.closest('[data-h]'); if (!h) return;
      active = h.dataset.h; sv.setPointerCapture(e.pointerId); e.preventDefault();
      h.focus({ preventScroll: true });
      const p = toSvg(e, sv); if (p) { spec.drag(active, p, s); update(); }
    });
    sv.addEventListener('pointermove', (e) => { if (!active) return; const p = toSvg(e, sv); if (p) { spec.drag(active, p, s); update(); } });
    const up = () => { active = null; };
    sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
    sv.addEventListener('keydown', (e) => {
      const h = e.target.closest('[data-h]'); if (!h || !spec.key) return;
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); spec.key(h.dataset.h, d * (e.shiftKey ? 10 : 1), s); update();
    });
  };
  wire(svg);
  // side by side or stacked. Stacked, every part is the same drawing in its own SVG, cropped by its viewBox to that part (so a
  // widget's render() is unchanged; it may read s.$stack to move a corner note into the part it belongs to). The copies get
  // their own ids; a handle is focusable only in the part where it shows. The state lives in s, so nothing is lost on a switch.
  const svgs = [svg];
  let stacked = false;
  function layout(w) {
    if (!spec.panes || !w) return;
    const want = w < (spec.stackBelow || 0.76 * spec.w);
    if (want === stacked) return;
    stacked = want; s.$stack = want;
    while (svgs.length > 1) svgs.pop().remove();
    if (want) for (let i = 1; i < spec.panes.length; i++) {
      const sv = document.createElementNS(NS, 'svg');
      sv.setAttribute('class', 'fig ix-svg'); sv.setAttribute('role', 'group'); sv.setAttribute('aria-label', `${spec.title} (part ${i + 1})`);
      wire(sv); panes.append(sv); svgs.push(sv);
    }
    svgs.forEach((sv, i) => {
      const p = want ? spec.panes[i] : [0, 0, spec.w, spec.h];
      sv.setAttribute('viewBox', p.join(' '));
      sv.style.maxWidth = want ? `${Math.round(p[2] * 1.1)}px` : '';     // a small part is not blown up past its labels' normal size
    });
    panes.classList.toggle('ix-stacked', want);
    update();
  }
  function update() {
    const focused = document.activeElement && panes.contains(document.activeElement) ? document.activeElement.dataset.h : null;
    const html = spec.render(s);
    let refocus = !!focused;
    svgs.forEach((sv, i) => {
      sv.innerHTML = i ? html.replace(/(\sid="|url\(#|href="#)([^")]+)/g, `$1$2-p${i}`) : html;
      const p = stacked && spec.panes[i];
      for (const h of sv.querySelectorAll('[data-h]')) {
        h.setAttribute('class', (h.getAttribute('class') || '') + ' ix-h');
        h.setAttribute('role', 'application');      // (a name needs a role; this one lets the arrow keys through a screen reader)
        h.setAttribute('aria-label', h.dataset.label || 'drag me; arrow keys move it');
        let shows = true;
        if (p) { const b = h.getBBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; shows = x >= p[0] && x <= p[0] + p[2] && y >= p[1] && y <= p[1] + p[3]; }
        h.setAttribute('tabindex', shows ? '0' : '-1');
        if (!shows) h.setAttribute('aria-hidden', 'true');
        if (shows && refocus && h.dataset.h === focused) { h.focus({ preventScroll: true }); refocus = false; }
      }
    });
    for (const k in inputs) {
      const [inp, o, sl] = inputs[k];
      if (+inp.value !== s[k]) inp.value = s[k];
      if (sl.typed) { if (o !== document.activeElement) o.value = sl.fmt ? sl.fmt(s[k]) : String(s[k]); inp.style.setProperty('--p', `${f(clamp(100 * (s[k] - sl.min) / (sl.max - sl.min), 0, 100), 2)}%`); continue; }
      o.textContent = sl.fmt ? sl.fmt(s[k]) : s[k];
      inp.style.setProperty('--p', `${f(100 * (s[k] - sl.min) / (sl.max - sl.min), 2)}%`);
      inp.setAttribute('aria-valuetext', o.textContent);
    }
    for (const k in checks) checks[k].checked = !!s[k];
    for (const [b, k] of pressed) b.setAttribute('aria-pressed', s[k] ? 'true' : 'false');
    out.innerHTML = spec.readout ? spec.readout(s) : ''; keep();
    for (const t of out.querySelectorAll('table')) if (t.scrollWidth > t.clientWidth + 1) t.tabIndex = 0;      // a table too wide for the page scrolls: with the arrow keys too
    // the holder keeps the tallest height the readout has had at this width, so the text below it does not jump up and down;
    // the box itself hugs its text, so a short message leaves plain page below it, not an empty box
    const h = out.offsetHeight;
    if (h > outH) { outH = h; outw.style.minHeight = `${h}px`; }
  }
  let outH = 0, outW = 0;
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { const w = body.clientWidth; if (w !== outW) { outW = w; outH = 0; outw.style.minHeight = ''; layout(w); } }).observe(body);
  layout(body.clientWidth);
  update();
}

/** A slider whose value can also be typed (a measured number goes in as it was read), with − and + that keep stepping while held.
 *  Nothing typed is changed until the student is finished with it (Enter, or a click elsewhere). */
function typedSlider(lab, inp, sl, s, update) {
  const out = lab.querySelector('output'), box = document.createElement('input');
  box.type = 'text'; box.inputMode = 'decimal'; box.autocomplete = 'off'; box.className = 'ix-num'; box.setAttribute('aria-label', sl.label.replace(/<[^>]+>/g, '') + ', number'); out.replaceWith(box);
  lab.classList.add('ix-stepped', 'ix-typed'); lab.htmlFor = inp.id;
  const set = (v) => { s[sl.key] = v; if (sl.on) sl.on(s); update(); };
  const read = () => { const w = box.value.replace(/[\u2212\u2013]/g, '-').replace(/[^0-9.eE+-]/g, ''), v = w === '' ? NaN : Number(w); return Number.isFinite(v) ? v : null; };      // “89.89.87” is no number, not 89.89
  let fresh = false; box.addEventListener('focus', () => { fresh = true; box.select(); }); box.addEventListener('blur', () => { fresh = false; });
  box.addEventListener('click', () => { if (fresh) box.select(); fresh = false; });      // (the end of the click that gave it the focus would put the caret into the old number)
  box.addEventListener('input', () => { const v = read(); if (v != null && v >= (sl.lo ?? sl.min) && v <= (sl.hi ?? sl.max)) set(v); });
  const done = () => { const v = read(); if (v != null) set(clamp(v, sl.lo ?? sl.min, sl.hi ?? sl.max)); box.value = sl.fmt ? sl.fmt(s[sl.key]) : String(s[sl.key]); };
  box.addEventListener('change', done);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); box.select(); } });
  const mk = (dir) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ix-step ix-step-' + (dir < 0 ? 'dn' : 'up'); b.textContent = dir < 0 ? '−' : '+'; b.setAttribute('aria-label', dir < 0 ? 'less' : 'more');
    const step = () => { const st = +sl.step, dec = (String(sl.step).split('.')[1] || '').length; set(clamp(+((Math.round(s[sl.key] / st) + dir) * st).toFixed(dec), sl.min, sl.max)); };
    let t = 0; const again = () => { step(); t = setTimeout(again, 60); }, stop = () => { clearTimeout(t); t = 0; };
    b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); stop(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* old browser */ } step(); t = setTimeout(again, 420); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stop);
    b.addEventListener('click', (e) => { if (e.detail === 0) step(); }); b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  };
  inp.before(mk(-1)); inp.after(mk(1));
}

// ------------------------------------------------------------- drawing helpers
const handle = (name, label, inner) => `<g data-h="${name}" data-label="${label}">${inner}</g>`;
// ---- the figure kit in the widgets. Every widget draws its bodies, rays and labels with the kit (bodies.js). The pieces below
// are what the kit does not have yet (dark sky panels, star fields, charts and legends, sticks, coloured arrows, big star
// discs, lines across a cut Earth, a planet on the Sun):
// drawn here in the kit's style, to move into the kit later.
/** The widget's kit, reset for a new render (one kit per widget instance, so ids stay unique on the page). */
const kk = (s) => (s.$k || (s.$k = kit())).reset();
/** A point at distance r from (cx, cy) along screen angle a (degrees, 0 = right, 90 = up). */
const at = (cx, cy, r, a) => [cx + r * Math.cos(a * D2R), cy - r * Math.sin(a * D2R)];
/** Screen angle (degrees) from p to q. */
const dirTo = (p, q) => Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * R2D;
/** Colours for data in the charts, readable in both themes (guide.css sets --ix-a and --ix-b on figure.ix). */
const SER = { a: ['--ix-a', '#2f6db5'], b: ['--ix-b', '#d2691e'], key: ['--f-key', '#d2691e'], ink: ['--f-ink', '#2a323d'], muted: ['--f-muted', '#66717d'], accent: ['--accent', '#9a6b1c'], light: ['--f-ray-u', '#c98a12'] };
const cv = (c) => SER[c] ? `var(${SER[c][0]},${SER[c][1]})` : c;
/** A stroke or fill in a series colour: attribute plus style, like the kit's paint(). */
const sp = (prop, c) => SER[c] ? `${prop}="${SER[c][1]}" style="${prop}:${cv(c)}"` : `${prop}="${c}"`;
/** A dark sky panel (the kit's sky colour), with an optional caption along its bottom edge in the on-sky grey. */
function skybox(k, x, y, w, h, cap) {
  return `<rect class="ix-skybox" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="#0b1422"/>` +
    (cap ? k.label(x + w / 2, y + h - 10, cap, { size: 'sm', anchor: 'middle', color: 'onsky', halo: false }) : '');
}
/** Faint background stars in a box, the same every time (seed). */
function starfield(x, y, w, h, n, seed = 1) {
  let o = '', r = (seed * 9301 + 49297) % 233280;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) { const b = rnd(); o += `<circle cx="${f(x + 4 + rnd() * (w - 8))}" cy="${f(y + 4 + rnd() * (h - 8))}" r="${f(0.6 + 1.1 * b * b)}" fill="#dfe6f0" fill-opacity="${f(0.35 + 0.5 * b, 2)}"/>`; }
  return o;
}
/** A vertical stick (a gnomon, a pole) from p to q: dark, round-ended. */
const stick = (p, q) => `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="3" stroke-linecap="round"/>`;
/** A planet seen against the Sun: a black disc with a thin edge (Venus or Mercury in transit). */
const transitDisc = (x, y, r, ring = '#000') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#0d1118" stroke="${ring}" stroke-width="1.6"/>`;
/** A grab area (invisible; shows on hover and focus) for a draggable handle. */
const grab = (x, y, r) => `<circle class="ix-grab" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
/** The NP tag on an Earth seen from above the North Pole. */
const npTag = (k, x, y) => k.label(x, y + 3.5, 'NP', { size: 10, anchor: 'middle', color: 'white', halo: 'dark', weight: 700 });
/** An arrow in a series colour (the kit's arrows come in fixed kinds): a line and a filled head like the kit's. */
function arrowC(x1, y1, x2, y2, c, w = 2.2) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.max(8, w * 4.2), h = L * 0.42, ux = Math.cos(a), uy = Math.sin(a);
  if (Math.hypot(x2 - x1, y2 - y1) < L * 0.8) return '';
  return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2 - ux * L * 0.7)}" y2="${f(y2 - uy * L * 0.7)}" ${sp('stroke', c)} stroke-width="${w}" stroke-linecap="round"/>` +
    `<path d="M${f(x2)},${f(y2)}L${f(x2 - L * ux + h * uy)},${f(y2 - L * uy - h * ux)}L${f(x2 - L * 0.72 * ux)},${f(y2 - L * 0.72 * uy)}L${f(x2 - L * ux - h * uy)},${f(y2 - L * uy + h * ux)}Z" ${sp('fill', c)}/>`;
}
/** A star's disc drawn big (the H–R sizes, a binary pair): its colour, a soft darker limb, a thin rim. */
function starDisc(k, x, y, r, col) {
  const gid = k.id('sd');
  return `<defs><radialGradient id="${gid}"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.32"/></radialGradient></defs>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${gid})" stroke="#000" stroke-opacity="0.3" stroke-width="${f(Math.min(1.2, Math.max(0.5, r * 0.03)))}"/>`;
}
/** A line that crosses a cut through the Earth (centre C, radius R): dark ('oncut') where it lies on the cut face, the given
 *  kind outside it, so it reads on the pale cut and on the page in both themes. */
function cutRay(k, p, q, C, R, kind = 'line', o = {}) {
  const dx = q[0] - p[0], dy = q[1] - p[1], fx = p[0] - C[0], fy = p[1] - C[1], a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * a * c, pt = (t) => [p[0] + dx * t, p[1] + dy * t], seg = (t0, t1, kd) => t1 - t0 > 1e-6 ? k.ray(...pt(t0), ...pt(t1), kd, Object.assign({ head: 'none' }, o)) : '';
  if (disc <= 0) return seg(0, 1, kind);
  const t1 = clamp((-b - Math.sqrt(disc)) / (2 * a), 0, 1), t2 = clamp((-b + Math.sqrt(disc)) / (2 * a), 0, 1);
  const inside = kind === 'guide' || kind === 'sight'       // a dotted or dashed line stays dotted or dashed on the cut, in the cut's dark ink
    ? (t2 - t1 > 1e-6 ? `<line x1="${f(pt(t1)[0])}" y1="${f(pt(t1)[1])}" x2="${f(pt(t2)[0])}" y2="${f(pt(t2)[1])}" stroke="#2a323d" stroke-opacity="0.7" stroke-width="1.1" stroke-dasharray="${kind === 'guide' ? '2 4' : '6 4'}" stroke-linecap="round"/>` : '')
    : seg(t1, t2, 'oncut');
  return seg(0, t1, kind) + inside + seg(t2, 1, kind);
}
/** A smooth path through points [[x, y], ...]. */
const poly = (pts) => 'M' + pts.map(([x, y]) => `${f(x)},${f(y)}`).join('L');

/** A chart frame in the kit's style. o: { x0, x1 (left, right), y0, y1 (bottom, top) in figure units; x: [lo, hi], y: [lo, hi]
 *  (hi < lo flips an axis); xlog, ylog; xt, yt: ticks, numbers or [value, label]; xtitle, ytitle; grid: faint grid lines at the
 *  ticks; box: a full frame instead of two axes; xtt: x of the x title (right-aligned there); ytx, yty: move the y title }. Returns { X, Y, s: the SVG of the frame }. Tick labels
 *  are the kit's 'sm' labels; the y title sits above the axis, horizontal, so it reads at phone width. */
function chart(k, o) {
  const map = (lo, hi, a, b, lg) => (v) => { const t = lg ? (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)) : (v - lo) / (hi - lo); return a + (b - a) * t; };
  const X = map(o.x[0], o.x[1], o.x0, o.x1, o.xlog), Y = map(o.y[0], o.y[1], o.y0, o.y1, o.ylog);
  const T = (t) => Array.isArray(t) ? t : [t, num(t, Number.isInteger(t) ? 0 : String(t).split('.')[1].length)];
  let s = '';
  if (o.grid) {
    for (const t of o.xt || []) { const x = X(T(t)[0]); s += `<line x1="${f(x)}" y1="${f(o.y0)}" x2="${f(x)}" y2="${f(o.y1)}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-opacity="0.18" stroke-width="1"/>`; }
    for (const t of o.yt || []) { const y = Y(T(t)[0]); s += `<line x1="${f(o.x0)}" y1="${f(y)}" x2="${f(o.x1)}" y2="${f(y)}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-opacity="0.18" stroke-width="1"/>`; }
  }
  s += o.box ? `<rect x="${f(o.x0)}" y="${f(o.y1)}" width="${f(o.x1 - o.x0)}" height="${f(o.y0 - o.y1)}" fill="none" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.2"/>`
    : k.ray(o.x0, o.y0, o.x1, o.y0, 'line', { head: 'none' }) + k.ray(o.x0, o.y0, o.x0, o.y1, 'line', { head: 'none' });
  for (const t of o.xt || []) { const [v, lab] = T(t), x = X(v); s += k.ray(x, o.y0, x, o.y0 + 5, 'line', { head: 'none' }) + (lab === '' ? '' : k.label(x, o.y0 + 19, lab, { size: 'sm', anchor: 'middle', halo: false })); }
  for (const t of o.yt || []) { const [v, lab] = T(t), y = Y(v); s += k.ray(o.x0 - 5, y, o.x0, y, 'line', { head: 'none' }) + (lab === '' ? '' : k.label(o.x0 - 8, y + 4.5, lab, { size: 'sm', anchor: 'end', halo: false })); }
  if (o.xtitle) s += k.label(o.xtt == null ? (o.x0 + o.x1) / 2 : o.xtt, o.y0 + 38, o.xtitle, { size: 'sm', anchor: o.xtt == null ? 'middle' : 'end', color: 'ink' });
  if (o.ytitle) s += k.label(o.x0 - (o.ytx == null ? 0 : o.ytx), o.yty == null ? o.y1 - 10 : o.yty, o.ytitle, { size: 'sm', color: 'ink' });
  return { X, Y, s };
}
/** A legend: items [[sample, text], ...] in a row (or a column with o.col), sample = 'line:<colour>', 'dash:<colour>', 'dot:<colour>',
 *  'ring:<colour>' or 'box:<colour>'. */
function legend(k, x, y, items, o = {}) {
  let s = '', cx = x, cy = y;
  for (const [smp, t] of items) {
    const [kind, c] = smp.split(':');
    if (kind === 'line' || kind === 'dash') s += `<line x1="${f(cx)}" y1="${f(cy - 4.5)}" x2="${f(cx + 22)}" y2="${f(cy - 4.5)}" ${sp('stroke', c)} stroke-width="2.4"${kind === 'dash' ? ' stroke-dasharray="6 4"' : ''} stroke-linecap="round"/>`;
    else if (kind === 'dot') s += `<circle cx="${f(cx + 11)}" cy="${f(cy - 4.5)}" r="4.5" ${sp('fill', c)}/>`;
    else if (kind === 'ring') s += `<circle cx="${f(cx + 11)}" cy="${f(cy - 4.5)}" r="4.2" fill="none" ${sp('stroke', c)} stroke-width="2"/>`;
    else if (kind === 'box') s += `<rect x="${f(cx + 3)}" y="${f(cy - 11)}" width="16" height="13" rx="2" ${sp('fill', c)} fill-opacity="0.35"/>`;
    s += k.label(cx + 28, cy, t, { size: 'sm', color: o.color || 'ink', halo: o.halo });
    if (o.col) cy += o.dy || 19; else cx += 28 + t.replace(/<[^>]+>/g, '').length * 6.6 + 22;
  }
  return s;
}


// ============================================================== eclipse-timing
// The face-on shadow (not to scale: the same umbra and penumbra sizes as the guide's figures, 2.2 and 3.9 Moon diameters).
W['eclipse-contacts'] = {
  title: 'The Moon crossing the Earth’s shadow', w: 760, h: 280,
  state: { x: 730, b: 0 },
  sliders: [{ key: 'b', label: 'The Moon’s path: distance from the shadow’s center (Moon diameters)', min: 0, max: 1.6, step: 0.05, fmt: (v) => v ? `${f(v, 2)}` : '0 (through the center)' }],
  md: 44,
  geom(s) {
    const md = this.md, rm = md / 2, cx = 380, cy = 130, Ru = 2.2 * md / 2, Rp = 3.9 * md / 2, b = s.b * md;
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
    const k = kk(s), g = this.geom(s), y = g.cy + g.b;
    // the shadow, face-on: penumbra and umbra (the guide's colours for a shadow seen face-on)
    let o = `<circle class="pen face" cx="${g.cx}" cy="${g.cy}" r="${f(g.Rp)}" fill="#f2d2cb"/><circle class="umb face" cx="${g.cx}" cy="${g.cy}" r="${f(g.Ru)}" fill="#8c3a1d"/>`;
    o += k.label(g.cx, g.cy - g.Rp - 8, 'penumbra', { size: 'sm', anchor: 'middle' });
    o += k.label(g.cx, g.cy - g.Ru + 18, 'umbra', { size: 'sm', anchor: 'middle', color: '#fde5cf', halo: false });
    o += k.ray(20, y, 740, y, 'orbit', { head: 'none' });
    // contacts: a tick on the path where each one happens; orange once the Moon has passed it
    for (const [n, x] of g.c) {
      const hit = s.x <= x + 0.01;
      o += k.ray(x, y - 9, x, y + 9, hit ? 'key' : 'line', { head: 'none', width: hit ? 2.4 : 1.4 });
      // a label on the shadow takes the shadow's own text colours (fixed in both themes); off it, the usual ones
      const rr = Math.hypot(x - g.cx, y - 14 - g.cy), inU = rr < g.Ru - 4, inP = !inU && rr < g.Rp - 4;
      o += k.label(x, y - 14, n, inU ? { size: 'sm', anchor: 'middle', color: hit ? '#ffc58a' : '#fde5cf', halo: false, weight: hit ? 700 : 500 }
        : inP ? { size: 'sm', anchor: 'middle', color: hit ? '#b8410e' : '#7a3b2c', halo: false, weight: hit ? 700 : 500 }
        : { size: 'sm', anchor: 'middle', color: hit ? 'key' : 'muted', weight: hit ? 700 : 500 });
    }
    // the Moon: full, and darkened where the shadow falls on it (copper in the umbra, a little grey in the penumbra; a kit gap)
    const cid = k.id('mclip');
    o += handle('moon', 'the Moon: left and right arrow keys move it along its path', k.moon(s.x, y, g.rm) +
      `<defs><clipPath id="${cid}"><circle cx="${f(s.x)}" cy="${f(y)}" r="${g.rm}"/></clipPath></defs>` +
      `<g clip-path="url(#${cid})"><circle cx="${g.cx}" cy="${g.cy}" r="${f(g.Rp)}" fill="#1a1d24" fill-opacity="0.22"/><circle cx="${g.cx}" cy="${g.cy}" r="${f(g.Ru)}" fill="#7a2a10" fill-opacity="0.72"/></g>` +
      grab(s.x, y, g.rm + 10));
    if (s.x > 690) o += k.arrow(s.x - g.rm - 8, y - g.rm - 10, s.x - g.rm - 48, y - g.rm - 10, 'ink');
    o += k.note(760, 280, 'face-on · the Moon moves to the left · not to scale');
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
        + `<p>${s.b ? 'Off-center, this is the length of a <i>chord</i> of the umbra in Moon diameters, not its full width. Slide the path back to the center and compare.' : 'Through the center this is the umbra’s width in Moon diameters (here, the drawing’s made-up size).'}</p>`;
    }
    return o;
  },
};

// ================================================================== moonrise
W['moonrise-slant'] = {
  title: 'The Moon rising at different latitudes', w: 640, h: 290,
  state: { lat: 40, u: 0 },
  sliders: [{ key: 'lat', label: 'Your latitude', min: 0, max: 70, step: 1, fmt: (v) => v ? `${v}° N` : '0° (the equator)' }],
  rm: 26,
  path(s) { const a = (90 - s.lat) * D2R, hy = 190, cx = 320; return { a, hy, cx, dx: Math.cos(a), dy: -Math.sin(a) }; },
  pos(s, u) { const p = this.path(s); return [p.cx + p.dx * u, p.hy + p.dy * u]; },
  drag(h, q, s) { const p = this.path(s); s.u = clamp((q.x - p.cx) * p.dx + (q.y - p.hy) * p.dy, -140, 150); },
  key(h, d, s) { s.u = clamp(s.u + d * 2, -140, 150); },
  render(s) {
    const k = kk(s), p = this.path(s), rm = this.rm, L = rm / Math.sin(p.a);
    const [x1, y1] = this.pos(s, -L), [x2, y2] = this.pos(s, L), [x, y] = this.pos(s, s.u);
    let o = k.horizon(0, 640, p.hy, { sky: 'night', top: 0, depth: 100 }) + starfield(0, 0, 640, p.hy - 6, 34, 5);
    o += `<line x1="${f(p.cx - p.dx * 170)}" y1="${f(p.hy - p.dy * 170)}" x2="${f(p.cx + p.dx * 170)}" y2="${f(p.hy + p.dy * 170)}" stroke="#c9d3df" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="5 5"/>`;
    o += k.moon(x, y, rm);
    o += k.horizon(0, 640, p.hy, { depth: 100 });                // the ground in front hides the part still below the horizon
    const ghost = (gx, gy) => `<circle cx="${f(gx)}" cy="${f(gy)}" r="${rm}" fill="none" stroke="#e9e4d6" stroke-width="1.4" stroke-dasharray="4 3"/>`;
    o += ghost(x1, y1) + ghost(x2, y2);
    o += handle('moon', 'the Moon: arrow keys move it along its path', grab(x, y, rm + 10));
    o += k.label(x1 + rm + 7, p.hy + 18, 'mark 1', { size: 'sm', color: 'onsky', halo: false }) + k.label(x2 + rm + 7, y2 + 5, 'mark 2', { size: 'sm', color: 'onsky', halo: false });
    o += k.label(14, 24, s.lat ? `${s.lat}° north, looking east` : 'on the equator, looking east', { color: '#e9edf3', halo: false });
    o += k.label(628, 280, 'not to scale', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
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
    const k = kk(s), cx = 220, cy = 165, re = 40, R = 140, a1 = -8 * D2R, a2 = a1 + s.step * D2R, P = (r, a) => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
    let o = k.orbit(cx, cy, R, { arrow: 40, dir: 1 }) + k.earth(cx, cy, re, { lat: 90, lon: 0 }) + npTag(k, cx, cy);
    const m1 = P(R, a1), m2 = P(R, a2);
    o += `<g opacity="0.45">${k.moon(...m1, 13, { top: true })}</g>` + k.moon(...m2, 13, { top: true });
    o += k.label(m1[0] + 20, m1[1] + 16, 'the Moon today', { size: 'sm' }) + k.label(m2[0] + 20, m2[1] - 6, 'one day later');
    // the Earth's turn: one full turn (ink), then the extra part (orange) until the same place faces the Moon again
    const r0 = re + 26, r1 = re + 62, tot = 2 * Math.PI + (a2 - a1), pts = (t0, t1, n) => {
      const q = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; q.push(P(r0 + (r1 - r0) * t / tot, a1 + t)); } return q; };
    const end = (q) => [...q[q.length - 1], dirTo(q[q.length - 2], q[q.length - 1])];
    const full = pts(0.05, 2 * Math.PI, 120);
    o += k.path(poly(full), 'ink', s.step > 0 ? {} : { end: end(full) });
    if (s.step > 0) { const ex = pts(2 * Math.PI, tot, Math.max(4, s.step / 3)); o += k.path(poly(ex), 'key', { end: end(ex) }); }
    o += legend(k, 430, 40, [['line:ink', 'one whole turn of the Earth'], ['line:key', 'the extra turn']], { col: true });
    o += k.note(640, 330, 'looking down on the North Pole (NP) · not to scale');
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
  sliders: [{ key: 'D', label: 'Sun’s distance, in Earth–Moon distances (drawn far too close)', min: 1.6, max: 6.5, step: 0.1, fmt: (v) => `${f(v, 1)}` }],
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
    const k = kk(s), g = this.g(s), E = [g.ex, g.ey], half = Math.abs(g.alpha * R2D - 90) < 0.6;
    let o = k.orbit(g.ex, g.ey, g.r);
    o += k.ray(...E, ...g.M, 'sight') + k.ray(...E, ...g.S, 'sight');
    o += k.ray(...g.S, ...g.M, 'light');                            // sunlight reaching the Moon
    o += k.sun(...g.S, 24) + k.label(g.S[0], g.S[1] + 44, 'Sun', { size: 'sm', anchor: 'middle' });
    o += k.earth(...E, 16, { lat: 90, lon: 0, sun: 0 }) + npTag(k, ...E) + k.label(g.ex, g.ey + 36, 'Earth', { size: 'sm', anchor: 'middle' });
    // the angle at the Earth between the Moon and the Sun
    const aM = dirTo(E, g.M);
    const th = at(g.ex, g.ey, 50, aM / 2);
    o += k.arc(g.ex, g.ey, 36, 0, aM, { kind: 'key' }) + k.label(th[0], th[1] + 5, 'θ', { color: 'key', anchor: 'middle' });
    if (half) o += k.rightAngle(...g.M, dirTo(g.M, g.S), dirTo(g.M, E), 12, 'key');
    o += handle('moon', 'the Moon: arrow keys move it round its orbit', k.moon(...g.M, 12, { top: true, sun: g.sunDir * R2D }) + grab(...g.M, 24));
    // the phase as seen from the Earth
    o += skybox(k, 620, 14, 126, 112, 'seen from the Earth') + k.moon(683, 60, 30, { sun: aM > 0 ? 0 : 180, lit: g.k });
    o += k.note(760, 330, 'from above · not to scale: the Sun is really much farther');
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
  sliders: [{ key: 'd', label: 'Distance of the near object (drawing units)', min: 120, max: 560, step: 5, fmt: (v) => `${v}` }],
  base: 70,       // half-baseline (line) or orbit radius (orbit), drawing units
  obs(s) { return s.mode === 'orbit' ? [150 + this.base * Math.cos(s.t * D2R), 150 - this.base * Math.sin(s.t * D2R)] : [150, 150 - s.y]; },
  drag(h, p, s) { if (s.mode === 'orbit') s.t = (Math.atan2(-(p.y - 150), p.x - 150) * R2D + 360) % 360; else s.y = clamp(150 - p.y, -this.base, this.base); },
  key(h, d, s) { if (s.mode === 'orbit') s.t = (s.t + d * 2 + 360) % 360; else s.y = clamp(s.y + d * 2, -this.base, this.base); },
  hit(s, o) { const N = [150 + s.d, 150], BX = 730; return o[1] + (N[1] - o[1]) * (BX - o[0]) / (N[0] - o[0]); },
  /** the near object, drawn as what it is (the Moon, Mars, a star) */
  body(k, s, x, y) {
    const n = s.near.toLowerCase();
    if (n.includes('moon')) return k.moon(x, y, 9, { top: true });
    if (n.includes('mars')) return k.mars(x, y, 8);
    if (n.includes('star')) return k.star(x, y, 4.5, { temp: 4200 });
    return `<circle cx="${f(x)}" cy="${f(y)}" r="8" fill="#d2691e"/>`;
  },
  render(s) {
    const k = kk(s), o = this.obs(s), N = [150 + s.d, 150], BX = 730, hy = this.hit(s, o), sunBack = /sun/i.test(s.far);
    let g = '';
    // the far background: a strip of sky with far stars, or the edge of the far-off Sun
    if (sunBack) g += k.sun(2700, 150, 2000, { glow: false });
    else { g += skybox(k, 698, 4, 58, 300); for (let i = 0; i < 9; i++) g += k.star(BX - 6 + (i * 37 % 3) * 7, 22 + i * 32, 1.8 + (i % 3) * 0.5, { temp: [9000, 5000, 3800][i % 3] }); }
    g += k.label(752, 322, s.far, { size: 'sm', anchor: 'end' });
    if (s.mode === 'orbit') g += k.orbit(150, 150, this.base) + k.sun(150, 150, 14) + k.label(150, 186, 'Sun', { size: 'sm', anchor: 'middle' });
    else g += k.ray(150, 150 - this.base, 150, 150 + this.base, 'line', { head: 'none', width: 3 }) + k.label(138, 150 + this.base + 6, 'baseline', { size: 'sm', anchor: 'end' });
    // from the middle (or the Sun) the near object is seen straight across; from the observer, the sight line shifts
    g += k.ray(150, 150, 696, 150, 'guide') + k.label(690, 166, s.mode === 'orbit' ? 'seen from the Sun' : 'seen from the middle', { size: 'xs', anchor: 'end' });
    g += k.ray(...o, BX, hy, 'sight', { width: 1.6 });
    g += this.body(k, s, ...N) + k.label(N[0], N[1] - 18, s.near, { size: 'sm', anchor: 'middle' });
    g += `<circle cx="${BX - 18}" cy="${f(hy)}" r="6" fill="none" stroke="#d2691e" stroke-width="2.2"/>` + k.label(BX - 30, hy - 8, 'seen here', { size: 'sm', anchor: 'end', color: 'key' });
    g += handle('obs', s.mode === 'orbit' ? 'the Earth: arrow keys move it round its orbit' : 'the observer: arrow keys move them along the baseline',
      (s.mode === 'orbit' ? k.earth(...o, 9, { lat: 90, lon: 0, sun: dirTo(o, [150, 150]) }) : k.marker(...o, 5.5)) + grab(...o, 20));
    g += k.label(o[0] - 16, o[1] + (s.mode === 'orbit' ? -12 : 5), s.mode === 'orbit' ? 'Earth' : s.a, { size: 'sm', anchor: 'end' });
    g += k.label(10, 322, 'not to scale', { size: 'sm' });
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
  state: { R: 130, th: 18, d: 130 * 18 * D2R },      // d: how far apart the cities are; the size slider keeps it, so the angle changes
  onSlide(key, s) { s.th = clamp(s.d / s.R * R2D, 2, 60); },
  sliders: [{ key: 'R', label: 'Size of the Earth: radius in drawing units (the cities stay the same distance apart)', min: 70, max: 170, step: 1, fmt: (v) => `${v}` }],
  C: [230, 200],
  drag(h, p, s) { const [cx, cy] = this.C; s.th = clamp(Math.atan2(-(p.y - cy), p.x - cx) * R2D, 2, 60); s.d = s.R * s.th * D2R; },
  key(h, d, s) { s.th = clamp(s.th + d * 0.5, 2, 60); s.d = s.R * s.th * D2R; },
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
    o += stick(S, P(R + st, 0)) + stick(A, P(R + st, a));
    o += k.ray(...P(R + st, a), ...P(R + st + 60, a), 'guide');                       // the vertical at Alexandria, extended
    const top = P(R + st, a);
    o += k.ray(top[0] + 70, top[1], top[0], top[1], 'light', { width: 2.2 });       // the ray through the stick's top
    o += k.arc(cx, cy, 34, 0, s.th, { kind: 'key' }) + k.label(cx + 40, cy - 6, 'θ', { color: 'dark', halo: '#efe3cc' });
    o += k.arc(top[0], top[1], 30, 0, s.th, { kind: 'key' }) + k.label(top[0] + 34, top[1] - 10, 'θ');
    o += handle('alex', 'Alexandria: arrow keys move it along the Earth', k.marker(...A, 5.5) + grab(...A, 18));
    o += k.label(S[0] + 6, S[1] + 18, 'Syene', { size: 'sm' }) + k.label(A[0] - 10, A[1] - 10, 'Alexandria', { size: 'sm', anchor: 'end', color: 'dark', halo: '#efe3cc' });
    o += k.note(640, 362, 'cut through the Earth · sunlight from the right · not to scale');
    return o;
  },
  readout(s) {
    const d = s.R * s.th * D2R, C = 2 * Math.PI * s.R;
    return `<p>θ = <b>${f(s.th, 1)}°</b>: the shadow angle at Alexandria and the angle at the Earth’s center are the same, because the sunlight is parallel.</p>` +
      `<p>The cities are ${f(d, 0)} drawing units apart, ${frac(f(s.th, 1) + '°', '360°')} of the way round, so the whole way round is ${frac('360°', f(s.th, 1) + '°')} × ${f(d, 0)} = <b>${f(360 / s.th * d, 0)}</b> units ` +
      `(check: 2π × radius = ${f(C, 0)}). Make the Earth wider with the slider, which keeps the cities the same distance apart: what happens to θ?</p>`;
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
    o += skybox(k, 618, 40, 128, 100);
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
  title: 'Moon in front of Sun: total or annular?', w: 640, h: 236,
  state: { m: 1.0 },
  sliders: [{ key: 'm', label: 'Moon’s distance, compared with its average distance', min: 0.9, max: 1.1, step: 0.005, fmt: (v) => `× ${f(v, 3)}` }],
  render(s) {
    const k = kk(s), rs = 70, rmn = 70 * 0.972 / s.m;     // on average the Moon looks about 3% smaller than the Sun (31.1' and 32.0')
    let o = skybox(k, 140, 8, 360, 204) + k.sun(320, 106, rs);
    o += k.moon(320, 106, rmn, { sun: 90, lit: 0 });         // the Moon's night side faces us: a dark disc
    o += k.label(320, 230, rmn >= rs ? 'total: the Moon covers the Sun' : 'annular: a ring of Sun is left', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += k.label(490, 200, 'not to scale', { size: 'xs', anchor: 'end', color: 'onsky', halo: false });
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
  panes: [[44, 0, 532, 326], [584, 10, 168, 178]],     // the orbit; its size in the sky (stacked on a narrow screen)
  state: { nu: 30, e: 0.4 },
  sliders: [{ key: 'e', label: 'How oval: eccentricity (the real orbit is much rounder)', min: 0, max: 0.6, step: 0.01, fmt: (v) => f(v, 2) }],
  g(s) { const a = 150, F = [260, 150], r = a * (1 - s.e * s.e) / (1 + s.e * Math.cos(s.nu * D2R)); return { a, F, r, M: [F[0] - r * Math.cos(s.nu * D2R), F[1] - r * Math.sin(s.nu * D2R)] }; },
  drag(h, p, s) { const g = this.g(s); s.nu = (Math.atan2(-(p.y - g.F[1]), -(p.x - g.F[0])) * R2D + 360) % 360; },
  key(h, d, s) { s.nu = (s.nu + d * 2 + 360) % 360; },
  render(s) {
    const k = kk(s), g = this.g(s), b = g.a * Math.sqrt(1 - s.e * s.e), C = [g.F[0] + g.a * s.e, g.F[1]];
    let o = k.orbit(...C, g.a, { ry: b });
    const pe = C[0] - g.a, ap = C[0] + g.a;
    o += k.ray(pe, C[1] - 6, pe, C[1] + 6, 'line', { head: 'none' }) + k.ray(ap, C[1] - 6, ap, C[1] + 6, 'line', { head: 'none' });
    o += k.label(pe - 8, C[1] - 8, 'perigee', { size: 'sm', anchor: 'end' }) + k.label(ap + 8, C[1] - 8, 'apogee', { size: 'sm' });
    o += k.ray(...g.F, ...g.M, 'sight');
    o += k.earth(...g.F, 14, { lat: 90, lon: 0 }) + npTag(k, ...g.F) + k.label(g.F[0], g.F[1] + 32, 'Earth', { size: 'sm', anchor: 'middle' });
    o += handle('moon', 'the Moon: arrow keys move it round its orbit', k.moon(...g.M, 9, { top: true }) + grab(...g.M, 22));
    o += skybox(k, 590, 16, 156, 166, 'its size in the sky') + k.moon(668, 92, Math.min(70, 26 * (g.a / g.r)));
    o += s.$stack ? k.label(570, 318, 'from above · the oval exaggerated · not to scale', { size: 'sm', anchor: 'end' }) : k.note(760, 300, 'from above · the oval exaggerated · not to scale');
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
// Drawn as a cut through the Earth (no map): the latitude is a slider, and a map would put real places at real angles.
// Drawn as a cut through the Earth (no map): the latitude is a slider, and a map would put real places at real angles.
// Drawn as a cut through the Earth (no map): the latitude is a slider, and a map would put real places at real angles.
// Drawn as a cut through the Earth (no map): the latitude is a slider, and a map would put real places at real angles.
W['polaris-latitude'] = {
  title: 'Your latitude and the height of the celestial pole', w: 640, h: 320,
  state: { lat: 40 },
  sliders: [{ key: 'lat', label: 'Your latitude', min: -30, max: 90, step: 1, fmt: (v) => v > 0 ? `${v}° N` : v < 0 ? `${-v}° S` : '0° (the equator)' }],
  render(s) {
    const k = kk(s), C = [200, 175], R = 110, Y = at(...C, R, s.lat);
    let o = k.earth(...C, R, { cut: true });
    o += cutRay(k, [C[0] - R - 12, C[1]], [C[0] + R + 12, C[1]], C, R, 'guide') + k.label(C[0] - R + 8, C[1] - 7, 'equator', { size: 'xs', color: 'dark', halo: '#efe3cc' });
    o += cutRay(k, [C[0], C[1] + R + 20], [C[0], C[1] - R - 40], C, R, 'line') + k.label(C[0] + 7, C[1] + R + 16, 'axis', { size: 'sm' });
    o += k.ray(...C, ...Y, 'oncut');
    // your horizon (the tangent at you) and the direction to the celestial pole (parallel to the axis)
    const n = at(0, 0, 1, s.lat + 90);                            // along the horizon, toward the north
    o += k.ray(Y[0] - n[0] * 120, Y[1] - n[1] * 120, Y[0] + n[0] * 120, Y[1] + n[1] * 120, 'line', { head: 'none', width: 1.8 });
    o += k.label(Y[0] - n[0] * 112 + (n[0] > 0 ? -6 : 6), Y[1] - n[1] * 112 + 4, 'your horizon', { size: 'xs', anchor: n[0] > 0 ? 'end' : 'start' });
    const top = Math.max(24, Y[1] - 110);
    o += k.ray(...Y, Y[0], top, 'key') + k.label(Y[0] + 8, top + 10, 'to the celestial pole', { size: 'sm', color: 'key' });
    if (s.lat > 2) o += k.arc(...Y, 42, s.lat + 90, 90, { kind: 'key' }) + k.label(Y[0] - 24, Y[1] - 46, `${s.lat}°`, { size: 'sm', anchor: 'end', color: 'key' });
    if (Math.abs(s.lat) > 2) o += k.arc(...C, 32, 0, s.lat, { kind: 'key' }) + k.label(...at(C[0], C[1] + 4, 46, s.lat / 2), 'latitude', { size: 'xs', anchor: 'start', color: 'dark', halo: '#efe3cc' });
    o += k.marker(...Y, 5) + k.label(...at(...C, R + 22, s.lat - 10), 'you', { size: 'md', anchor: 'middle' });
    o += k.note(640, 320, 'cut through the Earth · not to scale');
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
  panes: [[0, 8, 350, 337], [376, 6, 382, 339]],     // the cut through the Earth; your sky (stacked on a narrow screen)
  state: { day: 172, tilt: 30, lat: 50 },
  sliders: [
    { key: 'day', label: 'Date', min: 0, max: 364, step: 1, fmt: (v) => gaDoyLabel(v) },
    { key: 'tilt', label: 'Tilt of the axis (made up)', min: 0, max: 40, step: 1, fmt: (v) => `${v}°` },
    { key: 'lat', label: 'Your latitude (made up)', min: 0, max: 80, step: 1, fmt: (v) => `${v}° N` },
  ],
  dec(s, day = s.day) { return s.tilt * Math.sin(2 * Math.PI * (day - 80) / 365.25); },
  render(s) {
    const k = kk(s), dec = this.dec(s), C = [165, 175], R = 92, P = (r, a) => [C[0] + r * Math.cos(a), C[1] - r * Math.sin(a)];
    let o = '';
    // the Earth, cut through (made-up tilt and latitude: no map), sunlight from the right
    for (let i = 0; i < 8; i++) { const y = 42 + i * 37, dy = y - C[1]; o += k.ray(336, y, Math.abs(dy) < R ? C[0] + Math.sqrt(R * R - dy * dy) : 4, y, 'light', { head: 'none' }) + k.head(300, y, Math.PI, 'light'); }
    o += k.label(336, 24, 'sunlight', { size: 'sm', anchor: 'end', color: 'light' });
    o += k.earth(...C, R, { cut: true });
    const ax = (90 - dec) * D2R;
    o += cutRay(k, P(R + 26, ax + Math.PI), P(R + 26, ax), C, R, 'line', { width: 2 }) + k.label(...P(R + 38, ax).map((v, i) => v + (i ? 5 : 0)), 'N', { size: 'sm', anchor: 'middle' });
    o += k.ray(...P(R, -dec * D2R), ...P(R, Math.PI - dec * D2R), 'oncut') + k.label(...P(R - 30, Math.PI - dec * D2R).map((v, i) => v + (i ? -5 : 0)), 'equator', { size: 'xs', anchor: 'middle', color: 'dark', halo: '#efe3cc' });
    const me = (s.lat - dec) * D2R, Y = P(R, me);
    o += k.ray(...C, ...Y, 'oncut') + k.ray(...Y, ...P(R + 46, me), 'guide');
    o += k.marker(...Y, 5) + k.label(...P(R + 34, me + 0.22), 'you, at noon', { size: 'sm', anchor: me * R2D > 60 ? 'end' : 'start' });
    o += k.label(165, 337, 'cut through the Earth', { size: 'sm', anchor: 'middle' });
    // the local sky at noon, looking south: a day sky, the meridian over it, the Sun on it
    const ox = 560, oy = 272, r = 150, alt = 90 - s.lat + dec, Q = (a, rr = r) => [ox - rr * Math.cos(a * D2R), oy - rr * Math.sin(a * D2R)];
    o += k.horizon(ox - r - 26, ox + r + 26, oy, { sky: 'day', top: 70, depth: 40 });
    o += `<path d="M${ox - r},${oy} A${r},${r} 0 0,1 ${ox + r},${oy}" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.3" stroke-dasharray="4 5"/>`;
    for (const [d, lab] of [[s.tilt, 'June'], [0, 'equinoxes'], [-s.tilt, 'December']]) {
      const q = Q(90 - s.lat + d);
      o += `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="9" fill="none" stroke="#2a323d" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="3 3"/>` + k.label(q[0] + 14, q[1] + 5, lab, { size: 'sm', color: 'dark', halo: '#cfe4f6' });
    }
    const q = Q(alt);
    if (alt > 0) o += k.arc(ox, oy, 44, 180, 180 - alt, { kind: 'key' });
    o += k.ray(ox, oy, ...q, 'sight') + k.sun(...q, 13) + k.observer(ox, oy, { h: 26, color: 'dark' });
    o += k.horizon(ox - r - 26, ox + r + 26, oy, { depth: 40 });
    o += k.label(ox - r - 14, oy + 24, 'south', { size: 'sm', color: 'onsky', halo: false }) + k.label(ox + r + 14, oy + 24, 'north', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    o += k.label(ox, 337, 'your sky at noon, looking south', { size: 'sm', anchor: 'middle' });
    o += k.label(750, 24, 'made-up numbers · not to scale', { size: 'sm', anchor: 'end' });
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
    { key: 'e', label: 'How oval the orbit: eccentricity (made up)', min: 0, max: 0.2, step: 0.01, fmt: (v) => v ? f(v, 2) : '0 (a circle)' },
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
    const k = kk(s);
    let o = skybox(k, 0, 0, 640, 380) + starfield(0, 0, 640, 350, 30, 3);
    o += `<line x1="320" y1="8" x2="320" y2="350" stroke="#8fd0a4" stroke-opacity="0.8" stroke-width="1.4"/>`;
    o += k.label(328, 24, 'the meridian (due south)', { size: 'sm', color: 'onsky', halo: false });
    for (let d = 0; d < 365; d += 5) { const q = this.xy(this.sun(s, d)); o += `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${d % 10 ? 1.6 : 2.8}" fill="#f4c64e" fill-opacity="0.8"/>`; }
    for (const [d, lab] of [[0, 'Jan 1'], [90, 'Apr 1'], [181, 'Jul 1'], [273, 'Oct 1']]) { const p = this.xy(this.sun(s, d)); o += k.label(p[0] + 14, p[1] + 5, lab, { size: 'sm', color: 'onsky', halo: 'dark' }); }
    o += k.sun(...this.xy(this.sun(s, s.day)), 9);
    o += k.label(12, 370, '← east', { size: 'sm', color: 'onsky', halo: false }) + k.label(628, 370, 'west →', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    o += k.label(320, 370, 'made-up tilt and oval · east–west stretched · not to scale', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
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
// The planet is made up (a year a few days long), so it is drawn as a plain blue planet, not as the Earth with its map.
// The planet is made up (a year a few days long), so it is drawn as a plain blue planet, not as the Earth with its map.
W['sidereal-turns'] = {
  title: 'Turns by the stars and days by the Sun', w: 700, h: 360,
  state: { N: 5, y: 0 },
  sliders: [
    { key: 'N', label: 'Length of the year (made up)', min: 2, max: 10, step: 1, fmt: (v) => `${v} days` },
    { key: 'y', label: 'Time (years)', min: 0, max: 1, step: 0.001, fmt: (v) => f(v, 3) },
  ],
  play: { key: 'y', rate: 0.07, max: 1 },
  onSlide(k, s) { if (k === 'N') s.y = 0; },
  render(s) {
    const k = kk(s), S = [350, 175], R = 130, th = 2 * Math.PI * s.y, E = [S[0] + R * Math.cos(th), S[1] - R * Math.sin(th)], re = 24;
    const phi = Math.PI + 2 * Math.PI * (s.N + 1) * s.y;
    let o = k.orbit(...S, R, { arrow: 135 });
    o += k.ray(E[0] - re - 4, E[1], 4, E[1], 'sight') + k.label(8, E[1] - 8, '← to a far-off star', { size: 'sm' });
    o += k.ray(...S, ...E, 'light', { head: 'none' });
    o += k.sun(...S, 26) + k.label(S[0], S[1] + 46, 'Sun', { size: 'sm', anchor: 'middle' });
    o += k.earth(...E, re, { lat: 90, map: false, sun: dirTo(E, S) });
    // a person standing on the planet; it turns with the planet
    const foot = [E[0] + re * Math.cos(phi), E[1] - re * Math.sin(phi)];
    o += k.ray(...at(...foot, 30, phi * R2D), ...at(...foot, 64, phi * R2D), 'guide') + k.observer(...foot, { up: phi * R2D, h: 28 });
    o += k.note(700, 360, 'looking down on the north pole · the planet spins and orbits counterclockwise · not to scale');
    return o;
  },
  readout(s) {
    const eps = 1e-6, turns = Math.floor((s.N + 1) * s.y + eps), days = Math.floor(s.N * s.y + eps);
    return `<p>The little person stands on the planet. The far-off star is straight over their head once every <b>turn</b>; the Sun, once every <b>day</b> (at noon).</p>` +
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
  stars: [['Polaris', 88.6, 23.9, 6000], ['Thuban', 157.5, 23.6, 10000], ['Vega', 285.3, 28.3, 9600], ['Deneb', 335.3, 30.1, 8500], ['Alderamin', 12.8, 21.1, 7700], ['Errai', 60.1, 25.3, 4800], ['Kochab', 133.3, 17.0, 4100]],
  P(lam, p) { return [this.C[0] + this.k * p * Math.cos(lam * D2R), this.C[1] - this.k * p * Math.sin(lam * D2R)]; },
  drag(h, q, s) { s.lam = (Math.atan2(-(q.y - this.C[1]), q.x - this.C[0]) * R2D + 360) % 360; },
  key(h, d, s) { s.lam = (s.lam - d + 360) % 360; },
  render(s) {
    const k = kk(s);
    let o = skybox(k, 0, 0, 640, 400) + starfield(0, 0, 640, 400, 60, 7);
    o += `<circle cx="${this.C[0]}" cy="${this.C[1]}" r="${f(this.k * 23.44)}" fill="none" stroke="#e8b86a" stroke-opacity="0.8" stroke-width="1.4" stroke-dasharray="5 5"/>`;
    o += `<path d="M${this.C[0] - 5},${this.C[1]}h10M${this.C[0]},${this.C[1] - 5}v10" stroke="#c9d3df" stroke-width="1.2"/>` + k.label(this.C[0] + 8, this.C[1] + 17, 'ecliptic pole', { size: 'sm', color: 'onsky', halo: false });
    for (const [n, l, p, T] of this.stars) { const q = this.P(l, p); o += k.star(...q, 3, { temp: T }) + k.label(q[0] + 8, q[1] - 7, n, { size: 'sm', color: '#e4ebf3', halo: 'dark' }); }
    const now = this.P(90, 23.44);
    o += `<circle cx="${f(now[0])}" cy="${f(now[1])}" r="9" fill="none" stroke="#e8b86a" stroke-width="1.3" stroke-dasharray="3 3"/>` + k.label(now[0] - 13, now[1] - 11, 'today', { size: 'sm', anchor: 'end', color: '#e8b86a', halo: 'dark' });
    const q = this.P(s.lam, 23.44);
    o += handle('pole', 'the celestial pole: arrow keys move it round the circle', `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="7" fill="#f0a640" stroke="#fff" stroke-width="1.6"/>` + grab(...q, 20));
    o += k.label(630, 390, 'looking up · star places sketched, roughly · not to scale', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    return o;
  },
  readout(s) {
    let d = ((90 - s.lam) % 360 + 360) % 360;
    const back = d > 180, deg = back ? 360 - d : d;
    let best = null, bd = 1e9;
    for (const [n, l, p] of this.stars) { const a = this.P(l, p), b = this.P(s.lam, 23.44), dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dd < bd) { bd = dd; best = n; } }
    return `<p>Drag the pole (the gold dot) round the circle. It moves clockwise as time goes on.</p>` +
      `<p>${deg < 0.5 ? 'The pole is where it is today.' : `${f(deg, 0)}° round the circle ${back ? 'into the past' : 'into the future'}: ${frac(f(deg, 0) + '°', '360°')} of one full cycle.`} ` +
      `${bd < 22 ? `The nearest bright star in this sketch is <b>${best}</b>.` : 'No bright star in this sketch is close to the pole here.'}</p>`;
  },
};

// ------------------------------------------------------------- canopus
// A made-up southern star (declination slider) seen from two made-up latitudes (drag the two places).
// A made-up southern star (declination slider) seen from two made-up latitudes (drag the two places). A cut through the Earth,
// no map: the places are made up and the angles exaggerated.
// A made-up southern star (declination slider) seen from two made-up latitudes (drag the two places). A cut through the Earth,
// no map: the places are made up and the angles exaggerated.
W['canopus-star'] = {
  title: 'A southern star from two latitudes', w: 700, h: 380,
  state: { dec: -45, a: 40, b: 15 },
  sliders: [{ key: 'dec', label: 'The star’s declination (made up)', min: -70, max: -20, step: 1, fmt: (v) => `${num(v)}°` }],
  C: [240, 190], R: 120,
  drag(h, q, s) { s[h] = clamp(Math.round(Math.atan2(-(q.y - this.C[1]), q.x - this.C[0]) * R2D), -10, 80); },
  key(h, d, s) { s[h] = clamp(s[h] + d, -10, 80); },
  render(s) {
    const k = kk(s), [cx, cy] = this.C, R = this.R, u = [Math.cos(s.dec * D2R), -Math.sin(s.dec * D2R)], n = [-u[1], u[0]];
    const P = (r, a) => [cx + r * Math.cos(a * D2R), cy - r * Math.sin(a * D2R)];
    let o = '';
    for (let j = -5; j <= 6; j++) {                       // starlight: parallel rays coming from far to the south
      const x0 = cx + n[0] * j * 30 + u[0] * 700, y0 = cy + n[1] * j * 30 + u[1] * 700;
      const b = (x0 - cx) * u[0] + (y0 - cy) * u[1], c = (x0 - cx) ** 2 + (y0 - cy) ** 2 - R * R, disc = b * b - c, t = disc > 0 ? b - Math.sqrt(disc) : 900;
      o += k.ray(x0, y0, x0 - u[0] * t, y0 - u[1] * t, 'light', { head: 'none', width: 1.1 });
      const th = Math.min(t - 30, 470); if (th > 380) o += k.head(x0 - u[0] * th, y0 - u[1] * th, Math.atan2(u[1], -u[0]), 'light');
    }
    o += k.label(690, 372, 'starlight: parallel rays from far to the south', { size: 'sm', anchor: 'end', color: 'light' });
    o += k.earth(cx, cy, R, { cut: true }) + k.ray(cx - R, cy, cx + R, cy, 'oncut') + k.label(cx - R + 10, cy - 7, 'equator', { size: 'xs', color: 'dark', halo: '#efe3cc' });
    for (const [h, lab] of [['a', 'place A'], ['b', 'place B']]) {
      const lat = s[h], Y = P(R, lat), hz = [Math.sin(lat * D2R), Math.cos(lat * D2R)], alt = 90 - lat + s.dec;
      o += k.ray(cx, cy, ...Y, 'oncut');
      o += k.ray(Y[0] - hz[0] * 50, Y[1] - hz[1] * 50, Y[0] + hz[0] * 90, Y[1] + hz[1] * 90, 'line', { head: 'none', width: 1.7 });
      if (alt > 0) {
        o += k.ray(Y[0] + u[0] * 110, Y[1] + u[1] * 110, ...Y, 'light', { width: 2.2 });
        o += k.arc(...Y, 54, dirTo(Y, [Y[0] + hz[0], Y[1] + hz[1]]), dirTo(Y, [Y[0] + u[0], Y[1] + u[1]]), { kind: 'key' });
      }
      o += handle(h, `${lab}: arrow keys move it north and south`, k.marker(...Y, 5.5) + grab(...Y, 18));
      o += k.label(Y[0] - 12, Y[1] - 10, lab, { anchor: 'end', color: 'dark', halo: '#efe3cc' });
    }
    o += k.label(12, 22, 'cut through the Earth, north up · made-up numbers · not to scale', { size: 'sm' });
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

// =================================================================== synodic
W['synodic'] = {
  title: 'The Earth and a model planet going round the Sun', w: 760, h: 360,
  panes: [[20, 20, 392, 340], [410, 28, 345, 262]],     // the orbits; the lap counters (stacked on a narrow screen)
  state: { t: 0, pi: 6 },
  P: [0.4, 0.55, 0.75, 1.5, 2, 2.5, 3, 4, 6],
  sliders: [
    { key: 'pi', label: 'The planet’s period P', min: 0, max: 8, step: 1, fmt: (v) => `${W.synodic.P[v]} years` },
    { key: 't', label: 'Time (years)', min: 0, max: 8, step: 0.01, fmt: (v) => f(v, 2) },
  ],
  play: { key: 't', rate: 0.5, max: 8 },
  onSlide(k, s) { if (k === 'pi') s.t = 0; },
  g(s) {
    const P = this.P[s.pi], a = Math.pow(P, 2 / 3), u = 150 / Math.max(1, a), S = 1 / Math.abs(1 - 1 / P);
    return { P, a, u, S, inner: P < 1, C: [200, 180] };
  },
  render(s) {
    const k = kk(s), g = this.g(s), [cx, cy] = g.C, aE = 360 * s.t * D2R, aP = 360 * s.t / g.P * D2R;
    const E = [cx + g.u * Math.cos(aE), cy - g.u * Math.sin(aE)], Q = [cx + g.u * g.a * Math.cos(aP), cy - g.u * g.a * Math.sin(aP)];
    let o = k.orbit(cx, cy, g.u) + k.orbit(cx, cy, g.u * g.a);
    o += k.ray(cx, cy, cx + 205, cy, 'guide') + k.label(cx + 205, cy + 18, 'start line', { size: 'sm', anchor: 'end' });
    const lined = Math.abs(Math.sin((aE - aP) / 2)) < 0.03, far = g.a > 1 ? Q : E;
    o += lined ? k.ray(cx, cy, ...far, 'key', { head: 'none' }) : k.ray(cx, cy, ...far, 'sight');
    o += k.sun(cx, cy, 16);
    o += k.earth(...E, 8, { lat: 90, lon: 0, sun: dirTo(E, g.C) }) + k.label(E[0] + 12, E[1] - 8, 'Earth', { size: 'sm', color: 'ink' });
    o += (g.inner ? k.venus(...Q, 7, { sun: dirTo(Q, g.C) }) : k.mars(...Q, 7, { sun: dirTo(Q, g.C) })) + k.label(Q[0] + 11, Q[1] - 10, 'planet', { size: 'sm', color: 'ink' });
    // lap counters, and a time line with a tick at each lining-up
    const lE = s.t, lP = s.t / g.P, bx = 420, bw = 320;
    o += k.label(bx, 54, 'Laps so far', { size: 'md' });
    const bar = (y, n, lab, col) => k.label(bx, y - 7, `${lab}: ${f(n, 2)}`, { size: 'sm', color: 'ink' }) +
      `<rect x="${bx}" y="${y}" width="${bw}" height="12" rx="3" fill="#66717d" fill-opacity="0.15"/><rect x="${bx}" y="${y}" width="${f(Math.min(1, n / 8) * bw)}" height="12" rx="3" ${sp('fill', col)}/>`;
    o += bar(86, lE, 'the Earth', 'a') + bar(132, lP, 'the planet', g.inner ? '#c9a24a' : '#c8643c');
    o += k.label(bx, 178, `difference: ${f(Math.abs(lE - lP), 2)} laps`, { size: 'md' });
    const ch = chart(k, { x0: bx, x1: bx + bw, y0: 234, y1: 234, x: [0, 8], y: [0, 1], xt: [0, 2, 4, 6, 8] });
    o += k.ray(bx, 234, bx + bw, 234, 'line', { head: 'none' });
    for (let j = 1; j * g.S <= 8; j++) { const x = ch.X(j * g.S), hit = s.t >= j * g.S - 0.005; o += k.ray(x, 224, x, 234, hit ? 'key' : 'line', { head: 'none', width: hit ? 2.4 : 1.4 }); }
    o += `<circle cx="${f(ch.X(s.t))}" cy="234" r="4" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>`;
    for (const x of [0, 2, 4, 6, 8]) o += k.ray(ch.X(x), 234, ch.X(x), 239, 'line', { head: 'none' }) + k.label(ch.X(x), 253, String(x), { size: 'sm', anchor: 'middle', halo: false });
    o += k.label(bx + bw, 272, 'years', { size: 'sm', anchor: 'end' });
    o += k.label(bx, 212, g.inner ? 'ticks: inferior conjunctions (Sun, planet, Earth in a line)' : 'ticks: oppositions (Sun, Earth, planet in a line)', { size: 'sm' });
    o += s.$stack ? k.note(415, 360, 'from above · model planets · not to scale') : k.note(760, 360, 'from above · model planets · not to scale');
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
  panes: [[20, 15, 400, 372], [440, 15, 315, 320]],     // the orbits; the planet against the stars
  state: { t: -0.5, ri: 1 },
  R: [1.3, 1.8, 2.5, 3.5, 5],
  sliders: [
    { key: 'ri', label: 'Radius of the planet’s orbit', min: 0, max: 4, step: 1, fmt: (v) => `${W.retrograde.R[v]} au` },
    { key: 't', label: 'Time from opposition (years)', min: -0.5, max: 0.5, step: 0.005, fmt: (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + f(Math.abs(v), 3) },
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
    const k = kk(s), r = this.R[s.ri], u = Math.min(70, 150 / r), C = [190, 180], [E, Q] = this.pos(r, s.t);
    const sc = (p) => [C[0] + u * p[0], C[1] - u * p[1]], e = sc(E), q = sc(Q);
    let o = k.orbit(...C, u) + k.orbit(...C, u * r);
    const dx = q[0] - e[0], dy = q[1] - e[1], L = Math.hypot(dx, dy);
    o += k.ray(...e, e[0] + dx / L * 420, e[1] + dy / L * 420, 'sight');
    o += k.sun(...C, 12) + k.earth(...e, 7, { lat: 90, lon: 0, sun: dirTo(e, C) }) + k.label(e[0] - 11, e[1] + 4, 'Earth', { size: 'sm', anchor: 'end', color: 'ink' });
    o += k.mars(...q, 7, { sun: dirTo(q, C) }) + k.label(q[0] + 11, q[1] + 16, 'planet', { size: 'sm', color: 'ink' });
    // the sky strip: the planet's direction from the Earth against the far stars, east to the left; the track slopes down with time
    const X0 = 600, Y0 = 70;
    let lo = Infinity, hi = -Infinity; for (let t = -0.5; t <= 0.5; t += 0.01) { const l = this.lam(r, t); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    const mid = (lo + hi) / 2, kx = 260 / Math.max(10, hi - lo), X = (l) => X0 - (l - mid) * kx;
    o += k.label(600, 30, 'the planet against the stars', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += skybox(k, 455, 40, 290, 250) + starfield(455, 40, 290, 230, 26, 11);
    const tr = []; for (let t = -0.5; t <= s.t + 1e-9; t += 0.005) tr.push([X(this.lam(r, t)), Y0 + (t + 0.5) * 200]);
    if (tr.length > 1) o += `<path d="${poly(tr)}" fill="none" stroke="#f0a27a" stroke-width="2" stroke-linejoin="round"/>`;
    o += k.mars(X(this.lam(r, s.t)), Y0 + (s.t + 0.5) * 200, 5);
    o += k.label(466, 282, '← east', { size: 'sm', color: 'onsky', halo: false }) + k.label(734, 282, 'west →', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    if (s.$stack) {     // narrow screen: the parts stack, so the notes wrap to the width of their part
      o += k.label(745, 310, 'track drawn sloping down with time', { size: 'sm', anchor: 'end' }) + k.label(745, 328, 'so the turn-backs show', { size: 'sm', anchor: 'end' });
      o += k.label(410, 364, 'from above, the Earth and the planet going', { size: 'sm', anchor: 'end' }) + k.label(410, 382, 'counterclockwise · model planet · not to scale', { size: 'sm', anchor: 'end' });
    } else {
      o += k.label(750, 310, 'track drawn sloping down with time so the turn-backs show', { size: 'sm', anchor: 'end' });
      o += k.note(760, 360, 'from above, the Earth and the planet going counterclockwise · model planet · not to scale');
    }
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
  panes: [[60, 0, 425, 400], [512, 22, 242, 186]],     // the orbits; through a telescope (stacked on a narrow screen)
  state: { th: 120, ri: 2 },
  R: [0.25, 0.35, 0.5, 0.6, 0.8, 0.9],
  sliders: [{ key: 'ri', label: 'Radius of the planet’s orbit', min: 0, max: 5, step: 1, fmt: (v) => `${W.elongation.R[v]} au` }],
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
    const k = kk(s), g = this.g(s), U = this.U;
    let o = k.orbit(...g.S, g.r * U) + k.ray(...g.E, ...g.S, 'guide') + k.ray(...g.E, g.E[0] + (g.Q[0] - g.E[0]) * 1.6, g.E[1] + (g.Q[1] - g.E[1]) * 1.6, 'sight');
    o += k.sun(...g.S, 16) + k.earth(...g.E, 9, { lat: 90, lon: 0, sun: 90 }) + k.label(g.E[0] + 14, g.E[1] + 5, 'Earth', { size: 'sm', color: 'ink' });
    if (Math.abs(g.atP * R2D - 90) < 0.6) o += k.rightAngle(...g.Q, dirTo(g.Q, g.S), dirTo(g.Q, g.E), 11, 'key');
    const aQ = dirTo(g.E, g.Q), mid = at(...g.E, 66, (90 + aQ) / 2);
    o += k.arc(...g.E, 50, 90, aQ, { kind: 'key' }) + k.label(mid[0], mid[1] + 5, 'ε', { anchor: 'middle', color: 'key' });
    o += handle('pl', 'the planet: arrow keys move it round its orbit', k.venus(...g.Q, 8, { sun: dirTo(g.Q, g.S) }) + grab(...g.Q, 20));
    // the view from the Earth: east on the left, the lit side toward the Sun
    const rad = Math.min(46, 10 / g.dist);
    o += skybox(k, 520, 30, 226, 172, 'through a telescope') + k.venus(633, 108, rad, { sun: g.east ? 0 : 180, lit: g.k });
    o += k.label(530, 50, 'east', { size: 'sm', color: 'onsky', halo: false }) + k.label(736, 50, 'west', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    o += k.note(s.$stack ? 485 : 760, 400, 'from above · model orbits · not to scale');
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
    const k = kk(s), g = this.g(s), S = this.C, M = g.sc(this.M), E1 = g.sc(g.e1), E2 = g.sc(g.e2);
    let o = k.orbit(...S, this.U) + `<g opacity="0.55">${k.orbit(...S, this.U * 2)}</g>`;
    for (const E of [E1, E2]) {
      const dx = M[0] - E[0], dy = M[1] - E[1], L = Math.hypot(dx, dy);
      o += k.ray(...E, ...S, 'guide') + k.ray(E[0] - dx / L * 60, E[1] - dy / L * 60, E[0] + dx / L * 600, E[1] + dy / L * 600, 'sight');
    }
    o += k.sun(...S, 14);
    o += k.mars(...M, 8, { sun: dirTo(M, S) }) + k.label(M[0] + 12, M[1] - 9, 'Mars (model)', { size: 'sm', color: 'ink' });
    o += handle('e1', 'the Earth on date 1: arrow keys move it round its orbit', k.earth(...E1, 8, { lat: 90, lon: 0, sun: dirTo(E1, S) }) + grab(...E1, 20)) + k.label(E1[0] + 12, E1[1] + 19, 'E1: date 1');
    o += k.earth(...E2, 8, { lat: 90, lon: 0, sun: dirTo(E2, S) }) + k.label(E2[0] + 12, E2[1] + 19, 'E2: one Mars year later', { size: 'sm', color: 'ink' });
    o += k.note(760, 380, 'from above · model Mars and model gap of 60°, not the real ones · not to scale');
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
  title: 'Equal areas in equal times', w: 760, h: 330,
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
  wedge(e, t0, col) {
    const [fx, fy] = this.F; let d = `M${fx},${fy}`;
    for (let i = 0; i <= 30; i++) { const [x, y] = this.at(e, t0 + this.DT * i / 30); d += ` L${f(fx + x)},${f(fy - y)}`; }
    return `<path d="${d} Z" fill="${SER[col][1]}" stroke="${SER[col][1]}" style="fill:${cv(col)};stroke:${cv(col)}" fill-opacity="0.4" stroke-width="1.2" stroke-linejoin="round"/>`;
  },
  render(s) {
    const k = kk(s), [fx, fy] = this.F, a = this.A, b = a * Math.sqrt(1 - s.e * s.e);
    let o = k.orbit(fx - a * s.e, fy, a, { ry: b });
    o += this.wedge(s.e, 0, 'key') + this.wedge(s.e, s.t, 'a');
    const [x, y] = this.at(s.e, s.t), [x2, y2] = this.at(s.e, s.t + this.DT);
    o += k.ray(fx, fy, fx + x, fy - y, 'line', { head: 'none' }) + k.ray(fx, fy, fx + x2, fy - y2, 'line', { head: 'none' });
    o += k.sun(fx, fy, 10);
    o += k.mars(fx + x2, fy - y2, 7, { sun: dirTo([fx + x2, fy - y2], [fx, fy]) });
    o += k.label(fx + a * (1 - s.e) + 8, fy + 18, 'nearest the Sun', { size: 'sm' }) + k.label(fx - a * (1 + s.e) - 8, fy + 18, 'farthest', { size: 'sm', anchor: 'end' });
    o += legend(k, 14, 322, [['box:key', 'the first twelfth of a period'], ['box:a', 'a twelfth from now on']]);
    o += k.label(750, 322, 'model orbit, oval exaggerated · not to scale', { size: 'sm', anchor: 'end' });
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
  title: 'A moon going round Jupiter, seen from the Earth', w: 760, h: 350,
  panes: [[0, 0, 284, 350], [274, 0, 481, 330]],     // from above; from the Earth and the graph (stacked on a narrow screen)
  state: { t: 0.6 },
  sliders: [{ key: 't', label: 'Time (days)', min: 0, max: 15, step: 0.05, fmt: (v) => f(v, 2) }],
  play: { key: 't', rate: 1.5, max: 15 },
  T: 6, TH: 400,
  render(s) {
    const k = kk(s), ph = 2 * Math.PI * s.t / this.T, J = [150, 140], a = 90, m = [J[0] + a * Math.cos(ph), J[1] - a * Math.sin(ph)];
    let o = k.label(150, 24, 'from above', { anchor: 'middle' }) + k.orbit(...J, a, { arrow: 45 }) + k.jupiter(...J, 18, { grs: false }) + k.moon(...m, 6, { top: true, sun: 90 });
    o += k.arrow(150, 246, 150, 274, 'ink') + k.label(150, 294, 'to the Earth, far away', { size: 'sm', anchor: 'middle' });
    // the Earth's view: x offset only; seen from below the drawing, its left is east in our sky
    const X0 = 520, Y0 = 72, kx = 0.32, off = -this.TH * Math.cos(ph), behind = Math.sin(ph) > 0 && Math.abs(off) < 30;      // off: how far east of Jupiter
    o += k.label(520, 24, 'from the Earth', { anchor: 'middle' });
    o += skybox(k, 320, 34, 400, 80) + k.jupiter(X0, Y0, 9);
    if (!behind) o += k.moon(X0 - off * kx, Y0, 3.2);
    o += k.label(330, 106, 'east', { size: 'sm', color: 'onsky', halo: false }) + k.label(710, 106, 'west', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
    // the graph of the offset against time
    const ch = chart(k, { x0: 330, x1: 730, y0: 290, y1: 150, x: [0, 15], y: [-this.TH, this.TH], xt: [0, 3, 6, 9, 12, 15], yt: [[-400, '−400″'], [0, '0'], [400, '+400″']], grid: true,
      xtitle: 'time (days)', xtt: 730, ytitle: 'east of Jupiter (+) or west (−)' });
    o += ch.s;
    const pts = []; for (let t = 0; t <= s.t + 1e-9; t += 0.05) pts.push([ch.X(t), ch.Y(-this.TH * Math.cos(2 * Math.PI * t / this.T))]);
    if (pts.length > 1) o += `<path d="${poly(pts)}" fill="none" ${sp('stroke', 'key')} stroke-width="2.2" stroke-linejoin="round"/>`;
    o += `<circle cx="${f(ch.X(s.t))}" cy="${f(ch.Y(-this.TH * Math.cos(ph)))}" r="4" ${sp('fill', 'key')}/>`;
    o += k.label(10, 340, 'a made-up moon · not to scale', { size: 'sm' });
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

// --------------------------------------------------------- venus-transit-1769: Halley's chords
// The Sun's face, north up. The northern observer sees Venus shifted south, the southern one north. The shift is a made-up,
// exaggerated (several times, at the default size) fraction of the Sun's radius, inversely proportional to the model "size of the solar system".
W['transit-chords'] = {
  title: 'Two observers, two chords across the Sun', w: 760, h: 320,
  panes: [[106, 0, 380, 308], [484, 24, 271, 198]],     // the Sun; the key and notes (stacked on a narrow screen)
  state: { x: 140, b: 0.4, au: 1 },
  sliders: [
    { key: 'b', label: 'Venus’s path: how far north of the Sun’s center (Sun radii)', min: -0.8, max: 0.8, step: 0.02, fmt: (v) => v ? `${v > 0 ? '+' : '−'}${f(Math.abs(v), 2)}` : '0 (through the center)' },
    { key: 'au', label: 'Size of the solar system (model: × the drawing’s)', min: 0.5, max: 2, step: 0.05, fmt: (v) => `× ${f(v, 2)}` },
  ],
  C: [300, 160], R: 130, r: 7,
  NC: '#1d3f7a', SC: '#8f2a12',       // the two observers' paths: dark blue (north), dark red (south), to read on the Sun's face
  g(s) {
    const [cx, cy] = this.C, R = this.R, r = this.r, sh = 0.15 * R / s.au, y0 = cy - s.b * R;
    const paths = [['north', y0 + sh / 2, this.NC], ['south', y0 - sh / 2, this.SC]].map(([who, y, col]) => {
      const q = (R - r) ** 2 - (y - cy) ** 2;
      return { who, y, col, half: q > 0 ? Math.sqrt(q) : null };
    });
    return { cx, cy, R, r, sh, paths };
  },
  drag(h, p, s) { s.x = clamp(p.x, 120, 480); },
  key(h, d, s) { s.x = clamp(s.x + d * 2, 120, 480); },
  render(s) {
    const k = kk(s), g = this.g(s), cid = k.id('sunclip');
    let o = skybox(k, 120, 4, 360, 300) + k.sun(g.cx, g.cy, g.R, { glow: false });
    o += k.label(g.cx, 24, 'north', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
    o += `<defs><clipPath id="${cid}"><circle cx="${g.cx}" cy="${g.cy}" r="${g.R}"/></clipPath></defs><g clip-path="url(#${cid})">`;
    for (const p of g.paths) {
      o += `<line x1="130" y1="${f(p.y)}" x2="470" y2="${f(p.y)}" stroke="${p.col}" stroke-width="1.4"${p.who === 'south' ? ' stroke-dasharray="6 4"' : ''}/>`;
      if (p.half != null) for (const x of [g.cx - p.half, g.cx + p.half]) {
        const hit = s.x >= x - 0.01;
        o += `<line x1="${f(x)}" y1="${f(p.y - 7)}" x2="${f(x)}" y2="${f(p.y + 7)}" stroke="${hit ? '#d2691e' : p.col}" stroke-width="${hit ? 2.6 : 1.5}"/>`;
      }
    }
    o += '</g>';
    const [pn, ps] = g.paths;
    o += `<circle cx="${f(s.x)}" cy="${f(ps.y)}" r="${g.r}" fill="none" stroke="${ps.col}" stroke-width="1.6" stroke-dasharray="3 2"/>`;
    o += handle('venus', 'Venus: left and right arrow keys move it across the Sun', transitDisc(s.x, pn.y, g.r, pn.col) + grab(s.x, (pn.y + ps.y) / 2, 22));
    // the key, in words and samples
    o += transitDisc(500, 40, 6, this.NC) + k.label(514, 45, 'Venus seen from the north', { size: 'sm', color: 'ink' });
    o += `<circle cx="500" cy="64" r="6" fill="none" stroke="${this.SC}" stroke-width="1.6" stroke-dasharray="3 2"/>` + k.label(514, 69, 'Venus seen from the south', { size: 'sm', color: 'ink' });
    o += k.label(492, 104, 'The northern observer sees', { size: 'sm' }) + k.label(492, 122, 'Venus a little farther south', { size: 'sm' }) + k.label(492, 140, 'on the Sun, and vice versa.', { size: 'sm' });
    o += k.label(492, 178, 'face-on, north up · Venus moves', { size: 'sm' }) + k.label(492, 196, 'left to right · the gap several', { size: 'sm' }) + k.label(492, 214, 'times too big · not to scale', { size: 'sm' });
    return o;
  },
  readout(s) {
    const g = this.g(s), dur = (p) => p.half == null ? null : 2 * p.half / g.R;      // model speed: one Sun radius per model hour
    const [pn, ps] = g.paths, dn = dur(pn), ds = dur(ps);
    const fmt = (d) => d == null ? 'no second contact: Venus never gets wholly inside' : `<b>${f(d, 2)}</b> model hours`;
    let o = `<p>Second to third contact, seen from the north: ${fmt(dn)}; from the south: ${fmt(ds)}.</p>`;
    if (dn != null && ds != null) {
      o += `<p>Difference: <b>${f(Math.abs(dn - ds) * 60, 1)}</b> model minutes${Math.abs(dn - ds) < 0.005 ? ' (the paths are equally far from the center)' : `; the ${dn > ds ? 'northern' : 'southern'} observer sees the longer transit`}.</p>`;
      const h = (d) => Math.sqrt(Math.max(0, 1 - this.r / g.R) ** 2 - (d / 2) ** 2);
      o += `<p>Halley’s way back: each duration gives its chord’s length, and Pythagoras gives how far that chord is from the center (` +
        `${f(h(dn), 3)} and ${f(h(ds), 3)} Sun radii). The paths are ${f(g.sh / g.R, 3)} Sun radii apart: that gap is the shift. ` +
        `Make the solar system bigger: the gap, and the difference in time, both shrink.</p>`;
    }
    return o;
  },
};

// --------------------------------------------------------------- the square-on baseline (Mars, transits)
// A cut through the Earth with the target far off to the right; two places on the circle. Real Earth radius, made-up places.
// A cut through the Earth (no map: the two places are dragged anywhere) with the target far off to the right.
// A cut through the Earth (no map: the two places are dragged anywhere) with the target far off to the right.
W['square-on'] = {
  title: 'The straight line between two places, and the part square-on to the target', w: 760, h: 320,
  state: { a1: -25, a2: 55 },
  init(ds) { return { target: ds.target || 'the Sun', p1: ds.p1 || 'place 1', p2: ds.p2 || 'place 2' }; },
  C: [240, 160], R: 115, RE: 6371,
  pos(a) { return [this.C[0] + this.R * Math.cos(a * D2R), this.C[1] - this.R * Math.sin(a * D2R)]; },
  drag(h, p, s) { const a = Math.atan2(-(p.y - this.C[1]), p.x - this.C[0]) * R2D; s[h] = a; },
  key(h, d, s) { s[h] = ((s[h] + d + 540) % 360) - 180; },
  render(s) {
    const k = kk(s), A = this.pos(s.a1), B = this.pos(s.a2), px = 470;
    let o = k.earth(...this.C, this.R, { cut: true });
    o += cutRay(k, [this.C[0], this.C[1] - this.R - 10], [this.C[0], this.C[1] + this.R + 10], this.C, this.R, 'guide') + k.label(this.C[0], this.C[1] - this.R - 16, 'the edge of the Earth as the target sees it', { size: 'sm', anchor: 'middle' });
    o += `<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(B[0])}" y2="${f(B[1])}" stroke="#2a323d" stroke-width="1.8" stroke-dasharray="6 4"/>`;
    o += k.ray(px, 22, px, 300, 'guide');
    for (const P of [A, B]) o += k.ray(...P, px, P[1], 'guide');
    o += k.ray(px, A[1], px, B[1], 'key', { head: 'none', width: 5 });
    o += k.label(px + 12, (A[1] + B[1]) / 2 + 5, 'square-on baseline', { color: 'key' });
    o += k.arrow(px + 150, 252, 740, 252, 'ink') + k.label(750, 240, `to ${s.target}`, { size: 'sm', anchor: 'end' });
    for (const [key, P, name] of [['a1', A, s.p1], ['a2', B, s.p2]]) {
      const up = Math.cos(s[key] * D2R) >= 0;
      o += handle(key, `${name}: arrow keys move it round the Earth`, (up ? k.marker(...P, 6) : `<circle cx="${f(P[0])}" cy="${f(P[1])}" r="6" fill="#8a8f96" stroke="#fff" stroke-width="2"/>`) + grab(...P, 20));
      o += k.label(P[0] + (P[0] >= this.C[0] ? 12 : -12), P[1] + (P[1] < this.C[1] ? -10 : 20), name, { size: 'sm', color: 'ink', anchor: P[0] >= this.C[0] ? 'start' : 'end' });
    }
    o += k.note(760, 320, 'a cut through the Earth · drag the two places · not to scale');
    return o;
  },
  readout(s) {
    const d = Math.abs(s.a1 - s.a2) * D2R, chord = 2 * this.RE * Math.sin(Math.min(d, 2 * Math.PI - d) / 2);
    const sq = this.RE * Math.abs(Math.sin(s.a1 * D2R) - Math.sin(s.a2 * D2R));
    const hidden = [[s.a1, s.p1], [s.a2, s.p2]].filter(([a]) => Math.cos(a * D2R) < 0).map(([, n]) => n);
    let o = `<p>Straight line through the Earth: <b>${num(chord)} km</b> · square-on to ${s.target}: <b>${num(sq)} km</b> (${f(chord ? 100 * sq / chord : 0, 0)}% of it).</p>`;
    o += `<p>Only the square-on part makes the shift: ${frac('shift (radians)', '1')} = ${frac('square-on baseline', `distance of ${s.target}`)}.</p>`;
    if (hidden.length) o += `<p>${hidden.join(' and ')} ${hidden.length > 1 ? 'are' : 'is'} on the far side of the Earth: ${s.target} is below ${hidden.length > 1 ? 'their' : 'its'} horizon there.</p>`;
    return o;
  },
};

// ------------------------------------------------------------------ romer: the light's journey from Jupiter
// Circular orbits, the Earth at 1 au and Jupiter at 5.2 au (drawn much closer); the time starts at a conjunction.
W['romer-delay'] = {
  title: 'How far the light from Io has to come, through a year', w: 760, h: 330,
  panes: [[0, 35, 318, 295], [312, 22, 443, 290]],     // the orbits; the graph (stacked on a narrow screen)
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
    const k = kk(s), S = [160, 165], rE = 48, rJ = 125, g = this.geo(s.t);
    const E = [S[0] + rE * Math.cos(g.e), S[1] - rE * Math.sin(g.e)], J = [S[0] + rJ * Math.cos(g.j), S[1] - rJ * Math.sin(g.j)];
    let o = k.orbit(...S, rE) + k.orbit(...S, rJ);
    o += k.ray(...J, ...E, 'light', { head: 'mid' });                                 // the light from Io, on its way to the Earth
    o += k.sun(...S, 13);
    const jl = s.$stack && J[0] > 250;     // stacked, the orbits' part ends at x = 318: the name goes to the left of Jupiter there
    o += k.jupiter(...J, 9, { sun: dirTo(J, S) }) + k.label(J[0] + (jl ? -13 : 13), J[1] - 10, 'Jupiter', { size: 'sm', color: 'ink', anchor: jl ? 'end' : 'start' });
    o += k.earth(...E, 7, { lat: 90, lon: 0, sun: dirTo(E, S) }) + k.label(E[0] - 11, E[1] + 20, 'Earth', { size: 'sm', anchor: 'end', color: 'ink' });
    o += k.label(12, 322, 'from above · orbits not to scale', { size: 'sm' });
    // the graph: distance against time, with the months near conjunction (grey) and near opposition (orange) shaded
    const gx = 350, gw = 390, gy = 46, gh = 220;
    const ch = chart(k, { x0: gx, x1: gx + gw, y0: gy + gh, y1: gy, x: [0, 13], y: [4, 6.4], xt: [0, 3, 6, 9, 12], yt: [[4, '4 au'], [5, '5 au'], [6, '6 au']], box: true, grid: true,
      xtitle: 'months', ytitle: 'distance from the Earth to Jupiter' });
    for (let t = 0; t <= 13.001; t += 0.1) {
      const q = this.geo(t), x = ch.X(t), w = gw * 0.1 / 13 + 0.3;
      if (q.elong < 18) o += `<rect x="${f(x)}" y="${gy}" width="${f(w)}" height="${gh}" fill="#66717d" fill-opacity="0.2"/>`;
      else if (q.elong > 172) o += `<rect x="${f(x)}" y="${gy}" width="${f(w)}" height="${gh}" fill="#d2691e" fill-opacity="0.2"/>`;
    }
    o += ch.s;
    const pts = []; for (let i = 0; i <= 130; i++) { const t = i / 10; pts.push([ch.X(t), ch.Y(this.geo(t).d)]); }
    o += `<path d="${poly(pts)}" fill="none" ${sp('stroke', 'a')} stroke-width="2.2" stroke-linejoin="round"/>`;
    o += `<circle cx="${f(ch.X(s.t))}" cy="${f(ch.Y(g.d))}" r="5.5" ${sp('fill', 'key')} stroke="#fff" stroke-width="1.5"/>`;
    o += legend(k, gx + 6, gy + 20, [['box:#66717d', 'too near the Sun'], ['box:#d2691e', 'near opposition']]);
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
  title: 'A moving telescope must lean into the light', w: 760, h: 340,
  panes: [[15, 8, 300, 330], [372, 30, 385, 310]],     // the telescope; the orbit and the star's place (stacked on a narrow screen)
  state: { v: 0.35, t: 30 },
  sliders: [{ key: 'v', label: 'Telescope’s speed compared with the light’s (exaggerated)', min: 0, max: 0.8, step: 0.01, fmt: (v) => f(v, 2) }],
  O: [490, 165], RO: 80,
  drag(h, p, s) { s.t = (Math.atan2(-(p.y - this.O[1]), p.x - this.O[0]) * R2D + 360) % 360; },
  key(h, d, s) { s.t = (s.t + d * 3 + 360) % 360; },
  render(s) {
    const k = kk(s), a = Math.atan(s.v), bx = 150, by = 270, H = 190, L = H / Math.cos(a);
    let o = '';
    for (let i = 0; i < 10; i++) { const x = 40 + (i * 31) % 230, y = 22 + (i * 47) % 196; o += k.ray(x, y, x, y + 16, 'light', { width: 1.3 }); }   // light falling straight down
    o += `<g transform="rotate(${f(a * R2D)} ${bx} ${by})"><rect x="${bx - 14}" y="${f(by - L)}" width="28" height="${f(L)}" rx="3" fill="#fffdf8" fill-opacity="0.55" stroke="#2a323d" style="fill:var(--paper,#fffdf8);stroke:var(--f-ink,#2a323d)" stroke-width="2"/></g>`;
    o += k.ray(bx, by - H - 10, bx, by, 'light', { head: 'none', width: 2 }).replace('stroke-linecap', 'stroke-dasharray="5 4" stroke-linecap');
    if (s.v > 0.02) o += k.ray(bx, by - H, bx + H * s.v, by - H, 'guide');
    if (a > 0.02) { o += k.arc(bx, by, 120, 90, 90 - a * R2D, { kind: 'key' }); const m = at(bx, by, 134, 90 - a * R2D / 2); o += k.label(m[0] + 2, m[1] + 5, 'α', { color: 'key' }); }
    o += k.arrow(bx - 40, by + 24, bx + 30, by + 24, 'ink') + k.label(bx + 38, by + 29, 'moving', { size: 'sm', color: 'ink' });
    o += k.label(bx, 326, `tilt α = ${f(a * R2D, 1)}°`, { anchor: 'middle', color: 'key' });
    // the orbit
    const [cx, cy] = this.O, R = this.RO, t = s.t * D2R, E = [cx + R * Math.cos(t), cy - R * Math.sin(t)];
    const V = [-Math.sin(t), -Math.cos(t)];
    o += k.orbit(cx, cy, R) + k.sun(cx, cy, 12);
    o += k.ray(...E, E[0] + 44 * V[0], E[1] + 44 * V[1], 'key');
    o += handle('earth', 'the Earth: arrow keys move it round its orbit', k.earth(...E, 9, { lat: 90, lon: 0, sun: dirTo(E, [cx, cy]) }) + grab(...E, 22));
    o += k.label(cx, cy + R + 28, 'the Earth’s orbit, from above', { size: 'sm', anchor: 'middle' });
    // the star's place (same directions as the orbit drawing)
    const bxs = 636, bys = 40, w = 114, kr = 34, c = [bxs + w / 2, bys + w / 2];
    o += skybox(k, bxs, bys, w, w);
    o += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${kr}" fill="none" stroke="#ec8a45" stroke-opacity="0.85" stroke-width="1.1" stroke-dasharray="3 3"/>` +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(kr * 0.55)}" fill="none" stroke="#a9b6c6" stroke-opacity="0.85" stroke-width="1.1" stroke-dasharray="3 3"/>`;
    o += `<path d="M${f(c[0] - 5)},${f(c[1])}h10M${f(c[0])},${f(c[1] - 5)}v10" stroke="#c9d3df" stroke-width="1.2"/>`;
    o += `<circle cx="${f(c[0] + kr * V[0])}" cy="${f(c[1] + kr * V[1])}" r="4.5" fill="#ec8a45"/><circle cx="${f(c[0] - kr * 0.55 * Math.cos(t))}" cy="${f(c[1] + kr * 0.55 * Math.sin(t))}" r="3.6" fill="#dfe6f0"/>`;
    o += k.label(c[0], bys + w + 18, 'the star’s place', { size: 'sm', anchor: 'middle', color: 'ink' });
    o += legend(k, bxs - 6, bys + w + 38, [['dot:#d2691e', 'aberration'], ['dot:#8a96a6', 'parallax']], { col: true });
    o += k.note(760, 340, 'sizes hugely exaggerated · the cross is the star’s true place');     // in the second part when stacked: it is about both
    return o;
  },
  readout(s) {
    const a = Math.atan(s.v);
    return `<p>The light falls the tube’s length while the tube moves sideways, so tan α = ${frac('telescope’s speed', 'speed of light')} = ${f(s.v, 2)}, α = <b>${f(a * R2D, 1)}°</b>` +
      `${s.v > 0 ? ` (${f(a, 3)} radians; for a small angle α in radians is just ${frac('telescope’s speed', 'speed of light')})` : ''}.</p>` +
      '<p>Drag the Earth round its orbit. The star seems pushed the way the Earth is moving (orange); parallax pushes it away from where the Earth is (gray), a quarter of a turn behind. The real Earth moves so slowly compared with light that the tilt is only seconds of arc.</p>';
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
  const rainbow = (x0, x1, y, h, lo, hi) => { let o = ''; for (let l = Math.max(lo, 380); l < Math.min(hi, 750); l += 4) { const xa = x0 + (x1 - x0) * (l - lo) / (hi - lo); o += `<rect x="${f(xa)}" y="${y}" width="${f((x1 - x0) * 4 / (hi - lo) + 0.6)}" height="${h}" fill="${wlRgb(l + 2)}"/>`; } return o; };
  /** the colour a star of temperature T looks: its B, G, R counts as blue, green, red */
  const starRgb = (T) => { const c = counts(T), m = Math.max(c.B, c.G, c.R); return `rgb(${[c.R, c.G, c.B].map((v) => Math.round(255 * (v / m) ** 0.55)).join(',')})`; };
  const tempSlider = (label) => ({ key: 'lt', label, min: 3.4, max: 4.6, step: 0.002, fmt: (v) => `${kfmt(10 ** v)} K` });
  // a little pseudo-random sequence, the same every time (for made-up scatter)
  const rnd = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

  // ======================================================= parallax.html#proper-motion
  W['d-proper-motion'] = {
    title: 'A star’s motion through space, and its drift on the sky', w: 760, h: 300,
    panes: [[0, 4, 522, 294], [524, 6, 231, 284]],     // seen from above; on the sky (stacked on a narrow screen)
    state: { d: 5, vx: 60, vy: 80 },
    sliders: [{ key: 'd', label: 'Distance of the (made-up) star', min: 1, max: 20, step: 0.5, fmt: (v) => `${f(v, 1)} pc` }],
    g(s) { const sy = 160, xs = 120 + (s.d - 1) / 19 * 260; return { sy, xs }; },
    drag(h, p, s) { const g = this.g(s); let vx = p.x - g.xs, vy = g.sy - p.y; const v = Math.hypot(vx, vy); if (v > 140) { vx *= 140 / v; vy *= 140 / v; } s.vx = Math.round(vx); s.vy = Math.round(vy); },
    key(h, d, s) { const v = Math.hypot(s.vx, s.vy) || 1, a = Math.atan2(s.vy, s.vx) + d * 3 * D2R; s.vx = Math.round(v * Math.cos(a)); s.vy = Math.round(v * Math.sin(a)); },
    render(s) {
      const k = kk(s), g = this.g(s), sx = 40, tip = [g.xs + s.vx, g.sy - s.vy];
      let o = k.sun(sx, g.sy, 13) + k.label(sx, g.sy + 32, 'Sun', { size: 'sm', anchor: 'middle' });
      o += k.ray(sx + 16, g.sy, g.xs - 8, g.sy, 'sight') + k.label((sx + g.xs) / 2, g.sy + 20, `d = ${f(s.d, 1)} pc`, { size: 'sm', anchor: 'middle', color: 'ink' });
      o += k.ray(tip[0], g.sy, ...tip, 'guide') + k.ray(g.xs, tip[1], ...tip, 'guide');
      if (s.vx) o += arrowC(g.xs, g.sy, tip[0], g.sy, 'a', 2.4);
      if (s.vy) o += arrowC(g.xs, g.sy, g.xs, tip[1], 'key', 2.4);
      o += arrowC(g.xs, g.sy, ...tip, 'ink', 2.6);
      o += k.star(g.xs, g.sy, 5, { temp: 4300 });
      o += handle('v', 'the tip of the velocity arrow: drag it; arrow keys turn it', `<circle cx="${f(tip[0])}" cy="${f(tip[1])}" r="5" ${sp('fill', 'ink')}/>` + grab(...tip, 16));
      o += k.label(g.xs + 4, g.sy + 36, 'along the line of sight', { size: 'sm', color: cv('a') }) + k.label(g.xs - 8, g.sy - 10, 'across', { size: 'sm', anchor: 'end', color: 'key' });
      o += k.label(12, 24, 'seen from above') + k.label(12, 292, 'drag the arrow’s tip · not to scale', { size: 'sm' });
      // the sky, over ten years: the across part moves the star up (or down) the picture
      const bx = 530, by = 26, bw = 220, bh = 254, cx = bx + bw / 2, cy = by + bh / 2, kq = 0.4, mu = Math.abs(s.vy) / (4.74 * s.d);
      o += k.label(cx, by - 8, 'on the sky, a dot a year', { size: 'sm', anchor: 'middle', color: 'ink' });
      o += skybox(k, bx, by, bw, bh);
      for (const [dx, dy] of [[24, 30], [190, 52], [40, 214], [170, 230], [120, 20], [200, 150], [16, 120], [90, 246], [150, 96]]) o += k.star(bx + dx, by + dy, 1.4, { temp: 7000 });
      const sgn = s.vy >= 0 ? -1 : 1;
      for (let yr = 0; yr <= 10; yr++) { const end = yr === 0 || yr === 10; o += `<circle cx="${f(cx)}" cy="${f(cy + sgn * kq * mu * yr)}" r="${end ? 4 : 2}" fill="#ffb36b" fill-opacity="${end ? 1 : 0.6}"/>`; }
      o += k.label(cx + 10, cy + 4, 'now', { size: 'sm', color: 'onsky', halo: false }) + (mu * 10 * kq > 14 ? k.label(cx + 10, cy + sgn * kq * mu * 10 + 4, '10 years later', { size: 'sm', color: 'onsky', halo: false }) : '');
      o += `<line x1="${bx + 14}" y1="${by + bh - 14}" x2="${f(bx + 14 + 100 * kq)}" y2="${by + bh - 14}" stroke="#c9d3df" stroke-width="2"/>` + k.label(bx + 14 + 50 * kq, by + bh - 21, '100″', { size: 'sm', anchor: 'middle', color: 'onsky', halo: false });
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
    title: 'A glowing body seen through the blue, green and red filters', w: 760, h: 330,
    panes: [[8, 18, 534, 302], [560, 8, 195, 282]],     // the spectrum; the counts (stacked on a narrow screen)
    state: { lt: LOG(6000) },
    sliders: [tempSlider('Temperature of the glowing body')],
    render(s) {
      const k = kk(s), T = 10 ** s.lt, x0 = 70, x1 = 520, y0 = 262, y1 = 44;
      const ch = chart(k, { x0, x1, y0, y1, x: [300, 1000], y: [0, 1], xt: [300, 400, 500, 600, 700, 800, 900, 1000], xtitle: 'wavelength (nm)', ytitle: 'photons per nm (scaled to fit)' });
      let mx = 0; const pts = [];
      for (let l = 300; l <= 1000; l += 5) { const v = phot(l, T); pts.push([l, v]); mx = Math.max(mx, v); }
      let o = rainbow(x0, x1, y0 - 7, 7, 300, 1000);
      for (const [b, [c, w, col]] of Object.entries(BANDS)) {
        const bell = []; for (let l = 300; l <= 1000; l += 5) bell.push([ch.X(l), y0 - 7 - 72 * Math.exp(-0.5 * ((l - c) / w) ** 2)]);
        o += `<path d="${P(bell)} Z" fill="${col}" fill-opacity="0.14" stroke="${col}" stroke-width="1.2"/>` + k.label(ch.X(c), y0 - 86, b, { anchor: 'middle', color: col });
      }
      o += ch.s + `<path d="${P(pts.map(([l, v]) => [ch.X(l), ch.Y(v / mx)]))}" fill="none" ${sp('stroke', 'ink')} stroke-width="2.4" stroke-linejoin="round"/>`;
      // the three filters' counts, as bars (an A0 star gives equal bars)
      const c = counts(T), m = Math.max(c.B, c.G, c.R), bb = y0;
      o += k.label(655, 30, 'counts through each filter', { size: 'sm', anchor: 'middle', color: 'ink' });
      [['B', 580], ['G', 635], ['R', 690]].forEach(([b, x]) => {
        const h = 150 * c[b] / m;
        o += `<rect x="${x}" y="${f(bb - h)}" width="40" height="${f(h)}" rx="3" fill="${BANDS[b][2]}" fill-opacity="0.85"/>` + k.label(x + 20, bb + 19, b, { anchor: 'middle', color: BANDS[b][2] });
      });
      o += k.ray(570, bb, 740, bb, 'line', { head: 'none' });
      o += `<circle cx="640" cy="70" r="16" fill="${starRgb(T)}" stroke="#66717d" stroke-width="1"/>` + k.label(664, 75, 'its color', { size: 'sm' });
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
    title: 'Where a glowing body is brightest: Wien’s law', w: 760, h: 310,
    state: { lt: LOG(5000) },
    sliders: [tempSlider('Temperature')],
    g() { return { x0: 70, x1: 720, y0: 236, y1: 46 }; },
    X(l) { const g = this.g(); return g.x0 + (g.x1 - g.x0) * (l - 300) / 700; },
    drag(h, p, s) { const g = this.g(), l = clamp(300 + (p.x - g.x0) / (g.x1 - g.x0) * 700, 300, 1000); s.lt = clamp(LOG(WIEN / l), 3.4, 4.6); },
    key(h, d, s) { s.lt = clamp(s.lt - d * 0.004, 3.4, 4.6); },
    render(s) {
      const k = kk(s), T = 10 ** s.lt, g = this.g(), lp = WIEN / T, top = planck(lp, T);
      const ch = chart(k, { x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1, x: [300, 1000], y: [0, 1], xt: [300, 400, 500, 600, 700, 800, 900, 1000], yt: [0, 0.5, 1], grid: true,
        xtitle: 'wavelength (nm): the Spectrograph’s Wide view', ytitle: 'brightness, as a share of this body’s peak', yty: 18 });
      const pts = []; for (let l = 300; l <= 1000; l += 4) pts.push([this.X(l), ch.Y(planck(l, T) / top)]);
      let o = rainbow(g.x0, g.x1, g.y0 - 7, 7, 300, 1000) + ch.s;
      o += `<path d="${P(pts)}" fill="none" ${sp('stroke', 'ink')} stroke-width="2.4" stroke-linejoin="round"/>`;
      if (lp >= 300) {
        const x = this.X(lp);
        o += k.ray(x, g.y1, x, g.y0 - 8, 'sight') + handle('peak', 'the peak: drag it; arrow keys move it', `<circle cx="${f(x)}" cy="${g.y1}" r="6" ${sp('fill', 'key')} stroke="#fff" stroke-width="1.5"/>` + grab(x, g.y1, 16));
        o += k.label(x + (lp > 850 ? -12 : 12), g.y1 - 10, `peak ${Math.round(lp)} nm`, { anchor: lp > 850 ? 'end' : 'start', color: 'key' });
      } else {
        o += k.arrow(g.x0 + 34, g.y1 + 30, g.x0 + 8, g.y1 + 30, 'key') + k.label(g.x0 + 40, g.y1 + 35, 'the peak is off the left end, in the ultraviolet', { color: 'key' });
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
    title: 'A star on the H–R diagram, and its size', w: 760, h: 350,
    panes: [[6, 0, 456, 350], [462, 0, 296, 330]],     // the diagram; the star's size (stacked on a narrow screen)
    state: { lt: LOG(4500), ll: 2 },
    sliders: [tempSlider('Temperature (across)'), { key: 'll', label: 'Luminosity (up)', min: -4, max: 6, step: 0.02, fmt: (v) => `${sig(10 ** v, 2)} L☉` }],
    g() { return { x0: 76, x1: 450, y0: 290, y1: 30 }; },
    X(lt) { const g = this.g(); return g.x0 + (g.x1 - g.x0) * (4.6 - lt) / 1.2; },
    Y(ll) { const g = this.g(); return g.y0 - (g.y0 - g.y1) * (ll + 4) / 10; },
    drag(h, p, s) { const g = this.g(); s.lt = clamp(4.6 - (p.x - g.x0) / (g.x1 - g.x0) * 1.2, 3.4, 4.6); s.ll = clamp((g.y0 - p.y) / (g.y0 - g.y1) * 10 - 4, -4, 6); },
    key(h, d, s) { s.ll = clamp(s.ll + d * 0.05, -4, 6); },
    R(s) { return Math.sqrt(10 ** s.ll) / (10 ** s.lt / 5772) ** 2; },
    render(s) {
      const k = kk(s), g = this.g(), T = 10 ** s.lt;
      const ch = chart(k, { x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1, x: [10 ** 4.6, 10 ** 3.4], xlog: true, y: [1e-4, 1e6], ylog: true, box: true, grid: true,
        xt: [[30000, '30,000'], [10000, '10,000'], [5000, '5,000'], [3000, '3,000']], yt: [-4, -2, 0, 2, 4, 6].map((e) => [10 ** e, e === 0 ? '1' : `10<tspan dy="-6" font-size="10">${num(e)}</tspan>`]),
        xtitle: 'temperature (K), hot on the left', ytitle: 'luminosity, in Suns' });
      let o = ch.s;
      const sx = this.X(LOG(5772)), sy = this.Y(0);
      o += k.sun(sx, sy, 5) + k.label(sx + 8, sy + 16, 'Sun', { size: 'sm' });
      const px = this.X(s.lt), py = this.Y(s.ll);
      o += k.ray(px, py, px, g.y0, 'guide') + k.ray(px, py, g.x0, py, 'guide');
      o += handle('star', 'the star: drag it; arrow keys change its luminosity', `<circle cx="${f(px)}" cy="${f(py)}" r="7" fill="${starRgb(T)}" ${sp('stroke', 'ink')} stroke-width="1.4"/>` + grab(px, py, 16));
      // the sizes, side by side: the Sun 18 units across, the star to the same scale
      const R = this.R(s), r0 = 9, r = r0 * R, cx = 615, cy = 160, cid = k.id('hrclip');
      o += k.label(cx, 18, r > 135 ? 'the star: too big to fit, only part of it shows' : r < 2 ? 'the star: a dot, far smaller than the Sun' : 'the star, beside the Sun', { size: 'sm', anchor: 'middle', color: 'ink' });
      o += skybox(k, 480, 30, 270, 270) + `<defs><clipPath id="${cid}"><rect x="480" y="30" width="270" height="270" rx="8"/></clipPath></defs>`;
      o += `<g clip-path="url(#${cid})">${starDisc(k, cx, cy, Math.max(r, 0.8), starRgb(T))}</g>`;
      o += k.sun(500 + r0, 280 - r0, r0, { glow: false }) + k.label(480, 320, 'bottom left: the Sun, to the same scale', { size: 'sm' });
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
    title: 'A made-up eclipsing pair and its light curve', w: 760, h: 370,
    state: { ph: 0.3, inc: 86 },
    sliders: [{ key: 'inc', label: 'Tilt of the orbit (90° = edge-on)', min: 70, max: 90, step: 0.5, fmt: (v) => `${f(v, 1)}°` }],
    play: { key: 'ph', rate: 0.06, max: 1 },
    rA: 20, rB: 30, SB: 0.12, a: 110,
    pos(s, ph) { const t = 2 * Math.PI * (ph - 0.5); return { x: this.a * Math.sin(t), y: this.a * Math.cos(t) * Math.cos(s.inc * D2R), front: Math.cos(t) > 0 }; },
    light(s, ph) {
      const p = this.pos(s, ph), LA = Math.PI * this.rA ** 2, LB = this.SB * Math.PI * this.rB ** 2, ov = overlap(Math.hypot(p.x, p.y), this.rA, this.rB);
      return (LA + LB - (p.front ? ov : this.SB * ov)) / (LA + LB);
    },
    X(ph) { return 70 + 660 * ph; },
    Y(v) { return 330 - 130 * (v - 0.1) / 0.9; },
    drag(h, p, s) { s.ph = clamp((p.x - 70) / 660, 0, 1); },
    key(h, d, s) { s.ph = clamp(s.ph + d * 0.004, 0, 1); },
    render(s) {
      const k = kk(s), cx = 380, cy = 78, p = this.pos(s, s.ph), ci = Math.cos(s.inc * D2R);
      let o = skybox(k, 0, 0, 760, 156);
      o += `<ellipse cx="${cx}" cy="${cy}" rx="${this.a}" ry="${f(Math.max(0.5, this.a * ci))}" fill="none" stroke="#8ea2bd" stroke-opacity="0.8" stroke-width="1" stroke-dasharray="4 4"/>`;
      const A = starDisc(k, cx, cy, this.rA, '#e6eeff') + `<circle cx="${cx}" cy="${cy}" r="${this.rA * 1.6}" fill="#cfe0ff" fill-opacity="0.12"/>`, B = starDisc(k, cx + p.x, cy + p.y, this.rB, '#d9823f');
      o += p.front ? A + B : B + A;
      o += k.label(14, 22, 'as we see it: the big, dim star goes round the small, bright one', { size: 'sm', color: 'onsky', halo: false });
      // the light curve
      const ch = chart(k, { x0: 70, x1: 730, y0: 330, y1: 200, x: [0, 1], y: [0.1, 1], yt: [[0.1, '10%'], [0.5, '50%'], [1, '100%']], grid: true,
        xtitle: 'time: one turn of the orbit →', xtt: 730, ytitle: 'light, % of full', yty: 186 });
      const pts = []; for (let i = 0; i <= 400; i++) pts.push([this.X(i / 400), this.Y(this.light(s, i / 400))]);
      o += ch.s + `<path d="${P(pts)}" fill="none" ${sp('stroke', 'ink')} stroke-width="2" stroke-linejoin="round"/>`;
      const x = this.X(s.ph), y = this.Y(this.light(s, s.ph));
      o += k.ray(x, 196, x, 330, 'guide') + handle('t', 'the moment shown: drag it along the curve; arrow keys step it', `<circle cx="${f(x)}" cy="${f(y)}" r="6" ${sp('fill', 'key')} stroke="#fff" stroke-width="1.5"/>` + grab(x, y, 16));
      return o;
    },
    readout(s) {
      const v = this.light(s, s.ph), p = this.pos(s, s.ph);
      return `<p>Light now: <b>${Math.round(100 * v)}%</b> of full, so ${Math.round(100 * (1 - v))}% lost (1 − ${frac('now', 'full')}). ${1 - v > 0.005 ? (p.front ? 'The big dim star is covering the bright one: the deep eclipse.' : 'The bright star is covering part of the dim one: the shallow eclipse.') : 'No eclipse at this moment.'}</p>` +
        `<p>Made up: the small star gives about ${Math.round(1 / this.SB)} times as much light per square meter of surface as the big one.</p>`;
    },
  };

  // ======================================================= binaries.html: a double-lined pair
  W['d-sb2'] = {
    title: 'A made-up double-lined pair: two stars, two velocity curves, two lines', w: 760, h: 380,
    panes: [[0, 0, 300, 330], [314, 0, 441, 384]],     // the orbit; the curves and the line (stacked on a narrow screen)
    state: { ph: 0.1, q: 1.6, inc: 60 },
    sliders: [{ key: 'q', label: 'Star 1 is this many times heavier than star 2', min: 1, max: 3, step: 0.05, fmt: (v) => `× ${f(v, 2)}` },
      { key: 'inc', label: 'Tilt of the orbit (90° = edge-on)', min: 10, max: 90, step: 1, fmt: (v) => `${v}°` }],
    play: { key: 'ph', rate: 0.15, max: 1 },
    K(s) { const k = 300 * Math.sin(s.inc * D2R); return [k / (1 + s.q), k * s.q / (1 + s.q)]; },
    drag(h, p, s) {
      if (h === 'orb') { s.ph = ((Math.atan2(-(p.y - 170), p.x - 150) / (2 * Math.PI)) + 1) % 1; return; }
      s.ph = clamp((p.x - 360) / 380, 0, 1);
    },
    key(h, d, s) { s.ph = ((s.ph + d * 0.005) % 1 + 1) % 1; },
    render(s) {
      const k = kk(s), [K1, K2] = this.K(s), th = 2 * Math.PI * s.ph, A = 110, a1 = A / (1 + s.q), a2 = A * s.q / (1 + s.q), C = [150, 170];
      const p1 = [C[0] + a1 * Math.cos(th), C[1] - a1 * Math.sin(th)], p2 = [C[0] - a2 * Math.cos(th), C[1] + a2 * Math.sin(th)];
      let o = k.orbit(...C, a1) + k.orbit(...C, a2) + `<path d="M${C[0] - 4},${C[1]}h8M${C[0]},${C[1] - 4}v8" ${sp('stroke', 'ink')} stroke-width="1.2"/>`;
      o += k.label(12, 24, 'from above the orbit') + k.arrow(150, C[1] + A + 12, 150, C[1] + A + 36, 'ink') + k.label(160, C[1] + A + 32, 'to the Earth', { size: 'sm' });
      o += starDisc(k, ...p2, 9, '#ffd9a8') + k.label(p2[0], p2[1] + 4.5, '2', { size: 12, anchor: 'middle', color: 'dark', halo: false });
      o += handle('orb', 'star 1: drag it round its orbit; arrow keys move it', starDisc(k, ...p1, 13, '#dfe9ff') + k.label(p1[0], p1[1] + 5, '1', { size: 14, anchor: 'middle', color: 'dark', halo: false }) + grab(...p1, 20));
      // velocity curves: v1 = K1 cos th (away +), v2 = -K2 cos th
      const ch = chart(k, { x0: 360, x1: 740, y0: 200, y1: 36, x: [0, 1], y: [-300, 300], yt: [[-300, '−300'], [0, '0'], [300, '+300']], grid: true, ytitle: 'velocity along the line of sight (km/s): + away, − toward', yty: 22, ytx: 40 });
      o += ch.s;
      const c1 = [], c2 = []; for (let i = 0; i <= 200; i++) { const u = i / 200, t = 2 * Math.PI * u; c1.push([ch.X(u), ch.Y(K1 * Math.cos(t))]); c2.push([ch.X(u), ch.Y(-K2 * Math.cos(t))]); }
      o += `<path d="${P(c1)}" fill="none" ${sp('stroke', 'a')} stroke-width="2.2"/><path d="${P(c2)}" fill="none" ${sp('stroke', 'b')} stroke-width="2.2"/>`;
      const xc = ch.X(s.ph), v1 = K1 * Math.cos(th), v2 = -K2 * Math.cos(th);
      o += k.ray(xc, 36, xc, 200, 'guide') + `<circle cx="${f(xc)}" cy="${f(ch.Y(v1))}" r="4.5" ${sp('fill', 'a')}/>` + handle('t', 'the moment shown: drag it; arrow keys step it', `<circle cx="${f(xc)}" cy="${f(ch.Y(v2))}" r="4.5" ${sp('fill', 'b')}/>` + grab(xc, ch.Y(v2), 14));
      o += legend(k, 368, 222, [['line:a', 'star 1'], ['line:b', 'star 2'], ['', 'one turn of the orbit →']]);
      // the helium line, split in two
      const lo = 586.8, hi = 588.3, l0 = 587.56, sx0 = 360, sx1 = 740, sy0 = 345, sy1 = 262, LX = (l) => sx0 + (sx1 - sx0) * (l - lo) / (hi - lo);
      const l1 = l0 * (1 + v1 / 299792), l2 = l0 * (1 + v2 / 299792), prof = (l) => 1 - 0.55 * Math.exp(-0.5 * ((l - l1) / 0.05) ** 2) - 0.2 * Math.exp(-0.5 * ((l - l2) / 0.05) ** 2);
      const sp2 = []; for (let i = 0; i <= 300; i++) { const l = lo + (hi - lo) * i / 300; sp2.push([LX(l), sy0 - (sy0 - sy1) * prof(l)]); }
      o += k.ray(LX(l0), sy1 - 4, LX(l0), sy0, 'guide') + k.label(sx1, sy0 + 34, 'dotted: 587.56 nm, at rest', { size: 'sm', anchor: 'end' });
      o += `<path d="${P(sp2)}" fill="none" ${sp('stroke', 'ink')} stroke-width="1.8"/>` + k.ray(sx0, sy0 + 2, sx1, sy0 + 2, 'line', { head: 'none' });
      o += k.label(LX(l1), sy0 + 18, '1', { size: 'sm', anchor: 'middle', color: cv('a'), weight: 700 }) + k.label(LX(l2), sy0 + 18, '2', { size: 'sm', anchor: 'middle', color: cv('b'), weight: 700 });
      o += k.label(sx0, 252, 'the helium line, divided by the continuum', { size: 'sm', color: 'ink' });
      return o;
    },
    readout(s) {
      const [K1, K2] = this.K(s), th = 2 * Math.PI * s.ph, v1 = K1 * Math.cos(th), v2 = -K2 * Math.cos(th);
      return `<p>Now: star 1 <b>${num(v1)} km/s</b>, star 2 <b>${num(v2)} km/s</b> (+ away, − toward). Shifts of the line: ${num(587.56 * v1 / 299792, 3)} nm and ${num(587.56 * v2 / 299792, 3)} nm.</p>` +
        `<p>The heights of the two waves: <i>K</i><sub>1</sub> = ${f(K1, 0)} km/s, <i>K</i><sub>2</sub> = ${f(K2, 0)} km/s, and ${frac('<i>K</i><sub>2</sub>', '<i>K</i><sub>1</sub>')} = <b>${f(K2 / K1, 2)}</b>, the same as ${frac('<i>M</i><sub>1</sub>', '<i>M</i><sub>2</sub>')}. ` +
        `At this tilt we see only sin ${s.inc}° = ${f(Math.sin(s.inc * D2R), 2)} of each star’s true speed. (A made-up pair.)</p>`;
    },
  };

  // ======================================================= clusters.html: main-sequence fitting
  const MS = (c) => 1.0 + 7.5 * c + 2.0 * c * c;        // a made-up main sequence: magnitude against a made-up colour 0..1
  const NEAR = (() => { const r = rnd(7), out = []; for (let c = 0.3; c <= 1.001; c += 0.045) out.push([c + (r() - 0.5) * 0.02, MS(c) + (r() - 0.5) * 0.3]); out.push([0.2, 1.2], [0.26, 1.5]); return out; })();
  const FAR = (() => { const r = rnd(11), out = []; for (let c = 0.06; c <= 1.001; c += 0.05) out.push([c + (r() - 0.5) * 0.02, MS(c) + 1.7 + (r() - 0.5) * 0.3]); return out; })();
  W['d-msfit'] = {
    title: 'Sliding a far cluster’s main sequence onto a near one’s (made-up clusters)', w: 760, h: 340,
    state: { dm: 0 },
    sliders: [{ key: 'dm', label: 'Subtract from the far cluster’s magnitudes', min: 0, max: 3.5, step: 0.02, fmt: (v) => f(v, 2) }],
    g() { return { x0: 70, x1: 730, y0: 290, y1: 30 }; },
    X(c) { const g = this.g(); return g.x0 + (g.x1 - g.x0) * c; },
    Y(m) { const g = this.g(); return g.y1 + (g.y0 - g.y1) * m / 13; },
    drag(h, p, s) { const g = this.g(); s.dm = clamp(Math.round(((MS(0.75) + 1.7) - (p.y - g.y1) / (g.y0 - g.y1) * 13) * 50) / 50, 0, 3.5); },
    key(h, d, s) { s.dm = clamp(Math.round((s.dm + d * 0.02) * 50) / 50, 0, 3.5); },
    render(s) {
      const k = kk(s), g = this.g();
      const ch = chart(k, { x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1, x: [0, 1], y: [13, 0], yt: [0, 2, 4, 6, 8, 10, 12], grid: true,
        xtitle: 'color: bluer ←  → redder', ytitle: 'magnitude (brighter up)', ytx: 40 });
      let o = `<rect x="${this.X(0.4)}" y="${g.y1}" width="${this.X(1) - this.X(0.4)}" height="${g.y0 - g.y1}" fill="#d2691e" fill-opacity="0.08"/>` + ch.s;
      o += k.label(this.X(0.42), g.y0 - 9, 'fit here, where both clusters are still on the main sequence', { size: 'sm' });
      for (const [c, m] of NEAR) o += `<circle cx="${f(this.X(c))}" cy="${f(this.Y(m))}" r="4.5" ${sp('fill', 'a')}/>`;
      for (const [c, m] of FAR) o += `<circle cx="${f(this.X(c))}" cy="${f(this.Y(m - s.dm))}" r="4.3" fill="none" ${sp('stroke', 'b')} stroke-width="2"/>`;
      const hc = 0.75, hy = this.Y(MS(hc) + 1.7 - s.dm), hx = this.X(hc) + 30;
      o += handle('far', 'the far cluster: drag it up or down; arrow keys move it', `<circle cx="${f(hx)}" cy="${f(hy)}" r="8" ${sp('fill', 'b')} stroke="#fff" stroke-width="1.5"/>` +
        `<path d="M${f(hx)},${f(hy - 13)}l-4,5h8zM${f(hx)},${f(hy + 13)}l-4,-5h8z" ${sp('fill', 'b')}/>` + grab(hx, hy, 18));
      o += legend(k, this.X(0.03), this.Y(10.2), [['dot:a', 'near cluster'], ['ring:b', 'far cluster']], { col: true, dy: 22 });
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
    title: 'A made-up cluster growing old: the heaviest stars leave the main sequence first', w: 760, h: 330,
    state: { la: 7.5 },
    sliders: [{ key: 'la', label: 'Age of the cluster', min: 6.5, max: 10.1, step: 0.01, fmt: (v) => { const a = 10 ** v; return a >= 1e9 ? `${f(a / 1e9, 1)} billion years` : `${Math.round(a / 1e6)} million years`; } }],
    play: { key: 'la', rate: 0.4, max: 10.1 },
    X(T) { return 70 + 660 * (LOG(40000) - LOG(T)) / (LOG(40000) - LOG(2500)); },
    Y(L) { return 280 - 252 * (LOG(L) + 1) / 7; },
    render(s) {
      const k = kk(s), age = 10 ** s.la;
      const ch = chart(k, { x0: 70, x1: 730, y0: 280, y1: 28, x: [40000, 2500], xlog: true, y: [0.1, 1e6], ylog: true, box: true, grid: true,
        xt: [[30000, '30,000'], [10000, '10,000'], [5000, '5,000'], [3000, '3,000']], yt: [0, 2, 4, 6].map((e) => [10 ** e, e === 0 ? '1' : `10<tspan dy="-6" font-size="10">${e}</tspan>`]),
        xtitle: 'temperature (K), hot on the left', ytitle: 'luminosity, in Suns', yty: 16 });
      let o = ch.s;
      for (const m of MASSES) {
        const L = m ** 3.5, T = 5772 * m ** 0.55, life = 1e10 * m ** -2.5, r = 3 + m ** 0.35;
        if (life >= age) o += `<circle cx="${f(this.X(T))}" cy="${f(this.Y(L))}" r="${f(r)}" fill="${starRgb(T)}" stroke="#66717d" stroke-width="0.7"/>`;
        else if (life > age / 1.3) { const Tg = 4300 - 600 * (1 - life / age) * 3, Lg = L * 1.6; o += `<circle cx="${f(this.X(Tg))}" cy="${f(this.Y(Lg))}" r="${f(r)}" fill="${starRgb(Tg)}" stroke="#66717d" stroke-width="0.7"/>`; }
        else o += `<circle cx="${f(this.X(T))}" cy="${f(this.Y(L))}" r="${f(r)}" fill="none" ${sp('stroke', 'muted')} stroke-width="1" stroke-dasharray="2 2"/>`;
      }
      const mT = (age / 1e10) ** -0.4;
      if (mT < MASSES[MASSES.length - 1] && mT > MASSES[0]) { const T = 5772 * mT ** 0.55; o += k.ray(this.X(T), 28, this.X(T), 280, 'key', { head: 'none', width: 1.6 }) + k.label(this.X(T) + 6, 46, 'turnoff', { color: 'key' }); }
      o += legend(k, 470, 16, [['ring:muted', 'stars that have left the main sequence']]).replace('stroke-width="2"', 'stroke-width="1" stroke-dasharray="2 2"');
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

// ------------------------------------------------------------ cand-sampling: how often to read a variable star
W['cand-sampling'] = {
  title: 'Reading a variable star: how often is often enough?', w: 760, h: 310,
  state: { P: 2.6, dt: 24, fold: false },
  sliders: [
    { key: 'P', label: 'Period (made-up star)', min: 0.3, max: 8, step: 0.05, fmt: (v) => `${f(v, 2)} days` },
    { key: 'dt', label: 'Time between readings', min: 0.5, max: 48, step: 0.5, fmt: (v) => v < 24 ? `${f(v, 1)} hours` : `${f(v / 24, v % 24 ? 2 : 0)} day${v === 24 ? '' : 's'}` },
  ],
  buttons: [['Fold on the period', (s) => { s.fold = !s.fold; }, 'fold']],
  T: 20,
  render(s) {
    const k = kk(s), span = s.fold ? 2 : this.T;
    const ch = chart(k, { x0: 60, x1: 740, y0: 250, y1: 34, x: [0, span], y: [-0.08, 1.08], xt: s.fold ? [0, 0.5, 1, 1.5, 2] : [0, 5, 10, 15, 20], grid: true,
      xtitle: s.fold ? 'phase: cycles since a maximum (two cycles shown)' : 'days', xtt: 740, ytitle: 'brighter ↑', ytx: 46 });
    let o = ch.s;
    // the true curve, faint
    const n = s.fold ? 400 : 2400, tr = [];
    for (let i = 0; i <= n; i++) { const u = span * i / n; tr.push([ch.X(u), ch.Y(candCeph(s.fold ? u : u / s.P))]); }
    o += `<path d="${poly(tr)}" fill="none" ${sp('stroke', 'muted')} stroke-width="1.2" stroke-opacity="0.55"/>`;
    // the readings
    const pts = [];
    for (let t = 0; t <= this.T + 1e-9; t += s.dt / 24) pts.push([t, candCeph(t / s.P)]);
    const dot = (x, y, op = 1) => `<circle cx="${f(x)}" cy="${f(y)}" r="3.4" ${sp('fill', 'b')}${op < 1 ? ` fill-opacity="${op}"` : ''}/>`;
    if (!s.fold) {
      o += `<path d="${poly(pts.map(([t, b]) => [ch.X(t), ch.Y(b)]))}" fill="none" ${sp('stroke', 'b')} stroke-width="1.6" stroke-linejoin="round"/>`;
      o += pts.map(([t, b]) => dot(ch.X(t), ch.Y(b))).join('');
    } else {
      for (const [t, b] of pts) { const ph = ((t / s.P) % 1 + 1) % 1; o += dot(ch.X(ph), ch.Y(b)) + dot(ch.X(ph + 1), ch.Y(b), 0.5); }
    }
    o += legend(k, 330, 20, s.fold ? [['dot:b', 'each reading, placed by where in its cycle it was taken']] : [['line:muted', 'what the star does'], ['dot:b', 'your readings, joined up']]);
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
    const k = kk(s), ya = 226, x = this.X(s.lg), r = Math.pow(10, s.lg - 1);
    // the two stars in the sky: the same star at 10 pc and at your distance (brightness drawn as size and glow)
    const shine = (cx, cy, q) => k.star(cx, cy, clamp(12 * Math.sqrt(q), 0.9, 12), { temp: 6200, glow: 2.2 });
    let o = skybox(k, 80, 14, 250, 124, 'the star at 10 pc') + skybox(k, 450, 14, 250, 124, 'the same star at your distance');
    o += shine(205, 66, 1) + shine(575, 66, 1 / (r * r));
    // the distance axis (log) and the magnitude difference under it
    o += k.ray(this.x0, ya, this.x1, ya, 'line', { head: 'none' }) + k.ray(this.x0, ya, x, ya, 'key', { head: 'none', width: 3.5 });
    for (let j = 1; j <= 5; j++) {
      const X = this.X(j), lab = ['10 pc', '100 pc', '1,000 pc', '10,000 pc', '100,000 pc'][j - 1];
      o += k.ray(X, ya - 6, X, ya + 6, 'line', { head: 'none' }) + k.label(X, ya - 13, lab, { size: 'sm', anchor: 'middle', halo: false }) + k.label(X, ya + 24, String(5 * (j - 1)), { size: 'sm', anchor: 'middle', halo: false });
    }
    o += k.label(this.x0 - 30, ya - 13, 'distance', { size: 'sm', anchor: 'end', color: 'ink' }) + k.label(this.x0 - 30, ya + 24, '<tspan font-style="italic">m</tspan> − <tspan font-style="italic">M</tspan>', { size: 'sm', anchor: 'end', color: 'ink' });
    o += handle('star', 'the star: left and right arrow keys move it nearer or farther', k.star(x, ya, 6, { temp: 6200, glow: 2 }) + grab(x, ya, 20));
    o += k.note(760, 300, 'each tenfold step in distance is the same length · drag the star');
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
  x0: 70, x1: 740, yt: 34, yb: 270, T0: -20, T1: 60,
  X(t) { return this.x0 + (t - this.T0) / (this.T1 - this.T0) * (this.x1 - this.x0); },
  Y(m) { return this.yt + (m + 0.6) / 4.1 * (this.yb - this.yt); },
  dm15(s) { return snTemplate(15 / s); },
  delta(s) { return 2.0 * (this.dm15(s) - this.dm15(1)); },        // the peak, in magnitudes relative to the standard one (negative: brighter)
  mag(s, t) { const m = snTemplate(t / s.s); return m == null ? null : m + this.delta(s.s); },
  drag(h, p, s) { s.t = clamp(Math.round(this.T0 + (p.x - this.x0) / (this.x1 - this.x0) * (this.T1 - this.T0)), -12, 60); },
  key(h, d, s) { s.t = clamp(s.t + d, -12, 60); },
  curve(fn) { let d = '', on = false; for (let i = 0; i <= 800; i++) { const t = this.T0 + (this.T1 - this.T0) * i / 800, m = fn(t); if (m == null || m > 3.4) { on = false; continue; } d += (on ? 'L' : 'M') + f(this.X(t)) + ',' + f(this.Y(m)); on = true; } return d; },
  render(s) {
    const k = kk(s);
    const ch = chart(k, { x0: this.x0, x1: this.x1, y0: this.yb, y1: this.yt, x: [this.T0, this.T1], y: [0, 1], xt: [-20, -10, 0, 10, 20, 30, 40, 50, 60].map((t) => [t, num(t)]), grid: true,
      xtitle: 'days from the peak', xtt: this.x1, ytitle: 'brighter ↑', ytx: 46 });
    let o = ch.s;
    o += `<path d="${this.curve((t) => snTemplate(t))}" fill="none" ${sp('stroke', 'muted')} stroke-width="1.6" stroke-dasharray="6 4"/>`;
    o += `<path d="${this.curve((t) => this.mag(s, t))}" fill="none" ${sp('stroke', 'a')} stroke-width="2.6" stroke-linejoin="round"/>`;
    const pk = this.mag(s, 0), m15 = this.mag(s, 15);
    o += k.ray(this.X(0), this.Y(pk), this.X(26), this.Y(pk), 'guide') + k.ray(this.X(15), this.Y(m15), this.X(26), this.Y(m15), 'guide');
    o += k.ray(this.X(24), this.Y(pk), this.X(24), this.Y(m15), 'key', { head: 'none' }) + k.label(this.X(25.5), (this.Y(pk) + this.Y(m15)) / 2 + 5, 'fade in 15 days', { size: 'sm', color: 'key' });
    const mt = this.mag(s, s.t), xt = this.X(s.t);
    o += handle('t', 'the cursor: left and right arrow keys move it a day', k.ray(xt, this.yt, xt, this.yb, 'sight') +
      (mt != null ? `<circle cx="${f(xt)}" cy="${f(this.Y(mt))}" r="5" ${sp('fill', 'key')} stroke="#fff" stroke-width="1.5"/>` : '') + `<rect x="${f(xt - 12)}" y="${this.yt}" width="24" height="${this.yb - this.yt}" class="ix-grab"/>`);
    o += legend(k, 380, 20, [['dash:muted', 'a standard one'], ['line:a', 'this one']]);
    o += k.label(this.x1, this.yb - 8, 'made-up model · no real supernova’s magnitudes', { size: 'sm', anchor: 'end' });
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
  title: 'Measure a galaxy’s velocity from its calcium lines', w: 760, h: 310,
  state: { v: 4170, pin: 400, show: false },
  buttons: [['Another galaxy', (s) => { s.v = 600 + Math.round(Math.random() * 84) * 100 + Math.round(Math.random() * 99); s.show = false; }], ['Show the model’s velocity', (s) => { s.show = !s.show; }, 'show']],
  L0: 385, L1: 420, x0: 50, x1: 740, yt: 46, yb: 230, K: 393.37, H: 396.85, C: 3.0e5,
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
    const k = kk(s);
    const ch = chart(k, { x0: this.x0, x1: this.x1, y0: this.yb, y1: this.yt, x: [this.L0, this.L1], y: [0, 1], xt: [385, 390, 395, 400, 405, 410, 415, 420], grid: true, xtitle: 'wavelength (nm)', xtt: this.x1, ytitle: 'brightness', yty: 20 });
    let o = ch.s;
    const sp2 = []; for (let i = 0; i <= 700; i++) { const l = this.L0 + (this.L1 - this.L0) * i / 700; sp2.push([this.X(l), ch.Y(this.flux(l, s))]); }
    o += `<path d="${poly(sp2)}" fill="none" ${sp('stroke', 'ink')} stroke-width="1.5" stroke-linejoin="round"/>`;
    for (const [lab, n] of [[this.K, 'K'], [this.H, 'H']]) o += k.ray(this.X(lab), this.yt - 6, this.X(lab), this.yb, 'sight') + k.label(this.X(lab) + (n === 'K' ? -5 : 5), this.yt - 12, `${n} in the lab`, { size: 'sm', anchor: n === 'K' ? 'end' : 'start' });
    const xp = this.X(s.pin);
    o += handle('pin', 'the pin: left and right arrow keys move it 0.01 nm', k.ray(xp, this.yt, xp, this.yb, 'key', { head: 'none' }) + `<circle cx="${f(xp)}" cy="${this.yt + 4}" r="6" ${sp('fill', 'key')} stroke="#fff" stroke-width="1.5"/>` +
      `<rect x="${f(xp - 12)}" y="${this.yt}" width="24" height="${this.yb - this.yt}" class="ix-grab"/>`);
    o += k.label(this.x1 - 8, this.yb - 9, 'a model spectrum, made-up velocity', { size: 'sm', anchor: 'end' });
    return o;
  },
  readout(s) {
    const dl = s.pin - this.K, v = this.C * dl / this.K;
    let o = `<p>Pin at <b>${f(s.pin, 2)} nm</b>. If it is on the K line: Δλ = ${f(s.pin, 2)} − 393.37 = <b>${num(dl, 2)} nm</b>.</p>` +
      `<p class="ix-eq"><i>v</i> = <i>c</i> × ${frac('Δλ', 'λ<sub>lab</sub>')} = 3.00 × 10<sup>5</sup> km/s × ${frac(num(dl, 2) + ' nm', '393.37 nm')} = <b>${num(Math.round(v))} km/s</b></p>` +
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
    const k = kk(s);
    let o = skybox(k, 0, 0, 760, 360) + starfield(0, 0, 760, 360, 40, 13);
    this.G.forEach((g, i) => {
      if (i === s.home) return;
      const [x0, y0] = this.start(s, i), [x, y] = this.pos(s, i);
      if (s.a > 1.005) o += arrowC(x0, y0, x, y, '#f0c060', 1.8);
    });
    this.G.forEach((g, i) => {
      const [x, y] = this.pos(s, i), me = i === s.home;
      o += handle('g' + i, `galaxy ${this.names[i]}: click to watch from here`, k.galaxy(x, y, me ? 13 : 10, { rot: (i * 47) % 180, ratio: 0.35 + (i % 4) * 0.12 }) +
        (me ? `<circle cx="${f(x)}" cy="${f(y)}" r="17" fill="none" stroke="#ec8a45" stroke-width="2"/>` : '') + grab(x, y, 16)) +
        k.label(x + 12, y - 9, this.names[i], { size: me ? 'md' : 'sm', color: me ? '#ffc58a' : 'onsky', halo: 'dark' });
    });
    o += k.label(12, 24, `watching from galaxy ${this.names[s.home]} (click another galaxy to move there)`, { size: 'sm', color: '#e4ebf3', halo: false });
    o += k.label(748, 350, 'gold arrows: how far each galaxy has moved · made-up positions · not to scale', { size: 'sm', anchor: 'end', color: 'onsky', halo: false });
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

// ================================================= GROUP F: the students' own numbers in, one reading out (2026-12-22)
// Seth's rule: no trigonometry and no logarithms are assumed. Where a lab's arithmetic needs one, the guide shows one of these: the
// student sets the measured number (slider, −/+ or typed) and reads or matches the result on a picture drawn to scale.
{
  const line = (x1, y1, x2, y2, c = 'var(--ink)', w = 1.6, extra = '') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const txt = (x, y, t, o = {}) => `<text x="${f(x)}" y="${f(y)}" font-size="${o.size || 14}" font-weight="${o.bold ? 600 : 400}" text-anchor="${o.anchor || 'start'}" fill="${o.color || 'var(--ink)'}">${t}</text>`;
  const A = 'var(--ix-a)', B = 'var(--ix-b)', MU = 'var(--muted)';
  /** 1234567 -> "1.23 million"; small numbers with n figures. */
  const words = (x, n = 3) => { const a = Math.abs(x); for (const [k, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (a >= k * 0.9995) return Number((x / k).toPrecision(n)) + ' ' + w; return a >= 1000 ? Math.round(+x.toPrecision(n)).toLocaleString('en-US') : a < 1e-4 && a > 0 ? '1/' + words(1 / x, n) : String(Number(x.toPrecision(n))); };
  const arcPath = (cx, cy, r, a0, a1) => { const p = at(cx, cy, r, a0), q = at(cx, cy, r, a1); return `M${f(p[0])},${f(p[1])}A${r},${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 0 : 1} ${f(q[0])},${f(q[1])}`; };

  // ---- the half Moon: the angle in, how many times farther out
  W['t-half'] = {
    title: 'How many times farther the Sun is than the Moon, for the angle you measured', w: 760, h: 250,
    state: { t: 87 },
    sliders: [{ key: 't', label: 'Your angle between the Moon and the Sun (degrees)', min: 85, max: 90, step: 0.01, lo: 0, hi: 180, typed: true, fmt: (v) => String(+v.toFixed(3)) }],
    render(s) {
      const X = (t) => 70 + (t - 85) / 5 * 640, Y = (r) => 205 - Math.min(r, 1000) / 1000 * 170;
      let o = line(70, 205, 710, 205, MU, 1) + line(70, 35, 70, 205, MU, 1);
      for (let t = 85; t <= 90; t++) o += line(X(t), 205, X(t), 210, MU, 1) + txt(X(t), 226, t + '°', { anchor: 'middle', size: 13, color: MU });
      for (const r of [0, 200, 400, 600, 800, 1000]) o += line(66, Y(r), 710, Y(r), 'var(--rule)', 1) + txt(62, Y(r) + 4, r, { anchor: 'end', size: 12, color: MU });
      let d = ''; for (let t = 85; t < 89.945; t += 0.02) d += (d ? 'L' : 'M') + f(X(t)) + ',' + f(Y(1 / Math.cos(t * D2R)));
      o += `<path d="${d}" fill="none" stroke="${A}" stroke-width="2.4"/>` + txt(70, 22, 'how many times farther than the Moon', { size: 13, color: MU }) + txt(710, 244, 'angle between the half Moon and the Sun', { anchor: 'end', size: 13, color: MU });
      if (s.t >= 85 && s.t < 90) { const r = 1 / Math.cos(s.t * D2R), y = Y(r); o += line(X(s.t), 205, X(s.t), y, B, 1.4, 'stroke-dasharray="4 4"') + line(70, y, X(s.t), y, B, 1.4, 'stroke-dasharray="4 4"') + `<circle cx="${f(X(s.t))}" cy="${f(y)}" r="6" fill="${B}"/>`; }
      return o;
    },
    readout(s) {
      if (s.t >= 90) return '<p><b>No distance.</b> At a half Moon the angle is always a little less than 90°. An angle of 90° or more means a click was off, or the clock is not at the half Moon. Measure again.</p>';
      const r = (t) => (t < 90 ? words(1 / Math.cos(t * D2R), 3) : 'no limit'), v = s.t;
      return `<p>At <b>${+v.toFixed(3)}°</b> the Sun is <b>${r(v)} times</b> farther than the Moon.</p><p>With the angle 0.02° smaller: ${r(v - 0.02)} times. With it 0.02° larger: ${v + 0.02 < 90 ? r(v + 0.02) + ' times' : 'past 90°, no answer at all'}.</p>`;
    },
  };

  // ---- a stick (or a pinhole) and its shadow: the Sun's height in degrees, on a drawing to scale with a protractor
  W['t-stick'] = {
    title: 'The Sun’s height from a stick and its shadow, drawn to scale', w: 760, h: 330,
    init: (d) => ({ h: +d.h || 40, r: +d.r || 60, what: d.what || 'stick' }),
    state: {},
    sliders: [{ key: 'h', label: 'Height: the top of the stick, or the pinhole, above the board (cm)', min: 1, max: 200, step: 0.1, lo: 0.1, hi: 5000, typed: true },
      { key: 'r', label: 'Distance: from the foot straight below it to the end of the shadow, or to the spot (cm)', min: 0, max: 300, step: 0.1, lo: 0, hi: 20000, typed: true }],
    render(s) {
      const k = Math.min(230 / s.h, 560 / Math.max(s.r, 1e-6)), H = s.h * k, R = s.r * k, x0 = 90, y0 = 282, a = Math.atan2(s.h, s.r) * R2D, X = x0 + R, rr = 54;
      let o = line(40, y0, 730, y0, 'var(--ink)', 2) + line(x0, y0, x0, y0 - H, 'var(--ink)', 4) + line(x0, y0, X, y0, MU, 6, 'opacity="0.45"') + line(X, y0, x0, y0 - H, B, 2);
      const up = at(x0, y0 - H, 60, 180 - a); o += line(x0, y0 - H, up[0], up[1], B, 2, 'stroke-dasharray="5 4"') + txt(up[0] + 4, Math.max(14, up[1] - 4), 'to the Sun', { size: 13, color: B, anchor: 'start' });
      for (let q = 0; q <= 90; q += 10) { const u = at(X, y0, rr + 14, 180 - q), v = at(X, y0, rr + 20, 180 - q); if (X - rr > x0 + 6) o += line(...u, ...v, MU, 1); }
      o += `<path d="${arcPath(X, y0, Math.min(rr, Math.max(24, R * 0.6)), 180 - a, 180)}" fill="none" stroke="${A}" stroke-width="2.4"/>`;
      o += txt(X + 12, y0 - 14, `${f(a, 1)}°`, { bold: true, size: 17, color: A }) + txt(x0 - 10, y0 - H / 2, `${s.h} cm`, { anchor: 'end', size: 13 }) + txt(x0 + R / 2, y0 + 20, `${s.r} cm`, { anchor: 'middle', size: 13 });
      return o;
    },
    readout: (s) => `<p>The Sun’s height above the horizon: <b>${f(Math.atan2(s.h, s.r) * R2D, 1)}°</b>. (From straight overhead it is ${f(90 - Math.atan2(s.h, s.r) * R2D, 1)}°.)</p><p>Read both lengths again: how much does the angle change if one is off by half a centimeter? That is your uncertainty.</p>`,
  };

  // ---- a spot on the Sun's disk: how far round the ball it is
  W['t-spot'] = {
    title: 'How far round the Sun a spot is, from its place on the disk', w: 760, h: 300,
    state: { x: 20, w: 50 },
    sliders: [{ key: 'x', label: 'x: from the middle of the disk to the spot (mm)', min: 0, max: 100, step: 0.1, lo: 0, hi: 1000, typed: true }, { key: 'w', label: 'w: from the middle to the edge of the disk along the same line (mm)', min: 5, max: 100, step: 0.1, lo: 1, hi: 1000, typed: true }],
    render(s) {
      const q = Math.min(1, s.x / s.w), a = Math.asin(q) * R2D, R = 118, cx = 190, cy = 160, X = 550, dx = R * q, p = [cx + dx, cy + R * Math.cos(a * D2R)];
      let o = `<circle cx="${X}" cy="${cy}" r="${R}" fill="#f6cf6a" stroke="#a87c1c"/>` + line(X, cy - R, X, cy + R, '#a87c1c', 1, 'stroke-dasharray="4 4"') + `<circle cx="${f(X + dx)}" cy="${cy}" r="5" fill="#3b2412"/>` + line(X, cy + 12, X + dx, cy + 12, B, 2) + txt(X + dx / 2, cy + 30, 'x', { anchor: 'middle', color: '#7a3c0c', bold: true }) + txt(X, 24, 'the disk, as you see it', { anchor: 'middle', size: 13, color: MU });
      o += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#f6cf6a" stroke="#a87c1c"/>` + line(cx, cy, cx, cy + R, '#7a3c0c', 1.6, 'stroke-dasharray="4 4"') + line(cx, cy, p[0], p[1], '#7a3c0c', 2) + `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="5" fill="#3b2412"/>` + `<path d="${arcPath(cx, cy, 40, 270, 270 + a)}" fill="none" stroke="${A}" stroke-width="2.6"/>` + txt(cx - 8, cy + 26, `${f(a, 1)}°`, { anchor: 'end', bold: true, size: 17, color: '#1c4a80' }) + txt(cx, 24, 'the same Sun, from above its pole', { anchor: 'middle', size: 13, color: MU }) + txt(cx, cy + R + 18, '↓ toward us', { anchor: 'middle', size: 12, color: MU });
      return o;
    },
    readout: (s) => (s.x > s.w ? '<p><b>x is larger than w:</b> the spot would be off the disk. Measure both along the same line.</p>' : `<p>The spot is <b>${f(Math.asin(s.x / s.w) * R2D, 1)}°</b> round the Sun from the line that faces us.</p>`),
  };

  // ---- greatest elongation: draw the sight line at the measured angle, then drag the orbit until it just touches
  W['t-orbit'] = {
    title: 'The orbit that a sight line at your angle just touches', w: 760, h: 380,
    state: { e: 30, r: 0.3 },
    sliders: [{ key: 'e', label: 'The greatest angle you measured from the Sun (degrees)', min: 5, max: 60, step: 0.1, lo: 1, hi: 89, typed: true, fmt: (v) => f(v, 1) }, { key: 'r', label: 'Radius of the planet’s orbit (Earth’s orbit = 1)', min: 0.05, max: 1, step: 0.005, typed: true, fmt: (v) => f(v, 3) }],
    render(s) {
      const cx = 520, cy = 190, U = 330, E = [cx - U, cy], L = 720, q = [E[0] + L * Math.cos(s.e * D2R), E[1] - L * Math.sin(s.e * D2R)], gap = Math.sin(s.e * D2R) - s.r, ok = Math.abs(gap) < 0.0035;
      let o = `<path d="${arcPath(cx, cy, U, 150, 210)}" fill="none" stroke="${MU}" stroke-width="1.4"/>` + line(...E, cx, cy, MU, 1.4) + `<circle cx="${cx}" cy="${cy}" r="${f(s.r * U)}" fill="none" stroke="${A}" stroke-width="2.2"/>` + line(...E, ...q, B, 2);
      o += `<path d="${arcPath(...E, 62, 0, s.e)}" fill="none" stroke="${B}" stroke-width="2"/>` + txt(...at(...E, 82, s.e / 2 - 4), `${f(s.e, 1)}°`, { bold: true, color: B });
      o += `<circle cx="${cx}" cy="${cy}" r="10" fill="#f0b429"/>` + txt(cx + 14, cy + 18, 'Sun') + `<circle cx="${E[0]}" cy="${E[1]}" r="7" fill="#3b7dd8"/>` + txt(E[0] - 4, E[1] + 26, 'Earth', { anchor: 'middle' }) + txt((E[0] + cx) / 2, cy + 20, '1 au', { anchor: 'middle', size: 13, color: MU });
      if (ok) { const p = at(cx, cy, s.r * U, 90 + s.e); o += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="6" fill="${A}"/>` + line(cx, cy, ...p, A, 1.4, 'stroke-dasharray="4 4"'); }
      return o + txt(752, 372, 'from above, to scale', { anchor: 'end', size: 12, color: MU });
    },
    readout(s) {
      const gap = Math.sin(s.e * D2R) - s.r;
      return Math.abs(gap) < 0.0035 ? `<p class="ix-good">The line just touches the orbit. Radius: <b>${f(s.r, 3)} au</b>.</p><p>Move the angle by your uncertainty and match again: how much does the radius change?</p>` : gap > 0 ? '<p>The line passes <b>outside</b> the orbit: at its greatest angle the planet would not reach the line. Make the orbit larger.</p>' : '<p>The line <b>cuts across</b> the orbit: the planet could get farther from the Sun than your angle. Make the orbit smaller.</p>';
    },
  };

  // ---- Kepler's triangle with the student's three angles; a circle to drag through the crossing
  W['t-mars'] = {
    title: 'Your three angles, drawn to scale', w: 760, h: 520,
    state: { g: 50, a: 80, b: 150, ea: true, eb: true, r: 1.2 },
    sliders: [{ key: 'a', label: 'Angle 1: Sun to Mars on date 1 (degrees)', min: 0, max: 180, step: 0.1, typed: true, fmt: (v) => f(v, 1) },
      { key: 'g', label: 'Angle 2: how far short of two laps the Earth is (degrees)', min: 0, max: 120, step: 0.1, typed: true, fmt: (v) => f(v, 1) },
      { key: 'b', label: 'Angle 3: Sun to Mars one Mars year later (degrees)', min: 0, max: 180, step: 0.1, typed: true, fmt: (v) => f(v, 1) }, { key: 'r', label: 'Radius of the blue circle round the Sun (au): put it through the crossing', min: 0.5, max: 3, step: 0.01, typed: true, fmt: (v) => f(v, 2) }],
    toggles: [{ key: 'ea', label: 'Date 1: Mars is east (left) of the Sun. No tick: west (right).' }, { key: 'eb', label: 'One Mars year later: Mars is east (left) of the Sun. No tick: west (right).' }],
    render(s) {
      const cx = 380, cy = 262, U = 100, e2 = 250, e1 = e2 + s.g, P1 = at(cx, cy, U, e1), P2 = at(cx, cy, U, e2);
      const ray = (P, dir, el, east, c) => { const a = dir + 180 + (east ? el : -el), q = at(...P, 900, a); return line(...P, ...q, c, 2); };
      let o = `<circle cx="${cx}" cy="${cy}" r="${U}" fill="none" stroke="${MU}" stroke-width="1.3"/>` + `<circle cx="${cx}" cy="${cy}" r="${f(s.r * U)}" fill="none" stroke="${A}" stroke-width="1.8" stroke-dasharray="6 5"/>`;
      o += line(cx, cy, ...P1, MU, 1.2) + line(cx, cy, ...P2, MU, 1.2) + `<path d="${arcPath(cx, cy, 34, e2, e1)}" fill="none" stroke="${MU}" stroke-width="2"/>`;
      o += ray(P1, e1, s.a, s.ea, B) + ray(P2, e2, s.b, s.eb, 'var(--accent)');
      o += `<circle cx="${cx}" cy="${cy}" r="10" fill="#f0b429"/>` + txt(cx + 13, cy - 8, 'Sun', { size: 13 });
      for (const [P, n, a] of [[P1, 'Earth, date 1', e1], [P2, 'Earth, one Mars year later', e2]]) { const q = at(cx, cy, U + 16, a); o += `<circle cx="${f(P[0])}" cy="${f(P[1])}" r="7" fill="#3b7dd8"/>` + txt(q[0], q[1] + 10, n, { size: 13, anchor: Math.cos(a * D2R) < 0 ? 'end' : 'start' }); }
      return o + txt(752, 512, 'from above the Earth’s North Pole, to scale · the gray circle is the Earth’s orbit, 1 au', { anchor: 'end', size: 12, color: MU });
    },
    readout(s) {
      const ray = (g, el, east) => { const P = at(0, 0, 1, g), q = at(0, 0, 1, g + 180 + (east ? el : -el)); return [P, q]; }, [P, u] = ray(250 + s.g, s.a, s.ea), [Q, v] = ray(250, s.b, s.eb);
      const D = u[0] * v[1] - u[1] * v[0], dx = Q[0] - P[0], dy = Q[1] - P[1], m = (dx * v[1] - dy * v[0]) / D, n = (dx * u[1] - dy * u[0]) / D;
      if (!(Math.abs(D) > 1e-6 && m > 0 && n > 0)) return '<p><b>These two sight lines never cross.</b> Check which side of the Sun Mars was on, each time (the two boxes), and the three angles.</p>';
      return `<p>The two sight lines cross where Mars is. Set the dashed blue circle so that it runs through the crossing: its radius, <b>${f(s.r, 2)} au</b>, is then Mars’s distance from the Sun.</p><p>Change one angle by half a degree. How far does the crossing move?</p>`;
    },
  };

  // ---- magnitudes without logarithms: a difference in magnitudes is a number of times brighter, and a number of times farther
  const MAGS = [0, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30];
  const magTable = (far) => `<table class="rec"><tr><th>Magnitudes fainter</th>${MAGS.map((m) => `<td>${m}</td>`).join('')}</tr><tr><th>Times ${far ? 'farther' : 'less light'}</th>${MAGS.map((m) => `<td>${words(10 ** (m / (far ? 5 : 2.5)), 3)}</td>`).join('')}</tr></table>`;
  W['t-far'] = {
    title: 'From a difference in magnitudes to a distance', w: 760, h: 120,
    state: { m: 8, M: 3 }, init: (d) => (d.rel ? { rel: true, m: 1, M: 0 } : {}),     // data-rel: a gap between two clusters, no parsecs
    sliders: [{ key: 'm', label: 'How bright it looks: the magnitude you measured, <i>m</i>', relLabel: 'The gap in magnitudes, Δ<i>m</i>', min: -2, max: 30, step: 0.01, typed: true, lo: -30, hi: 40, fmt: (v) => f(v, 2) }, { key: 'M', label: 'How bright it would look from 10 parsecs: its absolute magnitude, <i>M</i>', relHide: true, min: -22, max: 18, step: 0.01, typed: true, lo: -30, hi: 30, fmt: (v) => f(v, 2) }],
    render(s) {
      const d = s.m - s.M, X = (v) => 60 + (clamp(v, -5, 35) + 5) / 40 * 650; let o = line(60, 60, 710, 60, MU, 1.4);
      for (let v = -5; v <= 35; v += 5) o += line(X(v), 55, X(v), 65, MU, 1.2) + txt(X(v), 82, v, { anchor: 'middle', size: 13, color: MU }) + txt(X(v), 46, v < 0 ? '1/' + words(10 ** (-v / 5)) : '×' + words(10 ** (v / 5)), { anchor: 'middle', size: 12, color: A });
      return o + `<circle cx="${f(X(d))}" cy="60" r="7" fill="${B}"/>` + txt(60, 104, s.rel ? 'magnitudes fainter' : 'm − M: magnitudes fainter than from 10 pc', { size: 13, color: MU }) + txt(60, 22, s.rel ? 'times farther: every 5 magnitudes is 10 times farther' : 'times farther than 10 pc: every 5 magnitudes is 10 times farther', { size: 13, color: A });
    },
    readout(s) { const d = s.m - s.M, x = 10 ** (d / 5), pc = 10 * x; if (s.rel) return `<p>The same kind of star, <b>${f(d, 2)}</b> magnitudes fainter, is <b>${words(x)} times</b> as far away.</p>${magTable(true)}`; return `<p><i>m</i> − <i>M</i> = <b>${f(d, 2)}</b> magnitudes, so it is <b>${words(x)} times</b> as far as 10 parsecs: 10 pc × ${words(x)} = <b>${words(pc)} pc</b>, or ${words(pc * 3.2616)} light-years.</p>${magTable(true)}`; },
  };
  W['t-bright'] = {
    title: 'From a difference in magnitudes to a number of times brighter', w: 760, h: 110,
    init: (d) => ({ d: +d.d || 2 }), state: {},
    sliders: [{ key: 'd', label: 'Difference in magnitude', min: 0, max: 20, step: 0.01, typed: true, lo: 0, hi: 60, fmt: (v) => f(v, 2) }],
    render(s) { const X = (v) => 60 + clamp(v, 0, 20) / 20 * 650; let o = line(60, 58, 710, 58, MU, 1.4); for (let v = 0; v <= 20; v += 2.5) o += line(X(v), 53, X(v), 63, MU, 1.2) + txt(X(v), 80, v, { anchor: 'middle', size: 13, color: MU }) + txt(X(v), 44, '×' + words(10 ** (v / 2.5)), { anchor: 'middle', size: 12, color: A }); return o + `<circle cx="${f(X(s.d))}" cy="58" r="7" fill="${B}"/>` + txt(60, 100, 'magnitudes', { size: 13, color: MU }) + txt(60, 20, 'times brighter: every 2.5 magnitudes is 10 times the light', { size: 13, color: A }); },
    readout: (s) => `<p>A difference of <b>${f(s.d, 2)}</b> magnitudes is <b>${words(10 ** (s.d / 2.5))} times</b> the light. The star with the <b>smaller</b> magnitude is the brighter one.</p>${magTable(false)}`,
  };
  // counts -> magnitude, with the comparison star's magnitude: the bar is matched by the difference slider's own reading
  W['t-counts'] = {
    title: 'From counts to a magnitude, with a comparison star', w: 760, h: 110,
    state: { n: 50, c: 100, m: 5 },
    sliders: [{ key: 'n', label: 'Your star’s counts', min: 0, max: 200, step: 0.1, lo: 1e-6, hi: 1e15, typed: true }, { key: 'c', label: 'The comparison star’s counts (same unit)', min: 1, max: 200, step: 0.1, lo: 1e-6, hi: 1e15, typed: true }, { key: 'm', label: 'The comparison star’s magnitude, from its panel', min: -2, max: 20, step: 0.01, lo: -5, hi: 30, typed: true, fmt: (v) => f(v, 2) }],
    render(s) { const r = s.n / s.c, w = 620; const a = r >= 1 ? w : w * r, b = r >= 1 ? w / r : w; return `<rect x="110" y="20" width="${f(Math.max(1, a))}" height="24" rx="3" fill="${B}"/><rect x="110" y="62" width="${f(Math.max(1, b))}" height="24" rx="3" fill="${A}"/>` + txt(100, 37, 'your star', { anchor: 'end', size: 13 }) + txt(100, 79, 'comparison', { anchor: 'end', size: 13 }); },
    readout(s) { const r = s.n / s.c; if (!(r > 0)) return '<p>Type both counts.</p>'; const d = -2.5 * Math.log10(r); return `<p>Your star gives <b>${words(r, 4)} times</b> the comparison star’s light. That is <b>${f(Math.abs(d), 2)} magnitudes ${d >= 0 ? 'fainter' : 'brighter'}</b>, so its magnitude is ${f(s.m, 2)} ${d >= 0 ? '+' : '−'} ${f(Math.abs(d), 2)} = <b>${f(s.m + d, 2)}</b>.</p>`; },
  };
  // the period-luminosity relation of the Cepheids as a graph to read (Benedict et al. 2007: M = -2.43 (log P - 1) - 4.05)
  W['t-period'] = {
    title: 'The longer a Cepheid’s period, the more light it gives', w: 760, h: 330,
    state: { p: 3 },
    sliders: [{ key: 'p', label: 'Period of your Cepheid (days)', min: 1, max: 60, step: 0.01, typed: true, lo: 1, hi: 100, fmt: (v) => f(v, 2) }],
    Mv: (p) => -2.43 * (Math.log10(p) - 1) - 4.05,
    render(s) {
      const X = (p) => 80 + Math.log10(p) / 2 * 630, Y = (M) => 280 + (M + 1) * 48; let o = line(80, 280, 710, 280, MU, 1.2) + line(80, 30, 80, 280, MU, 1.2);
      for (const p of [1, 2, 3, 5, 10, 20, 30, 50, 100]) o += line(X(p), 30, X(p), 285, 'var(--rule)', 1) + txt(X(p), 300, p, { anchor: 'middle', size: 13, color: MU });
      for (let M = -1; M >= -6; M--) o += line(76, Y(M), 710, Y(M), 'var(--rule)', 1) + txt(70, Y(M) + 4, '−' + -M, { anchor: 'end', size: 13, color: MU });
      const M = this.Mv(s.p); o += line(X(1), Y(this.Mv(1)), X(100), Y(this.Mv(100)), A, 2.6) + line(X(s.p), 280, X(s.p), Y(M), B, 1.5, 'stroke-dasharray="4 4"') + line(80, Y(M), X(s.p), Y(M), B, 1.5, 'stroke-dasharray="4 4"') + `<circle cx="${f(X(s.p))}" cy="${f(Y(M))}" r="6" fill="${B}"/>`;
      return o + txt(395, 322, 'period (days)', { anchor: 'middle', size: 13, color: MU }) + txt(80, 20, 'absolute magnitude (up: more light)', { size: 13, color: MU });
    },
    readout(s) { const M = this.Mv(s.p); return `<p>A Cepheid with a period of <b>${f(s.p, 2)} days</b> has an absolute magnitude of about <b>${f(M, 2).replace('-', '−')}</b>: it gives off about ${words(10 ** ((4.83 - M) / 2.5), 2)} times the light of the Sun.</p>`; },
  };
}
// ================================================= end GROUP F


for (const fig of document.querySelectorAll('figure.ix[data-ix]')) mount(fig);

// A link to something inside a closed fold (the Bridges link straight to a "Try it" figure, #try-…) opens the fold and goes there.
const toFold = () => {
  let t = null; try { t = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { /* not an id */ }
  const d = t && t.closest('details'); if (!d) return;
  for (let x = d; x; x = x.parentElement && x.parentElement.closest('details')) x.open = true;
  requestAnimationFrame(() => d.scrollIntoView({ block: 'start' }));
};
toFold(); addEventListener('hashchange', toFold);

// The book (guide/book/book.js) adds its own widgets to these and mounts them.
export { W, mount, NS, D2R, R2D, f, clamp, frac, handle, kk, at, dirTo, skybox, starfield, grab, npTag, poly, legend, chart };
