// notebook/keys.js: which keys the notebook keeps and which go on to the sky (host.js). Pure enough for tools/check-notebook.mjs.
// Typing in a cell, a box or a list, and keys in a dialog or a menu of the notebook, stay in the notebook. Everything else goes to
// the sky: after Record, or after a click on a notebook button or tab, the sky's keys (] [ > < Shift + →, letters) work at once.

import { takesKeys } from '../focus.js';

/** A key pressed while the focus is somewhere in the notebook: does it belong to the notebook (true) or to the sky? */
export function notebookKey(e, el = e.target) {
  if (e.key === 'Escape' || e.key === 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return true;
  if (!el || !el.closest) return false;
  if (takesKeys(el, e) || el.closest('.nb-modal:not([hidden]), .nb-pop:not([hidden]), .nb-about, [role=dialog]')) return true;
  if ((e.key === 'Enter' || e.key === ' ') && el.matches('button, summary, a, input, [tabindex="0"]')) return true;      // pressing what the keyboard reached
  if (e.key.startsWith('Arrow') && !e.shiftKey && el.matches('.nb-split, .nb-tablewrap, input, select, [role=tab]')) return true;      // the divider, scrolling the table
  return false;
}

