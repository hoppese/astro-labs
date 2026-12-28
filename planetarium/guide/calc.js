// calc.js: the calculator of the astronomy course: on every Bridge and book chapter, on every activity guide, in the planetarium
// and in the graded question packages. A round button at the bottom right opens a panel with two tabs. Calculate: a keypad and a
// line to type in, with the answer shown as you type. Convert: type "0.7 au", pick km; it says which factor was used.
//
// Where it comes from (2026-12-27, Seth: the Physics 1 calculator is much better, use that one): the reader of expressions, the
// keypad, the history and the live answer are Physics 1's (its Bridges' engine/calc.js and engine/calcui.js), copied by hand
// because that repository is private and this one is public. A fix made there is worth copying here, and the other way round.
// Different here: no graph; sines, logs, π and the like only behind the Advanced button (this course asks for none of them); words
// such as "million"; angles, clock times and dates as the planetarium writes them; the unit converter; it can be put anywhere.
//
// One file, no imports, no outside requests. The lines worked out are kept for this browser session, and its place in this browser.
// - A page of this site loads it with <script defer src="calc.js" data-mount>, which puts the button on the page.
// - The graded question packages (intro-astronomy questions/build.py) put this same file and calc.css in their bundle and call
//   globalThis.phys115Calc.mount() themselves, in place of the Physics 1 calculator.
// - The activity guides and the planetarium (astro-labs, planetarium/) carry an exact copy of this file and calc.css, made by
//   planetarium/tools/guide/build.py: change them here, then build there. They ask for six figures (data-figs, mount({ figs })).
// - Node: require('./calc.js') gives the arithmetic and the conversions (tests/calc.test.js).
// The expressions are read by the small parser below. Nothing typed is ever run as code.
(function () {
  'use strict';

  // ------------------------------------------------------------------ the parser
  const WORDS = { thousand: 1e3, million: 1e6, millions: 1e6, billion: 1e9, billions: 1e9, trillion: 1e12, trillions: 1e12 };
  const oops = (m) => { const e = new Error(m); e.plain = true; return e; };
  const fail = (m) => { throw oops(m); };
  const MAXLEN = 400, MAXDEPTH = 100;

  // Readings as the planetarium writes them (2026-12-22): an angle 40° 27′ 05″ (or 27′ 18″, 5.3″) is taken in degrees, a clock time
  // 15:11:20 (or 42 h 28 m 40 s) in hours, a date 2035-09-15 (with 14:30 after it, or without) in days. k: see work() below.
  const NUM = '(\\d+(?:\\.\\d*)?|\\.\\d+)', MIN = "\\s*(?:′|’|'(?!')|arcminutes?|arcmins?)", SEC = "\\s*(?:″|”|\"|''|arcseconds?|arcsecs?)";
  const ANGLE = new RegExp(`${NUM}\\s*(?:°|degrees?|degs?)\\s*(?:${NUM}${MIN})(?:\\s*${NUM}${SEC})?|${NUM}${MIN}(?:\\s*${NUM}${SEC})?|${NUM}${SEC}|${NUM}\\s*°`, 'g');
  const DATE = /(\d{4})-(\d\d?)-(\d\d?)(?:[\s,t]+(\d\d?):(\d\d)(?::(\d\d(?:\.\d+)?))?(?:\s*utc?\b)?)?/gi, CLOCK = /(\d+):(\d\d)(?::(\d\d(?:\.\d+)?))?/g, HMS = /(?:(\d+)\s*d(?:ays?)?\s*)?\b(\d+)\s*h(?:ours?|rs?)?\s*(\d+(?:\.\d+)?)\s*m(?:in|inutes?)?\b(?:\s*(\d+(?:\.\d+)?)\s*s(?:ec|econds?)?\b)?/g;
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

  // names, longest first: "2pi", "sinx" and "sin 30" are all read
  const FNAMES = ['arcsin', 'arccos', 'arctan', 'asin', 'acos', 'atan', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'log', 'exp', 'abs', 'ans', 'ln', 'pi', 'e', 'x'];
  const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' }, INV = { sin: 'asin', cos: 'acos', tan: 'atan' };
  const SIMPLE = new Set(['sqrt', 'cbrt', 'abs', 'ans', 'pi', 'x']);      // the other names need Advanced
  const SHOW = { asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹', sqrt: '√', cbrt: '∛', '*': '×', '/': '÷', '-': '−', '+': '+', '^': '^' };
  const TEN = '\u2009×\u200910^';      // what the ×10ˣ key types: with these thin spaces 3 ×10^8 is one number, also after ÷
  const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹', short = (s) => (s.length > 16 ? s.slice(0, 15) + '…' : s);

  /** The text cut into pieces: { t: 'num'|'name'|'op'|'('|')'|'post'|'word', v } */
  function pieces(text, k = SAME, adv = true) {
    if (String(text ?? '').length > MAXLEN) fail(`That is too long for the calculator (${MAXLEN} characters at most).`);
    const s = readings(String(text ?? '').toLowerCase().replace(/(\d) *utc(?! *[+\u2212-]? *\d)/g, '$1'), k)[0].replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u22c5\u00b7\u2219]/g, '×').replace(/\*\*/g, '^')
      .replace(/(\d|\))\s*\u00b0/g, '$1 ')      // cos 84° is cos 84: angles are in degrees anyway
      .replace(/(sin|cos|tan)(?:⁻¹|\^\s*(?:-\s*1(?!\d)|\(\s*-\s*1\s*\)))/g, 'a$1');
    const out = []; let i = 0, m;
    while (i < s.length) {
      const rest = s.slice(i), c = s[i];
      if ((m = /^\s+/.exec(rest)) && !rest.startsWith(TEN)) { i += m[0].length; continue; }
      if ((m = /^(\d[\d,]*(?:\.\d*)?|\.\d+)/.exec(rest))) {
        const whole = m[1].split('.')[0]; let n = m[1].replace(/,/g, ''), len = m[0].length;
        if (whole.includes(',') && !/^\d{1,3}(,\d{3})+$/.test(whole)) fail('Commas go between groups of three digits: 384,000. For a decimal, use a point: 0.7.');
        if (rest[len] === '.') fail('There are two decimal points in one number.');
        const after = rest.slice(len), e = /^e([+-]?\d+)/.exec(after);
        if (e) { n += 'e' + e[1]; len += e[0].length; } else if (/^e(?![a-z])/.test(after) && !adv) fail('Finish the power of ten after the e, as in 3.2e8.');
        else if (after.startsWith(TEN)) { const p = /^\s*([+-]?\d+)/.exec(after.slice(TEN.length)); if (!p) fail('Finish the power of ten.'); n += 'e' + p[1]; len += TEN.length + p[0].length; }
        out.push({ t: 'num', v: Number(n), s: m[1] }); i += len; continue;
      }
      if (rest.startsWith(TEN)) { out.push({ t: 'op', v: '*' }, { t: 'num', v: 10, s: '10' }, { t: 'op', v: '^' }); i += TEN.length; continue; }
      if ((m = /^[a-z]+/.exec(rest))) {
        const word = m[0]; i += word.length;
        if (word in WORDS && Object.prototype.hasOwnProperty.call(WORDS, word)) { out.push({ t: 'word', v: WORDS[word], s: word }); continue; }
        for (let j = 0; j < word.length;) {
          const n = FNAMES.find((x) => word.startsWith(x, j)); if (!n) fail(`I do not know “${short(word)}”. For units, use Convert.`);
          if (!adv && !SIMPLE.has(n)) fail(`“${n}” is one of the Advanced functions: press Advanced first.`);
          out.push(n === 'x' ? { t: 'op', v: '*' } : { t: 'name', v: ALIAS[n] || n }); j += n.length;
        }
        continue;
      }
      if ((m = /^(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/.exec(rest))) { out.push({ t: 'post', v: (m[1] ? -1 : 1) * Number([...m[2]].map((x) => RAISED.indexOf(x)).join('')) }); i += m[0].length; continue; }
      if (c === '!') { if (!adv) fail('“!” is one of the Advanced functions: press Advanced first.'); out.push({ t: 'post', v: '!' }); }
      else if ('+-*/^'.includes(c)) out.push({ t: 'op', v: c });
      else if (c === '×') out.push({ t: 'op', v: '*' });
      else if (c === '÷') out.push({ t: 'op', v: '/' });
      else if (c === '(' || c === '[') out.push({ t: '(' });
      else if (c === ')' || c === ']') out.push({ t: ')' });
      else if (c === 'π') out.push({ t: 'name', v: 'pi' });
      else if (c === '√') out.push({ t: 'name', v: 'sqrt' });
      else if (c === '∛') out.push({ t: 'name', v: 'cbrt' });
      else if (c === ',') fail('For a decimal, use a point: 0.7.');
      else if (c === '=') fail('No “=” is needed: press = or Enter.');
      else fail(`I cannot read “${String.fromCodePoint(s.codePointAt(i))}”.`);
      i++;
    }
    return out;
  }

  const RAD = Math.PI / 180;
  function trig(f, a, deg) {
    if (!deg) { const v = Math[f](a); return Math.abs(a) > 0.5 && Math.abs(v) < 1e-15 * Math.abs(a) ? 0 : v; }
    const r = ((a % 360) + 360) % 360;      // exact at the angles met most: 0, 30, 60, 90, ... degrees
    const s = r % 180 === 0 ? 0 : r === 90 ? 1 : r === 270 ? -1 : r === 30 || r === 150 ? 0.5 : r === 210 || r === 330 ? -0.5 : Math.sin(r * RAD);
    const c = r % 180 === 90 ? 0 : r === 0 ? 1 : r === 180 ? -1 : r === 60 || r === 300 ? 0.5 : r === 120 || r === 240 ? -0.5 : Math.cos(r * RAD);
    if (f === 'sin') return s; if (f === 'cos') return c;
    if (c === 0) fail('tan has no value at that angle.');
    return r === 45 || r === 225 ? 1 : r === 135 || r === 315 ? -1 : s / c;
  }
  function call(f, a, deg) {
    switch (f) {
      case 'sin': case 'cos': case 'tan': return trig(f, a, deg);
      case 'asin': case 'acos': if (Math.abs(a) > 1 + 1e-12) fail(`${SHOW[f]} needs a number from −1 to 1.`); return Math[f](Math.max(-1, Math.min(1, a))) / (deg ? RAD : 1);
      case 'atan': return Math.atan(a) / (deg ? RAD : 1);
      case 'log': return a > 0 ? Math.log10(a) : fail('log needs a positive number.');
      case 'ln': return a > 0 ? Math.log(a) : fail('ln needs a positive number.');
      case 'sqrt': return a >= 0 ? Math.sqrt(a) : fail('That has no answer: the square root of a negative number.');
      case 'cbrt': return Math.cbrt(a);
      case 'exp': return Math.exp(a);
      default: return Math.abs(a);
    }
  }
  function pow(b, e) {
    if (b === 0 && e < 0) fail('That divides by zero.');
    if (b < 0 && !Number.isInteger(e)) { const q = Math.round(1 / e); if (Math.abs(1 / e - q) < 1e-9 && Math.abs(q) % 2 === 1) return -Math.pow(-b, e); fail('That has no answer: a negative number to a fractional power.'); }
    return Math.pow(b, e);
  }
  function fact(n) { if (!Number.isInteger(n) || n < 0 || n > 170) fail('n! needs a whole number from 0 to 170.'); let p = 1; for (let k = 2; k <= n; k++) p *= k; return p; }

  /** The value of an expression. ans: the last answer. o.adv false: the names behind Advanced are refused; o.deg false: radians.
   *  Highest first: powers after a number and words (5², 3 million); ^, right to left; a minus in front (−3² is −9); × ÷ and what is
   *  written side by side, from left to right; + −. Throws an Error with a plain message. */
  function evaluate(text, ans, k, o) {
    const { adv = true, deg = true } = o || {}, T = pieces(text, k, adv);
    let i = 0, depth = 0;
    if (!T.length) fail('Type something to work out.');
    const is = (v) => i < T.length && T[i].t === 'op' && T[i].v === v, deeper = () => { if (++depth > MAXDEPTH) fail('There are too many parentheses inside each other.'); };
    const what = (t) => (t.t === 'num' || t.t === 'word' ? `“${t.s}”` : t.t === 'post' ? 'the power' : t.t === '(' ? '“(”' : t.t === ')' ? '“)”' : `“${SHOW[t.v] || t.v}”`);
    function sum() {
      deeper(); let v = product();
      while (is('+') || is('-')) { const s = T[i++].v, b = product(); v = s === '+' ? v + b : v - b; }
      depth--; return v;
    }
    function product() {
      let v = signed();
      for (;;) {
        const t = T[i];
        if (is('*')) { i++; v *= signed(); } else if (is('/')) { i++; const b = signed(); if (b === 0) fail('That divides by zero.'); v /= b; }
        else if (t && (t.t === 'name' || t.t === '(')) v *= signed();      // 2(3 + 4), 2 pi
        else if (t && t.t === 'num') fail(`A sign is missing before ${what(t)}.`);
        else return v;
      }
    }
    function signed() {
      if (is('-') || is('+')) { const s = T[i++].v; deeper(); const v = signed(); depth--; return s === '-' ? -v : v; }
      const b = after(); if (!is('^')) return b;
      i++; deeper(); const e = signed(); depth--; return pow(b, e);
    }
    function after() {
      let v = one();
      while (T[i] && (T[i].t === 'post' || T[i].t === 'word')) { const t = T[i++]; v = t.t === 'word' ? v * t.v : t.v === '!' ? fact(v) : pow(v, t.v); }
      return v;
    }
    function group() {
      if (T[i] && T[i].t === ')') fail('There is nothing between the parentheses.');
      const v = sum();
      if (T[i]) { if (T[i].t === ')') i++; else fail(`A sign is missing before ${what(T[i])}.`); }      // a last ) may be left out
      return v;
    }
    function one() {
      const t = T[i++];
      if (!t) fail('It stops too early: something is missing at the end.');
      if (t.t === 'num') return t.v;
      if (t.t === '(') return group();
      if (t.t === ')') fail('There is a ) with no ( before it.');
      if (t.t !== 'name') fail(`A number is missing before ${what(t)}.`);
      if (t.v === 'pi') return Math.PI;
      if (t.v === 'e') return Math.E;
      if (t.v === 'ans') return typeof ans === 'number' ? ans : fail('There is no last answer yet.');
      if (!T[i]) fail(`${SHOW[t.v] || t.v} needs a number after it.`);
      if (T[i].t === '(') { i++; return call(t.v, group(), deg); }
      deeper(); const v = signed(); depth--; return call(t.v, v, deg);      // sin 30, √16²
    }
    const v = sum();
    if (i < T.length) fail(T[i].t === ')' ? 'There is a ) with no ( before it.' : `A sign is missing before ${what(T[i])}.`);
    if (Number.isNaN(v)) fail('That has no answer.');
    if (!Number.isFinite(v)) fail('That is too large to work out.');
    return v === 0 ? 0 : v;
  }
  /** One line when a power of ten typed by hand after ÷ is not in the divisor, or ''. (6 ÷ 3 × 10^8 is (6 ÷ 3) × 10^8.) */
  function warn(text) {
    let T; try { T = pieces(text); } catch (e) { return ''; }
    return T.some((t, i) => t.t === 'op' && t.v === '/' && T[i + 1]?.t === 'num' && T[i + 2]?.v === '*' && T[i + 3]?.t === 'num' && T[i + 3].v === 10 && (T[i + 4]?.v === '^' || T[i + 4]?.t === 'post'))
      ? 'Read from left to right, so the power of ten multiplies. To divide by a number such as 3 × 10⁸, type it with the ×10ˣ key.' : '';
  }

  /** The value, and what it is when readings were typed: 'angle' (degrees), 'time' (hours), 'days', or ''. An answer is an angle when it
   *  doubles as every angle in the line is doubled (a difference, a half, a mean; not a ratio of two), and so on. */
  function work(text, ans, o) {
    const seen = readings(String(text).toLowerCase(), SAME)[1], SAME_ = seen.d && seen.t ? { a: 1, t: 1 / 24, d: 0 } : SAME, v = evaluate(text, ans, SAME_, o), close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), at = (k) => { try { return evaluate(text, ans, { ...SAME_, ...k }, o); } catch (e) { return NaN; } };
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
  /** 104,718,509 -> 1.04719 × 10⁸ (the × 10ⁿ switch) */
  function powerForm(x, figs) { const [m, e] = x.toExponential(Math.max(0, (figs || 4) - 1)).split('e'); return { v: Number(m + 'e' + e), t: minus(String(Number(m))) + ' × 10' + String(Number(e)).split('').map((c) => SUP[c]).join('') }; }
  /** A number as the calculator reads it back, all its figures: 0.7, 1.98841 ×10^30 */
  function typed(x) {
    const r = Number(x.toPrecision(12)), a = Math.abs(r);
    if (r === 0 || (a < 1e12 && a >= 1e-6)) return minus(String(r));
    const [m, e] = r.toExponential().split('e'); return minus(m) + TEN + minus(String(Number(e)));
  }
  /** The answer line of Calculate: six figures where readings (degrees, clock times, dates) were typed. */
  function answer(w, figs, power) {
    const n = Math.max(figs || 4, w.read ? 6 : 4), t = eq(w.v, n);
    if (power && w.kind !== 'date' && w.v !== 0) { const p = powerForm(w.v, n), u = { angle: '°', time: ' hours', days: ' days' }[w.kind] || ''; return (near(p.v, w.v) ? '= ' : '≈ ') + p.t + u; }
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

  /** Where a thing of size w × h may be: inside the window W × H, on every side up to its edge. */
  function inside(x, y, w, h, W, H, m = 2) { return { x: Math.round(Math.max(m, Math.min(x, W - w - m))), y: Math.round(Math.max(m, Math.min(y, H - h - m))) }; }
  /** Its first place. right: where the text ends. null: there is no room beside the text. */
  function beside(right, W, H, h, want = 340, least = 270) { const free = W - right - 20; return free < least ? null : { x: Math.round(right + 10), y: Math.max(6, Math.round(H - h - 74)), w: Math.min(want, free) }; }

  const api = { evaluate, work, answer, warn, typed, dms, hms, say, eq, rounded, UNITS, unit, readConvert, convert, DEFAULT, inside, beside, TEN, mount };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  globalThis.phys115Calc = api;
  const me = document.currentScript;
  if (me && me.hasAttribute('data-mount')) { try { mount({ figs: +me.dataset.figs || 0, body: me.dataset.body || '' }); } catch (e) { console.error('calculator: not shown', e); } }

  // ------------------------------------------------------------------ the button and the panel
  /** opts.button, opts.body: extra classes for the button and the page; opts.clear: the id of something else at the bottom right (the
   *  packages' score), which the button keeps clear of; opts.home: where the keyboard goes when it closes (the planetarium's sky).
   *  Seth, 2026-12-26 and 27: it can be put anywhere in the window, by its top bar (mouse, trackpad, finger, pen, or the arrow keys on the
   *  bar's handle). It stays there from page to page and after a reload; in a smaller window it moves in, and back out in a larger one.
   *  "–" and Escape make it the small button, which can be dragged too; "✕" puts it away. What is typed in it is never touched. */
  function mount(opts) {
    const doc = document, o = opts || {};
    if (doc.getElementById('pc-panel')) return null;
    const el = (tag, attrs, ...kids) => { const n = doc.createElement(tag); for (const a in attrs || {}) n.setAttribute(a, attrs[a]); for (const k of kids) if (k != null) n.append(k); return n; };
    const box = (key, where) => ({ get() { try { return JSON.parse(globalThis[where].getItem(key) || '{}') || {}; } catch (e) { return {}; } }, set(v) { try { globalThis[where].setItem(key, JSON.stringify(v)); } catch (e) { /* private mode, full */ } } });
    const lines = box('phys115-calc-v2', 'sessionStorage'), spot = box('phys115-calc-place' + (o.body ? ':' + o.body : ''), 'localStorage');
    const S = lines.get(), P = spot.get(), coarse = matchMedia('(pointer: coarse)').matches;
    let hist = Array.isArray(S.h) ? S.h.filter((x) => x && typeof x.e === 'string' && Number.isFinite(x.v)).slice(-20) : [];
    let ans = hist.length ? hist[hist.length - 1].v : undefined, mode = S.m === 'v' ? 'v' : 'c', adv = S.a === true, deg = S.r !== true, power = S.p === true, second = false, just = false, shown = null;
    const save = () => lines.set({ h: hist, m: mode, a: adv, r: !deg, p: power }), savePlace = () => spot.set(P), how_ = () => ({ adv, deg });

    const btn = el('button', { type: 'button', class: ('pc-btn ' + (o.button || '')).trim(), 'aria-label': 'Calculator and unit converter', title: 'Calculator and unit converter', 'aria-expanded': 'false', 'aria-controls': 'pc-panel' });
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><rect x="4.5" y="2.5" width="15" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="7.5" y="5.5" width="9" height="4" rx="1" fill="currentColor"/><g fill="currentColor"><circle cx="8.6" cy="13.2" r="1.15"/><circle cx="12" cy="13.2" r="1.15"/><circle cx="15.4" cy="13.2" r="1.15"/><circle cx="8.6" cy="17.4" r="1.15"/><circle cx="12" cy="17.4" r="1.15"/><circle cx="15.4" cy="17.4" r="1.15"/></g></svg>';
    const button = (cls, text, more) => el('button', { type: 'button', class: cls, ...more }, text);
    const tC = button('pc-tab', 'Calculate', { role: 'tab', id: 'pc-tc', 'aria-controls': 'pc-c' }), tV = button('pc-tab', 'Convert', { role: 'tab', id: 'pc-tv', 'aria-controls': 'pc-v' });
    const grip = button('pc-grip', '⠿', { 'aria-label': 'Move the calculator: drag this bar, or use the arrow keys', title: 'Drag this bar to move the calculator' });
    const mini = button('pc-x pc-mini', '–', { 'aria-label': 'Make the calculator small', title: 'Make it small (Esc)' }), shut = button('pc-x', '✕', { 'aria-label': 'Close the calculator', title: 'Close' });
    const bar = el('div', { class: 'pc-bar' }, grip, el('div', { class: 'pc-tabs', role: 'tablist', 'aria-label': 'Calculate or convert' }, tC, tV), el('span', { class: 'pc-end' }, mini, shut));
    const field = (id, cls, more) => el('input', { type: 'text', id, class: cls, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', ...more });

    // ---- Calculate
    // [what it shows, what it types, its spoken name, and the same three after "2nd"]
    const FN = [['(', '(', 'open parenthesis'], [')', ')', 'close parenthesis'], ['x²', '²', 'squared'], ['xʸ', '^', 'to the power'], ['√', '√(', 'square root'], ['∛', '∛(', 'cube root'],
      ['×10ˣ', TEN, 'times ten to the power'], ['million', ' million ', 'million'], ['billion', ' billion ', 'billion'], ['°', '° ', 'degrees'], ['′', '′ ', 'arcminutes'], ['″', '″ ', 'arcseconds']];
    const ADV = [['2nd', '2nd', 'second functions'], ['sin', 'sin(', 'sine', 'sin⁻¹', 'sin⁻¹(', 'inverse sine'], ['cos', 'cos(', 'cosine', 'cos⁻¹', 'cos⁻¹(', 'inverse cosine'], ['tan', 'tan(', 'tangent', 'tan⁻¹', 'tan⁻¹(', 'inverse tangent'], ['π', 'π', 'pi'], ['1/x', '⁻¹', 'one divided by it'],
      ['log', 'log(', 'log, base 10'], ['ln', 'ln(', 'natural log'], ['e', 'e', 'e, 2.718'], ['x³', '³', 'cubed'], ['n!', '!', 'factorial'], ['deg', 'mode', 'angles in degrees or radians']];
    const MAIN = ['7', '8', '9', ['÷', '÷', 'divided by', 'op'], ['AC', 'AC', 'clear', 'clr'], '4', '5', '6', ['×', '×', 'times', 'op'], ['⌫', 'back', 'delete one', 'clr'],
      '1', '2', '3', ['−', '−', 'minus', 'op'], ['Ans', 'Ans', 'the last answer', 'fn'], ['±', 'neg', 'change the sign', 'num'], '0', ['.', '.', 'point', 'num'], ['+', '+', 'plus', 'op'], ['=', 'eq', 'equals', 'eq']];
    const list = el('ol', { class: 'pc-hist', 'aria-label': 'The last lines' }), inC = field('pc-e', 'pc-expr', { 'aria-label': 'Type a calculation, then Enter', placeholder: '0' }), outC = el('p', { class: 'pc-res' }), note = el('p', { class: 'pc-note' }), live = el('p', { class: 'pc-sr', role: 'status' });
    if (coarse) inC.setAttribute('inputmode', 'none');      // a phone: the keys below are the keyboard
    const key = (d, cls) => {
      const [k, t, say_] = typeof d === 'string' ? [d, d, d] : d, b = button('pc-key ' + cls, k, { 'aria-label': say_ });
      b.addEventListener('mousedown', (e) => e.preventDefault());      // the cursor stays in the line
      b.addEventListener('click', (e) => { press(d[4] && second && cls === 'fn' && d.length === 6 ? d[4] : t); if (second && t !== '2nd') { second = false; paint(); } if (e.detail > 0 && !coarse) focusC(); });
      return b;
    };
    const advKeys = ADV.map((d) => key(d, 'fn')), fnKeys = el('div', { class: 'pc-keys pc-six' }, ...FN.map((d) => key(d, 'fn'))), advBox = el('div', { class: 'pc-keys pc-six', id: 'pc-adv' }, ...advKeys);
    const mainKeys = el('div', { class: 'pc-keys pc-five' }, ...MAIN.map((d) => key(d, typeof d === 'string' ? 'num' : d[3])));
    const advB = button('pc-sw', 'Advanced', { 'aria-controls': 'pc-adv', title: 'Sine, logs, π and more. This course does not ask for them.' }), powB = button('pc-sw', '× 10ⁿ', { 'aria-label': 'Answers as powers of ten', title: 'Answers as powers of ten, such as 1.5 × 10⁸' });
    const paneC = el('div', { class: 'pc-pane', role: 'tabpanel', id: 'pc-c', 'aria-labelledby': 'pc-tc' }, el('div', { class: 'pc-disp' }, list, inC, outC), note, live,
      el('div', { class: 'pc-opts' }, advB, el('span', { class: 'pc-optl' }, 'Answers:'), powB), fnKeys, advBox, mainKeys);

    let sel = null;      // where the keys type: the cursor as it was last left in the line, else its end
    const caret = () => { const n = inC.value.length; return sel ? [Math.min(sel[0], n), Math.min(sel[1], n)] : [n, n]; };
    const keep = () => { if (doc.activeElement === inC) sel = [inC.selectionStart, inC.selectionEnd]; };
    for (const ev of ['keyup', 'click', 'select']) inC.addEventListener(ev, keep);
    function focusC() { if (doc.activeElement === inC) return; const [a, b] = caret(); inC.focus({ preventScroll: true }); inC.setSelectionRange(a, b); }
    function setLine(v, at = v.length) { inC.value = v; sel = at >= v.length ? null : [at, at]; if (doc.activeElement === inC) inC.setSelectionRange(at, at); if (at >= v.length) inC.scrollLeft = inC.scrollWidth; }
    const ON = /^(?:[+×÷^!*/⁰¹²³⁴-⁹⁻]|\u2009| [mb]illion)/, ON_EQ = /^(?:[-+−×÷^!*/⁰¹²³⁴-⁹⁻]|\u2009| [mb]illion)/;      // what goes on from the last answer when pressed first
    function insert(t) {
      if (just) { just = false; setLine(ON_EQ.test(t) ? 'Ans' + (t === TEN ? '×10^' : t) : t === TEN ? '1' + t : t); return preview(); }
      if (!inC.value && ON.test(t) && hist.length && t !== TEN) { setLine('Ans' + t); return preview(); }
      const [a, b] = caret(), v = inC.value, last = v.slice(0, a).trimEnd().slice(-1);
      if (t === TEN && !/[\d.]/.test(last)) t = /[)a-zπ°′″²³]/i.test(last) ? '×10^' : '1' + TEN;
      setLine(v.slice(0, a) + t + v.slice(b), a + t.length); preview();
    }
    const TOKENS = ['sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', '√(', '∛(', 'Ans', '⁻¹', TEN, '×10^', ' million ', ' billion ', '° ', '′ ', '″ '];
    function back() {
      just = false; const [a, b] = caret(), v = inC.value;
      if (a !== b) { setLine(v.slice(0, a) + v.slice(b), a); return preview(); }
      if (!a) return;
      const head = v.slice(0, a), n = (TOKENS.find((t) => head.endsWith(t)) || 'x').length;
      setLine(v.slice(0, a - n) + v.slice(a), a - n); preview();
    }
    function negate() {
      if (just || !inC.value) { const had = just && inC.value; just = false; setLine(had ? '−Ans' : '−'); return preview(); }
      const [a] = caret(), v = inC.value, head = v.slice(0, a), m = /((?:\d[\d,]*)?\.?\d+(?:e[+\-−]?\d+)?|\d+\.|Ans|π)$/i.exec(head);
      if (!m) return insert('−');
      const at = a - m[0].length, p = head[at - 1];
      if ((p === '−' || p === '-') && (at === 1 || /[(+\-−×÷*/^]/.test(head[at - 2]))) setLine(v.slice(0, at - 1) + v.slice(at), a - 1); else setLine(v.slice(0, at) + '−' + v.slice(at), a + 1);
      preview();
    }
    function preview() {
      outC.className = 'pc-res'; note.textContent = ''; shown = null;
      if (!inC.value.trim()) { outC.textContent = ''; return; }
      try { shown = work(inC.value, ans, how_()); outC.textContent = answer(shown, o.figs, power); } catch (e) { outC.textContent = ''; }
    }
    function calc() {
      const e = inC.value.trim(); if (!e) return;
      try {
        const w = shown = work(e, ans, how_()); note.textContent = warn(e);
        outC.textContent = live.textContent = answer(w, o.figs, power); outC.className = 'pc-res pc-ok';
        const last = hist[hist.length - 1]; if (!last || last.e !== e || last.v !== w.v) hist = hist.concat({ e: e.slice(0, MAXLEN), v: w.v, k: w.kind, r: w.read }).slice(-20);
        ans = w.v; just = true; drawHist(); save();
      } catch (err) { shown = null; just = false; outC.textContent = live.textContent = err && err.plain ? err.message : 'I cannot read that.'; outC.className = 'pc-res pc-bad'; }
    }
    function press(t) {
      if (t === '2nd') { second = !second; paint(); } else if (t === 'mode') { deg = !deg; paint(); preview(); save(); } else if (t === 'eq') calc();
      else if (t === 'AC') { just = false; setLine(''); preview(); } else if (t === 'back') back(); else if (t === 'neg') negate(); else insert(t);
    }
    function drawHist() {
      list.hidden = !hist.length;
      list.replaceChildren(...hist.map((x) => {
        const e = button('pc-he', x.e, { title: 'Use this line again' }), r = button('pc-hr', answer({ v: x.v, kind: x.k, read: x.r }, o.figs, power).replace(/, which is .*| \(a date.*/, ''), { title: 'Use this answer: ' + typed(x.v) });
        e.addEventListener('click', () => { just = false; setLine(x.e); preview(); if (!coarse) focusC(); });
        r.addEventListener('click', () => { insert(x.k === 'date' ? answer({ v: x.v, kind: 'date' }).slice(2, 21) : x.k === 'angle' ? typed(x.v) + '° ' : typed(x.v)); if (!coarse) focusC(); });
        return el('li', null, e, r);
      }));
      list.scrollTop = list.scrollHeight;
    }
    function paint() {
      advBox.hidden = !adv; advB.setAttribute('aria-expanded', String(adv)); advB.classList.toggle('on', adv); powB.setAttribute('aria-pressed', String(power)); powB.classList.toggle('on', power);
      ADV.forEach((d, i) => { const b = advKeys[i]; if (d.length === 6) { b.textContent = second ? d[3] : d[0]; b.setAttribute('aria-label', second ? d[5] : d[2]); } else if (d[1] === '2nd') { b.classList.toggle('on', second); b.setAttribute('aria-pressed', String(second)); } else if (d[1] === 'mode') { b.textContent = deg ? 'deg' : 'rad'; b.setAttribute('aria-label', deg ? 'Angles are in degrees: change to radians' : 'Angles are in radians: change to degrees'); } });
    }
    advB.addEventListener('click', () => { adv = !adv; paint(); if (!just) preview(); save(); place(); });
    powB.addEventListener('click', () => { power = !power; paint(); if (shown) outC.textContent = answer(shown, o.figs, power); drawHist(); save(); });
    inC.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); e.stopPropagation(); calc(); return; }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { if (just || (!inC.value && ON.test(e.key) && hist.length)) { e.preventDefault(); insert(e.key); } } else if (!/^(Shift|Control|Meta|Alt|Tab|Escape)$/.test(e.key)) just = false;
    });
    inC.addEventListener('input', () => { just = false; keep(); preview(); });
    paneC.addEventListener('keydown', (e) => {      // typing while one of the keys has the focus goes into the line
      if (e.target === inC || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') { e.preventDefault(); back(); focusC(); } else if (e.key === '=') { e.preventDefault(); calc(); } else if (e.key.length === 1 && e.key !== ' ') { e.preventDefault(); insert(e.key); focusC(); }
    });

    // ---- Convert
    const inV = field('pc-q', 'pc-in', { placeholder: '2.5 light-years' }), selV = el('select', { id: 'pc-to', class: 'pc-sel' });
    for (const k in KINDS) selV.append(el('optgroup', { label: KINDS[k] }, ...UNITS.filter((u) => u.kind === k).map((u) => el('option', { value: u.one }, u.many))));
    selV.value = 'km';
    const goV = button('pc-go', 'Convert'), outV = el('p', { class: 'pc-out', role: 'status' }), how = el('p', { class: 'pc-how' });
    const paneV = el('div', { class: 'pc-pane', role: 'tabpanel', id: 'pc-v', 'aria-labelledby': 'pc-tv' },
      el('label', { for: 'pc-q', class: 'pc-lab' }, 'Type a number and its unit'), inV,
      el('div', { class: 'pc-row pc-torow' }, el('label', { for: 'pc-to', class: 'pc-lab' }, 'to'), selV, goV), outV, how,
      el('p', { class: 'pc-hint' }, 'You can also type it all: 4 light-years to au. An angle such as 40° 27′ 05″ is read as it stands (also typed 40 deg 27\' 5"); “to ° ′ ″” writes one that way.'));
    let picked = false;
    function conv() {
      how.textContent = '';
      try {
        const q = readConvert(inV.value, ans);
        if (q.to) { selV.value = q.to.one; picked = true; }
        let to = unit(selV.value);
        if (to.kind !== q.from.kind && !q.to && !picked) { to = unit(DEFAULT[q.from.one]); selV.value = to.one; }
        const r = convert(q.x, q.from, to, o.figs, q.typed);
        outV.textContent = r.text; outV.className = 'pc-out'; how.textContent = r.factor;
      } catch (err) { outV.textContent = err && err.plain ? err.message : 'I cannot read that.'; outV.className = 'pc-out pc-bad'; }
    }
    // the unit typed decides what the list offers first; a choice the student made stays while it can
    inV.addEventListener('input', () => {
      let from; try { from = readConvert(inV.value, ans).from; } catch (e) { return; }
      if (from && (unit(selV.value).kind !== from.kind || (!picked && unit(selV.value) === from))) { selV.value = DEFAULT[from.one]; picked = false; }
    });
    selV.addEventListener('change', () => { picked = true; if (inV.value.trim()) conv(); });
    goV.addEventListener('click', conv);
    inV.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); conv(); } });

    // ---- the panel
    const panel = el('div', { class: 'pc-panel', id: 'pc-panel', role: 'dialog', 'aria-label': 'Calculator and unit converter' }, bar, paneC, paneV);
    panel.hidden = true; doc.body.append(btn, panel); doc.body.classList.add('pc-has', ...(o.body ? [o.body] : []));
    function pick(m, focus) {
      mode = m;
      for (const [t, p, k] of [[tC, paneC, 'c'], [tV, paneV, 'v']]) { const on = k === m; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; p.hidden = !on; }
      if (focus) { if (m === 'v' && !coarse) inV.focus({ preventScroll: true }); else if (m === 'c' && !coarse) focusC(); else (m === 'c' ? tC : tV).focus({ preventScroll: true }); }
      save(); if (!panel.hidden) place();
    }
    tC.addEventListener('click', () => pick('c', true)); tV.addEventListener('click', () => pick('v', true));
    for (const t of [tC, tV]) t.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); pick(mode === 'c' ? 'v' : 'c'); (mode === 'c' ? tC : tV).focus(); });

    // ---- where it is. P.p: the panel, where the student put it; P.b: the small button; P.s: it was made small
    const W = () => doc.documentElement.clientWidth, H = () => innerHeight, main = doc.querySelector('main'), nav = doc.querySelector('.st-nav');
    // a guide beside the planetarium's own window keeps its text to the left (body.roomy, --room): the calculator opens over that part, and can be put anywhere
    const room = () => { const r = doc.body.classList.contains('roomy') && parseInt(doc.documentElement.style.getPropertyValue('--room'), 10); return Math.min(W(), r || Infinity); };
    const put = (n, p) => { n.style.left = p.x + 'px'; n.style.top = p.y + 'px'; n.style.right = n.style.bottom = 'auto'; };
    const textEnd = () => (main ? main.getBoundingClientRect().right - (parseFloat(getComputedStyle(main).paddingRight) || 0) : 0);
    let from = null, last = null, dragging = false;
    doc.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('input, textarea') && !panel.contains(e.target)) last = e.target; });
    function place() {
      if (dragging) return;
      const body = doc.body.classList;
      if (!panel.hidden) {
        panel.classList.remove('pc-dock'); panel.style.width = '';
        const phone = innerWidth <= 560, h = () => Math.min(panel.offsetHeight, H() - 4); let over = false;
        if (P.p) { panel.style.width = Math.min(340, W() - 4) + 'px'; put(panel, inside(P.p.x, P.p.y, panel.offsetWidth, h(), W(), H())); }
        else if (phone) { panel.classList.add('pc-dock'); panel.style.left = panel.style.right = panel.style.top = panel.style.bottom = ''; }
        else if (o.body === 'pl-calc') panel.style.left = panel.style.right = panel.style.top = panel.style.bottom = '';      // the planetarium's own style sheet
        else { const b = main && beside(textEnd(), room(), H(), 0); over = !b; if (b) panel.style.width = b.w + 'px'; put(panel, inside(b ? b.x : room() - panel.offsetWidth - 14, H() - h() - 74, panel.offsetWidth, h(), W(), H())); }
        body.toggle('pc-over', over); doc.documentElement.style.setProperty('--pc-h', panel.offsetHeight + 'px');
      }
      body.toggle('pc-docked', !panel.hidden && panel.classList.contains('pc-dock'));
      if (nav) body.toggle('pc-tight', room() - textEnd() < 66);
      btn.classList.toggle('pc-small', !!P.s);
      if (P.s && P.b) put(btn, inside(P.b.x, P.b.y, 42, 42, W(), H())); else { btn.style.left = btn.style.top = btn.style.right = btn.style.bottom = ''; if (o.clear) keepClear(); }
    }
    function keepClear() {
      const x = doc.getElementById(o.clear), r = x && !x.hidden && x.offsetWidth ? x.getBoundingClientRect() : null; if (!r) return;
      if ((innerWidth > 560 || doc.body.classList.contains('ac-dock')) && r.left >= btn.offsetWidth + 14) { btn.style.right = Math.round(innerWidth - r.left + 8) + 'px'; btn.style.bottom = Math.max(4, Math.round(H() - r.bottom + (r.height - btn.offsetHeight) / 2)) + 'px'; }
      else btn.style.bottom = Math.round(H() - r.top + 8) + 'px';
    }
    /** The question it is opened for is not left under it, from its box to its Check button: the page scrolls, the box does not change. With no
     *  box chosen yet, that is the first open question on the screen (a tester found Check covered on a phone, 2026-12-27). */
    function uncover(i) {
      const qs = '[data-aq]:not(.done)', rect = (n) => n.getBoundingClientRect();
      if (!i || !i.isConnected || i.closest('#pc-panel') || i.closest('[data-aq].done')) i = [...doc.querySelectorAll(qs)].map((q) => q.querySelector('.aq-num, .choices, .aq-body')).find((n) => n && rect(n).bottom > 0 && rect(n).top < H());
      if (!i) return;
      const q = i.closest('[data-aq]'), end = (q && q.querySelector('.aq-actions')) || i, a = rect(i), top = a.top, bottom = Math.max(a.bottom, rect(end).bottom), b = rect(panel);
      const side = q ? rect(q) : a; if (side.right < b.left || side.left > b.right || bottom < b.top - 8 || top > b.bottom + 8) return;
      if (b.top >= H() - b.bottom) scrollBy({ top: Math.min(bottom - b.top + 14, top - 8) });      // above it: all of it if there is room, else from the box on
      else scrollBy({ top: top - b.bottom - 14 });                                                  // it was put at the top: below it
    }
    const isOpen = () => !panel.hidden, seen = (n) => n && n.isConnected && n.getClientRects().length > 0;
    function open(i) {
      from = i && i.nodeType ? i : last; P.s = false; panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); doc.body.classList.add('pc-open');
      place(); drawHist(); pick(mode, true); inC.scrollLeft = inC.scrollWidth; uncover(from); savePlace();
    }
    function close(back_, small) {
      if (small) { const r = panel.getBoundingClientRect(); P.s = true; P.b = { x: r.right - 44, y: r.top }; } else { P.s = false; delete P.b; }
      panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); doc.body.classList.remove('pc-open'); savePlace(); place();
      if (back_) { const to = [from, o.home, btn, doc.querySelector('.pc-nav')].find(seen); if (to) to.focus({ preventScroll: true }); }
    }
    let dragged = 0;
    btn.addEventListener('click', (e) => { if (e.detail > 0 && Date.now() - dragged < 400) return; if (isOpen()) close(true); else open(); });
    shut.addEventListener('click', () => close(true)); mini.addEventListener('click', () => close(true, true));
    const esc = (e) => { if (e.key !== 'Escape' || e.defaultPrevented || !isOpen()) return; e.preventDefault(); e.stopPropagation(); close(panel.contains(doc.activeElement), true); };
    panel.addEventListener('keydown', esc); doc.addEventListener('keydown', esc);

    function drags(handle, thing, done) {
      let d = null;
      handle.addEventListener('pointerdown', (e) => { if (e.button || (handle !== btn && e.target.closest('.pc-x, .pc-tab'))) return; const r = thing.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height, x0: e.clientX, y0: e.clientY, id: e.pointerId }; });
      addEventListener('pointermove', (e) => {      // on the window: a fast drag is off the bar before it is caught
        if (!d || e.pointerId !== d.id) return;
        if (!d.on) {
          if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
          d.on = dragging = true; try { handle.setPointerCapture(d.id); } catch (x) { /* gone */ }
          if (thing === panel) { const w = Math.min(340, W() - 4); panel.classList.remove('pc-dock'); panel.style.width = w + 'px'; d.x = d.x / d.w * w; d.w = w; d.h = panel.offsetHeight; doc.body.classList.remove('pc-docked', 'pc-over'); panel.classList.add('pc-drag'); }
        }
        d.p = inside(e.clientX - d.x, e.clientY - d.y, d.w, Math.min(d.h, H() - 4), W(), H()); put(thing, d.p);
      });
      const up = (e) => { if (!d || e.pointerId !== d.id) return; const q = d; d = null; dragging = false; panel.classList.remove('pc-drag'); if (q.on) { dragged = Date.now(); done(q.p); savePlace(); place(); } };
      addEventListener('pointerup', up); addEventListener('pointercancel', up); handle.addEventListener('lostpointercapture', (e) => { if (e.target === handle) up(e); });      // (a finger is first held by the button under it)
    }
    drags(bar, panel, (p) => { P.p = p; }); drags(btn, btn, (p) => { P.s = true; P.b = p; });
    bar.addEventListener('dblclick', (e) => { if (e.target.closest('.pc-x, .pc-tab')) return; delete P.p; savePlace(); place(); });      // back to its first place
    grip.addEventListener('keydown', (e) => { const q = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!q) return; e.preventDefault(); e.stopPropagation(); const r = panel.getBoundingClientRect(), s = e.shiftKey ? 80 : 20; P.p = inside(r.left + q[0] * s, r.top + q[1] * s, Math.min(r.width, 340), Math.min(r.height, H() - 4), W(), H()); savePlace(); place(); });
    addEventListener('resize', place); new MutationObserver(() => requestAnimationFrame(place)).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    if (globalThis.ResizeObserver) { const see = new ResizeObserver(() => place()); see.observe(panel); const x = o.clear && doc.getElementById(o.clear); if (x) see.observe(x); }
    // a stepped guide with no margin: the round button would lie on the text, so the guide's own bar has a button instead
    if (nav) { const b = button('mini pc-nav', 'Calculator'); b.addEventListener('click', () => open()); nav.append(b); doc.body.classList.add('pc-hasnav'); }
    paint(); drawHist(); pick(mode); place();
    const handle = { open, close, isOpen, btn, panel, place, press, get line() { return inC.value; }, get answer() { return outC.textContent; }, get state() { return P; } };
    globalThis.calcMove = handle;      // guide/doing.js: “Open the calculator” beside a box the student works out
    return handle;
  }
})();
