// observe/measure.js: measure a frame yourself. Two boxes on the picture, one on the object and one on the background: the mean and the standard
// deviation of the camera's numbers in each (imaging/stack.js boxStats; the numbers, not the stretched picture), and a plot that fills with the points the
// student chooses to add. The boxes stay where they are when another frame is shown, so the same patch can be measured again and again.
// It is a tool: it draws no curve and says nothing about what the points ought to do.
import { boxStats, signalToNoise } from '../imaging/stack.js';
import { el, toast } from '../xui.js';

const KINDS = [['object', 'Object', '#ffd58a'], ['background', 'Background', '#8fd0ff']], CH = ['red', 'green', 'blue'];
const XS = { exposure: 'Exposure time (s)', frames: 'Number of frames', total: 'Exposure in all (s)' }, YS = { signal: 'Signal (ADU)', noise: 'Noise (ADU)', snr: 'Signal / noise' };
const num = (v) => (!Number.isFinite(v) ? '–' : Math.abs(v) >= 1000 ? v.toFixed(0) : Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(2));

/** view: { frame() -> { w, h, data, f32, bayer }, meta(), redraw() }. */
export function createMeasure(view) {
  const left = el('div', 'obm-left', `
    <div class="obm-row obm-top"><label class="obm-ch" id="obmChL">Color <select class="field" id="obmCh">${CH.map((c, k) => `<option value="${k}">${c}</option>`).join('')}</select></label><span class="obi-hint" id="obmHint"></span></div>
    <table class="obm-t"><thead><tr><th></th><th>Mean</th><th title="Standard deviation: how much the pixels differ from one another">St. dev.</th><th>Pixels</th></tr></thead><tbody>
      ${KINDS.map(([k, t, c]) => `<tr data-k="${k}"><td><button type="button" class="btn quiet ob-small obm-draw" data-draw="${k}" title="Drag out a box on the picture"><i style="border-color:${c}"></i>${t} box</button></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table>
    <div class="obm-sum" id="obmSum"></div>`);
  const right = el('div', 'obm-right', `
    <div class="obm-plot"><canvas id="obmPlot" role="img" aria-label="Your measurements"></canvas></div>
    <div class="obm-row"><select class="field" id="obmY" aria-label="Up the plot">${Object.entries(YS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><span class="obi-hint">against</span><select class="field" id="obmX" aria-label="Along the plot">${Object.entries(XS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><label class="obi-chk"><input type="checkbox" id="obmLog"> Log axes</label></div>
    <div class="obm-row"><button type="button" class="btn ob-small" id="obmAdd">Add this point</button><button type="button" class="btn quiet ob-small" id="obmUndo">Remove last</button><button type="button" class="btn quiet ob-small" id="obmClear">Clear</button><button type="button" class="btn quiet ob-small" id="obmCopy" title="Copy the points as a table for a spreadsheet">Copy table</button></div>`);
  const $ = (id) => left.querySelector('#' + id) || right.querySelector('#' + id);
  const boxes = { object: null, background: null }, points = []; let drawing = null, next = false, ch = 1, now = null, on = false;
  $('obmCh').value = '1'; $('obmY').value = 'snr';

  function measure() {
    const F = view.frame(); now = null; if (!F || !on) return;
    const d = F.f32 || F.data, out = {};
    for (const [k] of KINDS) { const b = boxes[k], s = b && b.x < F.w && b.y < F.h ? boxStats(d, F.w, F.h, b, F.bayer)[F.bayer ? ch : 0] : null; out[k] = s && s.n > 1 ? s : null; }
    now = { ...out, ...(out.object && out.background ? signalToNoise(out.object, out.background) : { signal: NaN, noise: out.background ? out.background.sd : NaN, snr: NaN }) };
  }
  function show() {
    const F = view.frame(); if (!F) return; measure();
    $('obmChL').hidden = !F.bayer;
    for (const [k] of KINDS) {
      const tds = left.querySelectorAll(`tr[data-k=${k}] td`), s = now && now[k]; tds[1].textContent = s ? num(s.mean) : ''; tds[2].textContent = s ? num(s.sd) : ''; tds[3].textContent = s ? s.n.toLocaleString('en-US') : '';
      left.querySelector(`[data-draw=${k}]`).classList.toggle('on', drawing === k);
    }
    $('obmHint').textContent = drawing ? `Drag out a box on the picture: ${drawing === 'object' ? 'on the object' : 'on empty sky, or on any even patch'}.` : !boxes.object && !boxes.background ? 'Press a button, then drag out its box on the picture.' : 'The boxes stay put when you show another frame.';
    $('obmSum').innerHTML = now && (now.object || now.background) ? `<span title="Mean of the object's box less the mean of the background's">Signal <b>${num(now.signal)}</b></span><span title="Standard deviation in the background's box">Noise <b>${num(now.noise)}</b></span><span>Signal / noise <b>${num(now.snr)}</b></span><span class="obi-hint">per pixel, in ADU</span>` : '';
    $('obmAdd').disabled = !now || !Number.isFinite(now.noise); $('obmUndo').disabled = $('obmClear').disabled = $('obmCopy').disabled = !points.length;
    plot();
  }
  function plot() {
    const cv = $('obmPlot'), r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = window.devicePixelRatio || 1, W = r.width, H = r.height, g = cv.getContext('2d'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H); const L = 46, B = 18, T = 8, R = 10, xk = $('obmX').value, yk = $('obmY').value, log = $('obmLog').checked;
    const pts = points.filter((p) => Number.isFinite(p[xk]) && Number.isFinite(p[yk]) && (!log || (p[xk] > 0 && p[yk] > 0)));
    g.font = '10.5px system-ui, sans-serif'; g.fillStyle = '#93a1b3'; g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 1;
    if (!pts.length) { g.textAlign = 'center'; g.fillText(points.length ? 'No point has these numbers.' : 'Your points will appear here.', W / 2, H / 2); return; }
    const axis = (v, a, b) => {                                    // [low, high, ticks, place(v) 0 to 1]
      let lo = Math.min(...v), hi = Math.max(...v);
      if (log) { const l0 = Math.log10(lo) - 0.12, l1 = Math.log10(hi) + 0.12, mid = (l0 + l1) / 2, half = Math.max(0.35, (l1 - l0) / 2), t = []; for (let e = Math.floor(mid - half); e <= mid + half; e++) for (const m of [1, 2, 5]) { const q = m * 10 ** e, z = Math.log10(q); if (z >= mid - half && z <= mid + half) t.push(q); } const s = t.length > 7 ? t.filter((q) => Math.abs(Math.log10(q) - Math.round(Math.log10(q))) < 1e-9) : t; return [s, (q) => (Math.log10(q) - mid + half) / (2 * half)]; }
      lo = Math.min(0, lo); hi = hi > lo ? hi : lo + 1; const raw = (hi - lo) / (b < 200 ? 4 : 6), p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 5, 10].map((m) => m * p).find((q) => q >= raw), t = []; hi += 0.06 * (hi - lo); for (let q = Math.ceil(lo / st) * st; q <= hi + 1e-9; q += st) t.push(q); return [t, (q) => (q - lo) / (hi - lo)];
    };
    const [tx, fx] = axis(pts.map((p) => p[xk]), 0, W), [ty, fy] = axis(pts.map((p) => p[yk]), 0, H), X = (v) => L + fx(v) * (W - L - R), Y = (v) => H - B - fy(v) * (H - B - T), lab = (v) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-US') : String(+v.toPrecision(3)));
    g.beginPath(); for (const t of tx) { const x = Math.round(X(t)) + 0.5; g.moveTo(x, T); g.lineTo(x, H - B); } for (const t of ty) { const y = Math.round(Y(t)) + 0.5; g.moveTo(L, y); g.lineTo(W - R, y); } g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'top'; let last = -99; for (const t of tx) { const x = X(t), w = g.measureText(lab(t)).width; if (x - w / 2 < last + 4) continue; g.fillText(lab(t), x, H - B + 4); last = x + w / 2; }
    g.textAlign = 'right'; g.textBaseline = 'middle'; for (const t of ty) g.fillText(lab(t), L - 5, Y(t));
    for (const p of pts) { g.beginPath(); g.arc(X(p[xk]), Y(p[yk]), 4, 0, 2 * Math.PI); g.fillStyle = p === points[points.length - 1] ? '#ffd58a' : '#e8b86a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b0f16'; g.stroke(); }
  }
  left.addEventListener('click', (e) => { const b = e.target.closest('[data-draw]'); if (!b) return; drawing = drawing === b.dataset.draw && !next ? null : b.dataset.draw; next = false; show(); view.redraw(); });
  $('obmCh').addEventListener('change', (e) => { ch = +e.target.value; show(); });
  for (const id of ['obmX', 'obmY', 'obmLog']) $(id).addEventListener('change', plot);
  $('obmAdd').addEventListener('click', () => { const m = view.meta(), k = m.frames || 1; points.push({ exposure: m.exposure, frames: k, total: +(m.exposure * k).toPrecision(8), signal: now.signal, noise: now.noise, snr: now.snr, what: m.title || `Frame ${m.n}`, color: view.frame().bayer ? CH[ch] : '' }); show(); });
  $('obmUndo').addEventListener('click', () => { points.pop(); show(); }); $('obmClear').addEventListener('click', () => { points.length = 0; show(); });
  $('obmCopy').addEventListener('click', async () => {
    const n = (v) => (Number.isFinite(v) ? +v.toPrecision(6) : ''), t = ['Frame\tExposure (s)\tFrames\tSignal (ADU)\tNoise (ADU)\tSignal/noise\tColor', ...points.map((p) => [p.what, p.exposure, p.frames, n(p.signal), n(p.noise), n(p.snr), p.color].join('\t'))].join('\n');
    try { await navigator.clipboard.writeText(t); toast(`${points.length} point${points.length === 1 ? '' : 's'} copied: paste into a spreadsheet.`); } catch (e) { toast('The browser did not allow copying.', { kind: 'err' }); }
  });
  new ResizeObserver(() => { if (on) plot(); }).observe(right);
  return {
    left, right, show,
    set on(v) { on = v; if (!v) drawing = null; show(); }, get on() { return on; },
    drawing: () => (on ? drawing : null),
    /** A box dragged out, in the frame's pixels. */
    take(b) { if (b.w < 4 || b.h < 4) return; boxes[drawing] = b; drawing = drawing === 'object' && !boxes.background ? 'background' : null; next = !!drawing; show(); view.redraw(); },
    /** The boxes over the picture: [{ x, y, w, h, color, label }]. */
    boxes: () => (on ? KINDS.filter(([k]) => boxes[k]).map(([k, label, color]) => ({ ...boxes[k], color, label })) : []),
    _state: () => ({ boxes, points, now }),
  };
}
