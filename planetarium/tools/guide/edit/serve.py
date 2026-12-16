"""tools/guide/edit/serve.py: the astronomy pages on this Mac, with an Edit switch: lab guides, lesson plans, old homework pages.
(The book, the Bridges and the class pages moved to the course site's own repository on 2026-12-15: astro-book has its
own editor, astro-book/edit/serve.py. This server also shows that site at /astro-book/, so the top bar's links work.)

  python3 planetarium/tools/guide/edit/serve.py [PORT]     (default 8135; or double-click "Edit the astronomy pages.command")

It serves the whole astro-labs site at http://localhost:PORT/ and adds the editor to every page that has a source:
  lab guide     guide/<id>.html           from tools/guide/src/<id>.html
  lesson plan   guide/course/<id>.html    from tools/guide/course/<id>.html (a rerun's class pages, such as s1f-03, reuse
                                          the first run's plan: edit that one)
  homework      guide/homework/<id>.html  from tools/guide/homework/<id>.html
The editor is added HERE, never by the
build, so the public site carries no Edit switch. Each Save rewrites the source, rebuilds the guide, and makes ONE COMMIT
holding only that page (its source, its built page, any pictures), which is pushed: THE PAGE IS THEN LIVE on the public
site. If other unpublished commits are waiting in this repository (for instance "dev voice" work), nothing is pushed and
the editor says so. A page's History is the list of commits that changed its source (the editor shows each one with what
changed marked, and Restore saves an earlier version again as a new commit). If the source changed on disk while it was
being edited, Save combines both sets of changes, or refuses if they overlap.

editor.js and editor.css are copies of physics1-book/edit/ (the same editor serves both courses): change them there, then copy.
"""
import base64, json, os, re, shutil, subprocess, sys, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

HERE = os.path.dirname(os.path.abspath(__file__))
GUIDE_SRC = os.path.dirname(HERE)                               # planetarium/tools/guide
PL = os.path.abspath(os.path.join(GUIDE_SRC, '..', '..'))       # planetarium
REPO = os.path.dirname(PL)                                      # astro-labs
IMG = os.path.join(PL, 'guide', 'img')
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8135
MARK = 'Saved from the page editor.'
KEY = r'(homework|guide|course)/([\w-]+)'
FOLDER = {'homework': 'homework', 'guide': 'src', 'course': 'course'}
BOOKSITE = os.path.join(os.path.dirname(REPO), 'astro-book')     # the course site, shown at /astro-book/ (read only here)
# the editor's colours are named for the physics pages; these are the same roles in guide.css
CSS_VARS = ':root { --acc: var(--accent); --acc-soft: var(--accent-soft); --good: #2e7d4f; --know: var(--warn); --know-line: var(--warn-line); }\n'
INJECT = '<script>window.__EDIT = %s;</script><link rel="stylesheet" href="/_edit/editor.css"><script defer src="/_edit/editor.js"></script></body>'
last_pull = 0

def git(*a, timeout=20):
    try:
        r = subprocess.run(['git', *a], capture_output=True, text=True, cwd=REPO, timeout=timeout)
        return r.returncode == 0, r.stdout
    except subprocess.TimeoutExpired:
        return False, ''

def src_path(kind, pid): return os.path.join(GUIDE_SRC, FOLDER[kind], pid + '.html')
def built_path(kind, pid): return os.path.join(PL, 'guide', *([] if kind == 'guide' else [kind]), pid + '.html')
def rel(path): return os.path.relpath(path, REPO)

def pull(force=False):
    global last_pull
    if not force and time.time() - last_pull < 60: return
    last_pull = time.time()
    if not git('pull', '--rebase', '--autostash', '-q', timeout=12)[0]: git('rebase', '--abort')

def waiting():
    """The commits not on GitHub yet: (how many, whether every one of them was made by this editor)."""
    ok, out = git('log', '@{u}..HEAD', '--format=%H%x1f%b%x1e')
    recs = [r.strip('\n').split('\x1f', 1) for r in out.split('\x1e') if r.strip()] if ok else []     # a commit with no body counts too
    return len(recs), all(len(r) > 1 and MARK in r[1] for r in recs)

