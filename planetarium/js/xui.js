// xui.js: small UI pieces shared by the teaching features (deep-sky list, Hubble lab, quiz):
// side panels that become bottom sheets on a phone, toasts, tooltips, and a few per-viewer settings.

import { emit } from './state.js';
import { takesKeys, keyReached } from './focus.js';

// ---- per-viewer settings for the extras (kept apart from state.js's own store) ----
const KEY = 'astro-labs.planetarium.extras.v1';
export const xs = { milkyWay: true, night: false, hintSeen: false, images: true, skySurvey: false };
export function loadXs() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o) for (const k of Object.keys(xs)) if (typeof o[k] === typeof xs[k]) xs[k] = o[k];
  } catch (e) { /* storage unavailable: defaults */ }
}
export function saveXs() { try { localStorage.setItem(KEY, JSON.stringify(xs)); } catch (e) { /* fine */ } }
/** A small JSON value of its own (e.g. the student's Hubble table). */
export function loadJSON(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; } }
export function saveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* fine */ } }

/** Read a number a person typed. {v} | {empty: true} | {err: what is wrong, in words}. "1,000" and "1 000" are a thousand, "12,5" is 12.5; a unit may follow. */
export function readNumber(text, unit = null) {
  const raw = String(text ?? '').trim();
  let s = raw.replace(/[−–]/g, '-').replace(/[\u00a0\u202f\u2009]/g, ' ');
  if (!s) return { empty: true };
  if (unit) s = s.replace(unit, '').trim();
  const num = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
  if (/^[+-]?[1-9]\d{0,2}([, ]\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/[, ]/g, '');
  else if (/^[+-]?\d*,\d+$/.test(s)) s = s.replace(',', '.');
  if (!num.test(s) || !isFinite(+s)) return { err: `“${raw}” is not a number I can read. Type it like 1234.5 or 1,234.5.` };
  return { v: +s };
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const isNarrow = () => window.matchMedia('(max-width: 560px)').matches;
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

// ---- panels ---------------------------------------------------------------------------
/** Hold a button marked data-hold (a step of the clock) and it goes on; a tap is one step. One listener for the page, so a card may be drawn again under it. */
let holding = null, eat = 0;
export function initHold(doc = document) {
  const stop = () => { if (!holding) return; clearTimeout(holding.t); if (holding.n) eat = performance.now(); holding = null; };
  doc.addEventListener('pointerdown', (e) => {
    stop(); const b = e.target.closest && e.target.closest('[data-hold]'); if (!b || b.disabled || (e.pointerType === 'mouse' && e.button)) return;
    const h = holding = { b, n: 0, t: 0 }, go = () => { if (holding !== h || !b.isConnected || b.hidden) { stop(); return; } h.n++; b.click(); h.t = setTimeout(go, 110); };
    h.t = setTimeout(go, 480);
  });
  for (const t of ['pointerup', 'pointercancel', 'blur']) (t === 'blur' ? window : doc).addEventListener(t, stop);
  doc.addEventListener('pointerout', (e) => { if (holding && e.target === holding.b && !holding.b.contains(e.relatedTarget)) stop(); });
  doc.addEventListener('click', (e) => { if (e.isTrusted && e.detail && performance.now() - eat < 400 && e.target.closest && e.target.closest('[data-hold]')) { e.preventDefault(); e.stopPropagation(); eat = 0; } }, true);      // the click at the end of a hold is not one more step
  doc.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-hold]')) e.preventDefault(); });
}
const panels = [];
const CHEV = '<svg class="line" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg>';

/** A docked panel: right side on a laptop, bottom sheet on a phone. Only one is open at a time. */
export function makePanel({ id, title, cls = '', onOpen, onClose, mayClose }) {
  const root = el('section', 'xpanel ' + cls);
  root.id = id; root.hidden = true; root.setAttribute('aria-label', title);
  root.innerHTML = `<header class="xp-head"><button class="xp-grip" type="button" aria-label="Collapse or expand this panel" aria-expanded="true">${CHEV}</button>` +
    `<h2>${esc(title)}</h2><span class="xp-sub"></span><button class="close" type="button" data-x="close" aria-label="Close ${esc(title)}">&times;</button></header><div class="xp-body"></div>`;
  document.body.appendChild(root);
  const grip = root.querySelector('.xp-grip');
  let opener = null;             // the button that opened it, when that was done from the keyboard
  const p = {
    el: root, body: root.querySelector('.xp-body'), sub: root.querySelector('.xp-sub'),
    isOpen: () => !root.hidden,
    open() {
      if (!root.hidden) { p.peek(false); return; }
      for (const q of panels) if (q !== p) q.close();
      const d = document.getElementById('drawer'); if (d) d.hidden = true;
      const a = document.activeElement; opener = a && keyReached(a) ? a : null;
      root.hidden = false; p.peek(false);
      if (onOpen) onOpen();
      // opened from the keyboard: go on reading and tabbing inside it (a box the panel itself focused keeps the focus)
      if (opener && !root.contains(document.activeElement)) { const h = root.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
      emit('render');
    },
    /** byUser: ×, Esc or the panel's own button. mayClose() may then say no (the quiz asks first). */
    close(byUser = false) {
      if (root.hidden || (byUser && mayClose && !mayClose())) return;
      const inside = root.contains(document.activeElement);
      root.hidden = true;
      if (onClose) onClose();
      emit('render');
      const to = opener && opener.isConnected && opener.offsetParent ? opener : document.getElementById('sky'); if (to && inside) to.focus({ preventScroll: true });
    },
    toggle() { if (root.hidden) p.open(); else p.close(true); },
    /** Collapse to just the header (used on a phone so the sky shows after "go to"). */
    peek(on) { root.classList.toggle('peek', !!on); grip.setAttribute('aria-expanded', String(!on)); },
    peeked: () => root.classList.contains('peek'),
  };
  grip.addEventListener('click', () => p.peek(!p.peeked()));
  root.querySelector('[data-x="close"]').addEventListener('click', () => p.close(true));
  // typing in a panel must not trigger the sky's keyboard shortcuts
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' && takesKeys(e.target, e)) e.stopPropagation();
  });
  panels.push(p);
  return p;
}
export const openPanel = () => panels.find((p) => p.isOpen()) || null;
export function closePanels() { for (const p of panels) p.close(); }

