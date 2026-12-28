#!/usr/bin/env python3
"""shell/build.py: the stepped lab guides.   python3 frontier/shell/build.py            (all guides, and frontier/index.html)

Each <lab>/<name>.src.html (a small content file, see README.md) becomes <lab>/<name>.html: one part on the screen at a time.
The build stops with GUIDE: ... when a block is not understood, when a part has no check, or when the times do not fit a class."""
import glob, html, json, os, re, sys
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import doing      # noqa: E702  the numbered steps, and the words that say how each box is filled
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.dirname(H); esc = lambda t: html.escape(t, quote=True)
CLASS_MIN = 69       # 80 minutes less the Kickoff (6) and the exit ticket (5)
LIVE = 'https://hoppese.github.io/astro-labs/planetarium/guide/'       # the house style and the course calculator
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@600&family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@600&display=swap" rel="stylesheet">'
ID = re.compile(r'^[A-Za-z][A-Za-z0-9]*$'); where = ''
def fail(m): raise SystemExit(f'GUIDE: {where}: {m}')
def fnv(s):          # as astro-book src/bridge_steps.py: the right choice is not written in plain sight
    h = 0x811c9dc5
    for b in s.encode('utf8'): h ^= b; h = (h * 0x01000193) & 0xffffffff
    return f'{h:08x}'
FUNCS = r'\b(abs|sqrt|cbrt|sin|cos|avg|ln|log|frac|most|least|firstof|lastof|yearly|interp|atan|peakat|later)\b'          # what a formula may use (guide.js FN)
def cut(s): return [p.strip() for p in s.split('|')]
# what a number can be at all, by what it is. A range is wide: it says that something cannot be, never what the answer is.
# the names of the places a step can be in, besides doing.PLACE; the words at a box say what sends to it
doing.PLACE.update(mosaic='On the page My block of Orion', checker='On the checker page')
SKY = re.compile(r'^(?:separation|magnitude|position|time|altitude|azimuth)\b')
def home(inner):
    """Where the steps of a part are done: the first page it opens."""
    m = re.search(r'<a class="go beside" href="([^"]*)"', inner); u = m[1] if m else ''
    return 'planetarium' if 'planetarium' in u else 'skynet' if 'skynet' in u else 'checker' if 'checker' in u else 'mosaic' if 'student.html' in u else 'graph' if 'tool.html' in u else 'guide'
def steps(t, at, own=True):
    """Each <li> of an <ol class="steps"> is ONE numbered step, as it was written: what to do in plain ink, what is only to be read below it, muted.
    Every run of steps stands in its own bar (doing.bars) with the place at the top; <!--in graph--> at the start of a step changes it from there on. A step without anything to do is a line to read."""
    n, now, none = 0, None, []
    def one(m):
        nonlocal n, now
        out, open_, here = '<div class="steps">', False, at
        now = None      # the name of the place stands at the top of every bar
        for a, z in doing.lis(m[0]):
            inner = m[0][a.end():z]; c = re.match(r'\s*<!--in (\w+)-->', inner)
            if c: here = c[1] if c[1] in doing.PLACE else fail(f'<!--in {c[1]}-->: one of {", ".join(doing.PLACE)}'); inner = inner[c.end():]
            items, k = doing.step(inner, here); items = [list(x) for x in items]
            if k and len(items) > 1 and items[0][0] == 'why' and items[1][0] == 'act': items[1][1] = items[0][1].strip() + ' ' + items[1][1].strip(); items.pop(0)      # a step never starts with a muted line beside its number
            body = ''.join(f'<span class="do">{doing.mark(x[1].strip(), here, own)}</span>' if x[0] == 'act' else f'<p class="why">{x[1].strip()}</p>' if x[0] == 'why' else x[1] for x in items)
            body = re.sub(r'(?<=[.?!:)])((?:</\w+>)*)(?=[A-Z][a-z]+ )', r'\1 ', body)
            body = body.replace('</span><span class="do">', '</span> <span class="do">')
            if not k:
                none.append(re.sub(r'\s+', ' ', doing.strip(inner))[:110]); body = re.sub(r'<p class="why">(.*?)</p>$', r'<p class="read">\1</p>', body, flags=re.S)
                if open_: out += '</li></ol>'; open_ = False
                out += body; continue
            if here != now or not open_:
                if open_: out += '</li></ol>'
                if here != now: out += f'<p class="place">{doing.PLACE[here]}</p>'
                now = here; out += f'<ol class="acts" start="{n + 1}">'; open_ = True
            else: out += '</li>'
            n += 1; out += f'<li class="act">{body}'
        return '<div class="steps">' + doing.bars(out[len('<div class="steps">'):] + ('</li></ol>' if open_ else '')) + '</div>'
    return re.sub(r'<ol class="steps">.*?</ol>', one, t, flags=re.S), none
