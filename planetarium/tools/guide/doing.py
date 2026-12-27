"""tools/guide/doing.py: doing and reading, told apart (Seth, 2026-12-26: "make sure it's clear which parts … you need to do and interact with").
Used by stepped_build.py on every stepped guide; it needs nothing else of this site, so the course's shell can use it too.

  steps(html, place)     the numbered steps of a long guide become ACTIONS and reading (calmed down the same day: "This has gotten too busy").
                         The place ("In the planetarium") stands once above a run of steps. A sentence that begins with a verb that tells the student to
                         do something is an action; two that follow each other are one step. Every other sentence is muted text under its step.
  bars(html)             a colored bar down the left of every run of steps says WHERE the student works; its name stands at the top of the bar (Seth, 2026-12-27).
                         What is only to be read, between two runs, has no bar. key(html) is the line about the bars at the top of a guide.
  boxes(html)            the boxes, tables, sliders and drawings of a part stand in a green bar too: they are work in this guide.
  mark(html, place, own) "Enter …": the few words of a step that tell the student to put something into a box of this guide.
  captions(html, ...)    every box says how it gets filled: it arrives, the guide works it out, you work it out (from which boxes), you type it.
  will(html)             "You will: send 3 readings, work out 1 number, …" for the top of a part.
  buried(html)           for the author: actions that are still inside a paragraph, or a part with more than 7 steps (report only).

A STEP WRITTEN BY HAND (best, and the only way to be sure): <li class="one">What to do, one or two sentences. <!--why-->What is only to be read.</li>
TO WRITE A STEP: begin the sentence with the verb and end it where the action ends. Put the end state after a colon ("Press Mark time: row 1
appears"). Put the reason in a sentence of its own. Where the place is not the one the guide is mostly in, say it once: <!--in guide-->,
<!--in planetarium-->, <!--in skynet-->, <!--in afterglow-->, <!--in spreadsheet-->, <!--in outdoors-->, <!--in paper-->, <!--in web-->, <!--in computer--> before the sentence; it holds to the end of the step.
TO SAY THAT SOMETHING GOES INTO A BOX: "Enter its magnitude below." The word Enter is marked by itself (green line under it); to mark the name of the box too,
write <b class="enter">Enter its magnitude</b>. Never "write down" when a box waits for it, and "Send …" when the planetarium sends it.
A VALUE TO TYPE INTO THE PLANETARIUM OR ANOTHER PROGRAM, letter for letter: <kbd class="in">Spica</kbd>. A click copies it."""
import html as H, re
PLACE = {'planetarium': 'In the planetarium', 'guide': 'In this guide', 'outdoors': 'Outdoors', 'web': 'On that website', 'computer': 'On the computer', 'skynet': 'In Skynet', 'afterglow': 'In Afterglow', 'spreadsheet': 'In the spreadsheet', 'graph': 'On the graph page', 'paper': 'On paper', 'table': 'At your table', 'scope': 'At the telescope', 'floor': 'At the window', 'app': 'In the Parallax Lab app', 'class': 'In the class table', 'spectrum': 'On your spectrum'}
# the bars: one look for each kind of place (doing.css). A name that is not here is another program or page.
SLOT = {'planetarium': 'planetarium', 'guide': 'guide', 'skynet': 'skynet', 'outdoors': 'away', 'paper': 'away', 'table': 'away', 'scope': 'away', 'floor': 'away'}
slot = lambda words: SLOT.get(next((k for k, w in PLACE.items() if w == words), ''), 'tool')
# verbs that begin an instruction …
VERBS = set('''add adjust aim answer apply ask average bring calculate call center change check choose clear click close collect compare complete copy count cover cut decide describe divide do download drag draw drop enter export
fill find follow give go hold include keep leave let line list lock look lower make mark match measure move multiply name note number open paste pause photograph pick place plan play plot point predict press print pull put raise read record
release remove repeat replace reset right-click run save scroll search select send set share show shift sketch skip slide sort stand start stay step stop submit subtract switch take tell tick tilt trace track try turn type uncheck undo untick
upload use wait walk watch work write zoom estimate explain tape stack align combine load log look measure observe confirm convert discuss hand notice pin fold lay label mount level tap pan round state swap hang pack judge agree get tap fit blink stitch split bring rename star'''.split())
# … and those that surely are one after "and" or "then" ("click it and press R"); words that are also things (mark, time, step, set) only where a verb must stand
AND = set('''add adjust answer apply ask calculate check choose clear click close compare copy count decide divide download drag draw drop enter export fill find go keep leave make mark measure move multiply open paste pick place press put read record
release remove repeat select send set stop submit subtract switch take tick turn type upload use wait walk write zoom untick write note step run save'''.split())
LEAD = re.compile(r'^(?:(?:Then|Now|Next|Again|Also|First|Second|Third|Finally|Last|Still|Instead|Meanwhile|Afterwards|Once more|Or|And|But|So|Please|Always|Carefully|Slowly|Just|Only|Together|Twice)\b,? +|(?:In|On|At|With|When|If|For|To|From|Under|Once|After|Before|While|As|Until|Beside|Near|Here|There|By|Below|Above|Every|Each|About|Around|Without|Where)\b[^.;:]*?, +(?:then +)?)+', re.I)
BLOCK = r'(?:figure|table|ul|ol|p|div|details|aside|dl|svg|h[2-6]|blockquote|pre)'
INLINE_VOID = {'br', 'img', 'input', 'wbr'}
strip = lambda t: H.unescape(re.sub(r'<!--.*?-->|<[^>]+>', '', t, flags=re.S))

def cutup(t):
    """Top-level pieces of a step: ('text', html) and ('block', html)."""
    out, i, buf = [], 0, ''
    while i < len(t):
        m = re.compile(rf'<({BLOCK})\b[^>]*>', re.I).match(t, i)
        if not m: buf += t[i]; i += 1; continue
        tag, depth, j = m[1], 0, i
        for x in re.compile(rf'<(/?){tag}\b[^>]*>', re.I).finditer(t, i):
            depth += -1 if x[1] else 1; j = x.end()
            if not depth: break
        if buf.strip(): out.append(('text', buf))
        buf = ''; out.append(('block', t[i:j])); i = j
    if buf.strip(): out.append(('text', buf))
    return out

