"""tools/guide/coursebar.py: the top bar of every page here that belongs to the PHYS 115 course site (the project and activity
guides, the old class and homework pages): the course's own flat bar, Calendar · Bridges · Projects · Book · Sprints · Planetarium.
(There is no Labs tab since 2026-12-16: Seth, "it's all in the bridges".)

The course site itself lives in its own repository, astro-book (published at https://hoppese.github.io/astro-book/), on the
same origin as this one, so its pages are reached by absolute path: BOOK = '/astro-book/' unless the environment variable
ASTRO_BOOK says otherwise. The planetarium is reached by a relative path (up = the way from the page to planetarium/).
"""
import os

BOOK = os.environ.get('ASTRO_BOOK', '/astro-book/')
if not BOOK.endswith('/'): BOOK += '/'

def bar(up, active=''):
    """up: the relative path from the page to planetarium/ ('../' from guide/, '../../' from guide/course/)."""
    items = [('calendar', 'Calendar', BOOK), ('bridges', 'Bridges', BOOK + 'bridge/index.html'), ('projects', 'Projects', BOOK + 'project/index.html'),
             ('book', 'Book', BOOK + 'book/index.html'), ('sprints', 'Sprints', BOOK + 'sprints/index.html'), ('planetarium', 'Planetarium', up)]
    return ('<nav class="band topnav" aria-label="Course"><div class="in">'
            f'<a class="brand" href="{BOOK}">PHYS 115</a><span class="sp"></span>'
            + ''.join(f'<a href="{h}"' + (' aria-current="page"' if k == active else '') + f'>{t}</a>' for k, t, h in items)
            + '</div></nav>')

def pointer(to, title, what):
    """A short page that sends the reader to the course site (an old address that must keep working)."""
    import html
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta http-equiv="refresh" content="0; url={to}"><link rel="canonical" href="{to}"><title>{html.escape(title)}</title>'
            '<style>body{font:17px/1.5 system-ui,sans-serif;margin:3em auto;max-width:36em;padding:0 16px;background:#f7f5f0;color:#1d232b}'
            'a{color:#1f5fa8}@media (prefers-color-scheme:dark){body{background:#070b12;color:#e4ebf3}a{color:#8fc0ff}}</style></head>'
            f'<body><p>{what} <a href="{to}">Go there</a>.</p></body></html>\n')
