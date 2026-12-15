"""tools/guide/bridge_build.py: the PHYS 115 Bridges, guide/bridge/ (called by build.py after homework_build).

  guide/bridge/s1-NN.html   Bridge NN: after class NN of the Tuesday/Thursday schedule (course_data.TUTH), due at the start
                            of class NN+1 (2:30 p.m.). The same model as the Physics 1 Bridges (physics1-book/build.py,
                            Seth 2026-12-14/15): a header with After / Before / Due and the big question; two zones,
                            "Look back: Practice" (the class just held) and "Look ahead: Prepare" (the next class), with
                            the ovals "↑ Previous class" and "Next class ↓" between them; then "Memorize me".
  guide/bridge/index.html   every Bridge of the term.
Pilot (2026-12-15): Bridges 1 to 3 are written; the rest are outlines from the schedule. The old MWF homework pages
(homework_build.py, guide/homework/) are left as they are.

Source: tools/guide/bridge/s1-NN.html, sections back, ahead, memorize (each opening with an <h2>; "Practice: topic",
"Prep: topic", "Memorize me"). House style (Seth): concise, never more than 2 sentences in a row before a list, a figure, a
sim or an equation (the build warns); extras in Dig deeper. Tags:
  <!--QUESTION:…-->            the big question, shown at the top
  <!--SIM:folder?query-->       an astro-labs sim (the folder at the site root). It loads by itself as the reader scrolls
                                to it, and its frame takes the sim's own height (same site), so nothing is cut off. The sims
                                carry their own name, so the frame has no title bar. An <ol class="steps"> right after it
                                sits beside it on a wide screen ("Try this"), under it otherwise.
  <!--VIDEO:youtube-id|title-->  a video, loaded on request; 'todo' shows a marked "Video to come" space
  <!--OPENSTAX:2.1-->           a link (only a link) to that OpenStax Astronomy 2e section, set like Dig deeper
  <!--BOOK:id-->                a link to that chapter of the course's own book (book_data.CHAPTERS), set the same way
  <!--WRITTEN:NN-->             the week's written homework (bridge/written/s1-NN.html), at the end of Look back
                                NOT USED in astronomy (Seth, 2026-12-15): no weekly paper to grade; Bridges are the planetarium,
                                sims and auto-graded questions only, and the tests are the paper work. Kept in case that changes.
  <aside class="dig" data-title="…">…</aside>   Dig deeper, as in the lab guides (build.py dig_layout): in the right
                                margin on a wide screen, an ordinary fold on a phone.
The look: guide.css (the astronomy pages' colors, fonts and dark theme) plus bridge/bridge.css (the Bridge layout).
"""
import hashlib, html, json, os, re, shutil
import tags
from course_data import TUTH, SEMESTERS
from book_data import CHAPTERS, SIMS

esc = html.escape
WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
ZONE = {'back': 'Look back: Practice', 'ahead': 'Look ahead: Prepare', 'memorize': 'Memorize me'}
BOOK_OF_DAY = {c_day: c for c in CHAPTERS if c['sem'] == 's1' for c_day in c['days']}   # MWF class number -> chapter
SIMS_SITE = 'https://hoppese.github.io/Intro-physics-sims/'

# Weekly Sprint. The board (board.sethhopper.com) runs a separate sprint for each course; the banner asks for the
# astronomy one (?course=astro), so it shows whenever astronomy has a sprint this week (or last week's can be practiced),
# whatever Physics 1 is doing. Play links to the drill when its address is known here; ?course=astro on it tells the
# drill which course's sprint to join (scaling is in both courses). ?board=http://localhost:PORT asks a local board on
# a local preview.
BOARD = 'https://board.sethhopper.com'
SPRINT_COURSE = 'astro'
ASTRO_SPRINTS = {d: SIMS_SITE + 'drills/' + d + '/?course=' + SPRINT_COURSE
                 for d in ('scaling', 'graphs', 'moonphases', 'skymotion', 'astroformulas')}

