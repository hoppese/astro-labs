// labs/labs.js: the Activities list (a dialog with every preset, grouped; students never see the word "lab") and the lab card that stays on
// screen with the prompt: what to measure, never the answer.

import { state, emit, on, set, homeLand } from '../state.js';
import { LABS, GROUPS, labById, stepName } from './presets.js';
export { stepName };
import { GUIDES } from './guides.js';
import { stepHidden } from './hidden.js';
import { see } from '../notebook/seeing.js';
import { getModelSeed } from '../variables.js';
import { applySetup } from './setup.js';
import { makeCard, getCard, getDock } from './dock.js';
import { clearMarks, restoreMarks } from './stopwatch.js';
import { el, esc } from './util.js';
import { running } from './hidden.js';
import { phot } from '../photometer.js';
import { fmtLat, fmtLon } from '../astro.js';
import { rememberLab, forgetLab, savedLab, resumeText } from './resume.js';
import { setTime } from '../clock.js';
import { swapObservers } from './compare.js';
import { setSquareFrom } from './squareon.js';
import { setFx } from './corrections.js';
import { closePanels, toast } from '../xui.js';
import { linkTerms } from '../glossary.js';
import { jump } from '../undo.js';
import { stepEntered, backToStep, sync as syncBack, setMemo } from './stepback.js';
import { restore } from './snapshot.js';
import { measure } from '../measure.js';
import { getFrame } from '../skyframe.js';
import { getBodies } from '../ephem.js';
import { refHorApparent } from '../objects.js';
import { flyTo } from '../nav.js';
import { toggleCalc } from './calc.js';
import { link } from '../lab-link/link.js';
import { stepText } from './via-guide.js';

export const lab = { current: null };
// (each lab also puts back the viewer's own landscape, `land: homeLand()`, unless its setup forces one: the horizon labs want it flat)
const LAB_SHOW = { refraction: true, atmosphere: true, ground: true, meridian: false, azGrid: false, eqGrid: false, ecliptic: false, equator: false, conLines: true, conNames: true, starNames: true, planetNames: true, dso: true, conBounds: false };
let card = null, modal = null, step = 0, all = false;      // all: every step at once

