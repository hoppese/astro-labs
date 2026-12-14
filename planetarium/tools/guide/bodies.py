"""tools/guide/bodies.py: the figure kit for the static figures (the *_figs.py scripts). The twin of guide/bodies.js, which
draws the same things for the interactive figures: same names, same options, the same SVG (the outlines of the continents
and the maria are read from the DATA block of bodies.js, so they live in one place). The rules: tools/guide/FIGURES.md.

    import bodies as B
    k = B.Kit('mo1')                         # the prefix must be unique on the page (use the figure's name)
    s = [k.sun(100, 200, 30), k.earth(400, 200, 20, lat=90, sun=180), k.label(400, 240, 'Earth', anchor='middle')]
    open('mo_x.svg.html', 'w').write(k.svg(760, 400, 'Title', 'Description', ''.join(s)))

Angles are degrees, math convention on the screen (0 = right, 90 = up). Option names are the JavaScript ones (camelCase
where there are two words), passed as keyword arguments.
"""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
_JS = os.path.join(HERE, '..', '..', 'guide', 'bodies.js')
_src = open(_JS, encoding='utf8').read()
DATA = json.loads(re.search(r'/\*KIT-DATA-BEGIN\*/\s*const DATA = (.*?);\s*/\*KIT-DATA-END\*/', _src, re.S).group(1))
D2R = math.pi / 180
TAU = 2 * math.pi


def f(x):
    """One decimal, half up, no trailing '.0' (the same digits as bodies.js's f())."""
    n = math.floor(x * 10 + 0.5); a = abs(n)
    return ('-' if n < 0 else '') + str(a // 10) + ('.' + str(a % 10) if a % 10 else '')


def f2(x):
    """Two decimals, half up, trailing zeros dropped."""
    n = math.floor(x * 100 + 0.5); a = abs(n); d = a % 100
    return ('-' if n < 0 else '') + str(a // 100) + ('.' + str(d).rjust(2, '0').rstrip('0') if d else '')


def js(x):
    """A number as JavaScript prints it (1 not 1.0)."""
    if isinstance(x, str): return x
    return str(int(x)) if float(x).is_integer() else repr(float(x))


def num(x, d=0):
    """Numbers in labels: thousands with commas, a real minus sign, d decimals."""
    s = f'{abs(x):,.{d}f}'
    return ('−' if x < 0 and float(s.replace(',', '')) != 0 else '') + s


def esc(t):
    return re.sub(r'&(?!#?\w+;)', '&amp;', str(t)).replace('<', '&lt;')


def paint(prop, role):
    p = DATA['palette'].get(role)
    if not p: return f'{prop}="{role}"'
    return f'{prop}="{p[1]}" style="{prop}:var({p[0]},{p[1]})"' if p[0] else f'{prop}="{p[1]}"'


def col(role):
    p = DATA['palette'].get(role)
    return (f'var({p[0]},{p[1]})' if p[0] else p[1]) if p else role


# ------------------------------------------------------------------ geometry of spheres
def view(lon, lat, v):
    l = (lon - v['lon']) * D2R; p = lat * D2R; p0 = v['lat'] * D2R
    cp, sp, cl = math.cos(p), math.sin(p), math.cos(l)
    x = cp * math.sin(l); y = math.cos(p0) * sp - math.sin(p0) * cp * cl; z = math.sin(p0) * sp + math.cos(p0) * cp * cl
    c, s = math.cos(v['rot'] * D2R), math.sin(v['rot'] * D2R)
    return [x * c - y * s, x * s + y * c, z]


def blob(lon, lat, rho, n, seed):
    out = []; p1 = lat * D2R; l1 = lon * D2R
    for i in range(n):
        t = TAU * i / n; w = 1 + 0.08 * math.sin(3 * t + seed) + 0.05 * math.sin(5 * t + 2.1 * seed)
        d = rho * w * D2R
        p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(t))
        l2 = l1 + math.atan2(math.sin(t) * math.sin(d) * math.cos(p1), math.cos(d) - math.sin(p1) * math.sin(p2))
        out += [l2 / D2R, p2 / D2R]
    return out


def dense(p, skip):
    out = []; n = len(p) // 2
    for i in range(0, n, skip):
        j = min(i + skip, n) % n; a0, b0, b1 = p[2 * i], p[2 * i + 1], p[2 * j + 1]
        a1 = p[2 * j]
        if a1 - a0 > 180: a1 -= 360
        elif a0 - a1 > 180: a1 += 360
        m = max(1, math.ceil(max(abs(a1 - a0), abs(b1 - b0)) / 3))
        for k in range(m): out += [a0 + (a1 - a0) * k / m, b0 + (b1 - b0) * k / m]
    return out


def ring(p, v, cx, cy, r, sy=1):
    P = [view(p[i], p[i + 1], v) for i in range(0, len(p), 2)]
    if not any(q[2] >= 0 for q in P): return ''
    def limb(q):
        d = math.hypot(q[0], q[1]) or 1e-9
        return [q[0] / d, q[1] / d, 1]
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]
        out.append([a[0], a[1], 0] if a[2] >= 0 else limb(a))
        if (a[2] >= 0) != (b[2] >= 0):
            t = a[2] / (a[2] - b[2])
            out.append(limb([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]))
    pts = []
    for i in range(len(out)):
        a, b = out[i], out[(i + 1) % len(out)]
        pts.append(a)
        if a[2] and b[2]:
            t0 = math.atan2(a[1], a[0]); dt = math.atan2(b[1], b[0]) - t0
            if dt > math.pi: dt -= TAU
            if dt < -math.pi: dt += TAU
            m = math.floor(abs(dt) / 0.12)
            for k in range(1, m + 1):
                t = t0 + dt * k / (m + 1); pts.append([math.cos(t), math.sin(t), 1])
    return 'M' + 'L'.join(f'{f(cx + r * q[0])},{f(cy - r * sy * q[1])}' for q in pts) + 'Z'


def lit_path(r, k, ry=None):
    ry = r if ry is None else ry
    ex = r * abs(2 * k - 1)
    return f'M0,{f(-ry)}A{f(r)},{f(ry)} 0 0,1 0,{f(ry)}A{f(ex)},{f(ry)} 0 0,{1 if k >= 0.5 else 0} 0,{f(-ry)}Z'


