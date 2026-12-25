// skytable.js: the sky as text. A table of the Sun, the Moon, the planets and the bright stars for the time and place on the
// clock (how high, which way, how bright, when it rises and sets), and an angle between two objects chosen from lists: what
// the picture shows, for somebody who cannot see it, and the angle tool for somebody who does not use a mouse.
// The numbers come from the same code as the object panel (js/info.js, js/ephem.js); a row a running lab asks the student to
// find is hidden here as it is there (js/labs/hidden.js).

import { makePanel, esc } from './xui.js';
import { state, on, eff } from './state.js';
import { getFrame } from './skyframe.js';
import { getBodies } from './ephem.js';
import { stars, starRecord } from './catalog.js';
import { refEqj, refHorApparent, refKey } from './objects.js';
import { A, horToAzAlt, mod } from './astro.js';
import { riseSetOf, moonPhaseName } from './info.js';
import { rowHidden } from './labs/hidden.js';
import { measure, measureBetween, lastMeasure, fmtSep, canMeasureWidth } from './measure.js';
import { centerOn, select } from './nav.js';
import { stepTime, setNow } from './clock.js';
import { jump } from './undo.js';
import { fmtClock, wallParts, fmtDate, fmtTime, zoneLabel } from './timeutil.js';

const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const STAR_LIMIT = 1.7;                      // the named stars down to this magnitude (about 30), and Polaris
const WAY = ['north', 'north-northeast', 'northeast', 'east-northeast', 'east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest'];
export const wayOf = (az) => WAY[Math.round(mod(az, 360) / 22.5) % 16];

let starList = null;
function brightStars() {
  if (starList) return starList;
  const t = stars.tiers[0], out = [];
  for (let i = 0; t && t.data && i < t.data.length / stars.NF; i++) {
    const s = starRecord(0, i);
    if (s.name && (s.mag <= STAR_LIMIT || s.name === 'Polaris')) out.push({ ref: { kind: 'star', k: 0, i }, name: s.name, mag: s.mag });
  }
  return (starList = out.sort((a, b) => a.mag - b.mag));
}
/** The rows of the table for the instant and place in `state`: [{ref, name, group, alt, az, mag, note, times}] (angles in degrees, as drawn). */
export function skyRows() {
  const frame = getFrame(), bodies = getBodies(frame), rows = [];
  const add = (group, ref, name, mag, note = '') => {
    const h = refHorApparent(ref, frame, bodies); if (!h) return;
    const p = horToAzAlt(h);
    rows.push({ ref, name, group, alt: p.alt, az: mod(p.az, 360), mag, note });
  };
  for (const id of BODIES) {
    const b = bodies.byId[id]; if (!b) continue;
    add('Sun, Moon and planets', { kind: 'body', id }, id, b.mag, id === 'Moon' && !state.vantage && !rowHidden('Illuminated') ? `${moonPhaseName(A.MoonPhase(frame.time))}, ${Math.round(b.phaseFrac * 100)}% lit` : '');
  }
  for (const s of brightStars()) add('Bright stars', s.ref, s.name, s.mag);
  return rows;
}
/** How dark it is, from the Sun's altitude, in words. */
export function darkness(alt) {
  if (alt > -0.8) return 'It is daytime: the Sun is up, and the stars cannot be seen by eye.';
  if (alt > -6) return 'It is twilight, just after sunset or before sunrise: only the brightest planets and stars show.';
  if (alt > -18) return 'It is twilight: the bright stars show, the faint ones not yet.';
  return 'It is dark.';
}

