"""tools/guide/homework_build.py: one page for each gap between classes, guide/homework/ (called by build.py after course_build).

  guide/homework/<sem>-<nn>.html   Homework nn: everything between class nn and class nn+1. It looks back at class nn
                                   (the Know-it points, problems on it) and gets students ready for class nn+1 (reading,
                                   video, a sim to try). The graded questions are a Moodle quiz due at the start of class nn+1;
                                   this public page says which questions go with which part but never shows them.
  Source: tools/guide/homework/<sem>-<nn>.html (sections back, ahead, and optional extras; the content tags of tags.py).
  Without a source, the page is an outline built from the schedule: the next class's reading, labs and sims.

DIG DEEPER (Seth, 2026-12-12: student pages concise). The always-visible text holds only what a student needs to do this
homework and get ready for the next class. Background, the "why", history and extras go in a block placed right after the
paragraph, list, figure or steps they belong to, exactly as in the lab guides (build.py docstring, "DIG DEEPER"):
      <aside class="dig" data-title="Why astronomers switch units"> ...any HTML, figures, content tags too... </aside>
  It becomes a closed "Dig deeper · title" block: in the right-hand column on a wide screen, an ordinary fold on a phone, its
  title only when printed. The layout is build.py's own dig_layout (not a copy) and the "dig deeper" rules of guide.css; a
  page with a block gets <div class="wrap has-dig">, a page without one is unchanged. A block holding a sim, a drill or an
  interactive figure (anything with a button) is a "dig-wide" block: it opens across the text column.
  Lint: the main text keeps the 2-sentence rule. Text inside a Dig deeper block is optional reading, so a paragraph there may
  run to 4 sentences before it must break for a list, an equation or a figure; past that the build warns.
"""
import hashlib, html, os, re
import tags
from book_data import CHAPTERS

esc = html.escape
WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
BOOK = {(c['sem'], d): c for c in CHAPTERS for d in c['days']}
ABOUT = ('<p class="hw-how">Homework is a Moodle quiz, two tries per question, due at the start of the next class. '
         'This page has everything you need for it.</p>')

DIG = re.compile(r'<aside class="dig"[^>]*>(.*?)</aside>', re.S)

def lint(k, body):
    """Seth's rules (2026-11-30): never more than 2 sentences in a row before a list, a figure or a sim (4 inside a Dig
    deeper block, see the docstring); and every written page ends with a 'Memorize me' section."""
    out = []
    def check(text, most, where):
        for m in re.finditer(r'<p(?: class="[^"]*")?>(.*?)</p>', text, re.S):
            if 'bk-credit' in m.group(0): continue
            n = len(re.findall(r'[.?!](?:\s|$)', re.sub(r'<[^>]+>', '', m.group(1))))
            if n > most: out.append(f'  homework {k}: {n} sentences in a row{where}: "{re.sub("<[^>]+>", "", m.group(1)).strip()[:70]}…"')
    check(DIG.sub('', body), 2, '')
    for d in DIG.finditer(body): check(d.group(1), 4, ' (in a Dig deeper block)')
    if 'id="memorize"' not in body: out.append(f'  homework {k}: no Memorize me section')
    return out

def dig_layout():
    """build.py's dig_layout (the lab guides' Dig deeper layout), reused rather than copied: this module is run from build.py."""
    import sys
    for name in ('__main__', 'build'):
        f = getattr(sys.modules.get(name), 'dig_layout', None)
        if f: return f
    raise SystemExit('homework_build: Dig deeper blocks need build.py\'s dig_layout; run python3 tools/guide/build.py')

def day(d): return f'{WD[d.weekday()]}, {d.strftime("%B")} {d.day}'

