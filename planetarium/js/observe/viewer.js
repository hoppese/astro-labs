// observe/viewer.js: the frame as the camera delivered it. Raw 16-bit numbers, shown LINEAR by default (black 0, white 65535),
// so a first frame looks nearly black, as it does in real camera software. The histogram, the preset stretches and the curve
// drawn by hand are observe/stretchui.js (mathematics: imaging/stretch.js); here are crop, the value of the pixel under the
// pointer, the frame's facts, and downloads: FITS (observe/fits.js) and pictures (what is on screen, stretched).
// The picture is averaged into screen pixels once per view and kept (observe/picture.js); a change of stretch or white balance
// only looks the kept numbers up in a new table, so the picture follows a dragged node or slider. Whatever changes, at most one
// picture is drawn per screen refresh (later()).
// A color camera's frame is its raw Bayer mosaic (that is what the FITS file holds), and it opens as that: "Raw (mosaic)", each
// pixel its own number in gray, so zooming in shows the checkerboard of its color filters. "Debayer" makes the color picture
// (bilinear), the Red / Green / Blue sliders set the white balance ("Balance on the background" sets them from the sky), then
// the stretch is applied. Saved pictures are what is on screen; the FITS file stays raw. A picture of the whole frame is made off
// the page's main thread (observe/saveworker.js).
// Frames from the darkroom (observe/frames.js: parts of frames, masters, calibrated lights, stacks) are shown here too. They may carry exact
// numbers (f32) behind the 16-bit ones on the screen: the reading under the pointer, the measuring boxes (observe/measure.js) and the FITS file
// use those. A second picture of the same size can lie under the first, with a line to drag between them (compare), through the same stretch.

import { countValues, statsFromCounts, autoStretch, colorLuts } from '../imaging/stretch.js';
import { createStretchUI } from './stretchui.js';
import { createMeasure } from './measure.js';
import { fitsBytes } from './fits.js';
import { el, esc, download, toast } from '../xui.js';
import { fmtMag } from '../astro.js';
import { bayerChannel } from './model.js';
import { backgroundGains } from './color.js';
import { cellsOf, cellCounts, balanceCounts, balancedTable, shrink as shrinkView, paint, renderTo, sampleTiles } from './picture.js';

const CHN = ['R', 'G', 'B'], JPEG = 0.92;

