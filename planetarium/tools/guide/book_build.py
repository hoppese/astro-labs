"""tools/guide/book_build.py: the PHYS 115 book, guide/book/ (called by build.py after course_build).

  guide/book/index.html   both semesters' chapters
  guide/book/<id>.html    one chapter: tools/guide/book/<id>.html (a header comment, then <section id> blocks each starting
                          with an <h2>) when written, else an outline; then, from the schedule, the chapter's place in the
                          course: its classes, homework pages, planetarium labs and guides, sims, what is due, the reading.
THE STANDARD for a chapter (shape, length, accuracy, notation, figures) is tools/guide/book/BOOK.md. In short, each chapter
owns three things, so writers working at the same time never edit the same file:
  tools/guide/book/<id>.html       the text
  tools/guide/book/figs/<id>.py    its still figures (optional): writes figs/<id>-<name>.svg.html with bookfig.py; the
                                   build runs it when it is newer than its figures
  guide/book/ix/<id>.js            its interactive figures (optional): define('<id>-<name>', {...}) with ./ix/kit.js; the
                                   build loads it on that chapter only, with a version on its URL
Shared and frozen (writers do not edit): this file, guide/book/ix/kit.js, tools/guide/book/figs/bookfig.py, guide.css,
bodies.*, guide.js, tags.py.

In a chapter source:
  <!--FIG:<id>-name-->                 a still figure from the chapter's own script (figs/<id>-name.svg.html); a lab
                                       guide's figure (tools/guide/<name>.svg.html) may be reused by its name
  <figure class="ix" data-ix="<id>-name">  an interactive figure from guide/book/ix/<id>.js (or a lab guide's, from guide.js)
  <aside class="dig" data-title="...">  a "Dig deeper" fold, right after what it belongs to (as in the lab guides: the
                                       build's dig_layout puts it in the side column on a wide screen)
  <a href="os:19.2">...</a>            a link to an OpenStax Astronomy 2e section (the build writes the address)
  \\( ... \\), \\[ ... \\]                 equations in LaTeX (MathJax), as on the homework pages
  <section id="check">                 Check yourself: prompts to explain or predict, no answers
  <section id="memorize">              Memorize me (as on the homework pages)
  <!--SIM:folder-->, <!--VIDEO:id|title-->   a sim card, a video (tags.py)
  Older forms still built: <details class="deeper"> (a fold in the text column), <details class="check"> (a question with its
  answer folded: not used in new chapters), <!--OPENSTAX:4.5|Subsection--> (OpenStax's page in a frame: not used in new
  chapters; links only).
The header comment's line "question: ..." (the big question the chapter serves) is shown under the title.
Lint (written chapters only; warnings, not errors): main-column words over 1,100; a ÷; a dash next to a number; an
interactive or figure that does not exist; an interactive named without its chapter's prefix; no Check yourself or
Memorize me; a check question with an answer; an embedded OpenStax page.
Public site: no quiz or test questions, no lab answers. The text is original; OpenStax is linked, never copied (its terms
forbid feeding it to generative AI).
"""
import glob, hashlib, html, os, re, subprocess, sys
from book_data import CHAPTERS, SIMS
import tags

OPENSTAX = 'https://openstax.org/books/astronomy-2e/pages/1-introduction'
esc = html.escape
WORDS_MAX = 1100


def dig_layout():
    """build.py's dig_layout (the lab guides' Dig deeper layout), reused rather than copied: this module is run from build.py."""
    for name in ('__main__', 'build'):
        f = getattr(sys.modules.get(name), 'dig_layout', None)
        if f: return f
    raise SystemExit('book_build: Dig deeper blocks need build.py\'s dig_layout; run python3 tools/guide/build.py')


