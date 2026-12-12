"""Figures for four stars-semester telescope guides: skynet-cluster-ages.html, skynet-alpha-cen.html, skynet-rr-lyrae.html
and skynet-supernova.html. Writes tools/guide/sa_<name>.svg.html.

  python3 tools/guide/skystars_a_figs.py

sa_aperture  aperture photometry: a star, the circle round it, the ring of sky round that (used by three guides)
sa_twofilter one star field through the B and the V filter, and where two of its stars land on a colour-magnitude diagram
sa_redden    dust between us and a cluster: its whole diagram slides redder and fainter
sa_acen      three archive frames of the same field (February, August, the next February) laid on top of each other:
             the year's drift, its midpoint, and the half-year parallax shift from the midpoint to the August position
sa_rrweek    a made-up RR Lyrae star read once an hour for a week (gaps by day), and the same points folded on its period
sa_snratio   two made-up Type Ia light curves of the same shape, one fainter by a constant delta m

Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py. No figure shows a value students measure: periods,
magnitudes, shifts and colours are made up, and the notes say so. sa_acen keeps the true DIRECTIONS on the sky (north up,
east left: the drift mostly westward, the August parallax position east and a little south of the midpoint), with the sizes
exaggerated and not to scale."""
import math, os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
KEY = '#d2691e'
BLUE = C.BLUE
ONSKY_KEY = '#f08a32'      # the key orange as it reads on a dark sky panel
SKYBLUE = '#7fb3e6'


def L(k, x, y, t, **o):
    """A label on a dark sky panel."""
    return k.label(x, y, t, **{'color': 'onsky', 'halo': False, 'size': 'sm', **o})


def field(k, x0, y0, w, h, n, seed, rmax=2.0, skip=()):
    rnd = C.rng(seed); s = ''
    for _ in range(n):
        x, y, m = x0 + 8 + rnd() * (w - 16), y0 + 8 + rnd() * (h - 16), rnd(); T = 4200 + 6000 * rnd()
        if any(abs(x - a) < 14 and abs(y - b) < 14 for a, b in skip): continue
        s += k.star(x, y, 0.7 + rmax * m * m, temp=T, glow=2.4)
    return s


# --------------------------------------------------------------------------- aperture photometry
def aperture():
    W, H = 520, 250
    k = B.Kit('saap')
    s = [C.sky_box(k, 14, 14, 250, 222, rx=8), field(k, 14, 14, 250, 222, 12, 5, skip=[(139, 125)])]
    cx, cy = 139, 125
    s.append(k.star(cx, cy, 4.2, temp=6200, glow=3.4))
    s.append(f'<circle cx="{cx}" cy="{cy}" r="22" fill="none" stroke="{ONSKY_KEY}" stroke-width="2"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="40" fill="none" stroke="{SKYBLUE}" stroke-width="1.4" stroke-dasharray="4 3"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="58" fill="none" stroke="{SKYBLUE}" stroke-width="1.4" stroke-dasharray="4 3"/>')
    s.append(k.leader(300, 92, cx + 42, cy - 36) + k.label(306, 84, 'ring: the sky only', size='sm', color='ink')
             + k.label(306, 102, 'how bright the sky is per pixel', size='sm'))
    s.append(k.leader(300, 160, cx + 17, cy + 14) + k.label(306, 156, 'circle: the star and the sky', size='sm', color='ink')
             + k.label(306, 174, 'take away the sky’s share:', size='sm') + k.label(306, 192, 'the Flux, in counts', size='sm'))
    s.append(k.note(W, H, 'made-up star field · not to scale'))
    return k.svg(W, H, 'Measuring a star’s counts',
                 'A dark patch of sky with one star in the middle. An orange circle surrounds the star: everything inside it is counted, the star’s light and the sky behind it. '
                 'A dashed ring a little farther out holds sky only, and measures how bright the sky is per pixel. Taking away the sky’s share from the circle leaves the star’s flux in counts.', '\n'.join(s))