def sentences(t):
    """The sentences of a piece of inline HTML. Never cut inside a tag, a quotation or parentheses."""
    toks = re.findall(r'<!--.*?-->|<[^>]+>|[^<]+', t, re.S); plain, pos, dep, par, d, p = '', [], [], [], 0, 0; at = 0
    for x in toks:
        if x.startswith('<'):
            if not x.startswith('<!--'):
                n = re.match(r'</?(\w+)', x)[1].lower()
                if n not in INLINE_VOID: d += -1 if x[1] == '/' else 1
        else:
            for k, c in enumerate(x):
                if c in '(“[': p += 1
                plain += c; pos.append(at + k); dep.append(d); par.append(p)
                if c in ')”]': p = max(0, p - 1)
        at += len(x)
    cuts = []
    for m in re.finditer(r'[.!?…][)”’]*(?=\s+(?:[“(]?[A-Z0-9°“(…]))|[.!?]$', plain):
        e = m.end()
        if re.search(r'(?:\b(?:a\.m|p\.m|Dr|Mr|Ms|vs|St|No|e\.g|i\.e|approx|U\.S)\.|\b[A-Z]\.)$', plain[:e]) and not re.match(r'\s+[A-Z][a-z]+ ', plain[e:e + 12]): continue
        if e < len(plain) and dep[e] > 0 and dep[m.start()] > 0 or par[min(m.start(), len(par) - 1)] > (1 if m[0][-1] in ')”' else 0): continue
        cuts.append(e)
    out, last = [], 0
    for e in cuts:      # the cut goes after the closing tags that follow the full stop
        k = pos[e - 1] + 1
        while (m := re.match(r'</\w+>', t[k:])): k += m.end()
        if k > last: out.append(t[last:k]); last = k
    if t[last:].strip(): out.append(t[last:])
    return [s for s in out if s.strip()]

def verb(s):
    """The verb that makes this sentence an instruction, or ''."""
    p = re.sub(r'\s+', ' ', strip(s)).strip(' “…'); q = LEAD.sub('', p); m = re.match(r'([A-Za-z-]+)(?=[\s.,:;)(↗]|$)(?! (?:is|are|was|has|of|and \w+ are|in the (?:sky|table) (?:is|are))\b)', q)
    if re.match(r'(?:Shift|Ctrl) \+ \S+ (?:is|steps|goes|moves|with|or)\b', p): return ''      # what a key does, not an order
    if (not m or m[1].lower() not in VERBS) and re.match(r'(?:In|On|At|With|From|Under)\b', p):      # “With a string, a pin and a pencil, draw …”
        for c in re.finditer(r', (?:then )?([a-z]+)\b(?! (?:is|are|was|of)\b)', re.split(r'[.;:](?= )', re.sub(r'\([^)]*\)', '', p))[0]):
            if c[1] in AND | {'draw', 'sketch'}: return c[1]
    if not m or m[1].lower() not in VERBS:      # “Jupiter’s distance d: press R …”
        c = re.match(r'[^:;.]{2,110}: ([a-z]+)\b(?! (?:is|are|was|of)\b)', p); return c[1] if c and c[1] in AND | {'step'} - {'mark', 'time', 'note', 'record', 'count', 'move'} else ''
    if q != p and m[1][0].isupper() and not re.match(r'(?:Then|Now|Next)\b,? [A-Z]', p): return ''
    if re.match(r'(?:Work|Mark|Step|Time|Note|Name|Point|Track|Line|Look|Match|Place|Measure|Light|Number|State|Label|Level|Set|Watch|Plan|Plot|Turn|Show|Run|Right|Hand|List|Log|Record|Sort|Average|Count|Round|Leave) \d', q) and not re.search(r' (?:to|with|by|at|from)\b', q): return ''
    if re.match(r'(?:Let’s|Do not|Don’t|Note that|Leave it out)\b', q): return ''
    return m[1].lower()

def clauses(s):
    """“Click the Moon and press R, then mark” -> three actions. Only between whole words at the top level, and only when an instruction goes before."""
    if not verb(s) or re.match(r'\W*(?:hold|keep|do|let|try|decide|say|tell|describe|explain|discuss)\b', LEAD.sub('', strip(s)), re.I): return [s]
    out, d, p, last, i = [], 0, 0, 0, 0; toks = [(m.start(), m[0]) for m in re.finditer(r'<!--.*?-->|<[^>]+>|[^<]+', s, re.S)]
    for at, x in toks:
        if x.startswith('<'):
            if not x.startswith('<!--') and re.match(r'</?(\w+)', x)[1].lower() not in INLINE_VOID: d += -1 if x[1] == '/' else 1
            continue
        if d: continue
        for m in re.finditer(r'[(“]|[)”]|(?:, and then|, then|; then|;|, and| and then| and| then|,)\s+(?=([a-z-]+)\b)', x):
            if m[0] in '(“': p += 1; continue
            if m[0] in ')”': p = max(0, p - 1); continue
            w = m[1]; k = at + m.start(); before = strip(s[last:k]); after = strip(s[at + m.end():])
            if p or w not in AND or not verb(before if last else s[last:k]) and last == 0: continue
            if re.search(r'\b(?:you|can|must|should|will|that|which|it|they|not|how|what|where|when|until)\b', re.sub(r'^.*?, ', '', before) if False else before[-90:].split(', ')[-1]) and not m[0].startswith((', then', '; ')): continue
            if re.search(r'\bto (?!(?:the|a|an|its|your|about|that|where|which|read|step|half|mid|each|both|one)\b)[a-z]+[^,]*$', before) and m[0].strip() == 'and': continue
            if m[0].strip() == ',' and (re.search(r',| or ', before[-14:]) or re.match(r'\w+,|\w+ (?:and|or)\b', after)): continue
            if re.match(r'(?:mark|step|time|set|count|turn|move|place|use|find|note|run|measure|check|read|record|answer|drop|copy|compare|zoom|open)\b', after) and re.match(r'\w+ (?:\d|of\b|is\b|are\b|and\b|in\b(?! the)|table|time|card|size)', after): continue
            out.append(s[last:k].rstrip(' ,;') + '.'); last = at + m.start(1)
    if not out: return [s]
    out.append(s[last:]); return [out[0]] + [re.sub(r'^(\s*)([a-z])', lambda m: m[1] + m[2].upper(), q) for q in out[1:]]

