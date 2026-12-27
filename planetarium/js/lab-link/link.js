// lab-link/link.js: was this page opened by a lab guide? Read once, as the page loads, so that the panels can put a small "Send to
// lab guide" beside a reading. Kept apart from index.js because the panels import it. Nothing here sends anything.

import { isAllowed, parseHash } from './message.js';

const W = typeof window === 'undefined' || !window.location ? null : window;      // (the Node checks have no page)
const originOf = (url) => { try { return new URL(url).origin; } catch (e) { return null; } };

/** The window that opened this page (or holds it in a frame) and its origin: {win, origin}; origin null when it cannot be told. */
export function peer() {
  if (!W) return null;
  const framed = W.parent !== W, win = framed ? W.parent : W.opener;
  if (!win || win.closed) return null;
  try { const o = win.location.origin; if (o && o !== 'null') return { win, origin: o }; } catch (e) { /* another origin: the browser does not say which */ }
  const above = framed && W.location.ancestorOrigins && W.location.ancestorOrigins[0];
  return { win, origin: above || originOf(document.referrer) };
}

// telescope-control's Sky page also holds this app in a frame (?telescope=1): it is not a lab guide
const telescope = !!W && new URLSearchParams(W.location.search).get('telescope') === '1';
/** wants: the readings of the object panel, the angle tool's position angle and the Events finder that the guide asks for (?send=eclon,dist): those get a button of their own.
    at: the step of the activity that goes with the part the guide is in (1 is the first).
    extra: set by index.js, more rows for the object panel. */
export const link = { lab: null, step: null, at: 0, part: 0, inline: false, wants: new Set(), extra: () => [], shown: () => '' };
export function readLink() {
  if (!W || telescope) return;
  const h = parseHash(W.location.hash), p = peer();
  if (h) { link.lab = h.lab; link.step = h.step; link.at = h.at || 0; link.part = h.part || 0; }
  link.wants = new Set((new URLSearchParams(W.location.search).get('send') || '').split(',').filter((x) => /^[a-z]{1,12}$/.test(x)));
  link.inline = link.inline || !!h || !!(p && isAllowed(p.origin));
}
readLink();

/** What the guide answered to the last sending of a reading, by the reading's id: { text, now }. Shown under its buttons until the clock moves or the reading is another one (now: its name and number
    as they were sent). link.shown(id), set by index.js, gives them as they are at this moment. Its room is kept once it was used: the panels grow upward, and a button that jumps is missed by the next click. */
export const answers = new Map(), room = new Set();
const answerOf = (id) => { const a = answers.get(id); return a && a.now === link.shown(id) ? a.text : ''; };
const attr = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const wanted = (k) => link.inline && link.wants.has(k);
/** One labeled button for a reading that sits in a crowded place (a row of the object panel, a pin, an event). */
export const sendOne = (id, what, words = 'Send to guide') => `<button type="button" class="ll-b ll-one" data-labsend="${attr(id)}" title="Send ${attr(what)} to the guide" aria-label="${attr(words)}: ${attr(what)}">${attr(words)}</button>`;
/** The two small buttons beside a reading (index.js listens for them); '' unless a guide opened the page. */
export function sendButtons(id, what) {
  if (!link.inline) return '';
  const w = attr(what);
  return `<span class="ll-btns"><button type="button" class="ll-b" data-labsend="${id}" aria-label="Send to guide: ${w}">Send to guide</button><button type="button" class="ll-b quiet" data-labcopy="${id}" title="Copy one line of text, to paste into the guide" aria-label="Copy for the guide: ${w}">Copy for the guide</button>${answerOf(id) || room.has(id) ? `<span class="ll-ans">${attr(answerOf(id))}</span>` : ''}</span>`;
}