# --------------------------------------------------------------------------- two filters to a dot on the diagram
def twofilter():
    W, H = 760, 300
    k = B.Kit('sa2f')
    s = []
    stars = [(60, 70, 'a', 9000), (120, 150, 'b', 3900), (40, 170, None, 6000), (150, 50, None, 5200), (95, 105, None, 7000)]
    for i, (x0, name) in enumerate(((20, 'through the B (blue) filter'), (215, 'through the V (visual) filter'))):
        s.append(C.sky_box(k, x0, 30, 180, 200, rx=8))
        for (x, y, tag, T) in stars:
            # a blue star is brighter in B than in V; a red one fainter
            r = {9000: (2.8, 2.2), 3900: (1.3, 2.6), 6000: (1.5, 1.6), 5200: (1.6, 1.8), 7000: (1.9, 1.8)}[T][i]
            s.append(k.star(x0 + x, 30 + y, r, temp=T, glow=2.6))
            if tag: s.append(L(k, x0 + x + 10, 30 + y - 8, tag, size='sm'))
        s.append(k.label(x0 + 90, 252, name, size='sm', anchor='middle'))
    ch = C.Chart(k, 540, 40, 730, 230, (-0.3, 1.8), (16, 9))
    s.append(ch.axes(arrows=True))
    s.append(ch.xtitle('B − V: bluer ←  → redder', dy=22) + ch.ytitle('V: brighter up', dx=16))
    for (bv, v, tag, T) in ((0.05, 10.6, 'a', 9000), (1.45, 11.4, 'b', 3900)):
        X, Y = ch.P(bv, v)
        s.append(f'<circle cx="{f(X)}" cy="{f(Y)}" r="5" fill="{B.star_colour(T)}" stroke="#1d232b" stroke-opacity="0.5" stroke-width="0.8"/>')
        s.append(k.label(X + 9, Y - 8, tag, size='sm', color='ink'))
    s.append(k.ray(416, 130, 492, 130, 'ink', head='end'))
    s.append(k.label(454, 118, 'each star', size='xs', anchor='middle') + k.label(454, 152, 'one dot', size='xs', anchor='middle'))
    s.append(k.note(W, H, 'made-up stars and numbers'))
    return k.svg(W, H, 'Two filters, one dot per star',
                 'Two dark frames of the same star field, one through the blue B filter and one through the visual V filter. Star a, a hot blue star, is brighter through B; '
                 'star b, a cool red star, is brighter through V. On the right, a colour–magnitude diagram: B minus V across (bluer to the left, redder to the right), '
                 'the V magnitude up (brighter higher). Star a is a dot at the left, star b a dot at the right.', '\n'.join(s))


# --------------------------------------------------------------------------- dust
def ms(c):
    """A made-up main sequence: V against B−V."""
    return 3.0 + 6.0 * c + 2.0 * c * c


def redden():
    W, H = 760, 320
    k = B.Kit('sard')
    ch = C.Chart(k, 100, 30, 690, 270, (-0.3, 1.5), (14, 1))
    s = [ch.axes(arrows=True), ch.xtitle('B − V: bluer ←  → redder', dy=24), ch.ytitle('V: brighter up', dx=26)]
    cs = [-0.25 + i * 1.3 / 50 for i in range(51)]
    E, A = 0.35, 1.1
    s.append(ch.line([(c, ms(c)) for c in cs if ms(c) < 13.6], 'muted', 9, op=0.3))
    s.append(ch.line([(c + E, ms(c) + A) for c in cs if c + E < 1.45 and ms(c) + A < 13.6], KEY, 9, op=0.3))
    X0, Y0 = ch.P(0.6, ms(0.6))
    s.append(k.label(X0 - 22, Y0 + 30, 'with no dust', color='muted', anchor='end'))
    X1, Y1 = ch.P(0.55 + E, ms(0.55) + A)
    s.append(k.label(X1 + 22, Y1 - 22, 'what you measure through dust', color='key'))
    c = 0.1
    Xa, Ya = ch.P(c, ms(c)); Xb, Yb = ch.P(c + E, ms(c) + A)
    s.append(k.arrow(Xa, Ya, Xb - 3, Yb - 2, 'ink', width=1.8))
    s.append(k.label(Xa - 12, Ya - 16, 'dust: redder and fainter', size='sm', color='ink', anchor='end'))
    s.append(k.note(W, H, 'made-up cluster; the shift exaggerated'))
    return k.svg(W, H, 'Dust moves the whole diagram',
                 'A colour–magnitude diagram with a grey band, a cluster’s main sequence as it would look with no dust in the way, and an orange band, the same main sequence as measured through dust: '
                 'every star shifted to the right (redder) and down (fainter). An arrow from a point on the grey band to the same star on the orange band is labelled: dust makes stars redder and fainter.', '\n'.join(s))