def star_colour(T):
    tab = [[2500, [255, 120, 50]], [3500, [255, 160, 90]], [4500, [255, 196, 120]], [5800, [255, 222, 140]], [7500, [250, 246, 230]],
           [10000, [180, 202, 255]], [20000, [140, 170, 255]], [40000, [120, 150, 255]]]
    rgb = lambda c: '#' + ''.join(f'{int(math.floor(v + 0.5)):02x}' for v in c)
    if T <= tab[0][0]: return rgb(tab[0][1])
    for i in range(1, len(tab)):
        if T <= tab[i][0]:
            t0, c0 = tab[i - 1]; t1, c1 = tab[i]; k = (T - t0) / (t1 - t0)
            return rgb([c + (c1[j] - c) * k for j, c in enumerate(c0)])
    return rgb(tab[-1][1])


STY = {'light': ['light', 1.5, ''], 'sight': ['muted', 1.3, '6 4'], 'key': ['key', 2.4, ''], 'ink': ['ink', 1.4, ''], 'line': ['ink', 1.2, ''],
       'guide': ['muted', 1, '2 4'], 'orbit': ['muted', 1.2, '4 5'], 'faint': ['muted', 1, ''], 'onbody': ['white', 1.2, '4 3'], 'oncut': ['dark', 1.2, '']}
SIZES = {'xs': [12, 500], 'sm': [13.5, 500], 'md': [15, 600], 'lg': [17, 600]}


def _stroke(kind, width=None):
    c, w, d = STY.get(kind, STY['ink'])
    return f'fill="none" stroke="{DATA["palette"][c][1]}" style="stroke:{col(c)}" stroke-width="{js(w if width is None else width)}"' + (f' stroke-dasharray="{d}"' if d else '') + ' stroke-linecap="round"'


def _fill_of(kind):
    c = STY.get(kind, STY['ink'])[0]
    return f'fill="{DATA["palette"][c][1]}" style="fill:{col(c)}"'


def _radial(gid, stops, extra=''):
    def stop(s):
        o, c = s[0], s[1]; a = s[2] if len(s) > 2 else None
        return f'<stop offset="{js(o)}" stop-color="{c}"' + ('' if a is None or a == 1 else f' stop-opacity="{js(a)}"') + '/>'
    return f'<radialGradient id="{gid}" {extra}>' + ''.join(stop(s) for s in stops) + '</radialGradient>'


def _rim_w(r): return f(max(0.5, min(1.2, r * 0.03)))


def _spots(x, y, r, lst, fill, op=1):
    out = ''
    for sp in lst:
        a, b, c = sp[0], sp[1], sp[2]; e = sp[3] if len(sp) > 3 else 1; t = sp[4] if len(sp) > 4 else 0
        out += (f'<ellipse cx="{f(x + a * r)}" cy="{f(y - b * r)}" rx="{f(c * r)}" ry="{f(c * r * e)}" transform="rotate({f(-t)} {f(x + a * r)} {f(y - b * r)})" fill="{fill}"'
                + ('' if op == 1 else f' fill-opacity="{js(op)}"') + '/>')
    return out


def _turn(x, y, rot, inner): return f'<g transform="rotate({f(-rot)} {f(x)} {f(y)})">{inner}</g>' if rot else inner


