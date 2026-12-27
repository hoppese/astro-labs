// lab-link/index.js: carries one reading at a time from the planetarium to the guide that opened it, when the student presses
// Send. The student still measures: this only copies the number the angle tool, the object panel, the clock or the stopwatch shows,
// so that it is not typed again. Rows a running activity hides (js/labs/hidden.js) cannot be sent either.
//
// Two places: small buttons beside a reading (link.js sendButtons; only when a lab guide opened the page, by #lab=<id>&step=<id> or
// from an allowed address), and the card "Send to guide" in the Activities menu, always there. Transport: postMessage to the page that
// opened this one, only to an address on the list in message.js, never '*'; else a BroadcastChannel (tabs of the same site); and always the
// clipboard line. Nothing goes over the network. The page listens for no messages: where the reading landed is READ from the guide's page
// (window.labGuide.receipts), which the browser allows only when that page is on this same site.

import { state, on, eff, emit } from '../state.js';
import { cam } from '../camera.js';
import { getFrame } from '../skyframe.js';
import { getBodies } from '../ephem.js';
import { horToAzAlt, mulMV, toSph, mod, fmtRA, fmtDMS, fmtHA } from '../astro.js';
import { refEqj, refHorApparent, refKey, refName } from '../objects.js';
import { wallParts, fmtDate, fmtTime, fmtClock, zoneLabel } from '../timeutil.js';
import { measure, measured, fmtSep } from '../measure.js';
import { shownRows, riseSetOf } from '../info.js';
import { rowHidden, running, latitudeHidden } from '../labs/hidden.js';
import { marks, markText, pickedPair, gapText, wholeSecond } from '../labs/stopwatch.js';
import { rulerReading } from '../labs/squareon.js';
import { readings as notebookReadings } from '../notebook/host.js';
import { see } from '../notebook/seeing.js';
import { makeCard } from '../labs/dock.js';
import { esc } from '../labs/util.js';
import { toast } from '../xui.js';
import { deepPlace } from '../deepstars.js';
import { cmp } from '../labs/compare.js';
import { spectroPins } from '../labs/spectrograph.js';
import { link, peer, readLink, wanted, answers, room } from './link.js';
import { shownEvents } from '../labs/events.js';
import { memberOf } from '../labs/clusters.js';
import { lab, setLabStep } from '../labs/labs.js';
import { buildMessage, describe, encodeLine, isAllowed, FIXED_ORIGINS, CHANNEL, sepValue, firstNumber } from './message.js';

// ---- where and when ------------------------------------------------------------------------------------------------------------
/** The observer's place. "My location" (the browser's) is rounded to a tenth of a degree: a guide needs no more of where a student is. */
function siteOf(l = state.loc) {
  if (state.vantage) return null;                       // not on the Earth: extra.from says where
  const r = (v) => +v.toFixed(l.name === 'My location' ? 1 : 4);
  return { name: l.name, lat: latitudeHidden() ? null : r(l.lat), lon: r(l.lon) };
}
const jd = (ms) => +(ms / 86400000 + 2440587.5).toFixed(5);
const words = (ms, tz) => { const p = wallParts(ms, tz); return `${fmtDate(p)} ${fmtTime(p)} ${zoneLabel(ms, tz)}`; };

