// lab-link/message.js: the message that carries one measurement from the planetarium to a lab guide, its one-line form for the
// clipboard, and the list of places it may be sent to. Pure functions, no page: tools/check-lab-link.mjs tests them.
//
// The message (v1): { type: 'astro-measure', v: 1, lab, step, kind, label, value, unit, object, object2,
//                     ra?, dec?, alt?, az?, time, site?, extra }
// The guide's receiving side reads the same shape. No student identity is in it, and nothing goes to a server.

export const KINDS = ['position', 'separation', 'angle', 'time', 'magnitude', 'rise-set', 'screenshot-note', 'custom'];
export const CHANNEL = 'astro-lab-v1';
export const LINE_TAG = 'ASTROLAB1';

/** Origins a measurement may go to. */
export const ALLOWED = ['https://hoppese.github.io'];
/** Is `origin` ("https://host" or "http://host:port", nothing after it) on the list? A copy of this app that is being tried out (http, never the
 *  published site) also answers to a guide on its own host, whatever the port. here: this page's origin. */
export function isAllowed(origin, here = globalThis.location ? globalThis.location.origin : '') {
  if (typeof origin !== 'string') return false;
  let u; try { u = new URL(origin); } catch (e) { return false; }
  if (u.origin !== origin) return false;                   // a path, a user name, a capital letter: not an origin
  if (ALLOWED.includes(origin)) return true;
  let h; try { h = new URL(here); } catch (e) { return false; }
  return u.protocol === 'http:' && h.protocol === 'http:' && u.hostname === h.hostname;
}
/** The entries that are whole origins: what to try when the page that opened this one cannot be told. */
export const FIXED_ORIGINS = ALLOWED;

const ID = /^[A-Za-z0-9][\w.:-]{0,63}$/;
/** "#lab=jupiter-mass&step=3" -> {lab, step}, each null when missing or not a plain id; null when there is no lab. */
export function parseHash(hash) {
  const q = new URLSearchParams(String(hash || '').replace(/^#/, '')), id = (k) => { const v = q.get(k); return v && ID.test(v) ? v : null; };
  const lab = id('lab'); const n = (k) => { const v = +(q.get(k) || 0); return Number.isInteger(v) && v > 0 && v < 100 ? { [k]: v } : {}; }; return lab ? { lab, step: id('step'), ...n('at'), ...n('part') } : null;
}

const text = (s, n = 120) => { const t = s == null ? '' : String(s).replace(/\s+/g, ' ').trim(); return t ? t.slice(0, n) : null; };
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** One reading {kind, label, value, unit, object, object2, ra, dec, alt, az, extra} and where and when -> the message. */
export function buildMessage(r, { lab = null, step = null, timeMs, site = null }) {
  if (!KINDS.includes(r.kind)) throw new Error('lab-link: no such kind: ' + r.kind);
  const t = new Date(timeMs); if (!Number.isFinite(t.getTime())) throw new Error('lab-link: no time');
  const m = { type: 'astro-measure', v: 1, lab, step, kind: r.kind, label: text(r.label) || 'Reading', value: num(r.value), unit: text(r.unit, 16), object: text(r.object), object2: text(r.object2) };
  for (const k of ['ra', 'dec', 'alt', 'az']) if (num(r[k]) != null) m[k] = r[k];
  m.time = t.toISOString();
  if (site) m.site = { name: text(site.name), lat: num(site.lat), lon: num(site.lon) };
  m.extra = { ...(r.extra || {}) };
  return m;
}
/** "Io to Jupiter 2.345 arcmin": what the student is told was sent. */
export function describe(m) {
  const v = m.extra && m.extra.text ? m.extra.text : m.value == null ? '' : `${String(m.value).replace('-', '−')}${m.unit ? ' ' + m.unit : ''}`;
  return v ? `${m.label} ${v}` : m.label;
}

/** The separation in the unit a person would say it in (or in `unit`), to the digits the angle tool shows. */
export function sepValue(deg, unit = deg >= 1 ? 'deg' : deg >= 1 / 60 ? 'arcmin' : 'arcsec') {
  return { value: unit === 'deg' ? +deg.toFixed(4) : unit === 'arcmin' ? +(deg * 60).toFixed(3) : +(deg * 3600).toFixed(2), unit };
}
/** The first number in a row of the object panel ("−1.46 (V)" -> -1.46), or null. */
export function firstNumber(s) { const m = /[-−+]?\d[\d,]*(\.\d+)?/.exec(String(s || '')); return m ? +m[0].replace('−', '-').replace(/,/g, '') : null; }

// ---- the clipboard line: ASTROLAB1, a space, the JSON (UTF-8) in base64url without padding ----
export function encodeLine(m) {
  let b = ''; for (const c of new TextEncoder().encode(JSON.stringify(m))) b += String.fromCharCode(c);
  return `${LINE_TAG} ${btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
/** The message in a pasted line, or null. */
export function decodeLine(line) {
  const g = /^\s*ASTROLAB1[\s.:]*([A-Za-z0-9_-]+)=*\s*$/.exec(String(line || '')); if (!g) return null;
  try {
    const b = atob(g[1].replace(/-/g, '+').replace(/_/g, '/')), m = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b, (c) => c.charCodeAt(0))));
    return m && m.type === 'astro-measure' && m.v === 1 && KINDS.includes(m.kind) ? m : null;
  } catch (e) { return null; }
}