# --------------------------------------------------------------------------- Alpha Centauri: three frames
def acen():
    W, H = 760, 330
    k = B.Kit('saac')
    s = [C.sky_box(k, 20, 16, 720, 280, rx=10), field(k, 20, 16, 720, 280, 26, 11, skip=[(300, 160), (420, 150), (540, 140), (380, 215), (470, 214), (520, 214), (570, 214), (610, 214), (470, 230), (540, 230)])]
    # positions (screen): drift to the right (west) and a little up (north); August east (left) and south (down) of the midpoint
    F1, F2 = (190, 196), (600, 124)
    M = ((F1[0] + F2[0]) / 2, (F1[1] + F2[1]) / 2)
    A = (M[0] - 110, M[1] + 74)
    for (x, y), c in ((F1, '#e9e4d6'), (F2, '#e9e4d6'), (A, ONSKY_KEY)):
        s.append(k.star(x, y, 4.6, temp=5600, glow=2.8))
    s.append(f'<line x1="{f(F1[0] + 9)}" y1="{f(F1[1] - 1.1)}" x2="{f(F2[0] - 9)}" y2="{f(F2[1] + 1.1)}" stroke="#c9d3df" stroke-width="1.4" stroke-dasharray="5 4"/>')
    s.append(f'<circle cx="{f(M[0])}" cy="{f(M[1])}" r="5" fill="none" stroke="#c9d3df" stroke-width="1.6"/>')
    s.append(f'<line x1="{f(M[0] - 6)}" y1="{f(M[1] + 3)}" x2="{f(A[0] + 9)}" y2="{f(A[1] - 4)}" stroke="{ONSKY_KEY}" stroke-width="2.6"/>')
    s.append(L(k, F1[0] - 10, F1[1] - 14, 'February', anchor='middle') + L(k, F2[0] + 10, F2[1] - 14, 'the next February', anchor='middle'))
    s.append(L(k, A[0], A[1] + 24, 'August, in between', anchor='middle', color=ONSKY_KEY))
    s.append(L(k, M[0] + 16, M[1] + 24, 'midpoint: where it would be', anchor='start') + L(k, M[0] + 16, M[1] + 40, 'in August with no parallax', anchor='start'))
    s.append(L(k, 560, 160, 'a year of drift (proper motion)', anchor='middle'))
    s.append(L(k, (M[0] + A[0]) / 2 + 18, (M[1] + A[1]) / 2 + 32, 'the parallax shift', anchor='start', color=ONSKY_KEY))
    # compass
    cx, cy = 680, 240
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{cx}" y2="{cy - 30}" stroke="#c9d3df" stroke-width="1.3"/><line x1="{cx}" y1="{cy}" x2="{cx - 30}" y2="{cy}" stroke="#c9d3df" stroke-width="1.3"/>')
    s.append(L(k, cx, cy - 36, 'N', anchor='middle', size='xs') + L(k, cx - 40, cy + 4, 'E', anchor='middle', size='xs'))
    s.append(k.note(W, H, 'three frames lined up on the faint stars · shifts hugely exaggerated · not to scale'))
    return k.svg(W, H, 'Three frames of Alpha Centauri, on top of each other',
                 'A dark star field, north up and east to the left, with three frames lined up on the faint background stars. Alpha Centauri appears three times: '
                 'in February, in the next February to the right of and a little above that (a year of steady drift, its proper motion), and in the August in between. '
                 'A dashed line joins the two Februaries; its midpoint is where the star would have been in August if there were no parallax. The August position '
                 'lies to the left of and below the midpoint; the orange line from the midpoint to it is the parallax shift.', '\n'.join(s))


# --------------------------------------------------------------------------- RR Lyrae: a week of hourly points, and folded
def rr(phase):
    """A made-up RRab-like light curve: magnitude (bigger = fainter) against phase 0..1. Fast rise, slow fade."""
    p = phase % 1.0
    if p < 0.15: x = p / 0.15; return 0.95 - 0.95 * (1 - (1 - x) ** 2)   # rise to maximum at phase 0.15
    x = (p - 0.15) / 0.85; return 0.95 * (1 - (1 - x) ** 1.6) ** 0.9