class Kit:
    """A drawing kit for one figure. prefix: unique on the page (ids of gradients, clips and filters start with it)."""

    def __init__(self, prefix):
        self.P = prefix; self.n = 0

    def reset(self): self.n = 0; return self

    def id(self, what):
        self.n += 1
        return f'{self.P}-{what}{self.n}'

    # ---------- shared pieces of a body
    def _night(self, x, y, r, ry, o, clip):
        if o.get('sun') is None: return ''
        k = 0.5 if o.get('lit') is None else o['lit']; dark = 0.9 if o.get('dark') is None else o['dark']
        if k >= 0.999: return ''
        defs = filt = ''
        if r >= 10:
            fid = self.id('soft')
            defs = f'<filter id="{fid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="{f(max(0.6, r * (o.get("soft") or 0.03)))}"/></filter>'
            filt = f' filter="url(#{fid})"'
        return ((f'<defs>{defs}</defs>' if defs else '') + f'<g clip-path="url(#{clip})"><g transform="translate({f(x)},{f(y)}) rotate({f(-(o["sun"] + 180))})">'
                + f'<path d="{lit_path(r, 1 - k, ry)}" fill="{o.get("nightColor") or "#07090d"}" fill-opacity="{js(dark)}"{filt}/></g></g>')

    def _sphere(self, x, y, r, o, base, feats, limb_col='#000', limb_a=0.38, ry=None):
        ry = r if ry is None else ry
        cid, gid = self.id('clip'), self.id('limb')
        s = (f'<g class="kb"><defs><clipPath id="{cid}"><ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(ry)}"/></clipPath>'
             + _radial(gid, [[0.55, limb_col, 0], [0.86, limb_col, limb_a * 0.45], [1, limb_col, limb_a]]) + '</defs>')
        s += f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(ry)}" fill="{base}"/>'
        if feats: s += f'<g clip-path="url(#{cid})">{feats(cid)}</g>'
        s += f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(ry)}" fill="url(#{gid})"/>'
        s += self._night(x, y, r, ry, o, cid)
        if o.get('rim') is not False:
            ro = 0.25 if o.get('rimOpacity') is None else o['rimOpacity']
            s += f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(ry)}" fill="none" stroke="{o.get("rimColor") or "#000"}" stroke-opacity="{js(ro)}" stroke-width="{_rim_w(r)}"/>'
        return s + '</g>'

    # ---------- the Sun
    def sun(self, x, y, r, **o):
        """The Sun: a warm disc, limb-darkened, with a soft glow. Never rays. glow=True, limb=True."""
        gid, hid = self.id('sun'), self.id('glow')
        big = r >= 7; glow_r = r * (2.1 if r < 10 else 1.5)
        s = '<g class="kb"><defs>'
        if o.get('glow') is not False:
            s += _radial(hid, [[0.47 if r < 10 else 0.65, '#ffc94a', 0.55], [1, '#ffc94a', 0]], f'cx="{f(x)}" cy="{f(y)}" r="{f(glow_r)}" gradientUnits="userSpaceOnUse"')
        s += (_radial(gid, [[0, '#fff6d8'], [0.5, '#ffe27e'], [0.82, '#ffc53e'], [1, '#f09a1c']]) if big and o.get('limb') is not False
              else _radial(gid, [[0, '#ffe58a'], [1, '#f6b52e']]))
        s += '</defs>'
        if o.get('glow') is not False: s += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(glow_r)}" fill="url(#{hid})"/>'
        s += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{gid})" stroke="#d98a12" stroke-opacity="0.55" stroke-width="{_rim_w(r)}"/>'
        return s + '</g>'

    # ---------- the Earth
    def earth(self, x, y, r, **o):
        """The Earth, orthographic. lon, lat: the point facing us (default 15, 15; lat=90 = above the North Pole); rot: turn the
        picture counterclockwise; sun: screen direction of the Sun (None = no night side); lit: lit fraction (0.5);
        place=(lon, lat) marks a city; axis=True draws the axis; detail: override the radius used to choose the detail;
        map=False: no continents (wherever a map would put real places at exaggerated angles);
        cut=True: a cut through the Earth (the cut face with the surface as a thin blue rim; lines and labels go on top)."""
        v = {'lon': 15 if o.get('lon') is None else o['lon'], 'lat': 15 if o.get('lat') is None else o['lat'], 'rot': o.get('rot') or 0}
        d = o.get('detail') or r
        oid = self.id('sea')
        if o.get('cut'):           # a cut through the Earth: the cut face, the surface as a thin blue rim
            w = max(1.5, r * 0.03)
            return (f'<g class="kb"><defs>{_radial(oid, [[0, "#efe3cc"], [0.8, "#e3d2b2"], [1, "#d3bd96"]])}</defs>'
                    f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{oid})"/>'
                    f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r - w / 2)}" fill="none" stroke="#2862ab" stroke-width="{f(w)}"/>'
                    f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="none" stroke="#1c3f73" stroke-opacity="0.6" stroke-width="0.8"/></g>')
        s = f'<g class="kb"><defs>{_radial(oid, [[0, "#2f74c4"], [0.75, "#2862ab"], [1, "#1c4b8e"]])}</defs>'

        def feats(_):
            g = ''
            if d < 7 or o.get('map') is False: return ''
            rank = 1 if d < 18 else 2 if d < 40 else 3; skip = 3 if d < 12 else 2 if d < 24 else 1
            land = ice = ''
            for L in DATA['land']:
                if L['k'] > rank: continue
                path = ring(dense(L['p'], skip), v, x, y, r)
                if not path: continue
                if L.get('c') == 'ice': ice += path
                else: land += path
            lid = self.id('land')
            g += f'<path id="{lid}" d="{land}" fill="#6c9a4f"/>'
            if d >= 26:
                cl = self.id('landclip')
                des = ''.join(ring(dense(D['p'], 1), v, x, y, r) for D in DATA['desert'])
                soft = ''
                if d >= 40:
                    fid = self.id('dsoft')
                    g += f'<filter id="{fid}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="{f(r * 0.012)}"/></filter>'
                    soft = f' filter="url(#{fid})"'
                g += f'<clipPath id="{cl}"><use href="#{lid}"/></clipPath><g clip-path="url(#{cl})"><path d="{des}" fill="#c8b07a" fill-opacity="0.85"{soft}/></g>'
                w = ''.join(ring(dense(Wt['p'], 1), v, x, y, r) for Wt in DATA['water'])
                g += f'<path d="{w}" fill="#2a68b5"/>'
            if ice: g += f'<path d="{ice}" fill="#eef3f6"/>'
            return g
        s += self._sphere(x, y, r, {'nightColor': '#040c1e', 'dark': 0.66, 'soft': 0.06, **o}, f'url(#{oid})', feats, '#0a1a3a', 0.42)
        if d >= 14:
            s += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r - max(0.4, r * 0.015))}" fill="none" stroke="#a8d4ff" stroke-opacity="0.35" stroke-width="{f(max(0.8, r * 0.03))}"/>'
        if o.get('axis'): s += self.axis(x, y, r, v, o.get('axisLength') or 1.32)
        if o.get('place'):
            q = view(o['place'][0], o['place'][1], v)
            if q[2] >= 0:
                pr = max(2, min(4.5, r * 0.06))
                s += f'<circle cx="{f(x + r * q[0])}" cy="{f(y - r * q[1])}" r="{f(pr)}" fill="#e2452c" stroke="#fff" stroke-width="{f(max(1, pr * 0.45))}"/>'
        return s + '</g>'

    def axis(self, x, y, r, v, len_=1.32):
        s = ''
        for sg in (1, -1):
            q = view(0, 90 * sg, v); h = math.hypot(q[0], q[1])
            if h < 0.02: continue
            t0 = 1 if q[2] >= 0 else max(1, 1 / h)
            if t0 >= len_: continue
            s += f'<line x1="{f(x + r * q[0] * t0)}" y1="{f(y - r * q[1] * t0)}" x2="{f(x + r * q[0] * len_)}" y2="{f(y - r * q[1] * len_)}" {paint("stroke", "ink")} stroke-width="1.6" stroke-linecap="round"/>'
            if sg == 1 and q[2] >= 0: s += f'<circle cx="{f(x + r * q[0])}" cy="{f(y - r * q[1])}" r="{f(max(1.2, r * 0.025))}" {paint("fill", "ink")}/>'
        return s

    # ---------- the Moon
    def moon(self, x, y, r, **o):
        """The Moon. sun: direction of the lit limb (None = full); lit: lit fraction; earthshine=True shows the dark part faintly;
        lon, lat: libration; rot; top=True: the plain disc for orbit diagrams (give sun; near: screen direction of the near side)."""
        v = {'lon': o.get('lon') or 0, 'lat': o.get('lat') or 0, 'rot': o.get('rot') or 0}
        d = o.get('detail') or r
        if o.get('top'):
            def tfeats(_):
                if o.get('near') is None or d < 6: return ''
                return f'<g transform="translate({f(x)},{f(y)}) rotate({f(-o["near"])})"><circle cx="{f(r * 0.62)}" cy="0" r="{f(r * 0.16)}" fill="#86827b"/></g>'
            return self._sphere(x, y, r, {'lit': 0.5, 'dark': 0.88, 'nightColor': '#0d1118', 'rimColor': col('moonline'), 'rimOpacity': 0.9, **o}, '#cdc8bd', tfeats, '#3a3630', 0.3)

        def feats(_):
            if d < 3: return ''
            g = ''; m = ['', '', '']
            nb = 10 if d < 8 else 16 if d < 30 else 26
            for i, M in enumerate(DATA['maria']):
                for j, b in enumerate(M['b']):
                    if d < 8 and b[2] < 7: continue
                    t = 1 if d < 22 else (1 if M.get('t') is None else M['t'])
                    m[t] += ring(blob(b[0], b[1], b[2], nb, i * 1.7 + j * 0.9), v, x, y, r)
            soft = ''
            if d >= 40:
                fid = self.id('msoft')
                g += f'<filter id="{fid}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="{f(r * 0.008)}"/></filter>'
                soft = f' filter="url(#{fid})"'
            for t in (0, 1, 2):
                if m[t]: g += f'<path d="{m[t]}" fill="{["#928e86", "#86827b", "#7b776f"][t]}"{soft}/>'
            if d >= 22:
                for c in DATA['craters']:
                    q = view(c['p'][0], c['p'][1], v)
                    if q[2] < 0.15 or (c['c'] == 'ring' and d < 50): continue
                    cr = max(0.7, r * c['p'][2] / 90 * 1.2)
                    cx, cy = x + r * q[0], y - r * q[1]
                    if c.get('rays') and d >= 40:
                        hid = self.id('rays')
                        g += f'<defs>{_radial(hid, [[0, "#f4f1ea", 0.55], [1, "#f4f1ea", 0]])}</defs><circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r * 0.2)}" fill="url(#{hid})"/>'
                    def el(rr, more):
                        return (f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rr)}" ry="{f(rr * max(0.3, q[2]))}" '
                                f'transform="rotate({f(-math.atan2(q[1], q[0]) / D2R + 90)} {f(cx)} {f(cy)})" {more}/>')
                    if c['c'] == 'ring':
                        g += el(cr, f'fill="#bdb8ad" stroke="#9e998f" stroke-width="{f(max(0.5, cr * 0.28))}"') + el(cr * 0.75, f'fill="none" stroke="#e2ded5" stroke-opacity="0.6" stroke-width="{f(max(0.4, cr * 0.12))}"')
                    else:
                        g += el(cr, 'fill="#f1eee6" fill-opacity="0.85"' if c['c'] == 'bright' else 'fill="#7d7972" fill-opacity="0.9"')
            return g
        oo = dict(o)
        if o.get('sun') is not None:
            oo['lit'] = 0.5 if o.get('lit') is None else o['lit']; oo['dark'] = 0.72 if o.get('earthshine') else 0.9; oo['nightColor'] = '#0d1118'
        oo.update(rimColor=col('moonline'), rimOpacity=0.9)
        return self._sphere(x, y, r, oo, '#d0cbc0', feats, '#3a3630', 0.3)

    # ---------- planets
    def mercury(self, x, y, r, **o):
        return self._sphere(x, y, r, o, '#a69d93', lambda _: '' if r < 6 else
                            _spots(x, y, r, [[-0.3, 0.35, 0.28, 0.7, 20], [0.35, -0.1, 0.22, 0.8], [-0.1, -0.45, 0.2, 0.6, -30], [0.45, 0.45, 0.12]], '#857c72', 0.75)
                            + (_spots(x, y, r, [[0.05, 0.1, 0.06], [-0.5, -0.1, 0.05], [0.25, 0.6, 0.04]], '#d8d1c6', 0.9) if r >= 12 else ''), '#000', 0.4)

    def venus(self, x, y, r, **o):
        return self._sphere(x, y, r, o, '#eadcb2', lambda _: '' if r < 8 else
                            _turn(x, y, 25, _spots(x, y, r, [[0, 0.35, 0.95, 0.16], [0, -0.1, 0.95, 0.12], [0, -0.5, 0.8, 0.14]], '#d8c58f', 0.55)), '#6b5a2e', 0.35)

    def mars(self, x, y, r, **o):
        """Mars: rust, its dark markings where they are (lon, lat: the point facing us, default 60, 15), the north polar cap."""
        v = {'lon': 60 if o.get('lon') is None else o['lon'], 'lat': 15 if o.get('lat') is None else o['lat'], 'rot': o.get('rot') or 0}
        def feats(_):
            if r < 4: return ''
            m = g = ''
            nb = 12 if r < 12 else 20
            if r >= 5:
                for i, M in enumerate(DATA['mars']):
                    for j, b in enumerate(M['b']): m += ring(blob(b[0], b[1], b[2], nb, i * 1.3 + j), v, x, y, r)
            soft = ''
            if r >= 24:
                fid = self.id('msoft')
                g += f'<filter id="{fid}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="{f(r * 0.025)}"/></filter>'
                soft = f' filter="url(#{fid})"'
            if m: g += f'<path d="{m}" fill="#7a3d24" fill-opacity="0.5"{soft}/>'
            cap = []
            for l in range(0, 360, 20): cap += [l, 78 + 2 * math.sin(l * 3 * D2R)]
            return g + f'<path d="{ring(cap, v, x, y, r)}" fill="#f6f2ea"/>'
        return self._sphere(x, y, r, o, '#c76a3f', feats, '#2a0e04', 0.42)

    def jupiter(self, x, y, r, **o):
        ry = r * 0.935
        def feats(_):
            if r < 3: return ''
            bands = ([[0.08, 0.32, '#b98d60'], [-0.08, -0.34, '#b98d60']] if r < 8 else
                     [[0.6, 1.0, '#b8a88e'], [0.42, 0.5, '#c9ab84'], [0.1, 0.3, '#b98b62'], [0.16, 0.22, '#a9784f'], [-0.08, -0.33, '#b4835a'],
                      [-0.18, -0.26, '#a37049'], [-0.45, -0.52, '#c9ab84'], [-0.6, -1.0, '#b8a88e']])
            g = ''.join(f'<rect x="{f(x - r)}" y="{f(y - max(a, b) * ry)}" width="{f(2 * r)}" height="{f(abs(a - b) * ry)}" fill="{c}" fill-opacity="0.75"/>' for a, b, c in bands)
            if r >= 20:
                fid = self.id('jsoft'); g = f'<filter id="{fid}"><feGaussianBlur stdDeviation="{f(r * 0.012)}"/></filter><g filter="url(#{fid})">{g}</g>'
            if r >= 18 and o.get('grs') is not False: g += _spots(x, y, r, [[0.28, -0.39, 0.13, 0.6]], '#c4603b', 0.9)
            return _turn(x, y, o.get('rot') or 0, g)
        return self._sphere(x, y, r, o, '#ecdcbc', feats, '#3a2a14', 0.42, ry)

    def saturn(self, x, y, r, **o):
        """Saturn with its rings. tilt: ring opening in degrees (default 20; + = we see the north face); rot."""
        B = 20 if o.get('tilt') is None else o['tilt']; sb = math.sin(abs(B) * D2R); ry = r * 0.9; rot = o.get('rot') or 0
        def rings(half):
            cid = self.id('half'); up = (B >= 0) == (half == 'back')
            R = lambda k: (r * k, r * k * sb)
            def ann(k0, k1, fill, op):
                a0, b0 = R(k1); a1, b1 = R(k0)
                return (f'<path d="M{f(x - a0)},{f(y)}a{f(a0)},{f(b0)} 0 1,0 {f(2 * a0)},0a{f(a0)},{f(b0)} 0 1,0 {f(-2 * a0)},0Z'
                        f'M{f(x - a1)},{f(y)}a{f(a1)},{f(b1)} 0 1,0 {f(2 * a1)},0a{f(a1)},{f(b1)} 0 1,0 {f(-2 * a1)},0Z" fill="{fill}" fill-opacity="{js(op)}" fill-rule="evenodd"' + (f' stroke="#5c4a26" stroke-opacity="0.4" stroke-width="{_rim_w(r)}"' if op == 1 else '') + '/>')
            g = f'<defs><clipPath id="{cid}"><rect x="{f(x - 2.5 * r)}" y="{f(y - 2.5 * r if up else y)}" width="{f(5 * r)}" height="{f(2.5 * r)}"/></clipPath></defs><g clip-path="url(#{cid})">'
            g += ann(1.3, 2.25, '#d8c89c', 1) if r < 6 else ann(1.24, 1.52, '#bfae86', 0.45) + ann(1.52, 1.95, '#e6d6a8', 1) + ann(2.03, 2.27, '#cbbb90', 1)
            return g + '</g>'
        feats = lambda _: '' if r < 5 else ''.join(
            f'<rect x="{f(x - r)}" y="{f(y - max(a, b) * ry)}" width="{f(2 * r)}" height="{f(abs(b - a) * ry)}" fill="{c}" fill-opacity="0.8"/>'
            for a, b, c in [[0.3, 0.5, '#d9c48c'], [-0.05, 0.12, '#e8d6a3'], [-0.35, -0.6, '#d5bd85'], [0.75, 1, '#c9b88e']])
        back = rings('back'); body = self._sphere(x, y, r, o, '#e5d19c', feats, '#3a2a10', 0.4, ry); front = rings('front')
        return f'<g class="kb">{_turn(x, y, rot, back + body + front)}</g>'

    def uranus(self, x, y, r, **o):
        return self._sphere(x, y, r, o, '#afdfe4', None, '#1d4a55', 0.4)

    def neptune(self, x, y, r, **o):
        return self._sphere(x, y, r, o, '#4a72d8', lambda _: '' if r < 8 else
                            f'<rect x="{f(x - r)}" y="{f(y + 0.25 * r)}" width="{f(2 * r)}" height="{f(0.22 * r)}" fill="#3d62c8" fill-opacity="0.6"/>'
                            + (_spots(x, y, r, [[-0.25, -0.2, 0.11, 0.55]], '#2c4396', 0.8) if r >= 14 else ''), '#08153a', 0.45)

    def galilean(self, name, x, y, r, **o):
        """Jupiter's big moons: 'io', 'europa', 'ganymede', 'callisto'."""
        M = {'io': ['#e4c45e', '#b8682f', '#f6ecb0'], 'europa': ['#e4dccb', '#b08f6c', '#f6f2e8'], 'ganymede': ['#a89a84', '#7d705e', '#cfc6b4'],
             'callisto': ['#73695b', '#554c40', '#b7ad9c']}.get(name, ['#aaa', '#888', '#ccc'])
        return self._sphere(x, y, r, o, M[0], lambda _: '' if r < 5 else _spots(x, y, r, [[-0.3, 0.3, 0.2], [0.35, -0.2, 0.24, 0.7], [0.1, 0.55, 0.12]], M[1], 0.75)
                            + _spots(x, y, r, [[0.3, 0.35, 0.1], [-0.4, -0.35, 0.12]], M[2], 0.85), '#000', 0.4)

    def planet(self, name, x, y, r, **o):
        fn = getattr(self, name, None) if name in ('mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'moon', 'sun') else None
        return fn(x, y, r, **o) if fn else self.galilean(name, x, y, r, **o)

    def asteroid(self, x, y, r, **o):
        sd = o.get('seed') or 1; N = 30; gid = self.id('rock'); sun = 135 if o.get('sun') is None else o['sun']
        d = ''
        for i in range(N):
            t = TAU * i / N; w = 1 + 0.2 * math.sin(2 * t + sd) + 0.1 * math.sin(3 * t + 2 * sd) + 0.06 * math.sin(5 * t + 3.3 * sd)
            d += ('L' if i else 'M') + f'{f(x + r * 1.15 * w * math.cos(t))},{f(y - r * 0.8 * w * math.sin(t))}'
        gx, gy = math.cos(sun * D2R), -math.sin(sun * D2R)
        s = (f'<g class="kb"><defs><linearGradient id="{gid}" x1="{f(0.5 + 0.5 * gx)}" y1="{f(0.5 + 0.5 * gy)}" x2="{f(0.5 - 0.5 * gx)}" y2="{f(0.5 - 0.5 * gy)}">'
             '<stop offset="0" stop-color="#aea394"/><stop offset="1" stop-color="#4d463e"/></linearGradient></defs>')
        s += f'<path d="{d}Z" fill="url(#{gid})" stroke="#000" stroke-opacity="0.3" stroke-width="{_rim_w(r)}" stroke-linejoin="round"/>'
        if r >= 10: s += _spots(x, y, r, [[-0.3, 0.15, 0.16, 0.7], [0.35, -0.2, 0.12, 0.7], [0.05, 0.35, 0.08, 0.6]], '#3f3933', 0.45)
        return s + '</g>'

    def comet(self, x, y, r, **o):
        a = (0 if o.get('tail') is None else o['tail']) * D2R; L = o.get('length') or r * 7
        ux, uy = math.cos(a), -math.sin(a); px, py = -uy, ux
        ion, dust, coma = self.id('ion'), self.id('dust'), self.id('coma')
        lg = lambda gid, c: (f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{f(x)}" y1="{f(y)}" x2="{f(x + L * ux)}" y2="{f(y + L * uy)}">'
                             f'<stop offset="0" stop-color="{c}" stop-opacity="0.85"/><stop offset="1" stop-color="{c}" stop-opacity="0"/></linearGradient>')
        s = f'<g class="kb"><defs>{lg(ion, "#6f9fe0")}{lg(dust, "#d6ac5c")}{_radial(coma, [[0, "#ffffff"], [0.35, "#cfe2f5", 0.85], [1, "#8fb4dc", 0]])}</defs>'
        P = lambda t, w: f'{f(x + t * ux + w * px)},{f(y + t * uy + w * py)}'
        s += f'<path d="M{P(0, r * 0.7)}Q{P(L * 0.55, r * 1.2)} {P(L * 0.95, r * 2.6)}L{P(L * 0.85, r * 0.2)}Q{P(L * 0.5, -r * 0.1)} {P(0, -r * 0.6)}Z" fill="url(#{dust})"/>'
        s += f'<path d="M{P(0, r * 0.35)}L{P(L, r * 0.5)}L{P(L, -r * 0.25)}L{P(0, -r * 0.35)}Z" fill="url(#{ion})"/>'
        s += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{coma})"/>'
        s += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(max(0.8, r * 0.14))}" fill="#fffef6" stroke="#5c6a7a" stroke-opacity="0.5" stroke-width="0.5"/>'
        return s + '</g>'

    def star(self, x, y, r, **o):
        """A star: a point with a soft glow, coloured by temperature (temp, kelvin). r = the core's radius."""
        c = star_colour(o.get('temp') or 5800); gid = self.id('star'); G = r * (3.2 if o.get('glow') is None else o['glow'])
        return (f'<g class="kb"><defs>{_radial(gid, [[0, c, 0.75], [0.3, c, 0.35], [1, c, 0]])}</defs>'
                + ('' if o.get('glow') == 0 else f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(G)}" fill="url(#{gid})"/>')
                + f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{c}" {paint("stroke", "ink")} stroke-opacity="0.55" stroke-width="{f(max(0.6, r * 0.14))}"/></g>')

    def galaxy(self, x, y, r, **o):
        gid = self.id('gal'); q = 0.45 if o.get('ratio') is None else o['ratio']
        return (f'<g class="kb"><defs>{_radial(gid, [[0, "#fff6df"], [0.18, "#f2dcae", 0.95], [0.55, "#9ea9dc", 0.6], [1, "#9ea9dc", 0]])}</defs>'
                f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(r * q)}" transform="rotate({f(-(o.get("rot") or 0))} {f(x)} {f(y)})" fill="url(#{gid})"/>'
                f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(max(0.8, r * 0.08))}" fill="#fffaf0"/></g>')

    # ---------- lines
    def head(self, x, y, a, kind):
        """A filled arrowhead, tip at (x, y), pointing along screen angle a (radians)."""
        w = STY.get(kind, STY['ink'])[1]; L = max(7, w * 4.2); h = L * 0.42; ux, uy = math.cos(a), -math.sin(a)
        return (f'<path d="M{f(x)},{f(y)}L{f(x - L * ux - h * uy)},{f(y - L * uy + h * ux)}L{f(x - L * 0.72 * ux)},{f(y - L * 0.72 * uy)}'
                f'L{f(x - L * ux + h * uy)},{f(y - L * uy - h * ux)}Z" {_fill_of(kind)}/>')

    def ray(self, x1, y1, x2, y2, kind='light', **o):
        """kind: 'light' (gold, head at the end), 'sight' (grey dashed, no head), 'key' (orange), 'ink', 'line', 'guide'.
        'orbit', 'faint', 'onbody' (white dashed, across a body). head='end'|'start'|'both'|'mid'|'none'; width overrides the line width."""
        hd = o.get('head') or ('end' if kind in ('light', 'key') else 'none'); a = math.atan2(-(y2 - y1), x2 - x1)
        L = max(7, STY.get(kind, STY['ink'])[1] * 4.2) * 0.7; ux, uy = math.cos(a), -math.sin(a)
        sx = L if hd in ('start', 'both') else 0; ex = L if hd in ('end', 'both') else 0
        s = f'<line x1="{f(x1 + sx * ux)}" y1="{f(y1 + sx * uy)}" x2="{f(x2 - ex * ux)}" y2="{f(y2 - ex * uy)}" {_stroke(kind, o.get("width"))}/>'
        if ex: s += self.head(x2, y2, a, kind)
        if sx: s += self.head(x1, y1, a + math.pi, kind)
        if hd == 'mid': s += self.head((x1 + x2) / 2 + L * 0.6 * ux, (y1 + y2) / 2 + L * 0.6 * uy, a, kind)
        return s

    def arrow(self, x1, y1, x2, y2, kind='ink', **o):
        return self.ray(x1, y1, x2, y2, kind, **{'head': 'end', **o})

    def path(self, d, kind='ink', **o):
        """A path in the same styles; end=(x, y, angle in degrees) puts a head at the end."""
        return f'<path d="{d}" {_stroke(kind)}/>' + (self.head(o['end'][0], o['end'][1], o['end'][2] * D2R, kind) if o.get('end') else '')

    def orbit(self, cx, cy, rx, **o):
        """An orbit (dashed). ry, rot (degrees), arrow: screen angle on the orbit for a direction chevron, dir: +1 counterclockwise."""
        ry = o.get('ry') or rx; rot = o.get('rot') or 0
        s = f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}"' + (f' transform="rotate({f(-rot)} {f(cx)} {f(cy)})"' if rot else '') + f' {_stroke(o.get("kind") or "orbit")}/>'
        if o.get('arrow') is not None:
            t = o['arrow'] * D2R; c, sn = math.cos(rot * D2R), math.sin(rot * D2R); dr = o.get('dir') or 1
            lx, ly = rx * math.cos(t), ry * math.sin(t); tx, ty = -rx * math.sin(t) * dr, ry * math.cos(t) * dr
            px, py = cx + lx * c - ly * sn, cy - (lx * sn + ly * c); ta = math.atan2(tx * sn + ty * c, tx * c - ty * sn)
            s += self.head(px + 4 * math.cos(ta), py - 4 * math.sin(ta), ta, 'faint')
        return s

    def arc(self, cx, cy, r, a0, a1, **o):
        """An angle arc from a0 to a1 (degrees); label, kind ('line' or 'key'), lr (label radius), head, size, italic."""
        kind = o.get('kind') or 'line'; n = max(6, math.ceil(abs(a1 - a0) / 4))
        d = ''
        for i in range(n + 1):
            t = (a0 + (a1 - a0) * i / n) * D2R
            d += ('L' if i else 'M') + f'{f(cx + r * math.cos(t))},{f(cy - r * math.sin(t))}'
        s = f'<path d="{d}" {_stroke(kind)}/>'
        if o.get('head'):
            t = a1 * D2R
            s += self.head(cx + r * math.cos(t), cy - r * math.sin(t), t + (1 if a1 > a0 else -1) * math.pi / 2, kind)
        if o.get('label') is not None:
            m = (a0 + a1) / 2 * D2R; lr = o.get('lr') or r + 12
            s += self.label(cx + lr * math.cos(m), cy - lr * math.sin(m) + 5, o['label'], anchor='middle', color='key' if kind == 'key' else 'ink', size=o.get('size') or 'md', italic=o.get('italic'))
        return s

    def rightAngle(self, x, y, a, b, s=9, kind='line'):
        u = [math.cos(a * D2R), -math.sin(a * D2R)]; w = [math.cos(b * D2R), -math.sin(b * D2R)]
        return f'<path d="M{f(x + s * u[0])},{f(y + s * u[1])}L{f(x + s * (u[0] + w[0]))},{f(y + s * (u[1] + w[1]))}L{f(x + s * w[0])},{f(y + s * w[1])}" {_stroke(kind)}/>'

    def bracket(self, x1, y1, x2, y2, **o):
        """A distance bracket set off by off (default 14) to its left; label, lo (label offset), size, color, kind."""
        off = 14 if o.get('off') is None else o['off']; L = math.hypot(x2 - x1, y2 - y1) or 1; nx, ny = (y2 - y1) / L, -(x2 - x1) / L; t = 5
        ax, ay, bx, by = x1 + off * nx, y1 + off * ny, x2 + off * nx, y2 + off * ny
        s = (f'<path d="M{f(ax - t * nx)},{f(ay - t * ny)}L{f(ax + t * nx)},{f(ay + t * ny)}M{f(ax)},{f(ay)}L{f(bx)},{f(by)}'
             f'M{f(bx - t * nx)},{f(by - t * ny)}L{f(bx + t * nx)},{f(by + t * ny)}" {_stroke(o.get("kind") or "line")}/>')
        if o.get('label') is not None:
            lo = 14 if o.get('lo') is None else o['lo']
            s += self.label((ax + bx) / 2 + lo * nx, (ay + by) / 2 + lo * ny + 5, o['label'], anchor='middle', size=o.get('size') or 'sm', color=o.get('color') or 'ink')
        return s

    def shadow(self, sx, sy, R, bx, by, rb, len_, **o):
        """Umbra and penumbra behind a body (bx, by, rb) lit by a source (sx, sy, R), to len_ beyond the body. rays=True draws the edge rays."""
        dx, dy = bx - sx, by - sy; d = math.hypot(dx, dy); u = [dx / d, dy / d]; p = [-u[1], u[0]]
        def tang(sgn_b, sin):
            out = []
            for side in (1, -1):
                c = math.sqrt(max(0, 1 - sin * sin)); n = [side * c * p[0] - sin * u[0], side * c * p[1] - sin * u[1]]
                out.append([[sx + R * n[0], sy + R * n[1]], [bx + sgn_b * rb * n[0], by + sgn_b * rb * n[1]]])
            return out
        def along(A, B, t):
            ex, ey = B[0] - A[0], B[1] - A[1]
            k = ((bx + u[0] * t - A[0]) * u[0] + (by + u[1] * t - A[1]) * u[1]) / (ex * u[0] + ey * u[1])
            return [A[0] + ex * k, A[1] + ey * k]
        U = tang(1, (R - rb) / d); Pn = tang(-1, (R + rb) / d)
        apex = d * rb / (R - rb) if R > rb else math.inf; ul = min(len_, apex)
        pt = lambda q: f'{f(q[0])},{f(q[1])}'
        s = f'<path d="M{pt(Pn[0][1])}L{pt(along(*Pn[0], len_))}L{pt(along(*Pn[1], len_))}L{pt(Pn[1][1])}Z" {paint("fill", "pen")}/>'
        s += f'<path d="M{pt(U[0][1])}L{pt(along(*U[0], ul))}L{pt(along(*U[1], ul))}L{pt(U[1][1])}Z" {paint("fill", "umb")}/>'
        if o.get('rays'):
            for A, B in U:
                E = along(A, B, ul); s += f'<line x1="{f(A[0])}" y1="{f(A[1])}" x2="{f(E[0])}" y2="{f(E[1])}" {_stroke("light", 1.1)}/>'
            for A, B in Pn:
                E = along(A, B, len_); s += f'<line x1="{f(A[0])}" y1="{f(A[1])}" x2="{f(E[0])}" y2="{f(E[1])}" {_stroke("sight", 1)}/>'
        return s

    # ---------- people, instruments, the ground
    def observer(self, x, y, **o):
        """A person standing at (x, y) (the feet), h tall (26), upright along screen angle up (90); faint=True greys it."""
        h = o.get('h') or 26; a = (90 if o.get('up') is None else o['up']) - 90; k = h / 26; c = o.get('color') or 'ink'
        fa = 'opacity="0.45"' if o.get('faint') else ''
        return (f'<g transform="translate({f(x)},{f(y)}) rotate({f(-a)}) scale({f2(k)})" {fa}>'
                f'<path d="M-5,0L0,-10L5,0M0,-10V-19M-6,-15H6" fill="none" {paint("stroke", c)} stroke-width="{f(2 / k)}" stroke-linecap="round" stroke-linejoin="round"/>'
                f'<circle cx="0" cy="-22.5" r="3.6" {paint("fill", c)}/></g>')

    def telescope(self, x, y, **o):
        """A small telescope on a tripod at (x, y), h tall (26), tube at altitude alt (35) facing right (face=-1: left)."""
        h = o.get('h') or 26; k = h / 26; alt = 35 if o.get('alt') is None else o['alt']; face = o.get('face') or 1
        return (f'<g transform="translate({f(x)},{f(y)}) scale({f2(face * k)},{f2(k)})" {paint("stroke", o.get("color") or "ink")} stroke-linecap="round" stroke-linejoin="round" fill="none">'
                '<path d="M0,-14L-7,0M0,-14L7,0M0,-14V0" stroke-width="1.4"/>'
                f'<g transform="translate(0,-15) rotate({f(-alt)})"><rect x="-9" y="-3" width="22" height="6" rx="1.5" {paint("fill", "paper")} stroke-width="1.6"/><path d="M13,-4V4" stroke-width="2.2"/></g></g>')

    def marker(self, x, y, r=4.5):
        """A place marker (a city, an observer's spot): a red dot with a white ring."""
        return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#e2452c" stroke="#fff" stroke-width="{f(max(1, r * 0.4))}"/>'

    def horizon(self, x0, x1, y, **o):
        """Flat ground below y (depth 40), the horizon line, and optionally sky='night'|'day' above it up to top."""
        depth = 40 if o.get('depth') is None else o['depth']; s = ''
        if o.get('sky'):
            gid = self.id('sky'); top = y - 160 if o.get('top') is None else o['top']
            c = ['#7fb6ec', '#d4e8f7'] if o['sky'] == 'day' else ['#071021', '#1c2f4f']
            s += (f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c[0]}"/><stop offset="1" stop-color="{c[1]}"/></linearGradient></defs>'
                  f'<rect x="{f(x0)}" y="{f(top)}" width="{f(x1 - x0)}" height="{f(y - top)}" fill="url(#{gid})"/>')
        s += f'<rect x="{f(x0)}" y="{f(y)}" width="{f(x1 - x0)}" height="{f(depth)}" fill="#4a5a40"/>'
        s += f'<line x1="{f(x0)}" y1="{f(y)}" x2="{f(x1)}" y2="{f(y)}" stroke="#2f3a29" stroke-width="2"/>'
        return s

    # ---------- text
    def label(self, x, y, t, **o):
        """size: 'xs'|'sm'|'md'|'lg'; anchor; color: 'ink'|'muted'|'key'|'light'|'onsky'|'white'|css; halo: True (paper), 'dark', False; italic; weight."""
        sz, wt = (o['size'], 600) if isinstance(o.get('size'), (int, float)) else SIZES.get(o.get('size') or 'md', SIZES['md'])
        c = o.get('color') or ('muted' if o.get('size') in ('sm', 'xs') else 'ink')
        fill = col(c) if c in DATA['palette'] else c; fb = DATA['palette'][c][1] if c in DATA['palette'] else c
        h = o.get('halo')
        hc = 'rgba(5,10,20,0.75)' if h == 'dark' else h if isinstance(h, str) else col('paper')
        halo = '' if o.get('halo') is False else f';paint-order:stroke;stroke:{hc};stroke-width:3.5px;stroke-linejoin:round'
        body = t if '<tspan' in str(t) else esc(t)
        anchor = o.get('anchor') or 'start'
        return (f'<text x="{f(x)}" y="{f(y)}"' + (f' text-anchor="{anchor}"' if anchor != 'start' else '')
                + f' font-family="Source Sans 3, system-ui, sans-serif" font-size="{js(sz)}" font-weight="{o.get("weight") or wt}"' + (' font-style="italic"' if o.get('italic') else '')
                + f' fill="{fb}" style="font-family:var(--sans,\'Source Sans 3\',system-ui,sans-serif);fill:{fill}{halo}">{body}</text>')

    def leader(self, x1, y1, x2, y2, **o):
        return (f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" {_stroke("faint", 0.9)}/>'
                + ('' if o.get('dot') is False else f'<circle cx="{f(x2)}" cy="{f(y2)}" r="1.8" {paint("fill", "muted")}/>'))

    def note(self, w, h, t):
        """The corner note (bottom right): what is exaggerated, and 'not to scale' when that is true."""
        return self.label(w - 10, h - 10, t, size='sm', anchor='end')

    def svg(self, w, h, title, desc, inner):
        P = self.P
        return (f'<svg class="fig" viewBox="0 0 {w} {h}" role="img" aria-labelledby="{P}-t {P}-d"><title id="{P}-t">{esc(title)}</title>'
                f'<desc id="{P}-d">{esc(desc)}</desc>\n{inner}\n</svg>')