def run_figs(here, cid):
    """Run tools/guide/book/figs/<cid>.py when it, the helper or the kit is newer than the newest of its figures."""
    figs = os.path.join(here, 'book', 'figs')
    script = os.path.join(figs, cid + '.py')
    if not os.path.exists(script): return
    outs = glob.glob(os.path.join(figs, cid + '-*.svg.html'))
    deps = [script, os.path.join(figs, 'bookfig.py'), os.path.join(here, 'bodies.py'), os.path.join(here, 'chartkit.py'),
            os.path.join(here, '..', '..', 'guide', 'bodies.js')]
    if outs and max(os.path.getmtime(d) for d in deps if os.path.exists(d)) <= max(os.path.getmtime(o) for o in outs): return
    r = subprocess.run([sys.executable, script], cwd=figs, capture_output=True, text=True)
    if r.returncode: print(f'  warning: book {cid}: figs/{cid}.py failed: ' + (r.stderr.strip().splitlines() or ['?'])[-1])


def main_words(body):
    """The words a student reads in the main column: not the Dig deeper folds, the figures' no-JavaScript text, Check
    yourself or Memorize me."""
    b = re.sub(r'<aside class="dig".*?</aside>', ' ', body, flags=re.S)
    b = re.sub(r'<details class="deeper".*?</details>', ' ', b, flags=re.S)
    b = re.sub(r'<div class="ix-fallback">.*?</div>', ' ', b, flags=re.S)
    b = re.sub(r'<section id="(check|memorize)">.*?</section>', ' ', b, flags=re.S)
    b = re.sub(r'<!--.*?-->', ' ', b, flags=re.S)
    b = re.sub(r'\\\[.*?\\\]', ' eq ', b, flags=re.S)
    b = html.unescape(re.sub(r'<[^>]+>', ' ', b))
    return len(re.findall(r'[^\s]*\w[^\s]*', b))


def lint(cid, body, ix_names, fig_ok):
    out = []
    w = main_words(body)
    if w > WORDS_MAX: out.append(f'{w} words in the main column (the standard: 600 to 1,000; move extras into Dig deeper folds)')
    text = html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'<!--.*?-->', ' ', body, flags=re.S)))
    if '÷' in text: out.append('a ÷ sign (fractions are stacked: \\dfrac{a}{b})')
    m = re.search(r'\d\s*—|—\s*[\d−]', text)
    if m: out.append(f'a dash next to a number: "…{text[max(0, m.start() - 20):m.end() + 12].strip()}…"')
    for n in re.findall(r'data-ix="([^"]+)"', body):
        if n not in ix_names: out.append(f'interactive "{n}": not defined (guide/book/ix/{cid}.js or guide/guide.js)')
    for n in re.findall(r'<!--FIG:([\w-]+)-->', body):
        if not fig_ok(n): out.append(f'figure "{n}": no tools/guide/book/figs/{n}.svg.html (nor a lab guide figure of that name)')
    if 'id="check"' not in body: out.append('no Check yourself section (<section id="check">)')
    if 'id="memorize"' not in body: out.append('no Memorize me section (<section id="memorize">)')
    if '<details class="check"' in body: out.append('a <details class="check"> question with its answer: Check yourself gives no answers')
    if '<!--OPENSTAX:' in body: out.append('an embedded OpenStax page: link instead (<a href="os:19.2">)')
    return out