HINTS = [('afterglow', r'\bAfterglow session\b|\bafterglow\.skynet'), ('guide', r'\b(?:into|in|of) the calculator\b|\bcalculator counts\b'), ('skynet', r'\bSkynet\b(?! (?:guide|image))|\bobservation form|\bAdd (?:New )?(?:Observation|Exposure)'), ('afterglow', r'\bAfterglow\b'), ('spreadsheet', r'\bspreadsheet\b'), ('graph', r'\bgraph page\b|\bthe graph\b.*\bSend'),
         ('guide', r'\b(?:in|into|to|under|from) the (?:table|boxes|box|equation|slider)\b(?! that opens)|\btable (?:below|above|here)\b|\bboxes? (?:below|above)\b|\bshaded box|\bquick check|\bhand-in sheet|\bin this guide|\byour (?:own )?(?:table|numbers|row|answer|sentence)\b|\b(?:with|use) the (?:two )?(?:equation|rule|formula)'),
         ('planetarium', r'\bthe planetarium\b|\bStopwatch\b|\bNotebook\b|\bangle tool\b|\bactivity panel|\bmeridian\b|\bMark time\b|\bNow bar\b|\bobserver'), ('outdoors', r'\boutdoors?\b|\boutside\b|\bshadow\b|\bchalk\b|\bthe ground\b|\bthe stick\b')]
SUMS = {'work', 'calculate', 'divide', 'multiply', 'subtract', 'average', 'convert', 'answer', 'compare', 'write', 'explain', 'describe', 'estimate', 'predict', 'round', 'decide'}      # done in the guide, unless the step is outdoors
def where(s, v, now, home):
    m = re.search(r'<!--in (\w+)-->', s)
    if m:
        if m[1] not in PLACE: raise SystemExit(f'DOING: <!--in {m[1]}-->: one of {", ".join(PLACE)}')
        return m[1], True
    for k, r in HINTS:
        if k == 'planetarium' and (home not in ('planetarium', 'outdoors') or v in SUMS and not re.search(r'the planetarium|Stopwatch', strip(s))): continue
        if k == 'outdoors' and home != 'outdoors': continue
        if re.search(r, s if '<' in r else strip(s), re.I): return k, False
    if v in SUMS and v != 'write' and not (home in ('outdoors', 'paper') and v in ('write', 'compare', 'decide', 'estimate', 'average')): return 'guide', False
    return home, False

PAIR = 2      # sentences in one step at most (Seth's rule for every page); three when they are very short ("Press R. Click it. Submit.")
def act(run): return ' '.join(x.strip() for x in run)

def step(inner, home, log=None, now=None):
    """One step of a long guide (the inside of its <li>) as [('act', html, place) | ('why', html) | ('block', html)], and how many actions it has."""
    head = ''; m = re.match(r'\s*((?:<!--in \w+-->)?)\s*<b>((?:(?!</b>).)*[.?!:])</b>', inner, re.S); fixed = False; now = home
    if m: rest = inner[m.end():]; head = m[2]; pre = m[1]
    else: rest = inner; pre = ''
    if pre: now, fixed = re.search(r'in (\w+)', pre)[1], True
    items = []
    for kind, t in cutup(rest):
        if kind == 'block': items.append(['block', t]); continue
        for q in sentences(t):
            if log is not None and len(clauses(q)) > 1: log.append(' || '.join(re.sub(r'\s+', ' ', strip(c)).strip() for c in clauses(q)))
            v = verb(q)
            if re.search(r'<!--in (\w+)-->', q): fixed = False
            if v:
                if not fixed: now, fixed = where(q, v, now, home)
                last = items[-1] if items else None
                if last and last[0] == 'act' and last[2] == now and (len(last[1]) < PAIR or len(last[1]) == PAIR and len(strip(' '.join(last[1]) + q)) < 115): last[1].append(q.strip())
                else: items.append(['act', [q.strip()], now])
            elif items and items[-1][0] == 'why': items[-1][1] += q
            else: items.append(['why', q])
    acts = [x for x in items if x[0] == 'act']
    if head and verb(head) and (not items or items[0][0] != 'act'):      # the name of the step is the action: "Work it out: the shift in radians, …"
        a = [head]
        if head[-1] == ':' and items and items[0][0] == 'why':
            w = sentences(items[0][1]); a = [head + ' ' + w[0].strip()]; items[0][1] = ''.join(w[1:])
            if not items[0][1].strip(): items.pop(0)
        items.insert(0, ['act', a, now if fixed and pre else where(a[0], verb(head), home, home)[0]]); head = ''; acts = [x for x in items if x[0] == 'act']
    elif head and acts and items[0][0] == 'act':      # the name of the step runs into it: "The lit width: measure from …"
        a = items[0][1]; low = re.match(r'(?:<!--.*?-->|\s)*([A-Z])([a-z]+)\b', a[0]); h = head
        if head[-1] == '.' and low and (low[1] + low[2]).lower() in VERBS: h = head[:-1] + ':'; k = low.start(1); a[0] = a[0][:k] + a[0][k].lower() + a[0][k + 1:]
        elif head[-1] == ':': a[0] = re.sub(r'^((?:<!--.*?-->|\s)*)([A-Z])(?=[a-z]+ )', lambda m: m[1] + m[2].lower(), a[0])
        a[0] = h + ' ' + a[0].strip(); head = ''
    elif head: items.insert(0, ['why', head]) if not items or items[0][0] != 'why' else items[0].__setitem__(1, head + ' ' + items[0][1].strip())
    return [[x[0], act(x[1]), x[2]] if x[0] == 'act' else x for x in items], len(acts)