// ---- toast ------------------------------------------------------------------------------
let toastEl = null, toastTimer = 0;
/** A short message near the top of the sky. kind: '' | 'warn' | 'err'. */
export function toast(text, { ms = 4200, kind = '' } = {}) {
  if (!toastEl) { toastEl = el('div', 'xtoast'); toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); toastEl.hidden = true; document.body.appendChild(toastEl); }
  toastEl.className = 'xtoast' + (kind ? ' ' + kind : '');
  toastEl.textContent = text; toastEl.hidden = false;
  document.dispatchEvent(new CustomEvent('app-notice'));      // layout.js finds it a place clear of the panels
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
}
/** A number box whose old value is replaced by what is typed: the first click into it selects all of it (a later click places the caret as usual).
 *  Nothing is rewritten while typing. `sel` picks the boxes inside `root`. */
export function selectAllOnFocus(root, sel) {
  // (a box can have the focus already, given it when its panel opened: the first click still selects; `picked` = the user has clicked into it since)
  root.addEventListener('mousedown', (e) => { const i = e.target.closest && e.target.closest(sel); if (i && !i.dataset.picked && e.button === 0) { e.preventDefault(); i.dataset.picked = '1'; i.focus(); try { i.select(); } catch (er) { /* fine */ } } });
  root.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches(sel)) try { e.target.select(); } catch (er) { /* fine */ } });
  root.addEventListener('focusout', (e) => { if (e.target.dataset) delete e.target.dataset.picked; });
}
export function hideToast() { if (toastEl) toastEl.hidden = true; }

// ---- tooltips: the same bubble the toolbar uses, for any element with data-tip ----------
let tipEl = null;
function tipBox() {
  if (!tipEl) { tipEl = el('div', 'tip xtip'); tipEl.hidden = true; document.body.appendChild(tipEl); }
  return tipEl;
}
/** Give `node` a tooltip (text, optional shortcut key). Replaces a native title so the two never double up. */
export function addTip(node, text, key = '') {
  node.removeAttribute('title');
  node.dataset.tip = text; if (key) node.dataset.tipKey = key;
  if (!node.getAttribute('aria-label')) node.setAttribute('aria-label', key ? `${text} (${key})` : text);
  if (node.dataset.tipBound) return;
  node.dataset.tipBound = '1';
  const show = () => {
    const t = tipBox();
    t.innerHTML = esc(node.dataset.tip) + (node.dataset.tipKey ? `<kbd>${esc(node.dataset.tipKey)}</kbd>` : '');
    t.hidden = false;
    const r = node.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    const below = r.top < window.innerHeight / 2;
    t.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
    t.style.top = (below ? r.bottom + 8 : r.top - h - 8) + 'px';
  };
  const hide = () => { if (tipEl) tipEl.hidden = true; };
  node.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); });
  node.addEventListener('focus', () => { if (node.matches(':focus-visible')) show(); });
  node.addEventListener('pointerleave', hide);
  node.addEventListener('blur', hide);
  node.addEventListener('click', hide);
}

/** Start a download of text or a Blob under the given file name. */
export function download(name, data, type = 'text/plain') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