// ---- the readings there are now ----------------------------------------------------------------------------------------------------
// a row that follows a moon hour after hour keeps the unit it was first sent in: a table never turns from arcseconds to arcminutes half-way down
const unitOf = new Map();
/** Each: {id, group, name (in the card), show (its value, as text), r: the reading for buildMessage, at?: ms, loc?} */
/** A faint star's catalog place (J2000, degrees) goes with its reading: its name changes a few seconds after the click, when Gaia answers, and a guide must know it for the same star. */
const placesOf = ([a, b] = []) => ({ ...(a ? { place: a } : {}), ...(b ? { place2: b } : {}) });
function sepReadings(m, n, out) {
  const s = sepValue(m.sep, unitOf.get(n)), base = { object: m.from, object2: m.to }, at = placesOf(m.places), extra = { ...at, deg: +m.sep.toFixed(7), positionAngle: +m.pa.toFixed(3), ends: m.ends };
  const label = m.width ? `${m.from}, edge to edge` : m.label;
  out.push({ id: 'sep:' + n, group: 'Angle tool', name: label, show: fmtSep(m.sep), r: { kind: 'separation', label, ...s, ...base, extra } });
  out.push({ id: 'pa:' + n, group: 'Angle tool', name: `Position angle, ${label}`, show: m.pa.toFixed(m.sep < 5 / 60 ? 3 : 1) + '°', r: { kind: 'angle', label: `Position angle, ${label}`, value: +m.pa.toFixed(m.sep < 5 / 60 ? 3 : 1), unit: 'deg', ...base, extra: { ...at, deg: +m.sep.toFixed(7) } } });
}
let evKey = '', ev = null;
function events(ref, frame, eqj) {
  const key = `${refKey(ref)}|${Math.round(frame.timeMs / 300000)}|${frame.loc.lat}|${frame.loc.lon}`;
  if (key !== evKey) { evKey = key; ev = riseSetOf(ref, frame, eqj); }
  return ev;
}
// what the notebook's Record offers for the selected object: its key there -> kind, unit, and the words for the label
const FROM_NOTEBOOK = { dist: ['custom', 'au', 'Distance'], pc: ['custom', 'pc', 'Distance'], diam: ['angle', 'arcsec', 'Angular diameter'], lit: ['custom', '%', 'Illuminated'], poseast: ['position', 'arcsec', 'Moved east'], posnorth: ['position', 'arcsec', 'Moved north'],
  counts: ['custom', 'counts', 'Counts'], countsB: ['custom', 'counts', 'Counts, B filter'], countsG: ['custom', 'counts', 'Counts, G filter'], countsR: ['custom', 'counts', 'Counts, R filter'],
  elon: ['position', 'deg', 'Ecliptic longitude (J2000), as measured'], sunlon: ['position', 'deg', 'Ecliptic longitude of the Sun (J2000), as measured'], pin1: ['custom', 'nm', 'Wavelength, pin 1'], pin2: ['custom', 'nm', 'Wavelength, pin 2'] };

