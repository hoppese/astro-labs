"""tools/guide/chartkit.py: charts (axes, ticks, grid, data series, direct labels) and a few small pieces the figure kit does
not have yet (a planet as a black disc on the Sun, a dark sky panel with a star field, a camera pixel grid), drawn in the kit's
style (bodies.py; the rules are in FIGURES.md). Used by the planet, star and telescope-lab figure scripts.

    import bodies as B, chartkit as C
    k = B.Kit('cdf3'); c = C.Chart(k, 90, 30, 700, 280, (0.4, 1.7), (-1.5, -6.5))
    s = [c.grid(ys=[-2, -3]), c.axes(), c.xticks([0.4, 0.8, 1.2]), c.ytitle('absolute magnitude'), c.line([(0.4, -2), (1.6, -5)], 'key')]

Rules kept here, so every chart in the guides reads the same:
- axes: ink, 1.2 wide; ticks 5 long, outside the plot; tick labels 12 (xs), grey; axis titles 13.5 (sm), grey, centred.
- grid lines: the page's rule colour, 1 wide, only where they help reading a value.
- the data: 2.2 wide; the curve the text is about in ink or in the key orange; a second series blue, a third green.
  Series are named by labels next to them (in their colour), not by a separate legend box, wherever there is room.
- points: discs 4 across with a thin dark edge; the point the text is about larger, ringed.
"""
import math
import bodies as B

f = B.f
BLUE = '#3f7fcf'
GREEN = '#3c9a5f'
RED = '#cf4b2f'
PURPLE = '#8c62c6'
GOLD = '#c99a16'
RULE = 'stroke="#e2ddd2" style="stroke:var(--rule,#e2ddd2)"'
SKY = '#0b1422'


def pp(pts):
    """A polyline path from screen points."""
    return 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts)


def deg(P, Q):
    """The screen angle (degrees, 0 = right, 90 = up) from point P toward point Q."""
    return math.degrees(math.atan2(-(Q[1] - P[1]), Q[0] - P[0]))


def colour(c):
    """A series colour: a kit role ('ink', 'key', 'muted', 'light') or any CSS colour, as fill/stroke attribute values."""
    p = B.DATA['palette'].get(c)
    return (p[1], B.col(c)) if p else (c, c)


def stroke(c, w=2.2, dash=None, op=None):
    a, s = colour(c)
    return (f'fill="none" stroke="{a}" style="stroke:{s}" stroke-width="{B.js(w)}" stroke-linecap="round" stroke-linejoin="round"'
            + (f' stroke-dasharray="{dash}"' if dash else '') + (f' stroke-opacity="{B.js(op)}"' if op is not None else ''))


def fill(c, op=None):
    a, s = colour(c)
    return f'fill="{a}" style="fill:{s}"' + (f' fill-opacity="{B.js(op)}"' if op is not None else '')


def vlabel(k, x, y, text, **o):
    """A label turned to read upward (an axis title on the left)."""
    return f'<g transform="rotate(-90 {f(x)} {f(y)})">{k.label(x, y, text, **{"anchor": "middle", "size": "sm", **o})}</g>'