def sender(t):
    """“Arrives when you press …”: the graph page's button has another name than the planetarium's."""
    def one(r): return r[0] if SKY.match(doing.at(r[0], 'get') or '') else r[0].replace(doing.BY['send'], 'Arrives when you press Send my numbers to the guide.')
    return re.sub(r'<tr><th scope="row">(?:(?!</tr>).)*?data-by="send".*?</tr>', one, t, flags=re.S)
KIND = {'percent': ('0.0001 A share cannot be zero or less.', '100 A share cannot be more than 100%: that is all of it.'),
        'height': ('-90 A height runs from −90° (straight down) to 90° (straight up).', '90 A height runs from −90° (straight down) to 90° (straight up).'),
        'suns': ('0.001 A mass cannot be zero or negative.', '1000 That is too heavy for one star, or for what one star can leave behind.')}
def options(parts):
    kind = next((p.strip()[5:] for p in parts if p.strip().startswith('kind=')), None)
    if kind and kind not in KIND: fail(f'kind={kind}: one of {", ".join(KIND)}')
    o = dict(zip(('min', 'max'), KIND[kind])) if kind else {}; parts = [p for p in parts if not p.strip().startswith('kind=')]
    for p in parts:
        if not p: continue
        if p.startswith('='): o['calc'] = p[1:].strip()
        elif re.match(r'^(get|from|tol|given|start|min|max|above|below|between|at|like|figs|fits|of|is|pace|with|nth|after|halfway|unlike|bearing|largest|day|fx|plus|to|must|not|in|claim|site|agree|apart|since|stamp|begins|eastof|best|oneof|cost|accept|side|elapsed|signs)=', p): k, v = p.split('=', 1); o[k] = v.strip()
        elif p in ('opt', 'edit', 'page', 'text', 'keep', 'ask', 'strict', 'again', 'sameref', 'one', 'name', 'mean'): o[p] = '1'
        else: fail(f'option not understood: {p}')
    bad = re.search(FUNCS + r'(?!\s*\()', o.get('calc', ''))
    if bad: fail(f'"{bad[1]}" is the name of a function: give that box another id')
    return ''.join(f' data-{k}="{esc(v)}"' for k, v in o.items()), o
def box(fid, label, unit, attrs, o):
    if os.path.basename(F) == 'frontier' and 'shell' not in where and not {'calc', 'text', 'given', 'from'} & set(o) and not {'min', 'max'} <= set(o): fail(f'{fid}: a measured number needs a range: kind=…, or min= and max= with a few words each')
    v = f' value="{esc(o["given"])}" readonly' if 'given' in o else f' value="{esc(o["start"])}"' if 'start' in o else ''
    return f'<input class="fld" id="f-{fid}" data-f="{fid}" data-label="{esc(label)}" data-unit="{esc(unit)}"{attrs} type="text" autocomplete="off"{"" if "text" in o else " inputmode=decimal"} aria-label="{esc(re.sub("<[^>]+>", "", label.replace("<small>", " ")))}{", in " + esc(unit) if unit else ""}"{v}>'

