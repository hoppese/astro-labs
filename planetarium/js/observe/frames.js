// observe/frames.js: the session's frames and what is made of them: the "Frames" and "Combine" tabs of the Observe panel. The work is done by the
// darkroom (observe/lab.js, in observe/labworker.js); here are the lists, the choices, and asking for the picture that goes with them.
// A set is one press of the button: a frame or a series, all with the same settings. Nothing is computed until it is looked at, then on the
// part of the frame chosen under "Work on". What is on screen follows the choices: change the number of darks and the picture is made again.
// Nothing here warns that a dark or a flat does not fit a light: the picture shows it.
import { cameraById, optics } from './equipment.js';
import { regionOf } from './lab.js';
import { mosaicCanvas } from '../imaging/mosaic.js';
import { raDecOf } from '../imaging/plan.js';
import { esc, toast } from '../xui.js';

export const TYPES = { light: ['Light', 'lights'], dark: ['Dark', 'darks'], flat: ['Flat', 'flats'], bias: ['Bias', 'biases'] };
const METHODS = [['mean', 'Mean'], ['median', 'Median'], ['sigma', 'Sigma clip']], CAL = ['dark', 'flat', 'bias'];
const opts = (list) => list.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('');

const step = (id) => `<span class="ob-step obf-step"><button type="button" class="ob-dn" data-n="${id}" data-dir="-1" aria-label="Fewer">−</button><input class="field" id="${id}" inputmode="numeric" autocomplete="off"><button type="button" class="ob-up" data-n="${id}" data-dir="1" aria-label="More">+</button></span>`;
export const framesHtml = `
    <div class="obf-list" id="obfList"></div>
    <div class="obf-work"><canvas id="obfMap" width="126" height="84" tabindex="0" role="img" aria-label="The whole frame, with the part being worked on. Drag it, or use the arrow keys."></canvas>
      <div class="obf-workr"><label class="ob-sel"><span class="ob-l">Look at and work on</span><select class="field" id="obfRegion"><option value="crop">A part, every pixel</option><option value="small">The whole frame, averaged</option><option value="full">The whole frame, every pixel (slow)</option></select></label>
      <div class="ob-muted" id="obfRegionT"></div></div></div>`;
export const combineHtml = `
    <div class="obf-empty ob-muted" id="obfNone">Take some lights first: choose <b>Light</b> and a number beside the button below.</div>
    <div id="obfAll" class="obf-all">
    <div class="obf-h">Master frames<select class="field obf-m" id="obfMaster" aria-label="How the frames of a master are combined">${opts(METHODS)}</select></div>
    ${CAL.map((t) => `<div class="obf-row"><span class="ob-l">${TYPES[t][0]}</span><select class="field" id="obfS_${t}" aria-label="Which ${TYPES[t][1]}"></select>${step('obfN_' + t)}<button type="button" class="btn quiet ob-small" data-show="${t}">Show</button></div>`).join('')}
    <div class="obf-h">Calibrate</div>
    <div class="obf-row obf-two"><label class="ob-l" for="obfTake">Take off</label><select class="field" id="obfTake"><option value="dark">the master dark</option><option value="scaled">the dark, scaled to the light’s time</option><option value="bias">only the master bias</option><option value="none">nothing</option></select></div>
    <div class="obf-row obf-two"><label class="ob-l" for="obfDiv">Divide by</label><select class="field" id="obfDiv"><option value="bias">the flat, less the master bias</option><option value="dark">the flat, less the master dark</option><option value="raw">the flat as it is</option><option value="none">nothing</option></select></div>
    <div class="obf-row obf-light"><span class="ob-l">Light</span><select class="field" id="obfS_light" aria-label="Which lights"></select>${step('obfK')}</div>
    <div class="obi-seg obf-stages" role="group" aria-label="One light, step by step"><button type="button" class="btn quiet ob-small" data-stage="0">As taken</button><button type="button" class="btn quiet ob-small" data-stage="1">Dark taken off</button><button type="button" class="btn quiet ob-small" data-stage="2">Divided by flat</button></div>
    <div class="obf-h">Stack</div>
    <div class="obf-row obf-stack"><select class="field" id="obfMethod" aria-label="How the lights are combined">${opts(METHODS)}</select><select class="field" id="obfAlign" aria-label="Lining up"><option value="whole">Line up by the stars</option><option value="sub">Line up, between pixels</option><option value="off">Do not line up</option></select></div>
    <div class="obf-row obf-stack3"><button type="button" class="btn ob-small" id="obfStack">Stack</button><span class="ob-l">the first</span>${step('obfN_light')}<span class="ob-l" id="obfOf"></span></div>
    <div class="obf-row obf-two obf-cmp"><label class="ob-l" for="obfCompare">Compare</label><select class="field" id="obfCompare"><option value="none">with nothing</option><option value="0">with the light as taken</option><option value="1">with the light, dark taken off</option><option value="2">with the calibrated light</option><option value="kept">with the picture set aside</option></select><button type="button" class="btn quiet ob-small" id="obfKeep" title="Keep the picture on screen to compare others with">Set aside</button></div>
    </div>`;