class Chart:
    """A plot box from (x0, y0) top left to (x1, y1) bottom right on the screen. xr = (value at the left, value at the right),
    yr = (value at the bottom, value at the top); either can run backwards (temperature, magnitudes). xlog/ylog: log10 axes."""

    def __init__(self, k, x0, y0, x1, y1, xr, yr, xlog=False, ylog=False):
        self.k, self.x0, self.y0, self.x1, self.y1 = k, x0, y0, x1, y1
        self.xr, self.yr, self.xlog, self.ylog = xr, yr, xlog, ylog

    def _t(self, v, r, log):
        a, b = r
        if log: v, a, b = math.log10(v), math.log10(a), math.log10(b)
        return (v - a) / (b - a)

    def X(self, v): return self.x0 + self._t(v, self.xr, self.xlog) * (self.x1 - self.x0)
    def Y(self, v): return self.y1 - self._t(v, self.yr, self.ylog) * (self.y1 - self.y0)
    def P(self, x, y): return (self.X(x), self.Y(y))

    # ---------- frame
    def axes(self, arrows=False, box=False, left=True, bottom=True):
        """The two axes (an L), with arrowheads if the axes have no numbers (arrows=True); box=True draws the whole frame."""
        k, s = self.k, ''
        if box:
            return f'<rect x="{f(self.x0)}" y="{f(self.y0)}" width="{f(self.x1 - self.x0)}" height="{f(self.y1 - self.y0)}" {stroke("ink", 1.2)}/>'
        hd = 'end' if arrows else 'none'
        if bottom: s += k.ray(self.x0, self.y1, self.x1 + (10 if arrows else 0), self.y1, 'line', head=hd)
        if left: s += k.ray(self.x0, self.y1, self.x0, self.y0 - (10 if arrows else 0), 'line', head=hd)
        return s

    def grid(self, xs=(), ys=()):
        s = ''.join(f'<line x1="{f(self.X(v))}" y1="{f(self.y0)}" x2="{f(self.X(v))}" y2="{f(self.y1)}" {RULE} stroke-width="1"/>' for v in xs)
        return s + ''.join(f'<line x1="{f(self.x0)}" y1="{f(self.Y(v))}" x2="{f(self.x1)}" y2="{f(self.Y(v))}" {RULE} stroke-width="1"/>' for v in ys)

    def xticks(self, vals, labels=None, top=False, size='xs', color='muted', anchor=None):
        k, s = self.k, ''
        y = self.y0 if top else self.y1; d = -1 if top else 1
        for i, v in enumerate(vals):
            x = self.X(v); lab = labels[i] if labels is not None else B.num(v, 0 if float(v).is_integer() else 1)
            s += f'<line x1="{f(x)}" y1="{f(y)}" x2="{f(x)}" y2="{f(y + 5 * d)}" {stroke("ink", 1.2)}/>'
            if lab != '': s += k.label(x, y + (19 if d > 0 else -9), lab, size=size, color=color, anchor=(anchor[i] if isinstance(anchor, (list, tuple)) else anchor) or 'middle')
        return s

    def yticks(self, vals, labels=None, right=False, size='xs', color='muted'):
        k, s = self.k, ''
        x = self.x1 if right else self.x0; d = 1 if right else -1
        for i, v in enumerate(vals):
            y = self.Y(v); lab = labels[i] if labels is not None else B.num(v, 0 if float(v).is_integer() else 1)
            s += f'<line x1="{f(x)}" y1="{f(y)}" x2="{f(x + 5 * d)}" y2="{f(y)}" {stroke("ink", 1.2)}/>'
            if lab != '': s += k.label(x + 9 * d, y + 4, lab, size=size, color=color, anchor='start' if right else 'end')
        return s

    def xtitle(self, text, dy=40, **o):
        return self.k.label((self.x0 + self.x1) / 2, self.y1 + dy, text, **{'size': 'sm', 'anchor': 'middle', **o})

    def ytitle(self, text, dx=44, **o):
        return vlabel(self.k, self.x0 - dx, (self.y0 + self.y1) / 2, text, **o)

    # ---------- data
    def line(self, vals, c='ink', w=2.2, dash=None, op=None):
        """A data series through (x, y) values."""
        return f'<path d="{pp([self.P(x, y) for x, y in vals])}" {stroke(c, w, dash, op)}/>'

    def fn(self, g, a, b, n=200, c='ink', w=2.2, dash=None, clip=None):
        """y = g(x) from x = a to b; points where g returns None are skipped (the line breaks)."""
        runs, cur = [], []
        for i in range(n + 1):
            x = a + (b - a) * i / n; y = g(x)
            if y is None or (clip and not (clip[0] <= y <= clip[1])):
                if cur: runs.append(cur); cur = []
            else: cur.append(self.P(x, y))
        if cur: runs.append(cur)
        return ''.join(f'<path d="{pp(r)}" {stroke(c, w, dash)}/>' for r in runs if len(r) > 1)

    def dots(self, vals, c='ink', r=4, edge=True):
        a, s = colour(c)
        e = ' stroke="#1d232b" stroke-opacity="0.45" stroke-width="0.8"' if edge else ''
        return ''.join(f'<circle cx="{f(self.X(x))}" cy="{f(self.Y(y))}" r="{f(r)}" {fill(c)}{e}/>' for x, y in vals)

    def mark(self, x, y, c='key', r=5):
        """The point the text is about: a filled disc with a paper-coloured ring."""
        X, Y = self.P(x, y)
        return f'<circle cx="{f(X)}" cy="{f(Y)}" r="{f(r)}" {fill(c)} stroke="#fffdf8" style="fill:{colour(c)[1]};stroke:var(--paper,#fffdf8)" stroke-width="1.6"/>'

    def guide(self, x=None, y=None, frm=None, c='guide'):
        """A dotted reading line from a value down to the x axis (x given) or across to the y axis (y given), or both from a point."""
        k, s = self.k, ''
        if frm is not None:
            X, Y = self.P(*frm)
            return k.ray(X, Y, X, self.y1, c) + k.ray(X, Y, self.x0, Y, c)
        if x is not None: s += k.ray(self.X(x), self.y0, self.X(x), self.y1, c)
        if y is not None: s += k.ray(self.x0, self.Y(y), self.x1, self.Y(y), c)
        return s