let panel = null, all = false, last = 0, timesKey = '';
const times = new Map();
/** Rise, highest point and set; worked out again when the clock has moved five minutes or the place has changed. */
function timesOf(r, frame) {
  const key = `${Math.round(frame.timeMs / 300000)}|${frame.loc.lat}|${frame.loc.lon}`;
  if (key !== timesKey) { times.clear(); timesKey = key; }
  const k = refKey(r.ref);
  if (!times.has(k)) times.set(k, riseSetOf(r.ref, frame, refEqj(r.ref, frame, getBodies(frame))));
  return times.get(k);
}
const deg = (x) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(0)}°`.replace('−0°', '0°');
function cells(r, frame) {
  const tz = state.loc.tz, noTimes = rowHidden('Rise / Set') || rowHidden('Transit'), e = state.vantage || noTimes ? null : timesOf(r, frame);
  const t = (ms) => (ms == null ? 'none' : fmtClock(ms, tz));
  const rs = noTimes ? ['hidden', 'hidden', 'hidden'] : !e ? ['', '', ''] : e.rise == null && e.set == null ? (e.transitAlt > 0 ? ['always up', t(e.transit), 'always up'] : ['never up', '', 'never up']) : [t(e.rise), t(e.transit), t(e.set)];
  return [deg(r.alt), r.alt < 0 ? 'below the horizon' : `${wayOf(r.az)} (${r.az.toFixed(0)}°)`, rowHidden('Magnitude') ? 'hidden' : r.mag == null ? 'no data' : r.mag.toFixed(1).replace('-', '−'), ...rs];
}
function summary(rows) {
  const p = wallParts(state.timeMs, state.loc.tz), sun = rows.find((r) => r.name === 'Sun');
  const n = rows.filter((r) => r.alt > 0 && r.name !== 'Sun').length;
  return `${fmtDate(p)}, ${fmtTime(p, false)} ${zoneLabel(state.timeMs, state.loc.tz)}, ${state.loc.name}. ${!state.vantage && sun ? darkness(sun.alt) + ' ' : ''}${n} of these are above the horizon${sun && sun.alt > 0 ? ', besides the Sun' : ''}.`;
}
function render(force = false) {
  if (!panel || !panel.isOpen()) return;
  const now = performance.now(); if (!force && now - last < 1000) return; last = now;
  const box = panel.body.querySelector('.st-table'), sum = panel.body.querySelector('.st-sum');
  if (eff.space) { sum.textContent = 'You are looking from space, where there is no horizon. The table needs a place to stand: choose Earth under Settings, Look from.'; box.innerHTML = ''; box.dataset.rows = ''; return; }
  const frame = getFrame(), rows = skyRows(), show = rows.filter((r) => all || r.alt > 0);
  const text = summary(rows); if (sum.textContent !== text) sum.textContent = text;
  // the same rows in the same order: only the changed cells are written, so a reader's place in the table is kept
  const sig = show.map((r) => refKey(r.ref)).join();
  if (box.dataset.rows !== sig) {
    const f = box.contains(document.activeElement) ? document.activeElement.dataset.go : null;
    let g = '', h = '<table><caption class="sr">What is in the sky now. A name is a button: it turns the view to that object and opens its details.</caption><thead><tr><th scope="col">Object</th><th scope="col">Altitude</th><th scope="col">Direction</th><th scope="col">Magnitude</th><th scope="col">Rises</th><th scope="col">Highest</th><th scope="col">Sets</th></tr></thead>';
    show.forEach((r) => {
      if (r.group !== g) { h += `${g ? '</tbody>' : ''}<tbody><tr><th scope="rowgroup" colspan="7" class="st-g">${esc(r.group)}</th></tr>`; g = r.group; }
      h += `<tr><th scope="row"><button type="button" data-go="${refKey(r.ref)}">${esc(r.name)}</button><span class="st-note"></span></th>${'<td></td>'.repeat(6)}</tr>`;
    });
    box.innerHTML = show.length ? h + '</tbody></table>' : '<p>Nothing on the list is above the horizon.</p>'; box.dataset.rows = sig;
    if (f) { const b = box.querySelector(`[data-go="${CSS.escape(f)}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  const tr = [...box.querySelectorAll('tr')].filter((x) => x.querySelector('[data-go]'));
  show.forEach((r, i) => {
    const c = cells(r, frame), td = tr[i].querySelectorAll('td'), note = tr[i].querySelector('.st-note');
    c.forEach((v, j) => { if (td[j].textContent !== v) td[j].textContent = v; });
    if (note.textContent !== r.note) note.textContent = r.note;
  });
  const ang = panel.body.querySelector('.st-angle'); ang.hidden = measure.byEye;       // a lab in which the student places the points by eye
}
const say = (t) => { const s = panel.body.querySelector('.st-say'); s.textContent = ''; setTimeout(() => { s.textContent = t; }, 60); };
const refOf = (key) => skyRows().find((r) => refKey(r.ref) === key);