def build(here, out_root, semesters, by_lab, ready, aliases, head, fix_links):
    src_dir, out = os.path.join(here, 'book'), os.path.join(out_root, 'book')
    figs_dir, ix_dir = os.path.join(src_dir, 'figs'), os.path.join(out, 'ix')
    os.makedirs(out, exist_ok=True)
    sem = {s['id']: s for s in semesters}
    page_head = lambda t, d: head(t, d).replace('href="guide.css', 'href="../guide.css').replace('</head>', tags.MATHJAX + '</head>')
    band = lambda extra='': ('<div class="band"><div class="in"><a href="../../">Planetarium</a><span class="crumb">›</span><a href="../course/index.html">PHYS 115</a>'
                             f'<span class="crumb">›</span><a href="index.html">Book</a>{extra}<span class="sp"></span><a href="../index.html">Lab guides</a></div></div>')

    def lab_li(lid):
        t = esc(by_lab[lid]['title']) if lid in by_lab else esc(lid)
        g = f'../{lid}.html' if lid in ready or lid in aliases else None
        return (f'<li><a href="../../?lab={lid}" target="_blank" rel="noopener">{t}</a>' + (f' · <a href="{g}">guide</a>' if g else '') + '</li>')

    sim_card = tags.sim_card
    os_url = lambda sec, part=None: tags.os_url(here, sec, part)

    # Versions on the scripts' URLs, so an edit is never hidden by a cached copy. book.js (every chapter) imports ../guide.js,
    # which imports ./bodies.js (the figure kit); a chapter's own module ix/<id>.js imports ./kit.js, which imports both. The
    # import map gives each shared module one versioned URL, so every importer gets the same copy.
    v = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()[:8]
    JSV = v(os.path.join(out, 'book.js'))
    IMAP = ('<script type="importmap">{"imports": {' + f'"../guide.js": "../guide.js?v={v(os.path.join(out_root, "guide.js"))}", '
            f'"../bodies.js": "../bodies.js?v={v(os.path.join(out_root, "bodies.js"))}", "./ix/kit.js": "./ix/kit.js?v={v(os.path.join(ix_dir, "kit.js"))}"' + '}}</script>')
    GUIDE_W = set(re.findall(r"W\['([\w-]+)'\]", open(os.path.join(out_root, 'guide.js'), encoding='utf8').read()))
    fig_ok = lambda n: os.path.exists(os.path.join(figs_dir, n + '.svg.html')) or os.path.exists(os.path.join(here, n + '.svg.html'))
    ids = {x['id'] for x in CHAPTERS}
    hw_dir = os.path.join(out_root, 'homework')

    chs = [c for c in CHAPTERS]
    written, wanted, counts = 0, [], []
    for k, c in enumerate(chs):
        s = sem[c['sem']]
        rows = [s['rows'][d - 1] for d in c['days']]
        n_in_sem = [x['id'] for x in chs if x['sem'] == c['sem']].index(c['id']) + 1
        src = os.path.join(src_dir, c['id'] + '.html')
        body, meta = '', {}
        if os.path.exists(src):
            raw = open(src, encoding='utf8').read()
            if raw.lstrip().startswith('<!--'):
                meta = dict(re.findall(r'^\s*(\w+):\s*(.+)$', raw[raw.index('<!--') + 4:raw.index('-->')], re.M))
                body = raw[raw.index('-->') + 3:]
            else: body = raw
            written += 1
            run_figs(here, c['id'])
        # the chapter's own interactive figures
        mod = os.path.join(ix_dir, c['id'] + '.js')
        mod_src = open(mod, encoding='utf8').read() if os.path.exists(mod) else ''
        defined = set(re.findall(r"define\(\s*'([\w-]+)'", mod_src))
        if body:
            for n in sorted(defined):
                if not n.startswith(c['id'] + '-'): print(f'  warning: book {c["id"]}: interactive "{n}" in ix/{c["id"]}.js must be named "{c["id"]}-…"')
                elif n in GUIDE_W: print(f'  warning: book {c["id"]}: interactive "{n}" has the name of a lab guide widget')
            for w_ in lint(c['id'], body, defined | GUIDE_W, fig_ok): print(f'  warning: book {c["id"]}: {w_}')
            counts.append(f'{c["id"]} {main_words(body)}')
        # still figures: the chapter's own first, then (by name) a lab guide's; a missing one is a marked gap, not a crash
        def fig(m):
            n = m.group(1); p = os.path.join(figs_dir, n + '.svg.html')
            if os.path.exists(p): return open(p, encoding='utf8').read()
            if os.path.exists(os.path.join(here, n + '.svg.html')): return m.group(0)
            return f'<p class="sketch-note">[figure {esc(n)} to come]</p>'
        body = re.sub(r'<!--FIG:([\w-]+)-->', fig, body)
        body = tags.expand(here, body, c['id'], wanted)
        body = fix_links(body).replace('href="../?lab=', 'href="../../?lab=')
        body = re.sub(r'href="([a-z0-9-]+)\.html(#[\w-]+)?"', lambda m: m.group(0) if m.group(1) in ids or m.group(1) == 'index' else f'href="../{m.group(1)}.html{m.group(2) or ""}"', body)
        # OpenStax: <a href="os:19.2"> -> that section's page, in a new tab
        body = re.sub(r'<a href="os:([\d.]+)"', lambda m: f'<a href="{esc(os_url(m.group(1))[0])}" target="_blank" rel="noopener" class="os"', body)
        if not body:
            body = ('<section id="outline"><h2>This chapter is not written yet</h2>'
                    f'<p class="sketch-note">Its question: {esc(c["lede"])} Until it is written, use the classes, labs, sims and reading below.</p></section>')
        dig = 'class="dig"' in body
        if dig: body = dig_layout()(body, 'book ' + c['id'])

        # the chapter in the course
        labs = [l for r in rows for l in r['labs'] if not l.startswith('new:') and not by_lab.get(l, {}).get('scope')]
        parts = ['<section id="course"><h2>This chapter in the course</h2>']
        parts.append('<h3>Classes</h3><ul class="bk-days">' + ''.join(
            f'<li><a href="../course/{c["sem"]}-{r["i"]:02d}.html">{r["d"].strftime("%a %b")} {r["d"].day}: {esc(r["title"])}</a></li>' for r in rows) + '</ul>')
        hws = [r for r in rows if r.get('hw') and os.path.exists(os.path.join(hw_dir, f'{c["sem"]}-{r["i"]:02d}.html'))]
        if hws:
            parts.append('<h3>Homework pages</h3><ul class="bk-hw">' + ''.join(
                f'<li><a href="../homework/{c["sem"]}-{r["i"]:02d}.html">Homework {r["i"]}</a>, after the class of {r["d"].strftime("%a %b")} {r["d"].day}</li>' for r in hws) + '</ul>')
        if labs:
            parts.append('<h3>In the planetarium</h3><ul class="bk-labs">' + ''.join(lab_li(l) for l in dict.fromkeys(labs)) + '</ul>')
        tel = [l for r in rows for l in r['labs'] if by_lab.get(l, {}).get('scope')]
        if tel:
            parts.append('<h3>With the telescopes</h3><ul class="bk-labs">' + ''.join(
                f'<li><a href="../{l}.html">{esc(by_lab[l]["title"])}</a></li>' if l in ready else f'<li>{esc(by_lab[l]["title"])}</li>' for l in dict.fromkeys(tel)) + '</ul>')
        due = [d for r in rows for d in r['due']]
        parts.append('<h3>Assignments</h3><ul class="bk-due">' +
                     ''.join(f'<li data-assign="{esc(d)}">{esc(d)} <span class="bk-where">on Moodle</span></li>' for d in due) +
                     '<li>Check yourself: the prompts in this chapter (not graded)</li></ul>')
        if c['sims'] and 'data-sim=' not in body:
            parts.append('<h3>Sims</h3>' + ''.join(sim_card(x) for x in c['sims']))
        elif c['sims']:
            rest = [x for x in c['sims'] if f'data-sim="../../../{x}/"' not in body]
            if rest: parts.append('<h3>More sims</h3>' + ''.join(sim_card(x) for x in rest))
        def os_link(o):
            if not o[0].isdigit(): return esc(o)
            first = o.split('-')[0]; u, t = os_url(first)
            return f'<a href="{esc(u)}" target="_blank" rel="noopener">§{esc(o)}</a>' + (f' ({esc(t)}{", …" if "-" in o else ""})' if t else '')
        parts.append('<h3>Read more</h3><p>OpenStax <i>Astronomy 2e</i> (free online): ' + ', '.join(os_link(o) for o in c['os']) + '.</p>')
        parts.append('</section>')
        body += ''.join(parts)

        toc = re.findall(r'<section id="([^"]+)">\s*<h2>(.*?)</h2>', body)
        prev_, next_ = (chs[k - 1] if k > 0 else None), (chs[k + 1] if k + 1 < len(chs) else None)
        nav = ((f'<a href="{prev_["id"]}.html">‹ {esc(prev_["title"])}</a>' if prev_ else '<span></span>') + '<a href="index.html">All chapters</a>' +
               (f'<a href="{next_["id"]}.html">{esc(next_["title"])} ›</a>' if next_ else '<span></span>'))
        js = IMAP + f'<script type="module" src="book.js?v={JSV}"></script>'
        if mod_src: js += f'<script type="module" src="ix/{c["id"]}.js?v={v(mod)}"></script>'
        o = page_head(f'{c["title"]} · PHYS 115 book', c['lede']) + band(f'<span class="crumb">›</span><span>{esc(s["term"])}</span>')
        o += '<div class="wrap has-dig">' if dig else '<div class="wrap">'
        q = meta.get('question', '').strip()
        o += (f'<header class="lab"><div class="eyebrow">{esc(s["name"].split(":")[0])} · chapter {n_in_sem}</div><h1>{esc(c["title"])}</h1>'
              f'<p class="lede">{esc(c["lede"])}</p>' + (f'<p class="bk-q"><b>The big question</b> {esc(q)}</p>' if q else '') + '</header>')
        o += '<nav class="toc" aria-label="On this page"><b>On this page</b><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in toc) + '</ol></nav>'
        o += f'<main>{body}<p class="daynav">{nav}</p></main></div>{js}</body></html>\n'
        open(os.path.join(out, c['id'] + '.html'), 'w', encoding='utf8').write(o)

    # the index
    o = page_head('PHYS 115 book · Encounters with the Cosmos', 'The chapters of PHYS 115, with interactive figures, the planetarium labs and the sims.') + band()
    o += ('<div class="wrap one"><header class="lab"><div class="eyebrow">PHYS 115 · Encounters with the Cosmos</div><h1>The book</h1>'
          '<p class="lede">One chapter for each topic of the course, in the order of the classes. Each one explains the idea with figures you can drag and slide, '
          'links the planetarium labs and their guides, loads the sims, and lists what is due. Read it before the class it goes with.</p></header><main>')
    for s in semesters:
        o += f'<section id="{s["id"]}"><h2>{esc(s["name"])} <small class="bk-term">{esc(s["term"])}</small></h2><ol class="bk-list">'
        for c in [x for x in chs if x['sem'] == s['id']]:
            ok = os.path.exists(os.path.join(src_dir, c['id'] + '.html'))
            first = s['rows'][c['days'][0] - 1]['d']
            o += (f'<li><a href="{c["id"]}.html"><b>{esc(c["title"])}</b>{"" if ok else " <span class=sketch>outline</span>"}'
                  f'<span>{esc(c["lede"])}</span><small>from {first.strftime("%b")} {first.day}</small></a></li>')
        o += '</ol></section>'
    o += ('<p class="bk-credit">Text and figures: written for PHYS 115 from the course’s lectures. The reading for each chapter is in '
          f'<a href="{OPENSTAX}" target="_blank" rel="noopener">OpenStax <i>Astronomy 2e</i></a> (Fraknoi, Morrison and Wolff; free online), linked, not reproduced.</p>')
    o += '</main></div></body></html>\n'
    open(os.path.join(out, 'index.html'), 'w', encoding='utf8').write(o)

    if counts: print('  book, main-column words: ' + ', '.join(counts))
    if wanted: print('  videos wanted: ' + '; '.join(wanted))
    # each class day -> its chapter (for the class pages)
    return written, {(c['sem'], d): c for c in chs for d in c['days']}
