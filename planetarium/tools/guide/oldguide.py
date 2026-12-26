"""tools/guide/oldguide.py: takes pieces of the long guides (src/<id>.html) word for word, for the stepped guides (stepped/<id>.html).

  python3 tools/guide/oldguide.py <id> [section …]      prints a guide's pieces with their numbers, to write a stepped guide from

A piece is named by its section and its place in it: "steps 2" is the second thing under the heading of <section id="steps">,
"steps 2.3" the third item of the list that is the second thing. Asides (Dig deeper) count as things of their own."""
import os, re, sys
import skynet_site
from html.parser import HTMLParser
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}

class Tree(HTMLParser):
    def __init__(self, t):
        super().__init__(convert_charrefs=False); self.lines = [0]
        for ln in t.split('\n')[:-1]: self.lines.append(self.lines[-1] + len(ln) + 1)
        self.t = t; self.root = dict(tag='', attrs={}, kids=[], start=0); self.stack = [self.root]; self.feed(t); self.close()
    def at(self): l, c = self.getpos(); return self.lines[l - 1] + c
    def handle_starttag(self, tag, attrs):
        a = self.at(); n = dict(tag=tag, attrs=dict(attrs), start=a, inner=a + len(self.get_starttag_text()), kids=[])
        if tag in VOID: n['end'] = n['close'] = n['inner']; self.stack[-1]['kids'].append(n)
        else: self.stack.append(n)
    def handle_startendtag(self, tag, attrs):
        a = self.at(); e = a + len(self.get_starttag_text()); self.stack[-1]['kids'].append(dict(tag=tag, attrs=dict(attrs), start=a, inner=e, close=e, end=e, kids=[]))
    def handle_endtag(self, tag):
        if not any(n['tag'] == tag for n in self.stack[1:]): return
        a = self.at(); e = self.t.index('>', a) + 1
        while True:
            n = self.stack.pop(); n['close'], n['end'] = (a, e) if n['tag'] == tag else (a, a); self.stack[-1]['kids'].append(n)
            if n['tag'] == tag: break

class Old:
    """One long guide: .meta, .sections {id: (heading, [things])}; get('steps', '2.3-2.5') gives the HTML."""
    def __init__(self, gid, site=None):
        self.id = gid; s = skynet_site.pick(open(os.path.join(SRC, gid + '.html'), encoding='utf8').read(), gid, site)
        self.meta = dict(re.findall(r'^(\w+):\s*(.+)$', re.search(r'<!--(.*?)-->', s, re.S)[1], re.M)); self.t = t = s[s.index('-->') + 3:]
        self.sections = {}
        for n in Tree(t).root['kids']:
            if n['tag'] != 'section': continue
            kids = n['kids']; h = kids[0] if kids and kids[0]['tag'] == 'h2' else None
            self.sections[n['attrs'].get('id')] = (t[h['inner']:h['close']] if h else '', kids[1:] if h else kids)
    def raw(self, n): return self.t[n['start']:n['end']]
    def things(self, sec, ref):
        """[(name, node, parent or None)] for 'all', '3', '2-5', '4.1-4.3', '2,4.1'."""
        if sec not in self.sections: raise KeyError(f'{self.id}: no section "{sec}"')
        kids = self.sections[sec][1]; out = []
        for r in ([f'1-{len(kids)}'] if ref == 'all' else ref.split(',')):
            a, _, b = r.strip().partition('-'); b = b or a
            if '.' in a:
                k, i = map(int, a.split('.')); j = int(b.split('.')[-1]); p = kids[k - 1]
                for m in range(i, j + 1): out.append((f'{k}.{m}', [c for c in p['kids'] if c['tag'] == 'li'][m - 1], p))
            else:
                for m in range(int(a), int(b) + 1): out.append((str(m), kids[m - 1], None))
        return out

def shape(gid, site):
    """Sections, things and list items by number: must be the same for both Skynet sites, or a stepped guide would take the wrong step."""
    return [(sid, i, k['tag'], len([c for c in k['kids'] if c['tag'] == 'li'])) for sid, (_, kids) in Old(gid, site).sections.items() for i, k in enumerate(kids, 1)]

def plain(h):
    """HTML as short readable text (for the listing, and for the fingerprints in stepped/pins.json)."""
    h = re.sub(r'<!--FIG:([\w-]+)-->', r'[FIG \1]', h); h = re.sub(r'<svg.*?</svg>', '[svg]', h, flags=re.S)
    h = re.sub(r'<span class="frac"><span>(.*?)</span><span>(.*?)</span></span>', r'(\1)/(\2)', h, flags=re.S)
    h = re.sub(r'<kbd>(.*?)</kbd>', r'[\1]', h); h = re.sub(r'<sup>(.*?)</sup>', r'^\1', h); h = re.sub(r'<sub>(.*?)</sub>', r'_\1', h)
    h = re.sub(r'<b>(.*?)</b>', r'*\1*', h, flags=re.S); h = re.sub(r'<a [^>]*href="([^"]*)"[^>]*>(.*?)</a>', r'{\2|\1}', h, flags=re.S)
    h = re.sub(r'</t[dh]>\s*<t[dh][^>]*>', ' | ', h); h = re.sub(r'</li>|</tr>', ' / ', h); h = re.sub(r'<[^>]+>', ' ', h)
    return re.sub(r'\s+', ' ', h).strip()

if __name__ == '__main__':
    o = Old(sys.argv[1]); print('#', o.id, '|', o.meta.get('title'), '\nLEDE', plain(o.meta.get('lede', '')))
    for sid, (h, kids) in o.sections.items():
        if len(sys.argv) > 2 and sid not in sys.argv[2:]: continue
        print(f'\n== {sid}: {plain(h)}')
        for i, k in enumerate(kids, 1):
            c = k['attrs'].get('class', ''); t = k['tag'] + ('.' + c.replace(' ', '.') if c else '')
            if k['tag'] in ('ol', 'ul') and c != 'toc':
                print(f'{i} {t}:')
                for j, li in enumerate([x for x in k['kids'] if x['tag'] == 'li'], 1): print(f'  .{j} {plain(o.raw(li))[:-2]}')
            elif 'dig' in c.split() or k['tag'] == 'details': print(f'{i} DIG "{k["attrs"].get("data-title", "")}" {plain(o.raw(k))}')
            else: print(f'{i} {"" if t == "p" else t + " "}{plain(o.raw(k))}')