def publish():
    """Push, but only this editor's own saves: never somebody else's unfinished work."""
    n, ours = waiting()
    if not n: return True, ''
    if not ours: return False, 'Saved on this Mac, but NOT published: other unpublished work is waiting in the astronomy repository. Tell Claude, who will sort it out.'
    if git('push', '-q', timeout=25)[0]: return True, ''
    pull(force=True)
    if git('push', '-q', timeout=25)[0]: return True, ''
    return False, 'Saved on this Mac, but it could not be uploaded (no internet?). It will go up with your next save.'

def versions(kind, pid):
    ok, out = git('log', '--format=%H%x1f%ct%x1f%an%x1f%s%x1f%b%x1e', '--', rel(src_path(kind, pid)))
    not_up = set(git('rev-list', '@{u}..HEAD')[1].split())
    vs = []
    for rec in out.split('\x1e'):
        f = rec.strip('\n').split('\x1f')
        if len(f) < 5: continue
        who = 'You' if MARK in f[4] else 'Claude' if 'Claude' in f[4] else f[2]
        vs.append({'id': f[0][:12], 'when': int(f[1]), 'who': who, 'what': f[3], 'uploaded': f[0] not in not_up})
    return vs

def at(kind, pid, rev):
    ok, out = git('show', f'{rev}:{rel(src_path(kind, pid))}')
    return out if ok else ''

def merge(mine, base, theirs):
    """The page changed on disk while it was being edited (Claude, another window): combine both sets of changes, line by
    line, as git does. Returns (the combined page, whether it combined cleanly)."""
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        ps = []
        for n, t in (('yours', mine), ('before', base), ('theirs', theirs)):
            ps.append(os.path.join(d, n)); open(ps[-1], 'w', encoding='utf8', newline='').write(t)
        r = subprocess.run(['git', 'merge-file', '-p', *ps], capture_output=True, text=True)
        return r.stdout, r.returncode == 0

CONFLICT = ('Not saved: while you were editing, this page was also changed somewhere else (by Claude, or in another window), '
            'in the same places you changed. Your edits are still here on the screen. Tell Claude, who can combine the two.')

def build():
    r = subprocess.run([sys.executable, os.path.join(GUIDE_SRC, 'build.py')], capture_output=True, text=True, cwd=PL)
    return r.stdout + r.stderr

def config(kind, pid, page):
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', page, re.S)
    name = re.sub(r'<[^>]+>', '', h1.group(1)).strip() if h1 else pid
    figs = ['/planetarium/tools/guide/', '/planetarium/tools/guide/book/figs/']    # drawn figures (<!--FIG:name-->), shown in their rows while editing
    if kind in ('guide', 'course'):
        # lab guides and lesson plans: no MathJax (their equations are stacked-fraction blocks, kept whole); no videos,
        # key boxes or uploaded pictures in their builds. A guide's title and lede are edited in its header.
        m = re.match(r'(s\d)-(\d+)$', pid)
        label = 'Lab guide: ' + name if kind == 'guide' else f'Lesson plan, semester {m.group(1)[1]} class {int(m.group(2))}: {name}' if m else 'Lesson plan: ' + name
        return {'key': f'{kind}/{pid}', 'label': label, 'end': 'p.daynav' if kind == 'course' else None, 'q': None, 'keyClass': 'knowlist',
                'math': False, 'supsub': True, 'calc': False, 'figs': figs, 'meta': kind == 'guide',
                'dig': 'aside' if kind == 'guide' else None, 'skip': ['vid', 'key', 'fig'] + ([] if kind == 'guide' else ['deeper'])}
    if kind == 'homework': label = name + (', second semester' if pid.startswith('s2') else '')
    else: label = 'Book: ' + name
    return {'key': f'{kind}/{pid}', 'label': label, 'end': 'p.daynav', 'q': {'cls': 'hw-q', 'before': 'header.lab .hw-go'} if kind == 'homework' else None,
            'keyClass': 'knowlist', 'math': True, 'supsub': True, 'calc': False, 'figs': figs, 'dig': 'aside'}          # Dig deeper: <aside class="dig" data-title> (homework, book: BOOK.md)

