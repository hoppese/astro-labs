// ui.js: the chrome around the sky: toolbar toggles, time bar and date editor, settings drawer
// (location, sky, mount, markings), menu and modals, keyboard shortcuts, read-out.

import { link } from './lab-link/link.js';
import { state, eff, on, emit, toggle, set, save, SHOW_DEFAULTS } from './state.js';
import { cam, setMount, lookAtHor, centerHor } from './camera.js';
import { getFrame } from './skyframe.js';
import { VANTAGES, MOON_PARENT, SURFACES, SITES, getBodies } from './ephem.js';
import { cities } from './catalog.js';
import { setNow, togglePlay, faster, slower, setRate, stepTime, setTime, rateLabel, rateWords, rateCap, SIDEREAL_DAY_MS, T_MIN, T_MAX } from './clock.js';
import { wallParts, wallToMs, zoneLabel, fmtDate, fmtTime, browserZone, zoneFromLongitude, dateProblem, daysInMonth } from './timeutil.js';
import { findCities } from './fuzzy.js';
import { readNumber, toast, selectAllOnFocus, initHold, isNarrow } from './xui.js';
import { fmtFov, fmtLat, fmtLon, azAltToHor, horToAzAlt } from './astro.js';
import { BORTLE_NAMES, BORTLE_NELM } from './render/sky.js';
import { centerOn, toggleTracking, select, stopTracking, flyTo } from './nav.js';
import { navKey } from './input.js';
import { latitudeHidden, running, stepHidden } from './labs/hidden.js';
import { keyReached, takesKeys } from './focus.js';
import { ICON, TICON } from './icons.js';
import { measure, toggleMeasure } from './measure.js';
import { aimAbove, homeAbove, orbitMode } from './orbitcam.js';
import { INFO_HTML, CREDITS_HTML } from './about.js';
import { deep, netUsable, netWhy, depthNow, deepSource } from './deepstars.js';
import { LAND_IDS, LAND_LABELS, LAND_DEFAULT, landId } from './landscape.js';
import { TELESCOPES, CAMERAS, MOSAIC_MAX, OVERLAP_MAX, scopeSpec, scopeValid, scopeReadout, mosaicReadout, scopePlan, planText, planScript, raHMS, decDMS, pinOf } from './scope.js';
import { scopeCentre } from './render/scope.js';
import { refName } from './objects.js';
import { jump } from './undo.js';

/** A finger: do not open the keyboard unasked. */
const touchy = () => window.matchMedia('(pointer: coarse)').matches;
const $ = (id) => document.getElementById(id);
// The button that opened a menu, drawer, box or dialog, when that was done from the keyboard: the focus goes back to it when the thing closes.
let from = null;
const openedBy = (b) => { from = keyReached(b) ? b : null; };
const giveBack = (root) => { const a = document.activeElement; if (!a || a === document.body || root.contains(a)) { (from && from.offsetParent ? from : $('sky')).focus({ preventScroll: true }); from = null; } };

// label, state.show key (or action), keyboard key
const TOOLS = [
  { key: 'conLines', label: 'Constellation lines', k: 'C' },
  { key: 'conNames', label: 'Constellation names', k: 'V' },
  { key: 'conBounds', label: 'Constellation boundaries', k: 'B' },
  { key: 'starNames', label: 'Star names', k: 'S' },
  { key: 'planetNames', label: 'Planet and moon names', k: 'P' },
  { key: 'dso', label: 'Deep-sky objects', k: 'D' },
  null,
  { key: 'eqGrid', label: 'Equatorial grid', k: 'E' },
  { key: 'azGrid', label: 'Alt-az grid', k: 'Z' },
  { key: 'meridian', label: 'Meridian', k: ';' },
  { key: 'equator', label: 'Celestial equator', k: '.' },
  { key: 'ecliptic', label: 'Ecliptic', k: ',' },
  null,
  { key: 'atmosphere', label: 'Atmosphere', k: 'A' },
  { key: 'refraction', label: 'Refraction', k: 'F', hidden: true },
  { key: 'ground', label: 'Ground', k: 'G' },
  { key: 'cardinal', label: 'Cardinal points', k: 'Q' },
  { key: 'orbits', label: 'Orbit lines (looking from space)', k: 'U', spaceOnly: true },
  { key: 'auGrid', label: 'Distance grid in au (solar-system view)', k: 'Y', spaceOnly: true },
  { key: 'mount', label: 'Equatorial mount', k: 'M', mount: true },
  null,
  { key: 'measure', label: 'Measure an angle', k: 'R', act: () => toggleMeasure(), isOn: () => measure.active },
];
const HOUR = 3600000, DAY = 86400000;
const STEPS = [['\u22121 s', -1000], ['+1 s', 1000], ['\u22121 min', -60000], ['+1 min', 60000],
  ['\u221230 min', -HOUR / 2], ['+30 min', HOUR / 2],
  ['\u22121 h', -HOUR], ['+1 h', HOUR], ['\u22121 day', -DAY], ['+1 day', DAY],
  ['\u22121 sid. d', -SIDEREAL_DAY_MS], ['+1 sid. d', SIDEREAL_DAY_MS], ['\u22121 week', -7 * DAY], ['+1 week', 7 * DAY],
  ['\u22121 month', 'm-1'], ['+1 month', 'm1'], ['\u22121 year', 'y-1'], ['+1 year', 'y1'],
  // labs: the Moon's months, Mars's year (Kepler), centuries (precession)
  ['\u22121 syn. mo', -29.530588853 * DAY], ['+1 syn. mo', 29.530588853 * DAY], ['\u22121 sid. mo', -27.321661547 * DAY], ['+1 sid. mo', 27.321661547 * DAY],
  ['\u22121 Mars yr', -686.9796 * DAY], ['+1 Mars yr', 686.9796 * DAY], ['\u2212100 yr', 'y-100'], ['+100 yr', 'y100']];

// Shift + N / E / S / W: face that point of the horizon (the horizon low in the view, the point at the bottom middle);
// Shift + Z: look straight up. The field of view is kept; tracking stops. Uses the local horizon wherever you stand
// (another body's surface too); ignored in the solar-system view.
const FACE = { N: 0, E: 90, S: 180, W: 270, Z: -1 };
function faceDirection(key) {
  if (orbitMode()) return;
  const az = FACE[key], alt = az < 0 ? 90 : Math.min(40, Math.max(2, cam.fov * 0.3));
  stopTracking();
  flyTo(azAltToHor(az < 0 ? 180 : az, alt), { dur: 600 });
}

export function initUI({ search }) {
  buildToolbar();
  buildTimeBar();
  buildDrawer();
  buildMenu();
  buildShortcuts(search);
  on('frame', updateReadout);
  on('follow', (say) => toast(say, { ms: 3000 }));      // T and the Track button (nav.js)
  syncAll();
}

