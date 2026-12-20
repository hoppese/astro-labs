"""tools/guide/course_build.py: the course pages in guide/course/, from tools/guide/course_data.py (called by build.py).

  guide/course/index.html       the runs of the two semesters at a glance, and how the course runs
  guide/course/<sem>.html       the schedule of one semester, week by week (s1f: semester 1 again in Fall 2027, course_data.RERUN,
                                whose day pages reuse the s1 lesson plans with that run's notes)
  guide/course/<sem>-<nn>.html  one class day: date, reading, slides, labs, what is due, and the lesson plan
                                (tools/guide/course/<sem>-<nn>.html, an HTML fragment of <section id> blocks, when written)
The site is public: lesson plans and topics only, never quiz or test questions or answer keys.
"""
import datetime as _D, html, os, re
from course_data import SEMESTERS
import tuth_map
from book_data import CHAPTERS
BOOK = {(c['sem'], d): c for c in CHAPTERS for d in c['days']}

TYPE = {'L': ('Lecture', 'lec'), 'A': ('Activity', 'act'), 'Q': ('Quiz', 'quiz'), 'T': ('Exam', 'test'), 'R': ('Review', 'rev'), 'P': ('Project', 'proj')}
OPENSTAX = 'https://openstax.org/details/books/astronomy-2e'
WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

# 2026-12-20: Spring 2027 meets on Tuesdays and Thursdays (astro-book src/schedule.py; copy in tuth_map.py). Every old page
# here says so at the top: the s1 pages are the old MWF plan, kept only as source material for the Tue/Thu classes and
# Bridges; the s1f (Fall 2027) and s2 (Spring 2028) pages are drafts for later terms whose meeting days are not set.
def tuth_class_link(i, book):
    n, d, what = tuth_map.CLASSES[i - 1]
    d = _D.date.fromisoformat(d)
    return f'<a href="{book}class/s1-{n:02d}.html">Class {n} ({WD[d.weekday()][:3]} {d.strftime("%b")} {d.day}): {html.escape(what)}</a>'

def old_plan_note(s, book, mwf=None):
    """The note at the top of an old schedule or class page. mwf: the old class number, for a class page of s1."""
    cal = f'<a href="{book}">the course calendar</a>'
    if s['id'] == 's1' and s.get('src') is None:
        o = ('<p class="sketch-note"><b>Old plan, not the Spring 2027 schedule.</b> Spring 2027 meets on Tuesdays and Thursdays, 2:30 to '
             f'3:50 p.m. (28 classes): see {cal}. This page is from the first Monday/Wednesday/Friday plan (41 classes of 50 minutes) and is '
             'kept only as source material, written for a 50-minute class.')
        if mwf:
            used = tuth_map.DRAWS.get(mwf, [])
            o += (' Its material is now used in ' + ' and '.join(tuth_class_link(i, book) for i in used) + '.') if used else ' No class of the Tuesday/Thursday plan draws on it.'
        return o + '</p>'
    return (f'<p class="sketch-note"><b>A draft for a later term ({html.escape(s["term"])}), not the current one.</b> Its meeting days are not set: '
            f'it was drafted as Monday/Wednesday/Friday, 50 minutes. The current term, Spring 2027, meets on Tuesdays and Thursdays: see {cal}.</p>')