def check(arg, lines, used):
    cid = arg.strip(); ask, ch = '', []
    if not re.match(r'^[\w-]+$', cid) or 'check ' + cid in used: fail(f'check id "{cid}"')
    used.add('check ' + cid)
    for l in lines:
        if l[0] == '?': ask = l[1:].strip()
        elif l[0] in '+-': t, _, why = l[1:].partition('::'); ch.append((t.strip(), l[0] == '+', why.strip()))
        else: fail(f'check {cid}: {l}')
    if not ask or not 2 <= len(ch) <= 4 or sum(c[1] for c in ch) != 1: fail(f'check {cid}: a question (?), 2 to 4 choices, one of them right (+)')
    if any(not c[1] and not c[2] for c in ch): fail(f'check {cid}: every wrong choice needs its reason (- choice :: why)')
    right = [i for i, c in enumerate(ch) if c[1]][0]; blank = '___' in ask
    ask = ask.replace('___', f'<span class="rc-blank"><span class="sr">blank</span></span><span class="rc-ans" hidden>{ch[right][0]}</span>')
    return (f'<div class="rc" data-rc="{cid}" data-v="{fnv(f"{cid}|{right}")}" role="group" aria-label="{"Fill in the blank" if blank else "Quick check"} (not graded)"><span class="rc-head"><span class="rc-k">{"Fill in the blank" if blank else "Quick check"}</span> <span class="rc-ng">not graded</span></span>'
            f'<span class="rc-ask">{ask}</span><span class="rc-opts">' + ''.join(f'<button type="button" class="rc-opt" data-k="{i}">{c[0]}</button>' for i, c in enumerate(ch)) + '</span><span class="rc-fb" aria-live="polite"></span>'
            + ''.join(f'<span class="rc-why" data-k="{i}" hidden>{c[2]}</span>' for i, c in enumerate(ch) if c[2]) + '</div>')
def keep(o):
    """Said before the box is filled in: a box that needs its figures (keep, or figs=3)."""
    return '<small class="keepf">Keep three figures</small>' if 'keep' in o or o.get('figs') == '3' else ''
def fields(arg, lines, used):
    out = f'<table class="rec flds" data-title="{esc(arg)}"><caption>{arg}</caption>'
    for l in lines:
        p = cut(l)
        if len(p) < 3 or not ID.match(p[0]) or p[0] in used: fail(f'field: "{l}" (id | label | unit | options; ids are letters and digits, used once)')
        used.add(p[0]); a, o = options(p[3:]); out += f'<tr><th scope="row">{p[1]}{keep(o)}</th><td>{box(p[0], p[1], p[2], a, o)} <span class="u">{p[2]}</span><div class="how" data-for="{p[0]}"></div></td></tr>'
    return out + '</table>'
def grid(arg, lines, used):
    gid, title = (cut(arg) + [''])[:2]; cols, rows, n, need, hand, head, night, must = [], [], 0, None, 0, '', '', ''
    if not ID.match(gid) or gid in used: fail(f'grid id "{gid}"')
    used.add(gid)
    for l in lines:
        k, _, v = l.partition(':'); v = v.strip()
        if k == 'col': p = cut(v); cols.append((p[0], p[1], p[2], p[3:])); 
        elif k == 'row': p = cut(v); rows.append((p[0], dict(x.split('=', 1) for x in p[1:])))
        elif k == 'rows': n = int(v)
        elif k == 'need': need = int(v)
        elif k == 'hand': hand = int(v)
        elif k == 'head': head = v
        elif k == 'with': must = v      # these rows have to be filled, whatever else is
        elif k == 'night': night = v      # one row is one night: the column with the time of its picture (guide.js, nightly)
        else: fail(f'grid {gid}: {l}')
    if n: rows += [(str(i + 1), {}) for i in range(len(rows), len(rows) + n)]
    out = f'<div class="gridw"><table class="rec grid" id="g-{gid}" data-g="{gid}" data-title="{esc(title)}" data-need="{len(rows) if need is None else need}" data-hand="{hand}"{f' data-night="{night}"' if night else ''}{f' data-with="{must}"' if must else ''}><caption>{title}</caption><thead><tr><th scope="col">{head}</th>'
    out += ''.join(f'<th scope="col">{c[1]}{f"<small>{c[2]}</small>" if c[2] else ""}{keep(options(c[3])[1])}</th>' for c in cols) + '</tr></thead><tbody>'
    for i, (name, given) in enumerate(rows, 1):
        out += f'<tr data-row="{esc(name)}"><th scope="row">{name}</th>'
        for c in cols:
            g = given.get(c[0]); a, o = options(c[3] + ([] if g is None else ['=' + g[1:], 'page'] if g[0] == '@' else [f'given={g}']))      # @name: the page copies a value from another table
            if 'given' in o: a = re.sub(r' data-get="[^"]*"', '', a)
            out += f'<td>{box(f"{gid}_{c[0]}_{i}", f"{name}: {c[1]}", c[2], a, o)}</td>'
        out += '</tr>'
    return out + f'</tbody></table><div class="how" data-for="{gid}"></div><p class="gbar"><button type="button" class="mini csv" data-g="{gid}">Download as CSV</button></p></div>'
