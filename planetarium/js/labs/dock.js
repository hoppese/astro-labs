// labs/dock.js: the stack of small cards at the top right that hold the measurement tools
// (lab prompt, stopwatch, events, second observer, trails, corrections). Cards can be minimised.

import { el } from './util.js';
import { takesKeys } from '../focus.js';

let dock = null;
const cards = {};
export function getDock() {
  if (!dock) {
    dock = el('div', { class: 'labsdock', id: 'labsDock' }); document.body.appendChild(dock);
    // --dock-h = the height the open cards take (0 when none): on a phone the object-info sheet sits above the
    // cards instead of underneath them (css/labs.css)
    // --dock-l = the strip at the right that the cards take (0 when none, and on a phone): the date box and the read-out stand beside it, never over it
    const sync = () => {
      const open = !!dock.querySelector('.lcard:not([hidden])') && dock.offsetHeight > 0, root = document.documentElement, set = (k, v) => { if (root.style.getPropertyValue(k) !== v) root.style.setProperty(k, v); };
      set('--dock-h', (open ? dock.offsetHeight + 6 : 0) + 'px');
      const b = document.body.getBoundingClientRect(), left = open && window.innerWidth > 560 ? Math.round(b.right - dock.getBoundingClientRect().left) + 8 : 0;
      set('--dock-l', left + 'px');
      root.classList.toggle('pop-wide', left > 0 && b.width - left >= 660);
    };
    new ResizeObserver(sync).observe(dock);
    window.addEventListener('resize', () => requestAnimationFrame(sync));
    setInterval(sync, 400);             // a side panel that opens moves the cards without resizing them
    document.addEventListener('labs-cards', () => requestAnimationFrame(sync));
  }
  return dock;
}
/** Create a card. Returns {root, body, open(), close(), toggle(), isOpen()}. */
export function makeCard(id, title, { onOpen, onClose, cls = '' } = {}) {
  const root = el('section', { class: 'lcard ' + cls, id: 'card-' + id, hidden: true, 'aria-label': title });
  const head = el('div', { class: 'lcard-head' });
  const ttl = el('span', { class: 'ttl' }); ttl.textContent = title;
  const minB = el('button', { class: 'mini', type: 'button', title: 'Minimize', 'aria-label': 'Minimize ' + title }, '&#8211;');
  const closeB = el('button', { class: 'mini', type: 'button', title: 'Close', 'aria-label': 'Close ' + title }, '&times;');
  head.append(ttl, minB, closeB);
  const body = el('div', { class: 'lcard-body' });
  root.append(head, body);
  getDock().appendChild(root);
  const card = {
    id, root, body, title: ttl,
    isOpen: () => !root.hidden,
    open() { const was = root.hidden; root.hidden = false; root.classList.remove('min'); if (was && onOpen) onOpen(); root.scrollIntoView({ block: 'nearest' }); document.dispatchEvent(new CustomEvent('labs-cards')); },
    /** byUser: × or the menu entry, not a lab being set up */
    close(byUser = false) { if (root.hidden) return; root.hidden = true; if (onClose) onClose(byUser); document.dispatchEvent(new CustomEvent('labs-cards')); },
    toggle() { if (root.hidden) card.open(); else card.close(true); },
  };
  minB.addEventListener('click', () => root.classList.toggle('min'));
  ttl.addEventListener('click', () => { if (root.classList.contains('min')) root.classList.remove('min'); });
  closeB.addEventListener('click', () => card.close(true));
  // typing in a card must not trigger the sky's keyboard shortcuts
  root.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && takesKeys(e.target, e)) e.stopPropagation(); });
  new MutationObserver(() => { const m = root.classList.contains('min'), w = m ? 'Open' : 'Minimize'; if (minB.title === w) return; minB.textContent = m ? '+' : '\u2013'; minB.title = w; minB.setAttribute('aria-label', w + ' ' + title); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  cards[id] = card;
  return card;
}
export const getCard = (id) => cards[id];
export const openCards = () => Object.values(cards).filter((c) => c.isOpen()).map((c) => c.id);