// ---------- toolbar ----------
const runTool = (t) => {
  const r = t.act ? t.act() : t.mount ? switchMount() : toggle(t.key);
  // refraction has no button in the bar: say what F did (its state is also in the info panel's Az / Alt, "(no refraction)")
  if (t.key === 'refraction') toast(state.show.refraction ? 'Refraction on: low objects are lifted by the air (F switches it off).' : 'Refraction off: true positions, no lift by the air (F switches it on).', { ms: 2600 });
  return r;
};
function switchMount() { setMount(state.mount === 'eq' ? 'altaz' : 'eq', getFrame()); save(); emit('mount'); }
function buildToolbar() {
  const bar = $('toolbar');
  const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.appendChild(tip);
  for (const t of TOOLS) {
    if (t && t.hidden) continue;        // keyboard + drawer only
    if (!t) { const g = document.createElement('span'); g.className = 'gap'; bar.appendChild(g); continue; }
    const b = document.createElement('button');
    b.className = 'tool'; b.type = 'button'; b.dataset.key = t.key;
    b.innerHTML = ICON[t.key];
    b.setAttribute('aria-label', `${t.label} (${t.k})`);
    b.addEventListener('click', () => runTool(t));
    const show = () => { tip.innerHTML = `${t.label}<kbd>${t.k}</kbd>`; tip.hidden = false; const r = b.getBoundingClientRect(); const w = tip.offsetWidth;
      tip.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.top - tip.offsetHeight - 8) + 'px'; };
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(); });
    b.addEventListener('pointerleave', () => { tip.hidden = true; });
    b.addEventListener('blur', () => { tip.hidden = true; });
    bar.appendChild(b);
  }
  $('settingsBtn').innerHTML = ICON.settings;
  on('show', syncToggles); on('mount', syncToggles); on('measure', syncToggles);
}
function syncToggles() {
  document.querySelectorAll('.tool').forEach((b) => {
    const k = b.dataset.key;
    const t = TOOLS.find((x) => x && x.key === k);
    if (!t) return;
    b.setAttribute('aria-pressed', t.isOn ? t.isOn() : k === 'mount' ? state.mount === 'eq' : !!state.show[k]);
  });
  document.querySelectorAll('[data-show]').forEach((c) => { c.checked = !!state.show[c.dataset.show]; });
  document.querySelectorAll('#mountSeg button').forEach((b) => b.setAttribute('aria-checked', b.dataset.mount === state.mount));
  const lp = $('bortle').closest('.slider-row'); if (lp) lp.classList.toggle('dim', !state.show.atmosphere);
}