def day(d): return f'{WD[d.weekday()]}, {d.strftime("%B")} {d.day}'
def short(d): return f'{WD[d.weekday()][:3]} {d.strftime("%b")} {d.day}'
def title_of(blocks): return '; '.join(b[1] for b in blocks if b[0] != 'flex')

def sim(sid, q=''):
    u = f'../../../{sid}/{q}'
    name = esc(SIMS.get(sid, sid))
    return (f'<figure class="card simf" data-src="{esc(u)}" data-title="{name}" style="--h:{FIT.get(sid + q, FIT.get(sid, 760))}px">'
            f'<div class="slot"><button type="button" class="load">Load {name}</button></div></figure>')

# a sim's height in px at a frame about 900 px wide, for the first paint only: the page then measures the sim itself
FIT = {'celestial-sphere': 700, 'moon-phases': 760}

def video(vid, title):
    u = f'https://www.youtube-nocookie.com/embed/{vid}'
    return (f'<figure class="card vidf" data-src="{esc(u)}" data-title="{esc(title)}"><div class="card-head"><b>▶ {esc(title)}</b><span class="sp"></span>'
            f'<a href="https://www.youtube.com/watch?v={esc(vid)}" target="_blank" rel="noopener">YouTube ↗</a></div>'
            '<div class="slot"><button type="button" class="load">Play the video here</button></div></figure>')

def video_todo(title):
    return (f'<figure class="card vidf vid-todo"><div class="card-head"><b>▶ {esc(title)}</b></div>'
            '<div class="slot"><span>Video to come</span></div></figure>')

def openstax(here, sec):
    u, t = tags.os_url(here, sec)
    return (f'<a class="txt" href="{esc(u)}" target="_blank" rel="noopener"><span class="dig-k">Textbook</span> '
            f'<span class="dig-t">OpenStax §{esc(sec)}{(" " + esc(t)) if t else ""}</span></a>')

def book(cid):
    c = next((c for c in CHAPTERS if c['id'] == cid), None)
    if not c: raise SystemExit(f'bridge: <!--BOOK:{cid}-->: no such chapter in book_data.py')
    return (f'<a class="txt" href="../book/{cid}.html"><span class="dig-k">The book</span> <span class="dig-t">{esc(c["title"])}</span></a>')

HOWTO = ('<aside class="dig" data-title="How to write these up"><p>For every problem: a sketch where it helps (with directions marked), '
         'the idea or equation you start from, the numbers with their units, and one line at the end saying why your answer is reasonable.</p></aside>')

def written_set(here, k, nn):
    """<!--WRITTEN:NN--> -> the week's written homework (bridge/written/s1-NN.html): the whole set on every Bridge of the
    week, as cards, one column for each class day; a click opens that problem under the cards. On Bridge k the column for
    a class not yet held is grayed, but its cards still open. Without the page's script every problem shows in full.
    Problems only: no solutions on this public site. (physics1-book build.py, written_set; Seth 2026-12-15.)"""
    f = os.path.join(here, 'bridge', 'written', f's1-{nn}.html')
    if not os.path.exists(f): raise SystemExit(f'bridge {k}: <!--WRITTEN:{nn}-->: no file {f}')
    t = re.sub(r'^\s*<!--.*?-->', '', open(f, encoding='utf8').read(), flags=re.S).strip()
    m = re.match(r'<div class="written" data-set="(\d+)" data-due="([^"]*)" data-points="(\d*)">', t)
    cols, views, later = '', '', []
    for b, dname, rest in re.findall(r'<div class="wpart" data-bridge="(\d+)" data-day="(\w+)">(.*?)(?=<div class="wpart"|</div>\s*</div>\s*$)', t, re.S):
        late = int(b) > k
        if late: later.append(dname)
        cols += f'<div class="wcol{" later" if late else ""}"><p class="wcol-h"><b>After {dname}’s class</b>{" <span>not yet</span>" if late else ""}</p>'
        for body in re.findall(r'<article class="wprob">(.*?)</article>', rest, re.S):
            h = re.search(r'<h4>Problem (\d+)\.\s*(.*?)\s*(?:<span>(.*?)</span>)?</h4>', body, re.S)
            n, title, pp = h.group(1), h.group(2), h.group(3) or ''
            cols += (f'<button type="button" class="wcard" data-p="{n}" aria-expanded="false" aria-controls="wp-{n}"><small>Problem {n}</small>'
                     f'<b>{title}</b>{f"<span>{pp}</span>" if pp else ""}</button>')
            note = f'<p class="wnote">This one is for after {dname}’s class. You can start it now if you like.</p>' if late else ''
            views += f'<article class="wprob" id="wp-{n}">{body.strip()}{note}</article>'
        cols += '</div>'
    note = (' The grayed problems are for after ' + ' and '.join(f'{x}’s' for x in later) + ' class.' if later else ' Every problem is open now.')
    pts = f': {m.group(3)} points for the whole set' if m.group(3) else ''
    return (f'<div class="written"><h3 id="written">Written homework {m.group(1)}</h3><p class="moodle-note">Due <b>{esc(m.group(2))}</b>, on paper or as a PDF{pts}. '
            f'Choose a problem to read it.{note}</p>{HOWTO}<div class="wgrid">{cols}</div><div class="wview">{views}</div></div>')