export const labStep = () => step;
/** The card's name for the step on screen now (the notebook's copy of the prompt uses it too). */
export const labStepName = () => (lab.current ? cardName(lab.current, step) : '');
/** Opened from a guide, whose own pages are called “Part 2 of 4”: here the steps are called notes, so that the two counts are not taken for one. */
const cardName = (L, k) => (link.inline ? stepName(L, k).replace(/\bstep (?=\d)/i, (m) => (m[0] === 'S' ? 'Planetarium note ' : 'planetarium note ')) : stepName(L, k));
export function setLabStep(k) { if (!lab.current) return; offer = null; step = Math.max(0, Math.min(lab.current.steps.length - 1, k)); stepEntered(step); renderCard(); rememberLab(lab.current.id, step); emit('labstep'); }
/** The offer to go back is still on the card and nothing has been done yet: what it would go back to must not be overwritten. */
let starting = false;             // a lab is being set up: the sky is not at its date yet, nothing to remember
export const offerOpen = () => starting || !!offer && Math.abs(state.timeMs - Date.parse(lab.current.setup.t)) < 1000;
let offer = null;                 // where this student was the last time, when that is not where the lab starts
export async function startLab(id, { extra = null, at = 0, fresh = false, marks = null, show = 0 } = {}) {      // show: the step to begin with, when a guide opened this page from a later part (the offer to go back stays)
  const L = labById(id);
  if (!L) return false;
  starting = true; offer = null; closed = null;
  emit('lab-start', L);           // js/point/: a phone held at the sky lets go, with everything put back, before the lab sets its own
  lab.current = L; running.id = L.id; running.photometer = !!L.photometer; phot.filter = 'clear'; running.lonErr = L.lonErr || 0; running.posErr = L.posErr ?? null; state.keepTracked = false; measure.followByEye = !!L.followByEye;
  clearMarks(); closePanels(); closeBoxes();
  // start clean: no leftovers from another lab
  const base = { closeOthers: true, tools: [], obs2: null, trail: null, clearMeasures: true, lightTime: true, land: homeLand(), play: false, rate: 1, mount: 'altaz',
    fx: { aberration: true, parallax: true, properMotion: true, earthShadow: false },
    show: { ...LAB_SHOW } };
  const s = { ...base, ...L.setup, fx: { ...base.fx, ...(L.setup.fx || {}) }, show: { ...base.show, ...(L.setup.show || {}) } };
  await applySetup(s);
  if (extra) await applySetup(extra);
  // Earth seen square-on opens from where this lab needs it (the transits: the Sun), also from the Two observers panel's own button
  { const m = /data-from="(\w+)"/.exec(L.steps.join(' ')); setSquareFrom(m ? m[1] : 'Moon'); }
  if (marks) restoreMarks(marks);
  emit('lab', L);                 // js/notebook/host.js opens the lab's notebook and sets its observing conditions
  step = Math.max(0, Math.min(L.steps.length - 1, at || show)); offer = at || extra || fresh ? null : savedLab(id); starting = false; stepEntered(step); renderCard(); emit('labstep');
  card.open();
  // on a phone or in a small embed the prompt would hide the sky: start it folded (its title bar still names the lab)
  if (window.innerWidth <= 560 || window.innerHeight < (L.notebook ? 640 : 560)) card.root.classList.add('min');
  if (window.innerHeight <= 520) document.querySelectorAll('.labsdock .lcard:not([hidden])').forEach((c) => c.classList.add('min'));      // a phone on its side: title bars only
  if (modal) modal.classList.remove('show');
  getDock().scrollTop = 0;        // the prompt first
  document.getElementById('sky').focus({ preventScroll: true });
  return true;
}
/** The clock steps this activity's own words ask for ("+1 month", ten or twenty times over), on its card: the date box covers the panels and the angle tool. */
const KEYSTEP = { ']': 'day', '&gt;': 'h', '\u2191': 'min', '\u2192': 's', '&uarr;': 'min', '&rarr;': 's' };
export function dateSteps(L) {
  const t = L.steps.map((s, k) => s + stepText(L, k)).join(' '), out = new Set();
  for (const m of t.matchAll(/<b>[+\u2212]\d+ ((?:s|min|h|day|week|month|year|Mars yr|yr))<\/b>|<kbd>(\]|&gt;)<\/kbd>|<kbd>Shift<\/kbd> \+ <kbd>(\u2191|\u2192|&uarr;|&rarr;)<\/kbd>/g)) { const u = m[1] ? /\d+ .*(?=<)/.exec(m[0])[0] : '1 ' + KEYSTEP[m[2] || m[3]]; if (!stepHidden('+' + u) && !(/ (s|min)$/.test(u) && (L.setup.tools || []).includes('stopwatch'))) out.add(u); }      // (the Stopwatch card has its own seconds and minutes)
  return [...out].slice(0, 4);
}
const dateRow = (L) => { const l = dateSteps(L); return l.length ? `<div class="lab-date" role="group" aria-label="Step the date">${l.map((u) => ['\u2212', '+'].map((s) => `<button class="btn" data-hold data-do="stepdate" data-l="${s}${u}">${s}${u}</button>`).join('')).join('')}</div>` : ''; };
function renderCard() {
  const L = lab.current; if (!L) return;
  const l = state.loc;
  card.root.classList.add('stepwise');
  card.title.textContent = L.title;
  card.body.innerHTML = `<h3>${esc(L.title)}</h3><div class="who">${esc(L.who)}</div>` +
    // the full guide (guide/<id>.html: background, diagrams from other points of view, the steps in detail), where there is one
    // (opened from the guide: it is already beside this window, and has the tables)
    (link.inline ? `<p class="lab-via">Follow the steps in your guide${link.part ? `: you are in its <b>Part ${link.part}</b>` : ''}. For each reading, press <b>Send to guide</b> beside it. The notes below only repeat what to do here.</p>` : GUIDES.has(L.id) ? `<a class="lab-guide" href="guide/${L.id}.html" target="_blank" rel="noopener">Full guide: background, diagrams, step by step ↗</a>` : '') +
    // one step at a time, so that the prompt leaves the sky (and the stopwatch) free; its buttons above the text, so that they stay where they are
    (offer ? `<p class="lab-offer">You were here before: ${esc(resumeText(offer))}. <button class="btn" data-act="resume">Go back there</button></p>` : '') +
    (!all || L.notebook ? `<div class="lab-nav"><button class="btn" data-act="prev" aria-label="Previous step"${step ? '' : ' disabled'}>&lsaquo;</button><span>${esc(cardName(L, step))}</span><button class="btn" data-act="next" aria-label="Next step"${step < L.steps.length - 1 ? '' : ' disabled'}>&rsaquo;</button></div>${BACK_ROW}${dateRow(L)}<div class="lab-step">${stepText(L, step)}</div>`
      : `<div class="lab-nav"><span>All the steps</span></div>${BACK_ROW}${dateRow(L)}<div class="lab-all">${L.steps.map((s, k) => `<p><b>${esc(stepName(L, k, true))}</b> ${stepText(L, k)}</p>`).join('')}</div>`) +
    `<details><summary>About this measurement, restart, links</summary><p><i>${esc(L.who)}.</i> ${L.about}</p>${see.seed > 0 ? `<p class="lab-seed">Your seed: <b>${see.seed}</b>. It makes your measurement errors${L.photometer ? ' and your sky' : ''} your own${link.inline ? '' : '; give it to your instructor with your results'}.</p>` : ''}` +
    `<div class="row"><button class="btn" data-act="restart" title="Put the date, place and view back to the start of this activity">Restart activity</button><button class="btn" data-act="list">All activities</button><button class="btn" data-act="link" title="Copy a link that opens this activity">Copy activity link</button>${L.notebook ? '' : `<button class="btn" data-act="all">${all ? 'One step at a time' : 'All steps at once'}</button>`}</div></details>`;
  sayStep(L);
  linkTerms(card.body);           // umbra, arcminute and the like: a definition on hover or click
  syncBack();
}
/** For a screen reader (index.html #srSay): the step's own words, once, when an activity starts or its step changes. */
let saidStep = '';
function sayStep(L) {
  const box = document.getElementById('srSay'), k = L.id + ':' + step; if (!box || k === saidStep) return; saidStep = k;
  const t = document.createElement('div'); t.innerHTML = stepText(L, step) || '';
  box.textContent = `${L.title}. ${cardName(L, step)}. ${t.textContent.replace(/\s+/g, ' ').trim()}`;
}
// "Back to this step" (js/labs/stepback.js): always on the card, also when it is folded (a copy in its title bar)
const BACK_TIP = 'Go back to the date, place and view of your last clock step or measurement in this step; when you are there already, to those the step began with. Your measurements stay.';
const BACK_ROW = `<div class="lab-back"><button class="btn" data-act="back" title="${BACK_TIP}">&#8630; Back to this step</button><button class="btn linkish" data-act="stepstart" hidden title="Put back the date, place and view as they were when this step began. Your measurements stay.">Start of step</button><button class="btn linkish" data-act="calc" title="The course calculator: it reads angles such as 40° 27′ 05″, clock times and dates">Calculator</button><button class="btn linkish lab-restart" data-act="restart" title="Put the date, place and view back to the start of this activity (Ctrl/Cmd+Z undoes it)">Restart activity</button></div>` +
  '<p class="lab-lost">Lost? <b>Back to this step</b> goes back to where you last measured or stepped the clock. Press it again for the date this step began with.</p>';