def one(inner, now):
    """A step written by hand, <li class="one">: it stays one step. What to do, then <!--why--> and what is only to be read. A list or an equation in it stands where it is.
    Its place is the one it names, or that of the step before it; <!--in guide--> and the like say otherwise."""
    do, _, why = inner.partition('<!--why-->'); pl = re.search(r'<!--in (\w+)-->', do); out = []
    if pl and pl[1] not in PLACE: raise SystemExit(f'DOING: <!--in {pl[1]}-->: one of {", ".join(PLACE)}')
    at = pl[1] if pl else next((k for k, r in HINTS if k in ('afterglow', 'skynet') and re.search(r, strip(do), re.I)), now)
    for kind, t in cutup(do): out.append(['act', t, at] if kind == 'text' and not out else ['block', t])
    if why.strip(): out.append(['why', why.strip()])
    return out

def bars(t):
    """The inside of one <div class="steps">: every run of steps in its own bar, with the name of the place at the top. A line that is only to be read
    stays inside when the same run goes on after it, and stands outside, without a bar, when it does not."""
    out, at, body, loose = '', None, '', ''
    def close(): return f'<div class="at at-{slot(at)}">{body}</div>' if at else ''
    for _, x in cutup(t):
        m = re.match(r'<p class="place">(.*?)</p>', x)
        if m: out += close() + loose; at, body, loose = m[1], x, ''
        elif x.startswith('<ol class="acts"') and at: body += loose + x; loose = ''
        else: loose += x
    return out + close() + loose
ACTS = r'data-by="(?:you|calc|write|slide|from|pick|send)"|class="shot"'
def boxes(t):
    """The boxes, tables, sliders and drawings of a part are work in this guide: they stand in a green bar, the one of the steps before them when that is green too.
    Run after steps(). What the guide only shows (a table it fills in, a drawing without a slider) gets no bar of its own, but stays in the one it stands in."""
    def pieces(t):
        out, i, buf = [], 0, ''
        for m in iter(lambda: re.compile(r'<(table|div|figure|p|ul|ol|details|h[2-6]|aside|dl|svg|blockquote)\b[^>]*>').search(t, i), None):
            d, j = 0, m.start()
            for x in re.compile(rf'<(/?){m[1]}\b[^>]*>').finditer(t, m.start()):
                d += -1 if x[1] else 1; j = x.end()
                if not d: break
            if t[i:m.start()]: out.append(['', t[i:m.start()]])
            out.append([m[1], t[m.start():j]]); i = j
        if t[i:]: out.append(['', t[i:]])
        return out
    def kind(tag, x):
        if not tag: return 'gap' if not x.strip() else ''
        if re.match(r'<table class="rec flds"|<div class="(?:gridw|wr|shot|view|cost)"|<figure class="plot"', x): return 'own' if re.search(ACTS, x) else 'show'
        return 'steps' if x.startswith('<div class="steps">') else 'show' if x.startswith('<div class="earlier"') else ''
    P = pieces(t); out, i = '', 0
    while i < len(P):
        k = kind(*P[i])
        if k not in ('own', 'show'): out += P[i][1]; i += 1; continue
        j = i; end = i
        while j < len(P) and kind(*P[j]) in ('own', 'show', 'gap'):
            if kind(*P[j]) != 'gap': end = j + 1
            j += 1
        run = ''.join(x for _, x in P[i:end])
        if not any(kind(*q) == 'own' for q in P[i:end]): out += run; i = end; continue
        last = out.rstrip(); green = last.endswith('</div></div>') and last.rfind('<div class="at at-') == last.rfind('<div class="at at-guide">') >= 0 and re.search(r'</ol></div></div>$', last)
        if green: out = last[:-12] + f'<div class="boxes">{run}</div></div></div>'
        else: out += f'<div class="steps only-boxes"><div class="at at-guide boxes"><p class="place">{PLACE["guide"]}</p>{run}</div></div>'
        i = end
    return out
def key(t):
    """Two pieces, the open one for part 1 and the closed one for the other parts: which bar is which place (only the places of this guide), and what an empty box looks like."""
    names = list(dict.fromkeys(re.findall(r'<p class="place">(.*?)</p>', t)))
    box = '<span class="k k-box"><i>type here</i> a box you fill in</span>' if re.search(r'<(?:input|textarea)\b[^>]*data-by="(?:you|calc|write|from)"', t) else ''
    # part 1 has it open (the build puts it in the header's .first); from part 2 on it is one line that opens (doing.css)
    if not names: return '', ''
    k = f'{" ".join(f"""<span class="k at-{slot(n)}">{n}</span>""" for n in names)} {box}'
    return f'<p class="places"><span>The bar beside the steps says where you work:</span> {k}</p>', f'<details class="places-fold"><summary>What do the bars mean?</summary><p class="places">{k}</p></details>'
ENTER = re.compile(r'(?<!press )(?<!Press )(?<!or )(?<!Or )\b(?:[Ee]nter|[Tt]ype)\b(?= )')
def mark(h, place, own):
    """The word that says "into a box of this guide". Only in a part that has such a box, and never for the second way ("or enter it"), for what is typed into another page, a calculator or the class's own table."""
    if not own or 'class="enter"' in h: return h
    out = []
    for s in sentences(h):
        p = strip(s); here = re.search(r'\b(?:below|in row|in (?:its|the|this) (?:box|boxes|table)|here)\b', p)
        if (place == 'guide' or here) and not re.search(r'class table|calculator|Settings|search box|on paper', p) and not (place not in ('guide', 'planetarium') and SLOT.get(place) != 'away' and not here):
            s = re.sub(r'<[^>]+>|[^<]+', lambda m: m[0] if m[0][0] == '<' else ENTER.sub(lambda v: f'<b class="enter">{v[0]}</b>', m[0]), s)
        out.append(s)
    return ''.join(out)

def lis(ol):
    """The items of a list, without those of lists inside it: [(start, end of the inside)], and the tag of each."""
    out, d, st = [], 0, None
    for m in re.finditer(r'<(/?)(li|ol|ul)\b[^>]*>', ol):
        if m[2] != 'li': d += -1 if m[1] else 1
        elif d == 1: 
            if not m[1]: st = m
            else: out.append((st, m.start()))
    return out

