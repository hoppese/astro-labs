// task.js: two parameters for a link from a course page.
//   task=<text>   one line at the top of the sky that says what to do ("Find where the Sun sets."). Plain text, 160 characters at most.
//   panel=0       the panel with the numbers of the selected object stays away until the student taps or clicks that object
//                 (or another one), so that a small screen shows the sky.

export const TASK_MAX = 160;
/** The task of an address, cleaned: plain words on one line, or ''. An address in it is left out: the line is no place for links. */
export function taskOf(q) {
  const t = String(q.get('task') || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\b(?:https?:\/\/|www\.)\S*/gi, '').replace(/\s+/g, ' ').trim();
  return t.length > TASK_MAX ? t.slice(0, TASK_MAX - 1).replace(/\s+\S*$/, '') + '…' : t;
}
/** Is the panel of the object asked away? (Only 0, no and off say so.) */
export const panelAway = (q) => /^(0|no|off|false)$/i.test(q.get('panel') || '');

export const panel = { away: false };
/** Once, at the start, before the address is tidied. */
export function initTask(q = new URLSearchParams(location.search), doc = document) {
  panel.away = panelAway(q);
  const t = taskOf(q); if (!t) return null;
  const el = doc.createElement('div'); el.className = 'tasktext'; el.setAttribute('role', 'note'); el.setAttribute('aria-label', 'What to do');
  el.textContent = t; doc.body.appendChild(el); return el;
}
