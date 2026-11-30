"""tools/guide/book_build.py: the PHYS 115 book, guide/book/ (called by build.py after course_build).

  guide/book/index.html   both semesters' chapters
  guide/book/<id>.html    one chapter: tools/guide/book/<id>.html (a header comment, then <section id> blocks each starting
                          with an <h2>) when written, else an outline; then, from the schedule, the chapter's place in the
                          course: its classes, planetarium labs and guides, sims, what is due, and the reading.
In a chapter source:
  <!--FIG:name-->     a static figure, tools/guide/<name>.svg.html (as in the lab guides)
  <!--SIM:folder-->   an astro-labs sim: a card that loads the sim into the page on request (guide/book/book.js)
  <figure class="ix" data-ix="name">   an interactive figure: guide.js widgets or the book's own (guide/book/book.js)
  <details class="check">              a check-yourself question with its answer folded away
  <details class="deeper">             a "Dig deeper" fold: more than an intro student needs, for whoever wants it
  <section id="know">                  the "Know it" list (from the "Know it!" and "Key point" slides of Seth's decks)
  <!--OPENSTAX:4.5|Subsection title-->   a folded "Read it in the textbook" box: OpenStax's own page in a frame, opened at that
                                       subsection (anchors from openstax_toc.json; the subsection may be left out). Embedded,
                                       not copied: the reader's browser loads it from openstax.org. Check the subsection
                                       first: never embed one that states a planetarium lab's measured answer.
  <!--VIDEO:youtube-id|title-->       a video (loaded on request, youtube-nocookie); an id of 'todo' is left out of the page
                                       and listed by the build as a video still wanted
Public site: no quiz or test questions, no lab answers. The text is original (Seth's decks and lesson plans are the
source); OpenStax is linked as the reading, not copied (its terms forbid feeding it to generative AI without permission).
"""
import html, json, os, re
from book_data import CHAPTERS, SIMS

OPENSTAX = 'https://openstax.org/books/astronomy-2e/pages/1-introduction'
esc = html.escape

