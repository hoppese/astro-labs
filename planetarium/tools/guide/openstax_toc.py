"""tools/guide/openstax_toc.py: the map the book uses to embed OpenStax Astronomy 2e sections (tools/guide/openstax_toc.json).

  python3 tools/guide/openstax_toc.py

For each section number ('4.5') it records the page's URL slug, its title, and the anchors of its subsection headings
(title -> id), so that <!--OPENSTAX:4.5|Lunar Phases--> in a chapter becomes a frame opening at that subsection.
Only the table of contents and the heading titles are read, never the text: the book is shown by embedding
OpenStax's own page in the reader's browser, not copied (its terms forbid feeding it to generative AI).
Run it again if OpenStax revises the book and an anchor stops working (the frame then opens at the top of the section).
"""
import json, os, re, sys, time, html, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
BOOK, SLUG = '4c29f9e5-a53d-42c0-bdb5-091990527d79', 'astronomy-2e'
UA = {'User-Agent': 'Mozilla/5.0 (PHYS 115 course site link map)'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read()

rel = json.loads(get('https://openstax.org/rex/release.json'))
ver = rel['books'][BOOK]['defaultVersion']
tree = json.loads(get(f'https://openstax.org{rel["archiveUrl"]}/contents/{BOOK}@{ver}.json'))['tree']

sections = {}
def walk(node):
    for ch in node.get('contents', []):
        if 'contents' in ch: walk(ch); continue
        t = html.unescape(re.sub(r'<[^>]+>', ' ', ch['title'])).split()
        if t and re.fullmatch(r'\d+\.\d+', t[0]):
            sections[t[0]] = dict(slug=ch['slug'], title=' '.join(t[1:]), parts={})
walk(tree)

sys.path.insert(0, HERE)
from book_data import CHAPTERS
def expand(r):
    if not re.match(r'\d', r): return []
    a, b = r.split('-') if '-' in r else (r, r)
    c, s0 = a.split('.'); s1 = b.split('.')[-1]
    return [f'{c}.{i}' for i in range(int(s0), int(s1) + 1)]
want = sorted({s for c in CHAPTERS for r in c['os'] for s in expand(r)}, key=lambda s: tuple(map(int, s.split('.'))))
for s in want:
    if s not in sections: print('not in the book:', s); continue
    page = get(f'https://openstax.org/books/{SLUG}/pages/{sections[s]["slug"]}').decode('utf8', 'ignore')
    for sid, title in re.findall(r'<section[^>]*\bid="([^"]+)"[^>]*>\s*<h[2-5][^>]*data-type="title"[^>]*>(.*?)</h[2-5]>', page, re.S):
        title = html.unescape(re.sub(r'<[^>]+>', '', title)).strip()
        if title and title != 'Learning Objectives': sections[s]['parts'][title] = sid
    time.sleep(0.5)
json.dump(dict(book=SLUG, version=ver, sections=sections), open(os.path.join(HERE, 'openstax_toc.json'), 'w'), indent=1, ensure_ascii=False)
print(f'{len(sections)} sections; subsection anchors for {len(want)} used by the book')