OWN = re.compile(r' data-by="(?:you|calc|write|from|name)"')
def steps(t, home, log=None, none=None):
    """Every <ol class="steps"> of a part: one quiet card, ordinary numbers through the whole part, the place said once above a run of steps
    (again after a table, a figure or a question), what is only to be read as muted text under its step."""
    # what is sent or typed is a step like the others: the last one of the list before it
    def last(m): return f'<li data-send="{m[1]}">{m[2].replace(" Or type it.", "")}</li>'
    t = re.sub(r'<p class="(send-it[^"]*)">(.*?)</p>', lambda m: '<ol class="steps">' + last(m) + '</ol>', t, flags=re.S)
    t = re.sub(r'</ol>\s*<ol class="steps">(?=<li data-send)', '', t)
    out, i, n, at = '', 0, 0, None; own = OWN.search(t)
    while (m := re.compile(r'<ol class="steps[^>]*>').search(t, i)):
        d, e = 0, m.start()
        for x in re.compile(r'<(/?)ol\b[^>]*>').finditer(t, m.start()):
            d += -1 if x[1] else 1; e = x.end()
            if not d: break
        ol = t[m.start():e]; new, open_ = '', False; at = None      # the name of the place stands at the top of every bar
        for a, z in lis(ol):
            inner = ol[a.end():z]; snd = re.search(r'data-send="([^"]*)"', a[0])
            if snd: items, k = [['act', re.sub(r'^<b>(?:Send it\.|Type it in:)</b> ?', '' if snd[1] == 'send-it' else 'Enter ', inner), 'planetarium' if snd[1] == 'send-it' else 'guide']], 1
            elif re.search(r'\bclass="one"', a[0]): items, k = one(inner, at if new.count('<li') else home), 1
            else: items, k = step(inner, home, log)
            if not k and none is not None: none.append(re.sub(r'\s+', ' ', strip(inner))[:110])
            li = False      # is there a step to put reading under?
            for x in items:
                if x[0] == 'act':
                    if x[2] != at or not open_:
                        if open_: new += '</li></ol>'
                        if x[2] != at: new += f'<p class="place">{PLACE[x[2]]}</p>'
                        at = x[2]; n += 1; new += f'<ol class="acts" start="{n}">'; open_ = True
                    else: n += 1; new += '</li>'
                    new += (f'<li class="act {snd[1]}">' if snd else '<li class="act">') + f'<span class="do">{mark(x[1].strip(), x[2], own)}</span>'; li = True
                elif x[0] == 'why':
                    if not li and open_: new += '</li></ol>'; open_ = False      # it belongs to what comes next
                    new += f'<p class="why">{x[1].strip()}</p>'
                else: new += x[1]
            if not items: continue
        out += t[i:m.start()] + '<div class="steps">' + bars(new + ('</li></ol>' if open_ else '')) + '</div>'; i = e
    return out + t[i:]

# ------------------------------------------------------------------ how a box gets filled
BY = {'send': 'Arrives when you press Send to guide.', 'you': 'You type this.', 'given': 'Given.', 'name': 'Fills itself in with your first reading.', 'write': 'You write this.', 'slide': 'You move this slider.', 'pick': 'You choose this.'}
SHORT = {'send': 'arrives by <b>Send</b>', 'you': 'you type this', 'given': 'given', 'name': 'fills itself in', 'calc': '<b>you</b> work this out', 'page': 'the guide works this out', 'from': 'from an earlier guide', 'write': 'you write this', 'along': 'arrives with the reading'}
at = lambda x, k: (lambda m: H.unescape(m[1]) if m else None)(re.search(rf' data-{k}="([^"]*)"', x))
def by(x, row=0, hand=0, named=()):
    if at(x, 'slider'): return 'slide'
    if at(x, 'view'): return 'pick'
    if at(x, 'given') is not None: return 'given'
    if at(x, 'calc') is not None: return 'page' if at(x, 'page') or row > hand else 'calc'
    if at(x, 'get'): return 'send'
    if at(x, 'name') or at(x, 'f') in named: return 'name'
    if at(x, 'from'): return 'from'
    return 'write' if x.startswith('<textarea') else 'you'
FNS = {'abs', 'sqrt', 'cbrt', 'sin', 'cos', 'avg', 'ln', 'log', 'frac', 'most', 'least', 'firstof', 'lastof', 'yearly', 'interp', 'atan'}
SIGN = {'*': '×', '/': '÷', '-': '−', '+': '+'}
LOG = []
SUP = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
def short(l):
    """The name of a box inside a formula: “a = θ ÷ 206,265 × d” is a, “Slope, H₀” is Slope. Quoted when it still has a sign in it."""
    l = l.rstrip('?'); l = re.sub(r'\s*\([^()]*\)', '', l) if not re.match(r'\(|\S+ [×÷−+] ', l) else l
    if ' = ' in l: l = l.split(' = ')[0]
    if re.search(r': [^:]*[−÷×]', l): l = l.split(': ')[0]
    l = l.split(', ')[0] if ', ' in l and ': ' not in l.split(', ', 1)[1] else l
    return f'“{l}”' if re.search(r'[:,(+×÷−→]', l) else l
