"""tools/guide/old_pages.py: short pages at the old addresses guide/course/<sem>-<nn>.html (called by build.py).

The lesson plans of the first Monday/Wednesday/Friday plan and its homework pages were taken off this public site on
December 26, 2026; they are in the private course repository (archive/old-mwf-plan). The lesson plans on the course site
(astro-book plan/) still link to the addresses below, so each keeps a page that says where its material went. No other old
address is linked from anywhere, so the rest are gone. The wording "Old plan, not the Spring 2027 schedule" and "meeting
days are not set" is looked for by astro-book tools/check_tuth.py.
"""
import datetime, html, os
import coursebar, tuth_map
S1 = [n for n in range(1, 42) if n != 28]
S2 = [n for n in range(1, 42) if n not in (21, 31, 41)]

def page(title, words):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta name="robots" content="noindex"><title>{title} · PHYS 115</title>'
            '<style>body{font:17px/1.5 system-ui,sans-serif;margin:3em auto;max-width:36em;padding:0 16px;background:#f7f5f0;color:#1d232b}'
            'a{color:#1f5fa8}@media (prefers-color-scheme:dark){body{background:#070b12;color:#e4ebf3}a{color:#8fc0ff}}</style></head>'
            f'<body><h1>{title}</h1>{words}</body></html>\n')

def build(out):
    B = coursebar.BOOK; os.makedirs(os.path.join(out, 'course'), exist_ok=True)
    put = lambda sem, n, words: open(os.path.join(out, 'course', f'{sem}-{n:02d}.html'), 'w', encoding='utf8').write(page(f'Old lesson plan {n}', words))
    def link(i):
        _, d, what = tuth_map.CLASSES[i - 1]; d = datetime.date.fromisoformat(d)
        return f'<li><a href="{B}class/s1-{i:02d}.html">Class {i}, {d.strftime("%A, %B")} {d.day}: {html.escape(what)}</a></li>'
    for n in S1:
        used = tuth_map.DRAWS.get(n, [])
        put('s1', n, '<p><b>Old plan, not the Spring 2027 schedule.</b> It is no longer published.</p>'
            + (f'<p>Its material is now in:</p><ul>{"".join(link(i) for i in used)}</ul>' if used else '') + f'<p><a href="{B}">The course calendar</a></p>')
    for n in S2:
        put('s2', n, f'<p>This was a draft for a later term, whose meeting days are not set. It is no longer published.</p><p><a href="{B}">The course calendar</a></p>')
    return len(S1) + len(S2)