/** Back where the student was (a reload, or "Go back there"): the lab at that step, then the exact state and the step's memory when they were stored. */
export async function resumeAt(o) {
  await startLab(o.id, { extra: o.setup, at: o.step, marks: o.marks });
  if (o.snap) restore(o.snap);
  if (o.memo) setMemo(o.memo, step); else stepEntered(step);
}
/** The lab whose card was closed with × (the sky stays as it was): the Labs menu offers to bring the card back, at the same step. */
let closed = null;
export const closedLab = () => (closed && !lab.current ? labById(closed.id) : null);
export function reopenLab() {
  const L = closedLab(); if (!L) return false;
  const k = closed.step; closed = null;
  lab.current = L; running.id = L.id; running.photometer = !!L.photometer; running.lonErr = L.lonErr || 0; running.posErr = L.posErr ?? null; measure.followByEye = !!L.followByEye;
  emit('lab', L);                 // the lab's notebook, rings and hidden rows come back with it; the date, place and view are left as they are
  step = Math.max(0, Math.min(L.steps.length - 1, k)); offer = null; stepEntered(step); renderCard(); card.open(); rememberLab(L.id, step); emit('labstep');
  return true;
}
/** Close the lab card (as its × does). */
export function closeLab() { if (card && card.isOpen()) card.close(); }
export function labLink(id) { const u = new URL(location.href); u.search = '?lab=' + encodeURIComponent(id); u.hash = ''; return u.toString(); }