class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=REPO, **k)
    def translate_path(self, path):
        # /astro-book/... is the course site beside this repository; /astro-labs/... is this repository (as on GitHub Pages)
        q = path.split('?', 1)[0].split('#', 1)[0]
        if q.startswith('/astro-book/'): self.directory = BOOKSITE; path = path[len('/astro-book'):]
        elif q.startswith('/astro-labs/'): path = path[len('/astro-labs'):]
        return super().translate_path(path)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()

    def send(self, body, ctype='application/json', code=200):
        if not isinstance(body, bytes): body = (json.dumps(body) if ctype == 'application/json' else body).encode('utf8')
        self.send_response(code); self.send_header('Content-Type', ctype + '; charset=utf-8'); self.send_header('Content-Length', str(len(body)))
        self.end_headers(); self.wfile.write(body)

    def local(self):
        host = (self.headers.get('Host') or '').split(':')[0]
        origin = self.headers.get('Origin')
        return host in ('localhost', '127.0.0.1') and (origin is None or re.match(r'^http://(localhost|127\.0\.0\.1):%d$' % PORT, origin))

    def do_GET(self):
        p = self.path.split('?')[0]
        if not self.local(): return self.send({'error': 'local only'}, code=403)
        if p == '/_edit/editor.js': return self.send(open(os.path.join(HERE, 'editor.js'), 'rb').read(), 'text/javascript')
        if p == '/_edit/editor.css': return self.send(CSS_VARS + open(os.path.join(HERE, 'editor.css'), encoding='utf8').read(), 'text/css')
        m = re.match(r'^/_edit/(source|history)/%s$' % KEY, p)
        if m:
            what, kind, pid = m.groups(); f = src_path(kind, pid)
            if what == 'source':
                before = open(f, encoding='utf8').read() if os.path.exists(f) else None
                pull()
                if os.path.exists(f) and open(f, encoding='utf8').read() != before: build()
            if not os.path.exists(f): return self.send({'error': 'This page has not been written yet.'})
            return self.send({'source': open(f, encoding='utf8').read()} if what == 'source' else {'versions': versions(kind, pid)})
        m = re.match(r'^/_edit/version/%s/([0-9a-f]{7,40})$' % KEY, p)
        if m:
            kind, pid, rev = m.groups(); src = at(kind, pid, rev)
            return self.send({'source': src, 'before': at(kind, pid, rev + '^')} if src else {'error': 'That version could not be read.'})
        m = re.match(r'^/planetarium/guide/(?:(homework|course)/)?([\w-]+)\.html$', p)
        kp = (m.group(1) or 'guide', m.group(2)) if m else None
        if kp and os.path.exists(src_path(*kp)) and os.path.isfile(os.path.join(REPO, p.lstrip('/'))):
            page = open(os.path.join(REPO, p.lstrip('/')), encoding='utf8').read()
            return self.send(page.replace('</body>', INJECT % json.dumps(config(*kp, page))), 'text/html')
        if p == '/': self.path = '/planetarium/guide/index.html'
        return super().do_GET()

    def do_POST(self):
        if not self.local() or self.headers.get('X-Homework-Edit') != '1': return self.send({'error': 'local only'}, code=403)
        data = json.loads(self.rfile.read(int(self.headers.get('Content-Length') or 0)).decode('utf8'))
        m = re.match(r'^/_edit/(save|upload)/%s$' % KEY, self.path)
        if not m: return self.send({'error': 'unknown'}, code=404)
        what, kind, pid = m.groups()
        if what == 'save':
            f = src_path(kind, pid); src = data['source']
            if not os.path.exists(f) or '<section' not in src: return self.send({'error': 'Nothing saved: the page came through empty.'}, code=400)
            pull()
            disk, base, merged = open(f, encoding='utf8').read(), data.get('base'), None
            if base is not None and disk != base and src != disk:      # changed underneath: keep both, or refuse if they overlap
                merged, clean = merge(src, base, disk)
                if not clean or '<section' not in merged: return self.send({'error': CONFLICT, 'conflict': True}, code=409)
                src = merged
            reruns = lambda: set(l[3:] for l in git('status', '--porcelain', '--', rel(os.path.join(PL, 'guide', 'course')))[1].splitlines()
                                 if kind == 'course' and re.search(r'/%s[a-z]+-\d+\.html$' % pid.split('-')[0], l))
            clean = reruns()
            open(f, 'w', encoding='utf8').write(src)
            out = build()
            warns = [l.strip() for l in out.splitlines() if (f' {pid}:' in l and ('sentences in a row' in l or 'warning' in l.lower())) or 'Traceback' in l or 'Error' in l]
            # one save = one commit holding ONLY this page: its source, its built page, pictures, the list of videos wanted
            # a lesson plan is also shown on the class pages of a rerun of its semester (s1f-05 shows s1-05's plan): those
            # pages, if this save changed them (and nothing else had), go in the same commit
            paths = [rel(f), rel(built_path(kind, pid)), rel(os.path.join(GUIDE_SRC, 'videos-wanted.txt'))] + ([rel(IMG)] if os.path.isdir(IMG) else []) + sorted(reruns() - clean)
            git('add', '--', *[x for x in paths if os.path.exists(os.path.join(REPO, x))])
            # nothing new in the source (and no new picture): no commit, even if the rebuild changed the built page
            if git('diff', '--cached', '--quiet', '--', rel(f), *([rel(IMG)] if os.path.isdir(IMG) else []))[0]: git('reset', '-q', '--', *[x for x in paths if os.path.exists(os.path.join(REPO, x))])
            changed = not git('diff', '--cached', '--quiet')[0]
            if changed:
                msg = re.sub(r'\s+', ' ', data.get('summary') or '').strip()[:200] or f'{pid}: edited'
                if not git('commit', '-q', '-m', msg, '-m', MARK)[0]:
                    return self.send({'error': 'The page was written but could not be recorded in the history. Tell Claude.'})
            up, note = publish()
            return self.send({'ok': True, 'changed': changed, 'uploaded': up, 'note': note, 'warnings': warns, **({'merged': merged} if merged else {})})
        if kind in ('guide', 'course'): return self.send({'error': 'Pictures cannot be added to this page here yet.'}, code=400)
        name = re.sub(r'[^a-z0-9]+', '-', os.path.splitext(data.get('name') or 'figure')[0].lower()).strip('-')[:40] or 'figure'
        ext = {'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/webp': 'webp'}.get(data.get('type'))
        if not ext: return self.send({'error': 'That file is not a picture (use PNG, JPEG, GIF, SVG or WebP).'}, code=400)
        os.makedirs(IMG, exist_ok=True)
        fn, i = f'{pid}-{name}.{ext}', 1
        while os.path.exists(os.path.join(IMG, fn)): i += 1; fn = f'{pid}-{name}-{i}.{ext}'
        open(os.path.join(IMG, fn), 'wb').write(base64.b64decode(data['data']))
        if ext in ('png', 'jpg'):
            dims = [int(x) for x in re.findall(r'pixel(?:Width|Height): (\d+)', subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', os.path.join(IMG, fn)], capture_output=True, text=True).stdout)]
            if dims and max(dims) > 1800: subprocess.run(['sips', '-Z', '1800', os.path.join(IMG, fn)], capture_output=True)
        return self.send({'ok': True, 'src': '../img/' + fn})          # homework/ and book/ sit one folder below guide/

if __name__ == '__main__':
    pull(force=True)
    print(build().strip().splitlines()[-1])
    print(f'\nAstronomy pages, with the Edit switch: http://localhost:{PORT}/\n(Leave this window open while you edit. Close it to stop.)')
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
