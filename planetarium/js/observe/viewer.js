// observe/viewer.js: the frame as the camera delivered it. Raw 16-bit numbers, shown LINEAR by default (black 0, white 65535),
// so a first frame looks nearly black, as it does in real camera software. A histogram of every pixel, black / midtone / white
// sliders and an Auto stretch (vendor/image.js, telescope-control's own), crop, the value of the pixel under the pointer, the
// frame's facts, and downloads as FITS (observe/fits.js) and PNG (what is on screen, stretched).
// A color camera's frame is its raw Bayer mosaic (that is what the FITS file holds), and it opens as that: "Raw (mosaic)", each
// pixel its own number in gray, so zooming in shows the checkerboard of its color filters. "Debayer" makes the color picture
// (observe/color.js, bilinear), the Red / Green / Blue sliders set the white balance ("Balance on the background" sets them from
// the sky), then the black / midtone / white sliders stretch it. The PNG file is what is on screen; the FITS file stays raw.

import { imageStats, autoStretchParams } from './vendor/image.js';
import { fitsBytes } from './fits.js';
import { el, esc, download } from '../xui.js';
import { bayerChannel } from './model.js';
import { demosaicAt, backgroundGains, balance } from './color.js';

const mtf = (m, x) => (x <= 0 ? 0 : x >= 1 ? 1 : x === m ? 0.5 : ((m - 1) * x) / ((2 * m - 1) * x - m));
const CHN = ['R', 'G', 'B'];

