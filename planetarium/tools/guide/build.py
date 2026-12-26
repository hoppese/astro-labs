"""tools/guide/build.py: builds the guides, planetarium/guide/ (the planetarium's manual and the PHYS 115 guides).

WORDS (Seth, 2026-12-16): students never see the word "lab". Every guide is one of two kinds, and says so:
  PROJECT   real data gathered over more than one class (a telescope project, the noon board): PROJECT_ORDER below lists
            the guides of this term's eight projects (astro-book src/schedule.py PROJECTS), each titled with its project's
            name; the other telescope and multi-week daylight guides are projects too ("More projects").
  ACTIVITY  one sitting in the planetarium or a sim: every planetarium preset, and day-shadow-speed.
The code still says "lab" for both (lab ids, ?lab=, js/labs/): those names are not shown and stay, so that links keep working.


  python3 tools/guide/build.py

- Each tools/guide/src/<lab id>.html (a header comment with title and lede, then <section id> blocks each starting with an <h2>)
  becomes guide/<lab id>.html, with the page frame, the table of contents and the figures filled in (<!--FIG:name--> takes
  tools/guide/<name>.svg.html, made by the figure scripts such as eclipse_figs.py).
- guide/index.html lists every lab of js/labs/presets.js by group, linking those that have a guide.
- js/labs/guides.js tells the planetarium which labs have one (the lab card then links to it).
- A link to another lab's guide that does not exist yet is pointed at that lab in the planetarium instead.
- ALIASES: labs covered by another lab's guide (a section of it). guide/<alias>.html is a small page that sends the reader
  there; the index links straight to the section, and the lab card links to the alias page.
- STEPPED GUIDES (Seth, 2026-12-25): a guide with a file in stepped/ is shown one part at a time at guide/<id>.html. The words
  stay in src/. See stepped_build.py. The long page is not published. To read one: LONG_GUIDES=<a folder outside this repository> python3 build.py.
- DIG DEEPER (keeps a guide short; see dig_layout below and "dig deeper" in guide/guide.css). The main text holds only what a
  student needs to do the lab. Anything extra goes in a block placed right after the paragraph, list, figure or steps it
  belongs to:
      <aside class="dig" data-title="Why a mosaic?"> ...any HTML, figures too... </aside>
  The build turns each into a closed <details class="dig"> (summary "Dig deeper · Why a mosaic?"). On a wide screen it sits
  in a column to the right of the main text, level with the thing it follows, and opens in place; on a narrow screen it is
  an ordinary closed fold right after that thing; printed, only its title shows unless it was opened. Several asides in a
  row share one spot. A guide with no aside looks exactly as before.
  Notes for the instructor, expected values and results go in the private course repository (planetarium-keys), never here.
"""
import html, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skynet_site

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))          # planetarium/
SRC, OUT = os.path.join(HERE, 'src'), os.path.join(ROOT, 'guide')

presets = open(os.path.join(ROOT, 'js', 'labs', 'presets.js'), encoding='utf8').read()
groups = re.search(r"export const GROUPS = \[([^\]]*)\]", presets).group(1)
GROUPS = re.findall(r"'([^']*)'", groups)
LABS = [dict(id=m[0], group=m[1], title=m[2].replace('\\’', '’'), who=m[3]) for m in
        re.findall(r"\{ id: '([^']+)', group: '([^']+)', title: '((?:[^'\\]|\\.)*)', who: '((?:[^'\\]|\\.)*)'", presets)]
