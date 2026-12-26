#!/usr/bin/env python3
"""tools/guide/sync_shell.py: the stepped-guide shell is written in ONE place, the course repository (intro-astronomy/frontier/shell).
This folder holds a copy, tools/guide/shell/, because this site is public and that one is not.

  python3 tools/guide/sync_shell.py            take the shell again from the course repository
  python3 tools/guide/sync_shell.py --check    is the copy still what was taken, and has the shell there changed since? (exit 1 if so)

Never edit tools/guide/shell/ by hand: tools/guide/build.py stops when a file there is not what SOURCE.json says. A change goes into the
course repository's shell, then this script is run. The few things this site needs otherwise are the PATCHES below; each must still
fit the text it changes, or the script stops. Offer them to the course repository's shell: when it has them, delete them here.
Only code is copied. Guides with real answers, KEY.md files and notes for the instructor stay in the private repository."""
import hashlib, json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); TO = os.path.join(HERE, 'shell')
FROM = os.environ.get('SHELL_SOURCE') or next((p for p in (os.path.join(HERE, *['..'] * 4, 'intro-astronomy', 'frontier', 'shell'), '/Users/hoppese/Documents/GitHub/intro-astronomy/frontier/shell') if os.path.isdir(p)), None)
FILES = ['build.py', 'guide.js', 'link.js', 'guide.css', 'tests/guide.test.js', 'tests/link.test.js']
SAFE = """SAFETY = {
 'sun': '<b>Sun safety</b> Never look straight at the Sun, and never point binoculars, a telescope or a camera at it. By day you only look at shadows and spots of light.',
 'day': '<b>Sun safety</b> Never look straight at the Sun, and never point binoculars, a telescope or a camera at it.',
 'screen': '<b>Sun safety</b> This activity is on the screen only. Never look straight at the real Sun, and never point binoculars, a telescope or a camera at it. A real eclipse or transit needs special solar viewers.',
 'scope': '<b>Solar telescope safety</b> Only your professor sets up and moves the solar telescope. Before anyone looks, your professor checks the filter on the front and caps or removes the finder. Never look at the Sun through binoculars or another telescope, and never put a phone to the eyepiece without your professor. Never look straight at the Sun.'}
"""
NOTE = '.safety { margin: 14px 0; padding: 10px 16px; border: 1px solid var(--note-line, #c9d8ea); border-radius: 10px; background: var(--note, #eef3f9); } .safety b { display: block; } .safety[data-safety="scope"] { background: var(--warn, #fbf0e6); border-color: var(--warn-line, #ecc9a3); }'
PATCHES = {'build.py': [
    # the safety note, in two levels (Seth, 2026-12-26: a standard warning is enough; telescopes are the greater danger): sun, day and screen are short and calm; scope is firmer
    (("SAFETY = {\n", "def safety(arg"), SAFE),
    ('aria-label="Safety: protect your eyes"', 'aria-label="Sun safety"'),
    ("or press <b>Send a picture</b> on the page you measured on, or paste a screenshot here", "or paste a screenshot here"),
    # one: the row is for one object (the first reading names it); name: the box that shows that name; mean: every further reading is averaged in
    ("'again', 'sameref')", "'again', 'sameref', 'one', 'name', 'mean')"),
    # agree=w,0.1 words: two ways to the same number. When they are further apart than that, the words are said under the box
    ("|not|in|claim|site)=", "|not|in|claim|site|agree)="),
], 'guide.js': [
    # these guides use one planetarium activity through several parts: a reading goes to the part that is open now, whichever part opened the planetarium
    ("(m.lab === LAB && m.step === steps[k].id && k === cur)", "(m.lab === LAB && k === cur)"),
    # ---- one object to a row, one star to a table (2026-12-26): a reading is filed by what it was measured ON, never by its place in the queue
    # one: a numbered row belongs to the object of its first reading. name: that object's name is written in the row.
    ("""  const alike = (m, i) =>""", r"""  const ones = (r) => $$('.fld[data-one]', r), starOf = (r) => { const b = ones(r).find((x) => how(x) && how(x).o); return b ? how(b).o.split('|')[0] : ($$('.fld[data-name]', r).map((x) => x.value.trim())[0] || ''); };
  /** Rows of one object each that still lack a reading, in words: “Row 1 is 39 Cnc: its R counts are still missing.” */
  const gaps = (i) => (i.dataset.one == null ? [] : $$('tbody tr', rowOf(i).closest('table')).filter((r) => r !== rowOf(i)).map((r) => [r, ones(r).filter((x) => !x.value.trim())]).filter(([r, l]) => l.length && l.length < ones(r).length).map(([r, l]) => `${/^\d/.test(r.cells[0].textContent.trim()) ? 'Row ' : ''}${r.cells[0].textContent.trim()} is ${starOf(r) || 'typed by hand'}: its ${l.map((x) => label(x).replace(/^.*?: /, '')).join(' and ')} ${l.length > 1 || /s$/.test(label(l[0])) ? 'are' : 'is'} still missing.`));
  const alike = (m, i) =>"""),
    ("    const tr = rowOf(i);\n    if (tr) {", r"""    const tr = rowOf(i);
    if (tr && d.one != null && obj.length && numbered(i)) {
      const rs = $$('tbody tr', tr.closest('table')).filter((r) => /^(\d*|your own \d+)$/i.test(r.cells[0].textContent.trim())), its = (r) => { const b = ones(r).find((x) => how(x) && how(x).o); return b ? how(b).o.split('|')[0] === obj[0] : !!starOf(r) && obj.some((o) => hit(starOf(r), o)); }, own = rs.find(its);
      if (own === tr) s += 4; else if (own) return no(`${on} is in row ${own.cells[0].textContent.trim()}`); else if (ones(tr).some((x) => x.value.trim())) return no(`It is a reading of ${on}, and this row is ${starOf(tr) ? 'for ' + starOf(tr) : 'typed by hand'}`);
    }
    if (tr) {"""),
    ("    const w = i.dataset.of && F[i.dataset.of];", "    const nm = i.dataset.one != null && rowOf(i) && rowOf(i).querySelector('.fld[data-name]'); if (nm && !nm.value.trim() && m.object) set(nm, m.object, from);\n    const w = i.dataset.of && F[i.dataset.of];"),
    # a pair (Jupiter and a moon) names the thing the activity is not about: jupiter-mass, “Io”
    ("{ set(w, m.object, from); }", "{ set(w, things(m).find((o) => !plainName(LAB).startsWith(plainName(o))) || m.object, from); }"),
    ("}. You can change it.`); else if (got.length) tell", "}${got[0].mean ? `, which is now the average of ${got[0].mean} readings` : ''}. You can change it.`, ...gaps(got[0].i)); else if (got.length) tell"),
    # mean: further readings of the same star are averaged in the box
    ("      const twice_ = old.find(", "      const mn = !empty.length && w.find((x) => x.i.dataset.mean != null && how(x.i)); if (mn) { const h = how(mn.i), l = h.a || [[h.t, exactly(mn.i)]]; if (l.some(([t]) => Math.abs(t - sec(m)) < 1)) return { m, k, here: true, i: mn.i }; l.push([sec(m), mn.p.value]); fill(mn.i, { ...mn.p, value: l.reduce((a, b) => a + b[1], 0) / l.length }, from, m); M.how[mn.i.dataset.f] = JSON.stringify({ ...how(mn.i), a: l }); return { m, k, i: mn.i, mean: l.length }; }\n      const twice_ = old.find("),
    # VIEW: one set of boxes used for several stars. Each star keeps its own numbers; a reading of another star is questioned, and can change the table to it
    ("how: obj(o.how), pic: obj(o.pic) }; }", "how: obj(o.how), pic: obj(o.pic), view: obj(o.view) }; }"),
    ("how: M.how, pic: M.pic };", "how: M.how, view: M.view, pic: M.pic };"),
    ("  // what the page says about one box: k is", r"""  $$('select[data-view]').forEach((s) => {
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
  // what the page says about one box: k is"""),
    ("    items.append(li); li.scrollIntoView({ block: 'nearest' });\n  }\n  /** Which box?", "    const vw = x.i.dataset.of && F[x.i.dataset.of], to = vw && vw.view && vw.view.find(things(o.m)); if (to && to !== vw.value) { li.lastChild.remove(); li.append(btn(`Change the table to ${to}, and put it there`, () => { li.remove(); vw.view.to(to); receive([o.m], from); })); }\n    if (/not in this table$/.test(o.why)) li.lastChild.remove();\n    items.append(li); li.scrollIntoView({ block: 'nearest' });\n  }\n  /** Which box?"),
    # the planetarium opens at the step of its activity that goes with this part
    ("`#lab=${encodeURIComponent(LAB)}&step=${encodeURIComponent(steps[cur].id)}`", "`#lab=${encodeURIComponent(LAB)}&step=${encodeURIComponent(steps[cur].id)}${steps[cur].dataset.at ? '&at=' + steps[cur].dataset.at : ''}`"),
    # a faint star is renamed a few seconds after the click, when Gaia answers (“Gaia DR3 star, G 11.42”, then “Gaia DR3 4596…”): its B, G and R counts went into two rows.
    # Its catalog place comes with the reading (extra.place) and says it is the same star: one name for it in the whole guide, the full one as soon as there is one
    ("  function fill(i, p, from, m) {", r"""  const close = (a, b) => Math.hypot(((a[0] - b[0] + 540) % 360 - 180) * Math.cos(a[1] * Math.PI / 180), a[1] - b[1]) < 2 / 3600, brief = (n) => /^Gaia DR3 star, G /.test(n);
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
  function fill(i, p, from, m) {"""),
    ("l: m.label, ...(m.extra.fx", "l: m.label, ...placed(m), ...(m.extra.fx"),
    ("    if (twice(m, raw)) return false;", "    if (twice(m, raw)) return false; known(m);"),
    ("if (fresh.length) receive(fresh, 'the clipboard');", "if (fresh.length) receive(fresh.map(known), 'the clipboard');"),
    # rows that were split before (saved without a place): asked about, never joined without a yes
    ("  // links to the graph page and the planetarium open beside", r"""  // one faint star in two rows, from before its two names were known to be one star
  $$('.grid').forEach((g) => {
    const l = $$('tbody tr', g).filter((r) => ones(r).length), star = (r) => { const b = ones(r).find((x) => how(x)); return b && !how(b).p ? starOf(r) : ''; }, no_ = (r) => r.cells[0].textContent.trim();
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
  // links to the graph page and the planetarium open beside"""),
    # “Line up on” in the Two observers card: a shift against the stars is another number than a shift against the Sun's disk
    ("  const setting = (i, fx) => {", "  const suns = (on) => (on ? 'the Sun’s disk' : 'the stars');\n  const setting = (i, fx) => {"),
    ("return q ? `${FX[q[0]]} was", "return q && q[0] === 'sunDisk' ? `“Line up on” was set to ${suns(fx.sunDisk)} when it was measured. In the Two observers card, set “Line up on” to ${suns(!fx.sunDisk)}, then measure again` : q ? `${FX[q[0]]} was"),
    ("    if (/not in this table$/.test(o.why)) li.lastChild.remove();", "    if (/(not in this table|then measure again)$/.test(o.why)) li.lastChild.remove();"),
    # “9.94e-5”, typed or worked out, is shown as 0.0000994 (it read “9.94e − 5”)
    ("[a-z,]/i.test(t) && t && parse(t) === v ? t", "[a-z,]/i.test(t) && t && !/\\de[+-]?\\d/i.test(t) && parse(t) === v ? t"),
    # “Divide by the continuum” in the Spectrograph moves the peak
    ("refraction: 'Refraction' };", "refraction: 'Refraction', flat: 'Divide by the continuum' };"),
    ("return q && q[0] === 'sunDisk' ?", "return q && q[0] === 'flat' ? `“Divide by the continuum” was ${fx.flat ? 'ticked' : 'not ticked'} when it was read. ${fx.flat ? 'Take the tick away' : 'Tick it'} in the Spectrograph card, then measure again` : q && q[0] === 'sunDisk' ?"),
    # a day typed month first (March 18, 2027 or 3/18/2027) is a day too: a reading can be tied to it (at=date), and a link can open the planetarium on it (t={date}, at noon)
    ("    const m = /^([+-]?\\d{1,6})-(\\d{1,2})-(\\d{1,2})[ T,]+", "    const w = /^(?:[A-Z][a-z]+day,? +)?([A-Z][a-z]{2,8})\\.? +(\\d{1,2})(?:st|nd|rd|th)?,? +(\\d{4})$/i.exec(t), n = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4}|\\d{2})$/.exec(t), mo = w ? ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'].findIndex((x) => x.startsWith(w[1].toLowerCase().replace(/^sept$/, 'sep'))) : n ? n[1] - 1 : -1;\n    if (mo >= 0 && mo < 12) { const q = w || n, d = new Date(Date.UTC(+q[3] < 100 ? 2000 + +q[3] : +q[3], mo, +q[2], 12)); return d.getUTCMonth() === mo ? { s: d.getTime() / 1000, abs: true, day: true } : null; }\n    const m = /^([+-]?\\d{1,6})-(\\d{1,2})-(\\d{1,2})[ T,]+"),
    ("` : `${words(m)}. It was read at another moment than ${nm(a[0])}`; };", "` : (boxTime(i, a[0]) || {}).day ? `${words(m)}. It was read on ${dayOf(m.time)}, and ${nm(a[0])} is another day. Set the planetarium to your day, then send it again` : `${words(m)}. It was read at another moment than ${nm(a[0])}`; };"),
    ("(s, p, q) => { const b = F[p || q],", "(s, p, q) => { const b = F[p || q], d_ = b && b.dataset.text != null && when(b.value); if (d_ && d_.abs) return s.replace(/=.*/, '=' + new Date((d_.s + (d_.day ? 18000 : 0)) * 1000).toISOString().slice(0, 16) + 'Z'); const"),
    # doing and reading, told apart; the calculator that moves (Seth, 2026-12-26). FOR THE COURSE'S SHELL TOO: take tools/guide/doing.py (build: captions(), steps(), will()), guide/doing.js + doing.css
    # and guide/calc-move.js + calc-move.css as they are (they use only the shell's own classes), and the three small changes here, which give them what they need
    ("days[tr.rowIndex - 1]", "days[tr.sectionRowIndex]"),
    ("window.labGuide = { go, arrive,", "window.labGuide = { go, arrive, need, label, steps,"),
    ("say.textContent = 'Numbers you send land in the shaded boxes. You can always type them yourself. ' + back();", "say.textContent = 'Numbers you send land in the shaded boxes. ' + back(); dispatchEvent(new Event('labguide'));"),
    # the sum that is still to be done names what it gives, and its numbers keep their units: "Angular diameter = 360° × 124 s ÷ 88,900 s" (never its result)
    ("  function spell(f, get, typed) {", "  function spell(f, get, typed, units) {"),
    (".map((x) => show(x)).join(', ') : num(n); })", ".map((x) => show(x)).join(', ') : num(n) + (units ? units(n) : ''); })"),
    ("if (!t) return { k: '', t: line + '…' };", r"if (!t) { const plain_ = !/\^|[a-z]\(/i.test(f), u_ = (q) => { const b = near(i)(q), u = b && b.dataset.unit; return !u || /\s/.test(u) || !/^[\d.,\s+-]+$/.test(b.value) || g(q) < 0 ? '' : /^[°′″%]$/.test(u) ? u : ' ' + u; }, own_ = i.closest('.grid') ? '' : label(i) + ' = '; return { k: '', t: own_ + spell(d.unit === '°' ? f.replace(/^360 \*/, '360° *') : f, g, (q) => (near(i)(q) || {}).value, plain_ ? u_ : null) + (own_ ? '' : ' = …') }; }"),
    ("if (!Number.isFinite(v)) return { k: 'wait', t: 'Your numbers will appear here when the boxes it needs are filled in.' };", "if (!Number.isFinite(v)) return { k: 'wait', t: '' };"),
    ("about(F[h.dataset.for]); put(w ? [w] : []);", "about(F[h.dataset.for]); put(w && w.t ? [w] : []);"),
    # ---- a reading that was sent is never lost without a word, and never filed as something it is not (Seth's run of eclipse-timing, 2026-12-26: the shadow's radius, sent, was
    # asked about in a box out of sight; then it was typed into the Moon's box, whose range took it). FOR THE COURSE'S SHELL TOO.
    # what is wrong with a number for a box, by the box's own range (min=, max=) or a known slip (unlike=): asked BEFORE a sent number is filed, not only after
    ("  function weigh(m, x) {", r"""  function outside(i, n) {
    const d = i.dataset; if (d.text != null || !Number.isFinite(n)) return '';
    const u = /^(.*?),([\d.]+) +(.*)$/.exec((d.unlike && !d.unlike.includes(';') ? d.unlike : '').trim()), v = u ? work(u[1], getter(i)) : NaN; if (Number.isFinite(v) && Math.abs(n - v) <= u[2] * Math.abs(v)) return u[3];
    for (const [o, s] of [['min', -1], ['max', 1]]) if (d[o]) { const [, a, w] = /^(\S+) *(.*)$/.exec(d[o]); if ((n - Number(a)) * s > 0) return w || `${show(n)}${d.unit ? ' ' + d.unit : ''} cannot be right for “${label(i)}”`; }
    return '';
  }
  function weigh(m, x) {"""),
    # hard: it cannot be what this box asks for, so there is no “put it there anyway”. near: the box is for this very object, so its reason is the one to give
    ("m.label, no = (why) => ({ s: -1, why });", "m.label, no = (why, z) => ({ s: -1, why, ...z });"),
    ("    if (d.not && obj.some(", r"""    const of_ = own1(i, 'of'), its = !of_ || F[of_[0]] || of_[0] === 'row' || of_.some((q) => obj.some((o) => hit(q, o)));
    if (m.kind === 'separation' && m.object && m.object === m.object2 && /\bcenter\b/.test(m.label) && /\bedge\b/.test(m.label)) return no(`This goes from the center of ${/^(sun|moon)$/i.test(m.object) ? 'the ' + m.object : /umbra$/i.test(m.object) ? 'the ' + m.object.toLowerCase() : m.object} to one edge: that is half the width. Click one edge, then the opposite edge, straight across`, { hard: true, near: its });
    if (m.kind === 'separation' && m.object && m.object === m.object2 && !/\bedge\b/.test(m.label) && !/sky point/i.test(m.object) && !(of_ && of_.filter((q) => hit(q, m.object)).length > 1)) return no(`Both clicks took ${/^(sun|moon)$/i.test(m.object) ? 'the ' : ''}${m.object}. Zoom in, then click the two things one after the other`, { hard: true, near: its });
    if (d.not && obj.some("""),
    ("'This box asks for a width, from one edge to the other' : e ?", "'This box asks for a width, from one edge to the opposite edge' : e ?"),
    ("Zoom in and click nearer the middle');", "Zoom in and click nearer the middle', { hard: true, near: its });"),
    ("filter((w, k, a) => a.indexOf(w) === k).join(' and ')}`); s += 2; }", "filter((w, k, a) => a.indexOf(w) === k).join(' and ')}`, { hard: m.kind === 'separation' }); s += 2; }"),
    ("    // moments that come in an order: second contact, third contact\n", "    if (m.kind !== 'time' && !x.p.words) { const c = L.convert(x.p.value, x.p.unit, d.unit), w = c && outside(i, c.value); if (w) return no(w, { near: its }); }\n    // moments that come in an order: second contact, third contact\n"),
    ("const x = all.find((q) => q.i.value.trim() === '') || all[0]; ask = { m, k, w: [x], off: true, why: x.why };", "const by = all.filter((q) => q.near), l = by.length ? by : all, x = l.find((q) => q.i.value.trim() === '') || l[0]; ask = { m, k, w: [x], off: true, why: x.why, hard: x.hard };"),
    # what the guide did with each sending, by its number: the planetarium reads it and says it beside its button (it listens for nothing)
    ("  const putIn = (x) =>", r"""  const receipts = new Map(); let told = null, newsT = 0;
  const receipt = (raw, ok, text) => { const id = raw && raw.extra && raw.extra.id; if (typeof id === 'string') { receipts.set(id, { ok, text }); if (receipts.size > 200) receipts.delete(receipts.keys().next().value); } };
  /** Something arrived: the line of the tray stays in sight wherever the student is on the page, and a question until it is answered. */
  const news = () => { tray.classList.add('news'); clearTimeout(newsT); newsT = setTimeout(() => (items.children.length ? news() : tray.classList.remove('news')), 15000); };
  const stop_ = (t) => t + (/[.?!]$/.test(t) ? '' : '.');
  const putIn = (x) =>"""),
    ("const x = o.w[0], li = el('li', { class: 'ask odd' });\n", r"""const x = o.w[0], li = el('li', { class: 'ask odd' });
    if (o.hard) { told = { ok: false, text: `Not accepted: ${stop_(o.why)}` }; li.classList.add('hard'); li.append(el('span', {}, `${words(o.m)}. Not accepted: ${stop_(o.why)}`), btn('OK', () => { li.remove(); say.textContent = 'Left out.'; paint(); })); items.append(li); news(); return; }
    told = { ok: false, text: `Not filed yet: ${stop_(o.why)} The guide asks what to do with it.` };
"""),
    ("`${words(o.m)}. ${o.why}.`), btn('Leave it out'", "`${words(o.m)}. ${stop_(o.why)}`), btn('Leave it out'"),
    ("$/.test(o.why)) li.lastChild.remove();\n    items.append(li); li.scrollIntoView({ block: 'nearest' });", "$/.test(o.why)) li.lastChild.remove();\n    items.append(li); news();"),
    ("    items.append(li); li.scrollIntoView({ block: 'nearest' });\n  }\n  function picture", r"""    { const o = ask[0], x = o.w[0], v = x.i.value.trim(); told = { ok: false, text: o.w.length === 1 && v ? `Not filed yet: “${full(x.i)}” in the guide already holds ${v}. The guide asks: keep it, or replace it?` : 'Not filed yet: the guide asks which box it is for.' }; }
    items.append(li); news();
  }
  function picture"""),
    ("    for (const o of odd) { mismatch(o, from); tell.push('This one may not belong in this part. Look below.'); }", "    for (const o of odd) { mismatch(o, from); tell.push(o.hard ? 'A reading was not accepted.' : 'This one may not belong in this part.'); }"),
    ("tell.push('Choose below where it goes.');", "tell.push(ask.every((o) => o.w.every((x) => x.i.value.trim())) ? 'There is a number in that box already.' : 'Choose where it goes.');"),
    ("    say.textContent = tell.join(' '); refresh(); save();\n  }\n  const free", r"""    const w_ = got.length === 1 && about(got[0].i), bad_ = w_ && BAD[w_.k] ? ` But look at it: ${w_.t}` : '';
    told = told || { ok: !!(got.length || out.some((o) => o.here)) && !bad_, text: got.length === 1 ? `Sent: it is in “${full(got[0].i)}” in the guide${inPart(got[0].k)}.${bad_}` : (none.length && !items.children.length ? 'Not accepted: ' : '') + tell.join(' ') };
    say.textContent = tell.join(' '); news(); refresh(); save();
  }
  const free"""),
    ("    if (!m.extra.key) { receive([m], from); return true; }", "    if (!m.extra.key) { told = null; receive([m], from); receipt(raw, !!told && told.ok, told ? told.text : say.textContent); return true; }"),
    ("if (arrive(e.data, nameOf(e.data)) && e.origin === location.origin", r"""const o_ = L.clean(e.data); if (o_ && o_.lab && o_.lab !== LAB) { const w = 'Not accepted: the planetarium was opened by another guide. Open it with the button of this guide, then send again.'; receipt(e.data, false, w); say.textContent = w; tray.hidden = false; news(); return; }
    if (arrive(e.data, nameOf(e.data)) && e.origin === location.origin"""),
    ("got = out.filter((o) => o.i), odd", "got = out.filter((o) => o.i && !o.here), odd"),      # “went into” and “is already in the guide” were both said
    # the same reading in the unit of the box beside it: “1.3243 deg = 79.458′”, else it cannot be compared with the number that is there
    ("  const receipts = new Map();", r"""  const wordsIn = (m, x) => { const c = x && !x.p.words && m.kind !== 'time' ? L.convert(x.p.value, x.p.unit, x.i.dataset.unit) : null, u = x && x.i.dataset.unit; return words(m) + (c && c.changed ? ` = ${neat(x.i, x.p, c)}${/^[°′″]$/.test(u) ? '' : ' '}${u}` : ''); };
  const receipts = new Map();"""),
    ("el('span', {}, `${words(o.m)}${inPart(o.k)}. ${o.why ?", "el('span', {}, `${wordsIn(o.m, o.w[0])}${inPart(o.k)}. ${o.why ?"),
    ("`${words(o.m)}. ${stop_(o.why)}`), btn('Leave it out'", "`${wordsIn(o.m, x)}. ${stop_(o.why)}`), btn('Leave it out'"),
    # a copied reading can be pasted anywhere on the page, not only in the small box at the top
    ("  // the other window covers the right side of this one", r"""  doc.addEventListener('paste', (e) => { const t = e.clipboardData ? e.clipboardData.getData('text/plain') : ''; if (e.target === ptext || !/^\s*ASTROLAB1\s*\S{20,}/.test(t)) return; e.preventDefault(); e.stopImmediatePropagation(); ptext.value = t; tray.hidden = false; pgo.click(); news(); }, true);

  // the other window covers the right side of this one"""),
    # a question that is not answered yet stays when the student looks at another part
    ("if (k !== cur) items.replaceChildren(); cur = k;", "if (k !== cur) { items.querySelectorAll('li:not(.ask), li.hard').forEach((x) => x.remove()); if (!items.children.length) tray.classList.remove('news'); } cur = k;"),
    ("need, label, steps,", "need, label, steps, receipts,"),
    # agree=
    ("return { k, t: line + { good:", "const ag = k === 'good' && /^(\\S+?),([\\d.]+) +(.*)$/.exec(d.agree || ''), av = ag ? g(ag[1]) : NaN; if (Number.isFinite(av) && Math.abs(v - av) > ag[2] * Math.abs(av)) return { k: 'miss', t: `${line}${t}. ${ag[3]}` }; return { k, t: line + { good:"),
], 'guide.css': [
    ('.tray li.ask {', '.tray.news { position: sticky; top: 0; z-index: 30; box-shadow: 0 3px 10px rgba(0, 0, 0, 0.18); } .tray li.ask {'),
    ((".safety { margin: 14px 0; padding: 10px 18px 12px; border: 4px solid #b00020;", "\n"), NOTE),
], 'link.js': [
    # the public page names no preview address: a guide that is being tried out (http) reads a planetarium on its own host, whatever the port
    (("  const PREVIEW = ", "  const MAX"), "  const HTTP = /^http:\\/\\/([\\w.-]+)(:\\d{1,5})?$/, host = (o) => (HTTP.exec(String(o)) || [])[1];      // a page that is being tried out, never the published one\n"),
    ("(PREVIEW.test(origin) && PREVIEW.test(here))", "(!!host(origin) && host(origin) === host(here))"),
    ("['aberration', 'parallax', 'properMotion', 'lightTime', 'refraction'].filter", "['aberration', 'parallax', 'properMotion', 'lightTime', 'refraction', 'sunDisk', 'flat'].filter"),
    ("      if (str(m.extra.row, 60))", "      for (const k of ['place', 'place2']) if (Array.isArray(m.extra[k]) && m.extra[k].length === 2 && m.extra[k].every((x) => num(x) !== null)) out.extra[k] = m.extra[k].slice();      // where a faint star is: it keeps its place when its name changes\n      if (str(m.extra.row, 60))"),
], 'tests/link.test.js': [
    (("pre = '", ";\n"), "pre = 'http://preview.test:8877'"), (("for (const o of [pub, pre, ", "]) A.ok(L.originOk(o, pre)"), "for (const o of [pub, pre, 'http://preview.test:8112', 'http://preview.test'"), (("A.ok(!L.originOk('http", "));"), "A.ok(!L.originOk('http://preview.test', pub"),
    (("'https://evil.com', 'http", ", 'null', ''"), "'https://evil.com', 'http://preview.test.evil.com', 'http://preview.tests:80', 'https://preview.test'"),
]}
sha = lambda b: hashlib.sha256(b).hexdigest()
def source(): return {f: open(os.path.join(FROM, f), 'rb').read() for f in FILES}
def own():
    """Is the copy exactly what was taken? [] or the files that are not."""
    s = json.load(open(os.path.join(TO, 'SOURCE.json'), encoding='utf8'))
    return [f for f in FILES if sha(open(os.path.join(TO, f), 'rb').read()) != s['copy'][f]]
