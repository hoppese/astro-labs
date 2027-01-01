"""tools/guide/stepped_build.py: the guides one part at a time (Seth, 2026-12-25). Run by tools/guide/build.py.

Each stepped/<id>.html is a small content file in the course's shell format (tools/guide/shell, a copy: see sync_shell.py): <section>s
with quick checks, tables, plots and a hand-in sheet. It becomes guide/<id>.html. The long page it was made from is not
published (build.py, LONG_GUIDES). A guide with no file in stepped/ keeps its long page at guide/<id>.html.

THE WORDS ARE NOT COPIED. A stepped file takes them from the long guide (src/<id>.html), so an edit there shows in both:
  <!--OLD steps 2.1-2.3-->        things of the section "steps" (numbers: python3 tools/guide/oldguide.py <id>); "all" for the whole section;
                                  lines "old words => new words" inside the block change only what the stepped form needs
Where the two Skynet sites differ, both files hold both: see skynet_site.py.
Other blocks of this site (the rest are the shell's, see its README in intro-astronomy/frontier/shell):
  <!--OPEN-->                     the button that opens this activity in the planetarium
  <!--SEND the angle-->           "Send it": the planetarium has a send button for this reading
  <!--SEND [altitude] the row <b>Az / Alt</b> of the star’s panel-->   a row with two readings has a button with the reading's name
  <!--TYPE the time in the list--> "Type it in": it has none yet (all of these are listed in stepped/typed-readings.txt)
  <!--AGAIN idea 3-->             the same thing once more (an equation a later part works with)
  <!--WORDS …-->                  lines "old words => new words" for the whole guide, its lede included ("above", "step 4": what now stands in another part)
More options for a box (tools/guide/sync_shell.py): between=a,b (the time between the moments in boxes a and b; for a box of words, a moment between them),
at=a,120 (measured within 120 s of the moment in box a), like=a 0.05 (should be within 5% of box a); in a table, one entry per row divided by semicolons.
Where a sent reading goes when several boxes ask for the same kind (shell/guide.js): of=Venus, of=Sun,Mars (both), of=Venus,edges (a width), of=Sun,centers,
of=b1 (the name typed in box b1), of=row (the row's own name); is=B filter (words in the reading's name); with=a1 (same moment as box a1); pace=30.44 (rows that many days
apart); ask (rows nothing tells apart: the student says which); again (measured more than once on purpose). A row's own name, city or date counts without any of these.
nth=2/4 (the second of four marks, by their times), after=c1 (a later moment than box c1), halfway=a,b/c,d (midway between two moments), bearing=x,y,12 (a direction, within
12°), largest=Tahiti:c_D_1,Vardø:c_D_2 (the one named has the largest number), unlike=w / 2,0.03 words (a known slip; the words say which).
agree=w,0.1 words: two ways to the same number: further apart than 10%, the words are said. A sent number outside min=, max= or caught by unlike= is asked about before it is filed.
The range of a WIDTH of the Sun, the Moon, a planet or the shadow is just narrow enough that a radius does not pass, and never so narrow that it gives the width away.
fits=sin(e),0.05 or fits=most(v_e),+0.3: a typed result against the student's OWN numbers (relative, or absolute with +); the message names the boxes, never the number.
Lists in formulas: avg(t_c) most(t_c) least(t_c) firstof(t_c) lastof(t_c).
A link to a section of the long guide goes to the part that took it (steps-site.js adds "Back to part N"); a link to another guide opens a tab of its own.
day=2025-08-04,2 (read on that day, give or take 2), fx=lightTime:on or fx=aberration:off (that switch as it was when the reading was made), to=Barnard (the second
thing clicked in a separation or an angle), sameref (the first thing clicked is the same in every row), plus=on1,3600,90 (a moment 3600 s after box on1, within 90 s).
claim=Ia:r_m_1>r_m_2,II:r_m_1<r_m_2 (words that say something about the student's own numbers must be true of them); atan(h/r) in a formula is in degrees; PLOT: zero: x (the axis starts at 0).
not=δ Cephei (a reading of anything else; several names with commas), in=hyades (a star of that cluster).
A READING IS FILED BY WHAT IT IS OF, NEVER BY ITS PLACE IN THE QUEUE (2026-12-26). In a table with numbered rows: one (a row belongs to the star of its first reading), with a column
flagged name (that star's name, written by the guide); of=cn with a box cn of words (the whole table is for one star, named by its first reading); site=Rhodes (measured there); mean (every
further reading of the same star is averaged in the box). Counts through a filter never go silently into a box without is=, nor the other way round.
<!--VIEW cs | Which Cepheid? | cn cm ca d P | d_n | δ Cephei; η Aquilae …-->  the same boxes, tables and sliders used for one star after another: each star keeps its numbers.
The header: at: idea=1 measure=2 …  the step of the planetarium's activity that opens with each part. PLOT: names: 1 (on paper each dot has its row's name).
fits=yearly(m_y,m_e),+0.5 (the change over a year in the student's own rows); =interp(q, [0.25, 4000], [0.33, 4500], …) (in proportion between two rows of a table, with its working).
A part the student may not be able to do (another app, outdoors, images not yet taken, a number from another activity) must never lock the rest: <section … data-skip="We have no …?"> gives it
the button "Go on without this part", and the hand-in sheet says so. Every part with boxes in a skynet- or day- guide has one without asking.
LISTS: never in the order of the answer (temperature, distance, age). Alphabetical, or by catalog number, here and in the planetarium's steps.
A box without min= and max= gets the range its unit has in RANGE; a unit that is not there needs its own.
EVERY GUIDE HAS ONE CLASSIC MISTAKE that is marked: name it when you write the guide, and give the box that catches it unlike=, fits=, like= or a range.
safety: sun   the short safety note, once: at the top of the first part, on the hand-in sheet and on the long page. safety: day (outdoors, no shadows). safety: scope session   the firmer one (telescope, binoculars, filter), also in the parts named. safety: screen (the Sun is
shown on the screen only); safety: none <why>. The build stops when a day- guide has neither "safety: sun" nor "safety: scope", or any guide speaks of the Sun's disk, an eclipse, a laser … and has no safety: line.
A guide longer than one class (80 minutes) says so at its top, and where to stop (plan_line).
Skynet guides: what the professor gives in class is in skynet-settings.txt, one file for all; the build puts it in one box.
NOTHING A STUDENT SEES LINKS TO THE LONG GUIDE: it states results. A link to a section goes to the part that took it.
min= and max= are wide on purpose: they question an impossible number and must never show the answer.
The header: panel: eclon alt … the readings of the planetarium's panels this guide asks for; each gets a Send button in its own row (js/lab-link/link.js); from: <the long guide>, when it is not the one of the same name (the activities that are a section of another guide);
lede:, title: only to replace the long guide's (title: @ is the activity's name in the planetarium);
needs: what the student must bring from an earlier activity (said at the top; every box that must be filled is to be had from this guide or from that one);
adv: marks the activity as advanced and optional, and says what it asks for (also in the index).
hand: 1.2, 2  the things of the long guide's hand-in section that belong to this one; left: section 1, section 4 … things of the long guide left out on purpose.
The last part, "handin", is written by the build from the long guide's own hand-in section, unless the file has one.
TELESCOPE AND SUNLIGHT GUIDES. Class dates are tokens ({{C9}}, {{C9:s}}, {{C27-1}}: skynet_site.py), never typed. skynet_time.py puts the "Telescope
time" line at the top of the request part and prints the instructor's table. skynet-settings.txt fills the box "Your professor will give these in
class"; a line marked [box] has its own number box later in the guide. practice.py holds the made-up numbers of ?practice=1. moon_windows.cjs writes
the evenings with a usable Moon. PLOT "zoom: y" lets the axis close in on the points and the curve (a small change in a large number).

CHECKS THE BUILD MAKES: every thing in a long guide is in some stepped guide or named in left: (nothing is lost by accident); the first
words of each thing taken are kept in stepped/pins.json, and the build stops when a number has come to mean another thing (run with
--accept when the change is meant); every part has a quick check."""
import html, importlib.util, json, os, re, shutil, sys
import doing, oldguide, practice, skynet_site, skynet_time, sync_shell
HERE = os.path.dirname(os.path.abspath(__file__)); DIR = os.path.join(HERE, 'stepped')
esc = lambda t: html.escape(t, quote=True); strip = lambda t: re.sub(r'<[^>]+>', '', t)
def stop(w, m): raise SystemExit(f'STEPPED: {w}: {m}')
def shell():
    bad = sync_shell.own()
    if bad: raise SystemExit(f'STEPPED: tools/guide/shell was edited by hand ({", ".join(bad)}). Change it in the course repository, then run tools/guide/sync_shell.py')
    s = importlib.util.spec_from_file_location('guide_shell', os.path.join(HERE, 'shell', 'build.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def auto_left(o, n):
    """Things a stepped guide never takes: the empty table to fill in (it has its own), the open button (its own), the instructor's notes."""
    c = (n['attrs'].get('class') or '').split(); r = o.raw(n)
    return n['tag'] == 'table' and 'rec' in c and 'blank' in r or 'instr' in c or n['tag'] == 'p' and 'class="go"' in r and len(oldguide.plain(r)) < 140

# A number no measurement of its kind can be, by the unit of its box: only for boxes that name no range of their own. Wide on purpose.
RANGE = {'°': (-360, 360), '′': (-21600, 21600), '″': (-1296000, 1296000), 'h': (0, 20000), 'hours': (0, 20000), 'days': (0, 400000), 'd': (0, 400000), 's': (0, 1e6), 'min': (0, 1e6), 'minutes': (0, 1e6), 'years': (0, 1e5), 'yr': (-3000, 3000), 'months': (0, 1200),
         'counts': (0, 1e24), 'cm': (0, 5000), 'mm': (0, 50000), 'm': (0, 1e6), 'px': (0, 20000), 'pixels': (0, 20000), 'nm': (100, 2000), 'K': (1000, 100000), 'JD': (600000, 2900000), 'km': (0, 1e13), 'km/s': (-300000, 300000), 'au': (0, 100), 'pc': (0, 1e10), 'kpc': (0, 1e7),
         'Mpc': (0, 1e4), 'light-years': (0, 2e10), '″ per pixel': (0.01, 60), 'times': (0, 1e6), 'MHz': (1400, 1440), 'Suns': (0, 1e13), '%': (0, 100), '″ per year': (-15, 15), 'magnitudes': (-30, 35), 'mag': (-30, 35), 'h:min': (0, 24), 'h:min:s': (0, 24), '° per day': (-5, 5), 'Sun–Mars distances': (-1, 1)}
NAMED = [('^year\\b|: year\\b', (-3000, 3000)), ('fraction', (0, 1)), ('B − V|^Z,|range, either', (-5, 5)), ('two-observer', (1, 1e4)), ('magnitude', (-30, 35)), ('counts', (0, 1e24)), ('dust|A_V|E\\(B', (0, 10)), ('^e\\b| e from|eccentric', (0, 1)), ('number of|how many|date', (0, 1e5)), ('ratio|times|÷', (0, 1e6))]      # no unit, but its name says what it is
FAR = 'That is far outside what this can be.'
def ranged(t):
    """Every box for a typed number gets a range; report the ones whose unit says nothing."""
    bare = []
    def one(m):
        x = m[0]; g = lambda k: (re.search(rf' data-{k}="([^"]*)"', x) or [None, None])[1]
        if g('text') or g('given') or g('slider') or g('calc') is not None or (g('min') and g('max')): return x
        r = RANGE.get(g('unit').replace('<small>', '')) or next((v for k, v in NAMED if re.search(k, html.unescape(g('label') or ''), re.I)), None)
        if not r:
            if not (g('min') or g('max') or g('fits') or g('like')): bare.append(f'{g("f")} [{g("unit")}] {g("label")}')
            return x
        n = lambda v: f'{v:.0f}' if v == int(v) else str(v)
        return x.replace(' type="text"', (f' data-min="{n(r[0])} {"It cannot be negative." if r[0] == 0 else FAR}"' if not g('min') else '') + (f' data-max="{n(r[1])} {FAR}"' if not g('max') else '') + ' type="text"', 1)
    return re.sub(r'<input class="fld"[^>]*>', one, t), bare

# Words of an activity that may bring a student under the real Sun, or near something that can hurt an eye: the build stops until the header says which warning it has (SAFETY in shell/build.py).
DANGER = re.compile(r'\boutdoors|\bgo outside|sunspot|solar telescope|solar filter|gnomon|pinhole|solar eclipse|\btransits? of|\blasers?\b|binoculars|the Sun’s (?:disk|disc|diameter|width|edge|face)', re.I)
CLASS = 80      # minutes in one class
def split(parts):
    """Where to stop, for a guide longer than one class: [(number of the part, its minutes so far)], each sitting as full as it can be."""
    out, now = [], 0
    for i, m in enumerate(parts, 1):
        if now and now + m > CLASS: out.append((i - 1, now)); now = 0
        now += m
    return out, now
def place_of(gid, inner):
    """Where the steps of a part are done, unless the header's "doing:" line or a step says otherwise."""
    if gid.startswith('day-'): return 'outdoors'
    if not gid.startswith('skynet-'): return 'planetarium'
    n = lambda r: len(re.findall(r, strip(inner))); a, s = n(r'Afterglow|Plotter|Aligner|Stacker|Photometry|File Info|Centroid|Display tool|workbench'), n(r'My Observatory|Add New|Target Lookup|Exposures\b|Telescopes\b|Submit|Resubmit|Observation Name')
    return 'afterglow' if a > s else 'skynet' if s else 'guide'
# The guides whose finished sheet has an upload place in Moodle: the telescope projects and the three daylight ones (astro-book src/schedule.py HANDIN).
# The others are done in class and not handed in: their last part says so.
def uploaded(gid): return gid.startswith('skynet-') or gid in ('day-sun-climb', 'day-latitude', 'day-eratosthenes')
NO_UPLOAD = '<p><b>Nothing to upload</b> for this activity, unless your teacher asks. Look it over, and press <b>Print, or save as PDF</b> if you want to keep it. It should have:</p>'
# <section … data-optional>: a part the class does not need. It never locks, its heading says (optional), and its minutes are counted apart.
def plan_line(parts, more=0):
    mins = sum(parts); s = f'{len(parts)} parts, about {mins} minutes' + (f', and about {more} more minutes of optional parts. ' if more else '. ')
    if mins > CLASS:
        cuts, rest = split(parts); s += '<b>That is more than one 80-minute class.</b> ' + ('Good places' if len(cuts) > 1 else 'A good place') + ' to stop: ' + ', and '.join(f'after part {i} (about {m} minutes)' for i, m in cuts) + f'. About {rest} minutes are left then. Your work stays in this browser. '
    return s + 'The next part opens when you have filled in this one.'

def build(OUT, BY, ALIASES, head, band, kind, KIND_WORD, THIS_TERM, fix_links, version):
    SH = shell(); os.makedirs(os.path.join(OUT, 'steps'), exist_ok=True)
    for f in ('guide.js', 'link.js', 'guide.css'): shutil.copyfile(os.path.join(HERE, 'shell', f), os.path.join(OUT, 'steps', f))
    skynet_site.check_schedule()
    ids = sorted(f[:-5] for f in os.listdir(DIR) if f.endswith('.html')); olds, used, left, pins, typed, done, nolimits, hid = {}, {}, {}, {}, [], [], [], []; given = skynet_site.settings()
    for gid in ids:
        SH.where = gid; t = skynet_site.read(os.path.join(DIR, gid + '.html')); m = re.match(r'\s*<!--(.*?)-->', t, re.S)
        meta = dict(re.findall(r'^(\w+):\s*(.+)$', m[1], re.M)); body = t[m.end():]; src = meta.get('from', gid)
        if gid not in BY: stop(gid, 'no activity with that id')
        if src not in olds and oldguide.shape(src, 'unc') != oldguide.shape(src, 'go'): stop(src, 'its words for the two Skynet sites do not have the same steps: ' + str(set(oldguide.shape(src, 'unc')) ^ set(oldguide.shape(src, 'go'))))
        o = olds.setdefault(src, oldguide.Old(src)); u = used.setdefault(src, set()); lf = left.setdefault(src, set())
        for ref in meta.get('left', '').split(';'):
            if ref.strip():
                s, r = ref.strip().split(' ', 1)
                for name, *_ in o.things(s, r): lf.add(f'{s} {name}')
        def old(x):
            sec, ref = x[1].split(' ', 1); out, run = ('<h3>What you will find out</h3>' if sec == 'goal' and re.match(r'(1|all)\b', ref) else ''), None
            try: th = o.things(sec, ref.strip())
            except (IndexError, KeyError, ValueError) as e: stop(gid, f'OLD {x[1]}: not in the long guide ({e!r})')
            for name, n, p in th:
                if p is None and auto_left(o, n): continue
                u.add(f'{sec} {name}'); pins[f'{gid}: {sec} {name}'] = oldguide.plain(o.raw(n))[:48]
                if run is not p:
                    if run: out += f'</{run["tag"]}>'
                    if p: out += o.t[p['start']:p['inner']]
                    run = p
                out += o.raw(n) + '\n'
            if run: out += f'</{run["tag"]}>'
            for l in (x[2] or '').split('\n'):
                if not l.strip(): continue
                a, sep, b = l.strip().partition(' =>')
                if not sep or a not in out: stop(gid, f'OLD {x[1]}: these words are not there: {a}')
                out = out.replace(a, b.strip())
            return out
        # AGAIN section n: something of the long guide shown once more, where a later part needs it (an equation)
        body = re.sub(r'<!--AGAIN (\S+) (.*?)-->', lambda x: ''.join(o.raw(n) + '\n' for _, n, _ in o.things(x[1], x[2].strip())), body)
        took = {}      # which part has the things of a section of the long guide: a link to that section goes there
        for sid, inner in re.findall(r'<section id="([\w-]+)".*?>(.*?)</section>', body, re.S):
            for sec in re.findall(r'<!--OLD (\S+)', inner): took.setdefault(sec, sid)
        body = re.sub(r'<!--OLD ([^\n]*?)(?:\n(.*?))?-->', old, body, flags=re.S)
        # panel: the readings that get a Send button of their own in the planetarium (js/lab-link/link.js, ?send=)
        send_ = '&send=' + meta['panel'].replace(' ', ',') if 'panel' in meta else ''
        # at: which step of the planetarium's activity goes with each part (a part not named: that of the part before it)
        at_ = dict(x.split('=') for x in meta.get('at', '').split())
        if '<!--OPEN-->' in body and not at_ and not BY[gid].get('scope'): stop(gid, 'the header needs "at: <part>=<step of the activity in the planetarium> …"')
        body = body.replace('<!--OPEN-->', f'<!--OPEN ../?lab={gid}{send_} | Open this activity in the planetarium-->')
        body = re.sub(r'<!--SEND (?:\[(.*?)\] )?(.*?)-->', lambda x: f'<p class="send-it"><b>Send it.</b> Press ' + (f'<b>Send {x[1]} to guide</b>, in ' if x[1] else '<b>Send to guide</b> beside ') + (lambda a, dot, b: a + ': it lands in the shaded box' + ('es' if re.match(r'each|marks? ', a) else '') + ('. ' + b.rstrip('.') if dot else ''))(*x[2].partition('. ')) + '. Or type it.</p>', body)
        def ty(x): typed.append((gid, x[1])); return f'<p class="send-it type-it"><b>Type it in:</b> {x[1]}.</p>'
        body = re.sub(r'<!--TYPE (.*?)-->', ty, body)
        hand = '<section id="handin" data-part="project" data-min="2"><h2>' + ('Your hand-in sheet' if uploaded(gid) else 'Your finished sheet') + '</h2>'
        if 'id="handin"' not in body:
            h = meta.get('hand', 'all' if 'handin' in o.sections and src == gid else '')
            body += hand + ('<p>Look it over. Then press <b>Print, or save as PDF</b> and upload the file to Moodle.</p>' if uploaded(gid) else NO_UPLOAD if h else NO_UPLOAD.replace(' It should have:', '')) + (old([0, 'handin ' + h, '']) if h else '') + '</section>'
        # WORDS: old words => new words, everywhere in the guide (a name that means something else here than in the long guide)
        words = [l.strip().split(' => ', 1) for x in re.findall(r'<!--WORDS\n(.*?)-->', body, re.S) for l in x.split('\n') if l.strip()]; body = re.sub(r'<!--WORDS\n.*?-->', '', body, flags=re.S)
        said = meta.get('lede') or o.meta.get('lede', '')
        for a, b in words:
            if a not in body and a not in said: stop(gid, f'WORDS: not there: {a}')
            body = body.replace(a, b); said = said.replace(a, b)
        body = re.sub(r'<!--FIG:([\w-]+)-->', lambda x: open(os.path.join(HERE, x[1] + '.svg.html'), encoding='utf8').read(), body)
        body = body.replace('<details class="instr"', '<details class="instr" hidden'); seen = set()
        # VIEW id | question | boxes, tables and sliders | table whose rows are counted | star; star …: the same boxes used for one star after another
        def view(x):
            i, ask, keys, count, stars = [p.strip() for p in x[1].split('|')]; seen.add(i)
            return (f'<div class="view"><label for="f-{i}"><b>{ask}</b></label> <select class="fld" id="f-{i}" data-f="{i}" data-label="{esc(ask)}" data-unit="" data-text="1" data-view="{esc(keys)}" data-count="{count}">' + ''.join(f'<option value="{esc(s.strip())}">{s.strip()}</option>' for s in stars.split(';'))
                    + '</select> <button type="button" class="mini next">Next star ›</button> <button type="button" class="mini clear">Clear this star’s numbers…</button><p class="u">Each star keeps its own numbers. Go back to one at any time.</p><p class="u" role="status"></p></div>')
        body = re.sub(r'<!--VIEW (.*?)-->', view, body, flags=re.S)
        body = re.sub(r'<!--(SAFETY|CHECK|FIELDS|GRID|PLOT|WRITE|COST|SHOT|OPEN)\b ?([^\n]*?)(?:\n(.*?))?-->', lambda x: SH.BLOCK[x[1]](x[2].strip(), [l.strip() for l in (x[3] or '').split('\n') if l.strip()], seen), body, flags=re.S)
        body, bare = ranged(body); nolimits.extend(f'{gid}: {b}' for b in bare)
        for u, w in {'°': 'degrees', '′': 'arcminutes', '″': 'arcseconds'}.items(): body = body.replace(f'<small>{u}</small>', f'<small>{w}</small>')      # alone under a heading the marks look like specks
        if re.search(r'<!--[A-Z]', body): stop(gid, 'unknown block ' + re.search(r'<!--[^\n]*', body)[0])
        if '<small>JD</small>' in body and 'Julian Date' not in strip(body.split('<small>JD</small>')[0]):      # once in a guide, before the first table that asks for one
            at = body.rindex('<div class="gridw">', 0, body.index('<small>JD</small>')); body = body[:at] + '<p class="u">JD is the Julian Date: a plain count of days. Take one from another and you have the days between them.</p>' + body[at:]
        body = re.sub(r'<aside class="dig" data-title="([^"]*)">', r'<details class="dig"><summary><span class="dig-k">Dig deeper</span> <span class="dig-t">\1</span></summary><div class="dig-body">', body).replace('</aside>', '</div></details>')
        body = doing.captions(body, lambda g: BY[g]['title'] if g in BY else '')
        body = doing.earlier(body); body = re.sub(r'<span class="u">([°′″])</span>', lambda m: '<span class="u">' + {'°': 'degrees', '′': 'arcminutes', '″': 'arcseconds'}[m[1]] + '</span>', body)      # alone beside a box the mark floats like a speck
        homes = dict(x.split('=') for x in meta.get('doing', '').split())      # doing: <part>=<place>: where the steps of that part are done, when it is not what place_of() says
        if gid.startswith('skynet-') and gid not in given: stop(gid, 'not in skynet-settings.txt')
        for p in given.get(gid, ())[:2]:
            if p and f'<section id="{p}"' not in body: stop(gid, f'skynet-settings.txt names the part "{p}", which is not there')
        secs = re.findall(r'<section id="([\w-]+)"([^>]*)>\s*<h2>(.*?)</h2>(.*?)</section>', body, re.S); names = [s[0] for s in secs]; mins, out = 0, ''; each = [0 if 'data-optional' in s[1] else int(re.search(r'data-min="(\d+)"', s[1])[1]) for s in secs]; more = sum(int(re.search(r'data-min="(\d+)"', s[1])[1]) for s in secs if 'data-optional' in s[1])
        # safety: sun | day | screen: one short note at the top of the first part; scope session: the firmer one, again in the parts named; none <why>
        sf = (meta.get('safety') or '').split(); need_sf = gid.startswith('day-') and 'every guide done in sunlight (day-…)' or (lambda w: w and f'its words speak of “{w[0]}”')(DANGER.search(strip(body)))
        if need_sf and not sf: stop(gid, f'{need_sf}, so the header needs "safety: sun" (shadows and spots of light), "safety: scope" (a telescope, binoculars or a filter), "safety: day" (outdoors by day), "safety: screen" (the Sun is shown, nobody goes out) or "safety: none <why>"')
        if gid.startswith('day-') and sf[0] not in ('sun', 'scope'): stop(gid, 'a guide done in sunlight needs "safety: sun", or "safety: scope" where a telescope, binoculars or a filter is used')
        if sf and sf[0] == 'none' and len(sf) < 4: stop(gid, 'safety: none needs its reason')
        if sf and sf[0] != 'none' and set(sf[1:]) - set(names): stop(gid, f'safety: no part {set(sf[1:]) - set(names)}')
        warned = {n: sf[0] for n in [names[0], *sf[1:]]} if sf and sf[0] != 'none' else {}
        if set(at_) - set(names): stop(gid, f'at: no part {set(at_) - set(names)}')
        now = ''
        if len(names) != len(set(names)) or names[-1] != 'handin': stop(gid, 'sections: each id once, handin last')
        for sid, at, h2, inner in secs:
            now = at_.get(sid, now); go_ = f' data-at="{now}"' if now else ''
            sk = re.search(r'data-skip="([^"]*)"', at)
            sk = sk[1] if sk else 'No images or no clear sky for this yet?' if re.match('(skynet|day)-', gid) and sid != 'handin' and re.search(r'<input class="fld"(?![^>]*readonly)', inner) else None
            mn = int(re.search(r'data-min="(\d+)"', at)[1]); opt_ = 'data-optional' in at; mins += 0 if opt_ else mn
            if sid != 'handin':
                none = []; inner = doing.steps(inner, homes.get(sid) or place_of(gid, inner), None, none); hid += [f'{gid} {sid}: no action: {x}' for x in none] + [f'{gid} {sid}: {x}' for x in doing.buried(inner)]
                inner = doing.will(inner, (re.search(r'data-will="([^"]*)"', at) or ['', ''])[1]) + inner
            if sid in warned: inner = SH.safety(warned[sid]) + inner
            if sid != 'handin' and 'class="rc"' not in inner: stop(gid, f'part {sid} has no quick check')
            if sid == 'handin': inner += '<div id="sheet"></div>'
            if gid in given:      # Skynet: one box with what is given in class, and what every setting on the form means
                b, f, rows = given[gid]; inner = (skynet_time.line(gid, skynet_site.SITE) if sid == (f or b) else '') + (re.sub(r'<input class="fld" id="f-(gv\d+)"(.*?)<div class="how"', r'<input class="fld" data-by="you" aria-describedby="by-\1" id="f-\1"\2<div class="fb fb-you" id="by-\1"><span>You type this in class.</span></div><div class="how"', skynet_site.class_box(rows, lambda q, l: SH.fields(q, l, seen))) if sid == b else '') + inner + (skynet_site.form_list(gid=gid) if sid == f else '')
            wl = re.search(r'<p class="will">.*?</p>', inner)      # under the heading, before anything else
            if wl and 'class="safety' not in inner: inner = wl[0] + inner.replace(wl[0], '', 1)
            inner = re.sub(r'<table class="rec flds".*?</table>', doing.alltyped, inner, flags=re.S); inner = inner if sid == 'handin' else doing.boxes(inner)
            out += f'<section class="step" id="{sid}" data-title="{esc(strip(h2))}" data-part="project" data-min="{mn}"{" data-optional" if opt_ else ""}{f""" data-skip="{sk}" """.rstrip() if sk is not None else ""}{go_}><h2>{h2}{" <small>(optional)</small>" if opt_ else ""}</h2>{inner}</section>'
        for a, (g, sec) in ALIASES.items():      # a section of the long guide that is an activity of its own
            if g == src and a != gid: out = out.replace(f'href="#{sec}"', f'href="{a}.html"')
        inside = set(re.findall(r'\bid="([\w-]+)"', re.sub(r'<section class="step" id="[\w-]+"', '', out)))      # a figure or a box; the parts' own names are looked up in took first
        def goes(x):
            if x[1] in inside: return x[0]
            if x[1] in took: return f'href="#{took[x[1]]}"'
            if src != gid and x[1] in o.sections: return f'href="{src}.html#{x[1]}"'      # not this guide's own part of the same name ("idea")
            return x[0] if f'id="{x[1]}"' in out else stop(gid, f'a link to "#{x[1]}", which no part has')
        out = re.sub(r'href="#([\w-]+)"', goes, out); out = fix_links(out)
        # a link that sets the planetarium's sky (../?t=…) is a button like the others: it opens beside the guide, which takes what is sent from there
        out = re.sub(r'<a( class="go")? href="\.\./\?(t=[^"#]*)" target="_blank" rel="noopener">', lambda x: f'<a class="{"go " if x[1] else ""}beside" href="../?{x[2]}{esc(send_)}" target="_blank" rel="opener">', out)
        out = re.sub(r'<a (href="(?!index)[a-z0-9-]+\.html(?:#[\w-]+)?")>', r'<a \1 target="_blank">', out)      # another guide opens in a tab of its own: this one stays where it is
        out = re.sub('([▶◀⏩⏪⏸⏯↩])(?!\ufe0e)', '\\1\ufe0e', out)      # signs, not orange pictures
        out = doing.hints(out); k = kind(gid); title = meta.get('title') or (BY[gid]['title'] if src != gid else o.meta.get('title', BY[gid]['title'])); lede = said
        if title == '@': title = BY[gid]['title']
        blank = lambda h: h.replace('<a href=', '<a target="_blank" href=')
        adv = f'<p class="needs"><b>Advanced and optional.</b> The class does not need this activity. {meta["adv"]}</p>' if 'adv' in meta else ''
        needs = f'<p class="needs"><b>Bring from an earlier activity.</b> {blank(meta["needs"])}</p>' if 'needs' in meta else ''
        old_ids = {} if src != gid else {i: took[i] for i in o.sections if i and i not in names and i in took}
        alias_ids = {ALIASES[a][1]: a + '.html' for a in ids if a in ALIASES and ALIASES[a][0] == src}
        extra = ('' if BY[gid].get('scope') else '<p class="lost">Lost, or clicked something by mistake? <b>Back to this step</b> in the activity panel puts the date, place and view back; your measurements stay.</p>' + ('<p class="lost">Where are the buttons? Click the date and time (bottom right): <b>+1 s</b> to <b>+1 year</b> step the clock; hold one down to keep going. <b>Measure an angle</b> and <b>Meridian</b> are below the sky, on a phone under <b>⋯</b>.</p>' if re.search(r'<b>[+−]1 (?:s|min|h|day)</b>|<b>Measure an angle</b>', body) else '')) + \
('' if not BY[gid].get('scope') or gid in THIS_TERM else '<p class="sketch-note">This project belongs to the second semester of the course (2027–28). Your professor gives its dates in class.</p>' if gid.startswith('skynet-') else '<p class="sketch-note">This one is not on the Spring 2027 calendar. If your class does it, the dates are given in class.</p>')
        page = (head(f'{title} · {KIND_WORD[k]} guide', strip(lede), calc=True).replace('</head><body>', f'<link rel="stylesheet" href="steps/guide.css?v={version("steps/guide.css")}"><link rel="stylesheet" href="steps-site.css?v={version("steps-site.css")}"><link rel="stylesheet" href="doing.css?v={version("doing.css")}"></head><body class="sg">') + band(k)
            + f'<main data-guide="{gid}" data-spreadsheet="" data-old="{esc(json.dumps(old_ids))}" data-moved="{esc(json.dumps(alias_ids))}"><header><div class="eyebrow"><a href="index.html">Guides</a> · {KIND_WORD[k]} · {esc(BY[gid]["group"])}</div><h1>{title}</h1>'
            f'<div class="first"><p class="lede">{lede}</p>{adv}{needs}<p class="plan">{plan_line(each, more)} {meta.get("plan", "")}</p>{doing.key(out)[0]}{extra}</div>{doing.key(out)[1]}</header>{out}</main>'
            '@@PRACTICE@@'
            f'<script src="steps-site.js?v={version("steps-site.js")}"></script><script src="steps/link.js?v={version("steps/link.js")}"></script><script src="steps/guide.js?v={version("steps/guide.js")}"></script><script defer src="doing.js?v={version("doing.js")}"></script>')
        if gid in practice.SETS:
            v = practice.SETS[gid]; miss = [f for f in v['v'] if f'data-f="{f}"' not in out]
            if miss: stop(gid, f'practice.py fills boxes that are not there: {", ".join(miss[:8])}')
            page = page.replace('@@PRACTICE@@', '<script type="application/json" id="practice">' + json.dumps(v, ensure_ascii=False).replace('</', '<\\/') + '</script>')
        page = page.replace('@@PRACTICE@@', '')
        if 'class="ix"' in out: page += f'<script type="importmap">{{"imports": {{"./bodies.js": "./bodies.js?v={version("bodies.js")}"}}}}</script><script type="module" src="guide.js?v={version("guide.js")}"></script>'
        open(os.path.join(OUT, gid + '.html'), 'w', encoding='utf8').write(page + '</body></html>\n')
        done.append(dict(id=gid, source=src, title=title, parts=len(secs), minutes=mins, send=out.count('class="act send-it"'), type=out.count('type-it')))
    if nolimits: raise SystemExit('STEPPED: a box for a number needs a range (min=, max=), or a unit that has one in RANGE:\n  ' + '\n  '.join(nolimits))
    lost = []
    for src, o in olds.items():
        got, skip = used[src], left[src]
        want_all = all(a in ids for a, v in ALIASES.items() if v[0] == src) and src in ids
        for sec, (_, kids) in o.sections.items():
            for i, n in enumerate(kids, 1):
                if auto_left(o, n) or f'{sec} {i}' in got | skip: continue
                items = [f'{sec} {i}.{j}' for j, _ in enumerate([c for c in n['kids'] if c['tag'] == 'li'], 1)]; miss = [x for x in items if x not in got | skip] if any(x in got for x in items) else [f'{sec} {i}']
                if miss: lost.append(f'{src}: {", ".join(miss)}: {oldguide.plain(o.raw(n))[:70]}')
        if not want_all: print(f'stepped: {src}: some of its activities are not stepped yet')
    if lost: raise SystemExit('STEPPED: things of a long guide that no stepped guide takes (use them, or name them in left:)\n  ' + '\n  '.join(lost))
    pf = os.path.join(DIR, 'pins.json' if skynet_site.SITE == 'unc' else 'pins-go.json'); was = json.load(open(pf, encoding='utf8')) if os.path.exists(pf) else {}
    moved = [f'{k}\n    was: {was[k]}\n    now: {v}' for k, v in pins.items() if k in was and was[k] != v]
    if moved and '--accept' not in sys.argv: raise SystemExit('STEPPED: these numbers now mean something else in the long guide. Look, then build with --accept\n  ' + '\n  '.join(moved))
    json.dump(pins, open(pf, 'w', encoding='utf8'), ensure_ascii=False, indent=0, sort_keys=True)
    open(os.path.join(DIR, 'typed-readings.txt'), 'w', encoding='utf8').write('Readings a student still types, because the planetarium has no send button for them (written by the build):\n' + ''.join(f'{g}: {strip(w)}\n' for g, w in typed))
    open(os.path.join(DIR, 'buried-actions.txt'), 'w', encoding='utf8').write('Steps to look at by hand: no action found in the step, an instruction inside a paragraph of more than two sentences, or two in one line (written by the build; a report, not an error):\n' + ''.join(x + '\n' for x in hid))
    json.dump(done, open(os.path.join(DIR, 'status.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(f'Skynet: the guides describe {skynet_site.NAME[skynet_site.SITE]} ({"for a look only: run build.py again without SKYNET_SITE" if "SKYNET_SITE" in os.environ else skynet_site.TERM})' + ''.join(f'\n  to confirm there, {g}: {w[skynet_site.SITE]}' for g, w in skynet_site.TO_CONFIRM.items() if skynet_site.SITE in w))
    print(f'{len(done)} stepped guide(s) from {len(olds)} long guide(s); {sum(d["parts"] for d in done)} parts; {len(typed)} readings to type')
    return done