def rrweek():
    W, H = 760, 330
    k = B.Kit('sarr')
    P = 0.47                                               # made up, and not M68's
    pts = []
    for night in range(7):
        for h in range(9):
            t = night + (h + 0.5) / 24 + 0.02 * ((night * 7 + h * 3) % 5)
            pts.append((t, 14.3 + rr(t / P) + 0.03 * math.sin(37 * t)))
    ch = C.Chart(k, 70, 30, 470, 250, (0, 7), (15.5, 14.1))
    s = [ch.axes(), ch.xticks([0, 1, 2, 3, 4, 5, 6, 7]), ch.xtitle('days since the first image', dy=38)]
    s.append(ch.ytitle('magnitude: brighter up', dx=22))
    s.append(ch.dots(pts, BLUE, r=2.6))
    s.append(k.label(70, 20, 'one image an hour, night after night', size='sm'))
    ch2 = C.Chart(k, 530, 30, 730, 250, (0, 1), (15.5, 14.1))
    s.append(ch2.axes() + ch2.xticks([0, 0.5, 1], ['0', '0.5', '1']) + ch2.xtitle('phase', dy=38))
    s.append(ch2.dots([((t / P) % 1.0, m) for t, m in pts], KEY, r=2.6))
    s.append(k.label(530, 20, 'the same points, folded on the period', size='sm'))
    s.append(k.note(W, H, 'a made-up star · no real period or magnitudes'))
    return k.svg(W, H, 'A week of hourly images of a pulsating star',
                 'Left: a made-up pulsating star’s magnitude against time over seven nights, brighter up. Each night gives a short run of points, one an hour, with gaps during the day; '
                 'the runs catch the star at different parts of its cycle, some rising steeply, some fading slowly. Right: the same points plotted against phase, the time since a maximum '
                 'as a fraction of the period. With the right period they all fall on one curve: a quick rise and a slow fade.', '\n'.join(s))


# --------------------------------------------------------------------------- Type Ia: the same candle at two distances
def sn(t):
    """A schematic Type Ia light curve in magnitudes below peak, t in days from peak."""
    if t < 0: return 0.012 * t * t
    if t < 30: return 0.105 * t - 0.0008 * t * t
    return 2.43 + 0.022 * (t - 30)


def snratio():
    W, H = 760, 310
    k = B.Kit('sasn')
    ch = C.Chart(k, 90, 30, 700, 250, (-18, 60), (16.5, 10.5))
    ts = [-15 + i * 0.5 for i in range(150)]
    s = [ch.axes(arrows=True), ch.xtitle('days from the peak', dy=24), ch.ytitle('magnitude: brighter up', dx=26)]
    s.append(ch.line([(t, 11.5 + sn(t)) for t in ts], 'ink'))
    s.append(ch.line([(t, 13.3 + sn(t)) for t in ts], KEY))
    s.append(k.label(ch.X(4), ch.Y(11.5) - 10, 'a supernova in a nearer galaxy', color='ink'))
    s.append(k.label(ch.X(33), ch.Y(12.4 + sn(33)) + 5, 'the same kind, farther away', color='key'))
    s.append(k.ray(ch.X(0), ch.Y(11.5) + 6, ch.X(0), ch.Y(13.3) - 6, 'ink', head='both', width=1.6))
    s.append(k.label(ch.X(0) - 10, (ch.Y(11.5) + ch.Y(13.3)) / 2 + 5, 'Δm', anchor='end'))
    s.append(k.note(W, H, 'schematic light curves · made-up magnitudes'))
    return k.svg(W, H, 'The same candle at two distances',
                 'Two schematic Type Ia supernova light curves, magnitude against days from the peak, brighter up. They have the same shape; the farther one lies lower, fainter by the same '
                 'amount at every point. A double arrow at the peaks marks that difference, delta m.', '\n'.join(s))


for name, fn in (('sa_aperture', aperture), ('sa_twofilter', twofilter), ('sa_redden', redden), ('sa_acen', acen),
                 ('sa_rrweek', rrweek), ('sa_snratio', snratio)):
    open(os.path.join(HERE, name + '.svg.html'), 'w', encoding='utf8').write(fn())
print('stars-a telescope-guide figures written')