export function createViewer({ onChange }) {
  const root = el('section', 'ob-image'); root.hidden = true; root.setAttribute('aria-label', 'Camera frame');
  root.innerHTML = `
    <header class="obi-head"><h2 id="obiTitle">Frame</h2><span class="obi-sub" id="obiSub"></span>
      <button type="button" class="btn quiet ob-small" id="obiFit" title="Fit the whole frame">Fit</button>
      <button type="button" class="btn quiet ob-small" id="obiOne" title="One screen pixel per camera pixel">1:1</button>
      <button type="button" class="btn ob-small" id="obiSky" title="Shrink the frame to a small picture, so the sky can be dragged">Back to the sky</button></header>
    <div class="obi-wrap"><canvas class="obi-canvas" id="obiCanvas" aria-label="The camera frame. Scroll to zoom, drag to move."></canvas><div class="obi-read" id="obiRead"></div><div class="obi-crop" id="obiCropBox" hidden></div><div class="obi-boxes" id="obiBoxes"></div>
      <div class="obi-split-l" id="obiCmp" role="slider" tabindex="0" aria-label="Line between the two pictures" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div><span class="obi-cl a" id="obiCmpA" hidden></span><span class="obi-cl b" id="obiCmpB" hidden></span>
      <div class="obi-busy" id="obiBusy" hidden><span></span><div class="ob-bar"><i></i></div></div></div>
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
      <div class="obi-btns"><button type="button" class="btn quiet ob-small" id="obiMeas" aria-pressed="false" title="Measure the mean and the noise in boxes, and plot what you find">Measure</button><button type="button" class="btn quiet ob-small" id="obiCrop">Crop</button><button type="button" class="btn quiet ob-small" id="obiUncrop" hidden>Undo crop</button>
        <button type="button" class="btn quiet ob-small" id="obiFits" title="The camera's raw numbers: no stretch, no color balance">Save FITS</button><span class="obi-split"><button type="button" class="btn quiet ob-small" id="obiSave" title="The picture as it looks now, stretched: the whole frame as a JPEG file">Save picture</button><button type="button" class="btn quiet ob-small" id="obiSaveMore" aria-label="Other picture files and sizes" title="Other files and sizes" aria-haspopup="menu" aria-expanded="false">▾</button></span></div>
      </div>
      <div class="obi-facts" id="obiFacts"></div>
    </div>
    <div class="obi-menu" id="obiMenu" role="menu" aria-label="Save the picture" hidden></div>`;
  document.body.appendChild(root);
  const $ = (id) => root.querySelector('#' + id);
  const cv = $('obiCanvas');
  let asked = 0, stale = false;             // stale: what is being stretched has changed, so count it again before drawing
  const later = () => { if (!asked) asked = requestAnimationFrame(() => { asked = 0; refresh(); }); };       // at most one picture per screen refresh
  const ui = createStretchUI({ onChange: later });
  root.querySelector('.obi-tools').prepend(ui.left, ui.right);
  const meas = createMeasure({ frame: () => F, meta: () => meta, redraw: () => overlay() });
  ui.right.after(meas.left, meas.right);
  function measuring(on) { root.classList.toggle('measuring', on); $('obiMeas').classList.toggle('on', on); $('obiMeas').setAttribute('aria-pressed', on); meas.on = on; cursor(); overlay(); if (!on) ui.redraw(); }
  const cursor = () => { cv.style.cursor = cropMode || meas.drawing() ? 'crosshair' : ''; };
  $('obiMeas').addEventListener('click', () => measuring(!meas.on));
  let F = null, orig = null, meta = null, stats = null, view = { z: 1, cx: 0, cy: 0 }, prev = null, cropMode = false, cropOff = [0, 0];
  // color frames: 'raw' (the mosaic, gray) or 'color' (debayered); white-balance gains as powers of 2 (log2), red, green, blue
  const col = { mode: 'raw', wb: [0, 0, 0] };
  const isColor = () => !!(F && F.bayer && col.mode === 'color');
  const gains = () => col.wb.map((x) => 2 ** x);
  const offset = () => (meta && meta.bias) || 0;

  let rawCounts = null, colorCounts = null, lutKey = '', luts = null, tabKey = '', tabs = null, drawn = '', image = null;
  let C = null, prevC = null, imageC = null, drawnC = '', split = 0.5;      // the picture to compare with: { frame, label, mine }
  function setFrame(f, m, off = [0, 0], keep = false) {
    if (F && F !== f) F.cells = null;                     // 24 MB for the largest camera: only the frame on screen keeps them
    F = f; meta = m; cropOff = off; prev = null; colorCounts = null; rawCounts = countValues(F.data);
    sliders(); measure(); if (keep) draw(); else fit();
    if (meas.on) meas.show();
  }
  const cells = () => F.cells || (F.cells = cellsOf(F.data, F.w, F.h, F.bayer));
  /** Statistics and histogram of what is being stretched: the raw numbers, or the debayered, balanced channels (sampled). */
  function measure() {
    let counts; stale = false;
    if (!isColor()) { counts = [rawCounts]; stats = statsFromCounts(rawCounts); }
    else {
      const g = gains(), o = offset();
      colorCounts = colorCounts || cellCounts(cells());
      counts = colorCounts.map((c, k) => balanceCounts(c, g[k], o));
      stats = statsFromCounts(counts[0].map((v, k) => v + counts[1][k] + counts[2][k]));
    }
    ui.setData({ counts, stats: counts.map(statsFromCounts) });
  }
  const isMini = () => root.classList.contains('mini');
  function place() { const r = cv.getBoundingClientRect(); view.z = Math.min(r.width / F.w, r.height / F.h) || 0.1; view.cx = F.w / 2; view.cy = F.h / 2; view.whole = true; }
  function fit() { place(); draw(); }
  function refresh() { if (!F) return; if (stale) measure(); if (view.whole) place(); draw(); }
  // --- the picture: averaged into screen pixels, then looked up in the tables
  function preview(Wc, Hc, z) {
    const key = [Wc, Hc, z, view.cx, view.cy, isColor()].join();
    if (!prev || prev.key !== key) prev = { key, view: shrinkView(F, isColor() ? cells() : null, { cx: view.cx, cy: view.cy, z }, Wc, Hc, prev && prev.view.px) };
    return prev;
  }
  function previewC(Wc, Hc, z) {
    const f = C.frame, color = isColor(), key = [Wc, Hc, z, view.cx, view.cy, color].join();
    if (!prevC || prevC.key !== key) prevC = { key, view: shrinkView(f, color ? f.cells || (f.cells = cellsOf(f.data, f.w, f.h, f.bayer)) : null, { cx: view.cx, cy: view.cy, z }, Wc, Hc, prevC && prevC.view.px) };
    return prevC;
  }
  /** Stretch and white balance as one table per color. */
  function tables() {
    const s = JSON.stringify(ui.get()); if (s !== lutKey) { lutKey = s; luts = ui.luts(); }
    const key = isColor() ? [s, col.wb.join(), offset()].join() : s + 'raw';
    if (key !== tabKey) { const g = gains(), o = offset(); tabKey = key; tabs = isColor() ? luts.map((t, c) => balancedTable(t, g[c], o)) : luts; }
    return tabs;
  }
  function draw() {
    if (!F || root.hidden) return;
    const dpr = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(), Wc = Math.max(1, Math.round(r.width * dpr)), Hc = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== Wc || cv.height !== Hc) { cv.width = Wc; cv.height = Hc; drawn = ''; }
    const old = prev, p = preview(Wc, Hc, view.z * dpr), t = tables();
    overlay();
    if (p === old && drawn === tabKey && !C) return;      // nothing has changed
    const ctx = cv.getContext('2d');
    if (!image || image.width !== Wc || image.height !== Hc) { image = ctx.createImageData(Wc, Hc); drawn = ''; }
    if (p !== old || drawn !== tabKey) paint(p.view, t, new Uint32Array(image.data.buffer));
    drawn = tabKey;
    if (!C) { ctx.putImageData(image, 0, 0); return; }
    // two pictures: the other one left of the line, this one right of it
    const was = prevC, q = previewC(Wc, Hc, view.z * dpr), at = Math.round(split * Wc);
    if (!imageC || imageC.width !== Wc || imageC.height !== Hc) { imageC = ctx.createImageData(Wc, Hc); drawnC = ''; }
    if (q !== was || drawnC !== tabKey) { paint(q.view, t, new Uint32Array(imageC.data.buffer)); drawnC = tabKey; }
    ctx.putImageData(imageC, 0, 0, 0, 0, at, Hc); ctx.putImageData(image, 0, 0, at, 0, Wc - at, Hc);
  }
  /** What lies over the picture: the measuring boxes, the line between two pictures. */
  function overlay() {
    if (!F) return;
    const r = cv.getBoundingClientRect(), list = isMini() ? [] : meas.boxes(), html = list.map((b) => `<i style="left:${((b.x - view.cx) * view.z + r.width / 2).toFixed(1)}px;top:${((b.y - view.cy) * view.z + r.height / 2).toFixed(1)}px;width:${(b.w * view.z).toFixed(1)}px;height:${(b.h * view.z).toFixed(1)}px;border-color:${b.color}"><b style="color:${b.color}${(b.y - view.cy) * view.z + r.height / 2 < 16 ? ';bottom:auto;top:100%' : ''}">${b.label}</b></i>`).join('');
    if ($('obiBoxes').dataset.html !== html) { $('obiBoxes').dataset.html = html; $('obiBoxes').innerHTML = html; }
    const two = !!C && !isMini(); for (const id of ['obiCmp', 'obiCmpA', 'obiCmpB']) $(id).hidden = !two;
    if (two) { $('obiCmp').style.left = 100 * split + '%'; $('obiCmp').setAttribute('aria-valuenow', Math.round(100 * split)); $('obiCmpA').textContent = C.label; $('obiCmpB').textContent = C.mine; }
    cursor();
  }
  function setCompare(c) { if (C && C.frame !== (c && c.frame)) C.frame.cells = null; C = c && c.frame && c.frame.w === F.w && c.frame.h === F.h ? c : null; prevC = null; drawnC = ''; drawn = ''; draw(); }
  const moveSplit = (x) => { split = Math.max(0, Math.min(1, x)); draw(); };
  $('obiCmp').addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); $('obiCmp').setPointerCapture(ev.pointerId); $('obiCmp').dataset.on = '1'; $('obiCmp').focus({ preventScroll: true }); });
  $('obiCmp').addEventListener('pointermove', (ev) => { if (!$('obiCmp').dataset.on) return; const r = cv.getBoundingClientRect(); split = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); later(); });
  for (const e of ['pointerup', 'pointercancel']) $('obiCmp').addEventListener(e, () => { delete $('obiCmp').dataset.on; });
  $('obiCmp').addEventListener('keydown', (ev) => { const k = { ArrowLeft: -0.02, ArrowRight: 0.02 }[ev.key]; if (k) { ev.preventDefault(); ev.stopPropagation(); moveSplit(split + k); } });
  function sliders() {
    const cf = !!(F && F.bayer);
    $('obiColor').hidden = !cf; $('obiWb').hidden = !isColor();
    $('obiRaw').classList.toggle('on', cf && col.mode === 'raw'); $('obiDebayer').classList.toggle('on', isColor());
    ['R', 'G', 'B'].forEach((c, k) => { $('obiWb' + c).value = col.wb[k]; $('obiWb' + c + 'V').textContent = '×' + (2 ** col.wb[k]).toFixed(2); });
  }
  function atTop() { let n = 0; for (let v = meta.adcTop; v < 65536; v++) n += rawCounts[v]; return n; }
  function facts() {
    const m = meta, s = m.stars || {};
    if (m.title || (m.type && m.type !== 'light')) {       // from the darkroom, or a frame that is not of the sky
      const t = m.title || `Frame ${m.n}`, name = { dark: 'dark', flat: 'flat', bias: 'bias' }[m.type] || m.object, set = `${m.type === 'bias' ? 'shortest exposure' : m.exposure + ' s'} · gain ${m.gain} · bin ${m.bin}×${m.bin}`;
      $('obiTitle').textContent = t; $('obiOpenT').textContent = `Open: ${t}`; $('obiSub').textContent = m.sub || `${name} · ${set}`;
      $('obiFacts').innerHTML = (m.facts || [`<b>${esc(name[0].toUpperCase() + name.slice(1))} frame</b> · ${set} · sensor ${Math.round(m.tempC)} °C · ${F.w} × ${F.h} px`]).map((x) => `<div>${x}</div>`).join('') +
        `<div class="ob-muted">min ${stats.min}, median ${stats.median}, max ${stats.max} ${isColor() ? '(balanced)' : 'ADU'}${F.zero ? `, with ${F.zero} added for the screen` : ''}</div>`;
      return;
    }
    const when = m.dateObs.replace('T', ' ').slice(0, 19) + ' UTC';
    $('obiTitle').textContent = `Frame ${m.n}`; $('obiOpenT').textContent = `Open frame ${m.n}: ${m.object}`;
    $('obiSub').textContent = `${m.object} · ${m.exposure} s · gain ${m.gain} · bin ${m.bin}×${m.bin}`;
    const notes = [];
    if (m.parked) notes.push('The telescope was parked: the camera saw the inside of the dome.');
    if (!m.tracking) notes.push('Tracking was off during the exposure.');
    const inSurvey = m.truthCover > 0.999, partly = m.truthCover > 0 && !inSurvey;
    const discs = m.bodies || [];
    const size = (b) => `apparent diameter ${b.diam >= 100 ? (b.diam / 60).toFixed(1) + '′' : b.diam.toFixed(1) + '″'}${b.id === 'Saturn' ? ' without the rings' : ''}, magnitude ${fmtMag(b.mag, 1)}`;
    if (!m.parked && !m.truthCover && !discs.length) notes.push('Stars only: this part of the sky has no bundled survey picture, so galaxies and nebulae here are not in the frame.');
    if (partly) notes.push(`The survey picture covers ${(100 * m.truthCover).toFixed(0)} % of this frame; outside it, stars only (no galaxies, nebulae or faint stars).`);
    if (m.truthCover && m.fwhmUsed > m.fwhm + 0.05) notes.push(`Seeing set to ${m.seeing}″, but the survey picture is no sharper than ${m.fwhmUsed.toFixed(1)}″: everything is drawn at ${m.fwhmUsed.toFixed(1)}″.`);
    if (!inSurvey && s.complete !== undefined && s.complete !== null && s.complete < s.vLim - 0.6) notes.push(`Stars fainter than about G ${s.complete.toFixed(1)} could not be fetched (offline or slow): they are missing.`);
    $('obiFacts').innerHTML = `<div><b>${esc(m.object)}</b> · ${when} · ${m.exposure} s · gain ${m.gain} · bin ${m.bin}×${m.bin} · ${F.w} × ${F.h} px${cropOff[0] || cropOff[1] ? ' (cropped)' : ''}${discs.filter((b) => b.id === m.object).map((b) => ' · ' + size(b)).join('')}</div>` +
      discs.filter((b) => b.id !== m.object).map((b) => `<div><b>${b.id === 'Moon' ? 'The Moon' : esc(b.id)}</b> is in this frame: ${size(b)}.</div>`).join('') +
      (m.fields && m.fields.length && m.truthCover ? `<div>Sky picture: ${esc(m.fields.map((f) => f.label).join(', '))} from the Sloan Digital Sky Survey (sdss.org, DR9, public domain) via CDS hips2fits, redrawn for this camera.</div>` : '') +
      notes.map((x) => `<div class="ob-warn">${esc(x)}</div>`).join('') +
      `<div>${esc(m.telescope)}, ${esc(m.camera)} · ${m.focal.toFixed(0)} mm · field ${(m.wDeg * 60).toFixed(1)}′ × ${(m.hDeg * 60).toFixed(1)}′ · ${m.scale.toFixed(2)}″/px · center RA ${(m.raJ / 15).toFixed(4)} h, Dec ${m.decJ.toFixed(4)}° (J2000) · top of frame toward position angle ${m.pa.toFixed(1)}° · pier ${m.pierSide.toLowerCase()}</div>` +
      `<div class="ob-muted">Altitude ${m.alt.toFixed(1)}° (airmass ${m.airmass.toFixed(2)}) · sky ${m.sky > 90 ? 'none' : m.sky + ' mag/arcsec²'} · seeing ${m.seeing}″ · sensor ${Math.round(m.tempC)} °C, dark ${m.darkE.toFixed(m.darkE < 10 ? 2 : 0)} e⁻ a pixel${m.vignette ? '' : ' · no vignetting'} · ${inSurvey ? `stars brighter than G 14 from Gaia, fainter ones in the survey picture` : `${s.n || 0} catalog stars to V ${s.vLim ? s.vLim.toFixed(1) : '–'}`} · min ${stats.min}, median ${stats.median}, max ${stats.max} ${isColor() ? '(balanced)' : 'ADU'} · ${atTop()} pixels at the top value (${m.adcTop})</div>`;
  }
  // --- controls
  const recolor = () => { stale = true; sliders(); later(); };
  $('obiRaw').addEventListener('click', () => { col.mode = 'raw'; recolor(); });
  $('obiDebayer').addEventListener('click', () => { col.mode = 'color'; recolor(); });
  ['R', 'G', 'B'].forEach((c, k) => $('obiWb' + c).addEventListener('input', (e) => { col.wb[k] = +e.target.value; recolor(); }));
  $('obiBal').addEventListener('click', () => { const g = backgroundGains(F.data, F.w, F.h, F.bayer, offset()); col.wb = g.map((x) => Math.max(-2, Math.min(2, Math.log2(x)))); recolor(); });
  $('obiFit').addEventListener('click', fit);
  $('obiOne').addEventListener('click', () => { view.z = 1; view.whole = false; later(); });
  // "Back to the sky": the frame shrinks to a small picture in the corner (nothing in it is lost); a click opens it again
  let kept = null;
  function shrink() {
    if (root.hidden || isMini() || !F) return;
    menu(false);
    kept = view.whole ? null : { ...view }; view.whole = true;
    root.classList.add('mini'); fit(); onChange();
  }
  function grow() {
    if (!F) return;
    root.hidden = false; root.classList.remove('mini');
    if (kept) { Object.assign(view, kept); kept = null; draw(); } else fit();
    ui.redraw(); onChange();
  }
  /** Work going on for the picture: share 0 to 1 and words, or nothing when it is done. */
  function working(share, words) { const b = $('obiBusy'); b.hidden = share === undefined; if (share === undefined) return; b.querySelector('span').textContent = words; b.querySelector('.ob-bar i').style.width = Math.round(100 * share) + '%'; }
  $('obiSky').addEventListener('click', shrink);
  $('obiOpen').addEventListener('click', grow);
  $('obiCrop').addEventListener('click', () => { cropMode = !cropMode; $('obiCrop').classList.toggle('on', cropMode); cursor(); });
  $('obiUncrop').addEventListener('click', () => { setFrame(orig, meta); $('obiUncrop').hidden = true; facts(); });
  $('obiFits').addEventListener('click', () => {
    const m = { ...meta, crpix1: meta.crpix1 - cropOff[0], crpix2: meta.crpix2 - cropOff[1] };
    download(fileName('fits'), new Blob([fitsBytes({ w: F.w, h: F.h, data: F.data, f32: F.f32, bayer: F.bayer, meta: m })], { type: 'application/fits' }));
  });
  // --- saving the picture: what is on screen (raw gray, or debayered and balanced; stretched), of the whole frame (cropped, if it is)
  const MB = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(b < 9.95e6 ? 1 : 0)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`), px = (w, h) => `${w.toLocaleString('en-US')} × ${h.toLocaleString('en-US')} pixels`;
  const blobOf = (c, type) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('the browser could not write the file'))), type, JPEG));
  let saving = false;
  function busy(text) { saving = !!text; $('obiSave').disabled = $('obiSaveMore').disabled = saving; $('obiSave').textContent = text || 'Save picture'; }
  async function onPage(job, told) {                       // no workers here: on the page itself, a strip at a time
    const c = document.createElement('canvas'); c.width = job.frame.w; c.height = job.frame.h;
    await renderTo(c, job.frame, job.color, job.tables, (done) => { told(done); return new Promise((ok) => setTimeout(ok)); });
    return blobOf(c, job.type);
  }
  function inWorker(job, told) {
    return new Promise((resolve, reject) => {
      const w = new Worker(new URL('./saveworker.js', import.meta.url), { type: 'module' });
      w.onmessage = ({ data: m }) => { if (m.done !== undefined) { told(m.done); return; } w.terminate(); m.files ? resolve(m.files) : reject(new Error(m.error)); };
      w.onerror = () => { w.terminate(); reject(new Error('no worker')); };
      w.postMessage(job);
    });
  }
  async function saveWhole(type) {
    if (saving || !F) return;
    const job = { frame: { w: F.w, h: F.h, data: F.data, bayer: F.bayer }, color: isColor(), tables: tables(), type, quality: JPEG }, name = fileName(type === 'image/png' ? 'png' : 'jpg');
    const told = (done) => busy(done < 1 ? `Making ${Math.round(100 * done)} %` : 'Writing…');
    busy('Making 0 %');
    try {
      const [b] = await inWorker(job, told).catch(async () => [await onPage(job, told)]);
      download(name, b); toast(`Picture saved: ${type === 'image/png' ? 'PNG' : 'JPEG'}, ${px(job.frame.w, job.frame.h)}, ${MB(b.size)}.`);
    } catch (e) { console.error(e); toast(`The picture could not be saved (${e.message}).`, { kind: 'err' }); }
    busy('');
  }
  /** The part of the canvas that holds the frame: [x, y, width, height] in screen pixels. */
  const inView = () => { draw(); const { i0, i1, j0, j1 } = prev.view; return [i0, j0, i1 - i0, j1 - j0]; };
  async function saveScreen() {
    const [x, y, w, h] = inView(); if (w < 1 || h < 1) return;
    const all = new Uint32Array(image.data.buffer), pixels = new Uint32Array(w * h), Wc = image.width;
    for (let j = 0; j < h; j++) pixels.set(all.subarray((y + j) * Wc + x, (y + j) * Wc + x + w), j * w);
    const here = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { alpha: false }).putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), w, h), 0, 0); return blobOf(c, 'image/png'); };
    try { const [b] = await inWorker({ pixels, w, h, types: ['image/png'] }).catch(async () => [await here()]); download(fileName('png').replace('.png', '_screen.png'), b); toast(`Picture saved: PNG, ${px(w, h)}, ${MB(b.size)}.`); }
    catch (e) { console.error(e); toast(`The picture could not be saved (${e.message}).`, { kind: 'err' }); }
  }
  let menuNo = 0;
  function menu(open) {
    const m = $('obiMenu'), was = !m.hidden, no = ++menuNo; if (!open && !was) return;
    if (!open && m.contains(document.activeElement)) $('obiSaveMore').focus();
    m.hidden = !open; $('obiSaveMore').setAttribute('aria-expanded', open); if (!open) return;
    const [, , w, h] = inView(), item = (act, name, size) => `<button type="button" role="menuitem" data-act="${act}"${act === 'screen' && (w < 1 || h < 1) ? ' disabled' : ''}><b>${name}</b><span>${size}</span></button>`;
    m.innerHTML = item('jpeg', 'JPEG, full size', px(F.w, F.h) + '<i></i>') + item('png', 'PNG, full size (large)', px(F.w, F.h) + '<i></i>') + item('screen', 'PNG, as on screen', px(w, h));
    const b = $('obiSaveMore').getBoundingClientRect(), r = root.getBoundingClientRect();
    m.style.right = Math.max(6, Math.min(r.right - b.right, r.width - m.offsetWidth - 8)) + 'px'; m.style.bottom = Math.max(6, r.bottom - b.top + 4) + 'px';
    m.firstChild.focus({ preventScroll: true });
    // how big the files will be: 16 small tiles of the frame, written the same way (without workers, no sizes)
    const s = sampleTiles(F, isColor(), tables());
    inWorker({ pixels: s.out, w: s.size, h: s.size, types: ['image/jpeg', 'image/png'], quality: JPEG }).then((files) => {
      if (no === menuNo) ['jpeg', 'png'].forEach((act, k) => { m.querySelector(`[data-act=${act}] i`).textContent = `, about ${MB(files[k].size / s.share)}`; });
    }, () => {});
  }
  $('obiSave').addEventListener('click', () => { menu(false); saveWhole('image/jpeg'); });
  $('obiSaveMore').addEventListener('click', () => menu($('obiMenu').hidden));
  $('obiMenu').addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (!b) return; menu(false); if (b.dataset.act === 'screen') saveScreen(); else saveWhole('image/' + b.dataset.act); });
  $('obiMenu').addEventListener('keydown', (ev) => {
    const all = [...$('obiMenu').children], k = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (k) { ev.preventDefault(); all[(all.indexOf(document.activeElement) + k + all.length) % all.length].focus(); } else if (ev.key === 'Tab') { menu(false); return; }
    ev.stopPropagation();
  });
  // Escape closes the menu only (js/extras.js, whose Escape closes the panel, waits while it is open)
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !$('obiMenu').hidden) { menu(false); ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  document.addEventListener('pointerdown', (ev) => { if (!$('obiMenu').hidden && !ev.target.closest('#obiMenu, #obiSaveMore')) menu(false); }, true);
  const fileName = (ext) => meta.file ? `${meta.file.replace(/[^A-Za-z0-9.-]+/g, '_')}.${ext}` : `${(meta.object || 'frame').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'frame'}_${meta.exposure}s_gain${meta.gain}_bin${meta.bin}_${String(meta.n).padStart(3, '0')}.${ext}`;
  // --- pointer: value under it, zoom about it, drag to move, or drag out a crop
  const imgAt = (ev) => { const r = cv.getBoundingClientRect(); return [view.cx + (ev.clientX - r.left - r.width / 2) / view.z, view.cy + (ev.clientY - r.top - r.height / 2) / view.z]; };
  let drag = null;
  cv.addEventListener('pointermove', (ev) => {
    if (!F) return;
    const [x, y] = imgAt(ev), X = Math.floor(x), Y = Math.floor(y);
    if (drag && drag.crop) { const r = cv.getBoundingClientRect(), b = $('obiCropBox'); b.hidden = false; const l = Math.min(drag.sx, ev.clientX) - r.left, t = Math.min(drag.sy, ev.clientY) - r.top; Object.assign(b.style, { left: l + 'px', top: t + 'px', width: Math.abs(ev.clientX - drag.sx) + 'px', height: Math.abs(ev.clientY - drag.sy) + 'px' }); }
    else if (drag) { view.whole = false; view.cx = drag.cx - (ev.clientX - drag.sx) / view.z; view.cy = drag.cy - (ev.clientY - drag.sy) / view.z; later(); }
    $('obiRead').textContent = X >= 0 && Y >= 0 && X < F.w && Y < F.h ? `x ${X + cropOff[0]}, y ${Y + cropOff[1]}: ${F.f32 ? F.f32[Y * F.w + X].toFixed(1) : F.data[Y * F.w + X]} ADU${F.bayer ? ' (' + CHN[bayerChannel(F.bayer, X, Y)] + ' pixel)' : ''}` : '';
  });
  cv.addEventListener('pointerdown', (ev) => { if (!F) return; cv.setPointerCapture(ev.pointerId); drag = { sx: ev.clientX, sy: ev.clientY, cx: view.cx, cy: view.cy, crop: cropMode || !!meas.drawing(), a: imgAt(ev) }; });
  cv.addEventListener('pointerup', (ev) => {
    if (drag && drag.crop) {
      const b = imgAt(ev), a = drag.a;
      let x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1])));
      let x1 = Math.min(F.w, Math.ceil(Math.max(a[0], b[0]))), y1 = Math.min(F.h, Math.ceil(Math.max(a[1], b[1])));
      if (meas.drawing()) { $('obiCropBox').hidden = true; drag = null; meas.take({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }); return; }
      if (F.bayer) { x0 &= ~1; y0 &= ~1; x1 -= (x1 - x0) & 1; y1 -= (y1 - y0) & 1; }          // keep the Bayer pattern in step
      if (x1 - x0 >= 8 && y1 - y0 >= 8) {
        const w = x1 - x0, h = y1 - y0, d = new Uint16Array(w * h);
        for (let y = 0; y < h; y++) d.set(F.data.subarray((y0 + y) * F.w + x0, (y0 + y) * F.w + x1), y * w);
        let d32 = null; if (F.f32) { d32 = new Float32Array(w * h); for (let y = 0; y < h; y++) d32.set(F.f32.subarray((y0 + y) * F.w + x0, (y0 + y) * F.w + x1), y * w); }
        if (!orig || F === orig) orig = F;
        if (C) setCompare(null);
        setFrame({ w, h, data: d, f32: d32, zero: F.zero, bayer: F.bayer }, meta, [cropOff[0] + x0, cropOff[1] + y0]);
        $('obiUncrop').hidden = false; facts();
      }
      $('obiCropBox').hidden = true; cropMode = false; $('obiCrop').classList.remove('on'); cursor();
    }
    drag = null;
  });
  cv.addEventListener('pointerleave', () => { $('obiRead').textContent = ''; });
  cv.addEventListener('wheel', (ev) => {
    if (!F) return; ev.preventDefault();
    const [x, y] = imgAt(ev), k = Math.exp(-ev.deltaY * 0.0015), z = Math.min(16, Math.max(0.02, view.z * k));
    const r = cv.getBoundingClientRect(); view.whole = false; view.z = z; view.cx = x - (ev.clientX - r.left - r.width / 2) / z; view.cy = y - (ev.clientY - r.top - r.height / 2) / z; later();
  }, { passive: false });
  new ResizeObserver(() => { if (F && !root.hidden) { menu(false); if (view.whole) fit(); else draw(); } }).observe(cv)      /* a whole frame stays whole when the controls grow */;

  return {
    /** A picture from the darkroom. Of the same size and kind as the one on screen, it keeps the view and the stretch; compare: { frame, label, mine } or null. */
    showLab(f, m, compare = null) {
      const same = F && F.w === f.w && F.h === f.h && meta && meta.lab && !root.hidden, was = root.hidden || isMini();
      orig = f; root.hidden = false; root.classList.remove('mini'); $('obiUncrop').hidden = true; cropMode = false; if (was) kept = null;
      if (!same) { menu(false); C = null; if (!meta || !meta.lab) { ui.clear(); col.mode = 'raw'; col.wb = [0, 0, 0]; } }
      requestAnimationFrame(() => {
        // a stretch that adjusts itself: a flat's own range for flats, Auto for the rest. One the student has set stays
        const now = ui._state.preset, first = !same && now === 'linear', want = m.type === 'flat' ? 'fit' : 'auto', whole = view.whole;
        if (f.gains && !same) { col.mode = 'color'; col.wb = f.gains.map((x) => Math.max(-2, Math.min(2, Math.log2(x)))); }      // (a mosaic opens in color; set first, so that it is drawn once)
        setFrame(f, m, [0, 0], same && !whole && !was); if ((first || now === 'auto' || now === 'fit') && now !== want) ui.preset(want);
        setCompare(compare); facts(); onChange();
      });
    },
    working,
    /** The frame on screen, small and stretched (for the map in the panel): an ImageData, or null. */
    thumb(w, h) {
      if (!F || cropOff[0] || cropOff[1] || !rawCounts) return null;
      const v = shrinkView(F, null, { cx: F.w / 2, cy: F.h / 2, z: w / F.w }, w, h), im = new ImageData(w, h), t = colorLuts(autoStretch(statsFromCounts(rawCounts))); paint(v, t, new Uint32Array(im.data.buffer)); return im;
    },
    show(f, m) { orig = f; C = null; menu(false); root.hidden = false; root.classList.remove('mini'); kept = null; ui.clear(); col.mode = 'raw'; col.wb = [0, 0, 0]; $('obiUncrop').hidden = true; cropMode = false; requestAnimationFrame(() => { setFrame(f, m); facts(); onChange(); }); },
    reopen: grow, shrink,
    close() { menu(false); root.hidden = true; },
    has: () => !!F, inLab: () => !!(meta && meta.lab), isOpen: () => !root.hidden && !isMini(),
    _state: () => ({ view, F, meta, stats, col, ui, meas, C, split }),
  };
}