def lint(k, body):
    """Seth's rule: never more than 2 sentences in a row before a list, a figure, a sim or an equation (4 inside Dig
    deeper); every page ends with Memorize me."""
    out = []
    def check(text, most, where):
        for m in re.finditer(r'<p(?: class="[^"]*")?>(.*?)</p>', text, re.S):
            for run in re.split(r'\\\(.*?\\\)|\\\[.*?\\\]', m.group(1), flags=re.S):
                n = len(re.findall(r'[.?!](?:\s|$)', re.sub(r'<[^>]+>', '', run)))
                if n > most: out.append(f'  bridge {k}: {n} sentences in a row{where}: "{re.sub("<[^>]+>", "", run).strip()[:70]}…"')
    dig = re.compile(r'<aside class="dig"[^>]*>(.*?)</aside>', re.S)
    check(dig.sub('', body), 2, '')
    for d in dig.finditer(body): check(d.group(1), 4, ' (in Dig deeper)')
    if 'id="memorize"' not in body: out.append(f'  bridge {k}: no Memorize me section')
    if re.search(r'\bover\b', re.sub(r'<[^>]+>', ' ', body)): out.append(f'  bridge {k}: "over" (say "divided by" for a ratio): check each use')
    if '÷' in body: out.append(f'  bridge {k}: a ÷ sign (write a stacked fraction)')
    return out

PREFIX = re.compile(r'^\s*(Look back|Look ahead)?\s*:?\s*(Practice|Prepare|Prep|Memorize me)\s*:?\s*', re.I)
def topic(t):
    t = PREFIX.sub('', t).strip()
    return t[:1].upper() + t[1:]

def zones(body, labels):
    """Each zone opens with its name, large, and which class it is about; under it the section's heading is the topic only."""
    def one(m):
        z, t = m.group(2), topic(m.group(3))
        return (m.group(1) + f'<p class="zone-k"><b>{ZONE[z]}</b> <span>{esc(labels[z])}</span></p>'
                + (f'<h2>{t}</h2>' if t else f'<h2 class="vh">{ZONE[z]}</h2>'))
    return re.sub(r'(<section id="(back|ahead|memorize)">)\s*<h2>(.*?)</h2>', one, body, flags=re.S)

def toc_html(toc):
    rows = ''
    for a, t in toc:
        z = ZONE.get(a)
        rows += (f'<a class="toc-z z-{a}" href="#{a}"><b>{z}</b><span>{topic(t) or "Know these by heart"}</span></a>' if z else f'<a href="#{a}">{t}</a>')
    return f'<nav class="btoc" aria-label="On this page"><b class="btoc-h">On this page</b>{rows}</nav>'