/** "Altitude" -> "altitude" after a name; "RA and Dec" and "c × z" stay. */
const small = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
function objectReadings(out) {
  const ref = state.selected; if (!ref || ref.kind === 'con') return;
  const frame = getFrame(), bodies = getBodies(frame), eqj = refEqj(ref, frame, bodies); if (!eqj) return;
  const name = refName(ref), group = 'Selected: ' + name, tz = state.loc.tz;
  // coordinates to the digits the object panel shows (js/info.js): no finer place than the student can read
  const fine = cam.fov < 0.5 && !(see.enabled && see.noise > 0), raDp = fine ? 3 : 1, decDp = fine ? 2 : 0, round = (v, step) => +(Math.round(v / step) * step).toFixed(7);
  const j = toSph(eqj), d = toSph(mulMV(frame.Mjd, eqj)), at = {};
  if (!rowHidden('RA / Dec')) { at.ra = mod(round(j.lon, 15 / 3600 / 10 ** raDp), 360); at.dec = round(j.lat, 1 / 3600 / 10 ** decDp); }
  if (!eff.space && !rowHidden('Az / Alt')) { const h = refHorApparent(ref, frame, bodies), a = h && horToAzAlt(h); if (a) { at.alt = round(a.alt, 1 / 3600); at.az = mod(round(a.az, 1 / 3600), 360); } }
  const add = (key, nm, show, r) => out.push({ id: 'obj:' + key, group, name: nm, show, r: { label: `${name}: ${small(nm)}`, object: name, ...at, ...r } });
  if (at.alt != null) {
    const refr = { refraction: !!eff.refraction };
    add('alt', 'Altitude', fmtDMS(at.alt), { kind: 'position', value: +at.alt.toFixed(4), unit: 'deg', extra: refr });
    add('az', 'Azimuth', fmtDMS(at.az, { sign: false }), { kind: 'position', value: +at.az.toFixed(4), unit: 'deg', extra: refr });
  }
  if (at.ra != null) { const t = `RA ${fmtRA(at.ra, raDp)}, Dec ${fmtDMS(at.dec, { dp: decDp })}`; add('radec', 'RA and Dec (J2000)', t, { kind: 'position', label: `${name}, J2000 position`, value: null, unit: null, extra: { text: t } }); }
  if (!rowHidden('RA / Dec (of date)')) { const v = round(d.lat, 1 / 3600 / 10 ** decDp); add('decd', 'Declination of date', fmtDMS(d.lat, { dp: decDp }), { kind: 'position', value: +v.toFixed(5), unit: 'deg', extra: { equinox: 'of date' } }); }
  { const t = shownRows.get('Size'), v = t && !/no data/.test(t) ? firstNumber(t) : null; if (v != null) add('size', 'Size (the longer way)', t, { kind: 'custom', value: v, unit: 'arcmin', extra: { note: t } }); }
  if (!rowHidden('Ecliptic lon / lat')) {
    const e = toSph(mulMV(frame.Mjt, eqj)), dp = fine ? 4 : running.id === 'precession-equinox' ? 3 : 2;
    add('eclon', 'Ecliptic longitude', e.lon.toFixed(dp) + '°', { kind: 'position', value: +e.lon.toFixed(dp), unit: 'deg', extra: { equinox: 'of date' } });
    add('eclat', 'Ecliptic latitude', e.lat.toFixed(dp).replace('-', '−') + '°', { kind: 'position', value: +e.lat.toFixed(dp), unit: 'deg', extra: { equinox: 'of date' } });
  }
  if (!state.vantage && !rowHidden('Hour angle')) { const ha = mod(frame.lst - d.lon / 15 + 12, 24) - 12; add('ha', 'Hour angle', fmtHA(ha), { kind: 'position', value: +ha.toFixed(4), unit: 'h' }); }
  for (const [row, key, nm, kind, unit] of [['Magnitude', 'mag', 'Magnitude', 'magnitude', 'mag'], ['Magnitude now', 'mag', 'Magnitude', 'magnitude', 'mag'], ['Redshift z', 'z', 'Redshift z', 'custom', null], ['c × z', 'cz', 'c × z', 'custom', 'km/s']]) {
    const t = shownRows.get(row), v = t && !/no data|nothing/.test(t) ? firstNumber(t) : null;
    if (v != null) add(key, nm, t, { kind, value: v, unit, extra: { note: t } });
  }
  if (!state.vantage) {
    const e = rowHidden('Rise / Set') && rowHidden('Transit') ? null : events(ref, frame, eqj);
    if (e) for (const [key, nm, row] of [['rise', 'Rises', 'Rise / Set'], ['transit', 'Transit (highest)', 'Transit'], ['set', 'Sets', 'Rise / Set']]) {
      if (e[key] == null || rowHidden(row)) continue;
      const p = wallParts(e[key], tz), t = `${fmtClock(e[key], tz)} ${zoneLabel(e[key], tz)}`;      // to the minute, as in the panel
      add(key, nm, t, { kind: 'rise-set', value: +(p.hour + p.minute / 60).toFixed(4), unit: 'h', extra: { event: key, eventTime: new Date(Math.floor(e[key] / 60000) * 60000).toISOString(), text: t, ...(key === 'transit' ? { transitAlt: +e.transitAlt.toFixed(1) } : {}) } });
    }
  }
}
function notebookOnes(out) {
  const ref = state.selected, name = ref && ref.kind !== 'con' ? refName(ref) : null;
  const own1 = (x) => +/^(sunlon|pin)/.test(x.key);      // the object's own first, under its name
  for (const x of notebookReadings().sort((a, b) => own1(a) - own1(b))) {
    const f = FROM_NOTEBOOK[x.key]; if (!f || x.value == null) continue;
    if (/^counts/.test(x.key) && !running.photometer) continue;
    if (/lon$/.test(x.key) && !running.lonErr) continue;                  // else the panel's own ecliptic longitude is there
    const own = !own1(x), v = +x.value; if (!Number.isFinite(v) || (own && !name)) continue;
    out.push({ id: 'nb:' + x.key, group: own ? 'Selected: ' + name : x.key === 'sunlon' ? 'The Sun' : 'Spectrograph', name: f[2], show: `${v.toLocaleString('en-US', { maximumFractionDigits: 7 })} ${f[1] === 'deg' ? '°' : f[1]}`.replace(' °', '°').replace(' %', '%'),
      r: { kind: f[0], label: own ? `${name}: ${small(f[2])}` : f[2], value: v, unit: f[1], object: own ? name : x.key === 'sunlon' ? 'Sun' : name } });
  }
}
export function currentReadings() {
  const out = [];
  for (const m of measure.list) { const s = measured(m.n); if (s) sepReadings(s, m.n, out); }
  objectReadings(out); notebookOnes(out);
  { const t = wholeSecond(state.timeMs), w = words(t, state.loc.tz); out.push({ id: 'clock', group: 'Clock', name: 'Date and time', show: w, at: t, r: { kind: 'time', label: 'Clock', value: jd(t), unit: 'd', extra: { scale: 'Julian Date', text: w, selected: state.selected && state.selected.kind !== 'con' ? refName(state.selected) : null } } }); }      // selected: the guide puts the time beside that object's readings
  // nth, count: this mark's place among the marks made where it was made, in order of time (a guide files second and third contact by it, not by the order of sending)
  marks.forEach((m, i) => { const here = marks.filter((q) => sameSite(q, m)).sort((a, b) => a.t - b.t), w = words(m.t, m.loc.tz), nm = `Mark ${i + 1}${m.label ? ': ' + m.label : ''}`; out.push({ id: 'mark:' + i, group: 'Stopwatch', name: nm, show: markText(m).time, at: m.t, loc: m.loc, fx: m.fx, r: { kind: 'time', label: nm, value: jd(m.t), unit: 'd', extra: { scale: 'Julian Date', text: w, mark: i + 1, nth: here.indexOf(m) + 1, count: here.length } } }); });
  { const p = pickedPair(); if (p) { const s = Math.abs(p[0].t - p[1].t) / 1000, [a, b] = p.map((m) => marks.indexOf(m) + 1), u = s < 7200 ? [s, 's'] : s < 172800 ? [+(s / 3600).toFixed(6), 'h'] : [+(s / 86400).toFixed(7), 'd'];
    out.push({ id: 'gap', group: 'Stopwatch', name: `Mark ${a} to mark ${b}`, show: gapText(p[0], p[1]), at: Math.max(p[0].t, p[1].t), loc: sameSite(p[0], p[1]) ? p[0].loc : undefined, r: { kind: 'time', label: `Mark ${a} to mark ${b}`, value: u[0], unit: u[1], object: p[0].label || null, object2: p[1].label || null, extra: { seconds: s, marks: [a, b], sites: p.map((m) => m.loc.name), start: new Date(Math.min(p[0].t, p[1].t)).toISOString(), end: new Date(Math.max(p[0].t, p[1].t)).toISOString() } } }); } }
  for (const e of shownEvents()) out.push({ id: 'ev:' + e.i, group: 'Events', name: e.name, show: e.text, at: e.t, r: { kind: 'time', label: e.name, value: jd(e.t), unit: 'd', object: e.name, extra: { scale: 'Julian Date', text: e.text } } });
  { const r = rulerReading(); if (r) out.push({ id: 'ruler', group: 'Earth seen square-on', name: 'Ruler', show: r.km.toLocaleString('en-US') + ' km', r: { kind: 'custom', label: `Ruler on the Earth, seen from ${r.from}`, value: r.km, unit: 'km', object: r.sites[0] || null, object2: r.sites[1] || null } }); }
  return out;
}
function sameSite(a, b) { return a.loc.lat === b.loc.lat && a.loc.lon === b.loc.lon; }
const find = (id) => currentReadings().find((x) => x.id === id) || null;