def inwords(calc, label, unit=''):
    """“360 * rt / ld” in the names of the boxes: 360° × Rise time ÷ Lunar day. Never with the student's numbers in it: putting them in is the student's work (guide.js shows this line, or nothing).
    '' when that would not be plain: the formula beside the boxes says it then."""
    if calc.startswith('interp('): return ''
    if unit == '°': calc = re.sub(r'^360 \*', '360° *', calc).replace('360 /', '360° /') if calc.startswith('360 ') else calc
    f = re.sub(r'(\d[\d.]*)e(\d+)', lambda m: f'({m[1]} × 10{m[2].translate(SUP)})', calc); qs = [q for q in dict.fromkeys(re.findall(r'(?<![\w°])[A-Za-z]\w*', f)) if q not in FNS]
    if any(q not in label for q in qs): return ''
    nm = {q: short(label[q]) for q in qs}; one = list(nm.values())
    for q in qs:      # two boxes with one name: their whole labels
        if one.count(nm[q]) > 1: nm[q] = f'“{label[q]}”'
    if len(set(nm.values())) < len(qs): return ''
    f = re.sub(r'\babs\((\w+) - (\w+)\)', r'(the difference between \1 and \2)', f); f = re.sub(r'^\((the difference between \w+ and \w+)\)$', r'\1', f)
    f = re.sub(r'\bavg\((\w+)\)', r'the average of the column \1' , f)
    f = re.sub(r'(?<![\w.°⁰¹²³⁴⁵⁶⁷⁸⁹×])\d{4,}(?![\w.])', lambda m: f'{int(m[0]):,}', f)
    f = re.sub(r'\bsqrt\(', '√(', f); f = re.sub(r'\bcbrt\((\w+)\)', r'the cube root of \1', f).replace('^', '\x00')
    keep = {'the', 'difference', 'between', 'and', 'average', 'of', 'column', 'cube', 'root', 'to', 'power'} | FNS
    f = re.sub(r'\((-)', '(−', f); f = re.sub(r'\s*([*/])\s*', lambda m: f' {SIGN[m[1]]} ', f); f = re.sub(r'\s+-\s*', ' − ', f); f = re.sub(r'(?<=\d)-(?=\d)', ' − ', f)
    f = re.sub(r'(?<![\w°])[A-Za-z]\w*', lambda m: H.escape(nm[m[0]], quote=False) if m[0] in nm and (m[0] not in keep or m[0] in qs) else m[0], f)
    f = re.sub(r'\s*\x00 *2(?!\d)', '²', f); f = re.sub(r'\s*\x00 *3(?!\d)', '³', f); f = re.sub(r'\s*\x00\s*', ' to the power ', f)
    f = re.sub(r'\s+', ' ', f).strip()
    return f if len(f) <= 190 else ''
def earlier(body):
    """“From your earlier parts”: at the top of the working, every value measured before that the student needs there, by name, with its unit and a link
    to its part (doing.js fills them in). A guide may give a value a better name for it: <!--named rt=Time for the Moon to rise; ld=Lunar day-->."""
    label, part, unit, named = {}, {}, {}, dict(x.strip().split('=', 1) for l in re.findall(r'<!--named (.*?)-->', body, re.S) for x in l.split(';') if x.strip()); secs = re.findall(r'<section id=.*?</section>', body, re.S)
    for n, sec in enumerate(secs, 1):
        for x in re.findall(r'<input[^>]*class="fld"[^>]*>', sec):
            f = at(x, 'f'); l = re.sub(r'\s+', ' ', re.sub(r'<small>.*?</small>|<[^>]+>', '', at(x, 'label') or '')).strip(); c = re.match(r'(\w+?)_(\w+?)_\d+$', f)
            for k, w in [(f, l)] + ([(c[1] + '_' + c[2], l.split(': ', 1)[-1])] if c else []): label.setdefault(k, w); part.setdefault(k, n); unit.setdefault(k, at(x, 'unit') or '')
    count = [0]
    def one(m):
        count[0] += 1; here, t = count[0], m[0]; deps, first = [], None
        for x in re.finditer(r'<input class="fld"[^>]*data-by="calc"[^>]*>', re.sub(r'<details.*?</details>', lambda q: ' ' * len(q[0]), t, flags=re.S)):
            c = re.match(r'(\w+?)_(\w+?)_\d+$', at(x[0], 'f'))
            for q in re.findall(r'[A-Za-z]\w*', re.sub(r'\d[\d.]*e[+-]?\d+', '', at(x[0], 'calc') or '')):
                k = f'{c[1]}_{q}' if c and f'{c[1]}_{q}' in label else q
                if q in FNS or k not in label or part[k] >= here: continue
                if first is None: first = x.start()
                if k not in deps: deps.append(k)
        if first is None: return t
        bl = '<div class="earlier"><p>From your earlier parts</p><ul>' + ''.join(f'<li data-of="{k}" data-part="{part[k]}" data-unit="{H.escape(unit[k])}">{H.escape(named.get(k, label[k]), quote=False)} (<a href="#" class="to-part">part {part[k]}</a>): <span class="val"></span></li>' for k in deps) + '</ul></div>'
        cut = max(t.rfind('<table class="rec', 0, first), t.rfind('<div class="gridw">', 0, first)); gw = t.rfind('<div class="gridw">', 0, first)
        if gw >= 0 and '</table>' not in t[gw:first]: cut = gw
        for e in reversed(list(re.finditer(r'<div class="eq">', t[:cut]))):      # right after the equation, if it stands by itself
            dep, end = 0, None
            for y in re.finditer(r'<(/?)div\b[^>]*>', t[e.start():]):
                dep += -1 if y[1] else 1
                if not dep: end = e.start() + y.end(); break
            if end and end <= cut and all(t[:e.start()].count('<' + g) == t[:e.start()].count(f'</{g}>') for g in ('details', 'figure', 'ol')): return t[:end] + bl + t[end:]
            break
        o = t.rfind('<ol class="steps">', 0, cut)
        if o >= 0 and '<table' not in t[o:cut] and t[o:cut].count('</ol>') == t[o:cut].count('<ol'): cut = o
        return t[:cut] + bl + t[cut:]
    return re.sub(r'<section id=.*?</section>', one, body, flags=re.S)