/** ctx: { body (the panel's), viewer, set (the saved settings), save(), metaOf(set, k) -> the frame's facts for the viewer, openFull(set, k), narrow() } */
export function createFrames(ctx) {
  const $ = (id) => ctx.body.querySelector('#' + id), set = ctx.set, sets = [];
  const C = { dark: null, flat: null, bias: null, light: null, n: { dark: 1, flat: 1, bias: 1, light: 1 }, k: 1, master: 'mean', method: 'mean', align: 'whole', take: 'dark', div: 'bias', compare: 'none' };
  let now = null, kept = null, shown = null, thumb = null, wanted = 0;            // now: what is on screen, as a request that can be made again
  const byId = (id) => sets.find((s) => s.id === id) || null;

  // ---------------------------------------------------------------- the darkroom's worker
  let service = null, reqNo = 0; const waiting = new Map();
  function post(msg) {
    if (!service) {
      const got = (m) => { const w = waiting.get(m.id); if (!w) return; if (m.share !== undefined) { w.progress(m.share, m.words); return; } waiting.delete(m.id); m.cancelled ? w.no(null) : m.error ? w.no(new Error(m.error)) : w.ok(m.result); };
      let worker = null; try { worker = new Worker(new URL('./labworker.js', import.meta.url), { type: 'module' }); } catch (e) { worker = null; }
      if (worker) { worker.onmessage = (ev) => got(ev.data); worker.onerror = () => { for (const [, w] of waiting) w.no(new Error('the browser could not start the work')); waiting.clear(); }; service = (m) => worker.postMessage(m); }
      else { const ready = import('./labworker.js').then((x) => x.createService(got)); service = (m) => ready.then((f) => f(m)); }     // no workers: on the page
    }
    service(msg);
  }
  const ask = (op, args, progress = () => {}, keep = false) => new Promise((ok, no) => { const id = ++reqNo; waiting.set(id, { ok, no, progress }); post({ id, op, args, keep }); });      // keep: not dropped when another picture is wanted

  // ---------------------------------------------------------------- what is asked for
  const spec = () => ({ kind: set.region, cx: set.crop[0], cy: set.crop[1] });
  const regOf = (s) => regionOf(cameraById(s.camId), s.bin, spec());
  const fits = (a, b) => !a || !b || (a.camId === b.camId && a.bin === b.bin);
  const part = (t) => { const s = byId(C[t]); return s ? { frames: s.frames.slice(0, Math.min(C.n[t], s.frames.length)), method: C.master } : null; };
  /** The choices as lab.js reads them. */
  function cal() {
    const dark = part('dark'), bias = part('bias'), flat = part('flat');
    return { dark: C.take === 'dark' || C.take === 'scaled' ? dark : null, bias: C.take === 'bias' || C.take === 'scaled' ? bias : null, scaleDark: C.take === 'scaled', flat: C.div === 'none' ? null : flat, flatOffset: C.div === 'bias' ? bias : C.div === 'dark' ? dark : null };
  }
  const tidy = (s) => s.toFixed(s < 0.01 ? 4 : s < 1 ? 3 : 0).replace(/\.?0+$/, (m) => (m.includes('.') ? '' : m));
  const settings = (s) => `${s.type === 'bias' ? '' : tidy(s.exposure) + ' s · '}gain ${s.gain} · ${String(Math.round(s.tempC)).replace('-', '−')} °C${s.bin > 1 ? ` · bin ${s.bin}` : ''}`;
  const many = (s) => `${s.frames.length} ${s.frames.length === 1 ? TYPES[s.type][0].toLowerCase() : TYPES[s.type][1]}`;
  const setName = (s) => `Set ${s.no}: ${many(s)}`;
  const partWords = (t) => { const s = byId(C[t]), n = Math.min(C.n[t], s.frames.length); return `${n} ${n === 1 ? TYPES[t][0].toLowerCase() : TYPES[t][1]} of set ${s.no} (${settings(s)}), ${METHODS.find((m) => m[0] === C.master)[1].toLowerCase()}`; };
  function calWords(stage) {
    const c = cal(), out = []; if (stage < 1) return out;
    if (c.dark && c.bias) out.push(`Taken off: bias + dark scaled to the light's time. Dark: ${partWords('dark')}. Bias: ${partWords('bias')}`); else if (c.dark) out.push(`Dark taken off: ${partWords('dark')}`); else if (c.bias) out.push(`Bias taken off: ${partWords('bias')}`); else out.push('No dark or bias taken off');
    if (stage > 1) out.push(c.flat ? `Divided by the flat: ${partWords('flat')}${c.flatOffset ? `, less ${partWords(C.div)}` : ', nothing taken off it'}` : 'Not divided by a flat');
    return out;
  }
  /** The facts of a picture from the darkroom, on top of those of the frame it began with. */
  function metaFor(s, k, more) {
    const m = ctx.metaOf(s, k), r = regOf(s), avg = r.s;
    return { ...m, lab: true, pixUm: m.pixUm * avg, scale: m.scale * avg, crpix1: (m.crpix1 - 0.5 - r.x) / avg + 0.5, crpix2: (m.crpix2 - 0.5 - r.y) / avg + 0.5, noSky: s.type !== 'light', ...more,
      history: [...(more.history || []), ...(avg > 1 ? [`Pixels of one color averaged ${avg} x ${avg}`] : r.w < optics(s.camId, s.reducer, s.bin).wPx ? [`Part of the frame: ${r.w} x ${r.h} pixels from column ${r.x}, row ${r.y}`] : [])] };
  }
  const where = (s) => { const r = regOf(s); return r.s > 1 ? `whole frame, ${r.s} × ${r.s} averaged` : r.w < optics(s.camId, s.reducer, s.bin).wPx ? `part of the frame, ${r.W} × ${r.H} px` : `whole frame, ${r.W} × ${r.H} px`; };
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const NAMES = ['As taken', 'Dark taken off', 'Calibrated'];

  /** A request -> { op, args, meta }. what: { kind: 'frame', set, k } | { kind: 'master', t } | { kind: 'cal', stage } | { kind: 'stack' }. */
  function plan(what) {
    if (what.kind === 'frame') {
      const s = byId(what.set); if (!s) return null; const k = Math.min(what.k, s.frames.length - 1);
      return { op: 'frame', args: { d: s.frames[k], reg: regOf(s) }, name: 'As taken', meta: metaFor(s, k, { title: `${TYPES[s.type][0]} ${k + 1} of ${s.frames.length}`, sub: `set ${s.no} · ${settings(s)}`, file: `${s.name || TYPES[s.type][0]}_${s.type}_set${s.no}_${String(k + 1).padStart(3, '0')}`, imageType: `${TYPES[s.type][0]} Frame`, facts: [`<b>${TYPES[s.type][0]} frame</b>${s.name && s.type === 'light' ? ' of ' + esc(s.name) : ''} · ${settings(s)} · ${where(s)}`] }) };
    }
    if (what.kind === 'master') {
      const s = byId(C[what.t]); if (!s) return null; const m = part(what.t), w = `Master ${what.t}: ${partWords(what.t)}`;
      return { op: 'master', args: { m, reg: regOf(s) }, name: `Master ${what.t}`, meta: metaFor(s, 0, { title: `Master ${what.t}`, sub: `${m.frames.length} frame${m.frames.length === 1 ? '' : 's'} · ${settings(s)}`, frames: m.frames.length, stack: m.frames.length, file: `master_${what.t}_set${s.no}_${m.frames.length}`, imageType: `Master ${TYPES[what.t][0]}`, history: [w], facts: [`<b>${cap(esc(w))}</b> · ${where(s)}`] }) };
    }
    if (what.kind === 'mosaic') return planMosaic(what);
    const s = byId(C.light); if (!s) return null;
    for (const t of CAL) { const c = byId(C[t]); if (c && !fits(s, c) && (t !== 'bias' || C.take === 'bias' || C.take === 'scaled' || C.div === 'bias')) return { refuse: `Set ${c.no} (${TYPES[t][1]}) was taken with another camera or binning than set ${s.no}: the pixels do not match one to one.` }; }
    if (what.kind === 'cal') {
      const k = Math.min(C.k, s.frames.length) - 1, words = calWords(what.stage);
      return { op: 'calibrated', args: { d: s.frames[k], cal: cal(), stage: what.stage, reg: regOf(s) }, name: NAMES[what.stage], meta: metaFor(s, k, { title: `Light ${k + 1}: ${NAMES[what.stage].toLowerCase()}`, sub: `set ${s.no} · ${settings(s)}`, file: `${s.name || 'light'}_set${s.no}_${k + 1}_${['raw', 'dark', 'calibrated'][what.stage]}`, imageType: what.stage ? 'Calibrated Light' : 'Light Frame', history: words, facts: [`<b>Light ${k + 1} of set ${s.no}</b>${s.name ? ', ' + esc(s.name) : ''} · ${settings(s)} · ${where(s)}`, ...words.map(esc)] }) };
    }
    const n = Math.min(C.n.light, s.frames.length), words = calWords(2), how = METHODS.find((m) => m[0] === C.method)[1].toLowerCase(), align = { whole: 'lined up by the stars, to whole pixels', sub: 'lined up by the stars, between pixels', off: 'not lined up' }[C.align];
    return { op: 'stack', args: { lights: s.frames.slice(0, n), cal: cal(), options: { method: C.method, align: C.align, stage: 2 }, reg: regOf(s) }, name: `Stack of ${n}`, meta: metaFor(s, 0, { title: `Stack of ${n}`, sub: `${n} × ${tidy(s.exposure)} s · ${how}`, frames: n, stack: n, file: `${s.name || 'light'}_set${s.no}_stack${n}_${C.method}`, imageType: 'Master Light', history: [`Stack of ${n} lights of set ${s.no}: ${how}, ${align}`, ...words],
      facts: [`<b>${n} light${n === 1 ? '' : 's'} of set ${s.no}</b>${s.name ? ', ' + esc(s.name) : ''} · ${tidy(s.exposure * n)} s in all · ${how} · ${align} · ${where(s)}`, ...words.map(esc)] }) };
  }

  const calFits = (s) => { const c = cal(); return !!(c.dark || c.bias || c.flat) && !CAL.some((t) => C[t] && !fits(s, byId(C[t]))); };
  /** The panels of a job on one canvas (imaging/mosaic.js): what = { sets: [ids], how: 'one' | 'stack' | 'cal', name }. */
  function planMosaic(what) {
    const L = what.sets.map(byId).filter(Boolean); if (!L.length) return { refuse: 'The panels’ lights have been removed.' }; const s = L[0], reg = regionOf(cameraById(s.camId), s.bin, { kind: 'quick' }), k = reg.s * s.bin, scale = optics(s.camId, s.reducer, 1).scale * k;
    if (what.how === 'cal' && !calFits(s)) return { refuse: 'No dark, flat or bias frames of this camera and binning are chosen under Combine.' };
    const panels = L.map((x) => ({ lights: x.frames, pic: { centre: x.frames[0].centre, pa: x.frames[0].pa, scale, w: reg.W, h: reg.H, bayer: cameraById(s.camId).color ? cameraById(s.camId).bayer : null } })), g = mosaicCanvas(panels.map((p) => p.pic)), mid = raDecOf(g.centre);
    const count = new Set(L.map((x) => x.panel)).size, stage = { one: null, stack: 0, cal: 2 }[what.how], how = METHODS.find((m) => m[0] === C.method)[1].toLowerCase(), words = what.how === 'one' ? 'One light of each panel, as taken' : `Every panel’s lights stacked (${how}, lined up by the stars), ${what.how === 'cal' ? 'calibrated' : 'as taken'}`, partly = L.filter((x) => x.fields.length).length;
    const m = ctx.metaOf(s, 0), field = (n) => (n * g.scale / 60).toFixed(0) + '′';
    return { op: 'mosaic', args: { panels, stage, cal: cal(), options: { method: C.method, align: 'whole' }, reg }, name: 'Mosaic', meta: { ...m, lab: true, object: what.name, title: `Mosaic of ${count} panel${count === 1 ? '' : 's'}`, sub: `${what.name} · ${tidy(s.exposure)} s lights`, scale: g.scale, pixUm: m.pixUm * g.scale / m.scale, pa: g.pa, raJ: mid.ra * 15, decJ: mid.dec, crval1: mid.ra * 15, crval2: mid.dec, crpix1: g.w / 2 + 0.5, crpix2: g.h / 2 + 0.5, wDeg: g.w * g.scale / 3600, hDeg: g.h * g.scale / 3600, file: `${what.name}_mosaic_${count}`, imageType: 'Light Mosaic', pierSide: '',
      history: [words, 'Preview: panels placed by their coordinates, averaged where they overlap, backgrounds not evened out'], facts: [`<b>${esc(what.name)}</b> · ${words} · ${field(g.w)} × ${field(g.h)} at ${g.scale.toFixed(1)}″ a pixel`, 'A preview: placed by their coordinates, averaged where they overlap. Their backgrounds are not evened out, so seams may show.', ...(partly && ctx.edge(L) ? ['<span class="ob-warn">The bundled survey pictures cover only a part of this mosaic: outside them there are stars only, and the light of the object ends at the picture’s straight edge.</span>'] : [])] } };
  }

  /** Put a picture on screen; whatever was being made before is dropped. */
  async function show(what) {
    now = what; clearTimeout(soon); const me = ++wanted; let p = plan(what); if (!p) { now = null; render(); return; }
    render();
    if (p.refuse) { toast(p.refuse, { kind: 'warn', ms: 7000 }); ctx.viewer.working(); return; }
    if (reqNo) post({ op: 'cancel', upTo: reqNo });
    const busy = (share, words) => { if (me !== wanted) return; clearTimeout(slow); ctx.viewer.working(share, words); }, slow = setTimeout(() => busy(0, 'Working'), 250);
    if (ctx.narrow()) ctx.peek();
    const t0 = performance.now();
    try {
      const from = [what.set, C.light, ...(what.sets || [])].map(byId).filter((x) => x && x.ready); if (from.length) {      // a job's stars may still be on their way
        let got = 0; const tell = () => { if (got < from.length) busy(got / from.length, `Getting the faint stars: panel ${got + 1} of ${from.length}`); }, wait = setTimeout(tell, 250);
        await Promise.all(from.map((x) => x.ready.then(() => { if (++got > 0 && performance.now() - t0 > 250) tell(); }))); clearTimeout(wait); if (me !== wanted) return; p = plan(what); if (!p || p.refuse) return;      // (what is said about the picture depends on what they found)
      }
      const f = await ask(p.op, p.args, busy); if (me !== wanted) return;
      if (f.rejected) p.meta.facts.push(`${f.rejected.toLocaleString('en-US')} of ${f.used.toLocaleString('en-US')} numbers left out as outliers`);
      if (f.lost) p.meta.facts.unshift(`<span class="ob-warn">Too few stars found in ${f.lost} frame${f.lost === 1 ? '' : 's'} to line ${f.lost === 1 ? 'it' : 'them'} up.</span>`);
      const c = await other(p, busy); if (me !== wanted) return;
      shown = { f, name: p.name + (what.kind === 'stack' ? `, ${METHODS.find((m) => m[0] === C.method)[1].toLowerCase()}` : ''), light: p.args.lights || p.args.d && p.args.d.type === 'light' };
      ctx.viewer.showLab(f, p.meta, c && { ...c, mine: p.name });
      if (set.region !== 'crop' && what.kind !== 'master' && what.kind !== 'mosaic') setTimeout(() => { if (me === wanted) keepThumb(); }, 60);
    } catch (e) { if (e && me === wanted) { console.error(e); toast(`That could not be made (${e.message}).`, { kind: 'err' }); } }
    finally { clearTimeout(slow); if (me === wanted) { ctx.viewer.working(); render(); } }
  }
  /** The picture to compare with, as chosen. */
  async function other(p, busy) {
    if (C.compare === 'none' || (now.kind !== 'cal' && now.kind !== 'stack')) return null;
    if (C.compare === 'kept') return kept ? { frame: { ...kept.f }, label: kept.name } : null;
    const stage = +C.compare; if (now.kind === 'cal' && now.stage === stage) return null;
    const s = byId(C.light), k = now.kind === 'stack' ? 0 : Math.min(C.k, s.frames.length) - 1;
    return { frame: await ask('calibrated', { d: s.frames[k], cal: cal(), stage, reg: regOf(s) }, busy), label: now.kind === 'stack' ? `Light 1: ${NAMES[stage].toLowerCase()}` : NAMES[stage] };
  }
  let soon = 0; const again = (ms = 120) => { clearTimeout(soon); if (now) soon = setTimeout(() => show(now), ms); };
  const dependsOn = (t) => now && (now.kind === 'cal' || now.kind === 'stack' || (now.kind === 'master' && now.t === t));

  // ---------------------------------------------------------------- the map of the frame, with the part being worked on
  function keepThumb() { const cv = $('obfMap'), im = ctx.viewer.thumb(cv.width, cv.height); if (im) { thumb = im; map(); } }
  const mapSet = () => byId(now && now.set) || byId(C.light) || sets[sets.length - 1] || { camId: set.cam, bin: set.bin, reducer: set.reducer };
  function map() {
    const cv = $('obfMap'), g = cv.getContext('2d'), s = mapSet(), o = optics(s.camId, s.reducer, s.bin), H = Math.round(cv.width * o.hPx / o.wPx); if (cv.height !== H) { cv.height = H; thumb = thumb && thumb.height === H ? thumb : null; }
    g.fillStyle = '#0b0f16'; g.fillRect(0, 0, cv.width, H); if (thumb) g.putImageData(thumb, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, cv.width - 1, H - 1);
    if (set.region === 'crop') { const r = regOf(s), k = cv.width / o.wPx; g.strokeStyle = '#e8b86a'; g.lineWidth = 2; g.strokeRect(r.x * k + 1, r.y * k + 1, r.w * k - 2, r.h * k - 2); }
  }
  function placeCrop(cx, cy, done) { set.crop = [Math.max(0, Math.min(1, cx)), Math.max(0, Math.min(1, cy))]; map(); if (done) { ctx.save(); again(0); } }

  // ---------------------------------------------------------------- the tabs
  let listHtml = '', selKey = '';
  function render() {
    const list = sets.length ? sets.slice().reverse().map((s) => { const on = now && now.kind === 'frame' && now.set === s.id && shownIs(), n = s.frames.length; return `<div class="obf-set${on ? ' on' : ''}" data-set="${s.id}"><i class="obf-dot ${s.type}"></i><div class="obf-name"><b>${setName(s)}</b><span>${settings(s)}${s.name && s.type === 'light' ? ' · ' + esc(s.name) : ''}${s.dither ? ' · dithered' : ''}</span></div>${on && n > 1 ? `<span class="obf-nav"><button type="button" class="btn quiet ob-small" data-go="-1" aria-label="Frame before"${now.k ? '' : ' disabled'}>‹</button><span>${now.k + 1}/${n}</span><button type="button" class="btn quiet ob-small" data-go="1" aria-label="Next frame"${now.k < n - 1 ? '' : ' disabled'}>›</button></span>` : ''}${n === 1 || on ? `<button type="button" class="btn quiet ob-small" data-full title="The whole frame, every pixel">Whole</button>` : ''}${on ? '' : '<button type="button" class="btn quiet ob-small" data-look>Show</button>'}<button type="button" class="btn quiet ob-small obf-x" data-drop aria-label="Remove set ${s.no}" title="Remove this set">×</button></div>`; }).join('')
      : '<div class="ob-muted">No frames yet. Beside the button below, choose what to take (a light, dark, flat or bias frame) and how many.</div>';
    if (list !== listHtml) { listHtml = list; $('obfList').innerHTML = list; }
    const key = JSON.stringify(sets.map((s) => [s.id, s.frames.length])); $('obfNone').hidden = sets.some((s) => s.type === 'light'); $('obfAll').hidden = !sets.some((s) => s.type === 'light');
    if (key !== selKey) { selKey = key; for (const t of ['light', ...CAL]) { const L = sets.filter((s) => s.type === t); $('obfS_' + t).innerHTML = (L.length ? '' : `<option value="">none taken yet</option>`) + L.map((s) => `<option value="${s.id}">Set ${s.no}: ${settings(s).replace(/ · /g, ', ')}${s.panel ? ', panel ' + s.panel : ''}</option>`).join(''); } }
    for (const t of ['light', ...CAL]) { const s = byId(C[t]), e = $('obfS_' + t); e.value = s ? s.id : ''; e.disabled = !s; const N = $('obfN_' + t); N.disabled = !s; if (document.activeElement !== N) N.value = s ? String(Math.min(C.n[t], s.frames.length)) : '0'; }
    const L = byId(C.light); $('obfOf').textContent = L ? `of ${L.frames.length}` : ''; if (document.activeElement !== $('obfK')) $('obfK').value = String(L ? Math.min(C.k, L.frames.length) : 0);
    for (const b of ctx.body.querySelectorAll('[data-show]')) { b.disabled = !byId(C[b.dataset.show]); b.classList.toggle('on', !!now && now.kind === 'master' && now.t === b.dataset.show && shownIs()); }
    for (const b of ctx.body.querySelectorAll('[data-stage]')) b.classList.toggle('on', !!now && now.kind === 'cal' && now.stage === +b.dataset.stage && shownIs());
    $('obfStack').classList.toggle('on', !!now && now.kind === 'stack' && shownIs());
    for (const [id, k] of [['obfMaster', 'master'], ['obfTake', 'take'], ['obfDiv', 'div'], ['obfMethod', 'method'], ['obfAlign', 'align'], ['obfCompare', 'compare']]) $(id).value = C[k];
    $('obfCompare').querySelector('[value=kept]').disabled = !kept; $('obfKeep').disabled = !(shown && shownIs());
    $('obfRegion').value = set.region; const ms = mapSet(), r = regOf(ms), full = r.W * r.H;
    $('obfRegionT').innerHTML = set.region === 'crop' ? `${r.W} × ${r.H} pixels: drag the square to place it.` : set.region === 'small' ? (r.s > 1 ? `Each number is the mean of ${r.s} × ${r.s} pixels of one color: ${r.W} × ${r.H} in all.` : `${r.W} × ${r.H} pixels.`) : full > 4e6 ? `<span class="ob-warn">${r.W} × ${r.H}: a stack takes minutes and up to about ${Math.round((full * 4 * 6 + 2e8) / 1e8) / 10} GB of memory.</span>` : `${r.W} × ${r.H} pixels.`;
    map();
  }
  const shownIs = () => !!ctx.viewer && ctx.viewer.has() && ctx.viewer.inLab();

  function count(id, v) {
    const t = id === 'obfK' ? 'light' : id.slice(5), s = byId(C[t]); if (!s) return; const n = Math.max(1, Math.min(s.frames.length, Math.round(v)));
    if (id === 'obfK') { if (C.k === n) return; C.k = n; if (now && now.kind === 'cal') again(); } else { if (C.n[t] === n) return; C.n[t] = n; if (t === 'light' ? now && now.kind === 'stack' : dependsOn(t)) again(); }
    $(id).value = String(n);
  }
  function bind(holdRepeat, readNumber) {
    const b = ctx.body;
    $('obfList').addEventListener('click', (e) => {
      const row = e.target.closest('[data-set]'), btn = e.target.closest('button'); if (!row) return; const s = byId(row.dataset.set);
      if (btn && btn.dataset.drop !== undefined) { drop(s); return; }
      if (btn && btn.dataset.full !== undefined) { ctx.openFull(s, now && now.set === s.id ? now.k : 0); return; }
      if (btn && btn.dataset.go) { show({ kind: 'frame', set: s.id, k: Math.max(0, Math.min(s.frames.length - 1, now.k + +btn.dataset.go)) }); return; }
      show({ kind: 'frame', set: s.id, k: 0 });
    });
    for (const s of b.querySelectorAll('[data-show]')) s.addEventListener('click', () => show({ kind: 'master', t: s.dataset.show }));
    for (const s of b.querySelectorAll('[data-stage]')) s.addEventListener('click', () => show({ kind: 'cal', stage: +s.dataset.stage }));
    $('obfStack').addEventListener('click', () => show({ kind: 'stack' }));
    for (const t of ['light', ...CAL]) $('obfS_' + t).addEventListener('change', (e) => { C[t] = e.target.value; C.n[t] = byId(C[t]).frames.length; if (t === 'light') C.k = 1; if (dependsOn(t)) again(0); render(); });
    for (const [id, k, on] of [['obfMaster', 'master', () => now && now.kind !== 'frame'], ['obfTake', 'take', () => dependsOn()], ['obfDiv', 'div', () => dependsOn()], ['obfMethod', 'method', () => now && now.kind === 'stack'], ['obfAlign', 'align', () => now && now.kind === 'stack'], ['obfCompare', 'compare', () => dependsOn()]]) $(id).addEventListener('change', (e) => { C[k] = e.target.value; if (on()) again(0); render(); });
    $('obfKeep').addEventListener('click', () => { kept = shown; toast(`Set aside: ${kept.name}. Choose it under Compare.`); render(); });
    for (const x of b.querySelectorAll('[data-n]')) holdRepeat(x, () => { const e = $(x.dataset.n), t = x.dataset.n === 'obfK' ? C.k : C.n[x.dataset.n.slice(5)]; count(e.id, t + +x.dataset.dir); });
    for (const id of ['obfK', ...['light', ...CAL].map((t) => 'obfN_' + t)]) { $(id).addEventListener('change', (e) => { const r = readNumber(e.target.value); if (r.v !== undefined) count(id, r.v); e.target.blur(); render(); }); $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); }); }
    $('obfRegion').addEventListener('change', (e) => { set.region = e.target.value; ctx.save(); again(0); render(); });
    const cv = $('obfMap'), at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; let drag = false;
    cv.addEventListener('pointerdown', (e) => { if (set.region !== 'crop') return; drag = true; cv.setPointerCapture(e.pointerId); placeCrop(...at(e)); });
    cv.addEventListener('pointermove', (e) => { if (drag) placeCrop(...at(e)); });
    cv.addEventListener('pointerup', (e) => { if (drag) { drag = false; placeCrop(...at(e), true); } });
    cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || set.region !== 'crop') return; e.preventDefault(); e.stopPropagation(); placeCrop(set.crop[0] + 0.03 * d[0], set.crop[1] + 0.03 * d[1], true); });
    render();
  }
  function drop(s) {
    sets.splice(sets.indexOf(s), 1); for (const t of ['light', ...CAL]) if (C[t] === s.id) { const L = sets.filter((x) => x.type === t); C[t] = L.length ? L[L.length - 1].id : null; C.n[t] = L.length ? L[L.length - 1].frames.length : 1; }
    if (now && (now.set === s.id || now.kind === 'mosaic')) now = null; if (now) again(0); render();
  }
  return {
    bind, render, sets, show, ask,
    /** Make this set of lights the one that Combine works on. */
    choose(s) { C.light = s.id; render(); },
    /** Can lights be calibrated with what is chosen under Combine? */
    calNow: () => { const s = byId(C.light); return !!s && calFits(s); },
    /** What the frames of a set share, told to the darkroom once. */
    setup(key, s) { post({ op: 'setup', key, setup: s }); },
    /** A finished set joins the list, and is the one Combine uses from now on. */
    add(s) { sets.push(s); C[s.type] = s.id; C.n[s.type] = s.frames.length; if (s.type === 'light') { C.k = 1; const was = sets.slice(0, -1).reverse().find((x) => x.type === 'light'); if (was && (was.name !== s.name || was.camId !== s.camId || was.reducer !== s.reducer)) thumb = null; } render(); },
    /** The viewer shows a whole frame (not from the darkroom): keep a small copy for the map. */
    seen(s) { now = null; wanted++; if (s.type === 'light') keepThumb(); render(); },
    _state: () => ({ C, now, kept, sets }),
  };
}
