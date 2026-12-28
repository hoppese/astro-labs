// shell/guide.js: a lab guide shown one part at a time (Seth, 2026-12-25: "split all the lab guides out into sections, kind
// of like we have with the bridges"). The step logic and the checks follow astro-book bridge/steps.js (2026-12-20).
// - Continue opens when the part's quick checks are right and its boxes are filled in. A wrong pick costs nothing.
// - Everything typed is kept in this browser only (localStorage, astro-guide:<lab>). Nothing goes to a server.
// - Numbers may arrive from the planetarium and the graph page (link.js); every box can also be typed by hand. What arrives never takes
//   the place of a number that is already there without asking.
// - Sums: every box the student works out is checked against the student's own numbers. One that does not fit stays red until it is
//   mended, is named beside Continue, and is flagged on the hand-in sheet.
// - ?preview=<the instructor's words>: "Unlock all parts" (README.md). Without JavaScript the page is an ordinary long page.
(function () {
  'use strict';
  // ------------------------------------------------------------------ sums (tested in tests/guide.test.js)
  const FN = { peakat: (x, y) => x[y.indexOf(Math.max(...y.filter(Number.isFinite)))], later: (x, y, dt) => { const l = x.map((a, i) => [a, y[i]]).filter(([a, b]) => Number.isFinite(a + b)).sort((a, b) => a[0] - b[0]), t = FN.peakat(x, y) + dt, k = l.findIndex(([a]) => a >= t); return k > 0 ? l[k - 1][1] + (l[k][1] - l[k - 1][1]) * (t - l[k - 1][0]) / (l[k][0] - l[k - 1][0]) : NaN; }, yearly: (y, v) => { const d = y.flatMap((a, i) => y.flatMap((b, k) => (Math.abs(b - a - 1) < 0.03 && Number.isFinite(v[i] + v[k]) ? [(v[k] - v[i]) / (b - a)] : []))); return d.length ? d.reduce((p, q) => p + q, 0) / d.length : NaN; }, interp: (x, ...t) => { const j = t.findIndex((p) => x <= p[0]), k = Math.min(t.length - 1, Math.max(1, j < 0 ? t.length - 1 : j)), [a, b] = [t[k - 1], t[k]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }, most: (a) => Math.max(...a.filter(Number.isFinite)), least: (a) => Math.min(...a.filter(Number.isFinite)), firstof: (a) => a.find(Number.isFinite), lastof: (a) => a.filter(Number.isFinite).pop(), ln: Math.log, log: Math.log10, frac: (v) => v - Math.floor(v), cbrt: Math.cbrt, sqrt: Math.sqrt, abs: Math.abs, sin: (d) => Math.sin(d * Math.PI / 180), cos: (d) => Math.cos(d * Math.PI / 180), atan: (v) => Math.atan(v) * 180 / Math.PI, avg: (a) => { const v = a.filter(Number.isFinite); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : NaN; } };
  /** A typed number: 1,050 · 4.4 million · 3.2e6 · −85. NaN when it is not one. */
  function parse(t) {
    let s = String(t == null ? '' : t).trim().toLowerCase().replace(/[\u2212\u2013\u207b]/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/e\+/, 'e').replace(/\s*[x×*]\s*10\s*\^?\s*(-?\d+)$/, 'e$1'), k = 1;
    let w; while ((w = /\s*(thousand|million|billion|trillion)$/.exec(s))) { k *= { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 }[w[1]]; s = s.slice(0, w.index); }
    s = s.replace(/^\+/, ''); const sx = /^(-?)(\d+(?:\.\d+)?) *° *(?:(\d+(?:\.\d+)?) *['′’] *)?(?:(\d+(?:\.\d+)?) *(?:["″”]|''|′′) *)?$/.exec(s) || /^(-?)(\d+) *[:h] *(\d{1,2}) *(?:[:m] *(?:(\d{1,2}(?:\.\d+)?) *s?)?)?$/.exec(s); if (sx) return (sx[1] ? -1 : 1) * (+sx[2] + (+sx[3] || 0) / 60 + (+sx[4] || 0) / 3600);
    if (/^-?\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, '');
    return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/.test(s) ? Number(s) * k : NaN;
  }
  /** A number for reading: 1,050 · 4.41 million · 0.0106. */
  function show(v, figs = 4) {
    if (!Number.isFinite(v)) return '?'; const a = Math.abs(v), neg = v < 0 ? '−' : '';
    for (const [n, w] of [[1e15, 'million billion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]) if (a >= n) return neg + (+(a / n).toPrecision(figs)).toLocaleString('en-US', { maximumFractionDigits: 6 }) + ' ' + w;
    if (a && a < 1e-6) return neg + a.toExponential(2).replace(/e-(\d+)/, ' × 10⁻$1').replace(/⁻(\d+)/, (m, d) => '⁻' + [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''));
    return neg + (+a.toPrecision(Math.max(figs, a >= 1000 ? 5 : figs))).toLocaleString('en-US', { maximumFractionDigits: 10 });
  }
  const names = (f) => [...new Set((f.replace(/\d[\d.]*e[+-]?\d+/g, ' 0 ').match(/[A-Za-z][A-Za-z0-9_]*/g) || []).filter((n) => !FN[n]))];
  /** The value of a guide's formula. get(name): a number, or a list for a column. The formulas come from the guide's author. */
  function work(f, get) { const n = names(f); try { const v = new Function(...Object.keys(FN), ...n, 'return (' + f.replace(/\^/g, '**') + ')')(...Object.values(FN), ...n.map(get)); return typeof v === 'number' ? v : NaN; } catch (e) { return NaN; } }
  /** The same formula with the student's numbers in it, as they were typed: 41 × 0.085 ÷ 20. typed(name): the words in that box. */
  function spell(f, get, typed, units) {
    const num = (n) => { const v = get(n), t = String((typed && typed(n)) || '').trim(); return v < 0 ? `(${show(v)})` : /^\d{0,4}(\.\d+)?$|[a-z,]/i.test(t) && t && !/\de[+-]?\d/i.test(t) && parse(t) === v ? t : show(v); };
    const ip = /^interp\((\w+), *(.*)\)$/.exec(f.trim()); if (ip) { const x = get(ip[1]), t = JSON.parse('[' + ip[2] + ']'), j = t.findIndex((p) => x <= p[0]), k = Math.min(t.length - 1, Math.max(1, j < 0 ? t.length - 1 : j)), [a, b] = [t[k - 1], t[k]]; return Number.isFinite(x) ? `${show(a[1], 5)} + ${show(b[1] - a[1], 5)} × (${show(x)} − ${a[0]}) ÷ (${b[0]} − ${a[0]})` : '?'; }
    return f.replace(/(\d[\d.]*)e(\d+)/g, (m, a, e) => '(' + a + ' × 10' + [...e].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('') + ')').replace(/abs\(([^()]*)\)/g, (m, x, at, all) => { const two = /^\s*(\w+)\s*-\s*(\w+)\s*$/.exec(x), v = work(x, get); if (!two) return String(Math.abs(v)); const s = v < 0 ? `${two[2]} - ${two[1]}` : `${two[1]} - ${two[2]}`; return m === all.trim() ? s : `(${s})`; }).replace(/(^|[^\w.,])(\d{4,})(?![\d.,])/g, (m, a, d) => a + show(Number(d), 6))
      .replace(/[A-Za-z][A-Za-z0-9_]*/g, (n) => { if (/^(million|billion|trillion)$/.test(n)) return n; if (FN[n]) return { cbrt: 'cube root of ', sqrt: 'square root of ', avg: 'average of ' }[n] || n; const v = get(n); return Array.isArray(v) ? v.filter(Number.isFinite).map((x) => show(x)).join(', ') : num(n) + (units ? units(n) : ''); })
      .replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/\^/g, ' to the power ').replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\s*-\s*/g, ' − ').replace(/\s+/g, ' ').trim();
  }
  /** What one step in the last digit of a typed number is worth: 0.1 for 6.2, 1 for 6, 100,000 for 600,000. 0 when that is not plain. */
  function unit(t) {
    const x = Math.abs(parse(t)), m = /(\d[\d,]*)(?:\.(\d*))?|\.(\d+)/.exec(String(t)); if (!m || !(x > 0)) return 0;
    const n = m[3] ? +('.' + m[3]) : +(m[1].replace(/,/g, '') + '.' + (m[2] || '0')), k = x / n, e = Math.log10(k); if (!n || Math.abs(e - Math.round(e)) > 1e-9) return 0;
    const d = m[3] || m[2]; return k * (d ? 10 ** -d.length : 10 ** /0*$/.exec(m[1].replace(/,/g, ''))[0].length);
  }
  /** Does the typed answer t fit v, what the student's own numbers give? 'good'; 'more': v rounded, but too far; 'miss'.
      Within tol (2% unless the box says otherwise). slack: how far v itself may be out because the numbers before it were rounded.
      figs: the fewest figures that keep the lesson of this box. A right rounding to that many figures or more passes too, if it is within 3% of v: 1.4 for 1.438 and 45,000 for
      44,735, but not 40,000. Without figs= a box takes two, unless its own tol is tighter than 2% or it is a keep box (the next step needs it): then only tol counts.
      So 366 passes for 366.24 turns (figs=3), and 370 does not. */
  function judge(t, v, tol = 0.02, keep = false, slack = 0, figs = 0) {
    const x = parse(t), d = Math.abs(x - v), a = Math.abs(v); if (d <= tol * a + Math.min(slack, 0.05 * a) + 1e-12) return 'good';
    const least = figs || (keep || tol < 0.02 ? 0 : 2);
    if (least && a > 0 && d <= 0.03 * a) for (let n = least; n < 9; n++) { const q = 10 ** (Math.floor(Math.log10(a)) + 1 - n); if (d <= q / 2 * (1 + 1e-9) && Math.abs(x / q - Math.round(x / q)) < 1e-6) return 'good'; }
    return d <= unit(t) / 2 * (1 + 1e-9) && d <= 0.5 * a ? 'more' : 'miss';
  }
  /** Telescope time in dollars and in words, at $75 for an hour of exposure. */
  const dollars = (s) => { const d = s / 48; return d < 0.15 ? 'a few cents' : `about $${d < 10 ? d.toFixed(2) : Math.round(d).toLocaleString('en-US')}`; }, lasting = (s) => (s >= 5400 ? `${+(s / 3600).toFixed(1)} hours` : s >= 120 ? `${+(s / 60).toFixed(s < 600 ? 1 : 0)} minutes` : `${Math.max(1, Math.round(s))} second${Math.round(s) > 1 ? 's' : ''}`);
  /** Seconds that are paid for: Skynet counts at least one second for each picture. */
  const paid = (s, n) => Math.max(1, s) * n;
  function when(t) {
    t = String(t || '').replace(/\u2212/g, '-').trim(); if (/^\d{7}(\.\d+)?$/.test(t)) return { s: (Number(t) - 2440587.5) * 86400, abs: true };
    const dd = /^([+-]?\d{1,6})-(\d{1,2})-(\d{1,2})(?: *UTC)?$/.exec(t); if (dd) { const d = new Date(0); d.setUTCFullYear(+dd[1], dd[2] - 1, +dd[3]); return { s: d.getTime() / 1000 + 43200, abs: true, day: true }; }
    const w = /^(?:[A-Z][a-z]+day,? +)?([A-Z][a-z]{2,8})\.? +(\d{1,2})(?:st|nd|rd|th)?,? +(\d{4})$/i.exec(t), n = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})$/.exec(t), mo = w ? ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].findIndex((x) => x.startsWith(w[1].toLowerCase().replace(/^sept$/, 'sep'))) : n ? n[1] - 1 : -1;
    if (mo >= 0 && mo < 12) { const q = w || n, d = new Date(Date.UTC(+q[3] < 100 ? 2000 + +q[3] : +q[3], mo, +q[2], 12)); return d.getUTCMonth() === mo ? { s: d.getTime() / 1000, abs: true, day: true } : null; }
    const m = /^([+-]?\d{1,6})-(\d{1,2})-(\d{1,2})[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?\s*(.*)$/.exec(t);
    if (m) { const z = /UTC *([+-]) *(\d{1,2})(?::(\d{2}))?(?::(\d{2}))?/.exec(m[7]), d = new Date(0); if (!z && m[7].trim() && !/UTC|^Z$/i.test(m[7])) return null; d.setUTCFullYear(+m[1], m[2] - 1, +m[3]); return { s: d.getTime() / 1000 + m[4] * 3600 + m[5] * 60 + +(m[6] || 0) - (z ? (z[1] === '-' ? -1 : 1) * (z[2] * 3600 + (z[3] || 0) * 60 + +(z[4] || 0)) : 0), abs: true, ...(m[7].trim() ? {} : { free: true }) }; }
    const c = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t); return c ? { s: c[1] * 3600 + c[2] * 60 + +(c[3] || 0), abs: false } : null;
  }
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => { let s = String(c == null ? '' : c); if (/^[=+@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n') + '\r\n';
  function fnv(s) { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  /** What is saved, cleaned: checks done, furthest part, values typed, where they came from. */
  function readSaved(raw, S) { let o = null; try { o = JSON.parse(raw); } catch (e) { /* nothing saved */ } o = o && typeof o === 'object' ? o : {}; const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'string')) : {}); return { c: new Set(Array.isArray(o.c) ? o.c.filter((x) => typeof x === 'string') : []), f: Number.isInteger(o.f) ? Math.max(0, Math.min(S - 1, o.f)) : 0, k: Number.isInteger(o.k) ? Math.max(0, Math.min(S - 1, o.k)) : null, v: obj(o.v), src: obj(o.src), how: obj(o.how), pic: obj(o.pic), view: obj(o.view) }; }
  /** Not an answer yet: nothing but signs or x's; in a long box also anything without a word of two letters or a number. */
  const blank = (t, long) => !/[\p{L}\d]/u.test(t) || /^[x\W_]*$/i.test(t) && !/[^\x00-\x7f]/.test(t) || !!long && !/\p{L}{2}|\d/u.test(t);
  /** Is n so far outside min..max that it cannot be a reading at all? A little outside is only marked: the ranges are wide, but they are not laws. */
  function absurd(n, min, max) { const lo = parse(min), hi = parse(max), w = hi - lo; return Number.isFinite(lo) && n < (lo > 0 ? lo / 2 : lo - (w || 0)) || Number.isFinite(hi) && n > hi + (Number.isFinite(w) ? w : Math.abs(hi)); }
  const api = { blank, absurd, parse, show, work, spell, unit, judge, dollars, lasting, paid, names, when, csv, fnv, readSaved };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  const doc = document, main = doc.querySelector('main[data-guide]'); if (!main) return;
  const el = (tag, at, ...kids) => { const n = doc.createElement(tag); for (const k in at || {}) if (at[k] != null) n.setAttribute(k, at[k]); n.append(...kids.filter((k) => k != null)); return n; };
  const $$ = (s, r = main) => [...r.querySelectorAll(s)], LAB = main.dataset.guide, PSET = (() => { try { return JSON.parse(doc.getElementById('practice').textContent); } catch (e) { return null; } })(), PRACTICE = !!PSET && new URLSearchParams(location.search).has('practice'), KEY = 'astro-guide:' + LAB + (PRACTICE ? ':practice' : ''), L = window.LabLink;
  const steps = $$('section.step'), S = steps.length, last = S - 1, store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
  if (PRACTICE && !store.get(KEY)) { const own_ = readSaved(store.get('astro-guide:' + LAB), S), v = PSET.v; store.set(KEY, JSON.stringify({ c: [...own_.c].filter((x) => !x.startsWith('skip:')), f: own_.f, k: own_.k, v, src: Object.fromEntries(Object.keys(v).map((f) => [f, 'the practice set'])) })); }
  const M = readSaved(store.get(KEY), S), F = {}; let cur = M.k == null ? M.f : Math.min(M.k, M.f), open_ = false;
  // names and date for the sheet: kept in this browser like the rest, sent nowhere
  const sheetBox = doc.getElementById('sheet'), who = (f, t, v) => el('label', {}, t + ' ', el('input', { class: 'fld', type: 'text', 'data-f': f, 'data-label': t, 'data-unit': '', 'data-text': '1', 'data-opt': '1', autocomplete: 'off', value: v }));
  sheetBox.before(el('p', { class: 'who' }, who('whonames', 'Names', ''), who('whodate', 'Date', new Date().toLocaleDateString('en-US', { dateStyle: 'long' })), el('span', { class: 'u' }, 'They stay on this computer and go on the sheet you print.')));
  $$('.fld').forEach((i) => { F[i.dataset.f] = i; }); const stepOf = (n) => steps.findIndex((s) => s.contains(n)), label = (i) => i.dataset.label.replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, '').trim();
  const save = () => { const o = { c: [...M.c], f: M.f, k: cur, v: M.v, src: M.src, how: M.how, view: M.view, pic: M.pic }; if (!store.set(KEY, JSON.stringify(o))) { delete o.pic; store.set(KEY, JSON.stringify(o)); } };

  // ------------------------------------------------------------------ the values
  const val = (n) => { if (F[n]) return exactly(F[n]); const m = /^(\w+?)_(\w+)$/.exec(n); return m && main.querySelector(`#g-${m[1]}`) ? column(m[1], m[2]) : NaN; };
  const column = (g, c) => $$(`#g-${g} tbody tr`).map((_, i) => { const b = F[`${g}_${c}_${i + 1}`]; return b ? exactly(b) : NaN; });
  const cell = (i) => { const m = /^([A-Za-z0-9]+)_([A-Za-z0-9]+)_(\d+)$/.exec(i.dataset.f); return m && { g: m[1], c: m[2], r: +m[3], hand: +doc.getElementById('g-' + m[1]).dataset.hand }; };
  const near = (i) => { const k = cell(i); return (n) => (k && F[`${k.g}_${n}_${k.r}`]) || F[n]; };      // the box a formula in box i means by a name
  const eastWest = (t) => { const e = /east|\bevening/i.test(t), w = /west|\bmorning/i.test(t); return e === w ? NaN : e ? 1 : -1; };
  const getter = (i) => (n) => { const b = near(i)(n); return b ? (b.dataset.eastof ? eastWest(b.value) : exactly(b)) : val(n); };
  const exactly = (b) => (b.readOnly && Number.isFinite(b.full) ? b.full : parse(b.value));
  const blankish = (i) => i.value.trim() === '' || (i.dataset.start != null && M.v[i.dataset.f] == null);
  const topRow = (g, c, most) => $$(`#g-${g} .fld[data-f^="${g}_${c}_"]`).filter((b) => Number.isFinite(exactly(b))).sort((a, b) => (exactly(b) - exactly(a)) * (most ? 1 : -1))[0];      // the box with the greatest (least) number of a column
  const byPage = (i) => i.dataset.calc && ('page' in i.dataset || (cell(i) && cell(i).r > cell(i).hand));
  const set = (i, v, src) => { i.value = v; if (v === '') delete M.v[i.dataset.f]; else M.v[i.dataset.f] = v; if (src) M.src[i.dataset.f] = src; else delete M.src[i.dataset.f]; delete M.how[i.dataset.f]; };
  $$('.grid').forEach((g) => { const h = +g.dataset.hand, r = $$('tbody tr', g).map((x) => x.dataset.row); if (h && h < r.length && $$('.fld[data-calc]', g).some((x) => !('page' in x.dataset))) g.parentElement.querySelector('.gbar').before(el('p', { class: 'u' }, `You do the sums for ${r.slice(0, h).map((x) => (/^\d+$/.test(x) ? 'row ' + x : x)).join(' and ')}. In the other rows the page does the same sums with your numbers.`)); });
  Object.values(F).forEach((i) => {
    const f = i.dataset.f; if (i.readOnly) return;
    if (M.v[f] != null) i.value = M.v[f];
    else if (i.dataset.from) { const [g, k] = i.dataset.from.split('.'); const v = readSaved(store.get('astro-guide:' + g), 1).v[k]; if (v) set(i, v, 'your other guide'); }
    if (byPage(i)) { i.readOnly = true; i.classList.add('bypage'); i.tabIndex = -1; }
    // since=zero: a date and time typed or pasted here becomes the days since the moment in the box “zero”
    if (i.dataset.since) i.addEventListener('change', () => { const x_ = when(i.value), x = x_ && x_.abs ? x_ : when(i.value.trim() + ' UTC'), z = F[i.dataset.since] && when(F[i.dataset.since].value); if (x && z && x.abs && z.abs) { set(i, String(+((x.s - z.s) / 86400).toFixed(3))); refresh(); save(); } });
    i.addEventListener('change', () => { const h = /^\s*(\d+):(\d\d):(\d\d)\s*$/.exec(i.value), c = h && i.dataset.text == null && /^(min|s|days?|d)$/.test(i.dataset.unit) && L.convert(h[1] * 3600 + h[2] * 60 + +h[3], 's', i.dataset.unit.replace(/^days?$/, 'd')); if (c) { set(i, String(+c.value.toPrecision(6))); refresh(); save(); } });
    i.addEventListener('input', () => { set(i, i.value.trim() === '' ? '' : i.value); refresh(); save(); });
  });
  // ---- readings sent in the wrong order: a numbered row can be taken out (the rows below move up), a table with times can be put in their order, and the boxes of one drawing or instant emptied
  const keep_ = (i) => ({ v: i.value, src: M.src[i.dataset.f], how: M.how[i.dataset.f] }), lay = (i, k) => { set(i, k ? k.v : '', k && k.src); if (k && k.how) M.how[i.dataset.f] = k.how; };
  $$('.grid').forEach((g) => {
    const R = $$('tbody tr', g), bar = g.parentElement.querySelector('.gbar'); if (R.length < 2 || !R.every((r, k) => r.dataset.row === String(k + 1)) || $$('.fld', g).some((i) => i.dataset.given != null) || !$$('.fld[data-get]', g).length) return;
    const own = (r) => $$('.fld', r).filter((i) => !i.readOnly), all = () => R.map((r) => own(r).map(keep_)), write = (l) => { R.forEach((r, k) => own(r).forEach((i, j) => lay(i, l[k] && l[k][j]))); refresh(); save(); };
    R.forEach((r, k) => { const b = el('button', { type: 'button', class: 'rowx', title: `Take row ${k + 1} out: the rows below move up`, 'aria-label': `Take row ${k + 1} out` }, '✕'); b.onclick = () => { if (!confirm(`Take row ${k + 1} out? The rows below move up.`)) return; const l = all(); l.splice(k, 1); write(l); }; r.querySelector('th').append(' ', b); });
    const moment = (r) => { const t = r.querySelector('.fld[data-get="time"]'), w = t && when(t.value), h = $$('.fld[data-get]', r).map((i) => how(i)).find((x) => x && Number.isFinite(x.t)); return w && w.abs ? w.s : h ? h.t : NaN; };
    const s = el('button', { type: 'button', class: 'mini' }, 'Put the rows in order of time'); s.onclick = () => { const l = all(), t = R.map(moment), o = l.map((_, k) => k).filter((k) => l[k].some((x) => x.v.trim())); o.sort((a, b) => (Number.isFinite(t[a]) ? t[a] : 1e99) - (Number.isFinite(t[b]) ? t[b] : 1e99) || a - b); write(o.map((k) => l[k])); }; bar.append(' ', s);
  });
  $$('.flds').forEach((t) => { const l = $$('.fld', t).filter((i) => i.dataset.get && !i.dataset.name); if (l.length < 4) return; const all_ = $$('.fld', t).filter((i) => !i.readOnly && !i.dataset.slider), b = el('button', { type: 'button', class: 'mini' }, 'Empty these boxes…'); b.onclick = () => { if (!confirm('Empty all the boxes of this table? Then send its readings again.')) return; all_.forEach((i) => set(i, '')); refresh(); save(); }; t.after(el('p', { class: 'gbar' }, b)); });
  $$('select[data-view]').forEach((s) => {
    const keys = s.dataset.view.split(' '), mine = (f) => keys.some((k) => f === k || f.startsWith(k + '_')), names_ = [...s.options].map((o) => o.value), bar = s.closest('.view'), say_ = bar.querySelector('[role=status]'); let now = s.value; if (M.v[s.dataset.f] == null) M.v[s.dataset.f] = now;
    const kept = () => JSON.stringify(Object.fromEntries(['v', 'src', 'how'].map((q) => [q, Object.fromEntries(Object.entries(M[q]).filter(([f]) => mine(f)))]))), many = (v) => Object.keys(v).filter((f) => f.startsWith(s.dataset.count + '_')).length;
    const paint_ = () => [...s.options].forEach((o) => { let v = {}; try { v = o.value === now ? M.v : JSON.parse(M.view[o.value] || '{}').v || {}; } catch (e) { /* none */ } const n = many(v); o.textContent = o.value + (n ? ` (${n} reading${n > 1 ? 's' : ''})` : ''); });
    const put = (t) => { const o = t ? JSON.parse(t) : {}; for (const q of ['v', 'src', 'how']) { for (const f of Object.keys(M[q])) if (mine(f)) delete M[q][f]; Object.assign(M[q], o[q] || {}); } Object.values(F).forEach((i) => { if (mine(i.dataset.f) && !byPage(i)) i.value = M.v[i.dataset.f] != null ? M.v[i.dataset.f] : i.defaultValue; }); refresh(); save(); paint_(); };
    const to = (n) => { if (n === now) return; M.view[now] = kept(); now = n; s.value = n; M.v[s.dataset.f] = n; put(M.view[n]); say_.textContent = `The table is for ${n} now. The numbers of the other stars are kept.`; };
    s.view = { to, find: (l) => names_.find((n) => l.some((o) => hit(n, o))) }; s.addEventListener('input', () => { const n = s.value; s.value = now; M.v[s.dataset.f] = now; to(n); }); s.addEventListener('focus', paint_);
    bar.querySelector('.next').onclick = () => to(names_[(names_.indexOf(now) + 1) % names_.length]);
    bar.querySelector('.clear').onclick = () => { if (confirm(`Erase the numbers of ${now} in this part? The other stars keep theirs.`)) { put(''); say_.textContent = `The numbers of ${now} are erased.`; } };
    paint_();
  });
  // what the page says about one box: k is 'good', 'miss', 'more' (rounded too far), 'type' (not a number), 'wait' or '' (the sum so far).
  // It compares only with the student's own numbers, never with the activity's answer.
  const BAD = { miss: 'does not fit', more: 'not close enough', type: 'not a number', word: 'not an answer yet' }, wrong = new Map();
  const FX = { aberration: 'Annual aberration', parallax: 'Parallax', properMotion: 'Proper motion', lightTime: 'Light-travel time', refraction: 'Refraction', flat: 'Divide by the continuum' };
  const suns = (on) => (on ? 'the Sun’s disk' : 'the stars');
  const setting = (i, fx) => { const w = own1(i, 'fx'), q = w && fx && w.map((x) => x.split(':')).find(([k, v]) => typeof fx[k] === 'boolean' && fx[k] !== (v === 'on')); return q && q[0] === 'flat' ? `“Divide by the continuum” was ${fx.flat ? 'ticked' : 'not ticked'} when it was read. ${fx.flat ? 'Take the tick away' : 'Tick it'} in the Spectrograph card, then measure again` : q && q[0] === 'sunDisk' ? `“Line up on” was set to ${suns(fx.sunDisk)} when it was measured. In the Two observers card, set “Line up on” to ${suns(!fx.sunDisk)}, then measure again` : q ? `${FX[q[0]]} was ${q[1] === 'on' ? 'off' : 'on'} when it was read, and this box is for ${FX[q[0]].toLowerCase()} ${q[1]}` : ''; };
  const offDay = (i, s) => { const w = own1(i, 'day'); return !!w && Number.isFinite(s) && Math.abs(s - when(w[0]).s) > +(w[1] || 1) * 86400 + 43200; };
  // apart=a1,300: the moment recorded with this reading must be at least 300 days from that of the reading in a1; with=a1: the same moment. true: they do not go together
  const clash = (i, s) => { const w = own1(i, 'apart'), a = w && near(i)(w[0]), h = a && how(a); return !!(h && h.t && Number.isFinite(s) && Math.abs(s - h.t) < +w[1] * 86400) && a; };
  const sameDay = (i, a) => `This was read at about the same date as “${label(a)}”. They belong to different dates: did you move the clock between the two?`;
  // unlike=w / 2,0.04 words: a number that comes out like this is a known slip; the words say which. One entry per row (;), several slips for one box ( // ).
  // Words that begin with ! close the next part: a number that is printed on the page as an example, say.
  const slip = (i, n) => { const d = i.dataset, u = d.unlike && (d.unlike.includes(';') ? d.unlike.split(';')[cell(i).r - 1] || '' : d.unlike); for (const q of u ? u.split(' // ') : []) { const e = /^(.*?),([\d.]+) +(!?)(.*)$/.exec(q.trim()), v = e ? work(e[1], getter(i)) : NaN; if (Number.isFinite(v) && Math.abs(n - v) <= e[2] * Math.abs(v)) return { t: e[4], far: !!e[3] }; } return null; };
  /** tol=0.02: a share of the value; tol=+0.4: that much either way. */
  const tolOf = (d, v) => { const t = d.tol || '0.02'; return t[0] === '+' ? +t / Math.max(Math.abs(v), 1e-12) : +t; };
  /** Two dates typed without a year (“April 3”): the second is the next one of that name. */
  const noYear = (l) => { const p = l.map((t) => when(t.trim() + ', 2027') || when(t.trim() + '/2027') || when('2027-' + t.trim())); if (p.length === 2 && p.every((x) => x && x.abs) && p[1].s < p[0].s) p[1] = { ...p[1], s: p[1].s + 365 * 86400 }; return p; };
  function about(i) {
    const d = i.dataset, t = i.value.trim(), n = parse(t), g = getter(i), f = d.calc; if (d.slider) return null;
    const bt = t && own1(i, 'between'), tw = bt && ((l) => (d.text == null && l.every((x) => !x) ? noYear(bt.map((q) => (near(i)(q) || {}).value || '')) : l))(bt.map((q) => boxTime(i, q)));
    if (t) { const h = how(i), a = h && setting(i, h.fx); if (a) return { k: 'miss', t: a + '.' }; if (h && h.t && offDay(i, h.t) || d.text != null && (when(t) || {}).abs && offDay(i, when(t).s)) return { k: 'miss', t: `This was not read on or near ${own1(i, 'day')[0]}. Which date is this box for?` };
      if (h && h.t) { const a_ = clash(i, h.t), w_ = own1(i, 'with'), b_ = w_ && near(i)(w_[0]), k_ = b_ && how(b_); if (a_) return { k: 'miss', t: sameDay(i, a_) }; if (k_ && k_.t && Math.abs(k_.t - h.t) > 120) return { k: 'miss', t: `This and “${label(b_)}” were read at different moments, and they belong together. Did the clock move between the two? Measure both again at one date.` }; }
      const o_ = t && how(i), q_ = o_ && o_.t && stamped(i)[0]; if (q_ && Math.abs(how(q_).t - o_.t) > 1) return { k: 'miss', t: `This is from the picture of ${clock(o_.t)}, and “${label(q_)}” from the picture of ${clock(how(q_).t)}. Both must be of the same picture: send this one again.` };
      const pl = own1(i, 'plus'), z = pl && boxTime(i, pl[0]), y = z && when(t); if (y && z.abs && y.abs && Math.abs(y.s - z.s - pl[1]) > (y.day ? 43200 : +pl[2])) return { k: 'miss', t: `This does not follow from “${label(near(i)(pl[0]))}” (${near(i)(pl[0]).value}). Look at the date and the time again.` }; if (pl && z && z.abs && !(y && y.abs)) return { k: 'miss', t: 'Type the date and the time, as in 2025-01-31 18:05:00.' }; }
    if (t && d.text != null && !((d.min || d.max) && /^[-–—−]$/.test(t)) && blank(t, i.tagName === 'TEXTAREA'))      // (a dash is an answer in a table of numbers: no dot there)
      return { k: 'word', far: true, t: 'Write a word or two here.' };
    // eastof=a1: east or west, as in the reading sent to box a1 (eastof=most:v_e: the row with the greatest number of that column)
    if (t && d.eastof) { const mo = /^most:(\w+?)_(\w+)$/.exec(d.eastof), q = mo ? topRow(mo[1], mo[2], true) : near(i)(d.eastof), h = q && how(q), s = eastWest(t); if (h && h.e && Number.isFinite(s) && s !== h.e) return { k: 'miss', t: `Your own reading in “${label(q)}” was on the other side of the Sun. Look at the row in the angle tool again: “toward the …”.` }; }
    // best=most:v_e,v_d,7: the date (or the year) of the greatest or least number in the student's own table, so many days (years) either way
    if (t && d.best) { const mo = /^(most|least):(\w+?)_(\w+),(\w+?)_(\w+),([\d.]+)$/.exec(d.best), q = mo && topRow(mo[2], mo[3], mo[1] === 'most'), b = q && F[`${mo[4]}_${mo[5]}_${cell(q).r}`], y = b && parse(b.value), w = b && when(b.value), o = when(t); let off = false;
      if (b && Number.isFinite(y) && b.dataset.text == null) { const c = /(\d+) ?(?:st|nd|rd|th)\b/i.exec(t), n_ = /[-−]?\d{3,5}/.exec(t), v = c ? c[1] * 100 - 50 : n_ ? parse(n_[0]) + (/\d00s/.test(t) ? 50 : 0) : NaN; off = Number.isFinite(v) && Math.abs(v - y) > +mo[6]; }
      else if (w && o && w.abs && o.abs) off = Math.abs(w.s - o.s) > mo[6] * 86400;
      if (off) return { k: 'miss', t: `In your own table the ${mo[1] === 'most' ? 'greatest' : 'smallest'} number stands beside another ${b.dataset.text == null ? 'year' : 'date'}. Look at it again.` }; }
    if (t && d.text != null && d.get === 'time' && !/\d/.test(t)) return { k: 'word', far: true, t: 'Type a date, as in 2027-01-31, or a clock time, as in 18:05.' };
    if (t && d.must) { const [, re, w] = /^(\S+) +(.*)$/.exec(d.must); if (!new RegExp(re).test(t)) return { k: 'miss', t: w }; }      // must=^[+-] words: how it has to be written
    if (d.text != null) { const x = tw && when(t); if (tw && x && tw.every((q) => q && q.abs === x.abs) && !x.day && (x.s < Math.min(tw[0].s, tw[1].s) - (tw[0].day || tw[1].day ? 43200 : 1) || x.s > Math.max(tw[0].s, tw[1].s) + (tw[0].day || tw[1].day ? 43200 : 1))) return { k: 'miss', t: `That moment is not between “${label(near(i)(bt[0]))}” and “${label(near(i)(bt[1]))}”. Look again.` }; 
      if (t) { const y = when(t), a = own1(i, 'after'), z = a && boxTime(i, a[0]); if (y && z && y.abs === z.abs && y.abs && y.s <= z.s && !(y.day || z.day)) return { k: 'miss', t: `This moment is not later than “${label(near(i)(a[0]))}” (${near(i)(a[0]).value}). Are the two the wrong way round?` };
        const dy = (u) => { const q = when(u); return q && q.abs ? q : when(u + ', 2000') || when(u + '/2000'); }, b_ = a && near(i)(a[0]), d1 = b_ && dy(b_.value.trim()), d2 = a && dy(t); if (d1 && d2 && d1.day && d2.day && d2.s < d1.s) return { k: 'miss', far: true, t: `This date is before “${label(b_)}” (${b_.value}).` };
        const h = d.halfway && y && y.abs && d.halfway.split('/').map((q) => q.split(',').map((c) => when((F[c.trim()] || {}).value))).filter((q) => q.every((c) => c && c.abs)); if (h && h.length && !h.some(([p, q]) => Math.abs((p.s + q.s) / 2 - y.s) <= 120)) return { k: 'miss', t: 'This is not half-way between your two contacts, at either place. Is it in UTC, as they are?' };
        // largest=Tahiti:c_D_1,Vardø:c_D_2: the one the student names should have the largest of the student's own numbers
        const w = d.largest && d.largest.split(',').map((q) => q.split(':')).map(([nm, q]) => [nm, g(q)]), said = w && w.filter(([nm]) => plainName(t).includes(plainName(nm))); if (said && said.length === 1 && w.every((q) => Number.isFinite(q[1])) && said[0][1] < Math.max(...w.map((q) => q[1]))) return { k: 'miss', t: 'Your own numbers say otherwise. Look at them again.' };
        const cm = d.claim && (d.claim.includes(';') ? d.claim.split(';')[cell(i).r - 1] || '' : d.claim), cl = cm && cm.split(',').map((q) => q.split(':')).filter(([w]) => t.toLowerCase().split(/[^a-z0-9]+/).includes(w.trim().toLowerCase())).map(([, q]) => /^(.*?)([<>])(.*)$/.exec(q)).map(([, a, s, b]) => [work(a, g), s, work(b, g)]); if (cl && cl.some(([a, s, b]) => Number.isFinite(a + b) && (s === '>' ? a <= b : a >= b))) return { k: 'miss', t: 'Your own numbers say otherwise. Look at them again.' };
        const c = how(i); if (c && c.w && !(Number.isFinite(n) && (d.min || d.max || d.fits))) return { k: '', t: 'On the clock of that place: ' + c.w }; }
      if (!Number.isFinite(n) || !(d.above || d.below || d.min || d.max || d.fits)) return null; }
    if (tw && d.text == null && Number.isFinite(n) && tw.every(Boolean) && tw[0].abs === tw[1].abs) { const yr = /^(yr|years?)$/.test(d.unit) && 31557600, c = yr ? { value: n * yr } : L.convert(n, d.unit, 's'), u = yr ? { value: unit(t) / 2 * yr } : L.convert(unit(t) / 2, d.unit, 's'), dy = tw[0].day && tw[1].day ? (Math.abs(tw[1].s - tw[0].s) > 20 * 86400 ? 87000 : 600) : tw[0].day || tw[1].day ? 86400 : 2; let q = Math.abs(tw[1].s - tw[0].s); if (!tw[0].abs && tw[1].s < tw[0].s) q = 86400 - q; if (c && Math.abs(c.value - q) > Math.max(dy, tw[0].day && tw[1].day ? 0 : 0.003 * q, u ? u.value * (tw[0].day && tw[1].day && !yr ? 0.2 : 1.01) : 0)) return { k: 'miss', t: `This is not the time between your “${label(near(i)(bt[0]))}” and “${label(near(i)(bt[1]))}”. Look again.` }; }
    // cost=25 (how many pictures of this exposure time) or strict: outside min..max the next part stays closed, and an exposure says what it would have cost
    if (t && !i.readOnly && Number.isFinite(n) && ('cost' in d || 'strict' in d)) for (const [o, s] of [['min', -1], ['max', 1]]) if (d[o]) { const [, a, w] = /^(\S+) *(.*)$/.exec(d[o]); if ((n - Number(a)) * s > 0) { const k = 'cost' in d ? work(d.cost, g) : NaN, c = paid(n, k); return { k: 'miss', far: true, t: `${s > 0 && Number.isFinite(k) ? `That is ${lasting(c)} of telescope time${k > 1 ? ` for ${k} pictures` : ''}, ${dollars(c)}. ` : ''}${w || 'That cannot be right here. Look at it again.'}` }; } }
    // a number that cannot be, however it came about: a sum that fits its numbers is no excuse, one of those is wrong then
    if (t && !i.readOnly && Number.isFinite(n) && absurd(n, (d.min || '').split(' ')[0], (d.max || '').split(' ')[0])) { const w = /^\S+ *(.*)$/.exec(n < Number(d.min ? d.min.split(' ')[0] : -Infinity) ? d.min : d.max || d.min)[1]; return { k: 'miss', far: true, t: (w || 'That cannot be right here.') + ' Look at your numbers again.' }; }
    const lk = t && own1(i, 'like'); if (lk) { const [q, tol] = lk[0].split(' '), v = g(q); if (Number.isFinite(v) && Number.isFinite(n) && Math.abs(n - v) > tol * Math.abs(v)) return { k: 'miss', t: `This and “${label(near(i)(q))}” (${near(i)(q).value}) should be nearly the same. Look at both again.` }; }
    const sl = Number.isFinite(n) && slip(i, n); if (sl) return { k: 'miss', far: sl.far, t: sl.t };
    // bearing=x,y,12: the direction from the origin to the student's own point, in degrees, any number of whole turns out
    const br = Number.isFinite(n) && own1(i, 'bearing'); if (br) { const [x, y] = [g(br[0]), g(br[1])], q = Math.atan2(y, x) * 180 / Math.PI; if (Number.isFinite(q) && (x || y) && Math.abs(((n - q) % 360 + 540) % 360 - 180) > +br[2]) return { k: 'miss', t: `This does not point from the Sun to your center (“${label(near(i)(br[0]))}”, “${label(near(i)(br[1]))}”). Look at the signs of the two, and at the rule for adding 180° or 360°.` }; }
    // oneof=s_m,0.03 (or h_c|p_c,0.03): a number read from the student's own table must stand in it
    const oo = t && Number.isFinite(n) && own1(i, 'oneof'); if (oo) { const l = oo[0].split('|').flatMap((q) => column(...q.split('_'))).filter(Number.isFinite); if (l.length && !l.some((v) => Math.abs(n - v) <= Math.max(oo[1] * Math.abs(v), unit(t) * 0.51))) return { k: 'miss', t: 'This number is not in your table. Which star is it?' }; }
    // fits=expression,0.05: a number typed from a slider, a table or a drawing should be near what the student's own numbers give (0.05: 5%; +0.1: 0.1 either way). The number itself is never shown.
    const ft = t && Number.isFinite(n) && d.fits ? (d.fits.includes(';') ? d.fits.split(';')[cell(i).r - 1] || '' : d.fits) : ''; if (ft) { const k = ft.lastIndexOf(','), [e, tol] = [ft.slice(0, k), ft.slice(k + 1).trim()], v = work(e, g); if (Number.isFinite(v) && Math.abs(n - v) > ((k) => k + Math.min(k, unit(t) * 0.51))(tol[0] === '+' ? Number(tol) : tol * Math.abs(v))) return { k: 'miss', t: !names(e).length ? 'This does not fit the numbers in the step. Work it out again.' : `This does not fit your own numbers (${names(e).map((q) => { const b = near(i)(q), z = b || F[q + '_1'] || $$('.fld').find((x) => x.dataset.f === q + '_1'); return z ? '“' + (b ? label(b) : label(z).replace(/^.*?: /, '')) + '”' : ''; }).filter((q, k, a) => q && a.indexOf(q) === k).join(', ')}). Look again.` }; }
    if (t && (!i.readOnly || byPage(i))) {
      if (d.unit === 's' && /^\d+:\d\d$/.test(t)) return { k: 'type', t: 'Type the seconds as one number: 60 for every minute, and the seconds.' };
      if (!Number.isFinite(n)) return { k: 'type', t: 'Type only the number here, without its unit.' };
      for (const [o, s] of [['min', -1], ['max', 1]]) if (d[o]) { const [, a, w] = /^(\S+) *(.*)$/.exec(d[o]); if ((n - Number(a)) * s > 0) return { k: 'miss', t: (w || 'That cannot be right here.') + ' Look at your numbers again.' }; }
      for (const [o, s, w] of [['above', -1, 'larger'], ['below', 1, 'smaller']]) if (own1(i, o)) { const z = own1(i, o)[0], v = g(z), b = near(i)(z); if (Number.isFinite(v) && (n - v) * s >= 0) return { k: 'miss', t: `This should be ${w} than “${label(b)}” (${b.value}).` }; }
    }
    if (!f) return null; const v = work(f, g); if (!Number.isFinite(v)) return { k: 'wait', t: '' };
    const line = spell(f, g, (q) => (near(i)(q) || {}).value) + (Number.isFinite(n) && Math.abs(n - v) > 1e-7 * Math.abs(v) ? ' ≈ ' : ' = '); if (byPage(i)) return /^\w+$/.test(f) ? null : { k: '', t: line + show(v) }; 
    // an empty box: the formula in names (data-words, from the build), never with the numbers in it. Putting them in is the student's work; so is finding the slip.
    const say_ = d.words ? d.words : ''; if (!t) return say_ && i.closest('.grid') ? { k: '', t: `Work it out: ${say_}.` } : null;
    const slack = names(f).reduce((s, q) => { const b = near(i)(q); if (!b || !b.dataset.calc || 'keep' in b.dataset || byPage(b)) return s; const w = g(q), e = Math.min(unit(b.value) / 2, Math.max(b.dataset.figs || !b.dataset.tol ? 0.03 : 0, tolOf(b.dataset, w)) * Math.abs(w)), u = work(f, (z) => (z === q ? w + e : g(z))); return s + (Number.isFinite(u) ? Math.abs(u - v) : 0); }, 0);
    const k = judge(t, v, tolOf(d, v), 'keep' in d, slack, +d.figs || 0), from = k === 'good' && [...wrong.keys()].find((b) => b !== i && b.dataset.text == null && names(f).some((q) => near(i)(q) === b || (!near(i)(q) && b.dataset.f.startsWith(q + '_')))); if (from) return { k: 'held', t: `${line}${t}. The arithmetic fits, but “${label(from)}” (${from.value}), which it uses, is marked. Mend that one first.` }; const ag = k === 'good' && /^(\S+?),([\d.]+) +(.*)$/.exec(d.agree || ''), av = ag ? g(ag[1]) : NaN; if (Number.isFinite(av) && Math.abs(v - av) > ag[2] * Math.abs(av)) return { k: 'miss', t: `${line}${t}. ${ag[3]}` }; const ac = k === 'good' && /^([\d.e+-]+),([\d.e+-]+) +(.*)$/.exec(d.accept || ''); if (ac && (n < +ac[1] || n > +ac[2])) return { k: 'look', t: `${line}${t}. The arithmetic fits. ${ac[3]}` }; return { k, t: { good: `${line}${t} ✓ the arithmetic fits.`, more: 'This is not close enough to what your numbers give. If you rounded it, keep more digits.', miss: `This does not fit your numbers. Work it out again${say_ ? ': ' + say_ : ''}.` }[k] };
  }
  /** The lines under the boxes. Under a table: one for every box that does not fit, and one for the box in use. */
  function hows() {
    $$('.how').forEach((h) => {
      const grid = doc.getElementById('g-' + h.dataset.for), put = (l) => { const s = l.map((w) => w.k + w.t).join('|'); if (h.dataset.now === s) return; h.dataset.now = s; h.replaceChildren(...l.map((w) => el('div', { class: w.k === 'good' ? 'good' : BAD[w.k] ? 'miss' : null }, w.t))); };
      if (!grid) { const w = F[h.dataset.for] && about(F[h.dataset.for]); put(w && w.t ? [w] : []); return; }
      const all = $$('.fld', grid), a = doc.activeElement, sums = all.filter((x) => x.dataset.calc && !byPage(x)), say = (x) => { const w = about(x), n = label(x); return w && w.k !== 'wait' && { k: w.k, t: (/^\d/.test(n) ? 'Row ' : '') + n + ': ' + w.t }; };
      const use = all.includes(a) && a.dataset.calc && say(a) ? a : sums.find((x) => !x.value && say(x)) || sums.filter((x) => x.value).pop(); const same_ = [...new Set(all.filter((x) => x.dataset.signs).map((x) => cell(x).c))].map((c) => { const l = all.filter((x) => cell(x).c === c && Number.isFinite(parse(x.value))); return l.length >= 6 && (l.every((x) => parse(x.value) > 0) || l.every((x) => parse(x.value) < 0)) ? { k: 'note', t: l[0].dataset.signs } : null; });
      put([...[...all.filter((x) => x !== use && wrong.has(x)), ...(use ? [use] : [])].map(say), ...same_].filter(Boolean));
    });
  }
  main.addEventListener('focusin', (e) => { if (e.target.matches('.grid .fld')) hows(); });
  const reds = (s) => [...wrong].filter(([i, k]) => k !== 'type' && k !== 'word' && !i.far && s.contains(i)).map(([i]) => i);
  const begun = (s) => $$('.fld:not([readonly])', s).some((i) => i.type !== 'range' && !i.matches('select') && i.value.trim()) || $$('.shot', s).some((n) => M.pic[n.dataset.shot]);
  const unskip = () => steps.forEach((s, k) => { if (skipped(s) && s.skipPaint && begun(s) && !need(k, true).all.length) { M.c.delete('skip:' + s.id); s.skipPaint(); save(); } });
  function refresh() {
    unskip();
    // the rows the page works out wait for the ones above that are the student's: shown before, they give the method and the size of the answer away
    const waits = (i) => { const c = cell(i); if ('page' in i.dataset || !c) return false; for (let r = 1; r <= c.hand; r++) { const b = F[`${c.g}_${c.c}_${r}`]; if (b && b.dataset.calc && !b.value.trim() && Number.isFinite(work(b.dataset.calc, getter(b)))) return true; } return false; };
    for (let k = 0; k < 3; k++) Object.values(F).forEach((i) => { if (byPage(i)) { if (waits(i)) { i.full = NaN; i.value = ''; delete M.v[i.dataset.f]; return; } const g = getter(i), ns = names(i.dataset.calc), v = ns.every((n) => { const x = g(n); return Array.isArray(x) ? x.some(Number.isFinite) : Number.isFinite(x); }) ? work(i.dataset.calc, g) : NaN; i.full = v; i.value = Number.isFinite(v) ? show(v, 'keep' in i.dataset ? 6 : 4) : ''; if (i.value) M.v[i.dataset.f] = i.value; else delete M.v[i.dataset.f]; } });
    Object.values(F).forEach((i) => {
      const w = about(i), bad = !!w && !!BAD[w.k]; i.far = !!(w && w.far); wrong.delete(i); if (bad) wrong.set(i, w.k); i.classList.toggle('bad', bad); i.classList.toggle('fits', !!w && w.k === 'good'); i.setAttribute('aria-invalid', bad); i.classList.toggle('sent', !!M.src[i.dataset.f]); i.title = M.src[i.dataset.f] ? 'From ' + M.src[i.dataset.f] + '. You can change it.' : '';
      if (i.dataset.slider) { i.nextElementSibling.textContent = (i.dataset.unit === 'yr' ? i.value : show(+i.value)) + (i.dataset.unit ? ' ' + i.dataset.unit : ''); }
    });
    $$('.cost').forEach(costs); $$('.grid[data-night]').forEach(nightBar); $$('.gridw').forEach((g) => g.classList.toggle('wide', g.scrollWidth > g.clientWidth + 2)); hows(); $$('.plot').forEach((g) => { draw(g); squares(g); }); paint(); sheet();
  }

  /** COST limit: what the exposures of this part add up to, before Submit is pressed. Over the limit (dollars) the next part stays closed. */
  function costs(p) {
    const l = $$('.fld[data-cost]', p.closest('section')).filter((i) => i.value.trim()), t = l.map((i) => paid(parse(i.value), work(i.dataset.cost, getter(i)))), s = t.reduce((a, b) => a + b, 0), lim = +p.dataset.limit, bad = l.some((i) => i.far);
    const w = !l.length || !Number.isFinite(s) ? 'Fill in the boxes above: what the request costs appears here.' : `Your request so far: ${lasting(s)} of telescope time, ${dollars(s)}.` + (bad ? ' Mend the marked number before you ask for anything.' : s / 48 > lim ? ` That is far more than planned (${dollars(lim * 48)} at most). Take fewer or shorter pictures, or ask your professor.` : ' Compare it with the cost on Skynet’s form before you press Submit.');
    p.over = Number.isFinite(s) && s / 48 > lim; p.classList.toggle('over', p.over || bad); if (p.textContent !== w) p.textContent = w;
  }

  // ------------------------------------------------------------------ checks
  $$('.rc').forEach((p) => {
    const id = p.dataset.rc, opts = $$('.rc-opt', p), fb = p.querySelector('.rc-fb'), why = (k) => { const w = p.querySelector(`.rc-why[data-k="${k}"]`); return w ? w.innerHTML : ''; }, ok = opts.findIndex((b, k) => fnv(id + '|' + k) === p.dataset.v);
    const box = p.querySelector('.rc-opts'); let seed = store.get('astro-guide-order'); if (!seed) { seed = String(Math.random()).slice(2); store.set('astro-guide-order', seed); } opts.map((b, k) => [fnv(seed + '|' + id + '|' + k), b]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([, b]) => box.append(b));
    p.solve = (how) => { p.classList.add('rc-done'); opts.forEach((b, k) => { b.disabled = true; b.classList.toggle('rc-yes', k === ok); }); fb.className = 'rc-fb good'; fb.innerHTML = '✓ ' + (how === 'teacher' ? 'The right choice (teacher view). ' : 'Right. ') + why(ok); const a = p.querySelector('.rc-ans'), b = p.querySelector('.rc-blank'); if (a) { a.hidden = false; a.classList.add('rc-filled'); b.hidden = true; } if (how === 'student') { M.c.add(id); save(); } };
    opts.forEach((b, k) => b.addEventListener('click', () => { if (k === ok) { p.solve('student'); unskip(); paint(); fb.tabIndex = -1; fb.focus({ preventScroll: true }); return; } b.classList.add('rc-no'); b.disabled = true; fb.className = 'rc-fb bad'; fb.innerHTML = '<b>Not quite.</b> ' + why(k); const n = opts.find((o) => !o.disabled); if (n) n.focus(); }));
    if (M.c.has(id)) p.solve('saved');
  });

  // the house style puts a bold word that opens a step on a line of its own, as its heading; in the middle of a sentence it stays in the sentence
  $$('ol.steps > li > b:first-child').forEach((b) => { if (b.previousSibling && b.previousSibling.textContent.trim()) b.classList.add('mid'); });

  // ------------------------------------------------------------------ pictures
  $$('.shot').forEach((s) => {
    const img = s.querySelector('img'), put = (u, quiet) => { img.src = u; img.hidden = false; M.pic[s.dataset.shot] = u; if (!quiet) { save(); unskip(); paint(); sheet(); } }; s.put = put; if (M.pic[s.dataset.shot]) put(M.pic[s.dataset.shot], true);
    s.load = (file) => { if (!file || !/^image\//.test(file.type)) return; const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, 1000 / i.width), c = el('canvas'); c.width = i.width * k; c.height = i.height * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); put(c.toDataURL('image/jpeg', 0.85)); }; i.src = u; };
    s.querySelector('input').addEventListener('change', (e) => s.load(e.target.files[0]));
  });
  doc.addEventListener('paste', (e) => { const f = [...(e.clipboardData ? e.clipboardData.files : [])][0], s = steps[cur].querySelector('.shot'); if (f && s) { e.preventDefault(); s.load(f); } });

  // ------------------------------------------------------------------ plots: the student's points, and a curve moved by hand
  function draw(fig, into) {
    const c = into || fig.querySelector('canvas'), o = JSON.parse(fig.dataset.plot), w = into ? 640 : c.clientWidth, h = 300, d = into ? 2 : devicePixelRatio || 1; if (!w) return; c.style.height = h + 'px'; c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d);
    const css = getComputedStyle(doc.documentElement), ink = css.getPropertyValue('--ink') || '#222', rule = css.getPropertyValue('--rule') || '#ccc', col = ['--link', '--accent'].map((n) => css.getPropertyValue(n) || '#1f5fa8'), lg = (k) => (o.log || []).includes(k), fl = (k) => (o.flip || []).includes(k), to = (k) => (v) => (lg(k) ? (v > 0 ? Math.log10(v) : NaN) : v), un = (k, v) => (lg(k) ? 10 ** v : v), xss = o.y.map((y) => column(...(y[2] || o.x[0]).split('.')).map(to('x'))), xs = xss[0], ys = o.y.map((y) => column(...y[0].split('.')).map(to('y'))), fit = (x) => to('y')(work(o.fit[0], (n) => (n === 'x' ? un('x', x) : val(n))));
    let l = 64; const all = xss.flatMap((q, s) => q.filter((v, i) => Number.isFinite(v) && Number.isFinite(ys[s][i]))), ally = ys.flatMap((y, s) => y.filter((v, i) => Number.isFinite(v) && Number.isFinite(xss[s][i]))); const span = (v, zero) => { if (!v.length) return [0, 1]; let a = Math.min(...v, zero ? 0 : Infinity), b = Math.max(...v); if (a === b) { a -= 1; b += 1; } const p = (b - a) * 0.08; return [a < 0 || !zero ? a - p : 0, b + p]; };
    const [x0, x1, y0, y1] = o.range ? o.range.map((v, i) => to(i < 2 ? 'x' : 'y')(Number(v))) : [...span(all, !!o.zero), ...span((o.zoom || []).includes('y') && o.fit ? [...ally, ...all.map(fit).filter(Number.isFinite)] : ally, !lg('y') && !fl('y') && !(o.zoom || []).includes('y'))], b = 42, top = 10 + 17 * o.y.length, X = (v) => l + (fl('x') ? x1 - v : v - x0) / (x1 - x0) * (w - l - 12), Y = (v) => h - b - (fl('y') ? y1 - v : v - y0) / (y1 - y0) * (h - b - top); g.font = '13px system-ui, sans-serif'; g.lineWidth = 1;
    const ticks = (a, z, n) => { const r = (z - a) / n, e = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 5, 10].map((k) => k * e).find((k) => k >= r), out = []; for (let v = Math.ceil(a / s) * s; v <= z + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : +v.toPrecision(8)); return out; }, marks = (k, a, z, n) => { if (!lg(k)) return ticks(a, z, n); for (const m of [[1, 1.5, 2, 3, 4, 5, 7], [1, 2, 5], [1]]) { const out = []; for (let e = Math.floor(a); e <= z; e++) for (const q of m) { const t = e + Math.log10(q); if (t >= a && t <= z) out.push(t); } if (out.length <= n + 2 || m.length === 1) return out.filter((t, i) => i % Math.ceil(out.length / (n + 2)) === 0); } };
    l = Math.max(64, 12 + Math.ceil(Math.max(0, ...marks('y', y0, y1, 5).map((t) => g.measureText(show(un('y', t))).width))));
    g.fillStyle = ink; g.strokeStyle = rule; g.textAlign = 'center'; for (const t of marks('x', x0, x1, Math.max(3, w / 110))) { g.beginPath(); g.moveTo(X(t), top); g.lineTo(X(t), h - b); g.stroke(); g.fillText(/\byears?\b/.test(o.x[1]) && x0 > 1000 ? String(+t.toFixed(3)) : show(un('x', t)), X(t), h - b + 16); } g.fillText(o.x[1], (l + w) / 2, h - 6); g.textAlign = 'right'; for (const t of marks('y', y0, y1, 5)) { g.beginPath(); g.moveTo(l, Y(t)); g.lineTo(w - 12, Y(t)); g.stroke(); g.fillText(show(un('y', t)), l - 6, Y(t) + 4); }
    g.save(); g.beginPath(); g.rect(l, 0, w - l - 12, h - b); g.clip(); if (o.fit) { g.strokeStyle = col[1]; g.lineWidth = 2; g.beginPath(); for (let k = 0; k <= 400; k++) { const x = x0 + k / 400 * (x1 - x0), y = fit(x); k ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.stroke(); g.lineWidth = 1; xs.forEach((x, i) => { if (Number.isFinite(x) && Number.isFinite(ys[0][i])) { g.beginPath(); g.moveTo(X(x), Y(ys[0][i])); g.lineTo(X(x), Y(fit(x))); g.stroke(); } }); }
    const dots = []; ys.forEach((y, s) => xss[s].forEach((x, i) => { if (!Number.isFinite(x) || !Number.isFinite(y[i])) return; dots.push([X(x), Y(y[i]), (o.y[s][2] || o.x[0]).split('.')[0], i]); g.fillStyle = col[s % 2]; g.beginPath(); s % 2 ? g.rect(X(x) - 5, Y(y[i]) - 5, 10, 10) : g.arc(X(x), Y(y[i]), 5, 0, 7); g.fill(); })); if (into && o.names) { g.fillStyle = ink; g.font = '10px system-ui, sans-serif'; g.textAlign = 'left'; const put = dots.map(([x, y]) => [x - 5, y + 3, 10]); dots.forEach(([x, y, q, i]) => { const tr = doc.querySelectorAll(`#g-${q} tbody tr`)[i], t = rowText(tr), n = g.measureText(t).width, at = [[7, 3], [-7 - n, 3], [-n / 2, -8], [-n / 2, 15], [7, -7], [7, 13], [-7 - n, -7], [-7 - n, 13]].map(([p, r]) => [x + p, y + r]).find(([a, b]) => a > l && a + n < w - 12 && !put.some((z) => a < z[0] + z[2] && a + n > z[0] && Math.abs(b - z[1]) < 10)); if (at) { put.push([at[0], at[1], n]); g.fillText(t, at[0], at[1]); } }); } g.restore();
    c.onpointermove = c.onpointerdown = (e) => { const r = c.getBoundingClientRect(), n = dots.map((p) => [Math.hypot(p[0] - e.clientX + r.left, p[1] - e.clientY + r.top), p]).sort((p, q) => p[0] - q[0])[0], tr = n && n[0] < 14 && doc.querySelectorAll(`#g-${n[1][2]} tbody tr`)[n[1][3]]; let p = fig.querySelector('.pname'); if (!p) { p = el('p', { class: 'pname' }); c.after(p); } p.textContent = tr ? rowText(tr) : ''; };
    g.textAlign = 'left'; g.font = '600 13px system-ui, sans-serif'; o.y.forEach((y, s) => { g.fillStyle = col[s % 2]; const b = F[y[0].replace('.', '_') + '_1'], r = b && b.dataset.of && F[b.dataset.of], t = (s % 2 ? '■ ' : '● ') + (r && r.value.trim() ? r.value.trim() + ', ' : '') + y[1]; g.fillStyle = col[s % 2]; g.fillText(t, l + 8, 14 + 17 * s); }); if (!all.length) { g.fillStyle = ink; g.fillText('Your points appear here as you fill in the table.', l + 8, h / 2); }
  }
  /** fold: 0.4 (a plot against phase): with the right period, neighbors in phase have nearly the same brightness. The share is that of their differences in the whole scatter, about 1 for a wrong period. */
  function folded(fig, o) {
    const xs = column(...o.x[0].split('.')), ys = column(...o.y[0][0].split('.')), q = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => Number.isFinite(x + y)).sort((a, b) => a[0] - b[0]), n = q.length, m = q.reduce((a, [, y]) => a + y / n, 0);
    fig.share = q.reduce((a, [, y], i) => a + (y - q[(i + 1) % n][1]) ** 2, 0) / 2 / q.reduce((a, [, y]) => a + (y - m) ** 2, 0); // twice the true period folds cleanly too, with every cycle in the graph twice: then half of it folds as well
    const w = xs.map((x, i) => [(2 * x) % 1, ys[i]]).filter(([x, y]) => Number.isFinite(x + y)).sort((a, b) => a[0] - b[0]), half = w.reduce((a, [, y], i) => a + (y - w[(i + 1) % n][1]) ** 2, 0) / 2 / q.reduce((a, [, y]) => a + (y - m) ** 2, 0);
    fig.twice = n > 9 && fig.share <= +o.fold[0] && half <= 0.75 * o.fold[0]; fig.loose = n > 5 && (fig.share > +o.fold[0] || fig.twice);
  }
  function squares(fig) { const o = JSON.parse(fig.dataset.plot); if (o.fold) folded(fig, o); if (!o.fit) return; const xs = column(...o.x[0].split('.')), ys = column(...o.y[0][0].split('.')), r = xs.map((x, i) => ys[i] - work(o.fit[0], (n) => (n === 'x' ? x : val(n)))).filter(Number.isFinite); let p = fig.querySelector('.ssq'); if (!p) { p = el('p', { class: 'ssq' }); fig.querySelector('canvas').after(p); } const y_ = ys.filter((y, i) => Number.isFinite(y + xs[i])), m = y_.reduce((a, b) => a + b / y_.length, 0), S2 = r.reduce((a, b) => a + b * b, 0), T2 = y_.reduce((a, b) => a + (b - m) ** 2, 0); fig.share = S2 / T2; fig.loose = o.slider.length > 0 && r.length > 3 && S2 > +(o.close || [0.3])[0] * T2;
    p.textContent = r.length ? 'Sum of squared residuals: ' + show(S2) + '. (A residual is how far a point lies above or below the curve. The smaller the sum, the better the fit.)' + (fig.loose ? ' The curve does not follow your points yet. Move the sliders.' : '') : ''; }
  addEventListener('resize', () => $$('.plot').forEach((f) => draw(f)));

  // ------------------------------------------------------------------ numbers that arrive
  const tray = el('section', { class: 'tray', 'aria-label': 'From the planetarium and the graph page' }), say = el('p', { class: 'tray-say', role: 'status' }), items = el('ul', {}), ptext = el('textarea', { rows: 2, id: 'pastebox', placeholder: 'ASTROLAB1…', spellcheck: 'false' }), pgo = el('button', { type: 'button', class: 'mini' }, 'Read it');
  tray.append(el('b', {}, 'Numbers sent here'), say, items, el('details', { class: 'paste' }, el('summary', {}, 'Paste a measurement'), el('label', { for: 'pastebox' }, 'Press “Copy for the guide” there, then paste here:'), ptext, pgo));
  const words = (m) => m.label + (m.extra.text ? ': ' + m.extra.text : m.value === null ? '' : ': ' + L.tidy(m.value) + (m.unit ? ' ' + m.unit : ''));
  const neat = (i, p, c) => (i.dataset.unit === 'JD' ? c.value.toFixed(5) : c.changed ? String(+c.value.toPrecision(Math.min(6, Math.max(4, String(p.value).replace(/^-?0*\.?0*|\./g, '').length)))) : L.tidy(c.value));
  const inWords = (m, i) => (m.kind === 'time' && /\bUTC\b/.test(i.dataset.label) && !/UTC$/.test(m.extra.text) && /\d:\d/.test(m.extra.text) && m.time ? m.time.replace(/^(.*)T(\d\d:\d\d:\d\d).*$/, '$1 $2 UTC') : m.extra.text);
  const wants = (m, k) => $$('.fld[data-get]', steps[k]).filter((i) => !i.readOnly).map((i) => ({ i, p: i.dataset.text != null ? (m.extra.text && (m.kind === i.dataset.get || m.extra.key === i.dataset.get) ? { value: inWords(m, i), unit: '', words: true, exact: false } : null) : m.kind === 'time' && m.value > 1e6 ? (i.dataset.unit === 'JD' ? { value: m.value, unit: 'JD', exact: true } : null) : L.pick(m, i.dataset.get) })).filter((x) => x.p && (x.p.words || L.convert(x.p.value, x.p.unit, x.i.dataset.unit)) && (!m.extra.row || !cell(x.i) || x.i.closest('tr').dataset.row === m.extra.row));
  /** Put p into box i, in the box's own unit. false when the units do not go together. */
  /** Which side of the Sun the other end of a sent angle was on: e = 1 east, -1 west. Nothing when it is nearly straight north or south. */
  const sunSide = (m) => { const pa = m.extra.pa, a = m.object === 'Sun', b = m.object2 === 'Sun', s = Number.isFinite(pa) && a !== b ? Math.sin(pa * Math.PI / 180) * (a ? 1 : -1) : 0; return Math.abs(s) > 0.15 ? { e: Math.sign(s) } : {}; };
  const close = (a, b) => Math.hypot(((a[0] - b[0] + 540) % 360 - 180) * Math.cos(a[1] * Math.PI / 180), a[1] - b[1]) < 2 / 3600, brief = (n) => /^Gaia DR3 star, G /.test(n);
  const kept_ = (f) => { try { return JSON.parse(M.how[f]) || {}; } catch (e) { return {}; } };
  function rename(a, b) {
    for (const f of Object.keys(M.how)) { const h = kept_(f); if (!String(h.o).split('|').includes(a)) continue; M.how[f] = JSON.stringify({ ...h, o: h.o.split('|').map((x) => (x === a ? b : x)).join('|'), l: String(h.l).split(a + ' (').map((x) => x.split(a).join(b)).join(a + ' ('), ...(h.p ? { p: h.p.map(([n, q]) => [n === a ? b : n, q]) } : {}) }); }
    Object.values(F).forEach((i) => { if (i.dataset.text != null && i.value === a) { i.value = b; M.v[i.dataset.f] = b; } });
  }
  function known(m) {
    for (const [o, p] of [['object', m.extra.place], ['object2', m.extra.place2]]) if (p && m[o]) {
      const now = m[o], other = new Set(); let was = null; for (const f of Object.keys(M.how)) for (const [n, q] of kept_(f).p || []) if (close(p, q)) was = n; else other.add(n);
      if (was && was !== now && brief(was) && !brief(now)) rename(was, now); else if (was && brief(now)) m[o] = was;
      else if (!was && other.has(now)) { let k = 2; while (other.has(`${now} (${k})`)) k += 1; m[o] = `${now} (${k})`; }      // two faint stars of one brightness
      if (m[o] !== now) m.label = m.label.split(now).join(m[o]);
    }
    return m;
  }
  const placed = (m) => { const l = [[m.object, m.extra.place], [m.object2, m.extra.place2]].filter(([n, q]) => n && q); return l.length ? { p: l } : {}; };
  function fill(i, p, from, m) {
    const ok = p.words ? (set(i, p.value, from), true) : fillNumber(i, p, from); if (!ok || !m) return ok;
    M.how[i.dataset.f] = JSON.stringify({ o: things(m).join('|'), s: (m.site && m.site.name) || '', t: sec(m), l: m.label, ...placed(m), ...(m.extra.fx ? { fx: m.extra.fx } : {}), ...sunSide(m), ...(p.words && p.value !== m.extra.text ? { w: m.extra.text } : {}) });      // what it was measured on: the next reading is routed by it
    items.querySelectorAll('li.ask.odd').forEach((x) => { if (x.about === 'box ' + i.dataset.f) x.remove(); });      // (the box has its reading now)
    const nm = i.dataset.one != null && rowOf(i) && rowOf(i).querySelector('.fld[data-name]'); if (nm && !nm.value.trim() && m.object) set(nm, m.object, from);
    const w = i.dataset.of && F[i.dataset.of]; if (w && !w.value.trim() && m.object) { set(w, things(m).find((o) => !plainName(LAB).startsWith(plainName(o))) || m.object, from); }
    // side=Jupiter: + when the other end is east of it, − when west. elapsed=h: the hours since the first reading go into box h of the row
    const sd = i.dataset.side, pa = m.extra.pa; if (sd && Number.isFinite(pa)) { const first = hit(sd, m.object || ''), e = (pa % 360 + 360) % 360 < 180, east = first ? e : !e; if ((first || hit(sd, m.object2 || '')) && !east && !/^[-−]/.test(i.value.trim())) { i.value = '−' + i.value.trim(); M.v[i.dataset.f] = i.value; } }
    const hb = i.dataset.elapsed && near(i)(i.dataset.elapsed); if (hb && Number.isFinite(sec(m))) { const c = cell(i), col = $$('tbody tr', i.closest('.grid')).map((_, k) => [F[`${c.g}_${c.c}_${k + 1}`], F[`${c.g}_${i.dataset.elapsed}_${k + 1}`]]).find(([b, h]) => b !== i && b.value.trim() && how(b) && Number.isFinite(how(b).t) && Number.isFinite(parse(h.value))); set(hb, String(+(col ? (sec(m) - how(col[0]).t) / 3600 + parse(col[1].value) : 0).toFixed(2)), from); }
    const bg = i.dataset.begins && near(i)(i.dataset.begins); if (bg && m.extra.start && !bg.value.trim()) set(bg, m.extra.start.slice(0, m.extra.start.indexOf('T')), from);
    const z = i.dataset.stamp && F[i.dataset.stamp]; if (z && Number.isFinite(sec(m))) set(z, clock(sec(m)), from);
    return true;
  }
  function fillNumber(i, p, from) { const c = L.convert(p.value, p.unit, i.dataset.unit); if (!c) return false; set(i, neat(i, p, c), from + (c.changed ? `, changed from ${p.unit} to ${i.dataset.unit}` : '')); i.classList.remove('flash'); void i.offsetWidth; i.classList.add('flash'); return true; }
  const openParts = () => [cur, ...steps.keys()].filter((k, j) => (j === 0 || k !== cur) && (k <= M.f || open_)), later = (m) => steps.some((s, k) => k > M.f && wants(m, k).length);
  // a box asking for exactly this (any part already open), or for this kind of thing in the part that opened the planetarium
  const homes = (m, k) => wants(m, k).filter((x) => x.p.exact || (m.lab === LAB && k === cur));
  const same = (x) => { const c = x.p.words ? x.p : L.convert(x.p.value, x.p.unit, x.i.dataset.unit), t = x.i.value.trim(); return t !== '' && !!c && (x.p.words ? t === String(c.value) : t === neat(x.i, x.p, c) || Math.abs(parse(t) - c.value) < 1e-9 * Math.abs(c.value)); };
  const own1 = (i, k) => { const s = i.dataset[k]; if (!s) return null; const l = s.split(';'), c = cell(i), e = (l.length > 1 ? l[c.r - 1] || '' : s).trim(); return e ? e.split(',').map((x) => x.trim()) : null; };
  const boxTime = (i, n) => { const b = near(i)(n); return b ? when(b.value) : null; }, noZone = (i, n) => { const b = near(i)(n), t = b && when(b.value); return !!t && !!t.free && !/UTC/.test(b.dataset.label); };      // typed without a zone, in a box that does not say UTC: it may be local time, so no reading is refused because of it
  // stamp=t1: the clock time (UTC) of the picture a reading was made on goes into the box t1 with it; readings with one stamp belong to one picture
  const clock = (s) => new Date(Math.round(s) * 1000).toISOString().slice(11, 19), stamped = (i) => (i.dataset.stamp ? Object.values(F).filter((b) => b !== i && b.dataset.stamp === i.dataset.stamp && how(b)) : []);
  function belongs(m, i) {
    const b = own1(i, 'between'), a = own1(i, 'at'); if ((b || (a ? a.slice(0, 1) : [])).some((n) => noZone(i, n))) return 0;
    if (b && m.extra.start && m.extra.end) { const t = b.map((n) => boxTime(i, n)); if (t.some((x) => !x || !x.abs)) return 0; const s = [m.extra.start, m.extra.end].map((x) => Date.parse(x) / 1000), q = t.map((x) => x.s).sort((x, y) => x - y); const tol = t.some((x) => x.day) ? 86400 : 61; return Math.abs(s[0] - q[0]) < tol && Math.abs(s[1] - q[1]) < tol ? 1 : -1; }
    if (a && m.time) { const t = boxTime(i, a[0]); if (!t || !t.abs) return 0; return Math.abs(Date.parse(m.time) / 1000 - t.s) <= Math.max(+(a[1] || 60), t.day ? 86400 : 0) ? 1 : -1; }
    return 0;
  }
  const doubt = (m, i) => { const b = own1(i, 'between'), a = own1(i, 'at'), nm = (n) => { const x = near(i)(n); return `“${label(x)}” (${x.value})`; }; return b && m.extra.start && cell(i) && i.dataset.between.includes(';') ? `${words(m)}. No row that is still empty asks for the time between those two marks` : b && m.extra.start ? `${words(m)}. That is not the time between ${nm(b[0])} and ${nm(b[1])}` : (boxTime(i, a[0]) || {}).day ? `${words(m)}. It was read on ${dayOf(m.time)}, and ${nm(a[0])} is another day. Set the planetarium to your day, then send it again` : `${words(m)}. It was read at another moment than ${nm(a[0])}`; };
  // ---- where a reading goes ----
  // A box asks for a KIND of reading (get=). Several boxes often ask for the same kind: two bodies, two cities, thirteen months. So what
  // the reading was measured ON decides between them: its object, its place, its moment. Each box gets a weight: below 0, it is not for this
  // box (and why); 0, nothing known against it; above 0, something names it. The reading goes to the best ones, first empty box first.
  //   of=Venus   of=Sun,Mars   of=Venus,edges   of=Sun,centers     what must have been measured (one entry per row, divided by semicolons)
  //   of=b1      the name typed in the box b1 (it is filled in from the first reading when it is empty)
  //   of=row     the object the row is named after (a row called “Your own 1” takes any)
  //   with=a1    read at the same moment as the reading in the box a1
  //   is=B filter     words that must be in the reading's name
  //   pace=30.44      the rows are that many days apart, counted from any reading already there
  //   nth=2/2         the second of two marks made at one place, by their times (one entry per row)
  //   after=c1        a later moment than the one in the box c1
  //   day=2025-08-04,2     read on that day, give or take 2 days
  //   min=1 words, max=10 words   a number outside is marked, and the words say why; one far outside (absurd()) does not open the next part, whether typed, sent or worked out. The words never name the answer
  //   apart=a1,300        read at least 300 days from the reading in a1
  //   fx=lightTime:on      with that switch of the Corrections card on (or off)
  //   to=Barnard           a separation or angle: the SECOND thing clicked (a pair clicked the other way round has the opposite direction)
  //   sameref              … and the first thing clicked is the same in every row
  //   since=zero           a date and time typed or pasted into this box of days is counted from the moment in the box “zero”
  //   edit                 a box that a reading arrives in, which the student then changes (a minus sign): it can be typed in once it is filled
  //   night: d (a line of a GRID)   one row is one night: see nightly()
  //   ask             rows nothing can tell apart (perigee, apogee): the student says which
  //   stamp=t1            the time of the picture goes into the box t1 with the reading, and every reading with this stamp must be of that same picture
  //   again           the same thing measured more than once on purpose
  // Without any of these, a row's own name counts: an object, a city, or a date.
  /** “2027-05-06T02:00…” as people write it: May 6, 2027 */
  const dayOf = (s) => { const d = s.slice(0, s.indexOf('T')), z = new Date(d + 'T12:00:00Z'); return Number.isNaN(+z) ? d : z.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }); };
  const plainName = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/ø/g, 'o').replace(/[^\p{L}\p{N}]/gu, ''), hit = (a, b) => { const x = plainName(a), y = plainName(b), W = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/ø/g, 'o').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), run = (l, z) => l.some((_, i) => l.slice(i).some((_, k) => l.slice(i, i + k + 1).join('') === z)), pre = (p, q) => p.length > 2 && !/\d$/.test(p) && q.startsWith(p); return x.length > 1 && y.length > 1 && (x === y || run(W(a), y) || run(W(b), x) || pre(x, y) || pre(y, x)); };
  const how = (i) => { try { return i.value.trim() && JSON.parse(M.how[i.dataset.f] || 'null'); } catch (e) { return null; } };
  const things = (m) => [m.object, m.object2, m.kind === 'time' ? m.extra.selected : null].filter(Boolean), sec = (m) => (m.time ? Date.parse(m.time) / 1000 : NaN);
  /** What a row is called: without the button that takes it out. */
  function rowText(r) { return [...r.cells[0].childNodes].filter((n) => !(n.matches && n.matches('.rowx'))).map((n) => n.textContent).join('').trim(); }
  const rowOf = (i) => i.closest('.grid tr'), rowName = (i) => (rowOf(i) ? rowText(rowOf(i)) : ''), numbered = (i) => !!rowOf(i) && /^(\d*|your own \d+)$/i.test(rowName(i));
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  /** The day a row is for: "March 21, 2026", then "April 21" (its year from the rows above), or a given year in the column y. { s, tol } in seconds. */
  function rowDays(g) {
    let y = null, last = -1; return $$('tbody tr', g).map((r) => {
      const d = ((q) => q && [q[0], q[2], q[1], q[3]])(/^([A-Za-z]+) (\d{1,2})(?:, (\d{4}))?$/.exec(rowText(r))), n = d ? MONTHS.indexOf(d[2].toLowerCase()) : -1;
      if (n >= 0) { if (d[3]) y = +d[3]; else if (y !== null && n < last) y += 1; last = n; if (y !== null) return { s: Date.UTC(y, n, +d[1], 12) / 1000, tol: 16 * 86400 }; }
      const b = r.querySelector('.fld[data-given][data-f*="_y_"]'), v = b ? Number(b.dataset.given.replace('−', '-')) : NaN; if (!Number.isInteger(v)) return null;
      const t = new Date(0); t.setUTCFullYear(v, 6, 1); return { s: t / 1000, tol: 400 * 86400 };
    });
  }
  const tableName = (i) => { const c = cell(i); if (!c) return ''; const r = i.dataset.of && F[i.dataset.of]; return r && r.value.trim() ? r.value.trim() : doc.getElementById('g-' + c.g).dataset.title; };
  /** The box's name in full: with its table's, when another box in the same part has the same name. */
  const full = (i) => { const l = label(i), s = steps[stepOf(i)]; return s && $$('.fld', s).some((x) => x !== i && label(x) === l) ? `${tableName(i)}, ${/^\d/.test(l) ? 'row ' : ''}${l}` : /^\d/.test(l) && cell(i) ? 'Row ' + l : l; };
  function outside(i, n) {
    const d = i.dataset; if (d.text != null || !Number.isFinite(n)) return '';
    const u = slip(i, n); if (u) return u.t;
    for (const [o, s] of [['min', -1], ['max', 1]]) if (d[o]) { const [, a, w] = /^(\S+) *(.*)$/.exec(d[o]); if ((n - Number(a)) * s > 0) return w || `${show(n)}${d.unit ? ' ' + d.unit : ''} cannot be right for “${label(i)}”`; }
    return '';
  }
  function weigh(m, x) {
    const i = x.i, d = i.dataset, obj = things(m), t = sec(m), on = obj.length ? obj.slice(0, 2).filter((o, k, a) => a.indexOf(o) === k).join(' and ') : m.label, no = (why, z) => ({ s: -1, why, ...z }); let s = 0;
    const fl = /\b([BGR]) filter\b/.exec(m.label), ct = m.unit === 'counts';
    if (fl && !d.is && ct) return no(`It was read through the ${fl[1]} filter, and this box is for counts with no filter: press Clear in the photometer`);
    if (d.is) { if (!plainName(m.label).includes(plainName(d.is))) return no(ct ? `It was read ${fl ? `through the ${fl[1]} filter` : 'with no filter'}. This box asks for “${d.is}”` : `It is “${m.label}”, and this box asks for “${d.is}”`); s += 1; }
    if (d.site && m.site && m.site.name) { if (!hit(d.site, m.site.name)) return no(`It was measured at ${m.site.name}, and this box is for ${d.site}`); s += 1; }
    const fx_ = setting(i, m.extra.fx); if (fx_) return no(fx_); if (d.fx && m.extra.fx) s += 1;
    if (offDay(i, t)) return no(`It was read on ${dayOf(m.time)}, and this box is for ${own1(i, 'day')[0]}`); if (d.day && Number.isFinite(t)) s += 1; const cl_ = clash(i, t); if (cl_) return no(`It was read at about the same date as “${label(cl_)}”, and this box is for another date. Move the clock first`); if (d.apart && Number.isFinite(t)) s += 1;
    const to = own1(i, 'to'), sky_ = (o) => !o || /sky point/i.test(o); if (to && m.object && !hit(to[0], m.object2 || '') && (hit(to[0], m.object) || !sky_(m.object2))) return no(hit(to[0], m.object) ? `You clicked ${m.object} first and the reference star second. Click the reference star first` : `The second thing you clicked was ${m.object2}, and this table is for ${to[0]}`);
    if (d.sameref != null && cell(i) && !sky_(m.object)) { const b = $$('.fld[data-sameref]', rowOf(i).closest('table')).find((x) => x !== i && how(x) && !sky_(how(x).o.split('|')[0])), r = b && how(b).o.split('|')[0]; if (r && r !== m.object) return no(`It was measured from ${m.object}, and your other rows from ${r}`); }
    const of_ = own1(i, 'of'), its = !of_ || F[of_[0]] || of_[0] === 'row' || of_.some((q) => obj.some((o) => hit(q, o)));
    if (m.kind === 'separation' && m.object && m.object === m.object2 && /\bcenter\b/.test(m.label) && /\bedge\b/.test(m.label)) return no(`This goes from the center of ${/^(sun|moon)$/i.test(m.object) ? 'the ' + m.object : /umbra$/i.test(m.object) ? 'the ' + m.object.toLowerCase() : m.object} to one edge: that is half the width. Click one edge, then the opposite edge, straight across`, { hard: true, near: its });
    if (m.kind === 'separation' && m.object && m.object === m.object2 && !/\bedge\b/.test(m.label) && !/sky point/i.test(m.object) && !(of_ && of_.filter((q) => hit(q, m.object)).length > 1)) return no(`Both clicks took ${/^(sun|moon)$/i.test(m.object) ? 'the ' : ''}${m.object}. Zoom in, then click the two things one after the other`, { hard: true, near: its });
    if (d.not && obj.some((o) => d.not.split(',').some((w) => hit(w.trim(), o)))) return no(`It is a reading of ${on}, and this box is for the other star`);
    if (d.in && m.kind !== 'time' && m.extra.cluster && m.extra.cluster !== d.in) return no(m.extra.cluster === 'none' ? `${on} is not one of the ringed stars, and only those are measured` : `${on} belongs to another cluster (${m.extra.cluster.replace(/^./, (c) => c.toUpperCase())})`);
    const want = own1(i, 'of');
    if (want && F[want[0]]) { const v = F[want[0]].value.trim(); if (v && obj.length) { if (!obj.some((o) => hit(v, o))) return no(`It is a reading of ${on}, and this table is for ${v}`); s += 2; } }
    else if (want && want[0] === 'row') { if (obj.length && !numbered(i) && !obj.some((o) => hit(rowName(i), o))) return no($$('tbody tr', rowOf(i).closest('table')).some((r) => obj.some((o) => hit(rowText(r), o))) ? `It is a reading of ${on}, and this row is for ${rowName(i)}` : `It is a reading of ${on}, which is not in this table`); }
    else if (want && m.kind === 'time' && !m.object) {      // a clock time goes beside the object that was selected, when a table is for that object
      const l = $$('.fld[data-of]', steps[stepOf(i)]).filter((b) => own1(b, 'of').some((w) => obj.some((o) => hit(w, o)))); if (l.length) { if (obj.some((o) => want.some((w) => hit(w, o)))) s += 2; else return no(`${on} was selected, and this table is for ${want.join(' and ')}`); }
    } else if (want) {
      const e = /\bedge\b.*\bedge\b/.test(m.label), names_ = want.filter((w) => w !== 'edges' && w !== 'centers'), sky = m.kind === 'separation' && (!m.object || !m.object2 || /sky point/.test(m.object + m.object2));
      if (m.kind === 'separation' && ((want.includes('edges') && !e) || (want.includes('centers') && /\bedge\b/.test(m.label))) && !sky) return no(want.includes('edges') ? 'This box asks for a width, from one edge to the opposite edge' : e ? 'This box asks for a distance between centers, not a width' : 'This box asks for a distance from center to center, and one end is on an edge. Zoom in and click nearer the middle', { hard: true, near: its });
      const pair = m.kind === 'separation' && names_.length > 1, left = [...obj], all = names_.every((w) => { const k = left.findIndex((o) => hit(w, o)); if (k < 0) return false; if (pair) left.splice(k, 1); return true; });
      if (obj.length && !sky) { if (!all) return no(`It is a reading of ${on}, and this box asks for ${names_.filter((w, k, a) => a.indexOf(w) === k).join(' and ')}`, { hard: m.kind === 'separation' }); s += 2; }
    }
    if (m.kind !== 'time' && !x.p.words) { const c = L.convert(x.p.value, x.p.unit, d.unit), w = c && outside(i, c.value); if (w) return no(w, { near: its }); }
    // moments that come in an order: second contact, third contact
    if (m.kind === 'time' && Number.isFinite(t) && d.text != null) {
      const prev = own1(i, 'after'), q = prev && boxTime(i, prev[0]); if (q && q.abs && t <= q.s && !q.day) return no(`It is not later than “${full(near(i)(prev[0]))}” (${near(i)(prev[0]).value})`);
      for (const b of $$('.fld[data-after]')) if (b !== i) { const a = own1(b, 'after'), z = a && near(b)(a[0]) === i && when(b.value); if (z && z.abs && !z.day && t >= z.s) return no(`It is not earlier than “${full(b)}” (${b.value})`); }
      const o = own1(i, 'nth'); if (o && m.extra.nth) { const [k, n] = o[0].split('/').map(Number); if (+m.extra.count === n && +m.extra.nth !== k) return no(`By its time it is number ${m.extra.nth} of your ${n} marks there, and this box is for number ${k}`); if (+m.extra.count <= n && +m.extra.nth === k) s += 1; }
    }
    if (d.fits && !d.fits.includes(';') && !x.p.words) { const c = L.convert(x.p.value, x.p.unit, d.unit), k = d.fits.lastIndexOf(','), v = work(d.fits.slice(0, k), getter(i)), tol = d.fits.slice(k + 1).trim(); if (c && Number.isFinite(v) && Math.abs(c.value - v) <= (tol[0] === '+' ? +tol : tol * Math.abs(v))) s += 1; }      // of two boxes for the same kind of reading (greatest, least), the one it fits
    const bg = d.begins && m.extra.start && when(near(i)(d.begins).value); if (bg && bg.abs && Math.abs(bg.s - Date.parse(m.extra.start) / 1000) > 86400) return no(`It begins on ${dayOf(m.extra.start)}, and the date in this row is ${near(i)(d.begins).value}`); if (bg) s += 2;
    const mate = d.with && F[d.with] && how(F[d.with]); if (mate && Number.isFinite(t) && Math.abs(mate.t - t) > 120) return no(`It was read at another moment than “${label(F[d.with])}”. Set the clock back to that moment first`);
    const st = Number.isFinite(t) && stamped(i)[0]; if (st) { if (Math.abs(how(st).t - t) > 1) return no(`It was read on the picture of ${clock(t)}, and “${label(st)}” beside it on the picture of ${clock(how(st).t)}`); s += 2; }
    const tr = rowOf(i);
    if (tr && d.one != null && obj.length && numbered(i)) {
      const rs = $$('tbody tr', tr.closest('table')).filter((r) => /^(\d*|your own \d+)$/i.test(rowText(r))), its = (r) => { const b = ones(r).find((x) => how(x) && how(x).o); return b ? how(b).o.split('|')[0] === obj[0] : !!starOf(r) && obj.some((o) => hit(starOf(r), o)); }, own = rs.find(its);
      if (own === tr) s += 4; else if (own) return no(`${on} is in row ${rowText(own)}`); else if (ones(tr).some((x) => x.value.trim())) return no(`It is a reading of ${on}, and this row is ${starOf(tr) ? 'for ' + starOf(tr) : 'typed by hand'}`);
    }
    if (tr) {
      const g = tr.closest('table'), rows = $$('tbody tr', g), nameHit = (r, l) => l.some((o) => hit(rowText(r), o)), place_ = m.site && m.site.name ? [m.site.name] : [];
      for (const l of [obj, place_]) if (l.length) { if (!numbered(i) && nameHit(tr, l)) s += 2; else if (rows.some((r) => !/^(\d*|your own \d+)$/i.test(rowText(r)) && nameHit(r, l))) return no(`It was measured ${l === obj ? 'on ' + on : 'at ' + l[0]}, and this row is for ${rowName(i)}`); }
      if (Number.isFinite(t)) {
        const days = rowDays(g), my = days[tr.sectionRowIndex]; if (my) { if (Math.abs(my.s - t) <= my.tol && !days.some((q) => q && Math.abs(q.s - t) < Math.abs(my.s - t))) s += 2; else return no(`It was read on ${dayOf(m.time)}, and this row is for ${rowName(i)}`); }
        const mo = MONTHS.indexOf(rowName(i).toLowerCase()); if (mo >= 0) { if (new Date(t * 1000).getUTCMonth() !== mo) return no(`It was read in ${MONTHS[new Date(t * 1000).getUTCMonth()].replace(/^./, (q) => q.toUpperCase())}, and this row is for ${rowName(i)}`); s += 1; }
        // a clock reading goes beside the measurement made at that moment
        const c = cell(i).c; for (const b of $$('.fld', tr)) { const a = own1(b, 'at'), h = a && a[0] === c && how(b); if (h && h.t) { if (Math.abs(h.t - t) <= +(a[1] || 60)) s += 2; else return no(`The reading beside it was made at another moment`); } }
        if (d.pace) {
          const ref = $$('.fld[data-pace]', steps[stepOf(i)]).find((b) => { const h = how(b); return h && h.t; });
          if (ref) { const r = cell(ref).r + Math.round((t - how(ref).t) / (d.pace * 86400)); if (r === cell(i).r) s += 2; else return no(r < 1 || r > rows.length ? `It was read on ${dayOf(m.time)}, outside the months of this table` : `Its date belongs in row ${rowText(rows[r - 1])}`); }
        }
      }
    }
    const b = belongs(m, i); return b < 0 ? no(doubt(m, i).replace(words(m) + '. ', '')) : { s: s + 3 * b, why: '' };
  }
  const ones = (r) => $$('.fld[data-one]', r), starOf = (r) => { const b = ones(r).find((x) => how(x) && how(x).o); return b ? how(b).o.split('|')[0] : ($$('.fld[data-name]', r).map((x) => x.value.trim())[0] || ''); };
  /** Rows of one object each that still lack a reading, in words: “Row 1 is 39 Cnc: its R counts are still missing.” */
  const gaps = (i) => (i.dataset.one == null ? [] : $$('tbody tr', rowOf(i).closest('table')).filter((r) => r !== rowOf(i)).map((r) => [r, ones(r).filter((x) => !x.value.trim())]).filter(([r, l]) => l.length && l.length < ones(r).length).map(([r, l]) => `${/^\d/.test(rowText(r)) ? 'Row ' : ''}${rowText(r)} is ${starOf(r) || 'typed by hand'}: its ${l.map((x) => label(x).replace(/^.*?: /, '')).join(' and ')} ${l.length > 1 || /s$/.test(label(l[0])) ? 'are' : 'is'} still missing.`));
  const alike = (m, i) => { const h = !m.extra.key && how(i); return !!h && h.l === m.label && h.o === things(m).join('|') && h.s === ((m.site && m.site.name) || '') && Math.abs(h.t - sec(m)) < 1; };
  /** One number: into the box it belongs in; otherwise which boxes to ask about. */
  function place(m, from) {
    let ask = null; for (const k of openParts()) {
      const all = homes(m, k).map((x) => ({ ...x, ...weigh(m, x) })); if (!all.length) continue;
      const fine = all.filter((x) => x.s >= 0), top = Math.max(...fine.map((x) => x.s)), w = fine.filter((x) => x.s === top), empty = w.filter((x) => x.i.value.trim() === ''), old = w.filter((x) => alike(m, x.i));
      if (!w.length) { if (!ask) { const by = all.filter((q) => q.near), l = by.length ? by : all, x = l.find((q) => q.i.value.trim() === '') || l[0]; ask = { m, k, w: [x], off: true, why: x.why, hard: x.hard }; } continue; }
      const there = old.find(same); if (there) { const o = numbered(there.i) || there.i.dataset.text != null ? [] : w.filter((x) => x.i !== there.i && !same(x)); return o.length ? { m, k, w: o.slice(0, 1), why: `This reading is already in “${full(there.i)}”. If it is for another box, choose that box`, dup: true } : { m, k, here: true, i: there.i }; }
      const mn = !empty.length && w.find((x) => x.i.dataset.mean != null && how(x.i)); if (mn) { const h = how(mn.i), l = h.a || [[h.t, exactly(mn.i)]]; if (l.some(([t]) => Math.abs(t - sec(m)) < 1)) return { m, k, here: true, i: mn.i }; l.push([sec(m), mn.p.value]); fill(mn.i, { ...mn.p, value: l.reduce((a, b) => a + b[1], 0) / l.length }, from, m); M.how[mn.i.dataset.f] = JSON.stringify({ ...how(mn.i), a: l }); return { m, k, i: mn.i, mean: l.length }; }
      const twice_ = old.find((x) => !numbered(x.i) && x.i.dataset.again == null && x.i.dataset.text == null);
      if (twice_ && empty.length) return { m, k, w: [twice_, empty[0]], why: 'The same thing, at the same moment, is already there' };
      if (empty.length > 1 && (empty[0].i.dataset.ask != null || (empty[0].i.dataset.nth && m.extra.nth && +m.extra.count > +own1(empty[0].i, 'nth')[0].split('/')[1]))) { const c = cell(empty[0].i), l = c && empty[0].i.dataset.nth == null ? empty.filter((x) => cell(x.i) && cell(x.i).c === c.c) : empty; if (l.length > 1) return { m, k, w: l, why: 'Which row is it for?' }; }
      if (empty.length && fill(empty[0].i, empty[0].p, from, m)) return { m, k, i: empty[0].i };
      if (!ask || ask.off) ask = { m, k, w };
    }
    if (ask && ask.w.length === 1 && !ask.off && same(ask.w[0])) { fill(ask.w[0].i, ask.w[0].p, from, m); return { m, here: true, i: ask.w[0].i }; } return ask || { m };
  }
  const wordsIn = (m, x) => { const c = x && !x.p.words && m.kind !== 'time' ? L.convert(x.p.value, x.p.unit, x.i.dataset.unit) : null, u = x && x.i.dataset.unit; return words(m) + (c && c.changed ? ` = ${neat(x.i, x.p, c)}${/^[°′″]$/.test(u) ? '' : ' '}${u}` : ''); };
  const receipts = new Map(); let told = null, newsT = 0;
  const receipt = (raw, ok, text) => { const id = raw && raw.extra && raw.extra.id; if (typeof id === 'string') { receipts.set(id, { ok, text }); if (receipts.size > 200) receipts.delete(receipts.keys().next().value); } };
  /** Something arrived: the line of the tray stays in sight wherever the student is on the page, and a question until it is answered. */
  const news = () => { tray.classList.add('news'); clearTimeout(newsT); newsT = setTimeout(() => (items.children.length ? news() : tray.classList.remove('news')), 15000); };
  const stop_ = (t) => t + (/[.?!]$/.test(t) ? '' : '.');
  const putIn = (x) => (x.i.value.trim() ? `Replace “${full(x.i)}” (now ${x.i.value.trim()}${x.i.dataset.text == null && x.i.dataset.unit && !/[a-z°′″:]/i.test(x.i.value) ? (/^[°′″%]$/.test(x.i.dataset.unit) ? '' : ' ') + x.i.dataset.unit : ''})` : `Put it in “${full(x.i)}”`);
  // An open question stays until it is answered. Only a newer reading of the same thing (the same kind of reading of the same object for the same box) takes its place.
  const about_ = (o) => [o.w.length === 1 ? 'box ' + o.w[0].i.dataset.f : `${o.m.label}|${things(o.m).join('|')}|${sec(o.m)}`].join();
  const instead = (li, o) => { const k = about_(o); items.querySelectorAll('.ask').forEach((x) => { if (x !== li && x.about === k) x.remove(); }); li.about = k; li.of = o.m; };
  /** The sender hears what became of a reading that was asked about first. */
  const settled = (m, ok, text) => { receipt(m, ok, text); if (m && m.extra.id) dispatchEvent(new CustomEvent('labguide-told', { detail: { id: m.extra.id, ok, text } })); };
  items.addEventListener('click', (e) => { const li = e.target.closest('button') && e.target.closest('li.ask'); if (li && li.of) setTimeout(() => { if (!li.isConnected) settled(li.of, !/^(Left|Kept|Not |The guide asks|Night \d+ is still)/.test(say.textContent), /^The guide asks/.test(say.textContent) && told ? told.text : say.textContent); items.querySelectorAll('button').forEach((b) => { if (b.words) b.textContent = b.words(); }); }, 0); });
  /** A reading of something else than the box asks for: never put there without asking. */
  function mismatch(o, from) {
    const x = o.w[0], li = el('li', { class: 'ask odd' }); instead(li, o);
    if (o.hard) { told = { ok: false, text: `Not accepted: ${stop_(o.why)}` }; li.classList.add('hard'); li.append(el('span', {}, `${words(o.m)}. Not accepted: ${stop_(o.why)}`), btn('OK', () => { li.remove(); say.textContent = 'Left out.'; paint(); })); items.append(li); news(); return; }
    told = { ok: false, text: `Not filed yet: ${stop_(o.why)} The guide asks what to do with it.` };
    li.append(el('span', {}, `${wordsIn(o.m, x)}. ${stop_(o.why)}`), btn('Leave it out', () => { li.remove(); say.textContent = 'Left out.'; paint(); }), btn(putIn(x) + ' anyway', () => { fill(x.i, x.p, from, o.m); li.remove(); say.textContent = 'It is in the box. You can change it.'; refresh(); save(); }));
    const vw = x.i.dataset.of && F[x.i.dataset.of], to = vw && vw.view && vw.view.find(things(o.m)); if (to && to !== vw.value) { li.lastChild.remove(); li.append(btn(`Change the table to ${to}, and put it there`, () => { li.remove(); vw.view.to(to); receive([o.m], from); })); }
    if (/(not in this table|then measure again)$/.test(o.why)) li.lastChild.remove();
    items.append(li); news();
  }
  /** Which box? Every choice names its row. A press of the graph page's button (several numbers at once) is answered once for all of them. */
  function question(ask, from) {
    const li = el('li', { class: 'ask' }), end = (t) => { li.remove(); say.textContent = t; refresh(); save(); }; ask.forEach((o) => instead(li, o));
    if (ask.length > 1 && ask.every((o) => o.w.length === 1)) {
      li.append(el('span', {}, ask.map((o) => `${words(o.m)}${inPart(o.k)} (now ${o.w[0].i.value})`).join('; ') + '.'), btn('Keep the old ones', () => end('Kept.')), btn('Use the new ones', () => { ask.forEach((o) => fill(o.w[0].i, o.w[0].p, from, o.m)); end('Replaced.'); }));
    } else if (ask.length > 1 && ask.every((o) => o.m.extra.key && !o.why && o.w.length === ask[0].w.length && o.w.every((x) => cell(x.i) && x.i.value.trim()))) {
      const col = (i) => $$('thead th', i.closest('table'))[i.closest('td').cellIndex].childNodes[0].textContent;
      li.append(el('span', {}, ask.map((o) => `${words(o.m)}${inPart(o.k)} (the guide has ${o.w.map((x) => x.i.value).join(' and ')})`).join('; ') + '.'), btn('Keep them all', () => end('Kept.')), ...ask[0].w.map((x, j) => btn(`Replace “${col(x.i)}”`, () => { ask.forEach((o) => fill(o.w[j].i, o.w[j].p, from, o.m)); end('Replaced.'); })));
    } else for (const o of ask) {
      const p = el('div', {}, el('span', {}, `${wordsIn(o.m, o.w[0])}${inPart(o.k)}. ${o.why ? o.why + (/\?$/.test(o.why) ? '' : '.') : ''}`)), put = (x) => { const was = !!x.i.value.trim(); fill(x.i, x.p, from, o.m); p.remove(); if (li.children.length) { refresh(); save(); } else end(was ? 'Replaced.' : `It is in “${full(x.i)}”.`); };
      p.append(btn(o.w.every((x) => x.i.value.trim()) ? 'Keep what is there' : 'Leave it out', () => { p.remove(); if (!li.children.length) end('Left as it was.'); }));
      if (o.w.length <= 4) o.w.forEach((x) => { const b = btn(putIn(x), () => put(x)); b.words = () => putIn(x); p.append(b); });
      else { const s = el('select', { 'aria-label': 'Which row' }, el('option', { value: '' }, 'Choose a row…'), ...o.w.map((x, j) => el('option', { value: j }, putIn(x)))); p.append(s, btn('Put it there', () => { if (s.value === '') { s.focus(); return; } put(o.w[+s.value]); })); }
      li.append(p);
    }
    { const o = ask[0], x = o.w[0], v = x.i.value.trim(); told = { ok: false, text: o.w.length === 1 && v ? `Not filed yet: “${full(x.i)}” in the guide already holds ${v}. The guide asks: keep it, or replace it?` : 'Not filed yet: the guide asks which box it is for.' }; }
    items.append(li); news();
  }
  // ---- one row, one night (GRID line "night: d"; d: the column with the time of the picture)
  // The student starts a night by sending its picture's time, and ends it: with the last box, or with the button "No more dots". A dot goes to the night whose picture it was
  // measured on, whatever was sent before it, and never into a night by being the next in line. A box without a dot says "none", written by the button.
  const NONE = /^(none|no|[-–—−])$/i, nights = (g) => $$('tbody tr', g).map((r, k) => { const t = r.querySelector(`.fld[data-f^="${g.dataset.g}_${g.dataset.night}_"]`), dots = $$('.fld[data-get]', r).filter((x) => x !== t); return { r, n: k + 1, t, dots, on: !!t.value.trim(), has: dots.filter((x) => x.value.trim() && !NONE.test(x.value.trim())), free: dots.filter((x) => !x.value.trim()) }; });
  const many_ = (n) => (n === 0 ? 'no dots' : n === 1 ? '1 dot' : n + ' dots'), openNight = (Q) => Q.find((q) => (q.on || q.has.length) && q.free.length), endNight = (q) => q.free.forEach((x) => set(x, 'none')), unlock = (l) => doc.dispatchEvent(new CustomEvent('labguide-unlock', { detail: l.map((x) => x.dataset.f) })), utc = (m) => m.time.replace(/^(.*)T(\d\d:\d\d:\d\d).*$/, '$1 $2 UTC');
  function card(m, text, ...choices) {
    const li = el('li', { class: 'ask' }, el('span', {}, text)); li.of = m; li.about = `${m.extra.key}|${m.extra.text}|${sec(m)}`; items.querySelectorAll('.ask').forEach((x) => { if (x.about === li.about) x.remove(); });
    for (const [w, f, said] of choices) li.append(btn(w, () => { li.remove(); told = null; if (f) f(); if (said) say.textContent = said; refresh(); save(); })); items.append(li); told = { ok: false, text: 'Not filed yet: ' + text + ' Answer in the guide.' }; say.textContent = 'The guide asks you something.'; return true;
  }
  function nightly(m, from) {
    const l = m.lab === LAB && m.extra.key ? wants(m, cur) : [], g = l.length && l[0].i.closest('.grid[data-night]'); if (!g || !m.time) return false;
    const Q = nights(g), s = sec(m), out = ['Leave it out', null, 'Left out.'], began = (q) => { const h = how(q.t), w = when(q.t.value); return h && h.t ? [h.t, 2] : w && w.abs ? [w.s, 90] : [NaN, 0]; }, fit = Q.find((q) => { const [z, tol] = q.on ? began(q) : [NaN, 0]; return Math.abs(z - s) < tol; }), open = openNight(Q), next = Q.find((q) => !q.on && !q.has.length), good = (t) => { told = { ok: true, text: t }; say.textContent = t; return true; };
    const start = () => { fill(next.t, { value: utc(m), words: true }, from, m); }, x = l.find((q) => fit && fit.r.contains(q.i)) || l[0], v = x.p.value;
    if (l.some((q) => Q.some((z) => z.t === q.i))) {
      if (fit) return good(`That picture is already night ${fit.n} in the guide.${fit.free.length ? ' Send its dots.' : ''}`);
      if (!next) { told = { ok: false, text: 'Not filed: every row of the table has a night already.' }; say.textContent = told.text; return true; }
      if (open) return card(m, `A new picture, ${utc(m)}. Night ${open.n} is still open, with ${many_(open.has.length)}. Is that night finished?`, [`Yes: end night ${open.n} and start night ${next.n}`, () => { endNight(open); nightly(m, from); }], ['No: leave this time out', null, `Night ${open.n} is still open. Go back to its picture for the other dots.`]);
      start(); return good(`Night ${next.n} is started. Now send its dots, one after another.`);
    }
    if (!fit) {
      if (!next) { told = { ok: false, text: 'Not filed: this dot is from a picture that is not in the table, and the table is full.' }; say.textContent = told.text; return true; }
      return open ? card(m, `The dot ${v}″ is from another picture (${utc(m)}) than night ${open.n}, which is still open with ${many_(open.has.length)}.`, [`End night ${open.n}, start night ${next.n} with this picture, and put the dot there`, () => { endNight(open); start(); nightly(m, from); }], out) : card(m, `The dot ${v}″ is from a picture that is no night yet (${utc(m)}).`, [`Start night ${next.n} with this picture, and put the dot there`, () => { start(); nightly(m, from); }], out);
    }
    const put = (i) => { fill(i, { value: v, words: true }, from, m); const q = nights(g)[fit.n - 1]; good(`Night ${fit.n}: ${label(i).replace(/^.*?: /, '')} is ${v}″.${q.free.length ? '' : ' That is all four: the night is finished.'}`); }, twin = fit.has.find((b) => Math.abs(parse(b.value) - parse(v)) < 0.35);
    const file = () => { const q = nights(g)[fit.n - 1]; if (q.free.length) { put(q.free[0]); return true; } const no_ = q.dots.find((b) => NONE.test(b.value.trim()));
      return no_ ? card(m, `Night ${q.n} was ended with ${many_(q.has.length)}. Add the dot ${v}″ to it?`, ['Yes, add it', () => put(no_)], out) : card(m, `Night ${q.n} has ${q.dots.length} dots already, and Jupiter has only four large moons. The dot ${v}″ is one more: perhaps one of them is a star.`, ...q.dots.map((b) => [`Replace ${b.value.trim()}″`, () => put(b)]), out); };
    return twin ? card(m, `Night ${fit.n} already has ${twin.value.trim()}″. Two moons this close are easily taken for one: zoom in until they are apart, and click right on the other one.`, ['It is the same dot: leave it out', null, 'Left out.'], ['It is another moon: keep both', file]) : file();
  }
  /** Above the table: which night is open, what is in it, and the button that ends it. Only the nights begun and the next one are shown. */
  function nightBar(g) {
    const Q = nights(g), open = openNight(Q), on = Q.filter((q) => q.on || q.has.length), last_ = on[on.length - 1], next = Q.find((q) => !q.on && !q.has.length), w = g.closest('.gridw'); let b = w.previousElementSibling; if (!b || !b.matches('.nightbar')) { b = el('div', { class: 'nightbar', role: 'status' }); w.before(b); $$('.fld', g).forEach((x) => x.addEventListener('change', () => { if (NONE.test(x.value.trim()) && x.dataset.get && x.value !== 'none') { set(x, 'none'); refresh(); save(); } })); }
    Q.forEach((q) => { q.r.hidden = !(q.on || q.has.length || q === next || q.r.contains(doc.activeElement) || q.n <= (last_ ? last_.n : 0)); q.r.classList.toggle('now', q === (open || null)); });
    const key = JSON.stringify([open && [open.n, open.t.value, open.has.map((x) => x.value)], on.map((q) => [q.n, q.has.length])]); if (b.dataset.now === key) return; b.dataset.now = key; const redo = () => { refresh(); save(); };
    const typing = (q) => btn(q === next ? 'Type a night by hand' : 'Type in this row', () => { q.r.hidden = false; unlock([q.t, ...q.dots]); const i = q.t.value.trim() ? q.free[0] || q.dots[0] : q.t; i.focus(); });
    if (open) b.replaceChildren(el('p', {}, el('b', {}, `Night ${open.n} is open`), `${open.t.value ? ` (${open.t.value})` : ''}: ${open.has.length ? open.has.map((x) => x.value.trim() + '″').join(', ') : 'no dots yet'}.`), el('p', {}, btn(`No more dots: end night ${open.n}`, () => { endNight(open); redo(); }), ' ', typing(open)));
    else b.replaceChildren(el('p', {}, el('b', {}, last_ ? `Night ${last_.n} is finished` : 'No night is open'), last_ ? `, with ${many_(last_.has.length)}. ` : '. ', next ? `Night ${next.n} starts when you press Send time.` : 'The table is full.'), el('p', {}, next ? typing(next) : '', ' ', ...(on.length ? [(() => { const z = el('select', { 'aria-label': 'Which night to change' }, el('option', { value: '' }, 'Change a night…'), ...on.map((q) => el('option', { value: q.n }, `Night ${q.n}: ${many_(q.has.length)}`))); z.onchange = () => { const q = Q[z.value - 1]; if (!q) return; q.dots.forEach((x) => { if (NONE.test(x.value.trim())) set(x, ''); }); redo(); unlock([q.t, ...q.dots]); (q.free[0] || nights(g)[q.n - 1].free[0] || q.dots[0]).focus(); }; return z; })()] : [])));
  }
  function picture(m) {
    const here = steps[cur].querySelector('.shot'), s = here || $$('.shot').find((x) => stepOf(x) <= M.f && !M.pic[x.dataset.shot]); if (!s) { const k = steps.findIndex((x, j) => j <= M.f && x.querySelector('.shot')); say.textContent = 'A picture arrived, but this part has no place for one.' + (k < 0 ? '' : ` Go to part ${k + 1} and send it again.`); return; }
    const old = !!M.pic[s.dataset.shot]; s.put(m.extra.image); say.textContent = old ? 'The new picture took the place of the earlier one.' : 'The picture arrived.';
  }
  const btn = (t, f, l) => { const b = el('button', { type: 'button', class: 'mini', 'aria-label': l }, t); b.onclick = f; return b; }, inPart = (k) => (k === cur || !(k >= 0) ? '' : ' in part ' + (k + 1));
  /** Everything one press sent. Nothing typed or sent before is replaced without a yes. */
  function receive(list, from) {
    const two = list.filter((m) => m.extra.sites && m.extra.sites[0] !== m.extra.sites[1]); if (two.length) { say.textContent = `${words(two[0])}: not taken. The two marks were made at different places (${two[0].extra.sites.join(' and ')}). Choose two marks of one place.`; list = list.filter((m) => !two.includes(m)); if (!list.length) return; }
    const pics = list.filter((m) => m.extra.image), nums = list.filter((m) => !m.extra.image), keyed = nums.length && nums.every((m) => m.extra.key); if (pics.length) picture(pics.pop()); if (!nums.length) return;
    if (keyed && nums.every((m) => openParts().some((k) => homes(m, k).some(same)))) { say.textContent = 'These numbers are already in the guide.'; return; }
    const mine_ = nums.filter((m) => nightly(m, from)); if (mine_.length) { nums.splice(0, nums.length, ...nums.filter((m) => !mine_.includes(m))); if (!nums.length) { news(); refresh(); save(); return; } }
    const out = nums.map((m) => place(m, from)), got = out.filter((o) => o.i && !o.here), odd = out.filter((o) => o.off), ask = out.filter((o) => o.w && !o.off), none = out.filter((o) => !o.i && !o.w && !o.here).map((o) => o.m), tell = [];
    if (got.length === 1) tell.push(`${words(got[0].m)} went into “${full(got[0].i)}”${inPart(got[0].k)}${got[0].mean ? `, which is now the average of ${got[0].mean} readings` : ''}. You can change it.`, ...gaps(got[0].i)); else if (got.length) tell.push(`${got.length} numbers arrived: ${got.map((o) => `“${label(o.i)}”${inPart(o.k)} is ${o.i.value}`).join('; ')}.`);
    for (const o of odd) { mismatch(o, from); tell.push(o.hard ? 'A reading was not accepted.' : 'This one may not belong in this part.'); }
    for (const o of out) if (o.here && out.length === 1) tell.push(`That reading is already in the guide${o.i ? ': ' + full(o.i) : ''}.`);
    if (ask.length) { question(ask, from); tell.push(ask.every((o) => o.w.every((x) => x.i.value.trim())) ? 'There is a number in that box already.' : 'Choose where it goes.'); }
    for (const m of none) if (m.extra.key || !free(m).length) tell.push(later(m) ? `${words(m)}: its box is in a later part. Send it again there.` : `${words(m)}: this part has no box for it.`); else { choose(m, from); tell.push('Arrived: ' + words(m) + '. Choose where it goes.'); }
    const w_ = got.length === 1 && about(got[0].i), bad_ = w_ && BAD[w_.k] ? ` But look at it: ${w_.t}` : '';
    told = told || { ok: !!(got.length || out.some((o) => o.here)) && !bad_, text: got.length === 1 ? `Sent: it is in “${full(got[0].i)}” in the guide${inPart(got[0].k)}.${bad_}` : (none.length && !items.children.length ? 'Not accepted: ' : '') + tell.join(' ') };
    say.textContent = tell.join(' '); news(); refresh(); save();
  }
  const free = (m) => (m.kind === 'time' && m.value > 1e6 ? [] : $$('.fld', steps[cur]).filter((i) => !i.readOnly && i.dataset.text == null && !i.dataset.slider && !i.dataset.calc && m.value !== null && L.convert(m.value, m.unit, i.dataset.unit)));
  /** A reading from the planetarium that no box asks for: the student chooses, and nothing is chosen ahead. */
  function choose(m, from) {
    const pickBox = el('select', { 'aria-label': 'Where to put ' + words(m) }, el('option', { value: '' }, 'Choose a box…'), ...free(m).map((i) => el('option', { value: i.dataset.f }, full(i) + (i.value ? ` (now ${i.value})` : '')))), li = el('li', {}, el('span', {}, words(m)));
    li.append(pickBox, btn('Put it there', () => { const i = F[pickBox.value]; if (!i) { say.textContent = 'Choose a box first.'; pickBox.focus(); return; } if (!fill(i, L.pick(m, (i.dataset.get || '')) || { value: m.value, unit: m.unit }, from, m)) { say.textContent = `That box wants ${i.dataset.unit}, and this is in ${m.unit}.`; return; } li.remove(); say.textContent = `Put into “${label(i)}”.`; refresh(); save(); i.focus(); }), btn('×', () => { li.remove(); paint(); }, 'Throw away ' + words(m)));
    items.append(li); while (items.children.length > 8) items.firstChild.remove();
  }
  const seen = new Map(), twice = (m, raw) => { const id = m.extra.id, k = id || JSON.stringify(raw), t = Date.now(), old = seen.has(k) && (id || t - seen.get(k) < 1500); seen.set(k, t); return old; };      // the same press, by two roads or pasted again
  const batch = [];
  function arrive(raw, from) {
    const m = L.clean(raw); if (!m || (m.lab && m.lab !== LAB)) return false;      // not a measurement, or for another guide
    if (twice(m, raw)) return false; known(m);
    if (!m.extra.key) { told = null; receive([m], from); receipt(raw, !!told && told.ok, told ? told.text : say.textContent); return true; }
    if (!batch.length) setTimeout(() => receive(batch.splice(0), from), 40); batch.push(m); return true;      // the numbers of one press come together
  }
  const nameOf = (raw) => (raw && raw.extra && raw.extra.key ? 'the graph page' : 'the planetarium');
  addEventListener('message', (e) => { if (!L.originOk(e.origin, location.origin)) return; const o_ = L.clean(e.data); if (o_ && o_.lab && o_.lab !== LAB) { const w = 'Not accepted: the planetarium was opened by another guide. Open it with the button of this guide, then send again.'; receipt(e.data, false, w); say.textContent = w; tray.hidden = false; news(); return; }
    if (arrive(e.data, nameOf(e.data)) && e.origin === location.origin && e.source) e.source.postMessage({ type: 'astro-ack', ask: !!items.querySelector('.ask') }, e.origin); });
  if (typeof BroadcastChannel === 'function') { const ch = new BroadcastChannel('astro-lab-v1'); ch.addEventListener('message', (e) => { if (arrive(e.data, nameOf(e.data))) ch.postMessage({ type: 'astro-ack', ask: !!items.querySelector('.ask') }); }); }
  pgo.onclick = () => { try { const l = L.decode(ptext.value), mine = l.filter((m) => !m.lab || m.lab === LAB); if (!mine.length) throw new Error('That was measured for another guide.'); ptext.value = ''; const fresh = mine.filter((m) => !twice(m, m)); if (fresh.length) receive(fresh.map(known), 'the clipboard'); else say.textContent = 'That measurement is already here.'; } catch (e) { say.textContent = e.message; } };
  ptext.addEventListener('input', () => { if (/^\s*ASTROLAB1\s*\S{20,}/.test(ptext.value)) pgo.click(); });

  doc.addEventListener('paste', (e) => { const t = e.clipboardData ? e.clipboardData.getData('text/plain') : ''; if (e.target === ptext || !/^\s*ASTROLAB1\s*\S{20,}/.test(t)) return; e.preventDefault(); e.stopImmediatePropagation(); ptext.value = t; tray.hidden = false; pgo.click(); news(); }, true);

  // the other window covers the right side of this one: move the guide into the part that still shows, until that window closes
  let watch = 0; function makeRoom(px, p) { if (px < 420 || px > innerWidth) return; doc.documentElement.style.setProperty('--room', px + 'px'); doc.body.classList.add('roomy'); clearInterval(watch); watch = setInterval(() => { if (p.closed) { clearInterval(watch); doc.body.classList.remove('roomy'); } }, 1000); }
  // one faint star in two rows, from before its two names were known to be one star
  $$('.grid').forEach((g) => {
    const l = $$('tbody tr', g).filter((r) => ones(r).length), star = (r) => { const b = ones(r).find((x) => how(x)); return b && !how(b).p ? starOf(r) : ''; }, no_ = (r) => rowText(r);
    l.forEach((r, j) => {
      const q = l[j + 1]; if (!q || !star(r) || !star(q)) return;
      const a = star(r), b = star(q), A = ones(r), B = ones(q); if (brief(a) === brief(b) || !/^Gaia DR3 \d+$/.test(brief(a) ? b : a) || A.some((x, k) => x.value.trim() !== '' && B[k].value.trim() !== '')) return;
      const p = el('p', { class: 'flag', role: 'status' }, `Rows ${no_(r)} and ${no_(q)} look like one star, whose name changed while you measured it: neither has a reading that the other has too. `), full_ = brief(a) ? b : a;
      p.append(btn('Make them one row', () => {
        A.forEach((x, k) => { const y = B[k], h = M.how[y.dataset.f]; if (y.value.trim() === '') return; set(x, y.value, M.src[y.dataset.f]); if (h) M.how[x.dataset.f] = h; set(y, ''); });
        $$('.fld[data-name]', q).forEach((x) => set(x, '')); $$('.fld[data-name]', r).forEach((x) => set(x, full_, 'the planetarium'));
        A.forEach((x) => { const h = how(x); if (h) M.how[x.dataset.f] = JSON.stringify({ ...h, o: full_, l: h.l.split(brief(a) ? a : b).join(full_) }); }); p.remove(); refresh(); save();
      }), ' ', btn('They are two stars', () => p.remove())); g.closest('.gridw').after(p);
    });
  });
  // links to the graph page and the planetarium open beside the guide, and say which guide and part sent them
  $$('a.beside').forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; const u = a.href.replace(/#.*/, '').replace(/[?&]\w+=%7B(\w+)%7D|[?&]\w+=\{(\w+)\}/g, (s, p, q) => { const b = F[p || q], d_ = b && b.dataset.text != null && when(b.value); if (d_ && d_.abs) return s.replace(/=.*/, '=' + new Date((d_.s + (d_.day ? 18000 : 0)) * 1000).toISOString().slice(0, 16) + 'Z'); const v = b ? Math.abs(parse(b.value)) : NaN; return Number.isFinite(v) && !wrong.has(b) ? s.replace(/=.*/, '=' + v) : s[0] === '?' ? '?' : ''; }) + `#lab=${encodeURIComponent(LAB)}&step=${encodeURIComponent(steps[cur].id)}&part=${cur + 1}${steps[cur].dataset.at ? '&at=' + steps[cur].dataset.at : ''}` + (PRACTICE ? '&practice=1' : ''), W = screen.availWidth, w = Math.max(620, Math.round(W * 0.55)), wide = W >= 1000;
    const p = window.open(u, /planetarium/.test(u) ? 'astro-planetarium' : 'astro-graph-' + LAB, wide ? `popup,left=${(screen.availLeft || 0) + W - w},top=${screen.availTop || 0},width=${w},height=${screen.availHeight}` : ''); if (p) { e.preventDefault(); p.focus(); if (wide) makeRoom((screen.availLeft || 0) + W - w - screenX, p); }
  }));

  // ------------------------------------------------------------------ parts
  const PART = { ideas: 'Today’s ideas', project: 'Project time' }, title = (k) => steps[k].dataset.title, chips = [], bar = el('div', { class: 'st-groups' }); let group;
  steps.forEach((s, k) => { if (!k || s.dataset.part !== steps[k - 1].dataset.part) { group = el('ol', { class: 'st-list' }); bar.append(el('div', {}, main.querySelector('[data-part="ideas"]') ? el('span', { class: 'st-g' }, PART[s.dataset.part]) : null, group)); } const b = el('button', { type: 'button', class: 'st-dot' }, String(k + 1)); b.onclick = () => go(k); chips.push(b); group.append(el('li', {}, b)); });
  const where = el('p', { class: 'st-where' }), nav = el('nav', { class: 'st-nav', 'aria-label': 'Parts of this guide' }, where, bar), again = el('button', { type: 'button', class: 'mini' }, 'Start over');
  again.onclick = () => { if (confirm(PRACTICE ? 'Start the practice again? Your own work is not touched.' : 'Erase everything you typed in this guide, on this computer? Save your PDF first if you need it.')) { try { for (const k of Object.keys(localStorage)) if (k === KEY || k.startsWith(`astro-graph:${PRACTICE ? 'practice:' : ''}${LAB}:`) || k.startsWith(`astro-ix:${LAB}:${PRACTICE ? 'practice:' : ''}`) && (PRACTICE || !k.startsWith(`astro-ix:${LAB}:practice:`))) localStorage.removeItem(k); } catch (e) { /* nothing kept */ } location.reload(); } };
  if (fnv('guide|' + (new URLSearchParams(location.search).get('preview') || '')) === '61da4f23') { const u = el('button', { type: 'button', class: 'mini' }, 'Unlock all parts'); u.onclick = () => { open_ = true; u.disabled = true; $$('.rc').forEach((p) => p.solve('teacher')); paint(); }; nav.append(el('p', { class: 'st-teacher' }, el('b', {}, 'Teacher view. '), u, ' Opens every part and shows the right choices, on this screen only.')); }
  main.querySelector('header').after(nav, tray);
  const other = () => { const u = new URL(location.href); if (PRACTICE) u.searchParams.delete('practice'); else u.searchParams.set('practice', '1'); u.hash = ''; return u.toString(); };
  if (PRACTICE) { doc.body.classList.add('practice'); nav.after(el('p', { class: 'prac', role: 'note' }, el('b', {}, 'Practice: not your data. '), PSET.about + ' Your own work is kept apart and is not touched. ', el('a', { href: other() }, 'Back to my own work'))); }
  const skipped = (s) => M.c.has('skip:' + s.id);
  steps.forEach((s, k) => { if (s.dataset.skip == null || k === last) return; const t = el('span', {}), b = btn('', () => { if (skipped(s)) M.c.delete('skip:' + s.id); else M.c.add('skip:' + s.id); p.paint(); save(); refresh(); }), p = el('p', { class: 'skip' }, t, ' ', b); p.paint = () => { t.textContent = skipped(s) ? 'You are going on without this part. Your hand-in sheet says so.' : s.dataset.skip; b.textContent = skipped(s) ? 'We did it after all' : 'Go on without this part'; }; p.paint(); s.skipPaint = p.paint; s.append(p); if (PSET && !PRACTICE) p.append(' or ', el('a', { class: 'mini', href: other() }, 'Practice with made-up numbers')); });
  const gone = (i) => !!i.far || (i.dataset.text != null ? !i.value.trim() : !Number.isFinite(parse(i.value)));      // empty, not a number, or a number that cannot be (far outside min= and max=)
  const need = (k, all_) => {
    const s = steps[k]; if (skipped(s) && !all_) return { text: '', all: [] }; if (s.dataset.optional != null) return { text: '', all: [] }; const in_ = (x) => !x.closest('details.adv') && x.dataset.opt == null, c = $$('.rc:not(.rc-done)', s).filter(in_); let b = $$('.flds .fld:not([readonly]), .wr .fld', s).filter((i) => in_(i) && gone(i));
    $$('.grid', s).filter(in_).forEach((g) => { const late = g.dataset.night && nights(g), rows = $$('tbody tr', g).map((r, j) => $$('.fld:not([readonly])', r).filter((i) => (in_(i) || late && late[j].dots.includes(i)) && gone(i))), full = rows.filter((r) => !r.length).length, hand = +g.dataset.hand < rows.length && $$('.fld[data-calc]:not([data-page])', g).length ? Math.min(+g.dataset.hand, +g.dataset.need) : 0; b = b.concat(rows.slice(0, hand).flat()); if (full < +g.dataset.need) b = b.concat(rows.filter((r) => r.length).slice(0, g.dataset.need - full).flat().filter((i) => !b.includes(i))); if (g.dataset.with) b = b.concat(g.dataset.with.split(',').flatMap((k) => rows[k - 1]).filter((i) => !b.includes(i))); });
    // a curve that was never moved is not a fit, and neither is one that does not follow the points: every slider moved, and the curve near them
    const off = []; $$('.plot', s).filter((f) => in_(f) && ((o) => o.fit || o.fold)(JSON.parse(f.dataset.plot)) && hasPoints(f)).forEach((f) => { const q = $$('.fld[data-slider]', f), z = q.filter((x) => M.v[x.dataset.f] == null); if (z.length) b.push(...z); else if (q.length && f.loose) off.push(q[0]); }); b.push(...off);
    const over = $$('.cost', s).some((p) => p.over) && $$('.fld[data-cost]', s).find((i) => i.value.trim()); if (over && !b.includes(over)) b.push(over);
    const still = b.filter((i) => i.dataset.slider), odd = b.filter((i) => !i.dataset.slider && i !== over && i.value.trim()), e = b.length - odd.length - still.length - (over ? 1 : 0), n = [c.length && `answer ${c.length === 1 ? 'the quick check' : c.length + ' quick checks'}`, e && `fill in ${e === 1 ? 'one box' : e + ' boxes'}`, still.length && (still.every((x) => x.closest('.plot').twice) ? 'look at the folded graph: it shows the same rise and fall twice, so your period holds two cycles. Move the period slider until there is only one' : still.every((x) => JSON.parse(x.closest('.plot').dataset.plot).fold) ? 'move the period slider until the cycles fall on one curve' : off.length === still.length ? 'move the sliders until the curve follows your points' : `move the slider${still.length > 1 ? 's' : ''} ${still.map((x) => `“${label(x)}”`).join(', ')} until the curve follows your points`), over && 'bring the cost down', odd.length && (odd[0].dataset.text != null ? `write an answer in “${label(odd[0])}”` : Number.isFinite(parse(odd[0].value)) ? `look again at “${label(odd[0])}”: that number cannot be right` : `type only a number in “${label(odd[0])}”`)].filter(Boolean); return { text: n.length ? 'To open the next part: ' + n.join(', and ') + '.' : '', first: c[0] || b[0], all: [...c, ...b] };
  };
  const feet = steps.map((s, k) => {
    const left = el('p', { class: 'st-left', id: 'left-' + k, 'aria-live': 'polite' }), back = el('button', { type: 'button', class: 'st-btn' }, '‹ Back'), next = k < last ? el('button', { type: 'button', class: 'st-btn st-go', 'aria-describedby': 'left-' + k }, k === last - 1 ? 'Continue to the hand-in sheet ›' : 'Continue ›') : null; back.hidden = !k; back.onclick = () => go(k - 1);
    if (next) next.onclick = () => { const n = need(k); if (n.text && !open_) { const f = n.all.sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1))[0]; f.scrollIntoView({ block: 'center' }); (f.matches('.fld') ? f : f.querySelector('.rc-opt:not(:disabled)')).focus({ preventScroll: true }); left.classList.remove('st-flash'); void left.offsetWidth; left.classList.add('st-flash'); return; } if (k + 1 > M.f && !open_) M.f = k + 1; save(); go(k + 1); };
    s.append(el('div', { class: 'st-foot' }, back, left, next)); s.tabIndex = -1; s.setAttribute('role', 'group'); return { left, next };
  });
  const back = () => { const k = steps.slice(0, cur + 1).findLastIndex((s) => s.querySelector('a.go.beside')); return k < 0 ? '' : `If the other window hides behind this one, press its button again${k === cur ? '' : ' (in part ' + (k + 1) + ')'}: your marks are still there.`; };
  function paint() {
    where.replaceChildren(el('b', {}, `Part ${cur + 1} of ${S}`), ` · ${title(cur)} · about ${steps[cur].dataset.min} min`);
    chips.forEach((b, k) => { const ok = open_ || k <= M.f; b.disabled = !ok; b.title = title(k); b.classList.toggle('cur', k === cur); b.classList.toggle('done', k !== cur && k < M.f && !skipped(steps[k]) && !need(k).text && !reds(steps[k]).length); b.setAttribute('aria-label', `Part ${k + 1}: ${title(k)}${k === cur ? ' (this part)' : ok ? '' : ' (not open yet)'}`); k === cur ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    const f = feet[cur], n = need(cur); if (f.next) { f.next.classList.toggle('st-blocked', !!n.text && !open_); f.next.setAttribute('aria-disabled', !!n.text && !open_); const bad = reds(steps[cur]); f.left.textContent = (n.text ? n.text + ' ' : '') + (bad.length ? `${bad.length === 1 ? 'One number does' : bad.length + ' numbers do'} not fit yet: ${bad.slice(0, 3).map(label).join('; ')}${bad.length > 3 ? ' …' : ''}. Look again before you go on. Left as ${bad.length === 1 ? 'it is, it' : 'they are, they'} will be marked on your hand-in sheet.` : n.text ? '' : skipped(steps[cur]) ? 'You can go on.' : steps[cur].dataset.optional != null ? 'This part is optional: you can go on.' : ((l) => (l.length ? `You can go on, but you have not moved ${l.map((x) => `“${label(x)}”`).join(', ')} yet.` : 'Done: you can go on.'))($$('.plot', steps[cur]).filter(hasPoints).flatMap((p) => $$('.fld[data-slider]', p)).filter((x) => M.v[x.dataset.f] == null))); f.left.classList.toggle('ok', !n.text && !bad.length); f.left.classList.toggle('warn', !!bad.length); }
    tray.hidden = !items.children.length && !(steps[cur].querySelector('[data-get]') || (steps[cur].querySelector('.shot') && steps[cur].querySelector('a.beside'))); if (!say.textContent) say.textContent = 'Numbers you send land in the shaded boxes. ' + back(); dispatchEvent(new Event('labguide'));
  }
  function go(k, quiet) { if (!open_ && k > M.f) return; if (k !== cur) { items.querySelectorAll('li:not(.ask), li.hard, li.odd').forEach((x) => { if (x.of && x.matches('.odd:not(.hard)')) settled(x.of, false, 'Left out: you went on to another part.'); x.remove(); }); if (!items.children.length) tray.classList.remove('news'); } cur = k; steps.forEach((s, i) => s.classList.toggle('cur', i === k)); doc.body.classList.toggle('sg-first', !k); steps[k].setAttribute('aria-label', `Part ${k + 1} of ${S}: ${title(k)}`); say.textContent = ''; refresh(); if (!quiet) save(); if (!quiet) { nav.scrollIntoView({ block: 'start' }); steps[k].focus({ preventScroll: true }); } }

  // ------------------------------------------------------------------ files, and the hand-in sheet
  const file = (name, text) => { const a = el('a', { download: name, href: URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })) }); doc.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const asTyped = (i) => { const v = i.value.trim(); return /^\d{5,}$/.test(v) && i.dataset.unit !== 'JD' && i.dataset.text == null ? Number(v).toLocaleString('en-US') : v; }, forFile = (i) => { const v = i.value.trim(), n = parse(v); return Number.isFinite(n) && !v.includes(':') && (i.dataset.text == null || /^[+−-]?[\d.,]+$/.test(v)) ? n : v; };
  const gridRows = (g, plain) => [$$('thead th', g).map((h) => { const s = h.querySelector('small:not(.keepf)'); return s ? h.childNodes[0].textContent + ' (' + s.textContent + ')' : h.textContent; }), ...$$('tbody tr', g).map((r) => Object.assign([r.dataset.row, ...$$('.fld', r).map((i) => (plain ? asTyped(i) : forFile(i)))], { skip: $$('.fld:not([readonly])', r).every(blankish) }))];
  $$('.csv').forEach((b) => { b.onclick = () => file(`${LAB}-${b.dataset.g}.csv`, csv(gridRows(doc.getElementById('g-' + b.dataset.g)))); });
  // what the student did, part by part and in the order of the page
  const flag = (i) => (wrong.has(i) ? ' ◄ ' + BAD[wrong.get(i)] : ''), lost = (g) => $$('.fld', g).filter((i) => wrong.has(i)), date = () => F.whodate.value.trim(), people = () => F.whonames.value.trim();
  const everything = () => steps.map((s, k) => ({ k, list: $$('.flds, .sl .fld, .grid, .shot, .wr .fld, .plot', s).flatMap((n) => (n.matches('.plot') ? (hasPoints(n) ? [{ plot: n }] : []) : n.matches('.grid') ? ($$('.fld:not([readonly])', n).some((i) => !blankish(i)) ? [{ g: n }] : []) : n.matches('.flds') ? ((one, t) => (one.length && (!n.closest('details.adv') || one.some((i) => !i.readOnly)) ? [{ one, t }] : []))($$('.fld', n).filter((i) => i.value), n.dataset.title) : n.matches('.shot') ? (M.pic[n.dataset.shot] ? [{ pic: M.pic[n.dataset.shot] }] : []) : n.dataset.slider ? (M.v[n.dataset.f] ? [{ one: [n] }] : []) : n.value.trim() ? [{ wr: n }] : [])) })).filter((e) => e.list.length);
  const hasPoints = (f) => { const o = JSON.parse(f.dataset.plot), n = (q) => column(...q.split('.')); return o.y.some((y) => { const a = n(y[2] || o.x[0]), b = n(y[0]); return a.filter((v, i) => Number.isFinite(v) && Number.isFinite(b[i])).length > 1; }); };
  const plotImage = (f) => { const c = el('canvas'); draw(f, c); return el('div', { class: 'keep' }, el('p', { class: 'sq' }, f.dataset.title), el('img', { src: c.toDataURL('image/png'), alt: f.dataset.title, class: 'gr' })); };
  const plotSheet = (f) => { const d = plotImage(f), q = f.querySelector('.ssq'), l = JSON.parse(f.dataset.plot).fit ? $$('.fld[data-slider]', f).filter((x) => M.v[x.dataset.f] == null) : [], w = [q && /does not follow/.test(q.textContent) ? 'The curve does not follow the points.' : '', l.length ? `Never moved: ${l.map(label).join(', ')}.` : ''].filter(Boolean).join(' '); if (w) d.append(el('p', { class: 'flag' }, '◄ ' + w)); return d; };
  const view = el('div', { class: 'sheet' }), done = el('span', { role: 'status' }), warn = (g) => lost(g).map((i) => `${label(i)}: ${i.value}${flag(i)}`);
  const notDone = () => steps.filter(skipped).map((s) => (begun(s) ? 'Only partly done: ' : 'Not done: ') + s.dataset.title);
  const asText = () => [...(PRACTICE ? ['PRACTICE: not your data'] : []), doc.querySelector('h1').textContent, `Names: ${people()}`, `Date: ${date()}`, ...notDone()].join('\n') + '\n' + everything().map((e) => `\n${title(e.k)}\n` + e.list.map((x) => (x.one ? x.one.map((i) => `  ${label(i)}: ${i.value} ${i.dataset.unit || ''}`.trimEnd() + flag(i)).join('\n') : x.g ? ['  ' + tableName($$('.fld', x.g)[0]), ...gridRows(x.g, true).map((r) => '  ' + r.join(' | ')), ...warn(x.g).map((t) => '  ' + t)].join('\n') : x.wr ? `  ${label(x.wr)}\n  ${x.wr.value}` : x.plot ? '  (graph: ' + x.plot.dataset.title + ')' : '  (picture)')).join('\n')).join('\n') + '\n';
  const asRows = () => [...(PRACTICE ? [['PRACTICE: not your data']] : []), ['Names', people()], ['Date', date()], ...notDone().map((t) => [t]), [], ...everything().flatMap((e) => [[title(e.k)], ...e.list.flatMap((x) => (x.one ? x.one.map((i) => [label(i), i.value, i.dataset.unit || '', flag(i).trim()]) : x.g ? [[tableName($$('.fld', x.g)[0])], ...gridRows(x.g), ...warn(x.g).map((t) => [t])] : x.wr ? [[label(x.wr), x.wr.value]] : [])), []])];
  sheetBox.append(view, el('p', { class: 'sheetbar' }, btn('Print, or save as PDF', () => print()), btn('Download all numbers as CSV', () => file(LAB + '.csv', csv(asRows()))), btn('Copy as text', async () => { try { await navigator.clipboard.writeText(asText()); } catch (x) { const t = el('textarea'); t.value = asText(); doc.body.append(t); t.select(); doc.execCommand('copy'); t.remove(); } done.textContent = 'Copied.'; }), main.dataset.spreadsheet ? el('a', { href: main.dataset.spreadsheet, target: '_blank', rel: 'noopener' }, 'The spreadsheet for this activity ↗') : null, again, done));
  addEventListener('beforeprint', () => sheet(true));
  function sheet(now) {
    if (cur !== last && !now && view.children.length) return;      // it is written when it is looked at or printed
    const red = (t) => el('span', { class: 'flag' }, t), bad = [...wrong].filter(([i]) => i.value.trim());
    const show1 = (x) => (x.one ? el('table', { class: 'rec' }, x.t ? el('caption', {}, x.t) : null, el('tbody', {}, ...x.one.map((i) => el('tr', {}, el('th', { scope: 'row' }, label(i)), el('td', {}, asTyped(i) + (i.dataset.unit && !/[°′″:]/.test(i.value) ? ' ' + i.dataset.unit : ''), red(flag(i)))))))
      : x.g ? ((r) => el('div', { class: r.filter((q) => !q.skip).length > 14 ? 'long' : 'keep' }, el('p', { class: 'sq' }, tableName($$('.fld', x.g)[0])), el('table', { class: `rec${r[0].length > 7 ? ' c8' : r[0].length > 5 ? ' c6' : ''}` }, el('thead', {}, el('tr', {}, ...r[0].map((c) => el('th', { scope: 'col' }, c)))), el('tbody', {}, ...r.slice(1).filter((q) => q.slice(1).some((v) => v !== '') && !q.skip).map((q) => el('tr', {}, ...q.map((c) => el('td', {}, typeof c === 'number' ? show(c, 6) : c)))))), ...warn(x.g).map((t) => el('p', { class: 'flag' }, t))))(gridRows(x.g, true))
        : x.plot ? plotSheet(x.plot) : x.pic ? el('img', { src: x.pic, alt: 'Your picture' }) : el('div', { class: 'keep' }, el('p', { class: 'sq' }, label(x.wr)), el('p', { class: 'sa' }, x.wr.value)));
    view.replaceChildren(PRACTICE ? el('p', { class: 'prac' }, el('b', {}, 'PRACTICE: not your data. '), PSET.about) : '', el('h3', {}, doc.querySelector('h1').textContent), el('p', { class: 'names' }, el('b', {}, 'Names: '), people() || '____________________________', '   ', el('b', {}, 'Date: '), date() || '______________'), ...$$('.safety', main).slice(0, 1).map((n) => n.cloneNode(true)), ...(bad.length ? [el('p', { class: 'flag' }, `${bad.length === 1 ? 'One number does' : bad.length + ' numbers do'} not fit the numbers before ${bad.length === 1 ? 'it' : 'them'} (marked ◄).`)] : []),
      ...notDone().map((t) => el('p', { class: 'u' }, t)),
      ...everything().flatMap((e) => { const l = e.list.map(show1); return [el('div', { class: 'keep' }, el('h4', {}, title(e.k)), l[0]), ...l.slice(1)]; }));
  }
  doc.body.classList.add('sg-on'); go(cur, true);
  window.labGuide = { go, arrive, need, label, steps, receipts, get cur() { return cur; }, M };
})();
