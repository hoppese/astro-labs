"""tools/guide/preview_steps.py: look at the stepped guides on this network before they are published.

  python3 tools/guide/preview_steps.py [PORT] [ADDRESS]      (default 8966 on 127.0.0.1)

/ is a list of every guide, marked done / partly / not yet; /astro-labs/ is this site and /astro-book/ the course site beside it,
at the same paths as on https://hoppese.github.io/, so that the links between them work."""
import html, json, os, sys
import skynet_site
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
BOOK = os.environ.get('ASTRO_BOOK_DIR') or next((p for p in (os.path.join(ROOT, '..', 'astro-book'), '/Users/hoppese/Documents/GitHub/astro-book') if os.path.isdir(p)), ROOT)
MOUNTS = {'/astro-labs/': ROOT, '/astro-book/': BOOK}; G = '/astro-labs/planetarium/guide/'
def listing():
    J = lambda *p: json.load(open(os.path.join(*p), encoding='utf8')); esc = html.escape
    labs = J(ROOT, 'planetarium', 'guide', 'labs.json'); done = {d['id']: d for d in J(HERE, 'stepped', 'status.json')}; full = sum(l['id'] in done for l in labs['labs'])
    out = f'<p><b>{full} of {len(labs["labs"])}</b> are done. Each part opens when the one before it is filled in. The instructor’s unlock is described in the private course repository.</p>'
    for g in labs['groups']:
        out += f'<h2>{esc(g)}</h2><table><tr><th>Guide<th>State<th>Parts<th>Minutes<th></tr>'
        for l in labs['labs']:
            if l['group'] != g: continue
            d = done.get(l['id']); src = (l['guide'] or '').split('.html')[0]
            state = '<b class="y">done</b>' if d else ('partly (its long page is, this section is not)' if src in done else 'not yet')
            state += ''.join(f'<br><small>{skynet_site.NAME[k]} steps to confirm: {esc(v)}</small>' for k, v in skynet_site.TO_CONFIRM.get(l['id'], {}).items())
            links = f'<a href="{G}{d["source"]}-whole.html" onclick="const w = prompt(\'The long page states results. The instructor’s words:\'); if (w) location.href = this.href + \'?preview=\' + encodeURIComponent(w); return false">old long page (instructor)</a>' if d else ''
            out += f'<tr><td><a href="{G}{d["id"] + ".html" if d else l["guide"]}">{l["title"]}</a><td>{state}<td>{d["parts"] if d else ""}<td>{d["minutes"] if d else ""}<td>{links}</tr>'
        out += '</table>'
    return ('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Stepped guides: preview</title><style>body{font:16px/1.45 system-ui,sans-serif;max-width:1000px;margin:1.5em auto;padding:0 14px;background:#fff;color:#1d232b}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:5px 7px;text-align:left}.y{color:#1d6b3a}a{color:#1f5fa8}h2{font-size:18px;margin:1.3em 0 .3em}</style>'
            '<h1>Planetarium guides, one part at a time</h1><p>A preview. Nothing here is published. The Skynet guides describe ' + skynet_site.NAME[skynet_site.SITE] + '.</p>' + out + '</html>').encode()
class H(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def translate_path(self, path):
        p = path.split('?', 1)[0].split('#', 1)[0]
        for pre, d in MOUNTS.items():
            if p.startswith(pre): self.directory = d; return super().translate_path('/' + p[len(pre):])
        return os.path.join(ROOT, '__none__')
    def do_GET(self):
        if self.path.split('?', 1)[0] == '/':
            b = listing(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b); return
        return super().do_GET()
if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8966; at = sys.argv[2] if len(sys.argv) > 2 else '127.0.0.1'
    print(f'http://{at}:{port}/', flush=True); ThreadingHTTPServer((at, port), H).serve_forever()