def plot(arg, lines, used):
    pid, title = (cut(arg) + [''])[:2]; o = {'y': [], 'slider': []}
    for l in lines:
        k, _, v = l.partition(':'); p = cut(v)
        if k in ('y', 'slider'): o[k].append(p)
        elif k in ('x', 'fit', 'range', 'log', 'flip', 'zero', 'names', 'zoom', 'close', 'fold', 'opt'): o[k] = p
        else: fail(f'plot {pid}: {l}')
    for s in o['slider']:
        if len(s) < 7: fail(f'plot {pid}: slider: id | label | min | max | step | start | unit')
        used.add(s[0])
    sl = ''.join(f'<div class="sl"><label for="f-{s[0]}">{s[1]}</label><input type="range" class="fld" id="f-{s[0]}" data-f="{s[0]}" data-label="{esc(s[1])}" data-unit="{esc(s[6])}" data-slider="1" min="{s[2]}" max="{s[3]}" step="{s[4]}" value="{s[5]}"><output></output></div>' for s in o['slider'])
    return f'<figure class="plot"{" data-opt=1" if "opt" in o else ""} data-title="{esc(title)}" data-plot="{esc(json.dumps(o))}"><canvas role="img" aria-label="{esc(title)}. The numbers are in the table."></canvas>{sl}<figcaption>{title}</figcaption></figure>'
def cost(arg, lines, used):
    """<!--COST 5-->: the exposures of this part (boxes with cost=) added up in dollars; over the limit the next part stays closed."""
    return f'<div class="cost" data-limit="{float(arg):g}" role="status"></div>'
def write(arg, lines, used):
    p = cut(arg); a, o = options(p[2:]); used.add(p[0])
    return f'<div class="wr"><label for="f-{p[0]}">{p[1]}</label><textarea class="fld" id="f-{p[0]}" data-f="{p[0]}" data-label="{esc(re.sub("<[^>]+>", "", p[1]))}" data-text="1"{a} rows="2"></textarea></div>'
def shot(arg, lines, used):
    p = cut(arg); a, o = options(p[2:]); return f'<div class="shot" data-shot="{p[0]}"{a}><p><b>Picture:</b> {p[1]}</p><p class="shotbar"><label class="mini">Choose a picture<input type="file" class="sr" accept="image/*"></label> <span>or paste a screenshot here (Ctrl or ⌘ and V).</span></p><img alt="Your picture: {esc(p[1])}" hidden></div>'
def opener(arg, lines, used):
    p = cut(arg); return f'<p><a class="go beside" href="{esc(p[0])}" target="_blank" rel="opener">{p[1]} ↗</a></p>'
# SAFETY: the warning of an activity in which the Sun is up, or is what the students look at. One short, calm wording for all guides, always open, on the hand-in sheet too; scope is firmer.
SAFETY = {
 'sun': '<b>Sun safety</b> Never look straight at the Sun, and never point binoculars, a telescope or a camera at it. By day you only look at shadows and spots of light.',
 'day': '<b>Sun safety</b> Never look straight at the Sun, and never point binoculars, a telescope or a camera at it.',
 'screen': '<b>Sun safety</b> This activity is on the screen only. Never look straight at the real Sun, and never point binoculars, a telescope or a camera at it. A real eclipse or transit needs special solar viewers.',
 'scope': '<b>Solar telescope safety</b> Only your professor sets up and moves the solar telescope. Before anyone looks, your professor checks the filter on the front and caps or removes the finder. Never look at the Sun through binoculars or another telescope, and never put a phone to the eyepiece without your professor. Never look straight at the Sun.'}
