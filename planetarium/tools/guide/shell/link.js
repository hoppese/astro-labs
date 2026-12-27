// shell/link.js: what the guide accepts from the planetarium and from the graph pages. No page code here, so that
// tests/link.test.js can run it in Node. The contract: "planetarium -> lab guide measurements", version 1, 2026-12-25.
(function (root) {
  'use strict';
  const KINDS = ['position', 'separation', 'angle', 'time', 'magnitude', 'rise-set', 'screenshot-note', 'custom'];
  const PLANETARIUM = ['https://hoppese.github.io'];                       // where the public planetarium lives
  const HTTP = /^http:\/\/([\w.-]+)(:\d{1,5})?$/, host = (o) => (HTTP.exec(String(o)) || [])[1];      // a page that is being tried out, never the published one
  const MAX = 2e6;      // characters in one message (a picture of a graph is the largest)

  /** May a message from this origin be read? here: the guide's own origin. Previews count only for a guide that is itself a preview. */
  function originOk(origin, here) {
    if (typeof origin !== 'string' || !origin || origin === 'null') return false;
    return origin === here || PLANETARIUM.includes(origin) || (!!host(origin) && host(origin) === host(here));
  }
  const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : '');
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

  /** A clean copy with only the fields the contract names, or null. Everything else in the message is dropped. */
  function clean(m) {
    if (!plain(m) || m.type !== 'astro-measure' || m.v !== 1 || !KINDS.includes(m.kind)) return null;
    if (!(m.value === null || m.value === undefined || num(m.value) !== null)) return null;       // "12", NaN, {} are not numbers
    for (const k of ['ra', 'dec', 'alt', 'az']) if (m[k] !== undefined && m[k] !== null && num(m[k]) === null) return null;
    const out = { type: 'astro-measure', v: 1, kind: m.kind, lab: str(m.lab, 60) || null, step: str(m.step, 60) || null, label: str(m.label, 120) || m.kind, value: num(m.value), unit: str(m.unit, 16),
      object: str(m.object, 80) || null, object2: str(m.object2, 80) || null, time: str(m.time, 40) || null, site: null, extra: {} };
    for (const k of ['ra', 'dec', 'alt', 'az']) if (num(m[k]) !== null) out[k] = m[k];
    if (plain(m.site)) out.site = { name: str(m.site.name, 60), lat: num(m.site.lat), lon: num(m.site.lon) };
    if (plain(m.extra)) {      // from the graph pages: which box it belongs in (key), which row, and a picture of the graph
      if (str(m.extra.key, 40)) out.extra.key = str(m.extra.key, 40);
      if (str(m.extra.id, 64)) out.extra.id = str(m.extra.id, 64);          // one press of Send or Copy: a repeat is dropped
      for (const k of ['start', 'end']) if (str(m.extra[k], 40) && Number.isFinite(Date.parse(m.extra[k]))) out.extra[k] = str(m.extra[k], 40);
      if (str(m.extra.text, 120)) out.extra.text = str(m.extra.text, 120);  // what to show when the value is null or a Julian Date
      if (str(m.extra.selected, 80)) out.extra.selected = str(m.extra.selected, 80); for (const k of ['nth', 'count']) if (Number.isInteger(m.extra[k])) out.extra[k] = m.extra[k]; if (Array.isArray(m.extra.sites) && m.extra.sites.length === 2) out.extra.sites = m.extra.sites.map((q) => str(q, 80)); if (str(m.extra.cluster, 30)) out.extra.cluster = str(m.extra.cluster, 30); if (plain(m.extra.fx)) { const fx = Object.fromEntries(['aberration', 'parallax', 'properMotion', 'lightTime', 'refraction', 'sunDisk', 'flat'].filter((k) => typeof m.extra.fx[k] === 'boolean').map((k) => [k, m.extra.fx[k]])); if (Object.keys(fx).length) out.extra.fx = fx; }
      if (num(m.extra.positionAngle) !== null) out.extra.pa = m.extra.positionAngle;      // north through east, from the first end to the second
      for (const k of ['place', 'place2']) if (Array.isArray(m.extra[k]) && m.extra[k].length === 2 && m.extra[k].every((x) => num(x) !== null)) out.extra[k] = m.extra[k].slice();      // where a faint star is: it keeps its place when its name changes
      if (str(m.extra.row, 60)) out.extra.row = str(m.extra.row, 60);
      if (typeof m.extra.image === 'string' && m.extra.image.length < MAX && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(m.extra.image)) out.extra.image = m.extra.image;
    }
    return out;
  }

  /** The line on the clipboard: ASTROLAB1 and the JSON in base64url. */
  function encode(m) { const b = new TextEncoder().encode(JSON.stringify(m)); let s = ''; for (const c of b) s += String.fromCharCode(c); return 'ASTROLAB1 ' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  /** Every measurement in a pasted text (one or more lines, or a list in one line). Throws an Error in plain words. */
  function decode(text) {
    const t = String(text || '').trim(); if (!t) throw new Error('The box is empty. Copy a measurement first, then paste it here.');
    if (t.length > MAX) throw new Error('That is too long to be a measurement.');
    const found = [...t.matchAll(/ASTROLAB1[\s:.]*([A-Za-z0-9_=-]+)/g)]; if (!found.length) throw new Error('That is not a copied measurement: it should begin with ASTROLAB1. You can also type the number into the table yourself.');
    const out = [];
    for (const f of found) {
      let o; try { const s = atob(f[1].replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/')); o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)))); } catch (e) { throw new Error('That line was cut off or changed on the way. Copy it again.'); }
      for (const m of Array.isArray(o) ? o : [o]) { const c = clean(m); if (!c) throw new Error('That line does not hold a measurement this guide can read.'); out.push(c); }
    }
    return out;
  }

  // units that turn into one another; the student sees that it was done
  const UNITS = [{ deg: 1, arcmin: 1 / 60, arcsec: 1 / 3600 }, { d: 1, h: 1 / 24, min: 1 / 1440, s: 1 / 86400 }];
  const NAME = { '°': 'deg', degrees: 'deg', '′': 'arcmin', '″': 'arcsec', arcseconds: 'arcsec', arcminutes: 'arcmin', days: 'd', day: 'd', hours: 'h', seconds: 's' };
  const unit = (u) => NAME[u] || u || '';
  /** { value, changed } in the unit wanted, or null when the two units do not go together. */
  function convert(v, from, to) {
    const a = unit(from), b = unit(to); if (a === b || !a || !b) return { value: v, changed: false };
    for (const U of UNITS) if (a in U && b in U) return { value: v * U[a] / U[b], changed: true };
    return null;
  }
  /** What a box asking for `want` takes from m: "key" (extra.key or kind) or "kind.part" (part: value, ra, dec, alt, az). null: not for it. */
  function pick(m, want) {
    const [k, part = 'value'] = String(want).split('.'); if ((m.extra && m.extra.key) !== k && m.kind !== k) return null;
    const v = part === 'value' ? m.value : num(m[part]); if (v === null || v === undefined) return null;
    if (part !== 'value' && num(m.value) !== null && Math.abs(m.value - v) > 0.02) return null;      // the azimuth was sent: its altitude rides along, but is not what the student chose
    return { value: v, unit: part === 'value' ? m.unit : 'deg', exact: !!(m.extra && m.extra.key === k) };
  }
  const tidy = (v) => String(+v.toPrecision(6));
  const api = { KINDS, originOk, clean, encode, decode, convert, pick, unit, tidy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LabLink = api;
})(typeof self !== 'undefined' ? self : this);