export function openSkyTable() {
  if (!panel) {
    panel = makePanel({ id: 'skyTable', title: 'The sky as text', cls: 'wide', onOpen: () => render(true) });
    const opts = [...BODIES.map((id) => [`b${id}`, id]), ...brightStars().map((s) => [refKey(s.ref), s.name])].map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('');
    panel.body.innerHTML = `<p class="st-sum"></p>
      <div class="st-row" role="group" aria-label="Move the clock">${[['-1d', 'Back 1 day', '− 1 day'], ['-1h', 'Back 1 hour', '− 1 hour'], ['1h', 'Forward 1 hour', '+ 1 hour'], ['1d', 'Forward 1 day', '+ 1 day'], ['now', 'Now', 'Now']].map(([k, a, l]) => `<button class="btn" type="button" data-step="${k}" aria-label="${a}">${l}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" class="st-all"> Also list what is below the horizon</label>
      <div class="st-table" tabindex="0" role="region" aria-label="Table of the sky"></div>
      <div class="st-angle"><h3>Angle between two objects</h3>
        <div class="st-row"><label>From <select class="field st-a">${opts}</select></label><label>to <select class="field st-b"><option value="width">its own other edge (its angular width)</option>${opts}</select></label><button class="btn" type="button" data-step="angle">Measure</button></div>
        <p class="st-out"></p></div>
      <p class="st-hint">Altitude is the height above the horizon: 0° at the horizon, 90° straight up. Direction is the compass direction, with its angle counted from north through east. Magnitude is brightness: the lower the number, the brighter.</p>
      <div class="st-say sr" role="status" aria-live="polite"></div>`;
    panel.body.querySelector('.st-a').value = 'bMoon'; panel.body.querySelector('.st-b').value = 'bSun';
    panel.body.querySelector('.st-all').addEventListener('change', (e) => { all = e.target.checked; render(true); });
    panel.body.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]'), st = e.target.closest('[data-step]');
      if (go) { const r = refOf(go.dataset.go); if (r) { select(r.ref); centerOn(r.ref); if (r.alt < 0) say(`${r.name === 'Sun' || r.name === 'Moon' ? 'The ' : ''}${r.name} is below the horizon now.`); } return; }
      if (!st) return;
      const k = st.dataset.step;
      if (k === 'angle') { angle(); return; }
      if (k === 'now') jump('Went to now', () => setNow()); else stepTime({ '-1d': -86400000, '-1h': -3600000, '1h': 3600000, '1d': 86400000 }[k]);
      render(true); say(panel.body.querySelector('.st-sum').textContent);
    });
    on('time', () => render(true)); on('loc', () => render(true)); on('lab', () => render(true)); on('tick', () => render()); on('measure', () => render(true));
  }
  panel.open();
}
/** The angle tool with its two points chosen from the lists: the reading goes into the tool's own list (and the notebook can record it). */
function angle() {
  const out = panel.body.querySelector('.st-out'), a = refOf(panel.body.querySelector('.st-a').value), v = panel.body.querySelector('.st-b').value, b = v === 'width' ? a : refOf(v);
  let text;
  if (!a || !b) text = 'That object has no position at this date.';
  else if (v !== 'width' && a === b) text = 'Choose two different objects.';
  else if (v === 'width' && !canMeasureWidth(a.ref)) text = `${a.name} is too small on the screen to measure its width. Choose its name in the table, then Zoom to in the object panel, and measure again.`;
  else {
    measureBetween(a.ref, v === 'width' ? null : b.ref);
    const m = lastMeasure();
    text = m ? `${v === 'width' ? `${a.name}, from edge to edge` : `${a.name} to ${b.name}, from center to center`}: ${fmtSep(m.sep)}.` : 'No reading.';
  }
  out.textContent = text; say(text);
}