def safety(arg, lines=(), used=None):
    if arg not in SAFETY: fail(f'SAFETY {arg}: one of {", ".join(SAFETY)}')
    return f'<div class="safety" data-safety="{arg}" role="note" aria-label="Sun safety">{SAFETY[arg]}</div>'
# words that may mean the real Sun, or something that can hurt an eye: the build stops until the header has a line "safety:"
DANGER = re.compile(r'\boutdoors|\bgo outside|\bsun ?spots?\b|\bsun(?:rise|set|light)\b|\bsolar\b|gnomon|pinhole|\beclipse|\btransits?\b|\blasers?\b|binoculars|\blook(?:ing)? at the Sun|\bthe Sun(?=[^<.]{0,40}\bis up\b)|the Sun’s (?:disk|disc|diameter|width|edge|face|shadow)', re.I)
def practice(arg, lines, used):
    """Made-up numbers (?practice=1): the words after PRACTICE say what they are, then box = value, one a line. In the text it is a button; the rest is in guide.js."""
    PSET.update(about=arg, v={k.strip(): v.strip() for k, _, v in (l.partition('=') for l in lines)})
    return '<p class="prac-go"><a class="mini" href="?practice=1">Practice with made-up numbers</a> Your own work is kept apart.</p>'
PSET = {}
BLOCK = {'PRACTICE': practice, 'SAFETY': safety, 'CHECK': check, 'FIELDS': fields, 'GRID': grid, 'PLOT': plot, 'WRITE': write, 'COST': cost, 'SHOT': shot, 'OPEN': opener}