/** Leave whatever activity is on: its cards, its sky and its date. (Not used since the Hubble's-law table moved under the flask, 2026-12-16.) */
async function endLab() {
  if (!lab.current) return;
  card.close();
  for (const id of ['stopwatch', 'events', 'compare', 'squareon', 'trails', 'corrections', 'spectro']) getCard(id).close();
  await applySetup({ closeOthers: true, tools: [], obs2: null, trail: null, clearMeasures: true, lightTime: true, land: homeLand(), t: Date.now(), play: true, rate: 1, mount: 'altaz', target: '', fov: 90,
    fx: { aberration: true, parallax: true, properMotion: true, earthShadow: false }, show: { ...LAB_SHOW } });
}
function closeBoxes() { const p = document.getElementById('timePop'); if (p) p.hidden = true; }
/** Buttons inside a step: <button data-do="swap"> and so on. They press a tool's own control; they never measure. */
// the Two observers panel's "Earth seen square-on…" opens it the same way as a step's button (under the prompt, which stays in view)
/** The step button says which it is now. */
const lightWords = () => document.querySelectorAll('[data-do="light"]').forEach((b) => { const t = `Light-travel time is ${state.lightTime ? 'on' : 'off'}: switch it ${state.lightTime ? 'off' : 'on'}`; if (b.textContent !== t) b.textContent = t; });
on('lightTime', lightWords); on('lab', () => setTimeout(lightWords, 0));
on('lab-square', () => DO.square({ keepFrom: true, dataset: {} }));
const DO = {
  swap: swapObservers,
  light: () => { set('lightTime', !state.lightTime); toast('Light-travel time is now ' + (state.lightTime ? 'on: you see things as they were.' : 'off: you see things as they are.'), { ms: 3200 }); },
  shadow: () => setFx('earthShadow', !state.fx.earthShadow),
  // the picture opens right under the prompt, the other cards folded, so that the prompt stays in view (it was scrolled off the top)
  square: (b) => {
    if (!b.keepFrom) setSquareFrom(b.dataset.from || 'Moon');
    const c = getCard('squareon'); if (!c) return;
    if (!card || card.root.hidden) { c.open(); return; }
    card.root.after(c.root);
    for (const id of ['stopwatch', 'compare', 'events', 'corrections']) { const o = getCard(id); if (o && o.isOpen()) o.root.classList.add('min'); }
    c.open(); const d = getDock(); d.scrollTop = Math.min(d.scrollTop, card.root.offsetTop);
  },
  stepdate: (b) => emit('step-date', b.dataset.l),      // ui.js: the date box's own steps
  goto: (b) => { state.playing = false; emit('rate'); setTime(Date.parse(b.dataset.t)); },
  nextring: (b) => emit('nextring', b.dataset.cl),      // js/labs/clusters.js: the next ringed star of a cluster
  // the Hubble's-law activity's step opens its table (js/hubble.js; also the flask menu and H)
  hubble: () => { const h = window.planetarium && window.planetarium.hubble; if (h && h.panel && !h.panel.isOpen()) h.panel.open(); },
  frame: (b) => jump(`Showed ${[b.dataset.a, b.dataset.b].map((x) => (x === 'Sun' || x === 'Moon' ? 'the ' : '') + x).join(' and ')}`, () => frameTwo(b.dataset.a, b.dataset.b), { kind: 'view' }),
};
/** Turn and zoom so that two bodies are both in the free sky, clear of the panels (data-do="frame" data-a="Moon" data-b="Sun"). */
function frameTwo(a, b) {
  const frame = getFrame(), bodies = getBodies(frame), ha = refHorApparent({ kind: 'body', id: a }, frame, bodies), hb = refHorApparent({ kind: 'body', id: b }, frame, bodies);
  if (!ha || !hb) return;
  const sep = Math.acos(Math.max(-1, Math.min(1, ha[0] * hb[0] + ha[1] * hb[1] + ha[2] * hb[2]))), mid = [ha[0] + hb[0], ha[1] + hb[1], ha[2] + hb[2]], n = Math.hypot(...mid) || 1;
  // the free sky: between the panels on the left and on the right, under the top bar and over the bottom bar
  const W = window.innerWidth, H = window.innerHeight, sh = (q) => q && !q.hidden && q.offsetWidth > 0 ? q.getBoundingClientRect() : null;
  const bar = document.querySelector('.bottombar');
  let l = 0, r = W, top = 56, bot = H - (bar ? bar.offsetHeight : 0);
  for (const q of document.querySelectorAll('.infopanel, .labsdock, .nbpanel')) { const k = sh(q); if (!k) continue;
    if (k.width > W * 0.7) { if (k.top > H / 2) bot = Math.min(bot, k.top); else top = Math.max(top, Math.min(k.bottom, H / 2)); continue; }      // a phone's sheets: above or below
    if (k.left + k.width / 2 < W / 2) l = Math.max(l, k.right); else r = Math.min(r, k.left); }
  const half = 0.8 * Math.min((r - l) / 2, (bot - top) / 2);      // each body this far from the middle, at most
  const s = half / (2 * Math.tan(sep / 4)), fov = Math.min(150, 4 * Math.atan(H / 2 / (2 * s)) * 180 / Math.PI);
  flyTo(mid.map((v) => v / n), { fov });
}
export function openLabsList() {
  if (!modal) {
    modal = el('div', { class: 'modal-backdrop labsmodal', id: 'labsModal' });
    let html = '<div class="modal" role="dialog" aria-label="Activities: classic measurements"><h2>Activities: classic measurements <button class="close" data-close aria-label="Close">&times;</button></h2>' +
      '<p style="color:#b7c2cd;font-size:13px;margin:0 0 4px">Each activity sets the date, the place and the view, and tells you what to measure. The numbers are yours to find: with the clock, the stopwatch and the angle tool.</p>';
    for (const g of GROUPS) {
      html += `<div class="labs-group">${g}</div><div class="labs-grid">` + LABS.filter((L) => L.group === g).map((L) => `<button data-lab="${L.id}"><b>${esc(L.title)}</b><small>${esc(L.who)}. ${esc(L.blurb)}</small></button>`).join('') + '</div>';
    }
    html += '</div>';
    modal.innerHTML = html;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('[data-close]')) { modal.classList.remove('show'); return; }
      const b = e.target.closest('button[data-lab]');
      if (b) { const L = labById(b.dataset.lab); jump(`Started the activity “${L ? L.title : b.dataset.lab}”`, () => startLab(b.dataset.lab), { kind: 'lab' }); return; }
    });
    modal.addEventListener('keydown', (e) => { if (e.key === 'Escape') { modal.classList.remove('show'); e.stopPropagation(); } else e.stopPropagation(); });
  }
  modal.classList.add('show');
  const f = modal.querySelector('.close'); if (f) f.focus();
}
export function initLabs() {
  card = makeCard('lab', 'Activity', { cls: 'lab-card', onClose(byUser) { if (lab.current && byUser) { closed = { id: lab.current.id, step }; toast('Activity panel closed. To bring it back: Activities (top bar) → Reopen the activity.', { ms: 5000 }); } forgetLab(); lab.current = null; measure.followByEye = false; running.id = null; running.photometer = false; running.lonErr = 0; running.posErr = null; emit('lab', null); emit('selection'); } });
  { const hb = el('button', { class: 'lc-back', type: 'button', title: BACK_TIP }, '&#8630; Back to this step'), head = card.root.querySelector('.lcard-head');
    head.insertBefore(hb, head.querySelector('button.mini')); hb.addEventListener('click', (e) => { e.stopPropagation(); backToStep('here'); }); }
  // the cards scroll together: once the lab's card is scrolled out of the column, a "Back to this step" stays at the top of it
  { const d = getDock(), fb = el('button', { class: 'lc-backfloat', type: 'button', title: BACK_TIP, hidden: true }, '&#8630; Back to this step');
    d.prepend(fb); fb.addEventListener('click', () => { backToStep('here'); d.scrollTop = 0; });
    const sync = () => { const r = card.root.getBoundingClientRect(), q = d.getBoundingClientRect(), off = !card.root.hidden && d.scrollTop > 0 && r.bottom < q.top + 70; if (fb.hidden === off) fb.hidden = !off; };
    d.addEventListener('scroll', sync, { passive: true }); document.addEventListener('labs-cards', () => setTimeout(sync, 0)); }
  card.body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.do) { const d = b.dataset.do; if (d === 'goto' || d === 'swap') jump(d === 'goto' ? 'Went to the date in this step' : 'Swapped the two observers', () => DO[d](b), { kind: 'progress' }); else DO[d](b); }
    else if (b.dataset.act === 'back' || b.dataset.act === 'stepstart') backToStep(b.dataset.act === 'back' ? 'here' : 'begin');
    else if (b.dataset.act === 'all') { all = !all; renderCard(); }
    else if (b.dataset.act === 'restart' && lab.current) jump('Restarted the activity', () => startLab(lab.current.id, { fresh: true }), { kind: 'lab' });
    else if (b.dataset.act === 'resume' && offer) { const o = offer; jump('Went back to where you were in this activity', () => resumeAt(o), { kind: 'lab' }); }
    else if (b.dataset.act === 'prev' || b.dataset.act === 'next') { const a = b.dataset.act; setLabStep(step + (a === 'next' ? 1 : -1)); const n = card.body.querySelector(`[data-act="${a}"]:not(:disabled)`); if (n) n.focus({ preventScroll: true }); }
    else if (b.dataset.act === 'calc') toggleCalc();
    else if (b.dataset.act === 'list') openLabsList();
    else if (b.dataset.act === 'link' && lab.current && navigator.clipboard) navigator.clipboard.writeText(labLink(lab.current.id)).then(() => { b.textContent = 'Link copied'; setTimeout(() => { b.textContent = 'Copy activity link'; }, 1600); }, () => {});
  });
  return card;
}
export { getCard, fmtLat, fmtLon };