JS = r'''<script>
// Written homework: the problems are cards; a click opens that problem under the cards, another click closes it.
document.querySelectorAll('.written').forEach((w) => {
  w.classList.add('js');
  w.addEventListener('click', (e) => {
    const c = e.target.closest('.wcard'); if (!c) return;
    const was = c.getAttribute('aria-expanded') === 'true';
    w.querySelectorAll('.wcard').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    w.querySelectorAll('.wprob').forEach((x) => x.classList.remove('open'));
    if (was) return;
    c.setAttribute('aria-expanded', 'true');
    const a = w.querySelector('#wp-' + c.dataset.p); a.classList.add('open');
    if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([a]).catch(() => {});
    const r = a.getBoundingClientRect(); if (r.top > innerHeight * 0.7) a.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button.load'); if (!b) return;
  const f = b.closest('figure.card'), ifr = document.createElement('iframe');
  ifr.src = f.dataset.src; ifr.title = f.dataset.title || ''; ifr.allowFullscreen = true;
  if (f.classList.contains('simf')) ifr.addEventListener('load', () => fit(f, ifr));
  f.querySelector('.slot').replaceChildren(ifr);
});
// A sim's frame takes the height of the sim's own card (same site only), so nothing is cut off and no empty band is left;
// the sims rearrange and get taller when narrow, so it is measured again whenever the sim changes size.
function fit(fig, ifr) {
  const measure = () => {
    let d; try { d = ifr.contentDocument; } catch (e) { return; } if (!d || !d.body) return;
    const W = ifr.clientWidth;
    const cards = [...d.body.querySelectorAll('div')].filter((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 10 && e.getBoundingClientRect().width > W * 0.6);
    const r = (cards.length ? cards.map((e) => e.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0] : d.body.getBoundingClientRect());
    fig.style.setProperty('--h', Math.ceil(r.bottom + Math.max(r.top, 0)) + 'px');
  };
  measure(); setTimeout(measure, 800);
  try { new ResizeObserver(measure).observe(ifr.contentDocument.body); } catch (e) {}
}
// a sim loads by itself a little before it scrolls into view, one at a time as the reader gets there
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const b = e.target.querySelector('button.load'); if (b) b.click();
  }), { rootMargin: '500px 0px' });
  document.querySelectorAll('figure.card.simf').forEach((f) => io.observe(f));
}
</script>'''

SPRINT_JS = r'''<script>
(function () {
  var B = %s, PLAY = %s, COURSE = %s;
  try { var q = new URLSearchParams(location.search).get('board');
    if (q && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(q)) B = q; } catch (e) {}
  var banner = document.getElementById('sprint-banner'); if (!banner) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function closes(iso) {
    var d = new Date(iso), f = function (o) { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'America/New_York' }, o)).format(d); };
    var h = +f({ hour: 'numeric', hour12: false }) %% 24, m = +f({ minute: 'numeric' });
    return f({ weekday: 'long' }) + ' ' + (h %% 12 || 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + (h < 12 ? ' a.m.' : ' p.m.');
  }
  var ctl = window.AbortController ? new AbortController() : null;
  setTimeout(function () { if (ctl) ctl.abort(); }, 4000);
  fetch(B + '/api/now?course=' + encodeURIComponent(COURSE), ctl ? { signal: ctl.signal } : {}).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.event || !(d.open || d.practice) || !d.event.title) return;
    if (d.event.course !== COURSE) return;   // (a board from before courses sends no course: its sprint is Physics 1's)
    var e = d.event, open = !!d.open, when = open && e.closes ? 'closes ' + closes(e.closes) : '', play = PLAY[e.drill];
    banner.innerHTML = '<span>This week’s Weekly Sprint: <b>' + esc(e.title) + '</b>' + (open ? (when ? ' · ' + when : '') : ' closed. Practice it any time') + (open && when ? '' : '.') + '</span>' +
      (play ? ' <a href="' + esc(play) + '" target="_blank" rel="noopener">Play</a>' : '');
    banner.hidden = false;
  }).catch(function () {});
})();
</script>''' % (json.dumps(BOARD), json.dumps(ASTRO_SPRINTS), json.dumps(SPRINT_COURSE))