NOTES, TITLES = [], {}
def build(src):
    global where
    where = os.path.relpath(src, F); d = os.path.dirname(src); name = os.path.basename(src)[:-9]; t = open(src, encoding='utf8').read()
    m = re.match(r'\s*<!--(.*?)-->', t, re.S); meta = dict(re.findall(r'^(\w+):\s*(.+)$', m[1], re.M)); body = ''
    for x in os.environ.get('GUIDE_SET', '').split(): k, v = x.split('=', 1); meta.update({k: v} if k in meta else {})      # GUIDE_SET='mosaic=http://…/mosaic' changes a header line for one build
    body = re.sub(r'\{\{(\w+)\}\}', lambda x: meta[x[1]] if x[1] in meta else fail(f'{{{{{x[1]}}}}}: the header has no such line'), t[m.end():])
    for k in ('title', 'question', 'lede', 'lab', 'group'):
        if k not in meta: fail(f'the header needs "{k}:"')
    used = set(); lab = meta['lab']; PSET.clear()
    seen = DANGER.search(re.sub(r'<!--OPEN[^|]*', '', ' '.join([meta['title'], meta['question'], meta['lede'], body]))); sf = meta.get('safety', '')
    if seen and not sf: fail(f'it speaks of “{seen[0]}”. The header needs "safety: sun" (shadows and spots of light), "safety: day" (outdoors by day), "safety: scope" (a solar telescope), "safety: screen" (the Sun is only shown), or "safety: none" and why. Unless it is none, put <!--SAFETY sun--> at the top of part 1 and of each part done outdoors')
    if sf.startswith('none') and len(sf.split()) < 4: fail('safety: none needs its reason')
    if sf and not sf.startswith('none'):
        first = body.split('</h2>', 1)[-1].lstrip()
        if sf not in SAFETY: fail(f'safety: {sf}: one of {", ".join(SAFETY)}, or none and why')
        if not first.startswith(f'<!--SAFETY {sf}-->'): fail(f'<!--SAFETY {sf}--> must come right after the heading of part 1')
    if re.search(r'<(?:details|aside)\b(?:(?!</(?:details|aside)>).)*<!--SAFETY', body, re.S): fail('the SAFETY box cannot be inside something that folds')
    if len(re.findall(r'<!--(?:PRACTICE|SAFETY|CHECK|FIELDS|GRID|PLOT|WRITE|COST|SHOT|OPEN)\b', body)) != len(re.findall(r'<!--(?:PRACTICE|SAFETY|CHECK|FIELDS|GRID|PLOT|WRITE|COST|SHOT|OPEN)\b.*?-->', body, re.S)): fail('a block is not closed')
    body = re.sub(r'<!--(PRACTICE|SAFETY|CHECK|FIELDS|GRID|PLOT|WRITE|COST|SHOT|OPEN)\b ?([^\n]*?)(?:\n(.*?))?-->', lambda x: BLOCK[x[1]](x[2].strip(), [l.strip() for l in (x[3] or '').split('\n') if l.strip()], used), body, flags=re.S)
    if re.search(r'<!--[A-Z]', body): fail('unknown block ' + re.search(r'<!--[A-Z]\w*', body)[0])
    body = re.sub(r'<aside class="dig" data-title="([^"]*)">', r'<details class="dig"><summary><span class="dig-k">Dig deeper</span> <span class="dig-t">\1</span></summary><div class="dig-body">', body)
    body = re.sub(r'<aside class="adv" data-title="([^"]*)" data-min="(\d+)">', r'<details class="adv"><summary><span class="dig-k">Advanced: work it out · about \2 more minutes</span> <span class="dig-t">\1</span></summary><div class="dig-body">', body).replace('</aside>', '</div></details>')
    body = sender(doing.captions(body, lambda g: TITLES.get(g, g))); body = doing.earlier(body)
    secs = re.findall(r'<section id="([\w-]+)"([^>]*)>\s*<h2>(.*?)</h2>(.*?)</section>', body, re.S)
    if not secs or secs[-1][0] != 'handin': fail('the last section must be <section id="handin">')
    parts, out = {'ideas': 0, 'project': 0}, ''
    for i, (sid, at, h2, inner) in enumerate(secs):
        at = dict(re.findall(r'data-(\w+)="([^"]*)"', at)); part, mn = at.get('part', 'project'), int(at.get('min', 0))
        if part not in parts or not mn: fail(f'section {sid}: data-part="ideas" or "project", and data-min')
        parts[part] += 0 if at.get('optional') else mn; plain = re.sub(r'<details class="adv">.*?</details>', '', inner, flags=re.S)
        opt = 'optional' in at
        if sid != 'handin' and not opt and 'class="rc"' not in plain: fail(f'section {sid} has no check')
        if sid != 'handin':
            inner, none = steps(inner, at.get('place') or home(inner), doing.OWN.search(inner)); hints = [f'no action: {x}' for x in none] + doing.buried(inner)
            for x in hints: NOTES.append(f'{where} {sid}: {x}')
            w = doing.will(inner, at.get('will', '')); s_ = re.match(r'\s*<div class="safety.*?</div>', inner, re.S); k_ = s_.end() if s_ else 0; inner = inner[:k_] + w + inner[k_:]
        inner = re.sub(r'<table class="rec flds".*?</table>', doing.alltyped, inner, flags=re.S); inner = inner if sid == 'handin' else doing.boxes(inner)
        if sid == 'handin': inner += '<div id="sheet"></div>'
        out += f'<section class="step" id="{sid}" data-title="{esc(re.sub("<[^>]+>", "", h2))}" data-part="{part}" data-min="{mn}"{" data-optional" if opt else ""}{f' data-skip="{at["skip"]}"' if "skip" in at else ""}><h2>{h2}{" <small>(optional)</small>" if opt else ""}</h2>{inner}</section>'
    lost = [f for f in PSET.get('v', {}) if f'data-f="{f}"' not in out]
    if lost: fail(f'PRACTICE fills boxes that are not there: {", ".join(lost)}')
    done_ = [f for f in PSET.get('v', {}) if re.search(rf'data-f="{f}"[^>]* data-calc=', out)]
    if done_: fail(f'PRACTICE fills what the student works out: {", ".join(done_)}')
    pset = '<script type="application/json" id="practice">' + json.dumps(PSET, ensure_ascii=False).replace('</', '<\\/') + '</script>' if PSET else ''
    talk = cut(meta['talk']) if 'talk' in meta else None
    if talk: parts['ideas'] += int(talk[0])
    total = sum(parts.values())
    if total > CLASS_MIN and meta.get('span') != 'free': fail(f'{total} minutes; a class has {CLASS_MIN} after the Kickoff and before the exit ticket')
    plan = f'<b>Today’s ideas:</b> {parts["ideas"]} minutes' + (f' ({talk[0]} of them a talk: {talk[1]})' if talk else '') + f'. <b>Project time:</b> {parts["project"]} minutes.' if parts['ideas'] else f'About {parts["project"]} minutes.'
    if 'plan' in meta: plan += ' ' + meta['plan']
    up = os.path.relpath(H, d)
    out = re.sub(r'<!--(?:in|named|words) .*?-->', '', out)
    out = doing.hints(out)
    page = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="data:,"><title>{esc(meta["title"])} · Guide</title>{FONTS}'
            f'<link rel="stylesheet" href="{LIVE}guide.css"><link rel="stylesheet" href="{LIVE}calc.css"><link rel="stylesheet" href="{up}/guide.css"><link rel="stylesheet" href="{up}/doing.css"><script defer src="{LIVE}calc.js" data-mount data-figs="6"></script></head><body class="sg">'
            f'<main data-guide="{esc(lab)}" data-spreadsheet="{esc(meta.get("spreadsheet", ""))}"><header><div class="eyebrow"><a href="{os.path.relpath(F, d)}/index.html">Guides</a> · {esc(meta["group"])}</div><h1>{meta["title"]}</h1><p class="bigq">{meta["question"]}</p><div class="first"><p class="lede">{meta["lede"]}</p><p class="plan">{plan}</p>{doing.key(out)[0]}</div>{doing.key(out)[1]}</header>'
            f'{out}</main>{pset}<script src="{up}/link.js"></script><script src="{up}/guide.js"></script><script defer src="{up}/doing.js"></script></body></html>\n')
    open(os.path.join(d, name + '.html'), 'w', encoding='utf8').write(page)
    return dict(meta, path=os.path.relpath(os.path.join(d, name + '.html'), F), n=len(secs), ideas=parts['ideas'], project=parts['project'], total=total)