// ---------- time ----------
let lastClockText = '', lastZone = '', clockParts = null;
const putText = (n, s) => { if (n.data !== s) n.data = s; };
function buildTimeBar() {
  $('tSlower').innerHTML = TICON.slower; $('tFaster').innerHTML = TICON.faster; $('tNow').innerHTML = TICON.now;
  $('tSlower').addEventListener('click', () => { slower(); rateNotice(); });
  $('tFaster').addEventListener('click', () => { faster(); rateNotice(); });
  $('tPlay').addEventListener('click', () => { togglePlay(); rateNotice(); });
  $('tNow').addEventListener('click', jumpNow);
  const pop = $('timePop');
  const openPop = (open) => { pop.hidden = !open; draft = false; dateMsg(''); if (open) { fillEditor(true); (touchy() ? $('timeClose') : $('dtYear')).focus({ preventScroll: true }); } };
  $('clockBtn').addEventListener('click', () => { if (pop.hidden) openedBy($('clockBtn')); openPop(pop.hidden); });
  $('timeClose').addEventListener('click', () => { giveBack(pop); openPop(false); });
  $('dtNow').addEventListener('click', jumpNow);
  $('dtUtc').addEventListener('change', () => { draft = false; dateMsg(''); fillEditor(true); });
  // on a phone the box is a strip below the sky (css: .timepop at 560 px): the steps in two rows, the boxes for typing behind a button
  $('dtType').addEventListener('click', () => { const o = pop.classList.toggle('typing'); $('dtType').setAttribute('aria-expanded', String(o)); });
  initHold();
  const sb = $('stepBtns');
  for (const [label, d] of STEPS) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.hold = ''; b.title = 'Hold to keep going';
    on('lab', () => { b.hidden = stepHidden(label); });      // the size of this step is what the lab measures
    const go = () => {
      if (typeof d === 'number') stepTime(d);
      else {
        const p = wallParts(state.timeMs, state.loc.tz), n = parseInt(d.slice(1), 10);
        let y = p.year, mo = p.month;
        if (d[0] === 'y') y += n; else { mo += n; if (mo < 1) { mo = 12; y--; } if (mo > 12) { mo = 1; y++; } }
        const day = monthDay && monthDay.t === state.timeMs ? monthDay.day : p.day;      // a month after 31 January is the last of February, and a month after that the 31st of March again
        setTime(wallToMs(y, mo, Math.min(day, daysInMonth(y, mo)), p.hour, p.minute, p.second, state.loc.tz)); monthDay = { t: state.timeMs, day };
        emit('progress', 'clock');      // (a step of the clock, as stepTime says for the others: js/labs/stepback.js)
      }
    };
    b.addEventListener('click', go); on('step-date', (l) => { if (l === label) go(); });      // (the activity's card has the steps it asks for)
    sb.appendChild(b);
  }
  const apply = () => {
    const int = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value)), y = int('dtYear'), mo = int('dtMonth'), d = int('dtDay');
    const t = /^(\d\d):(\d\d)(?::(\d\d))?/.exec($('dtTime').value);
    const bad = dateProblem(y, mo, d) || (t ? '' : 'Type the whole time: hours, minutes and seconds.');
    draft = !!bad; dateMsg(bad ? bad + ' The clock has not been changed.' : '');
    if (bad) return;                      // what was typed stays in the boxes until it is right (fillEditor)
    jump('Changed the date', () => setTime(wallToMs(y, mo, d, +t[1], +t[2], +(t[3] || 0), editZone())), { kind: 'progress', merge: 'date' });      // box by box: one undo
  };
  selectAllOnFocus($('timePop'), '#dtYear, #dtMonth, #dtDay');      // typing a year replaces the old one (it is never rewritten while typing)
  for (const id of ['dtYear', 'dtMonth', 'dtDay', 'dtTime']) { $(id).addEventListener('change', apply); $(id).addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); }
  for (const b of [sb, $('dtNow'), $('tNow')]) b.addEventListener('click', () => { draft = false; if (state.timeMs > T_MIN && state.timeMs < T_MAX) dateMsg(''); fillEditor(true); });
  on('clock-end', () => dateMsg(`The clock runs from the year −3000 to the year 3000: it stopped at the ${state.timeMs <= T_MIN ? 'first' : 'last'} moment of that span.`));
  on('rate', syncRate); on('selection', syncRate); on('time', () => { updateClock(true); }); on('tick', () => updateClock(false)); on('loc', () => updateClock(true));
  setInterval(() => updateClock(false), 500);
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !isNarrow() && !pop.contains(e.target) && !$('clockBtn').contains(e.target) && !(e.target.closest && e.target.closest('.nbpanel, .measurepanel, .labsdock, .infopanel, .nb-dialog'))) openPop(false); });      // open across the notebook's Record, the lab cards (Corrections, Stopwatch, the step card) and the object panel: step, Record, step… (only the sky, the bar, × or Escape close it)
}
let monthDay = null;             // the day of the month a run of month steps began on
let draft = false;               // the date box holds something typed that is not a date
function dateMsg(text) { const m = $('dtMsg'); m.textContent = text; m.hidden = !text; }
/** J, L, K, 7 and the transport buttons say what the clock now does, in words, wherever the rate label is too small or hidden (a phone). */
export function rateNotice() {
  const r = state.rate, back = r < 0;
  toast(!state.playing ? 'Clock stopped. (7 or ▶ runs it again.)'
    : Math.abs(r) === 1 ? (back ? 'Clock running BACKWARDS at real time. (J: faster backwards; L: forward; 7 stops.)' : 'Clock running forward at real time. (L faster, J slower, 7 stops.)')
      : `Clock ${rateLabel()}: ${rateWords().replace(', backwards', '')}${back ? ', BACKWARDS' : ''}. (7 stops.)`, { ms: 2200, kind: back ? 'warn' : '' });
}
function syncRate() {
  $('tPlay').innerHTML = state.playing ? TICON.pause : TICON.play;
  const r = $('rateLabel'); r.textContent = rateLabel();
  // plain words under the figure once it is too large to mean anything
  if (state.playing && Math.abs(state.rate) >= 1000) { const w = document.createElement('small'); w.textContent = rateWords().replace('about ', '≈ ').replace(' per second', '/s').replace(', backwards', ''); r.appendChild(w); }
  r.classList.toggle('rt', state.playing && state.rate === 1);
  r.classList.toggle('rev', state.playing && state.rate < 0);      // running backwards: its own color, never only a small minus sign
  r.classList.toggle('paused', !state.playing);
  r.title = state.playing ? (state.rate === 1 ? 'Real-time rate' : `Time runs ${rateWords()} (${rateLabel()} real time)`) : 'Time is paused';
}
function updateClock(force) {
  const tz = state.loc.tz, p = wallParts(state.timeMs, tz);
  const text = fmtDate(p) + fmtTime(p);
  if (text === lastClockText && !force) return;
  lastClockText = text;
  if (!clockParts) {
    const node = (el) => { el.textContent = ''; return el.appendChild(document.createTextNode('')); }, wd = document.createElement('span'); wd.className = 'wd';
    $('clockDate').textContent = ''; $('clockDate').appendChild(wd);
    clockParts = { wd: node(wd), date: $('clockDate').appendChild(document.createTextNode('')), time: node($('clockTime')), tz: node($('clockTz')) };
  }
  // text nodes are changed in place, and only when they differ: the bar is not rebuilt sixty times a second
  putText(clockParts.wd, p.weekday + ' '); putText(clockParts.date, fmtDate(p)); putText(clockParts.time, fmtTime(p));
  // the bar has little room: "UTC+2:05:09 LMT" there, the words in the editor and the tooltip
  const zl = zoneLabel(state.timeMs, tz);
  if (zl !== lastZone) { lastZone = zl; putText(clockParts.tz, zl.replace(' (local mean time)', ' LMT')); $('clockTz').title = zl; }
  if (!$('timePop').hidden) fillEditor(false);
}
/** The boxes of the editor hold the place's time, or UTC when its tick is on (a table of contacts is in UTC). */
const editZone = () => ($('dtUtc').checked ? 'UTC' : state.loc.tz);
function fillEditor(force) {
  const tz = editZone(), p = wallParts(state.timeMs, tz);
  const active = document.activeElement;
  const put = (id, v) => { if (force || active !== $(id)) $(id).value = v; };
  if (!draft || force) { put('dtYear', p.year); put('dtMonth', p.month); put('dtDay', p.day); put('dtTime', fmtTime(p)); }
  // the note's place is kept when it is not needed: the step buttons never move under the pointer as the date crosses 1582
  $('calNote').style.visibility = state.timeMs >= Date.UTC(1582, 9, 15) ? 'hidden' : '';
  $('timeTz').textContent = zoneLabel(state.timeMs, tz);
  // the other of the two clocks, for comparison
  const q = wallParts(state.timeMs, state.loc.tz); $('timeUtc').textContent = $('dtUtc').checked ? `${fmtDate(q)} ${fmtTime(q)} ${zoneLabel(state.timeMs, state.loc.tz).replace(' (local mean time)', ' LMT')}` : new Date(state.timeMs).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

// ---------- drawer: location, sky, mount, markings ----------
const CHECKS = [['starNames', 'Star names', 'S'], ['planetNames', 'Planet names', 'P'], ['conLines', 'Constellation lines', 'C'], ['conNames', 'Constellation names', 'V'],
  ['conBounds', 'Boundaries', 'B'], ['dso', 'Deep-sky objects', 'D'], ['eqGrid', 'Equatorial grid', 'E'], ['azGrid', 'Alt-az grid', 'Z'],
  ['meridian', 'Meridian', ';'], ['equator', 'Celestial equator', '.'], ['ecliptic', 'Ecliptic', ','], ['cardinal', 'Cardinal points', 'Q'], ['orbits', 'Orbits (looking from space)', 'U'], ['auGrid', 'Distance grid in au (solar-system view)', 'Y']];
const PRESETS = [['Dark site', 2], ['Rural', 4], ['Suburban', 6], ['City', 8]];

export function openDrawer(open, section) {
  $('drawer').hidden = !open;
  if (open) { fillLocation(); (section ? $(section) : $('drawerClose')).scrollIntoView({ block: 'start' }); (section === 'secLocation' && !touchy() ? $('citySearch') : $('drawerClose')).focus({ preventScroll: true }); }
}
function buildDrawer() {
  $('settingsBtn').addEventListener('click', () => { if ($('drawer').hidden) openedBy($('settingsBtn')); openDrawer($('drawer').hidden); });
  $('drawerClose').addEventListener('click', () => { giveBack($('drawer')); openDrawer(false); });
  $('placeBtn').addEventListener('click', () => { openedBy($('placeBtn')); openDrawer(true, 'secLocation'); });
  const box = $('showChecks');
  for (const [key, label, k] of CHECKS) {
    const l = document.createElement('label'); l.className = 'check';
    l.innerHTML = `<input type="checkbox" data-show="${key}"> ${label} <span class="k">${k}</span>`;
    box.appendChild(l);
  }
  document.querySelectorAll('[data-show]').forEach((c) => c.addEventListener('change', () => toggle(c.dataset.show, c.checked)));
  document.querySelectorAll('#mountSeg button').forEach((b) => b.addEventListener('click', () => { if (state.mount !== b.dataset.mount) switchMount(); }));
  const bortle = $('bortle');
  bortle.addEventListener('input', () => set('bortle', +bortle.value));
  const pr = $('bortlePresets');
  for (const [label, v] of PRESETS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.v = v; b.addEventListener('click', () => set('bortle', v)); pr.appendChild(b); }
  on('bortle', syncBortle);
  // the landscape round the horizon (js/landscape.js): a menu next to the Ground switch
  const ls = $('landSel');
  ls.innerHTML = LAND_IDS.map((id) => `<option value="${id}">${LAND_LABELS[id]}</option>`).join('');
  ls.addEventListener('change', () => { set('land', ls.value); if (!state.show.ground) toggle('ground', true); });
  const syncLand = () => {
    const id = landId(state.land) || LAND_DEFAULT;
    if (![...ls.options].some((o) => o.value === id)) ls.insertAdjacentHTML('beforeend', `<option value="${id}">${LAND_LABELS[id] || id}</option>`);      // a landscape defined from data
    ls.value = id;
    $('landHint').textContent = eff.onSurface ? (id === 'flat' ? 'Standing on another world: flat ground on the mathematical horizon.' : 'Standing on another world: bare ground in its own color, low rises and no plants (choose None for a flat horizon).')
      : 'Hills and trees only hide what is behind them: altitudes and rising and setting times are always for the flat, mathematical horizon.';
  };
  on('land', syncLand); on('loc', syncLand); on('lab', syncLand); syncLand();
  buildScope();
  $('lightTimeChk').addEventListener('change', (e) => set('lightTime', e.target.checked));
  on('lightTime', () => { $('lightTimeChk').checked = state.lightTime; });      // also switched from Labs > Corrections

  // location
  const cs = $('citySearch');
  cs.addEventListener('input', () => { locMsg(''); fillCities(); });
  cs.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = $('cityList').querySelector('button'); if (b) b.click(); } else if (e.key === 'Escape' && cs.value) { e.preventDefault(); cs.value = ''; fillCities(); e.stopPropagation(); return; } if (e.key !== 'Escape') e.stopPropagation(); });
  $('cityList').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const c = cities[+b.dataset.i];
    setLocation({ name: c.name, region: c.region, lat: c.lat, lon: c.lon, elev: 0, tz: c.tz });
    if (cs.value) { cs.value = ''; fillCities(); }          // the choice is made: show the whole list again
    locMsg('');
  });
  // Enter in a coordinate box applies the coordinates
  for (const id of ['latIn', 'lonIn']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('locApply').click(); } });
  $('locApply').addEventListener('click', () => {
    const q = readPlace($('latIn').value, $('lonIn').value);
    if (q.err) return locMsg(q.err, true);
    const { lat, lon } = q;
    const near = nearestCity(lat, lon);
    setLocation({ name: `${fmtLat(lat)}, ${fmtLon(lon)}`, region: 'Custom location', lat, lon, elev: 0, tz: near && near.d < 1.5 ? near.c.tz : zoneFromLongitude(lon) });
    locMsg(near && near.d < 1.5 ? `Using the time zone of ${near.c.name}.` : 'Time zone estimated from the longitude (whole hours).');
  });
  $('locGeo').addEventListener('click', () => {
    if (!navigator.geolocation) return locMsg('This browser cannot share a location.', true);
    locMsg('Asking the browser for your location…');
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = +pos.coords.latitude.toFixed(3), lon = +pos.coords.longitude.toFixed(3);
      setLocation({ name: 'My location', region: `${fmtLat(lat)}, ${fmtLon(lon)}`, lat, lon, elev: Math.max(0, Math.round(pos.coords.altitude || 0)), tz: browserZone() });
      locMsg('Location set from the browser, with this device’s time zone.');
    }, (err) => locMsg(err.code === 1 ? 'Location permission was declined.' : 'Could not get a location.', true), { timeout: 12000, maximumAge: 600000 });
  });
  $('resetShow').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Really reset? Click again'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Reset display to defaults'; }, 3500); return; }
    delete b.dataset.sure; b.textContent = 'Reset display to defaults';
    jump('Reset the display', resetDisplay);
  });
  function resetDisplay() {
    Object.assign(state.show, SHOW_DEFAULTS); state.bortle = 4; state.lightTime = true; state.land = LAND_DEFAULT;
    state.scope.on = false; state.scope.pin = null; state.scope.mc = 1; state.scope.mr = 1; emit('scope');      // (the telescope and camera chosen stay; a mosaic goes back to one frame)
    for (const k of Object.keys(state.fx)) { state.fx[k] = k !== 'earthShadow'; emit('fx', k); }
    if (state.mount !== 'altaz') switchMount();
    save(); emit('show'); emit('bortle'); emit('lightTime', true); emit('land'); emit('display-reset');
  }
  // where the observer is: on the Earth (the place below), or floating at the center of another body
  {
    const sel = $('vantageSel'), moons = VANTAGES.filter((id) => MOON_PARENT[id]), rest = VANTAGES.filter((id) => !MOON_PARENT[id] && id !== 'Above');
    sel.innerHTML = '<option value="">the Earth (the place below)</option><option value="Above">high above the Sun (the solar system)</option><optgroup label="Floating in space at">' + rest.map((id) => `<option value="${id}">${id === 'Sun' || id === 'Moon' ? 'the ' + id : id}</option>`).join('') +
      '</optgroup><optgroup label="At a moon">' + moons.map((id) => `<option value="${id}">${id} (${MOON_PARENT[id]})</option>`).join('') + '</optgroup>';
    sel.addEventListener('change', () => jumpVantage(sel.value || null));
    $('aboveSel').addEventListener('change', (e) => { state.aboveAU = +e.target.value; emit('loc'); aimAbove(); });
    $('aboveHome').addEventListener('click', () => { select(null); homeAbove(); });
    // standing on the body instead of floating at its center
    $('surfOn').addEventListener('change', (e) => jump(e.target.checked ? 'Stood on ' + the(state.vantage) : 'Left the ground of ' + the(state.vantage), () => setSurface(e.target.checked ? defaultSite(state.vantage) : null)));
    $('surfSite').addEventListener('change', (e) => { const s = sitesFor(state.vantage)[+e.target.value]; if (s) jump('Moved on ' + the(state.vantage), () => setSurface({ lat: s[1], lon: s[2] })); });
    const go = () => {
      const r = readPlace($('surfLat').value, $('surfLon').value), m = $('surfMsg');
      m.hidden = !r.err; m.textContent = r.err || '';
      if (!r.err) jump('Moved on ' + the(state.vantage), () => setSurface({ lat: r.lat, lon: r.lon }));
    };
    $('surfGo').addEventListener('click', go);
    for (const id of ['surfLat', 'surfLon']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }
  on('loc', () => { fillLocation(); syncPlace(); });
  on('lab', () => { fillLocation(); syncPlace(); });        // a lab may hide the latitude (labs/hidden.js)
}
// the telescope and camera frame (js/scope.js; drawn by render/scope.js): its own group in the drawer
function buildScope() {
  const sc = state.scope, opt = (v, t) => `<option value="${v}">${t}</option>`;
  $('scopeTel').innerHTML = TELESCOPES.map((t) => opt(t.id, t.label)).join('') + opt('custom', 'Custom…');
  $('scopeCam').innerHTML = CAMERAS.map((c) => opt(c.id, `${c.label} (${c.w} × ${c.h}, ${c.pix} µm)`)).join('') + opt('custom', 'Custom…') + opt('field', 'Custom field…');
  const changed = () => { save(); emit('scope'); };
  $('scopeOn').addEventListener('change', (e) => { sc.on = e.target.checked; changed(); });
  $('scopeTel').addEventListener('change', (e) => { sc.tel = e.target.value; sc.on = true; changed(); });
  $('scopeCam').addEventListener('change', (e) => { sc.cam = e.target.value; sc.on = true; changed(); });
  // typed numbers: each box is read when it is left (or on Enter); a number that cannot be right is refused with a word why
  const BOX = { scopeFocal: ['focal', 'focal length', 10, 100000], scopeAp: ['aperture', 'aperture', 0, 10000], scopeCw: ['cw', 'width in pixels', 1, 100000], scopeCh: ['ch', 'height in pixels', 1, 100000],
    scopePix: ['pix', 'pixel size', 0.1, 100], scopeFw: ['fw', 'width', 0.01, 5000], scopeFh: ['fh', 'height', 0.01, 5000] };
  for (const [id, [k, what, lo, hi]] of Object.entries(BOX)) {
    const box = $(id);
    box.addEventListener('change', () => {
      const r = readNumber(box.value), m = $('scopeMsg');
      const err = k === 'aperture' && r.empty ? '' : r.empty ? `Type the ${what}.` : r.err ? r.err : r.v < lo || r.v > hi ? `The ${what} must be between ${lo} and ${hi.toLocaleString('en-US')}.` : '';
      m.hidden = !err; m.textContent = err;
      if (err) return;
      sc[k] = r.empty ? 0 : r.v; sc.on = true; changed();
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') box.dispatchEvent(new Event('change')); });
  }
  const setPa = (v) => { sc.pa = Math.round(((v % 360) + 360) % 360 * 10) / 10; sc.on = true; changed(); };
  $('scopePa').addEventListener('input', (e) => setPa(+e.target.value));
  $('scopePaIn').addEventListener('change', (e) => { const r = readNumber(e.target.value.replace('°', '')); if (r.empty || r.err) { e.target.value = sc.pa; return; } setPa(r.v); });
  $('scopePaIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.dispatchEvent(new Event('change')); });
  // mosaic: columns and rows (1 x 1: a single frame), overlap in percent
  const nums = Array.from({ length: MOSAIC_MAX }, (_, i) => opt(i + 1, i + 1)).join('');
  $('scopeMc').innerHTML = nums; $('scopeMr').innerHTML = nums;
  $('scopeMc').addEventListener('change', (e) => { sc.mc = +e.target.value; sc.on = true; changed(); });
  $('scopeMr').addEventListener('change', (e) => { sc.mr = +e.target.value; sc.on = true; changed(); });
  $('scopeOv').addEventListener('change', (e) => {
    const r = readNumber(e.target.value.replace('%', '')), m = $('scopeMsg');
    const err = r.empty ? 'Type the overlap.' : r.err ? r.err : r.v < 0 || r.v > OVERLAP_MAX ? `The overlap must be between 0 and ${OVERLAP_MAX}%.` : '';
    m.hidden = !err; m.textContent = err;
    if (err) return;
    sc.ov = Math.round(r.v * 10) / 10; sc.on = true; changed();
  });
  $('scopeOv').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.dispatchEvent(new Event('change')); });
  // the panel list: J2000 places of the panels now, to carry to the telescope (as text, or as a script for TheSkyX Professional)
  const plan = () => {
    const f = getFrame(), c = scopeCentre(f, getBodies(f)), b = f.beta;
    const ref = !sc.pin && (state.selected && state.selected.kind !== 'con' ? state.selected : state.tracking && state.trackRef && state.trackRef.kind !== 'con' ? state.trackRef : null);
    const when = new Date(state.timeMs).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    const v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], r = Math.hypot(v[0], v[1], v[2]);      // aberration taken out: a catalogue (J2000) place
    return scopePlan(sc, [v[0] / r, v[1] / r, v[2] / r], ref ? refName(ref) : '', when);
  };
  const fillList = () => {
    if (!$('scopeListModal').classList.contains('show')) return;
    if (!scopeValid(sc)) { $('scopeListHead').textContent = 'This frame is too big to draw (over 90°).'; $('scopeTable').innerHTML = ''; return; }
    const P = plan(), one = P.panels.length === 1;
    $('scopeListHead').textContent = `${P.name ? P.name + ', ' : ''}${one ? 'one frame' : `${P.cols} × ${P.rows} = ${P.panels.length} panels, ${P.ov}% overlap`}; ${P.spec.telLabel}, ${P.spec.camLabel}; camera angle ${P.pa}°. ` +
      `Positions J2000, for ${P.when}. Angle: each panel’s position angle (top side, from north through east).`;
    $('scopeTable').innerHTML = '<thead><tr><th>Panel</th><th>RA (J2000)</th><th>Dec (J2000)</th><th>Angle</th></tr></thead><tbody>' +
      P.panels.map((p) => `<tr><td>${p.n}</td><td>${raHMS(p.ra)}</td><td>${decDMS(p.dec)}</td><td>${(Math.round(p.pa * 10) / 10 % 360).toFixed(1)}°</td></tr>`).join('') + '</tbody>';
  };
  $('scopeList').addEventListener('click', () => { $('scopeListModal').classList.add('show'); fillList(); $('scopeListModal').querySelector('.close').focus(); });
  const copy = (text, what) => {
    const ok = () => toast(`Copied ${what}.`, { ms: 2600 });
    const fallback = () => {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(ta); ta.select();
      let done = false; try { done = document.execCommand('copy'); } catch (e) { done = false; }
      ta.remove();
      if (done) ok(); else toast('The browser did not allow copying.', { ms: 5000, kind: 'warn' });
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
  };
  $('scopeCopyTsx').addEventListener('click', () => { fillList(); if (scopeValid(sc)) copy(planScript(plan()), 'the script for TheSkyX'); });
  $('scopeSaveTsx').addEventListener('click', () => {      // the same script as a .js file (TheSkyX's Run Java Script window can open one)
    fillList(); if (!scopeValid(sc)) return;
    const p = plan(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([planScript(p)], { type: 'text/javascript' }));
    a.download = String((p.target || p.name || 'Frame')).replace(/[^A-Za-z0-9 _-]+/g, '').trim().slice(0, 40) + ' for TheSkyX.js';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('scopeCopyTxt').addEventListener('click', () => { fillList(); if (scopeValid(sc)) copy(planText(plan()), 'the panel list'); });
  $('scopePin').addEventListener('click', () => {
    if (sc.pin) sc.pin = null;
    else {      // fix the frame where it is now: the J2000 place, aberration taken back out (as a catalogue position)
      const f = getFrame(), c = scopeCentre(f, getBodies(f)), b = f.beta;
      sc.pin = pinOf([c[0] - b[0], c[1] - b[1], c[2] - b[2]]);
    }
    sc.on = true; emit('scope');
  });
  const sync = () => {
    $('scopeOn').checked = sc.on;
    $('scopeTel').value = TELESCOPES.some((t) => t.id === sc.tel) ? sc.tel : 'custom';
    const own = !!(TELESCOPES.find((t) => t.id === sc.tel) || {}).camera;
    $('scopeCam').value = sc.cam;
    $('scopeTelCustom').hidden = sc.tel !== 'custom';
    $('scopeCamRow').hidden = own;
    $('scopeCamCustom').hidden = own || sc.cam !== 'custom';
    $('scopeFieldCustom').hidden = own || sc.cam !== 'field';
    const act = document.activeElement;
    for (const [id, [k]] of Object.entries(BOX)) if (act !== $(id)) $(id).value = k === 'aperture' && !sc.aperture ? '' : sc[k];
    $('scopePa').value = sc.pa; if (act !== $('scopePaIn')) $('scopePaIn').value = sc.pa;
    const s = scopeSpec(sc);
    $('scopeOut').textContent = scopeValid(sc) ? (own ? `${s.camLabel} ${s.wPx} × ${s.hPx}, ${s.pix} µm: ` : '') + scopeReadout(s) : 'This frame is too big to draw (over 90°).';
    $('scopeMc').value = sc.mc; $('scopeMr').value = sc.mr; if (act !== $('scopeOv')) $('scopeOv').value = sc.ov;
    const mo = scopeValid(sc) ? mosaicReadout(s, sc) : '';
    $('scopeMosOut').hidden = !mo; $('scopeMosOut').textContent = mo;
    $('scopePin').textContent = sc.pin ? 'Follow again' : 'Pin here';
    fillList();
    const ref = state.selected && state.selected.kind !== 'con' ? state.selected : state.tracking && state.trackRef && state.trackRef.kind !== 'con' ? state.trackRef : null;
    $('scopeHint').textContent = (sc.pin ? 'Pinned to the sky here, so you can look around it.'
      : ref ? `On ${refName(ref)}: it follows as time runs.` : 'In the middle of the view. Select an object to put it there.') +
      ' Camera angle: which way the top side (▲) points, from north through east.';
  };
  on('scope', sync); on('selection', sync); sync();
}
function locMsg(text, err = false) { const m = $('locMsg'); m.textContent = text; m.classList.toggle('err', err); }
function nearestCity(lat, lon) {
  let best = null;
  for (const c of cities) { const d = Math.hypot(c.lat - lat, (c.lon - lon) * Math.cos(lat * Math.PI / 180)); if (!best || d < best.d) best = { c, d }; }
  return best;
}
/** Two coordinates somebody typed: {lat, lon} or {err}. A letter N, S, E or W may follow. */
export function readPlace(a, b) {
  const one = (text, what, lim, pos, neg) => {
    const t = String(text).trim(), m = /\s*°?\s*([NSEW])\s*$/i.exec(t), r = readNumber(m ? t.slice(0, m.index) : t.replace(/°/g, ''));
    if (r.empty) return { err: `Type a ${what}.` };
    if (r.err) return r;
    const c = m ? m[1].toUpperCase() : pos;
    if (c !== pos && c !== neg) return { err: `A ${what} is ${pos} or ${neg}.` };
    const v = c === neg ? -Math.abs(r.v) : r.v;
    return Math.abs(v) <= lim ? { v } : { err: `The ${what} must be between −${lim} and ${lim} degrees.` };
  };
  const la = one(a, 'latitude', 90, 'N', 'S'), lo = one(b, 'longitude', 180, 'E', 'W');
  return la.err || lo.err ? { err: la.err || lo.err } : { lat: la.v, lon: lo.v };
}
/** Float at the center of body `id` (null: back on the Earth). Turns to the body worth seeing from there. */
// what was selected, followed and looked at on the Earth before going to another vantage: coming back puts it back
// (it came back "Tracking Earth", pointed at empty sky)
let homeView = null;
export function setVantage(id) {
  id = id && VANTAGES.includes(id) ? id : null;
  if (id === (state.vantage || null)) return;
  if (!state.vantage && id) homeView = { sel: state.selected, ref: state.tracking ? state.trackRef : null, fov: cam.fov, dir: centerHor() };
  state.vantage = id;
  if (state.surface) state.surface = SURFACES.includes(id) ? defaultSite(id) : null;      // still standing, on the new body
  if (state.trackRef && state.trackRef.id === id) stopTracking();
  if (state.selected && state.selected.id === id) select(null);
  emit('loc');
  if (!id) {           // back on the Earth
    if (state.trackRef && state.trackRef.id === 'Earth') stopTracking();
    if (state.selected && state.selected.id === 'Earth') select(null);
    const h = homeView; homeView = null;
    if (h) { cam.fov = h.fov; emit('fov'); if (h.sel) select(h.sel); if (h.ref) centerOn(h.ref); else if (h.dir) { stopTracking(); lookAtHor(h.dir); emit('render'); } }
    return;
  }
  if (id === 'Above') { lookDown(); return; }
  if (eff.onSurface) { lookAround(); return; }
  const look = lookTarget(id);
  if (look) { const ref = { kind: 'body', id: look }; select(ref); centerOn(ref, !!MOON_PARENT[id] || id === 'Moon'); }
}
const lookTarget = (id) => (!id ? null : MOON_PARENT[id] || (id === 'Sun' || id === 'Moon' ? 'Earth' : 'Sun'));      // a moon's planet; the Earth from the Sun or the Moon; else the Sun
/** Named places on body `id`, then the default one: [label, lat, east lon]. */
function sitesFor(id) {
  const own = SITES[id] || [], look = lookTarget(id);
  return own.length ? own : [[look === 'Sun' ? '20° N 20° E' : `20° N 20° E (${look} high in the sky)`, 20, 20]];
}
const defaultSite = (id) => { const s = sitesFor(id)[0]; return { lat: s[1], lon: s[2] }; };
/** Stand on the vantage body at {lat, lon} (null: float at its center again). */
export function setSurface(surf) {
  state.surface = surf && SURFACES.includes(state.vantage) ? { lat: Math.round(surf.lat * 1e4) / 1e4, lon: Math.round(surf.lon * 1e4) / 1e4 } : null;
  emit('loc');
  if (eff.onSurface) { if (!state.show.ground) toggle('ground', true); lookAround(); }      // stepping onto the ground: show it (G hides it again)
  else if (state.vantage) { const ref = { kind: 'body', id: lookTarget(state.vantage) }; select(ref); centerOn(ref, true); }
}
/** Stand on body `id` at its first named site, as choosing it in the settings and ticking "stand on it" does. */
export function landOn(id) { jump(id === 'Earth' ? 'Went back to the Earth' : 'Stood on ' + the(id), () => landOnNow(id)); }
function landOnNow(id) {
  if (id === 'Earth') {      // home: your own place (Settings: where you are), facing the southern (northern) horizon
    setVantage(null); select(null); stopTracking(); cam.fov = 90; emit('fov');
    lookAtHor(azAltToHor(state.loc.lat >= 0 ? 180 : 0, 25)); emit('render'); return;
  }
  if (!SURFACES.includes(id)) return;
  setVantage(id);
  setSurface(defaultSite(id));
}
/** On the ground: turn to the planet (or the Earth, or the Sun) when it is up, else to the southern (northern) horizon. */
function lookAround() {
  const id = lookTarget(state.vantage), b = getBodies(getFrame()).byId[id];
  cam.fov = 90; emit('fov');
  stopTracking();
  if (b && b.hor[2] > Math.sin(3 * Math.PI / 180)) {
    // facing it, but low enough that the ground stays in the picture (a planet high up is then above the top edge, selected)
    const a = horToAzAlt(b.hor); select({ kind: 'body', id });
    lookAtHor(azAltToHor(a.az, Math.max(10, Math.min(a.alt, 20)))); emit('render'); return;
  }
  select(null);
  lookAtHor(azAltToHor(state.surface.lat >= 0 ? 180 : 0, 25)); emit('render');
}
/** The solar-system view: from above the Sun, looking at it, with a field that holds the orbits out to about the distance (js/orbitcam.js moves about from there). */
function lookDown() { select(null); stopTracking(); cam.fov = 80; emit('fov'); homeAbove(); }
/** A new place. What is followed goes on being followed, seen from there. A jump: Undo puts the old place back (js/undo.js). */
export function setLocation(loc) { locMsg(''); jump('Moved to ' + loc.name, () => set('loc', loc)); }
/** The "now" buttons and key 8: a jump, so that a press by mistake can be undone. */
// (opened from a guide the clock stands still after Now: a running clock rewrote the panel under a press on Send to guide)
const jumpNow = () => jump('Jumped to the current time', () => { setNow(); if (link.inline) { state.playing = false; emit('rate'); } });
const the = (x) => (x === 'Sun' || x === 'Moon' ? 'the ' + x : x);
/** Look from another body or the solar-system view (Settings: Look from). A jump. */
function jumpVantage(id) {
  const label = id === 'Above' ? 'Switched to the solar-system view' : !id ? 'Went back to the Earth' : 'Moved to ' + the(id);
  jump(label, () => setVantage(id));
}
function fillLocation() {
  const l = state.loc;
  $('locNow').innerHTML = `<b></b><span class="sub"></span>`;
  $('locNow').querySelector('b').textContent = l.name + (l.region && !/^Custom/.test(l.region) ? ', ' + l.region : '');
  $('locNow').querySelector('.sub').textContent = latitudeHidden() ? 'latitude hidden during this activity' : `${fmtLat(l.lat)}  ${fmtLon(l.lon)}  ·  ${zoneLabel(state.timeMs, l.tz)}`;
  $('latIn').value = latitudeHidden() ? '' : l.lat; $('lonIn').value = latitudeHidden() ? '' : l.lon;
  fillCities();
}
function fillCities() {
  const list = $('cityList');
  const hits = findCities(cities, $('citySearch').value).slice(0, 60);
  list.innerHTML = hits.length && hits[0].near ? '<div class="hint" style="padding:6px 9px 2px;margin:0">Did you mean</div>' : '';
  for (const { c, i } of hits) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i;
    b.append(c.name); const s = document.createElement('span'); s.textContent = c.region; b.appendChild(s);
    list.appendChild(b);
  }
  if (!hits.length) list.innerHTML = '<div class="hint" style="padding:8px 9px;margin:0">No match in the built-in list. Enter coordinates below.</div>';
}
function syncPlace() {
  const l = state.loc, b = $('placeBtn'), v = state.vantage;
  b.innerHTML = ICON.pin + '<span class="sr">Place: </span><span class="txt"></span><span class="sub"></span>';
  const the = (x) => (x === 'Sun' || x === 'Moon' ? 'the ' + x : x), ground = eff.onSurface, sf = state.surface;
  b.querySelector('.txt').textContent = v === 'Above' ? 'In the solar system' : ground ? 'On ' + the(v) : v ? 'At ' + the(v) : l.name;
  b.querySelector('.sub').textContent = ground ? `${fmtLat(sf.lat)} ${fmtLon(sf.lon)}` : v ? 'in space' : latitudeHidden() ? '' : `${fmtLat(l.lat)} ${fmtLon(l.lon)}`;
  const sel = $('vantageSel'); if (sel && sel.value !== (v || '')) sel.value = v || '';
  const note = $('vantageNote');
  const ab = $('aboveRow'); if (ab) { ab.hidden = v !== 'Above'; const near = [3, 7, 12, 35, 100].reduce((a, c) => (Math.abs(Math.log(c / state.aboveAU)) < Math.abs(Math.log(a / state.aboveAU)) ? c : a)); $('aboveSel').value = String(near); }
  document.querySelectorAll('.tool[data-key="orbits"]').forEach((t) => { t.style.display = eff.space ? '' : 'none'; });
  document.querySelectorAll('.tool[data-key="auGrid"]').forEach((t) => { t.style.display = v === 'Above' ? '' : 'none'; });
  const sr = $('surfRow');
  if (sr) {
    sr.hidden = !SURFACES.includes(v); $('surfOn').checked = ground; $('surfWhere').hidden = !ground;
    if (ground) {
      const ss = sitesFor(v), k = ss.findIndex((s) => Math.abs(s[1] - sf.lat) < 1e-3 && Math.abs(s[2] - sf.lon) < 1e-3), sel = $('surfSite');
      const html = ss.map((s, i) => `<option value="${i}">${s[0]}</option>`).join('') + '<option value="-1">Somewhere else (below)</option>';
      if (sel.dataset.v !== v) { sel.innerHTML = html; sel.dataset.v = v; }
      sel.value = String(k); if (document.activeElement !== $('surfLat') && document.activeElement !== $('surfLon')) { $('surfLat').value = sf.lat; $('surfLon').value = sf.lon; }
    }
  }
  if (note && ground) { note.hidden = false; note.textContent = `You stand on ${the(v)}. ${v === 'Titan' ? 'Its thick orange haze is drawn (Settings: Atmosphere): a dim orange day, and at night only the brightest stars and planets, Saturn among them, get through.' : v === 'Mars' ? 'Its thin, dusty air is drawn (Settings: Atmosphere): butterscotch by day, a blue glow round the setting Sun, no stars by day.' : 'There is no air: the sky stays black by day and nothing twinkles.'} North is toward ${the(v)}\u2019s north pole; longitudes are east. Settings: Ground hides or shows the ground. The place below is used again when you go back to the Earth.`; }
  else if (note) { note.hidden = !v; note.textContent = v === 'Above' ? 'You float in the solar system, looking at the Sun. Drag to fly round it; shift-drag (or right-drag, or two fingers) to move sideways; scroll or pinch to go nearer or farther; double-click a planet to circle it instead. Up is the north of the ecliptic. The lines are the orbits (U). The planets are drawn at their true size: go near to see them.' : v ? `You float at the center of ${v === 'Sun' || v === 'Moon' ? 'the ' + v : v}, which is not drawn. No ground, no air: “up” is the north pole of the ecliptic. The place below is used again when you go back to the Earth.` : ''; }
}
function syncBortle() {
  $('bortle').value = state.bortle;
  $('bortleOut').innerHTML = `<b>Bortle ${state.bortle}</b> · ${BORTLE_NAMES[state.bortle]} · naked-eye limit about mag ${BORTLE_NELM[state.bortle].toFixed(1)}`;
  document.querySelectorAll('#bortlePresets button').forEach((b) => b.classList.toggle('on', +b.dataset.v === state.bortle));
}

// ---------- menu, modals, bug report ----------
const SIM_ID = 'planetarium';
function buildMenu() {
  const menu = $('menu'), btn = $('menuBtn');
  const close = () => { menu.hidden = true; };
  btn.addEventListener('click', (e) => { e.stopPropagation(); if (menu.hidden) openedBy(btn); menu.hidden = !menu.hidden; });
  new MutationObserver(() => btn.setAttribute('aria-expanded', String(!menu.hidden))).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) close(); });
  $('infoBody').innerHTML = INFO_HTML; $('creditsBody').innerHTML = CREDITS_HTML;
  const open = (id) => { close(); $(id).classList.add('show'); const f = $(id).querySelector('textarea, .close'); if (f) f.focus(); };
  $('mInfo').addEventListener('click', () => open('infoModal'));
  $('mCredits').addEventListener('click', () => open('creditsModal'));
  $('mBug').addEventListener('click', () => open('bugModal'));
  // Dev voice (development only, tools/devvoice/): talk to Claude while using the app. Only when the page is served from this laptop,
  // so students on the live site never see it. On or off is remembered in this browser.
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) {
    const KEY = 'astro-labs.devvoice', item = document.createElement('button');
    item.id = 'mDevVoice'; menu.appendChild(item);
    const show = (on) => { item.innerHTML = `<span class="ico">🎙</span>Dev voice: ${on ? 'on' : 'off'}`; item.setAttribute('aria-pressed', on); };
    const set = async (on) => {
      const m = await import('./dev/voice.js');
      if (on) { const err = await m.startDevVoice(); if (err) { toast(err, { ms: 6000 }); on = false; } }
      else m.stopDevVoice();
      try { localStorage.setItem(KEY, on ? '1' : ''); } catch (e) { /* fine */ }
      show(on);
    };
    let on = false; try { on = localStorage.getItem(KEY) === '1'; } catch (e) { /* fine */ }
    show(false); if (on) set(true);
    item.addEventListener('click', () => { close(); set(item.getAttribute('aria-pressed') !== 'true'); });
  }
  document.querySelectorAll('.modal-backdrop').forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) { giveBack(m); m.classList.remove('show'); } });
    m.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') e.stopPropagation();
      if (e.key !== 'Tab') return;                    // Tab stays inside the dialog
      const f = [...m.querySelectorAll('a[href], button, input, select, textarea')].filter((x) => !x.disabled && x.offsetParent), i = f.indexOf(document.activeElement);
      if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    });
  });
  // same endpoint and payload as the other astro-labs sims
  $('bugSend').addEventListener('click', () => {
    const text = ($('bugText').value || '').trim(), rEl = $('bugResult');
    if (text.length < 3) { rEl.textContent = 'Please describe the problem first.'; rEl.style.color = '#f0a58c'; return; }
    const btnS = $('bugSend'); btnS.disabled = true; rEl.textContent = 'Sending…'; rEl.style.color = '#9fb0bf';
    fetch('https://sims-api.sethhopper.com/report', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sim: SIM_ID, text: text.slice(0, 4000), email: ($('bugEmail').value || '').trim().slice(0, 200), pageUrl: location.href, userAgent: navigator.userAgent, website: '' }),
    }).then((r) => r.json().catch(() => ({})).then((j) => ({ ok: r.ok, j })))
      .then((res) => {
        btnS.disabled = false;
        if (res.ok && res.j && res.j.ok) { rEl.textContent = 'Thanks — your report was filed.'; rEl.style.color = '#7fd08a'; $('bugText').value = ''; }
        else { rEl.textContent = 'Could not send' + (res.j && res.j.error ? ' (' + res.j.error + ')' : '') + '. Try again later.'; rEl.style.color = '#f0a58c'; }
      }).catch(() => { btnS.disabled = false; rEl.textContent = 'Network error. Try again later.'; rEl.style.color = '#f0a58c'; });
  });
}
function closeEverything() {
  let closed = false;
  document.querySelectorAll('.modal-backdrop.show').forEach((m) => { m.classList.remove('show'); closed = true; });
  for (const id of ['menu', 'timePop', 'drawer']) if (!$(id).hidden) { $(id).hidden = true; closed = true; }
  if (closed) { (from && from.offsetParent ? from : $('sky')).focus({ preventScroll: true }); from = null; }      // keyboard shortcuts work again straight away
  return closed;
}

