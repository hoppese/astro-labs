// observe/viewer.js: the frame as the camera delivered it. Raw 16-bit numbers, shown LINEAR by default (black 0, white 65535),
// so a first frame looks nearly black, as it does in real camera software. The histogram, the preset stretches and the curve
// drawn by hand are observe/stretchui.js (mathematics: imaging/stretch.js); here are crop, the value of the pixel under the
// pointer, the frame's facts, and downloads as FITS (observe/fits.js) and PNG (what is on screen, stretched).
// The picture is averaged into screen pixels once per view and kept: a change of stretch only looks the kept numbers up in a new
// table, so the picture follows a dragged node; the PNG file is made from every camera pixel when it is asked for.
// A color camera's frame is its raw Bayer mosaic (that is what the FITS file holds), and it opens as that: "Raw (mosaic)", each
// pixel its own number in gray, so zooming in shows the checkerboard of its color filters. "Debayer" makes the color picture
// (observe/color.js, bilinear), the Red / Green / Blue sliders set the white balance ("Balance on the background" sets them from
// the sky), then the stretch is applied. The PNG file is what is on screen; the FITS file stays raw.

import { countValues, statsFromCounts } from '../imaging/stretch.js';
import { createStretchUI } from './stretchui.js';
import { fitsBytes } from './fits.js';
import { el, esc, download } from '../xui.js';
import { bayerChannel } from './model.js';
import { demosaicAt, backgroundGains, balance } from './color.js';

const CHN = ['R', 'G', 'B'];

