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
    ("or press <b>Send a picture</b> on the page you measured on, or paste a screenshot here", "or paste a screenshot here"),
    # one: the row is for one object (the first reading names it); name: the box that shows that name; mean: every further reading is averaged in
    ("'again', 'sameref')", "'again', 'sameref', 'one', 'name', 'mean')"),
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
    ("    if (/not in this table$/.test(o.why)) li.lastChild.remove();\n    items.append(li); news();", "    const vw = x.i.dataset.of && F[x.i.dataset.of], to = vw && vw.view && vw.view.find(things(o.m)); if (to && to !== vw.value) { li.lastChild.remove(); li.append(btn(`Change the table to ${to}, and put it there`, () => { li.remove(); vw.view.to(to); receive([o.m], from); })); }\n    if (/not in this table$/.test(o.why)) li.lastChild.remove();\n    items.append(li); news();"),
    # the planetarium opens at the step of its activity that goes with this part
    ("`#lab=${encodeURIComponent(LAB)}&step=${encodeURIComponent(steps[cur].id)}&part=${cur + 1}`", "`#lab=${encodeURIComponent(LAB)}&step=${encodeURIComponent(steps[cur].id)}&part=${cur + 1}${steps[cur].dataset.at ? '&at=' + steps[cur].dataset.at : ''}`"),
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
    # “Divide by the continuum” in the Spectrograph moves the peak
    ("refraction: 'Refraction' };", "refraction: 'Refraction', flat: 'Divide by the continuum' };"),
    ("return q && q[0] === 'sunDisk' ?", "return q && q[0] === 'flat' ? `“Divide by the continuum” was ${fx.flat ? 'ticked' : 'not ticked'} when it was read. ${fx.flat ? 'Take the tick away' : 'Tick it'} in the Spectrograph card, then measure again` : q && q[0] === 'sunDisk' ?"),
], 'link.js': [
    ("['aberration', 'parallax', 'properMotion', 'lightTime', 'refraction'].filter", "['aberration', 'parallax', 'properMotion', 'lightTime', 'refraction', 'sunDisk', 'flat'].filter"),
    ("      if (str(m.extra.row, 60))", "      for (const k of ['place', 'place2']) if (Array.isArray(m.extra[k]) && m.extra[k].length === 2 && m.extra[k].every((x) => num(x) !== null)) out.extra[k] = m.extra[k].slice();      // where a faint star is: it keeps its place when its name changes\n      if (str(m.extra.row, 60))"),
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