// ---------- keyboard ----------
function buildShortcuts(search) {
  const byKey = {};
  for (const t of TOOLS) if (t) byKey[t.k.toLowerCase()] = t;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (closeEverything()) return;
      // Escape in a drop-down or a box (the Events finder's list, a card's field) only leaves it: the innermost thing, not the angle tool too
      if (e.target && e.target.matches && e.target.matches('select, input, textarea')) { e.target.blur(); $('sky').focus({ preventScroll: true }); return; }
      if (measure.active) toggleMeasure(false); else if (state.selected) select(null); return;
    }
    const el = e.target;
    if (takesKeys(el, e)) return;
    if (document.querySelector('.modal-backdrop.show')) return;
    if (e.key === '?') { e.preventDefault(); $('mInfo').click(); return; }
    if (e.key === 'F3' || (e.key === '/' && !e.metaKey && !e.ctrlKey)) { e.preventDefault(); search.focus(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // a button reached with Tab keeps Space / Enter; one that was merely clicked does not (focus.js)
    if ((e.key === ' ' || e.key === 'Enter') && keyReached(el)) return;
    if (e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1 && FACE[e.key.toUpperCase()] != null) { e.preventDefault(); faceDirection(e.key.toUpperCase()); return; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const t = byKey[k];
    if (t) {
      e.preventDefault(); runTool(t);
      // a key switches something with no other sign than the sky itself: say what it did (F has its own words in runTool; R opens a panel)
      if (t.key !== 'refraction' && !t.act) { const onNow = t.mount ? state.mount === 'eq' : !!state.show[t.key]; toast(t.mount ? `Mount: ${onNow ? 'equatorial' : 'alt-azimuth'} (${t.k} switches it).` : `${t.label} ${onNow ? 'on' : 'off'} (${t.k} switches ${onNow ? 'it off' : 'it on'}).`, { ms: 1800 }); }
      return;
    }
    switch (k) {
      case ' ': e.preventDefault(); { const ref = state.selected || (state.tracking && state.trackRef); if (ref) centerOn(ref); } return;
      case 't': toggleTracking(); return;
      case 'j': slower(); rateNotice(); return;
      case 'l': faster(); rateNotice(); return;
      case 'k': setRate(1); rateNotice(); return;
      case '7': togglePlay(); rateNotice(); return;
      case '8': jumpNow(); return;
      case ']': stepTime(DAY); return;
      case '[': stepTime(-DAY); return;
      case '}': if (!stepHidden('+1 sid. d')) stepTime(SIDEREAL_DAY_MS); return;
      case '{': if (!stepHidden('+1 sid. d')) stepTime(-SIDEREAL_DAY_MS); return;
      case '>': stepTime(HOUR); return;
      case '<': stepTime(-HOUR); return;
    }
    if (navKey(e)) e.preventDefault();
  });
}