# Telescope labs: guides for work on the students' own Skynet images. They are not planetarium labs (no lab card, no
# "Open this lab in the planetarium"), so they are listed here rather than in js/labs/presets.js.
TELESCOPE = [dict(id='skynet-first-images', title='Your first telescope images'),
             dict(id='skynet-moon-size', title='The Moon project: does the Moon change size?'),
             dict(id='skynet-venus-phases', title='Venus, every two weeks'),
             dict(id='skynet-jupiter-moons', title='Jupiter’s moons: 14 nights'),
             dict(id='skynet-asteroid-parallax', title='The astronomical unit from an asteroid'),
             dict(id='skynet-color-images', title='The Moon and Jupiter in color, from your own black-and-white images'),
             dict(id='skynet-observing-project', title='The observing project'),
             dict(id='skynet-star-colors', title='The colors of the stars and their temperatures, in your own images'),
             dict(id='skynet-cluster-hr', title='Build the H–R diagram from your own cluster'),
             dict(id='skynet-cluster-ages', title='How old are your clusters? The turnoff in your own two-filter images'),
             dict(id='skynet-alpha-cen', title='The distance to Alpha Centauri, from three archive images'),
             dict(id='skynet-rr-lyrae', title='How far is a globular cluster? Its RR Lyrae stars, in a week of your images'),
             dict(id='skynet-supernova', title='Cepheids and a Type Ia supernova, from archive images: the next rungs'),
             dict(id='skynet-nebula-color', title='A nebula in color: where stars are born, or how they die'),
             dict(id='skynet-spiral-galaxies', title='Your spiral galaxies: how big, and what color where?'),
             dict(id='skynet-milky-way-rotation', title='The Milky Way’s rotation, from your own radio spectra'),
             dict(id='skynet-galaxy-mass', title='Weighing Andromeda, and the Milky Way, with radio spectra')]
GROUPS.append('Your own telescope images')
LABS += [dict(t, group='Your own telescope images', who='With Skynet’s robotic telescopes and Afterglow (UNC-Chapel Hill)', scope=True) for t in TELESCOPE]
# Daylight astronomy: outdoor work with the Sun (a pinhole gnomon, a window, the solar telescope). Not planetarium labs either;
# not in the schedule (course_data.py) until Seth places them. Figures: daylight_figs.py. Instructor key: the private course repository (planetarium-keys).
DAYLIGHT = [dict(id='day-noon', title='The noon project, part 1: local noon and true north'),
            dict(id='day-sun-climb', title='The noon project, part 2: the Sun’s climb and the tilt of the Earth'),
            dict(id='day-analemma', title='A window analemma: the Sun at the same clock time every week', who='Indoors, at a south-facing window'),
            dict(id='day-shadow-speed', title='A sundial hour: the shadow does not keep steady time'),
            dict(id='day-latitude', title='The noon project, part 3: your latitude two ways', who='Outdoors: a phone or a quadrant by night, the noon board by day'),
            dict(id='day-eratosthenes', title='Spring-break Eratosthenes'),
            dict(id='day-solar-telescope', title='The Sun in the solar telescope: its turning, and the Earth’s oval orbit', who='With the class’s solar telescope')]
GROUPS.append('Daylight astronomy')
LABS += [dict({'who': 'Outdoors, with the Sun, a stick and a card'}, **t, group='Daylight astronomy', scope=True) for t in DAYLIGHT]
BY = {l['id']: l for l in LABS}
# This term's projects (astro-book src/schedule.py PROJECTS), in their order, with the guides each one uses. A project's
# guide is titled with the project's name (one name per project); the noon project's three guides are its parts.
PROJECT_ORDER = [('Your first telescope images', ['skynet-first-images']), ('The Moon project', ['skynet-moon-size']),
                 ('Venus, every two weeks', ['skynet-venus-phases']), ('The noon project', ['day-noon', 'day-sun-climb', 'day-latitude']),
                 ('Spring-break Eratosthenes', ['day-eratosthenes']), ('Jupiter’s moons: 14 nights', ['skynet-jupiter-moons']),
                 ('The astronomical unit from an asteroid', ['skynet-asteroid-parallax']), ('The observing project', ['skynet-observing-project'])]
THIS_TERM = {g for _, gs in PROJECT_ORDER for g in gs}
ONE_SITTING = {'day-shadow-speed'}          # daylight work done in one class: an activity
def kind(lid):
    """'project' or 'activity' (see WORDS above)."""
    return 'project' if BY[lid].get('scope') and lid not in ONE_SITTING else 'activity'