# ---------- pieces the kit does not have yet (to move into bodies.py / bodies.js)
def transit_disc(k, x, y, r):
    """A planet seen against the Sun: a black disc with a faint edge (no phase, no features)."""
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#0a0a0c" stroke="#000" stroke-opacity="0.6" stroke-width="0.6"/>'


def sky_box(k, x, y, w, h, rx=6, stars=0, seed=1, cid=None):
    """A dark sky panel (the same in both themes), optionally sprinkled with faint background stars (seeded, so it never changes)."""
    s = f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(rx)}" fill="{SKY}" stroke="#33445e" stroke-width="1"/>'
    if stars:
        rnd = _rng(seed)
        for _ in range(stars):
            sx, sy = x + 4 + rnd() * (w - 8), y + 4 + rnd() * (h - 8); m = rnd()
            s += f'<circle cx="{f(sx)}" cy="{f(sy)}" r="{f(0.5 + 0.9 * m * m)}" fill="#dfe6f2" fill-opacity="{f(0.35 + 0.5 * m)}"/>'
    return s


def pixel_grid(k, x, y, w, h, n, c='#ffffff', op=0.18):
    """A camera's pixel grid over a box: n cells across (square cells)."""
    cs = w / n; s = ''
    i = 1
    while i * cs < w - 0.1:
        s += f'M{f(x + i * cs)},{f(y)}V{f(y + h)}'; i += 1
    j = 1
    while j * cs < h - 0.1:
        s += f'M{f(x)},{f(y + j * cs)}H{f(x + w)}'; j += 1
    return f'<path d="{s}" fill="none" stroke="{c}" stroke-opacity="{B.js(op)}" stroke-width="0.8"/>'


def _rng(seed):
    st = [seed * 9301 + 49297]
    def r():
        st[0] = (st[0] * 9301 + 49297) % 233280
        return st[0] / 233280
    return r


def rng(seed): return _rng(seed)


def star_disc(k, x, y, r, temp=5800, dim=1.0):
    """A star drawn as a resolved disc (binary-star and white-dwarf diagrams): its colour by temperature, limb-darkened,
    a soft edge. dim < 1 darkens it (a dimmer star of the pair)."""
    c = B.star_colour(temp); gid = k.id('sdisc')
    sh = lambda a: '#' + ''.join(f'{int(int(c[i:i + 2], 16) * a):02x}' for i in (1, 3, 5))
    return (f'<g class="kb"><defs>{B._radial(gid, [[0, "#ffffff" if dim >= 1 else sh(dim)], [0.55, sh(dim)], [1, sh(dim * 0.72)]])}</defs>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{gid})" stroke="#000" stroke-opacity="0.25" stroke-width="0.8"/></g>')


def spectrum_rgb(l):
    """The colour of light of wavelength l (nm), as the planetarium's spectrograph draws its strip (Dan Bruton's formula)."""
    if l < 380 or l > 750: return '#3a3440'
    if l < 440: r, g, b = -(l - 440) / 60, 0, 1
    elif l < 490: r, g, b = 0, (l - 440) / 50, 1
    elif l < 510: r, g, b = 0, 1, -(l - 510) / 20
    elif l < 580: r, g, b = (l - 510) / 70, 1, 0
    elif l < 645: r, g, b = 1, -(l - 645) / 65, 0
    else: r, g, b = 1, 0, 0
    kk = 0.3 + 0.7 * (l - 380) / 40 if l < 420 else (0.3 + 0.7 * (750 - l) / 105 if l > 645 else 1)
    return '#%02x%02x%02x' % tuple(int(255 * (v * kk) ** 0.8) for v in (r, g, b))


def spectrum_strip(k, x0, x1, y, h, lo, hi, gid=None):
    """A strip of the visible spectrum from lo to hi nm between x0 and x1 (one gradient, so it is small and smooth)."""
    gid = gid or k.id('spec')
    stops = ''.join(f'<stop offset="{(l - lo) / (hi - lo):.3f}" stop-color="{spectrum_rgb(l)}"/>' for l in range(int(lo), int(hi) + 1, 4))
    return f'<defs><linearGradient id="{gid}" x1="0" x2="1" y1="0" y2="0">{stops}</linearGradient></defs><rect x="{f(x0)}" y="{f(y)}" width="{f(x1 - x0)}" height="{f(h)}" fill="url(#{gid})"/>'
