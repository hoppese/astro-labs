"""tools/guide/tags.py: the content tags of the old homework pages (homework_build.py; the book that also used them moved to astro-book).

Both kinds of page sit one folder below guide/ (guide/book/, guide/homework/), so the relative paths here are the same.
  <!--FIG:name-->                      a static figure, tools/guide/<name>.svg.html
  <!--DRILL:scaling|graphs-->          an optional streak drill (hosted on the physics sims site)
  <!--SIM:folder-->                    an astro-labs sim, loaded into the page on request (guide/book/book.js)
  <!--OPENSTAX:4.5|Subsection title--> a folded "Read it in the textbook" box: openstax.org in a frame at that subsection
  \\( ... \\) and \\[ ... \\]             equations in LaTeX, drawn by MathJax (in a line, or centered on their own line)
  <!--VIDEO:youtube-id|title-->        a video, loaded on request; an id of 'todo' shows a marked "Video to come" space and is listed as wanted
"""
import html, json, os, re
from book_data import SIMS

OPENSTAX = 'https://openstax.org/books/astronomy-2e/pages/1-introduction'
MATHJAX = ('<script>window.MathJax={tex:{inlineMath:[[\'\\\\(\',\'\\\\)\']]}};</script>'
           '<script defer src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-chtml.js"></script>')      # equations written as LaTeX: \\( ... \\) in a line, \\[ ... \\] on their own
esc = html.escape
_TOC = None

def toc(here):
    global _TOC
    if _TOC is None:
        f = os.path.join(here, 'openstax_toc.json')
        _TOC = json.load(open(f, encoding='utf8')) if os.path.exists(f) else {'book': 'astronomy-2e', 'sections': {}}
    return _TOC

def sim_card(sid, query=''):
    t = esc(SIMS.get(sid, sid))
    u = f'../../../{sid}/{query}'
    return (f'<figure class="sim" data-sim="{esc(u)}"><div class="sim-head"><b>{t}</b><span class="sp"></span>'
            f'<a href="{esc(u)}" target="_blank" rel="noopener">Open full size ↗</a></div>'
            f'<div class="sim-slot"><button type="button" class="ix-btn sim-load">Load the sim here</button></div></figure>')

def drill_card(name):
    # a streak drill from the physics sims site (optional "go for gold" practice)
    title = {'scaling': 'Drill: by what factor? (scaling)', 'graphs': 'Drill: reading graphs'}.get(name, 'Drill: ' + name)
    u = f'https://hoppese.github.io/Intro-physics-sims/drills/{name}/'
    return (f'<figure class="sim" data-sim="{u}"><div class="sim-head"><b>{esc(title)}</b><span class="sp"></span>'
            f'<a href="{u}" target="_blank" rel="noopener">Open full size ↗</a></div>'
            f'<div class="sim-slot"><button type="button" class="ix-btn sim-load">Load the drill here</button></div></figure>')

def os_url(here, sec, part=None):
    T = toc(here)
    e = T['sections'].get(sec)
    if not e: return OPENSTAX, None
    u = f'https://openstax.org/books/{T["book"]}/pages/{e["slug"]}'
    a = e['parts'].get(part) if part else None
    if part and not a: print(f'  OpenStax §{sec}: no subsection "{part}" (the frame opens at the top)')
    return (u + (f'#{a}' if a else '')), e['title']

def os_embed(here, sec, part, lead='Read it in the textbook', after='The full textbook is more than this course asks; the <b>Know it</b> list above is what to take from it.'):
    u, t = os_url(here, sec, part or None)
    name = f'§{sec} {t}' if t else f'§{sec}'
    return (f'<details class="deeper osx"><summary>{lead}: OpenStax <i>Astronomy 2e</i> {esc(name)}{(" · " + esc(part)) if part else ""}</summary><div>'
            f'<figure class="sim" data-os="{esc(u)}"><div class="sim-head"><b>OpenStax <i>Astronomy 2e</i>, {esc(name)}</b><span class="sp"></span>'
            f'<a href="{esc(u)}" target="_blank" rel="noopener">Open in OpenStax ↗</a></div><div class="sim-slot"><span class="sketch-note">Loading the textbook…</span></div></figure>'
            '<p class="bk-credit">Shown from openstax.org: <i>Astronomy 2e</i> by Andrew Fraknoi, David Morrison and Sidney C. Wolff, OpenStax, '
            '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. '
            f'Access for free at <a href="{OPENSTAX}" target="_blank" rel="noopener">openstax.org</a>. {after}</p>'
            '</div></details>')

def video(vid, title):
    return (f'<figure class="sim vid" data-video="{esc(vid)}"><div class="sim-head"><b>▶ {esc(title)}</b><span class="sp"></span>'
            f'<a href="https://www.youtube.com/watch?v={esc(vid)}" target="_blank" rel="noopener">YouTube ↗</a></div>'
            f'<div class="sim-slot"><button type="button" class="ix-btn vid-load">Play the video here</button></div></figure>')

def expand(here, body, where, wanted, os_after=None, os_lead=None):
    """Replace the tags in body. where names the page for the list of wanted videos."""
    body = re.sub(r'<!--FIG:([\w-]+)-->', lambda m: open(os.path.join(here, m.group(1) + '.svg.html'), encoding='utf8').read(), body)
    body = re.sub(r'<!--SIM:([\w-]+)(\?[^>]*?)?-->', lambda m: sim_card(m.group(1), m.group(2) or ''), body)
    body = re.sub(r'<!--DRILL:([\w-]+)-->', lambda m: drill_card(m.group(1)), body)
    kw = {} if os_after is None else {'after': os_after}
    if os_lead: kw['lead'] = os_lead
    body = re.sub(r'<!--OPENSTAX:([\d.]+)(?:\|([^>]*?))?-->', lambda m: os_embed(here, m.group(1), (m.group(2) or '').strip(), **kw), body)
    for vid, vt in re.findall(r'<!--VIDEO:([\w-]+)\|([^>]*?)-->', body):
        if vid == 'todo': wanted.append(f'{where}: {vt}')
    return re.sub(r'<!--VIDEO:([\w-]+)\|([^>]*?)-->', lambda m: video_todo(m.group(2)) if m.group(1) == 'todo' else video(m.group(1), m.group(2)), body)

def video_todo(title):
    # a video Seth still has to make: a marked space, so the page reads the way it will once the video is in
    return (f'<figure class="sim vid vid-todo"><div class="sim-head"><b>▶ {esc(title)}</b></div>'
            '<div class="sim-slot"><span>Video to come</span></div></figure>')