KIND_WORD = {'project': 'Project', 'activity': 'Activity'}
# the long guides on one page, for the instructor only: LONG_GUIDES names a folder outside this (public) repository
PUBLIC = 'https://hoppese.github.io/astro-labs/planetarium/guide/'; LONG = os.path.realpath(os.environ['LONG_GUIDES']) if os.environ.get('LONG_GUIDES') else ''
if LONG and (LONG + os.sep).startswith(os.path.realpath(os.path.join(HERE, '..', '..', '..')) + os.sep): raise SystemExit('LONG_GUIDES must be a folder outside this repository, which is public')
if LONG: os.makedirs(LONG, exist_ok=True)
ready = sorted(f[:-5] for f in os.listdir(SRC) if f.endswith('.html'))
# lab id -> (the guide that covers it, the section id there)
ALIASES = {'proxima-parallax': ('parallax', 'proxima'), 'barnard-parallax': ('parallax', 'barnard'),
           'proper-motion': ('parallax', 'proper-motion'), 'canopus': ('eratosthenes', 'canopus'),
           'sun-apsides': ('obliquity', 'apsides'), 'analemma': ('obliquity', 'analemma'), 'sidereal-day': ('obliquity', 'sidereal-day'),
           'zodiac': ('synodic', 'zodiac'), 'retrograde': ('synodic', 'retrograde'), 'venus-phases': ('elongation', 'venus-phases'),
           'kepler-earth': ('kepler-mars', 'kepler-earth'), 'kepler-orbit': ('kepler-mars', 'kepler-orbit'),
           'venus-transit-2012': ('venus-transit-1769', 'transit-2012'), 'mercury-transit': ('venus-transit-1769', 'mercury'),
           'precession-equinox': ('precession-pole', 'equinox'), 'aberration': ('romer', 'aberration'),
           'star-spectra': ('star-colors', 'spectra'), 'rr-lyrae': ('cepheid-distance', 'rr-lyrae'),
           'cepheid-calibrate': ('cepheid-distance', 'calibrate'), 'sn-types': ('sn-ia', 'sn-types')}
ALIASES = {k: v for k, v in ALIASES.items() if v[0] in ready and k not in ready}

FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' \
        '<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@600&family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet">'
import hashlib, shutil
# the course calculator (astro-book calc.js, calc.css): a copy here, on every guide page and in the planetarium (js/labs/calc.js)
for _f in ('calc.js', 'calc.css'):
    _s = os.path.join(ROOT, '..', '..', 'astro-book', _f)
    if os.path.exists(_s): shutil.copyfile(_s, os.path.join(OUT, _f))
# its gray examples are answers here (“150 million / 384,000” is the half Moon's, 0.7 au is Venus's orbit): others in their place, until astro-book has them;
# and a date sent by the planetarium may end in UTC
_c = os.path.join(OUT, 'calc.js'); _t = open(_c, encoding='utf8').read(); _n = _t.replace("'150 million / 384,000'", "'(2.5 + 7) × 12'").replace("'0.7 au'", "'2.5 light-years'").replace("readings(String(text).toLowerCase(), k)", "readings(String(text).toLowerCase().replace(/(\\d) *utc(?! *[+\\u2212-]? *\\d)/g, '$1'), k)")
# a date plus a length of time is a date (it was a number of days, "63,405.1"), and 129 d 4 h 52 m 40 s is a length of time. For astro-book's calc.js too
for _a, _b in ((r"HMS = /(\d+)\s*h(?:ours?", r"HMS = /(?:(\d+)\s*d(?:ays?)?\s*)?\b(\d+)\s*h(?:ours?"),
               ("s.replace(HMS, (m, h, mi, se) => put('t', (+h + mi / 60", "s.replace(HMS, (m, dd, h, mi, se) => put('t', ((+dd || 0) * 24 + +h + mi / 60"),
               ("const v = evaluate(text, ans), seen = readings(String(text).toLowerCase(), SAME)[1],", "const seen = readings(String(text).toLowerCase(), SAME)[1], SAME_ = seen.d && seen.t ? { a: 1, t: 1 / 24, d: 0 } : SAME, v = evaluate(text, ans, SAME_),"),
               ("evaluate(text, ans, { ...SAME, ...k })", "evaluate(text, ans, { ...SAME_, ...k })"),
               ("    if (kinds.length === 1 && v !== 0) {", "    if (seen.d && !seen.a && close(at({ d: 1000 }), v + 1000)) kind = 'date'; else if (seen.d && seen.t && close(at({ d: 1000 }), v)) kind = 'days';\n    else if (kinds.length === 1 && v !== 0) {"),
               ("    return w.kind === 'angle' ?", "    if (w.kind === 'date') return `= ${new Date(Math.round((w.v - 40000) * 86400) * 1000).toISOString().slice(0, 19).replace('T', ' ')} (a date, on the same clock as yours)`;\n    return w.kind === 'angle' ?")):
    if _b not in _n:
        if _n.count(_a) != 1: raise SystemExit('calc.js has changed: ' + _a[:60])
        _n = _n.replace(_a, _b)