if __name__ == '__main__':
    srcs = sorted(glob.glob(f'{F}/*/*.src.html') + glob.glob(f'{H}/example/*.src.html'))
    for s in srcs: q = open(s, encoding='utf8').read(); TITLES[re.search(r'^lab: *(.+)$', q, re.M)[1].strip()] = re.search(r'^title: *(.+)$', q, re.M)[1].strip()
    done = [build(s) for s in srcs]
    order = [l.strip() for l in open(f'{H}/order.txt', encoding='utf8') if l.strip()]; by = {d['path']: d for d in done}; body = ''
    for l in order:
        if l.startswith('#'): body += ('</ul>' if body else '') + f'<h2>{esc(l[1:].strip())}</h2><ul class="labs">'; continue
        g = by.pop(l, None)
        if not g: where = 'order.txt'; fail(f'no guide {l}')
        body += f'<li><a href="{g["path"]}"><b>{g["title"]}</b></a><p>{g["question"]}</p><p class="u">{g["n"]} parts, about {g["total"]} minutes{" · " + g["level"] if "level" in g else ""}</p></li>'
    by = {k: v for k, v in by.items() if not k.startswith('shell/')}      # the pattern for authors is not on the students' list
    if by: where = 'order.txt'; fail(f'not listed: {", ".join(by)}')
    open(f'{F}/index.html', 'w', encoding='utf8').write(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><link rel="icon" href="data:,"><title>Guides, real data</title>{FONTS}<link rel="stylesheet" href="{LIVE}guide.css"><link rel="stylesheet" href="shell/guide.css"></head><body class="sg"><main><header><h1>Real-data guides</h1><p class="lede">Real measurements to work out yourself. Each guide opens one part at a time.</p></header>{body}</ul></main></body></html>\n')
    if '--notes' in sys.argv: print('\n'.join(NOTES))
    for d in done: print(f'{d["path"]}: {d["n"]} parts, {d["ideas"]} + {d["project"]} min')