export function createViewer({ onChange }) {
  const root = el('section', 'ob-image'); root.hidden = true; root.setAttribute('aria-label', 'Camera frame');
  root.innerHTML = `
    <header class="obi-head"><h2 id="obiTitle">Frame</h2><span class="obi-sub" id="obiSub"></span>
      <button type="button" class="btn quiet ob-small" id="obiFit" title="Fit the whole frame">Fit</button>
      <button type="button" class="btn quiet ob-small" id="obiOne" title="One screen pixel per camera pixel">1:1</button>
      <button type="button" class="btn ob-small" id="obiSky" title="Shrink the frame to a small picture, so the sky can be dragged">Back to the sky</button></header>
    <div class="obi-wrap"><canvas class="obi-canvas" id="obiCanvas" aria-label="The camera frame. Scroll to zoom, drag to move."></canvas><div class="obi-read" id="obiRead"></div><div class="obi-crop" id="obiCropBox" hidden></div></div>
    <button type="button" class="obi-open" id="obiOpen" title="Open the frame again"><span id="obiOpenT"></span></button>
    <div class="obi-tools">
      <div class="obi-line">
      <div class="obi-color" id="obiColor" hidden>
        <div class="obi-seg" role="group" aria-label="Raw mosaic or color"><button type="button" class="btn ob-small" id="obiRaw">Raw (mosaic)</button><button type="button" class="btn ob-small" id="obiDebayer">Debayer</button></div>
        <div class="obi-wb" id="obiWb"><label>Red <input type="range" id="obiWbR" min="-2" max="2" step="0.01"><output id="obiWbRV"></output></label>
          <label>Green <input type="range" id="obiWbG" min="-2" max="2" step="0.01"><output id="obiWbGV"></output></label>
          <label>Blue <input type="range" id="obiWbB" min="-2" max="2" step="0.01"><output id="obiWbBV"></output></label>
          <button type="button" class="btn quiet ob-small" id="obiBal">Balance on the background</button></div>
      </div>
      <div class="obi-btns"><button type="button" class="btn quiet ob-small" id="obiCrop">Crop</button><button type="button" class="btn quiet ob-small" id="obiUncrop" hidden>Undo crop</button>
        <button type="button" class="btn quiet ob-small" id="obiFits" title="The camera's raw numbers: no stretch, no color balance">Save FITS</button><button type="button" class="btn quiet ob-small" id="obiPng" title="The picture as it looks now, stretched">Save PNG</button></div>
      </div>
      <div class="obi-facts" id="obiFacts"></div>
    </div>`;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector('#' + id);
  const cv = $('obiCanvas');
  let asked = 0;
  const later = () => { if (!asked) asked = requestAnimationFrame(() => { asked = 0; draw(); }); };          // at most one picture per screen refresh
  const ui = createStretchUI({ onChange: later });
  root.querySelector('.obi-tools').prepend(ui.left, ui.right);
  let F = null, orig = null, meta = null, stats = null, view = { z: 1, cx: 0, cy: 0 }, prev = null, cropMode = false, cropOff = [0, 0];
  // color frames: 'raw' (the mosaic, gray) or 'color' (debayered); white-balance gains as powers of 2 (log2), red, green, blue
  const col = { mode: 'raw', wb: [0, 0, 0] };
  const isColor = () => !!(F && F.bayer && col.mode === 'color');
  const gains = () => col.wb.map((x) => 2 ** x);
  const offset = () => (meta && meta.bias) || 0;

  function setFrame(f, m, off = [0, 0]) {
    F = f; meta = m; cropOff = off;
    measure();
    fit();
  }
  /** Statistics and histogram of what is being stretched: the raw numbers, or the debayered, balanced channels (sampled). */
  function measure() {
    let counts;
    if (!isColor()) { counts = [countValues(F.data)]; stats = statsFromCounts(counts[0]); }
    else {
      const g = gains(), o = offset(), d = F.data, W = F.w, step = Math.max(1, Math.floor(Math.sqrt(F.w * F.h / 4 / 6e5))) * 2;
      counts = [0, 1, 2].map(() => new Uint32Array(65536));
      for (let y = 0; y + 1 < F.h; y += step) for (let x = 0; x + 1 < W; x += step) {
        const s = [0, 0, 0], n = [0, 0, 0];
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = bayerChannel(F.bayer, x + i, y + j); s[c] += d[(y + j) * W + x + i]; n[c]++; }
        for (let c = 0; c < 3; c++) counts[c][Math.round(balance(s[c] / n[c], g[c], o))]++;
      }
      stats = statsFromCounts(counts[0].map((v, k) => v + counts[1][k] + counts[2][k]));
    }
    ui.setData({ counts, stats: counts.map(statsFromCounts) });
  }
  const isMini = () => root.classList.contains('mini');
  function fit() { const r = cv.getBoundingClientRect(); view.z = Math.min(r.width / F.w, r.height / F.h) || 0.1; view.cx = F.w / 2; view.cy = F.h / 2; view.whole = true; prev = null; draw(); }
  // --- the picture: averaged into screen pixels (color: per Bayer channel), then stretched
  function preview(Wc, Hc) {
    const key = [Wc, Hc, view.z, view.cx, view.cy, F, col.mode, col.wb.join()].join();
    if (prev && prev.key === key) return prev;
    const rgb = new Float32Array(Wc * Hc * 3), z = view.z, x0 = view.cx - Wc / 2 / z, y0 = view.cy - Hc / 2 / z, d = F.data, W = F.w, pat = F.bayer;
    const color = isColor(), g = gains(), off = offset(), px = [0, 0, 0];
    for (let j = 0; j < Hc; j++) {
      const ya = y0 + j / z, yb = y0 + (j + 1) / z;
      let ia = Math.floor(ya), ib = Math.max(ia + 1, Math.floor(yb));
      if (ib <= 0 || ia >= F.h) continue;
      for (let i = 0; i < Wc; i++) {
        const xa = x0 + i / z, xb = x0 + (i + 1) / z;
        let ka = Math.floor(xa), kb = Math.max(ka + 1, Math.floor(xb));
        if (kb <= 0 || ka >= W) continue;
        const o = 3 * (j * Wc + i);
        let a0 = Math.max(0, ia), a1 = Math.min(F.h, ib), b0 = Math.max(0, ka), b1 = Math.min(W, kb);
        if (a0 >= a1 || b0 >= b1) continue;
        if (!color) {
          // raw numbers in gray (a mosaic's checkerboard shows when zoomed in); a block bigger than 8 x 8: a sample of it
          const sy = Math.max(1, Math.floor((a1 - a0) / 8)), sx = Math.max(1, Math.floor((b1 - b0) / 8));
          let s = 0, n = 0; for (let y = a0; y < a1; y += sy) for (let x = b0; x < b1; x += sx) { s += d[y * W + x]; n++; }
          rgb[o] = rgb[o + 1] = rgb[o + 2] = s / n;
        } else if (a1 - a0 < 2 && b1 - b0 < 2) {
          // zoomed in: each camera pixel debayered (bilinear)
          demosaicAt(d, W, F.h, pat, b0, a0, px);
          for (let c = 0; c < 3; c++) rgb[o + c] = balance(px[c], g[c], off);
        } else {
          // zoomed out: each channel's mean over the block of whole 2 x 2 cells (what debayering then shrinking gives)
          a0 &= ~1; b0 &= ~1; a1 = Math.min(F.h, Math.max(a0 + 2, a1 + (a1 & 1))); b1 = Math.min(W, Math.max(b0 + 2, b1 + (b1 & 1)));
          const sy = Math.max(1, Math.floor((a1 - a0) / 8)) * 2, sx = Math.max(1, Math.floor((b1 - b0) / 8)) * 2;
          const s = [0, 0, 0], n = [0, 0, 0];
          for (let y = a0; y < a1; y += sy) for (let x = b0; x < b1; x += sx) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
            if (y + a >= F.h || x + b >= W) continue; const c = bayerChannel(pat, x + b, y + a); s[c] += d[(y + a) * W + x + b]; n[c]++;
          }
          for (let c = 0; c < 3; c++) rgb[o + c] = n[c] ? balance(s[c] / n[c], g[c], off) : 0;
        }
      }
    }
    prev = { key, rgb, x0, y0 };
    return prev;
  }
  function draw() {
    if (!F || root.hidden) return;
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(), Wc = Math.max(1, Math.round(r.width * dpr)), Hc = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== Wc || cv.height !== Hc) { cv.width = Wc; cv.height = Hc; }
    const zs = view.z; view.z = zs * dpr;
    const p = preview(Wc, Hc); view.z = zs;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(Wc, Hc), a = img.data;
    const [lr, lg, lb] = ui.luts(), z = view.z * dpr, x0 = view.cx - Wc / 2 / z, y0 = view.cy - Hc / 2 / z;
    for (let j = 0, k = 0, o = 0; j < Hc; j++) {
      const y = y0 + (j + 0.5) / z, inY = y >= 0 && y < F.h;
      for (let i = 0; i < Wc; i++, k += 4, o += 3) {
        const x = x0 + (i + 0.5) / z; a[k + 3] = 255;
        if (!inY || x < 0 || x >= F.w) { a[k] = a[k + 1] = a[k + 2] = 26; continue; }          // outside the frame: a dark gray, so its edges show
        a[k] = lr[p.rgb[o] | 0]; a[k + 1] = lg[p.rgb[o + 1] | 0]; a[k + 2] = lb[p.rgb[o + 2] | 0];
      }
    }
    ctx.putImageData(img, 0, 0);
    sliders();
  }
  function sliders() {
    const cf = !!(F && F.bayer);
    $('obiColor').hidden = !cf; $('obiWb').hidden = !isColor();
    $('obiRaw').classList.toggle('on', cf && col.mode === 'raw'); $('obiDebayer').classList.toggle('on', isColor());
    ['R', 'G', 'B'].forEach((c, k) => { $('obiWb' + c).value = col.wb[k]; $('obiWb' + c + 'V').textContent = '×' + (2 ** col.wb[k]).toFixed(2); });
  }
  function atTop() { let n = 0; const d = F.data, top = meta.adcTop; for (let i = 0; i < d.length; i++) if (d[i] >= top) n++; return n; }
  function facts() {
    const m = meta, s = m.stars || {};
    const when = m.dateObs.replace('T', ' ').slice(0, 19) + ' UTC';
    $('obiTitle').textContent = `Frame ${m.n}`; $('obiOpenT').textContent = `Open frame ${m.n}: ${m.object}`;
    $('obiSub').textContent = `${m.object} · ${m.exposure} s · gain ${m.gain} · bin ${m.bin}×${m.bin}`;
    const notes = [];
    if (m.parked) notes.push('The telescope was parked: the camera saw the inside of the dome.');
    if (!m.tracking) notes.push('Tracking was off during the exposure.');
    const inSurvey = m.truthCover > 0.999, partly = m.truthCover > 0 && !inSurvey;
    if (m.targetKind === 'body') notes.push('Planets and the Moon are not drawn in the picture.');
    if (!m.parked && !m.truthCover) notes.push('Stars only: this part of the sky has no bundled survey picture, so galaxies and nebulae here are not in the frame.');
    if (partly) notes.push(`The survey picture covers ${(100 * m.truthCover).toFixed(0)} % of this frame; outside it, stars only (no galaxies, nebulae or faint stars).`);
    if (m.truthCover && m.fwhmUsed > m.fwhm + 0.05) notes.push(`Seeing set to ${m.seeing}″, but the survey picture is no sharper than ${m.fwhmUsed.toFixed(1)}″: everything is drawn at ${m.fwhmUsed.toFixed(1)}″.`);
    if (!inSurvey && s.complete !== undefined && s.complete !== null && s.complete < s.vLim - 0.6) notes.push(`Stars fainter than about G ${s.complete.toFixed(1)} could not be fetched (offline or slow): they are missing.`);
    $('obiFacts').innerHTML = `<div><b>${esc(m.object)}</b> · ${when} · ${m.exposure} s · gain ${m.gain} · bin ${m.bin}×${m.bin} · ${F.w} × ${F.h} px${cropOff[0] || cropOff[1] ? ' (cropped)' : ''}</div>` +
      (m.fields && m.fields.length && m.truthCover ? `<div>Sky picture: ${esc(m.fields.map((f) => f.label).join(', '))} from the Sloan Digital Sky Survey (sdss.org, DR9, public domain) via CDS hips2fits, redrawn for this camera.</div>` : '') +
      notes.map((x) => `<div class="ob-warn">${esc(x)}</div>`).join('') +
      `<div>${esc(m.telescope)}, ${esc(m.camera)} · ${m.focal.toFixed(0)} mm · field ${(m.wDeg * 60).toFixed(1)}′ × ${(m.hDeg * 60).toFixed(1)}′ · ${m.scale.toFixed(2)}″/px · center RA ${(m.raJ / 15).toFixed(4)} h, Dec ${m.decJ.toFixed(4)}° (J2000) · top of frame toward position angle ${m.pa.toFixed(1)}° · pier ${m.pierSide.toLowerCase()}</div>` +
      `<div class="ob-muted">Altitude ${m.alt.toFixed(1)}° (airmass ${m.airmass.toFixed(2)}) · sky ${m.sky > 90 ? 'none' : m.sky + ' mag/arcsec²'} · seeing ${m.seeing}″ · sensor ${Math.round(m.tempC)} °C, dark ${m.darkE.toFixed(m.darkE < 10 ? 2 : 0)} e⁻ a pixel${m.vignette ? '' : ' · no vignetting'} · ${inSurvey ? `stars brighter than G 14 from Gaia, fainter ones in the survey picture` : `${s.n || 0} catalog stars to V ${s.vLim ? s.vLim.toFixed(1) : '–'}`} · min ${stats.min}, median ${stats.median}, max ${stats.max} ${isColor() ? '(balanced)' : 'ADU'} · ${atTop()} pixels at the top value (${m.adcTop})</div>`;
  }
  // --- controls
  const recolor = () => { prev = null; measure(); draw(); };
  $('obiRaw').addEventListener('click', () => { col.mode = 'raw'; recolor(); });
  $('obiDebayer').addEventListener('click', () => { col.mode = 'color'; recolor(); });
  ['R', 'G', 'B'].forEach((c, k) => $('obiWb' + c).addEventListener('input', (e) => { col.wb[k] = +e.target.value; recolor(); }));
  $('obiBal').addEventListener('click', () => { const g = backgroundGains(F.data, F.w, F.h, F.bayer, offset()); col.wb = g.map((x) => Math.max(-2, Math.min(2, Math.log2(x)))); recolor(); });
  $('obiFit').addEventListener('click', fit);
  $('obiOne').addEventListener('click', () => { view.z = 1; view.whole = false; prev = null; draw(); });
  // "Back to the sky": the frame shrinks to a small picture in the corner (nothing in it is lost); a click opens it again
  let kept = null;
  function shrink() {
    if (root.hidden || isMini() || !F) return;
    kept = view.whole ? null : { ...view }; view.whole = true;
    root.classList.add('mini'); fit(); onChange();
  }
  function grow() {
    if (!F) return;
    root.hidden = false; root.classList.remove('mini');
    if (kept) { Object.assign(view, kept); kept = null; prev = null; draw(); } else fit();
    ui.redraw(); onChange();
  }
  $('obiSky').addEventListener('click', shrink);
  $('obiOpen').addEventListener('click', grow);
  $('obiCrop').addEventListener('click', () => { cropMode = !cropMode; $('obiCrop').classList.toggle('on', cropMode); cv.style.cursor = cropMode ? 'crosshair' : ''; });
  $('obiUncrop').addEventListener('click', () => { setFrame(orig, meta); $('obiUncrop').hidden = true; facts(); });
  $('obiFits').addEventListener('click', () => {
    const m = { ...meta, crpix1: meta.crpix1 - cropOff[0], crpix2: meta.crpix2 - cropOff[1] };
    download(fileName('fits'), new Blob([fitsBytes({ w: F.w, h: F.h, data: F.data, bayer: F.bayer, meta: m })], { type: 'application/fits' }));
  });
  $('obiPng').addEventListener('click', () => {
    // what is on screen, for the whole frame (cropped, if it is) at one pixel per camera pixel: raw gray, or debayered and balanced
    const W = F.w, H = F.h, c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d'), img = ctx.createImageData(W, H), a = img.data, [lr, lg, lb] = ui.luts();
    const color = isColor(), g = gains(), off = offset(), px = [0, 0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = 4 * (y * W + x); a[o + 3] = 255;
      if (!color) { a[o] = a[o + 1] = a[o + 2] = lg[F.data[y * W + x]]; continue; }
      demosaicAt(F.data, W, H, F.bayer, x, y, px);
      a[o] = lr[Math.round(balance(px[0], g[0], off))]; a[o + 1] = lg[Math.round(balance(px[1], g[1], off))]; a[o + 2] = lb[Math.round(balance(px[2], g[2], off))];
    }
    ctx.putImageData(img, 0, 0);
    c.toBlob((b) => b && download(fileName('png'), b), 'image/png');
  });
  const fileName = (ext) => `${(meta.object || 'frame').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'frame'}_${meta.exposure}s_gain${meta.gain}_bin${meta.bin}_${String(meta.n).padStart(3, '0')}.${ext}`;
  // --- pointer: value under it, zoom about it, drag to move, or drag out a crop
  const imgAt = (ev) => { const r = cv.getBoundingClientRect(); return [view.cx + (ev.clientX - r.left - r.width / 2) / view.z, view.cy + (ev.clientY - r.top - r.height / 2) / view.z]; };
  let drag = null;
  cv.addEventListener('pointermove', (ev) => {
    if (!F) return;
    const [x, y] = imgAt(ev), X = Math.floor(x), Y = Math.floor(y);
    if (drag && drag.crop) { const r = cv.getBoundingClientRect(), b = $('obiCropBox'); b.hidden = false; const l = Math.min(drag.sx, ev.clientX) - r.left, t = Math.min(drag.sy, ev.clientY) - r.top; Object.assign(b.style, { left: l + 'px', top: t + 'px', width: Math.abs(ev.clientX - drag.sx) + 'px', height: Math.abs(ev.clientY - drag.sy) + 'px' }); }
    else if (drag) { view.whole = false; view.cx = drag.cx - (ev.clientX - drag.sx) / view.z; view.cy = drag.cy - (ev.clientY - drag.sy) / view.z; draw(); }
    $('obiRead').textContent = X >= 0 && Y >= 0 && X < F.w && Y < F.h ? `x ${X + cropOff[0]}, y ${Y + cropOff[1]}: ${F.data[Y * F.w + X]} ADU${F.bayer ? ' (' + CHN[bayerChannel(F.bayer, X, Y)] + ' pixel)' : ''}` : '';
  });
  cv.addEventListener('pointerdown', (ev) => { if (!F) return; cv.setPointerCapture(ev.pointerId); drag = { sx: ev.clientX, sy: ev.clientY, cx: view.cx, cy: view.cy, crop: cropMode, a: imgAt(ev) }; });
  cv.addEventListener('pointerup', (ev) => {
    if (drag && drag.crop) {
      const b = imgAt(ev), a = drag.a;
      let x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1])));
      let x1 = Math.min(F.w, Math.ceil(Math.max(a[0], b[0]))), y1 = Math.min(F.h, Math.ceil(Math.max(a[1], b[1])));
      if (F.bayer) { x0 &= ~1; y0 &= ~1; x1 -= (x1 - x0) & 1; y1 -= (y1 - y0) & 1; }          // keep the Bayer pattern in step
      if (x1 - x0 >= 8 && y1 - y0 >= 8) {
        const w = x1 - x0, h = y1 - y0, d = new Uint16Array(w * h);
        for (let y = 0; y < h; y++) d.set(F.data.subarray((y0 + y) * F.w + x0, (y0 + y) * F.w + x1), y * w);
        if (!orig || F === orig) orig = F;
        setFrame({ w, h, data: d, bayer: F.bayer }, meta, [cropOff[0] + x0, cropOff[1] + y0]);
        $('obiUncrop').hidden = false; facts();
      }
      $('obiCropBox').hidden = true; cropMode = false; $('obiCrop').classList.remove('on'); cv.style.cursor = '';
    }
    drag = null;
  });
  cv.addEventListener('pointerleave', () => { $('obiRead').textContent = ''; });
  cv.addEventListener('wheel', (ev) => {
    if (!F) return; ev.preventDefault();
    const [x, y] = imgAt(ev), k = Math.exp(-ev.deltaY * 0.0015), z = Math.min(16, Math.max(0.02, view.z * k));
    const r = cv.getBoundingClientRect(); view.whole = false; view.z = z; view.cx = x - (ev.clientX - r.left - r.width / 2) / z; view.cy = y - (ev.clientY - r.top - r.height / 2) / z; draw();
  }, { passive: false });
  new ResizeObserver(() => { if (F && !root.hidden) { if (view.whole) fit(); else { prev = null; draw(); } } }).observe(cv)      /* a whole frame stays whole when the controls grow */;

  return {
    show(f, m) { orig = f; root.hidden = false; root.classList.remove('mini'); kept = null; ui.clear(); col.mode = 'raw'; col.wb = [0, 0, 0]; $('obiUncrop').hidden = true; cropMode = false; requestAnimationFrame(() => { setFrame(f, m); facts(); onChange(); }); },
    reopen: grow, shrink,
    close() { root.hidden = true; },
    has: () => !!F, isOpen: () => !root.hidden && !isMini(),
    _state: () => ({ view, F, meta, stats, col, ui }),
  };
}