if _n != _t: open(_c, 'w', encoding='utf8').write(_n)
_v = lambda f: hashlib.md5(open(os.path.join(OUT, f), 'rb').read()).hexdigest()[:8]
CALC = f'<link rel="stylesheet" href="calc.css?v={_v("calc.css")}"><script defer src="calc.js?v={_v("calc.js")}" data-mount data-figs="6"></script><link rel="stylesheet" href="calc-move.css?v={_v("calc-move.css")}"><script defer src="calc-move.js?v={_v("calc-move.js")}"></script>'
CSSV = hashlib.md5(open(os.path.join(OUT, 'guide.css'), 'rb').read()).hexdigest()[:8]     # a version on the stylesheet's URL, so an edit is never hidden by a cache
JSV = hashlib.md5(open(os.path.join(OUT, 'guide.js'), 'rb').read()).hexdigest()[:8]
BV = hashlib.md5(open(os.path.join(OUT, 'bodies.js'), 'rb').read()).hexdigest()[:8]     # the figure kit guide.js imports (guide/bodies.js)
def head(title, desc, calc=False):
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<title>{html.escape(title)}</title><meta name="description" content="{html.escape(desc)}"><link rel="icon" type="image/png" href="../icons/icon-192.png">{FONTS}<link rel="stylesheet" href="guide.css?v={CSSV}">{CALC if calc else ""}</head><body>')
import sys; sys.path.insert(0, HERE)
import coursebar
BAND = coursebar.bar('../')                # the PHYS 115 course site's flat top bar (coursebar.py)
BAND_P = coursebar.bar('../', 'projects')   # ... on a project's guide, with Projects marked

def fix_links(body):
    def sub(m):
        lab = m.group(1)
        if lab in ready or lab in ALIASES or lab == 'index': return m.group(0)
        return f'href="../?lab={lab}" target="_blank" rel="noopener"' if lab in BY else m.group(0)
    return re.sub(r'href="([a-z0-9-]+)\.html"', sub, body)

from html.parser import HTMLParser
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
class _Tree(HTMLParser):
    """Element spans (start and end offsets in the text) with their children, enough to find an aside's previous sibling."""
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text, self.lines = text, [0]
        for ln in text.split('\n')[:-1]: self.lines.append(self.lines[-1] + len(ln) + 1)
        self.root = dict(tag='', attrs={}, kids=[]); self.stack = [self.root]
        self.feed(text); self.close()
    def _at(self): l, c = self.getpos(); return self.lines[l - 1] + c
    def handle_starttag(self, tag, attrs):
        a = self._at(); n = dict(tag=tag, attrs=dict(attrs), start=a, open_end=a + len(self.get_starttag_text()), kids=[])
        if tag in VOID: n['end'] = n['open_end']; self.stack[-1]['kids'].append(n)
        else: self.stack.append(n)
    def handle_startendtag(self, tag, attrs):
        a = self._at(); self.stack[-1]['kids'].append(dict(tag=tag, attrs=dict(attrs), start=a, end=a + len(self.get_starttag_text()), kids=[]))
    def handle_endtag(self, tag):
        if not any(n['tag'] == tag for n in self.stack[1:]): return
        a = self._at(); close = self.text.index('>', a) + 1
        while True:
            n = self.stack.pop(); n['close_start'], n['end'] = (a, close) if n['tag'] == tag else (n.get('close_start', a), a)
            self.stack[-1]['kids'].append(n)
            if n['tag'] == tag: break