def build(here, out_root, by_lab, ready, aliases, head, fix_links):
    src_dir, out = os.path.join(here, 'course'), os.path.join(out_root, 'course')
    os.makedirs(out, exist_ok=True)
    esc = html.escape
    page_head = lambda t, d: head(t, d).replace('href="guide.css', 'href="../guide.css')
    import coursebar
    band = lambda extra='': coursebar.bar('../../')     # the course site's flat bar (no breadcrumbs: these old MWF pages are unlinked)

    def lab_link(lid):
        if lid.startswith('new:'): return f'<span class="tbd">{esc(lid[4:].replace("-", " "))} lab (to be built)</span>'
        t = esc(by_lab[lid]['title']) if lid in by_lab else esc(lid)
        if by_lab.get(lid, {}).get('scope'): return f'<a href="../{lid}.html">{t}</a> · telescope lab guide'      # a Skynet lab: a guide, no planetarium lab
        g = f' · <a href="../{lid}.html">guide</a>' if lid in ready or lid in aliases else ''
        return f'<a href="../../?lab={lid}" target="_blank" rel="noopener">{t}</a>{g}'

    def readings(rs): return ', '.join(f'§{esc(r)}' if r[0].isdigit() else esc(r) for r in rs)

    # A run: one semester on one calendar. Each semester is a run with its own lesson plans; a rerun (course_data.RERUN)
    # is a semester taught again on another calendar, reusing that semester's lesson plans and homework pages.
    runs = []
    for s in SEMESTERS:
        n = len(s['days'])
        runs.append(dict(s, src=None, items=[dict(day=dy, plan=f'{s["id"]}-{i:02d}', hwk=f'{s["id"]}-{i:02d}' if i < n else None, book=(s['id'], i))
                                             for i, dy in enumerate(s['days'], 1)]))
        for rr in s.get('reruns', []):
            n_of, items = len(s['days']), []
            for i, p in enumerate(rr['plan'], 1):
                ch = rr['changes'].get(i, {})
                typ, title, rd, decks, labs, note = s['days'][p - 1]
                items.append(dict(day=(typ, ch.get('title', title), rd, decks, labs, ch.get('note', note)), plan=f'{s["id"]}-{p:02d}',
                                  hwk=f'{s["id"]}-{p:02d}' if p < n_of and i < len(rr['plan']) and ch.get('hw', True) else None, hwn=p, book=(s['id'], p)))
            runs.append(dict(rr, name=s['name'], blurb=s['blurb'], src=s, items=items))
    runs.sort(key=lambda r: r['dates'][0])

    written = 0
    for s in runs:
        rows, hw, ko = [], 0, 0
        n = len(s['items'])
        for i, (it, d) in enumerate(zip(s['items'], s['dates'])):
            typ, title, rd, decks, labs, note = it['day']
            due = []
            if typ not in 'TP' and i > 0: ko += 1; due.append(f'Kickoff {ko}')
            if i > 0: due.append(f'Homework {i}')   # homework i: after class i, due at the start of class i+1
            rows.append(dict(i=i + 1, typ=typ, title=title, rd=rd, decks=decks, labs=labs, note=note, d=d, due=due, hw=i + 1 if i + 1 < n else None,
                             wk=(d - s['dates'][0] + _D.timedelta(s['dates'][0].weekday())).days // 7 + 1, plan=it['plan'], hwk=it['hwk'], hwn=it.get('hwn'), book=it['book']))
        s['rows'] = rows
        if s['src'] is None: next(x for x in SEMESTERS if x['id'] == s['id'])['rows'] = rows   # homework_build reads them

        # the schedule page
        o = page_head(f'{s["name"]} · PHYS 115', s['blurb']) + band(f'<span class="crumb">›</span><span>{esc(s["term"])}</span>')
        o += (f'<div class="wrap one"><header class="lab"><div class="eyebrow">PHYS 115 · {esc(s["term"])} · '
              + ('old MWF plan (source material only)' if s['id'] == 's1' and s['src'] is None else 'a later term: meeting days not set')
              + f'</div><h1>{esc(s["name"])}</h1>' + old_plan_note(s, coursebar.BOOK) + f'<p class="lede">{esc(s["blurb"])}</p>')
        o += ''.join(f'<p class="sketch-note">{esc(s[k])}</p>' for k in ('calendar', 'sky') if s.get(k))
        o += '<p class="legend">' + ''.join(f'<span class="tag {c}">{t}</span>' for t, c in TYPE.values()) + '</p></header><main><table class="sched"><thead><tr><th>Date</th><th>Class</th><th>Reading</th><th>Due</th></tr></thead><tbody>'
        wk = 0
        for r in rows:
            for b, why in s['breaks'].items():
                if rows[r['i'] - 2]['d'].isoformat() < b < r['d'].isoformat() if r['i'] > 1 else False:
                    o += f'<tr class="brk"><td colspan="4">{esc(why)}</td></tr>'
            if r['wk'] != wk: wk = r['wk']; o += f'<tr class="wk"><td colspan="4">Week {wk}</td></tr>'
            t, c = TYPE[r['typ']]
            plan = os.path.exists(os.path.join(src_dir, r['plan'] + '.html'))
            labs = '' if not r['labs'] else '<div class="sub">' + ' · '.join(lab_link(l) for l in r['labs']) + '</div>'
            note = f'<div class="sub snote">{esc(r["note"])}</div>' if r['note'] else ''
            o += (f'<tr class="{c}"><td class="dt">{r["d"].strftime("%a %b")} {r["d"].day}</td>'
                  f'<td><span class="tag {c}">{t}</span> <a href="{s["id"]}-{r["i"]:02d}.html">{esc(r["title"])}</a>{"" if plan else " <span class=sketch>outline</span>"}{labs}{note}</td>'
                  f'<td class="rd">{readings(r["rd"])}</td><td class="due">{"<br>".join(r["due"])}</td></tr>')
        o += f'<tr class="brk"><td colspan="4">{esc(s["final"])}</td></tr></tbody></table></main></div></body></html>\n'
        open(os.path.join(out, s['id'] + '.html'), 'w', encoding='utf8').write(o)

        # a page per class day
        for r in rows:
            k = f'{s["id"]}-{r["i"]:02d}'
            t, c = TYPE[r['typ']]
            frag = os.path.join(src_dir, r['plan'] + '.html')
            body = open(frag, encoding='utf8').read() if os.path.exists(frag) else ''
            if body and s['src'] is None: written += 1
            body = fix_links(body).replace('href="../?lab=', 'href="../../?lab=')
            if body and s['src'] is not None:   # a rerun: the plan was written for the first run
                body = (f'<p class="sketch-note">This lesson plan was written for the old {esc(s["src"]["term"])} Monday/Wednesday/Friday plan: its dates, weekdays, sky and '
                        f'telescope targets are that plan’s. What changes for {esc(s["term"])} is in the line under the title above.</p>') + body
            toc = re.findall(r'<section id="([^"]+)">\s*<h2>(.*?)</h2>', body)
            facts = [('Reading', (f'<a href="{OPENSTAX}" target="_blank" rel="noopener">OpenStax Astronomy 2e</a> ' + readings(r['rd'])) if r['rd'] else '—'),
                     ('Book', (lambda c: f'<a href="../book/{c["id"]}.html">{esc(c["title"])}</a>' if c else '—')(BOOK.get(r['book']))),
                     ('Slides', ', '.join(esc(x) + '.key' for x in r['decks']) or '—'),
                     ('Planetarium', '<br>'.join(lab_link(l) for l in r['labs']) or '—'),
                     ('Due' if s['id'] != 's1' or s['src'] is not None else 'Was due (old plan)', ', '.join(r['due']) or '—'),
                     ('Homework', ('—' if not (r['hw'] and r['hwk']) else
                                   (f'<a href="../homework/{k}.html">Old homework page {r["hw"]}</a> (source material for the Bridges, not an assignment)' if s['id'] == 's1' else f'<a href="../homework/{k}.html">Homework {r["hw"]}</a>: after this class, due next class') if s['src'] is None else
                                   f'<a href="../homework/{r["hwk"]}.html">Homework {r["hwn"]} of the old {esc(s["src"]["term"])} plan</a>: the same work, after this class and due next class (the dates on that page are that plan’s)'))]
            nav = (f'<a href="{s["id"]}-{r["i"] - 1:02d}.html">‹ previous class</a>' if r['i'] > 1 else '<span></span>') + \
                  f'<a href="{s["id"]}.html">{esc(s["term"])} schedule</a>' + \
                  (f'<a href="{s["id"]}-{r["i"] + 1:02d}.html">next class ›</a>' if r['i'] < n else '<span></span>')
            o = page_head(f'{r["title"]} · PHYS 115 class {r["i"]}', r['note'] or s['blurb']) + band(f'<span class="crumb">›</span><a href="{s["id"]}.html">{esc(s["term"])}</a>')
            o += '<div class="wrap">'
            old = s['id'] == 's1' and s['src'] is None
            o += (f'<header class="lab"><div class="eyebrow">{esc(s["term"])} · {"old MWF plan · " if old else "a later term, meeting days not set · "}week {r["wk"]} · class {r["i"]} of {n} · '
                  f'{"was " if old else "drafted for "}{WD[r["d"].weekday()]}, {r["d"].strftime("%B")} {r["d"].day}</div>'
                  f'<h1>{esc(r["title"])}</h1>' + old_plan_note(s, coursebar.BOOK, r['i'] if old else None) + f'<p><span class="tag {c}">{t}</span>{(" " + esc(r["note"])) if r["note"] else ""}</p>'
                  '<dl class="facts">' + ''.join(f'<dt>{a}</dt><dd>{b}</dd>' for a, b in facts) + '</dl></header>')
            o += '<nav class="toc" aria-label="On this page"><b>On this page</b><ol>' + ''.join(f'<li><a href="#{i}">{tt}</a></li>' for i, tt in toc) + '</ol></nav>' if toc else '<nav class="toc"></nav>'
            o += '<main>' + (body or '<section id="plan"><h2>Lesson plan</h2><p class="sketch-note">Not written yet: the schedule information above is all there is so far.</p></section>')
            o += f'<p class="daynav">{nav}</p></main></div></body></html>\n'
            open(os.path.join(out, k + '.html'), 'w', encoding='utf8').write(o)

    # the overview
    o = page_head('PHYS 115 · Encounters with the Cosmos', 'A two-semester introductory astronomy course built around the planetarium labs.') + band()
    o += ('<div class="wrap one"><header class="lab"><div class="eyebrow">Earlham College · PHYS 115</div><h1>Encounters with the Cosmos</h1>'
          '<p class="lede">Introductory astronomy in two semesters. The first goes from the sky overhead to the size of the solar system; '
          'the second from what starlight tells us to the expanding universe. The thread through both is the cosmic distance ladder, '
          'and the activities are labs in the planetarium, where every measurement is made by looking at the sky.</p>'
          '<p>The solar-system semester runs in Spring 2027 (Tuesdays and Thursdays, 2:30 to 3:50 p.m., 28 classes: the course calendar is on the course site) '
          'and again in Fall 2027; the stars semester runs in Spring 2028. The pages below are the old Monday/Wednesday/Friday plan of Spring 2027 '
          '(source material only) and drafts for the later terms, whose meeting days are not set.</p></header><main>')
    o += '<div class="semcards">'
    for s in runs:
        nl = sum(1 for r in s['rows'] if r['typ'] == 'A'); np_ = sum(1 for r in s['rows'] if os.path.exists(os.path.join(src_dir, r['plan'] + '.html')))
        again = f' · the {esc(s["src"]["term"])} lesson plans again' if s['src'] is not None else ''
        o += (f'<a class="semcard" href="{s["id"]}.html"><span class="eyebrow">{esc(s["term"])} · {len(s["rows"])} classes</span><b>{esc(s["name"])}</b>'
              f'<span>{esc(s["blurb"])}</span><small>{nl} planetarium activities · {np_} lesson plans written{again}</small></a>')
    o += '</div>'
    o += ('<section id="how"><h2>How a week runs</h2><ul>'
          '<li><b>Spring 2027: two 80-minute classes</b> (Tuesday and Thursday), each opening with a <b>kickoff</b>: a short collaborative Moodle quiz on the reading or the last class. (The drafts below were planned as three 50-minute classes; the later terms’ meeting days are not set.)</li>'
          '<li><b>Labs are done in class</b>, with your own telescope images (requested about a week ahead through Skynet) or in the planetarium: each has a lab guide with background, diagrams and the steps in detail.</li>'
          '<li><b>Homework after every class</b>: part of it looks back at the class just finished, part gets you ready for the next one. Each has a page here with the reading, a video and a sim to try.</li>'
          '<li><b>Two tests only</b>: a midterm, and a final in exam week. No quizzes, in either semester. A group <b>project</b> ends the semester, with a presentation (in the first semester an <b>observing project</b>: your own images of one kind of object, a measurement, some history).</li>'
          '</ul><p class="sketch-note">Old draft points for the Monday/Wednesday/Friday plan (out of 1,000; superseded: Spring 2027 has 27 Bridges and 28 classes, and its points are set in the syllabus): 8 lab pages at 40, 40 homework pages at 5, 40 kickoffs at 2, the project 150, the midterm 100, the final 150.</p></section>')
    o += '</main></div></body></html>\n'
    open(os.path.join(out, 'index.html'), 'w', encoding='utf8').write(o)
    return sum(len(s['rows']) for s in runs), written