def captions(body, title=lambda g: ''):
    """data-by on every box, and the words beside it. In a table: a line under the headings."""
    label, part, n = {}, {}, 0
    for n, sec in enumerate(re.findall(r'<section id=.*?</section>', body, re.S), 1):
        for x in re.findall(r'<(?:input|textarea|select)\b[^>]*class="fld"[^>]*>', sec):
            f = at(x, 'f'); l = re.sub(r'\s+', ' ', re.sub(r'<small>.*?</small>|<[^>]+>', '', at(x, 'label') or '')).strip(); label[f] = l; part[f] = n
            if (m := re.match(r'(\w+?)_(\w+?)_\d+$', f)): label.setdefault(m[1] + '_' + m[2], l.split(': ', 1)[-1]); part.setdefault(m[1] + '_' + m[2], n)
    stamps = set(re.findall(r' data-stamp="(\w+)"', body)); named = {v for v in re.findall(r' data-of="(\w+)"', body) if v in label} | stamps; along = {(m_[1], m_[3]) for m_ in re.findall(r'(?=( data-f="(\w+?)_\w+?_1"[^>]* data-elapsed="(\w+)"))', body) for m_ in [(None, m_[1], None, m_[2])]}      # a column that is filled along with a reading in its row
    def src(x, here, short=False):
        f = at(x, 'f'); m = re.match(r'(\w+?)_(\w+?)_\d+$', f); names = []
        for q in re.findall(r'[A-Za-z]\w*', re.sub(r'\d[\d.]*e[+-]?\d+', '', at(x, 'calc') or '')):
            if q in FNS: continue
            k = f'{m[1]}_{q}' if m and f'{m[1]}_{q}' in label else q
            if k not in label: continue
            t = f'“{H.escape(label[k], quote=False)}”' + (f' (part {part[k]})' if part[k] != here else '')
            if t not in names: names.append(t)
        return '' if not names else ' from ' + (', '.join(names[:-1]) + ' and ' * (len(names) > 1) + names[-1] if len(names) < 5 else 'the boxes before it')
    over = dict(q.strip().split('=', 1) for l in re.findall(r'<!--named (.*?)-->', body, re.S) for q in l.split(';') if q.strip())
    own = dict(q.strip().split('=', 1) for l in re.findall(r'<!--words (.*?)-->', body, re.S) for q in l.split(';') if q.strip())      # <!--words r_y=B counts ÷ …; q=…-->: the guide's own words for a formula
    def said(x):
        """The formula of a box in names. A label that is the whole formula already (“Umbra ÷ Moon”) needs no second one."""
        c, l, m = at(x, 'calc'), at(x, 'label') or '', re.match(r'(\w+?)_(\w+?)_\d+$', at(x, 'f'))
        if c is None or 'slider' in l: return ''
        for q in ([m[1] + '_' + m[2]] if m else []) + [at(x, 'f')]:
            if q in own: return H.escape(own[q], quote=False)
        l = l.split(': ', 1)[-1] if m else l; signs = lambda t: len(re.findall(r'[×÷−/²³]| \+ ', t))
        if signs(l) and signs(l) >= len(re.findall(r'[-*/^]| \+ ', re.sub(r'[eE(]-', '', c))): return ''
        names = {}
        for q in re.findall(r'[A-Za-z]\w*', re.sub(r'\d[\d.]*e[+-]?\d+', '', c)):
            k = f'{m[1]}_{q}' if m and f'{m[1]}_{q}' in label else q
            if k in label: names[q] = over.get(k, label[k])
        w = inwords(c, names, at(x, 'unit') or ''); LOG.append((at(x, 'f'), l, c, w)); return w
    def words(x, k, here, sec):
        if k == 'calc':
            if re.search(r'slider', at(x, 'label')): return 'You read this from the slider.'
            w = said(x); return f'You work this out: {w}.' if w else 'You work this out.'
        if k == 'name' and at(x, 'f') in stamps: return 'The time of that picture. It arrives with the reading below.'
        if k == 'page': return f'The guide works this out{src(x, here)}.'
        if k == 'from': g = at(x, 'from').split('.')[0]; return f'Comes from “{H.escape(title(g) or g)}” if you did it in this browser. If not, you type it.'
        if k == 'send' and at(x, 'between') and at(x, 'text') is None and re.search(r'between (?:the |your )?(?:two |half|them)', sec):
            m = re.search(r'(\d) → (\d)', at(x, 'label') or ''); rows = f'row numbers {m[1]} and {m[2]}' if m else 'the row numbers of your two marks'
            return f'Nothing to subtract: click {rows} in the Stopwatch, then press Send to guide.'
        return BY[k]
    def section(m, count=[0]):
        count[0] += 1; here, t = count[0], m[0]
        def field(r):
            x = re.search(r'<input class="fld"[^>]*>', r[0])[0]; k = by(x, named=named); w_ = said(x) if k == 'calc' else ''; y = x.replace('<input class="fld"', f'<input class="fld" data-by="{k}"' + (f' data-words="{w_}"' if w_ else '') + f' aria-describedby="by-{at(x, "f")}"', 1)
            return r[0].replace(x, y).replace('<div class="how"', f'<div class="fb fb-{k}" id="by-{at(x, "f")}"><span>{words(x, k, here, t)}</span></div><div class="how"', 1)
        def grid(g):
            w = g[0]; hand = int(at(w, 'hand') or 0); ks = {}
            def one(c):
                f = re.match(r'(\w+?)_(\w+?)_(\d+)$', at(c[0], 'f')); k = 'along' if (f[1], f[2]) in along else by(c[0], int(f[3]), hand, named); ks.setdefault(f[2], []).append(k)
                w_ = said(c[0]) if k == 'calc' else ''; return c[0].replace('<input class="fld"', f'<input class="fld" data-by="{k}"' + (f' data-words="{w_.replace(chr(34), "&quot;")}"' if w_ else '') + f' aria-describedby="by-{f[1]}-{f[2]}"', 1)
            w = re.sub(r'<input class="fld"[^>]*>', one, w); gid = at(w, 'g')
            def col(c, l):
                s = list(dict.fromkeys(l))
                if s == ['calc', 'page']: t_ = f'<b>you</b> work out {"row 1" if hand == 1 else f"rows 1 to {hand}"}, the guide does the rest'
                else: t_ = ' or '.join(SHORT[k] for k in s)
                return f'<td id="by-{gid}-{c}" class="fb fb-{s[0]}">{t_}</td>'
            return w.replace('</thead>', '<tr class="fbr"><td>how it is filled in</td>' + ''.join(col(c, l) for c, l in ks.items()) + '</tr></thead>', 1)
        t = re.sub(r'<table class="rec grid".*?</table>', grid, t, flags=re.S)
        t = re.sub(r'<tr><th scope="row">(?:(?!</tr>).)*?<input class="fld"(?![^>]*data-by)(?:(?!</tr>).)*</tr>', field, t, flags=re.S)
        t = re.sub(r'(<div class="wr"[^>]*>)(.*?)(<textarea class="fld")(.*?</textarea>)', lambda r: f'{r[1]}{r[2]}{r[3]} data-by="write"{r[4]}<div class="fb fb-write"><span>{BY["write"]}</span></div>', t, flags=re.S)
        t = re.sub(r'<div class="sl">.*?</div>', lambda r: r[0].replace('class="fld"', 'class="fld" data-by="slide"'), t, flags=re.S)
        t = re.sub(r'<figcaption>(?=[^<]*</figcaption></figure>)', '<figcaption>', t)
        t = re.sub(r'(<figure class="plot"[^>]*>.*?)(<figcaption>)', lambda r: r[1] + ('<p class="fb fb-slide"><span>You move the slider' + ('s' if r[1].count('class="sl"') > 1 else '') + '. The points come from your table by themselves.</span></p>' if 'class="sl"' in r[1] else '<p class="fb fb-page"><span>The guide draws this from your table.</span></p>') + r[2], t, flags=re.S)
        t = re.sub(r'<select class="fld"(?=[^>]*data-view)', '<select class="fld" data-by="pick"', t)
        return t
    return re.sub(r'<section id=.*?</section>', section, body, flags=re.S)