def build(here, out_root, semesters, by_lab, ready, aliases, head, fix_links, moodle=None):
    src_dir, out = os.path.join(here, 'homework'), os.path.join(out_root, 'homework')
    os.makedirs(out, exist_ok=True)
    moodle = moodle or {}
    page_head = lambda t, d: head(t, d).replace('href="guide.css', 'href="../guide.css').replace('</head>', tags.MATHJAX + '</head>')
    import coursebar
    band = lambda extra='': coursebar.bar('../../')     # the course site's flat bar (no breadcrumbs: these old MWF pages are unlinked)
    JSV = hashlib.md5(open(os.path.join(out_root, 'book', 'book.js'), 'rb').read() + open(os.path.join(out_root, 'guide.js'), 'rb').read()).hexdigest()[:8]
    # book.js imports ../guide.js, which imports ./bodies.js (the figure kit): the import map gives both a version (as build.py
    # does for the guides), so a cached copy never hides an edit. Homework pages sit one folder down, as the book's do.
    v = lambda n: hashlib.md5(open(os.path.join(out_root, n), 'rb').read()).hexdigest()[:8]
    IMAP = f'<script type="importmap">{{"imports": {{"../guide.js": "../guide.js?v={v("guide.js")}", "../bodies.js": "../bodies.js?v={v("bodies.js")}"}}}}</script>'
    written, wanted, warns = 0, [], []

    def lab_li(lid):
        if lid.startswith('new:'): return ''
        t = esc(by_lab[lid]['title']) if lid in by_lab else esc(lid)
        if by_lab.get(lid, {}).get('scope'): return f'<li><a href="../{lid}.html">{t}</a> (telescope lab guide)</li>'
        g = f' · <a href="../{lid}.html">guide</a>' if lid in ready or lid in aliases else ''
        return f'<li><a href="../../?lab={lid}" target="_blank" rel="noopener">{t}</a>{g}</li>'

    for s in semesters:
        rows = s['rows']
        for r in rows[:-1]:
            nxt = rows[r['i']]
            k = f'{s["id"]}-{r["i"]:02d}'
            src = os.path.join(src_dir, k + '.html')
            body = ''
            if os.path.exists(src):
                raw = open(src, encoding='utf8').read()
                qm = re.search(r'<!--QUESTION:(.*?)-->', raw, re.S); question = qm.group(1).strip() if qm else ''
                raw = re.sub(r'<!--QUESTION:.*?-->', '', raw, flags=re.S)
                body = raw[raw.index('-->') + 3:] if raw.lstrip().startswith('<!--') and not re.match(r'\s*<!--\s*(SIM|VIDEO|OPENSTAX|DRILL|FIG|GAME)', raw) else raw
                written += 1
                warns.extend(lint(k, body))
                body = tags.expand(here, body, f'homework {k}', wanted, os_after='Optional: this page already has what you need.', os_lead='Dig deeper in the textbook (optional)')
                if 'class="dig"' in body: body = dig_layout()(body, f'homework {k}')
            else:
                question = ''
                ch = BOOK.get((s['id'], nxt['i']))
                rd = ', '.join(f'<a href="{esc(tags.os_url(here, x.split("-")[0])[0])}" target="_blank" rel="noopener">§{esc(x)}</a>' if x[0].isdigit() else esc(x) for x in nxt['rd'])
                labs = ''.join(lab_li(l) for l in nxt['labs'])
                body = ('<section id="outline"><h2>Not written yet</h2><p class="sketch-note">Until this homework is written, here is what the schedule says to do before the next class.</p>'
                        f'<ul><li>Look back at <a href="../course/{k}.html">{esc(r["title"])}</a>.</li>'
                        + (f'<li>Read OpenStax <i>Astronomy 2e</i> {rd}.</li>' if rd else '')
                        + (f'<li>The book: <a href="../book/{ch["id"]}.html">{esc(ch["title"])}</a>.</li>' if ch else '')
                        + '</ul>' + (f'<h3>Next class in the planetarium</h3><ul>{labs}</ul>' if labs else '') + '</section>')
            body = fix_links(body).replace('href="../?lab=', 'href="../../?lab=')
            n = r['hw']
            cm = moodle.get(f'{s["id"]}-hw{n:02d}')
            mbtn = (f'<a class="hw-go" href="{esc(cm)}" target="_blank" rel="noopener">Open Homework {n} on Moodle ↗</a>' if cm else
                    f'<span class="hw-go off">Homework {n} on Moodle (the link goes here once the quiz is up)</span>')
            toc = re.findall(r'<section id="([^"]+)">\s*<h2>(.*?)</h2>', body)
            nav = ((f'<a href="{s["id"]}-{r["i"] - 1:02d}.html">‹ Homework {n - 1}</a>' if n > 1 else '<span></span>') +
                   f'<a href="../course/{s["id"]}.html">{esc(s["term"])} schedule</a>' +
                   (f'<a href="{s["id"]}-{nxt["i"]:02d}.html">Homework {n + 1} ›</a>' if nxt['i'] < len(rows) else '<span></span>'))
            o = page_head(f'Homework {n} · PHYS 115', f'After {r["title"]}, before {nxt["title"]}.') + band(f'<span class="crumb">›</span><a href="../course/{s["id"]}.html">{esc(s["term"])}</a>')
            o += '<div class="wrap has-dig">' if 'class="dig-pair"' in body else '<div class="wrap">'
            # 2026-12-20: Spring 2027 meets on Tuesdays and Thursdays; the work between classes is the Bridges (astro-book). The s1
            # pages are the old MWF plan's homework, kept as source material; s2 is a draft for a later term (meeting days not set).
            import tuth_map
            B = coursebar.BOOK
            if s['id'] == 's1':
                used = tuth_map.HW_BRIDGES.get(n, [])
                note = ('<p class="sketch-note"><b>Old plan: not an assignment.</b> Spring 2027 meets on Tuesdays and Thursdays, and the work between '
                        f'classes is the <a href="{B}bridge/index.html">Bridges</a> on the course site. This page is from the first Monday/Wednesday/Friday '
                        'plan and is kept only as source material'
                        + ((': its material is now in ' + ' and '.join(f'<a href="{B}bridge/s1-{b:02d}.html">Bridge {b}</a>' for b in used) + '.') if used else '.') + '</p>')
                mbtn = ''
            else:
                note = (f'<p class="sketch-note"><b>A draft for a later term ({esc(s["term"])}), not the current one.</b> Its meeting days are not set. '
                        f'The current term, Spring 2027, meets on Tuesdays and Thursdays: see <a href="{B}">the course calendar</a>.</p>')
            due = (f'<dt>Was due (old plan)</dt><dd>{day(nxt["d"])}</dd>' if s['id'] == 's1' else f'<dt>Due</dt><dd><b>{day(nxt["d"])}, at the start of class</b></dd>')
            o += (f'<header class="lab"><div class="eyebrow">{esc(s["term"])} · {"old MWF plan · " if s["id"] == "s1" else "a later term · "}between class {r["i"]} and class {nxt["i"]}</div><h1>Homework {n}</h1>' + note +
                  f'<dl class="facts"><dt>After</dt><dd><a href="../course/{k}.html">{esc(r["title"])}</a> ({day(r["d"])})</dd>'
                  f'<dt>Before</dt><dd><a href="../course/{s["id"]}-{nxt["i"]:02d}.html">{esc(nxt["title"])}</a></dd>'
                  + due + '</dl>' + (f'<p class="hw-q"><b>The question</b> {question}</p>' if question else '') + mbtn + (ABOUT if s['id'] != 's1' else '') + '</header>')
            o += '<nav class="toc" aria-label="On this page"><b>On this page</b><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in toc) + '</ol></nav>'
            o += f'<main>{body}<p class="daynav">{nav}</p></main></div>{IMAP}<script type="module" src="../book/book.js?v={JSV}"></script></body></html>\n'
            open(os.path.join(out, k + '.html'), 'w', encoding='utf8').write(o)
    if wanted: print(f'  videos wanted: {len(wanted)} (list: tools/guide/videos-wanted.txt)'); open(os.path.join(here, 'videos-wanted.txt'), 'w', encoding='utf8').write('\n'.join(wanted) + '\n')
    if warns: print('  STYLE:\n' + '\n'.join(warns))
    return written
