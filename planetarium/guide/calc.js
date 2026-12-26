// calc.js: the calculator on the Bridges and the book's chapters (Seth, 2026-12-21): a round button at the bottom right,
// a small panel with two modes. Calculate: type an expression, words such as "million" welcome. Convert: type "0.7 au",
// pick km; the line under the answer says which factor was used.
//
// One file, no imports, no outside requests, nothing saved but the last few lines (sessionStorage, this browser session).
// - A page of this site loads it with <script defer src="calc.js" data-mount>, which puts the button on the page.
// - The graded question packages (intro-astronomy questions/build.py) put this same file and calc.css in their bundle and
//   call globalThis.phys115Calc.mount() themselves, in place of the Physics 1 calculator.
// - The activity guides and the planetarium (astro-labs, planetarium/) carry a copy of this file and calc.css, made by
//   planetarium/tools/guide/build.py: change them here, then build there. They ask for six figures (data-figs, mount({ figs })).
// - Node: require('./calc.js') gives the arithmetic and the conversions (tests/calc.test.js).
// The expressions are read by the small parser below. Nothing typed is ever run as code.
(function () {
  'use strict';

  // ------------------------------------------------------------------ the parser
  const WORDS = { thousand: 1e3, million: 1e6, millions: 1e6, billion: 1e9, billions: 1e9, trillion: 1e12, trillions: 1e12 };
  const rad = Math.PI / 180;
  const FN = {      // angles in degrees
    sqrt: Math.sqrt, cbrt: Math.cbrt,
    sin: (x) => Math.sin(x * rad), cos: (x) => Math.cos(x * rad), tan: (x) => Math.tan(x * rad),
    asin: (x) => Math.asin(x) / rad, acos: (x) => Math.acos(x) / rad, atan: (x) => Math.atan(x) / rad,
  };
  const oops = (m) => { const e = new Error(m); e.plain = true; return e; };

  // Readings as the planetarium writes them (2026-12-22): an angle 40° 27′ 05″ (or 27′ 18″, 5.3″) is taken in degrees, a clock time
  // 15:11:20 (or 42 h 28 m 40 s) in hours, a date 2035-09-15 (with 14:30 after it, or without) in days. k: see work() below.
  const NUM = '(\\d+(?:\\.\\d*)?|\\.\\d+)', MIN = "\\s*(?:′|’|'(?!')|arcminutes?|arcmins?)", SEC = "\\s*(?:″|”|\"|''|arcseconds?|arcsecs?)";
  const ANGLE = new RegExp(`${NUM}\\s*(?:°|degrees?|degs?)\\s*(?:${NUM}${MIN})(?:\\s*${NUM}${SEC})?|${NUM}${MIN}(?:\\s*${NUM}${SEC})?|${NUM}${SEC}|${NUM}\\s*°`, 'g');
  const DATE = /(\d{4})-(\d\d?)-(\d\d?)(?:[\s,t]+(\d\d?):(\d\d)(?::(\d\d(?:\.\d+)?))?)?/g, CLOCK = /(\d+):(\d\d)(?::(\d\d(?:\.\d+)?))?/g, HMS = /(?:(\d+)\s*d(?:ays?)?\s*)?\b(\d+)\s*h(?:ours?|rs?)?\s*(\d+(?:\.\d+)?)\s*m(?:in|inutes?)?\b(?:\s*(\d+(?:\.\d+)?)\s*s(?:ec|econds?)?\b)?/g;
  const SAME = { a: 1, t: 1, d: 0 };
  function readings(s, k) {
    const seen = {}, put = (what, v) => { seen[what] = true; return ` (${v.toFixed(12)}) `; };
    s = s.replace(DATE, (m, y, mo, d, h, mi, se) => {
      const t = Date.UTC(+y, mo - 1, +d), D = new Date(t); if (D.getUTCMonth() !== mo - 1 || D.getUTCDate() !== +d) throw oops(`There is no date ${m.trim()}. Write a date as year-month-day: 2027-02-14.`);
      return put('d', t / 86400000 + 40000 + ((+h || 0) + (+mi || 0) / 60 + (+se || 0) / 3600) / 24 + k.d);
    });
    s = s.replace(HMS, (m, dd, h, mi, se) => put('t', ((+dd || 0) * 24 + +h + mi / 60 + (+se || 0) / 3600) * k.t)).replace(CLOCK, (m, h, mi, se) => put('t', (+h + mi / 60 + (+se || 0) / 3600) * k.t));
    s = s.replace(ANGLE, (m, d, m1, s1, m2, s2, s3, d4) => put(d4 ? 'deg' : 'a', ((+(d || d4) || 0) + (+(m1 || m2) || 0) / 60 + (+(s1 || s2 || s3) || 0) / 3600) * k.a));
    return [s, seen];
  }

  /** The text cut into pieces: { n: number } | { w: word } | { o: sign } */
  function pieces(text, k = SAME) {
    const s = readings(String(text).toLowerCase().replace(/(\d) *utc(?! *[+\u2212-]? *\d)/g, '$1'), k)[0].replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00d7\u22c5\u00b7]/g, '*').replace(/\u00f7/g, '/').replace(/\u221a/g, ' sqrt ')
      .replace(/\u221b/g, ' cbrt ').replace(/\u03c0/g, ' pi ').replace(/\u00b2/g, '^2').replace(/\u00b3/g, '^3').replace(/\*\*/g, '^').replace(/[\u00a0\u2009\u202f]/g, ' ')
      .replace(/(\d|\))\s*\u00b0/g, '$1 ');      // cos 84° is cos 84: angles are in degrees anyway
    const out = [];
    let i = 0;
    while (i < s.length) {
      const rest = s.slice(i);
      let m;
      if ((m = /^\s+/.exec(rest))) { i += m[0].length; continue; }
      if ((m = /^(\d[\d,]*\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(rest))) {
        const whole = m[1].split('.')[0];
        if (whole.includes(',') && !/^\d{1,3}(,\d{3})+$/.test(whole)) throw oops('Commas go between groups of three digits: 384,000. For a decimal, use a point: 0.7.');
        out.push({ n: Number(m[0].replace(/,/g, '')) }); i += m[0].length; continue;
      }
      if ((m = /^[a-z]+/.exec(rest))) { out.push({ w: m[0] }); i += m[0].length; continue; }
      if ('+-*/^()'.includes(s[i])) { out.push({ o: s[i] }); i++; continue; }
      throw oops(`I cannot read “${s[i]}”.`);
    }
    return out;
  }

  /** The value of an expression. ans: the last answer. Throws an Error with a plain message. */
  function evaluate(text, ans, k) {
    const T = pieces(text, k);
    let i = 0, depth = 0;
    if (!T.length) throw oops('Type something to work out.');
    const is = (o) => i < T.length && T[i].o === o;
    function sum() {
      let v = product();
      while (is('+') || is('-')) { const o = T[i++].o, b = product(); v = o === '+' ? v + b : v - b; }
      return v;
    }
    function product() {
      let v = signed();
      for (;;) {
        if (is('*')) { i++; v *= signed(); } else if (is('/')) {
          i++; const b = signed();
          if (b === 0) throw oops('That divides by zero.');
          v /= b;
        } else if (i < T.length && (is('(') || (T[i].w && !(T[i].w in WORDS) && T[i].w !== 'x'))) v *= power();      // 2(3 + 4), 2 pi
        else if (i < T.length && T[i].w === 'x') { i++; v *= signed(); }                                            // 2 x 3
        else return v;
      }
    }
    function signed() {
      if (is('-')) { i++; return -signed(); }
      if (is('+')) { i++; return signed(); }
      return power();
    }
    function power() {      // -3^2 is -9, and 2^3^2 is 2^9, as in a textbook
      const b = atom();
      if (!is('^')) return b;
      i++;
      const v = Math.pow(b, signed());
      return v;
    }
    function atom() {
      let v = bare();
      while (i < T.length && T[i].w in WORDS) v *= WORDS[T[i++].w];
      return v;
    }
    function bare() {
      if (++depth > 400) throw oops('That is too long.');
      const t = T[i++];
      if (!t) throw oops('It stops too early: something is missing at the end.');
      if (t.n !== undefined) {
        if (i < T.length && T[i].n !== undefined) throw oops('Two numbers in a row: put a sign between them.');
        return t.n;
      }
      if (t.o === '(') {
        const v = sum();
        if (is(')')) i++; else if (i < T.length) throw oops('I cannot read that: check the parentheses.');      // a last ) may be left out
        return v;
      }
      if (t.w === 'pi') return Math.PI;
      if (t.w === 'ans') { if (typeof ans !== 'number') throw oops('There is no last answer yet.'); return ans; }
      if (t.w && Object.prototype.hasOwnProperty.call(FN, t.w)) return FN[t.w](is('(') ? bare() : power());
      if (/^(log|ln|lg)/.test(t.w || '')) throw oops('No logs needed in this course: the activity’s guide has a slider or a table for that step.');
      if (t.w) throw oops(`I do not know “${t.w}”. For units, use Convert.`);
      throw oops(t.o === ')' ? 'There is a ) with no ( before it.' : `A number is missing next to “${{ '*': '×', '/': '÷', '-': '−' }[t.o] || t.o}”.`);
    }
    const v = sum();
    if (i < T.length) throw oops(T[i].o === ')' ? 'There is a ) with no ( before it.' : 'I cannot read that: a sign is missing.');
    if (Number.isNaN(v)) throw oops('That has no answer (the square root of a negative number, for example).');
    if (!Number.isFinite(v)) throw oops('That is too large to work out.');
    return v;
  }

  /** The value, and what it is when readings were typed: 'angle' (degrees), 'time' (hours), 'days', or ''. An answer is an angle when it
   *  doubles as every angle in the line is doubled (a difference, a half, a mean; not a ratio of two), and so on. */
  function work(text, ans) {
    const seen = readings(String(text).toLowerCase(), SAME)[1], SAME_ = seen.d && seen.t ? { a: 1, t: 1 / 24, d: 0 } : SAME, v = evaluate(text, ans, SAME_), close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), at = (k) => { try { return evaluate(text, ans, { ...SAME_, ...k }); } catch (e) { return NaN; } };
    const kinds = Object.keys(seen).filter((x) => x !== 'deg'); let kind = '';      // (a bare 84° is a plain number: cos 84° answers as it always did)
    if (seen.d && !seen.a && close(at({ d: 1000 }), v + 1000)) kind = 'date'; else if (seen.d && seen.t && close(at({ d: 1000 }), v)) kind = 'days';
    else if (kinds.length === 1 && v !== 0) {
      if (seen.a && close(at({ a: 2 }), 2 * v) && Math.abs(v) <= 360) kind = 'angle';
      else if (seen.t && close(at({ t: 2 }), 2 * v)) kind = 'time';
      else if (seen.d && close(at({ d: 1000 }), v)) kind = 'days';
    }
    return { v, kind, read: kinds.length > 0 };
  }
  /** 40.4514 -> 40° 27′ 05″ ; hours -> 5 h 29 min 29 s */
  function sexa(x, u, digits) {
    const p = 10 ** (digits || 0), a = Math.round(Math.abs(x) * 3600 * p), s = a % (60 * p), m = Math.floor(a / (60 * p)) % 60, d = Math.floor(a / (3600 * p));
    return (x < 0 && a ? '\u2212' : '') + `${d}${u[0]}${String(m).padStart(2, '0')}${u[1]}${(s / p).toFixed(digits || 0).padStart(digits ? 3 + digits : 2, '0')}${u[2]}`;
  }
  const dms = (x) => sexa(x, ['° ', '′ ', '″'], Math.abs(x) < 1 ? 1 : 0);
  const hms = (x) => (Math.abs(x) < 1 / 60 ? `${+(x * 3600).toFixed(1)} s` : sexa(x, [' h ', ' min ', ' s'], 0).replace(/^(\u2212?)0 h /, '$1'));

  // ------------------------------------------------------------------ showing a number
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const minus = (s) => s.replace('-', '−');
  const near = (a, b) => Math.abs(a - b) <= 1e-12 * Math.abs(b);
  /** Up to 4 significant figures (all of them when the number has 5 or fewer, such as 365.25); "million", "billion", "trillion" from a million up. */
  function rounded(x, figs = 4) {
    if (x === 0) return 0;
    if (Math.abs(x) >= 1 && Math.abs(x) < 1e6 && near(Math.round(x), x)) return Math.round(x);
    const five = Number(x.toPrecision(5));
    return near(five, x) ? five : Number(x.toPrecision(figs || 4));
  }
  function say(x, figs) {
    const r = rounded(x, figs), a = Math.abs(r);
    const plain = (y) => minus(y.toLocaleString('en-US', { maximumFractionDigits: 12, useGrouping: true }));
    const scaled = (d, w) => plain(Number((r / d).toPrecision(8))) + ' ' + w;
    if (a === 0) return '0';
    if (a >= 1e18 || a < 1e-9) {
      const [m, e] = r.toExponential().split('e');
      return minus(m) + ' × 10' + String(Number(e)).split('').map((c) => SUP[c]).join('');
    }
    if (a >= 1e12) return scaled(1e12, 'trillion');
    if (a >= 1e9) return scaled(1e9, 'billion');
    if (a >= 1e6) return scaled(1e6, 'million');
    if (a >= 1e-6) return plain(r);
    return scaled(1e-9, 'billionths');
  }
  const eq = (x, figs) => (near(rounded(x, figs), x) || x === 0 ? '= ' : '≈ ') + say(x, figs);
  /** The answer line of Calculate: six figures where readings (degrees, clock times, dates) were typed. */
  function answer(w, figs) {
    const n = Math.max(figs || 4, w.read ? 6 : 4), t = eq(w.v, n);
    if (w.kind === 'date') return `= ${new Date(Math.round((w.v - 40000) * 86400) * 1000).toISOString().slice(0, 19).replace('T', ' ')} (a date, on the same clock as yours)`;
    return w.kind === 'angle' ? `${t}°, which is ${dms(w.v)}` : w.kind === 'time' ? `${t} hours, which is ${hms(w.v)}` : w.kind === 'days' ? `${t} days` : t;
  }

  // ------------------------------------------------------------------ the units
  // Definitions and nominal values:
  //   au        149,597,870,700 m exactly (IAU 2012 Resolution B2)
  //   light     c = 299,792,458 m/s exactly (SI); a light-year is c for a Julian year of 365.25 days (IAU)
  //   parsec    648,000/π au exactly (IAU 2015 Resolution B2)
  //   mile      1,609.344 m exactly (international mile)
  //   radii     the Sun 695,700 km, the Earth 6,378.1 km at the equator (IAU 2015 Resolution B3, nominal)
  //   masses    GM divided by G: GM of the Sun 1.3271244e20 and of the Earth 3.986004e14 m³/s² (IAU 2015 B3, nominal),
  //             G = 6.67430e-11 m³/(kg s²) (CODATA 2018 and 2022)
  //   year      365.25 days of 86,400 s (Julian year)
  const AU = 149597870.7, C = 299792.458, DAY = 86400, YEAR = 365.25 * DAY, G = 6.6743e-11;
  const UNITS = [      // [kind, one, many, size in the kind's base unit, other ways to type it]
    ['length', 'km', 'km', 1, 'kilometer kilometers kilometre kilometres kms'],
    ['length', 'm', 'm', 0.001, 'meter meters metre metres'],
    ['length', 'mile', 'miles', 1.609344, 'mi'],
    ['length', 'au', 'au', AU, 'a.u. astronomical-unit astronomical-units'],
    ['length', 'light-second', 'light-seconds', C, 'ls lightsecond lightseconds'],
    ['length', 'light-minute', 'light-minutes', C * 60, 'lm lightminute lightminutes light-min'],
    ['length', 'light-year', 'light-years', C * YEAR, 'ly lyr lightyear lightyears'],
    ['length', 'parsec', 'parsecs', AU * 648000 / Math.PI, 'pc'],
    ['length', 'Earth radius', 'Earth radii', 6378.1, 'r_earth r⊕'],
    ['length', 'solar radius', 'solar radii', 695700, 'sun-radius sun-radii r_sun r☉ r⊙'],
    ['angle', 'degree', 'degrees', 1, '° deg degs'],
    ['angle', 'arcminute', 'arcminutes', 1 / 60, '′ \' arcmin arcmins'],
    ['angle', 'arcsecond', 'arcseconds', 1 / 3600, '″ " arcsec arcsecs'],
    ['angle', 'radian', 'radians', 180 / Math.PI, 'rad rads'],
    ['angle', '° ′ ″', '° ′ ″', 1, 'dms deg-min-sec'],
    ['time', 'second', 'seconds', 1, 's sec secs'],
    ['time', 'minute', 'minutes', 60, 'min mins'],
    ['time', 'hour', 'hours', 3600, 'h hr hrs'],
    ['time', 'day', 'days', DAY, 'd'],
    ['time', 'year', 'years', YEAR, 'yr yrs y'],
    ['mass', 'kg', 'kg', 1, 'kilogram kilograms kgs'],
    ['mass', 'Earth mass', 'Earth masses', 3.986004e14 / G, 'm_earth m⊕'],
    ['mass', 'solar mass', 'solar masses', 1.3271244e20 / G, 'sun-mass sun-masses m_sun m☉ m⊙'],
  ].map(([kind, one, many, size, more]) => ({ kind, one, many, size, more: more.split(' '), dms: one === '° ′ ″' }));
  const KINDS = { length: 'Distance', angle: 'Angle', time: 'Time', mass: 'Mass' };
  const DEFAULT = { km: 'au', m: 'km', mile: 'km', au: 'km', 'light-second': 'km', 'light-minute': 'au', 'light-year': 'au', parsec: 'light-year', 'Earth radius': 'km', 'solar radius': 'km',
    degree: 'arcminute', arcminute: 'degree', arcsecond: 'degree', radian: 'degree', '° ′ ″': 'degree', second: 'minute', minute: 'hour', hour: 'day', day: 'year', year: 'day', kg: 'Earth mass', 'Earth mass': 'kg', 'solar mass': 'Earth mass' };
  const key = (s) => s.toLowerCase().trim().replace(/^of /, '').replace(/[\s-]+/g, '-');
  const NAMES = new Map();
  for (const u of UNITS) for (const n of [u.one, u.many, ...u.more]) NAMES.set(key(n), u);
  const unit = (s) => NAMES.get(key(String(s))) || null;

  /** "0.7 AU", "0.7 au to km", "4 light years in au" -> { x, from, to (or null) } */
  function readConvert(text, ans) {
    let s = String(text).trim(), to = null;
    if (!s) throw oops('Type a number and its unit, such as 0.7 au.');
    const m = /^(.*?)\s+(?:to|in|into|as|=)\s+(\S.*)$/i.exec(s);
    const whole = (t) => { const r = readings(t.toLowerCase(), SAME); return r[1].a && /^\s*[-−]?\s*\([\d.]+\)\s*$/.test(r[0]) && /[°d].*\d\s*(′|’|'|arcmin)|(′|’|'|arcmin).*\d/i.test(t) ? evaluate(t, ans) : null; };
    if (m) { to = unit(m[2]); if (!to) throw oops(`I do not know the unit “${m[2].trim()}”.`); s = m[1].trim(); }
    { const v = whole(s); if (v != null) return { x: v, from: unit('degree'), to, typed: s }; }      // 40° 27′ 05″, whole
    for (let i = 0; i < s.length; i++) {      // the longest ending that is a unit
      if (i && /[a-z]/i.test(s[i - 1]) && /[a-z]/i.test(s[i])) continue;      // never inside a word
      const from = unit(s.slice(i));
      if (!from) continue;
      const num = s.slice(0, i).trim();
      return { x: num ? evaluate(num, ans) : 1, from, to };
    }
    let bare = true; try { evaluate(s, ans); } catch (e) { bare = false; }
    throw oops(bare ? 'Add a unit after the number, such as 0.7 au.' : 'I cannot read that. Type a number and its unit, such as 0.7 au.');
  }
  const named = (x, u, figs) => (say(x, figs) === '1' ? u.one : u.many);
  /** { value, text, factor }: the answer, and one line with the factor that gave it. */
  function convert(x, from, to, figs, typed) {
    if (from.kind !== to.kind) throw oops(`${from.many} measure ${KINDS[from.kind].toLowerCase()}, and ${to.many} measure ${KINDS[to.kind].toLowerCase()}: they cannot be converted.`);
    const f = from.size / to.size, value = from === to ? x : x * f;
    if (to.dms) return { value, text: `${say(x, 6)} ${named(x, from, 6)} = ${dms(value)}`, factor: '1° is 60′ (arcminutes), and 1′ is 60″ (arcseconds).' };
    if (typed) return { value, text: `${typed} ${eq(value, 6)} ${named(value, to, 6)}`, factor: 'Degrees, plus arcminutes divided by 60, plus arcseconds divided by 3,600' + (to.one === 'degree' ? '.' : to.one === 'radian' ? ', all divided by 57.3.' : ', then to ' + to.many + '.') };
    const line = from === to ? 'The same unit: nothing to do.'
      : f >= 1 ? `1 ${from.one} ${eq(f)} ${named(f, to)}, so multiply by ${say(f)}.`
        : `1 ${to.one} ${eq(1 / f)} ${named(1 / f, from)}, so divide by ${say(1 / f)}.`;
    return { value, text: `${say(x, figs)} ${named(x, from, figs)} ${eq(value, figs)} ${named(value, to, figs)}`, factor: line };
  }

  const api = { evaluate, work, answer, dms, hms, say, eq, rounded, UNITS, unit, readConvert, convert, DEFAULT, mount };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  globalThis.phys115Calc = api;
  const me = document.currentScript;
  if (me && me.hasAttribute('data-mount')) { try { mount({ figs: +me.dataset.figs || 0, body: me.dataset.body || '' }); } catch (e) { console.error('calculator: not shown', e); } }

  // ------------------------------------------------------------------ the button and the panel
  /** opts.button, opts.body: extra classes for the button and the page; opts.clear: see place() below (all for the question packages). */
  function mount(opts) {
    const doc = document, o = opts || {};
    if (doc.getElementById('pc-panel')) return null;
    const el = (tag, attrs, ...kids) => { const n = doc.createElement(tag); for (const a in attrs || {}) n.setAttribute(a, attrs[a]); for (const k of kids) if (k != null) n.append(k); return n; };
    const KEY = 'phys115-calc-v1';
    let S = {}; try { S = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* private mode */ }
    let hist = Array.isArray(S.h) ? S.h.filter((x) => x && typeof x.e === 'string' && Number.isFinite(x.v)).slice(-5) : [];
    let ans = hist.length ? hist[hist.length - 1].v : undefined, mode = S.m === 'v' ? 'v' : 'c';
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ h: hist, m: mode })); } catch (e) { /* private mode, full */ } };

    const btn = el('button', { type: 'button', class: ('pc-btn ' + (o.button || '')).trim(), 'aria-label': 'Calculator and unit converter', title: 'Calculator and unit converter', 'aria-expanded': 'false', 'aria-controls': 'pc-panel' });
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><rect x="4.5" y="2.5" width="15" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="7.5" y="5.5" width="9" height="4" rx="1" fill="currentColor"/><g fill="currentColor"><circle cx="8.6" cy="13.2" r="1.15"/><circle cx="12" cy="13.2" r="1.15"/><circle cx="15.4" cy="13.2" r="1.15"/><circle cx="8.6" cy="17.4" r="1.15"/><circle cx="12" cy="17.4" r="1.15"/><circle cx="15.4" cy="17.4" r="1.15"/></g></svg>';
    const tab = (id, t, pane) => el('button', { type: 'button', role: 'tab', id, class: 'pc-tab', 'aria-controls': pane }, t);
    const tC = tab('pc-tc', 'Calculate', 'pc-c'), tV = tab('pc-tv', 'Convert', 'pc-v');
    const shut = el('button', { type: 'button', class: 'pc-x', 'aria-label': 'Close the calculator', title: 'Close (Esc)' }, '✕');
    const field = (id, ph) => el('input', { type: 'text', id, class: 'pc-in', placeholder: ph, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go' });

    const list = el('ol', { class: 'pc-hist', 'aria-label': 'The last few lines' });
    const inC = field('pc-e', '(2.5 + 7) × 12'), outC = el('p', { class: 'pc-out', role: 'status' });
    const goC = el('button', { type: 'button', class: 'pc-go', 'aria-label': 'Work it out' }, '=');
    const KEYS = [['+', '+', 'plus'], ['−', '−', 'minus'], ['×', '×', 'times'], ['÷', '÷', 'divided by'], ['(', '(', 'open parenthesis'], [')', ')', 'close parenthesis'],
      ['x²', '²', 'squared'], ['xʸ', '^', 'to the power'], ['√', '√(', 'square root'], ['∛', '∛(', 'cube root'], ['cos', 'cos(', 'cosine, angle in degrees'], ['million', ' million ', 'million'], ['billion', ' billion ', 'billion'], ['Ans', 'Ans', 'last answer'],
      ['°', '° ', 'degrees'], ['′', '′ ', 'arcminutes'], ['″', '″ ', 'arcseconds']];      // 40° 27′ 05″, as the planetarium writes an angle
    const keys = el('div', { class: 'pc-keys' }, ...KEYS.map(([k, t, say_]) => {
      const b = el('button', { type: 'button', class: 'pc-key', 'aria-label': say_ }, k);
      b.addEventListener('mousedown', (e) => e.preventDefault());      // the cursor stays in the box
      b.addEventListener('click', () => {
        const a = inC.selectionStart ?? inC.value.length, z = inC.selectionEnd ?? a;
        inC.setRangeText(t, a, z, 'end'); inC.focus({ preventScroll: true });
      });
      return b;
    }));
    const paneC = el('div', { class: 'pc-pane', role: 'tabpanel', id: 'pc-c', 'aria-labelledby': 'pc-tc' }, list,
      el('label', { for: 'pc-e', class: 'pc-lab' }, 'Type a calculation, then Enter'), el('div', { class: 'pc-row' }, inC, goC), outC, keys);

    const inV = field('pc-q', '2.5 light-years'), sel = el('select', { id: 'pc-to', class: 'pc-sel' });
    for (const k in KINDS) sel.append(el('optgroup', { label: KINDS[k] }, ...UNITS.filter((u) => u.kind === k).map((u) => el('option', { value: u.one }, u.many))));
    sel.value = 'km';
    const goV = el('button', { type: 'button', class: 'pc-go pc-gow' }, 'Convert');
    const outV = el('p', { class: 'pc-out', role: 'status' }), how = el('p', { class: 'pc-how' });
    const paneV = el('div', { class: 'pc-pane', role: 'tabpanel', id: 'pc-v', 'aria-labelledby': 'pc-tv' },
      el('label', { for: 'pc-q', class: 'pc-lab' }, 'Type a number and its unit'), inV,
      el('div', { class: 'pc-row pc-torow' }, el('label', { for: 'pc-to', class: 'pc-lab' }, 'to'), sel, goV), outV, how,
      el('p', { class: 'pc-hint' }, 'You can also type it all: 4 light-years to au. An angle such as 40° 27′ 05″ is read as it stands (also typed 40 deg 27\' 5"); “to ° ′ ″” writes one that way.'));

    const panel = el('div', { class: 'pc-panel', id: 'pc-panel', role: 'dialog', 'aria-label': 'Calculator and unit converter' },
      el('div', { class: 'pc-bar' }, el('div', { class: 'pc-tabs', role: 'tablist', 'aria-label': 'Calculate or convert' }, tC, tV), shut), paneC, paneV);
    panel.hidden = true;
    doc.body.append(btn, panel);
    doc.body.classList.add('pc-has', ...(o.body ? [o.body] : []));

    const bad = (out, e) => { out.textContent = e && e.plain ? e.message : 'I cannot read that.'; out.className = 'pc-out pc-bad'; };
    const lineOf = (x) => { try { return answer({ ...work(x.e, x.v), v: x.v }, o.figs); } catch (e) { return eq(x.v, o.figs); } };
    function drawHist() {
      list.hidden = !hist.length;
      list.replaceChildren(...hist.map((x) => {
        const b = el('button', { type: 'button', title: 'Use this line again' }, `${x.e} ${lineOf(x)}`);
        b.addEventListener('click', () => { inC.value = x.e; inC.focus({ preventScroll: true }); });
        return el('li', null, b);
      }));
      list.scrollTop = list.scrollHeight;
    }
    function calc() {
      const e = inC.value.trim();
      try {
        const w = work(e, ans), v = w.v;
        ans = v; outC.textContent = answer(w, o.figs); outC.className = 'pc-out';
        hist = hist.filter((x) => x.e !== e).concat({ e: e.slice(0, 200), v }).slice(-5); drawHist(); save(); inC.select();
      } catch (err) { bad(outC, err); }
    }
    let picked = false;
    function conv() {
      how.textContent = '';
      try {
        const q = readConvert(inV.value, ans);
        if (q.to) { sel.value = q.to.one; picked = true; }
        let to = unit(sel.value);
        if (to.kind !== q.from.kind && !q.to && !picked) { to = unit(DEFAULT[q.from.one]); sel.value = to.one; }
        const r = convert(q.x, q.from, to, o.figs, q.typed);
        outV.textContent = r.text; outV.className = 'pc-out'; how.textContent = r.factor;
      } catch (err) { bad(outV, err); }
    }
    // the unit typed decides what the list offers first; a choice the student made stays while it can
    inV.addEventListener('input', () => {
      let from; try { from = readConvert(inV.value, ans).from; } catch (e) { return; }
      if (from && (unit(sel.value).kind !== from.kind || (!picked && unit(sel.value) === from))) { sel.value = DEFAULT[from.one]; picked = false; }
    });
    sel.addEventListener('change', () => { picked = true; if (inV.value.trim()) conv(); });
    goC.addEventListener('click', calc); goV.addEventListener('click', conv);
    const enter = (box, run) => box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); run(); } });
    enter(inC, calc); enter(inV, conv);

    function pick(m, focus) {
      mode = m;
      for (const [t, p, k] of [[tC, paneC, 'c'], [tV, paneV, 'v']]) { const on = k === m; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; p.hidden = !on; }
      if (focus) (m === 'c' ? inC : inV).focus({ preventScroll: true });
      save();
    }
    tC.addEventListener('click', () => pick('c', true)); tV.addEventListener('click', () => pick('v', true));
    for (const t of [tC, tV]) t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); pick(mode === 'c' ? 'v' : 'c'); (mode === 'c' ? tC : tV).focus();
    });
    const isOpen = () => !panel.hidden;
    function open() { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); doc.body.classList.add('pc-open'); pick(mode, true); }
    function close(back) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); doc.body.classList.remove('pc-open'); if (back) btn.focus({ preventScroll: true }); }
    btn.addEventListener('click', () => (isOpen() ? close(true) : open()));
    shut.addEventListener('click', () => close(true));
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen() && !e.defaultPrevented) { const inside = panel.contains(doc.activeElement) || doc.activeElement === btn; e.preventDefault(); close(inside); } });
    // opts.clear: the id of something else at the bottom right (the packages' score): left of it (on a phone too, when the score is in a bar along the bottom), or above it
    function place() {
      const x = o.clear && doc.getElementById(o.clear), r = x && !x.hidden && x.offsetWidth ? x.getBoundingClientRect() : null, H = innerHeight;
      btn.style.right = btn.style.bottom = '';
      if (!r) return;
      if ((innerWidth > 560 || doc.body.classList.contains('ac-dock')) && r.left >= btn.offsetWidth + 14) { btn.style.right = Math.round(innerWidth - r.left + 8) + 'px'; btn.style.bottom = Math.max(4, Math.round(H - r.bottom + (r.height - btn.offsetHeight) / 2)) + 'px'; }
      else btn.style.bottom = Math.round(H - r.top + 8) + 'px';
    }
    if (o.clear) { addEventListener('resize', place); const x = doc.getElementById(o.clear); if (x && globalThis.ResizeObserver) new ResizeObserver(place).observe(x); place(); }
    drawHist(); pick(mode);
    return { open, close, isOpen, btn, panel };
  }
})();