def build(here, out_root, head, dig_layout, moodle=None):
    src_dir, out = os.path.join(here, 'bridge'), os.path.join(out_root, 'bridge')
    os.makedirs(out, exist_ok=True)
    moodle = moodle or {}
    shutil.copy(os.path.join(src_dir, 'bridge.css'), os.path.join(out, 'bridge.css'))
    CV = hashlib.md5(open(os.path.join(out, 'bridge.css'), 'rb').read()).hexdigest()[:8]
    def page_head(t, d):
        return (head(t, d).replace('href="guide.css', 'href="../guide.css')
                .replace('</head>', f'<link rel="stylesheet" href="bridge.css?v={CV}">' + tags.MATHJAX + '</head>').replace('<body>', '<body class="bridge">'))
    band = ('<div class="band"><div class="in"><a href="../../">Planetarium</a><span class="crumb">›</span><a href="../course/index.html">PHYS 115</a>'
            '<span class="crumb">›</span><a href="index.html">Bridges</a><span class="sp"></span><a href="../book/index.html">Book</a></div></div>')
    C, D = TUTH['classes'], TUTH['dates']
    n_br, written, warns, wanted = len(C) - 1, 0, [], []
    old = SEMESTERS[0]['days']
    for i in range(n_br):
        k = i + 1
        (blk, srcs), (nblk, nsrcs), d, nd = C[i], C[i + 1], D[i], D[i + 1]
        src = os.path.join(src_dir, f's1-{k:02d}.html')
        question = ''
        if os.path.exists(src):
            body = open(src, encoding='utf8').read(); written += 1
            qm = re.search(r'<!--QUESTION:(.*?)-->', body, re.S); question = qm.group(1).strip() if qm else ''
            body = re.sub(r'<!--QUESTION:.*?-->', '', body, flags=re.S)
            if body.lstrip().startswith('<!--') and not re.match(r'\s*<!--\s*(SIM|VIDEO|OPENSTAX|BOOK|WRITTEN)', body): body = body[body.index('-->') + 3:]
            warns.extend(lint(k, body))
            body = re.sub(r'<!--WRITTEN:(\d\d)-->', lambda m: written_set(here, k, m.group(1)), body)
            body = re.sub(r'<!--SIM:([\w-]+)(\?[^>]*?)?-->', lambda m: sim(m.group(1), m.group(2) or ''), body)
            body = re.sub(r'(<figure class="card simf".*?</figure>)\s*(<ol class="steps">.*?</ol>)',
                          lambda m: '<div class="sim-pair">' + m.group(1) + '<div class="sim-steps"><b class="dig-k">Try this</b>' + m.group(2).replace('<ol class="steps">', '<ol>', 1) + '</div></div>', body, flags=re.S)
            body = re.sub(r'<!--OPENSTAX:([\d.]+)-->', lambda m: openstax(here, m.group(1)), body)
            body = re.sub(r'<!--BOOK:([\w-]+)-->', lambda m: book(m.group(1)), body)
            for vid, vt in re.findall(r'<!--VIDEO:([\w-]+)\|([^>]*?)-->', body):
                if vid == 'todo': wanted.append(f'Bridge {k}: {vt}')
            body = re.sub(r'<!--VIDEO:([\w-]+)\|([^>]*?)-->', lambda m: video_todo(m.group(2)) if m.group(1) == 'todo' else video(m.group(1), m.group(2)), body)
            if 'class="dig"' in body: body = dig_layout(body, f'bridge {k}')
            toc = re.findall(r'<section id="([^"]+)">\s*<h2>(.*?)</h2>', body)
            body = zones(body, {'back': f'what we did in class {k}, {day(d)}', 'ahead': f'for class {k + 1}, {day(nd)}', 'memorize': 'know these by heart'})
        else:
            # an outline from the schedule until the Bridge is written: what class k+1 is, and where to read ahead
            chs = []
            for s in nsrcs:
                c = BOOK_OF_DAY.get(s) if isinstance(s, int) else None
                if c and c not in chs: chs.append(c)
            rd = []
            for s in nsrcs:
                if isinstance(s, int):
                    for r in old[s - 1][2]:
                        if r[0].isdigit() and r not in rd: rd.append(r)
            body = ('<section id="outline"><h2>Not written yet</h2><p class="muted">Until this Bridge is written, here is what the schedule says about the next class.</p><ul>'
                    + ''.join(f'<li>Next class: <b>{esc(b[1])}</b>{(" (" + esc(b[2]) + ")") if b[2] else ""}</li>' for b in nblk if b[0] != 'flex')
                    + ''.join(f'<li>The book: <a href="../book/{c["id"]}.html">{esc(c["title"])}</a></li>' for c in chs)
                    + (('<li>OpenStax <i>Astronomy 2e</i>: ' + ', '.join(f'<a href="{esc(tags.os_url(here, r.split("-")[0])[0])}" target="_blank" rel="noopener">§{esc(r)}</a>' for r in rd) + '</li>') if rd else '')
                    + '</ul></section>')
            toc = []
        cm = moodle.get(f's1-bridge{k:02d}')
        go = f'<a class="hw-go" href="{esc(cm)}" target="_blank" rel="noopener">Open the Bridge {k} quiz on Moodle ↗</a>' if cm else ''
        prev_ = f'<a href="s1-{k - 1:02d}.html">‹ Bridge {k - 1}</a>' if k > 1 else '<span></span>'
        next_ = f'<a href="s1-{k + 1:02d}.html">Bridge {k + 1} ›</a>' if k < n_br else '<span></span>'
        o = page_head(f'Bridge {k} · PHYS 115', f'After {title_of(blk)}, before {title_of(nblk)}.') + band
        o += ('<header class="btop"><div class="in"><div class="eyebrow">PHYS 115 · ' + esc(TUTH['term']) + '</div>'
              f'<h1>Bridge {k}</h1><dl class="facts"><dt>After</dt><dd>{esc(title_of(blk))} ({day(d)})</dd>'
              f'<dt>Before</dt><dd>{esc(title_of(nblk))}</dd><dt>Due</dt><dd><b>{day(nd)}, at the start of class ({TUTH["time"]})</b></dd></dl>'
              + (f'<p class="bigq"><b>The question</b> {question}</p>' if question else '') + f'{go}</div></header>')
        o += '<main class="in"><p class="sprint-banner" id="sprint-banner" hidden></p>' + (toc_html(toc) if toc else '')
        o += body + f'<p class="bnav">{prev_}<a href="index.html">All Bridges</a>{next_}</p></main>{JS}{SPRINT_JS}</body></html>\n'
        open(os.path.join(out, f's1-{k:02d}.html'), 'w', encoding='utf8').write(o)
    # the list of Bridges
    o = page_head('Bridges · PHYS 115', 'PHYS 115 Bridges, one between each pair of classes.') + band
    o += ('<header class="btop"><div class="in"><div class="eyebrow">PHYS 115 · ' + esc(TUTH['term']) + '</div><h1>Bridges</h1>'
          '<p class="muted">One Bridge between each pair of classes, due at the start of the next one (Tuesdays and Thursdays, 2:30 p.m.).</p></div></header><main class="in"><ol class="blist">')
    for i in range(n_br):
        k = i + 1; ok = os.path.exists(os.path.join(src_dir, f's1-{k:02d}.html'))
        o += (f'<li><a href="s1-{k:02d}.html"><b>Bridge {k}</b> <span>after {esc(title_of(C[i][0]))}</span> '
              f'<small>due {short(D[i + 1])}{"" if ok else " · outline"}</small></a></li>')
    o += '</ol></main></body></html>\n'
    open(os.path.join(out, 'index.html'), 'w', encoding='utf8').write(o)
    if wanted: print('  bridge videos wanted:\n    ' + '\n    '.join(wanted))
    if warns: print('  BRIDGE STYLE:\n' + '\n'.join(warns))
    return n_br, written