if __name__ == '__main__':
    if '--check' in sys.argv:
        bad = own(); s = json.load(open(os.path.join(TO, 'SOURCE.json'), encoding='utf8'))
        for f in bad: print(f'edited here by hand: shell/{f}')
        if not FROM: print('the course repository is not on this computer: only the copy itself was checked')
        else:
            now = source(); new = [f for f in FILES if sha(now[f]) != s['source'][f]]
            for f in new: print(f'changed in the course repository since {s["commit"][:7]}: {f}. Run tools/guide/sync_shell.py')
            bad += new
        print('shell: ' + ('NOT up to date' if bad else f'the copy matches intro-astronomy {s["commit"][:7]}')); sys.exit(1 if bad else 0)
    if not FROM: sys.exit('intro-astronomy/frontier/shell not found (set SHELL_SOURCE)')
    git = lambda *a: subprocess.run(['git', '-C', FROM, *a], capture_output=True, text=True).stdout.strip()
    if git('status', '--short', '--', '.'): sys.exit('the shell in the course repository has changes that are not committed: commit them first, so that SOURCE.json can name a commit')
    src = source(); out = dict(src)
    for f, ps in PATCHES.items():
        t = out[f].decode('utf8')
        for a, b in ps:
            if isinstance(a, tuple):      # from the first words up to (not with) the second
                if t.count(a[0]) != 1 or a[1] not in t.split(a[0], 1)[1]: sys.exit(f'{f}: a patch of this site no longer fits: {a[0][:70]}…')
                a = a[0] + t.split(a[0], 1)[1].split(a[1], 1)[0]
            if t.count(a) != 1: sys.exit(f'{f}: a patch of this site no longer fits: {a[:70]}…')
            t = t.replace(a, b)
        out[f] = t.encode('utf8')
    for f, b in out.items():
        os.makedirs(os.path.dirname(os.path.join(TO, f)), exist_ok=True); open(os.path.join(TO, f), 'wb').write(b)
    json.dump({'note': 'A copy. Do not edit: see tools/guide/sync_shell.py', 'from': 'intro-astronomy/frontier/shell', 'commit': git('log', '-1', '--format=%H', '--', '.'),
               'source': {f: sha(src[f]) for f in FILES}, 'copy': {f: sha(out[f]) for f in FILES}}, open(os.path.join(TO, 'SOURCE.json'), 'w', encoding='utf8'), indent=1)
    print('shell copied from', git('log', '-1', '--format=%h %s', '--', '.'))