def dig_layout(body, lab_id):
    """<aside class="dig" data-title="..."> after an element -> <div class="dig-pair"><details class="dig">...</details>element</div>.
    The details come first so that on a wide screen they float into the right-hand column level with the element's top;
    on a narrow screen the pair is a flex column that shows them after it (guide.css, "dig deeper")."""
    tree = _Tree(body)
    def is_dig(n): return n['tag'] == 'aside' and 'dig' in (n['attrs'].get('class') or '').split()
    groups = []                                     # (prev sibling or None, [dig asides])
    def walk(n):
        kids = n['kids']; i = 0
        while i < len(kids):
            if is_dig(kids[i]):
                j = i
                while j < len(kids) and is_dig(kids[j]): j += 1
                groups.append((kids[i - 1] if i else None, kids[i:j])); i = j
            else: walk(kids[i]); i += 1
    walk(tree.root)
    for prev, digs in sorted(groups, key=lambda g: -g[1][0]['start']):
        out = wide = ''
        for d in digs:
            t = d['attrs'].get('data-title')
            if not t: print(f'warning: {lab_id}: an <aside class="dig"> with no data-title')
            inner = body[d["open_end"]:d["close_start"]]
            # A block that holds something to operate (an interactive figure, sliders) is too cramped in the side column:
            # it is written AFTER the element, so that when opened it spreads across the text column and moves the text
            # below it down (guide.css, "dig-wide"). Closed, it is a title in the side column like the others.
            big = bool(re.search(r'data-ix=|class="ix\b|<canvas|<input|<select|<button', inner))
            # ... and so is a block holding a drawing made for the full text width (an SVG 500 or more units wide)
            big = big or any(float(w) >= 500 for w in re.findall(r'<svg[^>]*viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ', inner))
            one = (f'<details class="dig{" dig-wide" if big else ""}"><summary><span class="dig-k">Dig deeper</span> <span class="dig-t">{t or "More"}</span></summary>'
                   f'<div class="dig-body">{inner}</div></details>')
            if big: wide += one
            else: out += one
        a = prev['start'] if prev else digs[0]['start']
        keep = body[prev['start']:prev['end']] if prev else ''
        body = body[:a] + '<div class="dig-pair">' + out + keep + wide + '</div>' + body[digs[-1]['end']:]
    return body

def safe_box(lab_id):
    """The eye-safety box of the stepped guide (its header's safety: line), on the long page too."""
    import stepped_build
    f = os.path.join(HERE, 'stepped', lab_id + '.html'); m = os.path.exists(f) and re.search(r'^safety: (\w+)', open(f, encoding='utf8').read().split('-->')[0], re.M)
    return '' if not m or m[1] == 'none' else stepped_build.shell().safety(m[1])
STEPPED = {f[:-5] for f in os.listdir(os.path.join(HERE, 'stepped')) if f.endswith('.html')}      # guides shown one part at a time (stepped_build.py)
def page(lab_id):
    src = skynet_site.read(os.path.join(SRC, lab_id + '.html'))
    meta = dict(re.findall(r'^(\w+):\s*(.+)$', re.search(r'<!--(.*?)-->', src, re.S).group(1), re.M))
    body = src[src.index('-->') + 3:]
    body = re.sub(r'<!--FIG:([\w-]+)-->', lambda m: open(os.path.join(HERE, m.group(1) + '.svg.html'), encoding='utf8').read(), body)
    body = fix_links(body)
    dig = 'class="dig"' in body
    if dig: body = dig_layout(body, lab_id)
    toc = re.findall(r'<section id="([^"]+)">\s*<h2>(.*?)</h2>', body)
    lab = BY[lab_id]
    title = meta.get('title', lab['title'])
    k = kind(lab_id)
    out = head(f'{title} · {KIND_WORD[k]} guide', meta.get('lede', ''), calc=True) + (BAND_P if k == 'project' else BAND)
    out += '<div class="wrap has-dig">' if dig else '<div class="wrap">'
    out += (f'<header class="lab"><div class="eyebrow">{KIND_WORD[k]} · {html.escape(lab["group"])}</div><h1>{title}</h1>'
            f'<p class="who">{lab["who"]}</p>' + ('' if lab.get('scope') else f'<p><a class="go" href="../?lab={lab_id}" target="_blank" rel="noopener">Open this activity in the planetarium ↗</a></p><p class="lost">Lost, or clicked something by mistake? <b>Back to this step</b> in the activity panel puts the date, place and view back; your measurements stay.</p>'
               '<p class="lost"><b>Calculator:</b> the round button at the bottom right of this page, or <b>Calculator</b> in the activity panel. Type an angle as you read it, such as 40° 27′ 05″, and it gives decimal degrees. (1° is 60′, arcminutes; 1′ is 60″, arcseconds.) It also reads clock times and dates, and converts units.</p>') +
            f'<p class="lede">{meta.get("lede", "")}</p>'
            # a project guide that is not part of this term's projects: its dates are from a draft for a later term (2026-12-20)
            + ('<p class="sketch-note">Not on the Spring 2027 schedule. Its dates are given in class.</p>' if lab.get('scope') and lab_id not in THIS_TERM else '')
            + '</header>')
    out += safe_box(lab_id)
    out += '<nav class="toc" aria-label="On this page"><b>On this page</b><ol>' + ''.join(f'<li><a href="#{i}">{t}</a></li>' for i, t in toc) + '</ol></nav>'
    # interactive figures (guide/guide.js); the import map gives the figure kit it imports a version too, so an edit is never hidden by a cache
    js = (f'<script type="importmap">{{"imports": {{"./bodies.js": "./bodies.js?v={BV}"}}}}</script>'
          f'<script type="module" src="guide.js?v={JSV}"></script>') if 'class="ix"' in body else ''
    out += '<main>' + body + '</main></div>' + js + '</body></html>\n'
    if lab_id in STEPPED:      # the stepped guide has this address (stepped_build.py). The long page is written only on request, and never into this public repository
        if not LONG: return
        out = re.sub(r'\b(href|src)="(?![a-z]+:|#|//)([^"]*)"', lambda m: f'{m[1]}="{urllib.parse.urljoin(PUBLIC, m[2])}"', out)
        open(os.path.join(LONG, lab_id + '.html'), 'w', encoding='utf8').write(out); return
    open(os.path.join(OUT, lab_id + '.html'), 'w', encoding='utf8').write(out)