def hints(t):
    """“type here” in every empty box that the student fills in: it goes away with the first letter. A box that a reading arrives in has none; one that may stay empty says “optional”."""
    return re.sub(r'<(?:input|textarea) class="fld"(?=[^>]*data-by="(?:you|calc|write|from)")(?![^>]*(?:placeholder|readonly))(?=([^>]*)>)', lambda m: m[0] + f' placeholder="{"given in class" if re.search(r" data-f=.gv", m[1]) else "optional" if " data-opt" in m[1] else "type here"}"', t)

def alltyped(m):
    """A table in which the student types every box says so once, in its title; the line at each box is then only for a screen reader."""
    t = m[0]; ks = set(re.findall(r'<div class="fb fb-(\w+)"', t))
    if ks != {'you'} or t.count('<div class="fb ') < 2: return t
    t = t.replace('<div class="fb fb-you"', '<div class="fb fb-you once"')
    return t if re.search(r'<caption>[^<]*[Ww]rite', t) else t.replace('</caption>', ' <span class="fb">You type these.</span></caption>', 1)

# ------------------------------------------------------------------ what a part asks for, in one line
many = lambda n, one, more=None: f'{n} {one if n == 1 else more or one + "s"}'
def listed(l): return l[0] if len(l) == 1 else ', '.join(l[:-1]) + ' and ' + l[-1]
def places(t):
    """The place of every step but the ones that send or type."""
    out, k = [], None; name = {v: k for k, v in PLACE.items()}
    for m in re.finditer(r'<p class="place">(.*?)</p>|<li class="act">', t): k = name[m[1]] if m[1] else k; out += [] if m[1] else [k]
    return out
def will(t, extra=''):
    bare = re.sub(r'<details class="adv">.*?</details>', '', t, flags=re.S); c = {}
    def add(x, w=1):
        if at(x, 'opt') is None and ' data-opt' not in x: k = at(x, 'by'); c[k] = c.get(k, 0) + w
    marks = 0
    for g in re.findall(r'<table class="rec grid".*?</table>', bare, re.S):
        need = int(at(g, 'need') or 0); rows = [re.findall(r'<input class="fld"[^>]*>', r) for r in re.findall(r'<tr data-row=.*?</tr>', g, re.S)]
        for r in rows[:need]:
            for x in r: add(x)
    rest = re.sub(r'<table class="rec grid".*?</table>', '', bare, flags=re.S)
    for x in re.findall(r'<(?:input|textarea|select) class="fld"[^>]*>', rest):
        add(x); marks += at(x, 'get') == 'time' and at(x, 'text') is not None and (at(x, 'label') or '').startswith('Mark')
    n = lambda k: c.get(k, 0); acts = places(bare); out = [extra] if extra else []
    if marks: out.append('mark ' + many(marks, 'moment'))
    if n('send'): out.append('send ' + many(n('send'), 'reading'))
    else:      # the steps of every other place, the two with the most, in the order of the page
        L = [k for k in dict.fromkeys(acts) if k and k != 'guide']; L = [k for k in L if k in sorted(L, key=acts.count, reverse=True)[:2]]
        for j, k in enumerate(L): out.append(('' if j else 'do ') + many(acts.count(k), 'step') + ' ' + PLACE[k][0].lower() + PLACE[k][1:])
    if n('calc'): out.append('work out ' + many(n('calc'), 'number'))
    if n('you') + n('from'): out.append('type in ' + many(n('you') + n('from'), 'box', 'boxes'))
    if n('slide'): out.append('move ' + many(n('slide'), 'slider'))
    if n('write'): out.append('write ' + many(n('write'), 'short answer'))
    if (k := len(re.findall(r'<div class="shot"(?![^>]*data-opt)', bare))): out.append('add ' + many(k, 'picture'))
    if (k := len(re.findall(r'<div class="rc"', bare))): out.append('answer ' + many(k, 'quick check'))
    if not out: return ''
    if len(out) < 2: return ''      # one thing to do needs no summary
    return f'<p class="will">You will: {listed(out)}.</p>'

# ------------------------------------------------------------------ for the author
CLEAR = re.compile(r'\b(?:press|click|tick|untick|drag|scroll|zoom|type|select|choose|mark|step the clock|switch on|switch off|send)\b', re.I)
def buried(t):
    """Paragraphs of more than two sentences that hold an instruction, and lines that still hold two."""
    out, seen = [], re.sub(r'<div class="steps">.*?</div>|<details.*?</details>|<table.*?</table>|<figure.*?</figure>|<div class="(?:rc|safety)".*?</div>', '', t, flags=re.S)
    for p in re.findall(r'<p(?: class="why")?>(.*?)</p>', seen, re.S):
        s = sentences(p); v = [q for q in s if verb(q) and CLEAR.search(strip(q))]
        if len(s) > 2 and v: out.append('in a paragraph: ' + re.sub(r'\s+', ' ', strip(v[0])).strip()[:110])
    k = len(re.findall(r'<li class="act', t))
    if k > 7: out.append(f'{k} steps in one part: join some')
    return out