def build(here, out_root, semesters, by_lab, ready, aliases, head, fix_links):
    src_dir, out = os.path.join(here, 'book'), os.path.join(out_root, 'book')
    os.makedirs(out, exist_ok=True)
    sem = {s['id']: s for s in semesters}
    page_head = lambda t, d: head(t, d).replace('href="guide.css', 'href="../guide.css')
    band = lambda extra='': ('<div class="band"><div class="in"><a href="../../">Planetarium</a><span class="crumb">›</span><a href="../course/index.html">PHYS 115</a>'
                             f'<span class="crumb">›</span><a href="index.html">Book</a>{extra}<span class="sp"></span><a href="../index.html">Lab guides</a></div></div>')

    def lab_li(lid):
        t = esc(by_lab[lid]['title']) if lid in by_lab else esc(lid)
        g = f'../{lid}.html' if lid in ready or lid in aliases else None
        return (f'<li><a href="../../?lab={lid}" target="_blank" rel="noopener">{t}</a>' + (f' · <a href="{g}">guide</a>' if g else '') + '</li>')

    def sim_card(sid, embed=True):
        t = esc(SIMS.get(sid, sid))
        return (f'<figure class="sim" data-sim="../../../{sid}/"><div class="sim-head"><b>{t}</b><span class="sp"></span>'
                f'<a href="../../../{sid}/" target="_blank" rel="noopener">Open full size ↗</a></div>'
                f'<div class="sim-slot"><button type="button" class="ix-btn sim-load">Load the sim here</button></div></figure>')

    tocf = os.path.join(here, 'openstax_toc.json')
    TOC = json.load(open(tocf, encoding='utf8')) if os.path.exists(tocf) else {'book': 'astronomy-2e', 'sections': {}}
    def os_url(sec, part=None):
        e = TOC['sections'].get(sec)
        if not e: return OPENSTAX, None
        u = f'https://openstax.org/books/{TOC["book"]}/pages/{e["slug"]}'
        a = e['parts'].get(part) if part else None
        if part and not a: print(f'  OpenStax §{sec}: no subsection "{part}" (the frame opens at the top)')
        return (u + (f'#{a}' if a else '')), e['title']
    def os_embed(sec, part):
        u, t = os_url(sec, part or None)
        name = f'§{sec} {t}' if t else f'§{sec}'
        return (f'<details class="deeper osx"><summary>Read it in the textbook: OpenStax <i>Astronomy 2e</i> {esc(name)}{(" · " + esc(part)) if part else ""}</summary><div>'
                f'<figure class="sim" data-os="{esc(u)}"><div class="sim-head"><b>OpenStax <i>Astronomy 2e</i>, {esc(name)}</b><span class="sp"></span>'
                f'<a href="{esc(u)}" target="_blank" rel="noopener">Open in OpenStax ↗</a></div><div class="sim-slot"><span class="sketch-note">Loading the textbook…</span></div></figure>'
                '<p class="bk-credit">Shown from openstax.org: <i>Astronomy 2e</i> by Andrew Fraknoi, David Morrison and Sidney C. Wolff, OpenStax, '
                '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. '
                f'Access for free at <a href="{OPENSTAX}" target="_blank" rel="noopener">openstax.org</a>. The full textbook is more than this course asks; the <b>Know it</b> list above is what to take from it.</p>'
                '</div></details>')

    def video(vid, title):
        return (f'<figure class="sim vid" data-video="{esc(vid)}"><div class="sim-head"><b>▶ {esc(title)}</b><span class="sp"></span>'
                f'<a href="https://www.youtube.com/watch?v={esc(vid)}" target="_blank" rel="noopener">YouTube ↗</a></div>'
                f'<div class="sim-slot"><button type="button" class="ix-btn vid-load">Play the video here</button></div></figure>')

    import hashlib
    JSV = hashlib.md5(open(os.path.join(out, 'book.js'), 'rb').read() + open(os.path.join(out_root, 'guide.js'), 'rb').read()).hexdigest()[:8]
    chs = [c for c in CHAPTERS]
    written, wanted = 0, []
    for k, c in enumerate(chs):
        s = sem[c['sem']]
        rows = [s['rows'][d - 1] for d in c['days']]
        n_in_sem = [x['id'] for x in chs if x['sem'] == c['sem']].index(c['id']) + 1
        src = os.path.join(src_dir, c['id'] + '.html')
        body = ''
        if os.path.exists(src):
            raw = open(src, encoding='utf8').read()
            body = raw[raw.index('-->') + 3:] if raw.lstrip().startswith('<!--') else raw
            written += 1
        body = re.sub(r'<!--FIG:([\w-]+)-->', lambda m: open(os.path.join(here, m.group(1) + '.svg.html'), encoding='utf8').read(), body)
        body = re.sub(r'<!--SIM:([\w-]+)-->', lambda m: sim_card(m.group(1)), body)
        body = re.sub(r'<!--OPENSTAX:([\d.]+)(?:\|([^>]*?))?-->', lambda m: os_embed(m.group(1), (m.group(2) or '').strip()), body)
        for vid, vt in re.findall(r'<!--VIDEO:([\w-]+)\|([^>]*?)-->', body):
            if vid == 'todo': wanted.append(f'{c["id"]}: {vt}')
        body = re.sub(r'<!--VIDEO:([\w-]+)\|([^>]*?)-->', lambda m: '' if m.group(1) == 'todo' else video(m.group(1), m.group(2)), body)
        body = fix_links(body).replace('href="../?lab=', 'href="../../?lab=')
        body = re.sub(r'href="([a-z0-9-]+)\.html(#[\w-]+)?"', lambda m: m.group(0) if m.group(1) in {x['id'] for x in chs} or m.group(1) == 'index' else f'href="../{m.group(1)}.html{m.group(2) or ""}"', body)
        if not body:
            body = ('<section id="outline"><h2>This chapter is not written yet</h2>'
                    f'<p class="sketch-note">Its question: {esc(c["lede"])} Until it is written, use the classes, labs, sims and reading below.</p></section>')

        # the chapter in the course
        labs = [l for r in rows for l in r['labs'] if not l.startswith('new:')]
        parts = ['<section id="course"><h2>This chapter in the course</h2>']
        parts.append('<h3>Classes</h3><ul class="bk-days">' + ''.join(
            f'<li><a href="../course/{c["sem"]}-{r["i"]:02d}.html">{r["d"].strftime("%a %b")} {r["d"].day}: {esc(r["title"])}</a></li>' for r in rows) + '</ul>')
        if labs:
            parts.append('<h3>In the planetarium</h3><ul class="bk-labs">' + ''.join(lab_li(l) for l in dict.fromkeys(labs)) + '</ul>')
        due = [d for r in rows for d in r['due']]
        parts.append('<h3>Assignments</h3><ul class="bk-due">' +
                     ''.join(f'<li data-assign="{esc(d)}">{esc(d)} <span class="bk-where">on Moodle</span></li>' for d in due) +
                     '<li>Check yourself: the questions in this chapter (not graded)</li></ul>')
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
        js = f'<script type="module" src="book.js?v={JSV}"></script>'
        o = page_head(f'{c["title"]} · PHYS 115 book', c['lede']) + band(f'<span class="crumb">›</span><span>{esc(s["term"])}</span>')
        o += '<div class="wrap">'
        o += (f'<header class="lab"><div class="eyebrow">{esc(s["name"].split(":")[0])} · chapter {n_in_sem}</div><h1>{esc(c["title"])}</h1>'
              f'<p class="lede">{esc(c["lede"])}</p></header>')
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

    # each class day -> its chapter (for the class pages)
    if wanted: print('  videos wanted: ' + '; '.join(wanted))
    return written, {(c['sem'], d): c for c in chs for d in c['days']}