ADVANCED = {'kepler-earth', 'kepler-orbit', 'cepheid-calibrate'}      # the ones with adv: in stepped/
def index():
    def li(l):
        t = l['title']
        if l['id'] in ready: return f'<li><a href="{l["id"]}.html">{t}<small>guide</small></a></li>'
        if l['id'] in STEPPED: return f'<li><a href="{l["id"]}.html">{t}<small>{"advanced, optional" if l["id"] in ADVANCED else "guide"}</small></a></li>'
        if l['id'] in ALIASES: g, sec = ALIASES[l['id']]; return f'<li><a href="{g}.html#{sec}">{t}<small>part of the {g.replace("-", " ")} guide</small></a></li>'
        return f'<li><span>{t}<small>coming</small></span></li>'
    out = head('Guides · Planetarium', 'Guides for the projects and the planetarium activities: background, diagrams and the steps in detail.') + BAND
    out += ('<main class="wrap"><header class="lab"><div class="eyebrow">PHYS 115 · Planetarium</div><h1>Guides</h1>'
            '<p class="lede"><b>Projects</b> run over several classes, with your own telescope images or the Sun. <b>Activities</b> take one sitting, '
            'mostly in the planetarium, which sets the date, the place and the view. The guides add the background, diagrams and the steps in detail. '
            'They never give the answers.</p></header>')
    out += '<h2 class="kind-h" id="projects">Projects</h2><div class="groups"><div class="group"><h2>This term</h2><ul>'
    for name, gs in PROJECT_ORDER:
        out += ''.join(li(BY[g]) for g in gs if g in BY)
    out += '</ul></div>'
    for g in GROUPS:
        labs = [l for l in LABS if l['group'] == g and kind(l['id']) == 'project' and l['id'] not in THIS_TERM]
        if labs: out += f'<div class="group"><h2>More projects: {html.escape(g[0].lower() + g[1:])}</h2><ul>' + ''.join(li(l) for l in labs) + '</ul></div>'
    out += '</div><h2 class="kind-h" id="activities">Activities</h2><div class="groups">'
    for g in GROUPS:
        labs = [l for l in LABS if l['group'] == g and kind(l['id']) == 'activity']
        if labs: out += f'<div class="group"><h2>{html.escape(g)}</h2><ul>' + ''.join(li(l) for l in labs) + '</ul></div>'
    out += '</div></main></body></html>\n'
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(out)

os.makedirs(OUT, exist_ok=True)
for r in ready:
    if r not in BY: raise SystemExit(f'guide source {r}.html: no lab with that id')
    page(r)