// ---- sending ----------------------------------------------------------------------------------------------------------------------------
let serial = 0;
/** The message for one reading. extra.id: a number for this sending alone, so that a guide can drop one that comes twice. It says nothing about the student. */
function messageFor(x) {
  const ring = running.id === 'clusters' && /^(obj|nb):/.test(x.id) ? memberOf(state.selected) : null;
  const own = /^(obj|nb):/.test(x.id) && !/^nb:(sunlon|pin)/.test(x.id) && state.selected && state.selected.kind === 'gaia' ? { place: deepPlace(state.selected) } : {};
  const extra = { ...x.r.extra, ...own, ...(running.id === 'clusters' && /^(obj|nb):/.test(x.id) ? { cluster: ring ? ring.cl.id : 'none' } : {}), id: `${Date.now().toString(36)}-${++serial}`, fx: { ...(x.fx || { aberration: !!state.fx.aberration, parallax: !!state.fx.parallax, properMotion: !!state.fx.properMotion, lightTime: !!state.lightTime, refraction: !!eff.refraction }), ...(cmp.obs2 && x.id.startsWith('sep:') ? { sunDisk: cmp.align === 'sun' } : {}), ...(/^nb:pin/.test(x.id) && spectroPins() ? { flat: spectroPins().flat } : {}) },      // sunDisk: Two observers, “Line up on: the Sun’s disk” (a shift against the stars is another number); flat: the spectrum was divided by the continuum, which moves its peak
    ...(state.vantage ? { from: state.surface ? `${state.vantage}, on the surface` : state.vantage === 'Above' ? 'high above the Sun' : state.vantage } : {}) };
  return buildMessage({ ...x.r, extra }, { lab: link.lab, step: link.step, timeMs: x.at ?? state.timeMs, site: siteOf(x.loc) });
}
/** 'guide': handed to the page that opened this one; 'channel': offered to other tabs of this site; null: neither can be done. */
export function post(m) {
  const p = peer();
  if (p && isAllowed(p.origin)) { try { p.win.postMessage(m, p.origin); return 'guide'; } catch (e) { /* closed meanwhile */ } }
  // the browser does not say who opened the page: only an address on the list can receive it (the browser drops the others)
  else if (p && p.origin == null && link.lab) for (const o of FIXED_ORIGINS) { try { p.win.postMessage(m, o); } catch (e) { /* closed meanwhile */ } }
  try { const c = new BroadcastChannel(CHANNEL); c.postMessage(m); setTimeout(() => c.close(), 500); return 'channel'; } catch (e) { return null; }
}
const keepUnit = (x) => { if (x.id.startsWith('sep:')) unitOf.set(+x.id.slice(4), x.r.unit); };
function send(id) {
  const x = find(id); if (!x) { gone(); return; }
  const m = messageFor(x), how = post(m), t = describe(m); keepUnit(x);
  answers.delete(id);
  if (how === 'guide') answered(m.extra.id, (a) => { const w = a ? a.text : `Sent: ${t}. Look in the guide: it files it, or asks you about it.`; toast(w, { ms: a && !a.ok ? 9000 : 5000, ...(a && !a.ok ? { kind: 'warn' } : {}) }); say(w); if (a) { if (Math.abs(state.timeMs - answeredAt) >= 1000) answers.clear(); answeredAt = state.timeMs; answers.set(id, { text: a.text, now: shownNow(x) }); room.add(id); emit('answer'); emit('measure'); } });
  else if (how) { toast(`Sent to any guide open in this browser: ${t}. If it is not there, use “Copy for the guide”.`, { ms: 6500 }); say(`Sent: ${t}. If it is not in the guide, use Copy.`); }
  else { toast('This browser cannot send it. Use “Copy for the guide” and paste it into the guide.', { ms: 6500, kind: 'warn' }); }
}
let answeredAt = 0; const shownNow = (x) => (x ? `${x.name}|${x.show}` : '');
/** The guide's answer to one sending: { ok, text }, or null when its page cannot be read (another site) or is an older one. */
function answered(id, done, tries = 12) {
  let r = null; try { const p = peer(), G = p && p.win.labGuide; if (!G || !G.receipts) tries = 0; else r = G.receipts.get(id); } catch (e) { tries = 0; }
  if (r && typeof r.text === 'string') done({ ok: r.ok === true, text: r.text.slice(0, 400) }); else if (tries > 0) setTimeout(() => answered(id, done, tries - 1), 60); else done(null);
}
const gone = () => toast('That reading is no longer there: the clock or the selection has changed.', { ms: 4200, kind: 'warn' });
function copy(id) {
  const x = find(id); if (!x) { gone(); return; }
  const m = messageFor(x), line = encodeLine(m), t = describe(m); keepUnit(x);
  const ok = () => { toast(`Copied: ${t}. Go to the guide and paste it there (Ctrl/Cmd + V), anywhere on the page.`, { ms: 6500 }); say(`Copied: ${t}`); };
  const byHand = () => { card.open(); const box = card.body.querySelector('.ll-line'); box.hidden = false; const i = box.querySelector('textarea'); i.value = line; i.focus({ preventScroll: true }); i.select(); toast('The browser did not allow copying. The line is in the box, selected: press Ctrl/Cmd + C.', { ms: 9000, kind: 'warn' }); };
  const old = () => {      // no clipboard API (a page without https)
    const ta = document.createElement('textarea'), had = document.activeElement; ta.value = line; ta.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(ta); ta.select();
    let done = false; try { done = document.execCommand('copy'); } catch (e) { done = false; }
    ta.remove(); if (had && had !== document.body && had.focus) had.focus({ preventScroll: true });
    if (done) ok(); else byHand();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(line).then(ok, old); else old();
}

// ---- the card -----------------------------------------------------------------------------------------------------------------------------
let card = null, sig = '', last = 0, trailing = 0;
const say = (t) => { const s = card.body.querySelector('.ll-say'); if (s) s.textContent = t; };
function render(force = false) {
  if (!card || !card.isOpen()) return;
  const now = performance.now();
  if (!force && now - last < 500) { if (!trailing) trailing = setTimeout(() => { trailing = 0; render(true); }, 520); return; }      // the last change is always shown
  last = now;
  const p = peer(), ready = p && (isAllowed(p.origin) || (p.origin == null && link.lab));
  const st = (ready ? 'A guide opened this page: Send puts a reading in its “Numbers sent here” box.' : 'No guide opened this page. Copy a reading and paste it into the guide’s “Paste a measurement” box. (Send reaches a guide open in another tab of this site.)') + (link.lab ? ` Guide: ${link.lab}${link.step ? `, step ${link.step}` : ''}.` : '');
  const box = card.body.querySelector('.ll-state'); if (box.textContent !== st) box.textContent = st;
  const list = currentReadings(), s = list.map((x) => x.id + '|' + x.group + '|' + x.name).join('\n'), L = card.body.querySelector('.ll-list');
  if (s !== sig) {      // the buttons are written again only when the list itself changes: one replaced between press and release never gets its click
    sig = s; let g = '', h = '';
    for (const x of list) { if (x.group !== g) { g = x.group; h += `<h4${/^Selected/.test(g) ? ' data-g="object"' : ''}>${esc(g)}</h4>`; }
      h += `<div class="ll-row" data-id="${esc(x.id)}"><span class="ll-n">${esc(x.name)}</span><span class="ll-v"></span><button type="button" class="ll-b" data-labsend="${esc(x.id)}" aria-label="Send ${esc(x.name)}">Send</button><button type="button" class="ll-b quiet" data-labcopy="${esc(x.id)}" aria-label="Copy ${esc(x.name)} for the guide">Copy</button></div>`; }
    const f = L.contains(document.activeElement) ? document.activeElement.dataset : null; L.innerHTML = h;
    if (f) { const k = f.labsend != null ? 'labsend' : 'labcopy', b = L.querySelector(`[data-${k}="${CSS.escape(f[k] || '')}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  L.querySelectorAll('.ll-row').forEach((r, i) => { const v = r.querySelector('.ll-v'); if (list[i] && v.textContent !== list[i].show) v.textContent = list[i].show; });
}
function openAt(group) {
  card.open(); render(true);
  const h = card.body.querySelector(`[data-g="${group}"]`), dock = card.root.parentElement;
  if (h && dock) dock.scrollTop += h.getBoundingClientRect().top - dock.getBoundingClientRect().top - 44;
}

/** Call once, with the other cards (js/labs/index.js). */
export function initLabLink() {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('../../css/lab-link.css', import.meta.url).href; document.head.appendChild(css);
  card = makeCard('lablink', 'Send to guide', { onOpen: () => render(true) });
  card.body.innerHTML = '<p class="ll-state hint"></p><div class="ll-line" hidden><label>The line for the guide<textarea readonly rows="3"></textarea></label></div><div class="ll-list"></div><p class="hint">Copy puts one line of text, starting with ASTROLAB1, on the clipboard. To send an angle, measure it first with the angle tool (R); for an object’s numbers, click the object.</p><div class="ll-say sr" role="status" aria-live="polite"></div>';
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-labsend], [data-labcopy], [data-labopen]'); if (!b) return;
    if (b.dataset.labsend != null) send(b.dataset.labsend); else if (b.dataset.labcopy != null) copy(b.dataset.labcopy); else openAt(b.dataset.labopen);
  });
  // a panel is written again as its numbers change: a Send button replaced between press and release would never get its click
  let down = null;
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-labsend]'); down = b && { b, id: b.dataset.labsend }; }, true);
  document.addEventListener('pointerup', (e) => { const d = down, b = e.target.closest && e.target.closest('[data-labsend]'); down = null; if (d && !d.b.isConnected && b && b.dataset.labsend === d.id) send(d.id); }, true);
  link.shown = (id) => shownNow(find(id));
  link.extra = () => notebookReadings().filter((x) => (x.key === 'poseast' || x.key === 'posnorth') && wanted(x.key) && x.value != null).map((x) => ({ name: x.key === 'poseast' ? 'Moved east' : 'Moved north', show: String(x.value).replace('-', '−') + '″' }));
  for (const e of ['frame', 'time', 'selection', 'measure', 'loc', 'lab']) on(e, () => render());
  on('time', () => { if (answers.size && Math.abs(state.timeMs - answeredAt) >= 1000) { answers.clear(); emit('measure'); } });      // (the event also comes when nothing moved)
  document.addEventListener('labs-cards', () => render());
  const clockButton = () => {
    if (!link.inline || document.getElementById('llClock')) return;
    const c = document.getElementById('clockBtn'), b = document.createElement('button');
    b.id = 'llClock'; b.type = 'button'; b.className = 'll-b ll-clock'; b.dataset.labsend = 'clock'; b.title = 'Send this date and time to the guide'; b.setAttribute('aria-label', 'Send to guide: this date and time');
    b.innerHTML = '<span>Send to</span> <span>guide</span>'; c.after(b); document.documentElement.classList.add('ll-inline');
  };
  clockButton();
  // the guide may point the same window at another step (only the # part of the address changes)
  window.addEventListener('hashchange', () => { const was = link.step; readLink(); if (link.at && link.step !== was && lab.current && lab.current.id === link.lab) setLabStep(link.at - 1); clockButton(); emit('selection'); emit('measure'); render(true); });
}