export function createViewer({ onChange }) {
  const root = el('section', 'ob-image'); root.hidden = true; root.setAttribute('aria-label', 'Camera frame');
  root.innerHTML = `
    <header class="obi-head"><h2 id="obiTitle">Frame</h2><span class="obi-sub" id="obiSub"></span>
      <button type="button" class="btn quiet ob-small" id="obiFit" title="Fit the whole frame">Fit</button>
      <button type="button" class="btn quiet ob-small" id="obiOne" title="One screen pixel per camera pixel">1:1</button>
      <button type="button" class="close" id="obiClose" aria-label="Hide the frame (show the sky)">&times;</button></header>
    <div class="obi-wrap"><canvas class="obi-canvas" id="obiCanvas" aria-label="The camera frame. Scroll to zoom, drag to move."></canvas><div class="obi-read" id="obiRead"></div><div class="obi-crop" id="obiCropBox" hidden></div></div>
    <div class="obi-tools">
      <canvas class="obi-hist" id="obiHist" aria-label="Histogram of every pixel's value, 0 to 65535"></canvas>
      <div class="obi-sl"><label>Black <input type="range" id="obiBlack" min="0" max="65535" step="1"><output id="obiBlackV"></output></label>
        <label>Midtone <input type="range" id="obiMid" min="0.001" max="0.999" step="0.001"><output id="obiMidV"></output></label>
        <label>White <input type="range" id="obiWhite" min="1" max="65535" step="1"><output id="obiWhiteV"></output></label></div>
      <div class="obi-color" id="obiColor" hidden>
        <div class="obi-seg" role="group" aria-label="Raw mosaic or color"><button type="button" class="btn ob-small" id="obiRaw">Raw (mosaic)</button><button type="button" class="btn ob-small" id="obiDebayer">Debayer</button></div>
        <div class="obi-wb" id="obiWb"><label>Red <input type="range" id="obiWbR" min="-2" max="2" step="0.01"><output id="obiWbRV"></output></label>
          <label>Green <input type="range" id="obiWbG" min="-2" max="2" step="0.01"><output id="obiWbGV"></output></label>
          <label>Blue <input type="range" id="obiWbB" min="-2" max="2" step="0.01"><output id="obiWbBV"></output></label>
          <button type="button" class="btn quiet ob-small" id="obiBal">Balance on the background</button></div>
      </div>
      <div class="obi-btns"><button type="button" class="btn ob-small" id="obiAuto">Auto stretch</button><button type="button" class="btn quiet ob-small" id="obiLin">Linear</button>
        <button type="button" class="btn quiet ob-small" id="obiCrop">Crop</button><button type="button" class="btn quiet ob-small" id="obiUncrop" hidden>Undo crop</button>
        <button type="button" class="btn quiet ob-small" id="obiFits">Save FITS</button><button type="button" class="btn quiet ob-small" id="obiPng">Save PNG</button></div>
      <div class="obi-facts" id="obiFacts"></div>
    </div>`;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector('#' + id);
  const cv = $('obiCanvas'), hcv = $('obiHist');
  let F = null, orig = null, meta = null, stats = null, hist = null, view = { z: 1, cx: 0, cy: 0 }, prev = null, cropMode = false, cropOff = [0, 0];
  const st = { black: 0, white: 65535, mid: 0.5 };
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
    hist = new Float64Array(512);
    if (!isColor()) { stats = imageStats(F.data); for (let i = 0; i < F.data.length; i++) hist[F.data[i] >> 7]++; return; }
    const g = gains(), o = offset(), d = F.data, W = F.w, step = Math.max(1, Math.floor(Math.sqrt(F.w * F.h / 4 / 6e5))) * 2;
    const vals = [];
    for (let y = 0; y + 1 < F.h; y += step) for (let x = 0; x + 1 < W; x += step) {
      const s = [0, 0, 0], n = [0, 0, 0];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = bayerChannel(F.bayer, x + i, y + j); s[c] += d[(y + j) * W + x + i]; n[c]++; }
      for (let c = 0; c < 3; c++) vals.push(Math.round(balance(s[c] / n[c], g[c], o)));
    }
    const u = Uint16Array.from(vals);
    stats = imageStats(u);
    const k = F.w * F.h / u.length; for (let i = 0; i < u.length; i++) hist[u[i] >> 7] += k;
  }
  function fit() { const r = cv.getBoundingClientRect(); view.z = Math.min(r.width / F.w, r.height / F.h) || 0.1; view.cx = F.w / 2; view.cy = F.h / 2; prev = null; draw(); }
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
  function stretch(v) { const x = (v - st.black) / Math.max(1, st.white - st.black); return Math.round(255 * mtf(st.mid, x < 0 ? 0 : x > 1 ? 1 : x)); }
  function draw() {
    if (!F || root.hidden) return;
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(), Wc = Math.max(1, Math.round(r.width * dpr)), Hc = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== Wc || cv.height !== Hc) { cv.width = Wc; cv.height = Hc; }
    const zs = view.z; view.z = zs * dpr;
    const p = preview(Wc, Hc); view.z = zs;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(Wc, Hc), a = img.data;
    const lut = new Uint8Array(65536); for (let v = 0; v < 65536; v++) lut[v] = stretch(v);
    for (let k = 0, o = 0; k < Wc * Hc; k++, o += 3) {
      a[4 * k] = lut[Math.min(65535, p.rgb[o] | 0)]; a[4 * k + 1] = lut[Math.min(65535, p.rgb[o + 1] | 0)]; a[4 * k + 2] = lut[Math.min(65535, p.rgb[o + 2] | 0)]; a[4 * k + 3] = 255;
    }
    // outside the frame: a dark gray, so its edges show
    const z = view.z * dpr, x0 = view.cx - Wc / 2 / z, y0 = view.cy - Hc / 2 / z;
    for (let j = 0; j < Hc; j++) for (let i = 0; i < Wc; i++) { const x = x0 + (i + 0.5) / z, y = y0 + (j + 0.5) / z; if (x < 0 || y < 0 || x >= F.w || y >= F.h) { const k = 4 * (j * Wc + i); a[k] = a[k + 1] = a[k + 2] = 26; } }
    ctx.putImageData(img, 0, 0);
    drawHist(); sliders();
  }
  function drawHist() {
    const dpr = window.devicePixelRatio || 1, r = hcv.getBoundingClientRect(), W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
    if (hcv.width !== W || hcv.height !== H) { hcv.width = W; hcv.height = H; }
    const ctx = hcv.getContext('2d'); ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H);
    let mx = 0; for (const c of hist) mx = Math.max(mx, c);
    ctx.fillStyle = '#9fb4cc';
    for (let b = 0; b < 512; b++) { if (!hist[b]) continue; const h = Math.log10(1 + hist[b]) / Math.log10(1 + mx) * (H - 2); const x = b / 512 * W; ctx.fillRect(x, H - h, Math.max(1, W / 512), h); }
    // the stretch curve and the black and white points
    ctx.strokeStyle = 'rgba(232,184,106,0.9)'; ctx.lineWidth = dpr; ctx.beginPath();
    for (let i = 0; i <= 200; i++) { const v = i / 200 * 65535, y = H - stretch(v) / 255 * (H - 2); i ? ctx.lineTo(i / 200 * W, y) : ctx.moveTo(0, y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(232,184,106,0.95)'; ctx.fillRect(st.black / 65535 * W - dpr, 0, 2 * dpr, H); ctx.fillRect(st.white / 65535 * W - dpr, 0, 2 * dpr, H);
  }
  function sliders() {
    const cf = !!(F && F.bayer);
    $('obiColor').hidden = !cf; $('obiWb').hidden = !isColor();
    $('obiRaw').classList.toggle('on', cf && col.mode === 'raw'); $('obiDebayer').classList.toggle('on', isColor());
    ['R', 'G', 'B'].forEach((c, k) => { $('obiWb' + c).value = col.wb[k]; $('obiWb' + c + 'V').textContent = '×' + (2 ** col.wb[k]).toFixed(2); });
    $('obiBlack').value = st.black; $('obiWhite').value = st.white; $('obiMid').value = st.mid;
    $('obiBlackV').textContent = Math.round(st.black); $('obiWhiteV').textContent = Math.round(st.white); $('obiMidV').textContent = st.mid.toFixed(3);
  }
  function atTop() { let n = 0; const d = F.data, top = meta.adcTop; for (let i = 0; i < d.length; i++) if (d[i] >= top) n++; return n; }
  function facts() {
    const m = meta, s = m.stars || {};
    const when = m.dateObs.replace('T', ' ').slice(0, 19) + ' UTC';
    $('obiTitle').textContent = `Frame ${m.n}`;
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
  for (const [id, key] of [['obiBlack', 'black'], ['obiWhite', 'white'], ['obiMid', 'mid']]) {
    $(id).addEventListener('input', (e) => { let v = +e.target.value; if (key === 'black') v = Math.min(v, st.white - 1); if (key === 'white') v = Math.max(v, st.black + 1); st[key] = v; draw(); });
  }
  const recolor = () => { prev = null; measure(); draw(); };
  $('obiRaw').addEventListener('click', () => { col.mode = 'raw'; recolor(); });
  $('obiDebayer').addEventListener('click', () => { col.mode = 'color'; recolor(); });
  ['R', 'G', 'B'].forEach((c, k) => $('obiWb' + c).addEventListener('input', (e) => { col.wb[k] = +e.target.value; recolor(); }));
  $('obiBal').addEventListener('click', () => { const g = backgroundGains(F.data, F.w, F.h, F.bayer, offset()); col.wb = g.map((x) => Math.max(-2, Math.min(2, Math.log2(x)))); recolor(); });
  $('obiAuto').addEventListener('click', () => { const p = autoStretchParams(stats); st.black = p.black; st.white = p.white; st.mid = Math.max(0.001, Math.min(0.999, p.midtone)); draw(); });
  $('obiLin').addEventListener('click', () => { st.black = 0; st.white = 65535; st.mid = 0.5; draw(); });
  $('obiFit').addEventListener('click', fit);
  $('obiOne').addEventListener('click', () => { view.z = 1; prev = null; draw(); });
  $('obiClose').addEventListener('click', () => { root.hidden = true; document.documentElement.classList.remove('ob-img'); onChange(); });
  $('obiCrop').addEventListener('click', () => { cropMode = !cropMode; $('obiCrop').classList.toggle('on', cropMode); cv.style.cursor = cropMode ? 'crosshair' : ''; });
  $('obiUncrop').addEventListener('click', () => { setFrame(orig, meta); $('obiUncrop').hidden = true; facts(); });
  $('obiFits').addEventListener('click', () => {
    const m = { ...meta, crpix1: meta.crpix1 - cropOff[0], crpix2: meta.crpix2 - cropOff[1] };
    download(fileName('fits'), new Blob([fitsBytes({ w: F.w, h: F.h, data: F.data, bayer: F.bayer, meta: m })], { type: 'application/fits' }));
  });
  $('obiPng').addEventListener('click', () => {
    // what is on screen, for the whole frame (cropped, if it is) at one pixel per camera pixel: raw gray, or debayered and balanced
    const W = F.w, H = F.h, c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d'), img = ctx.createImageData(W, H), a = img.data, lut = new Uint8Array(65536); for (let v = 0; v < 65536; v++) lut[v] = stretch(v);
    const color = isColor(), g = gains(), off = offset(), px = [0, 0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = 4 * (y * W + x); a[o + 3] = 255;
      if (!color) { a[o] = a[o + 1] = a[o + 2] = lut[F.data[y * W + x]]; continue; }
      demosaicAt(F.data, W, H, F.bayer, x, y, px);
      a[o] = lut[Math.round(balance(px[0], g[0], off))]; a[o + 1] = lut[Math.round(balance(px[1], g[1], off))]; a[o + 2] = lut[Math.round(balance(px[2], g[2], off))];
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
    else if (drag) { view.cx = drag.cx - (ev.clientX - drag.sx) / view.z; view.cy = drag.cy - (ev.clientY - drag.sy) / view.z; draw(); }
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
    const r = cv.getBoundingClientRect(); view.z = z; view.cx = x - (ev.clientX - r.left - r.width / 2) / z; view.cy = y - (ev.clientY - r.top - r.height / 2) / z; draw();
  }, { passive: false });
  new ResizeObserver(() => { if (F && !root.hidden) { prev = null; draw(); } }).observe(cv);

  return {
    show(f, m) { orig = f; root.hidden = false; document.documentElement.classList.add('ob-img'); st.black = 0; st.white = 65535; st.mid = 0.5; col.mode = 'raw'; col.wb = [0, 0, 0]; $('obiUncrop').hidden = true; cropMode = false; requestAnimationFrame(() => { setFrame(f, m); facts(); onChange(); }); },
    reopen() { if (!F) return; root.hidden = false; document.documentElement.classList.add('ob-img'); requestAnimationFrame(() => { prev = null; draw(); onChange(); }); },
    close() { root.hidden = true; document.documentElement.classList.remove('ob-img'); },
    has: () => !!F, isOpen: () => !root.hidden,
    _state: () => ({ st, view, F, meta, stats, col }),
  };
}