index()
for a, (g, sec) in ALIASES.items():
    if a in STEPPED: continue
    to = f'{g}.html#{sec}'
    open(os.path.join(OUT, a + '.html'), 'w', encoding='utf8').write(
        f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url={to}">'
        f'<title>{html.escape(BY[a]["title"])} · Activity guide</title><link rel="canonical" href="{to}"></head>'
        f'<body><p>This activity is covered in <a href="{to}">the {html.escape(BY[g]["title"])} guide</a>.</p></body></html>\n')
import stepped_build
stepped_build.build(OUT, BY, ALIASES, head, lambda k: BAND_P if k == 'project' else BAND, kind, KIND_WORD, THIS_TERM, fix_links, _v)
open(os.path.join(ROOT, 'js', 'labs', 'guides.js'), 'w', encoding='utf8').write(
    '// labs/guides.js: GENERATED by tools/guide/build.py. The labs that have a guide page in guide/ (the lab card links to it).\n'
    f'export const GUIDES = new Set({sorted([r for r in ready if not BY[r].get("scope")] + list(ALIASES))!r});\n'.replace("'", "'"))
print(f'{len(ready)} guide(s): {", ".join(ready)}' + (f'; covered by another guide: {", ".join(ALIASES)}' if ALIASES else '') + f'; index of {len(LABS)} labs in {len(GROUPS)} groups')
import course_build, course_data, json as _json
_n, _w = course_build.build(HERE, OUT, BY, ready, ALIASES, head, fix_links)
print(f'course (old MWF plan, unlinked): {_n} class pages, {_w} lesson plans written')
import homework_build
_mf = os.path.join(HERE, 'moodle_links.json')
_hw = homework_build.build(HERE, OUT, course_data.SEMESTERS, BY, ready, ALIASES, head, fix_links, _json.load(open(_mf)) if os.path.exists(_mf) else {})
print(f'homework (old MWF plan, unlinked): {sum(len(s["rows"]) - 1 for s in course_data.SEMESTERS)} pages, {_hw} written')
# The PHYS 115 course site moved to its own repository, astro-book (2026-12-15): its calendar, Bridges, class pages and book
# are built there. What stays here: the lab guides (the planetarium's manual, also the course's Labs), and the old MWF class
# and homework pages, unlinked, at their old addresses. The old entry points send readers to the course site:
import book_data
B = coursebar.BOOK
os.makedirs(os.path.join(OUT, 'book'), exist_ok=True)
for c in book_data.CHAPTERS:
    open(os.path.join(OUT, 'book', c['id'] + '.html'), 'w', encoding='utf8').write(
        coursebar.pointer(f'{B}book/{c["id"]}.html', c['title'] + ' · PHYS 115 book', 'This chapter of the PHYS 115 book has moved to the course site.'))
open(os.path.join(OUT, 'book', 'index.html'), 'w', encoding='utf8').write(coursebar.pointer(f'{B}book/index.html', 'PHYS 115 book', 'The PHYS 115 book has moved to the course site.'))
open(os.path.join(OUT, 'course', 'index.html'), 'w', encoding='utf8').write(coursebar.pointer(B, 'PHYS 115', 'The PHYS 115 course site has moved: its calendar is the new front page.'))
open(os.path.join(OUT, 'course', 's1.html'), 'w', encoding='utf8').write(coursebar.pointer(B, 'Spring 2027 · PHYS 115', 'The Spring 2027 schedule is now the calendar of the PHYS 115 course site (Tuesdays and Thursdays).'))
print(f'pointers to the course site ({B}): book/ ({len(book_data.CHAPTERS)} chapters and the index), course/index.html, course/s1.html')
# the labs and their guides, for the course site's Labs page and class pages (astro-book reads this file)
_labs = []
for l in LABS:
    g = f'{l["id"]}.html' if l['id'] in ready else (f'{ALIASES[l["id"]][0]}.html#{ALIASES[l["id"]][1]}' if l['id'] in ALIASES else None)
    _labs.append(dict(id=l['id'], group=l['group'], title=l['title'], who=l['who'], scope=bool(l.get('scope')), guide=g, kind=kind(l['id'])))
open(os.path.join(OUT, 'labs.json'), 'w', encoding='utf8').write(_json.dumps(dict(groups=GROUPS, labs=_labs), ensure_ascii=False, indent=1) + '\n')