// ---------- read-out ----------
let lastRead = '';
function updateReadout(perf) {
  // Past the end of what can be supplied the internal limit keeps rising (it sets how large the stars are drawn), but no
  // fainter stars exist to show: the read-out then gives the catalogue's limit, not a magnitude nothing on screen has.
  // It also says where the faintest stars on screen come from: HYG, the bundled Gaia DR3 tiles, or Gaia DR3 fetched online.
  const lim = perf.limMag, online = netUsable();
  const catEnd = !deep.ready ? 9.5 : depthNow(), past = lim > catEnd + 0.2;
  let src;
  if (!deep.ready) src = past ? '<br>the star catalog ends here' : '';
  else if (past && !online) src = `<br><span class="ro-note">deep stars unavailable (${netWhy()}):<br>showing stars to mag ${catEnd.toFixed(1)}</span>`;
  else if (past) src = '<br>Gaia DR3 ends here';
  else if (lim > 12) src = `<br>faintest: ${deepSource(lim)}` + (deep.stats.netLoading ? ' · loading' : '');
  else src = lim > 7 ? '<br>faintest: Gaia DR3' : '<br>faintest: HYG';
  if (perf.sky && perf.sky.glare <= perf.sky.limWant && perf.sky.glare < catEnd) src = '<br>fainter stars are lost in the glare';
  const txt = `FOV <b>${fmtFov(cam.fov)}</b> · stars to mag <b>${(past ? catEnd : lim).toFixed(1)}</b>` + src +
    (state.mount === 'eq' ? '<br>equatorial mount' + (state.loc.lat < 0 && eff.ground && cam.fov > 15 ? ': celestial north is<br>up, so the zenith is not at the top' : '') : '');
  if (txt !== lastRead) { $('readout').innerHTML = txt; lastRead = txt; }
}

function syncAll() {
  syncToggles(); syncRate(); syncBortle(); syncPlace(); updateClock(true);
  $('lightTimeChk').checked = state.lightTime;
}
