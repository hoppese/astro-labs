"""Figures for the stars-semester telescope guides, part 2 (helper stars-b, 2026-12-12): skynet-nebula-color.html,
skynet-spiral-galaxies.html, skynet-milky-way-rotation.html and skynet-galaxy-mass.html. Writes tools/guide/sb_<name>.svg.html.

  python3 tools/guide/skystars_b_figs.py      (or from tools/guide: python3 skystars_b_figs.py)

sb_lines     the bright lines of a glowing nebula on a strip of the visible spectrum, under broad B, V, R and narrow filters
sb_tilt      a spiral seen face-on and tilted: the long axis keeps the true diameter, the short one shrinks
sb_tangent   the Milky Way from above: a line of sight at longitude l and its tangent point, R = R0 sin l
sb_hi        a made-up 21 cm spectrum along one line of sight: several humps, and where the far edge is read
sb_m31       a tilted spiral with three radio pointings on its long axis, and three made-up spectra: the line moves side to side
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py. No figure shows a value the labs measure: the shapes and
numbers in the spectra are made up, and say so. The filter bands are approximate."""
import math, os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
KEY = '#d2691e'


def lab(k, x, y, t, **o): return k.label(x, y, t, **{'size': 'sm', **o})


# --------------------------------------------------------------------------- nebula lines and filters
def lines():
    W, H = 760, 300
    k = B.Kit('sbln')
    lo, hi = 380, 720
    x0, x1 = 50, 730
    X = lambda l: x0 + (l - lo) / (hi - lo) * (x1 - x0)
    s = []
    # broad filters as bands (approximate Johnson B, V and Cousins R half-power ranges)
    for nm, a, b, c, y in (('B', 395, 490, C.BLUE, 30), ('V', 505, 595, C.GREEN, 30), ('R', 570, 720, C.RED, 62)):
        s.append(f'<rect x="{f(X(a))}" y="{y}" width="{f(X(b) - X(a))}" height="22" rx="3" fill="{c}" fill-opacity="0.16" stroke="{c}" stroke-width="1"/>')
        s.append(k.label((X(a) + X(b)) / 2, y + 16, f'{nm} filter', size='sm', anchor='middle', color=c))
    s.append(lab(k, x0, 22, 'broad filters (approximate)', color='ink'))
    # the strip
    sy = 130
    s.append(C.spectrum_strip(k, x0, x1, sy, 30, lo, hi))
    s.append(f'<rect x="{x0}" y="{sy}" width="{x1 - x0}" height="30" fill="#000" fill-opacity="0.55"/>')
    L = [(486.1, 'hydrogen β', 0.5), (495.9, '', 0.45), (500.7, 'oxygen [O III]', 1.0), (656.3, 'hydrogen α', 1.0),
         (658.4, '', 0.5), (671.6, '', 0.4), (673.1, 'sulfur [S II]', 0.4)]
    for l, nm, w in L:
        s.append(f'<rect x="{f(X(l) - 1.4)}" y="{sy}" width="2.8" height="30" fill="{C.spectrum_rgb(l)}" fill-opacity="{0.45 + 0.55 * w}"/>')
    # line names below
    for l, nm, dx, anchor in ((486.1, 'hydrogen β 486', -4, 'end'), (500.7, '[O III] 496, 501', 4, 'start'),
                              (656.3, 'hydrogen α 656', -4, 'end'), (673.1, '[S II] 672, 673', 4, 'start')):
        s.append(k.leader(X(l), sy + 32, X(l) + dx * 3, sy + 52, dot=False) + lab(k, X(l) + dx * 3 + (2 if dx > 0 else -2), sy + 64, nm, anchor=anchor, color='ink'))
    s.append(lab(k, X(658.4) + 8, sy + 84, '[N II] 658 beside it', anchor='start'))
    # narrow filters
    ny = 248
    s.append(lab(k, x0, ny - 10, 'narrow filters', color='ink'))
    for l, nm, c in ((500.7, '[O III]', C.GREEN), (656.3, 'H α', C.RED), (672.4, '[S II]', '#8b1d12')):
        s.append(f'<rect x="{f(X(l) - 3.5)}" y="{ny}" width="7" height="22" fill="{c}" fill-opacity="0.35" stroke="{c}" stroke-width="1"/>')
    s.append(lab(k, X(500.7) + 10, ny + 16, '[O III]', color='ink') + lab(k, X(656.3) - 10, ny + 16, 'H α', anchor='end', color='ink')
             + lab(k, X(672.4) + 10, ny + 16, '[S II]', color='ink'))
    for l in (400, 450, 500, 550, 600, 650, 700):
        s.append(k.label(X(l), sy - 6, str(l), size='xs', anchor='middle'))
    s.append(k.note(W, H, 'wavelengths in nm · filter edges approximate'))
    return k.svg(W, H, 'A nebula’s bright lines and the filters that catch them',
                 'A strip of the visible spectrum from 380 to 720 nanometers, dark except for the bright lines a glowing nebula gives out: '
                 'hydrogen beta at 486, oxygen [O III] at 496 and 501, hydrogen alpha at 656 with nitrogen [N II] at 658 beside it, and sulfur [S II] at 672 and 673. '
                 'Above, the approximate ranges of the broad B, V and R filters: hydrogen beta falls in B, the oxygen lines at the blue edge of V, hydrogen alpha, '
                 'nitrogen and sulfur all in R. Below, narrow filters a few nanometers wide, one on each of [O III], hydrogen alpha and [S II].', '\n'.join(s))


# --------------------------------------------------------------------------- a spiral, face-on and tilted
def spiral_d(cx, cy, R, q, rot, arm, nturn=1.15):
    """One arm of a logarithmic spiral drawn in a disc of radius R, squashed by q along y, turned by rot degrees."""
    pts = []
    for i in range(80):
        t = i / 79 * nturn * 2 * math.pi
        r = R * 0.16 * math.exp(t / (nturn * 2 * math.pi) * math.log(1 / 0.16))
        a = t + arm
        x, y = r * math.cos(a), r * math.sin(a) * q
        c, sn = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        pts.append((cx + x * c - y * sn, cy - (x * sn + y * c)))
    return C.pp(pts)


def disc(k, cx, cy, R, q, rot, gid):
    s = (f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#fff3d6"/><stop offset="0.22" stop-color="#f0d9a8" stop-opacity="0.95"/>'
         f'<stop offset="0.6" stop-color="#9fb0e0" stop-opacity="0.45"/><stop offset="1" stop-color="#9fb0e0" stop-opacity="0"/></radialGradient></defs>'
         f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(R)}" ry="{f(R * q)}" transform="rotate({f(-rot)} {f(cx)} {f(cy)})" fill="url(#{gid})"/>')
    for arm in (0, math.pi):
        s += f'<path d="{spiral_d(cx, cy, R * 0.95, q, rot, arm)}" fill="none" stroke="#c9d6ff" stroke-opacity="0.85" stroke-width="3.2" stroke-linecap="round"/>'
    return s


def tilt():
    W, H = 760, 290
    k = B.Kit('sbtl')
    s = [C.sky_box(k, 20, 20, 720, 200, stars=40, seed=7)]
    R = 78
    s.append(disc(k, 190, 120, R, 1.0, 0, k.id('g')))
    s.append(disc(k, 540, 120, R, 0.42, 0, k.id('g')))
    s.append(k.label(190, 212, 'face-on', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.label(540, 212, 'tilted', size='sm', anchor='middle', color='onsky', halo=False))
    # long axis and short axis on the tilted one
    s.append(k.ray(540 - R, 120, 540 + R, 120, 'key', head='both'))
    s.append(k.ray(540, 120 - R * 0.42, 540, 120 + R * 0.42, 'onbody', head='none'))
    s.append(k.bracket(540 - R, 232, 540 + R, 232, off=0, label='long axis: the true width, as an angle', lo=-16, color='key'))
    s.append(k.ray(190 - R, 120, 190 + R, 120, 'key', head='both'))
    s.append(k.bracket(190 - R, 232, 190 + R, 232, off=0, label='the same width', lo=-16, color='key'))
    s.append(k.label(640, 70, 'short axis', size='sm', color='onsky', halo=False) + k.leader(636, 74, 545, 98))
    s.append(k.note(W, H, 'a made-up spiral · the arms drawn simply'))
    return k.svg(W, H, 'A spiral galaxy face-on and tilted',
                 'Two copies of the same made-up spiral galaxy on a dark sky: on the left seen face-on, a round disk with two arms; on the right tilted, '
                 'squashed into an oval. An orange arrow across each shows the long axis, which has the same length in both: tilting shortens only the short axis.', '\n'.join(s))


# --------------------------------------------------------------------------- tangent point
def tangent():
    W, H = 760, 420
    k = B.Kit('sbtp')
    gx, gy, R0 = 470, 192, 150
    l = 38.0
    sx, sy = gx, gy + R0
    s = []
    s.append(f'<circle cx="{gx}" cy="{gy}" r="{R0 + 26}" fill="#9fb0e0" fill-opacity="0.10" stroke="none"/>')
    s.append(k.orbit(gx, gy, R0, arrow=-20, dir=-1))
    Rt = R0 * math.sin(math.radians(l))
    s.append(f'<circle cx="{gx}" cy="{gy}" r="{f(Rt)}" {C.stroke("muted", 1.1, "4 5")}/>')
    s.append(f'<circle cx="{gx}" cy="{gy}" r="9" fill="#f0d9a8" stroke="#000" stroke-opacity="0.25"/>')
    s.append(lab(k, gx + 14, gy - 12, 'center of the Milky Way', color='ink'))
    # seen from the north: the direction to the center is up, and longitude l turns to the left (the way the Sun moves)
    a = math.radians(90 + l)
    L = 330
    ex, ey = sx + L * math.cos(a), sy - L * math.sin(a)
    s.append(k.ray(sx, sy, ex, ey, 'sight'))
    s.append(lab(k, ex + 4, ey - 8, 'your line of sight'))
    s.append(k.ray(sx, sy, gx, gy, 'guide'))
    s.append(k.arc(sx, sy, 46, 90, 90 + l, kind='key', label='l', lr=58))
    d = R0 * math.cos(math.radians(l))
    tx, ty = sx + d * math.cos(a), sy - d * math.sin(a)
    s.append(k.ray(gx, gy, tx, ty, 'line'))
    s.append(k.rightAngle(tx, ty, math.degrees(math.atan2(-(gy - ty), gx - tx)), 90 + l + 180, s=9))
    s.append(k.label((gx + tx) / 2 + 6, (gy + ty) / 2 - 8, 'R', italic=True))
    s.append(k.label(gx + 10, gy + 122, 'R₀', italic=True))
    vx, vy = math.cos(a), -math.sin(a)
    s.append(k.ray(tx, ty, tx + 62 * vx, ty + 62 * vy, 'key'))
    s.append(lab(k, tx - 22, ty + 22, 'the gas here moves along', anchor='end', color='ink'))
    s.append(lab(k, tx - 22, ty + 38, 'your line of sight', anchor='end', color='ink'))
    s.append(f'<circle cx="{f(tx)}" cy="{f(ty)}" r="5" fill="{KEY}" stroke="#fffdf8" stroke-width="1.4"/>')
    s.append(lab(k, tx + 14, ty + 18, 'tangent point', color='ink'))
    s.append(k.sun(sx, sy, 9))
    s.append(lab(k, sx + 14, sy + 22, 'the Sun, moving left', color='ink'))
    s.append(k.label(150, 380, 'R = R₀ × s', size='md', anchor='middle', color='key'))
    s.append(k.note(W, H, 'seen from the north · the galaxy turns clockwise · not to scale'))
    return k.svg(W, H, 'The tangent point',
                 'The Milky Way seen from the north, turning clockwise, with its center in the middle and the Sun on a circle of radius R-nought below it. A dashed line of sight leaves the Sun '
                 'at an angle l to the left of the direction to the center. The point on that line nearest the center is the tangent point, at a distance R from the center, '
                 'with a right angle between R and the line of sight, so R equals R-nought times the number s for that longitude. An orange arrow at the tangent point shows that gas on a circular '
                 'orbit there moves straight along the line of sight, away from us.', '\n'.join(s))


# --------------------------------------------------------------------------- a made-up 21 cm profile
def hi():
    W, H = 760, 300
    k = B.Kit('sbhi')
    ch = C.Chart(k, 80, 30, 720, 230, (-40, 160), (0, 1.15))
    g = lambda x, m, w, a: a * math.exp(-0.5 * ((x - m) / w) ** 2)
    def prof(v):
        r = g(v, 2, 9, 1.0) + g(v, 32, 12, 0.55) + g(v, 70, 14, 0.42) + g(v, 104, 9, 0.30)
        r += 0.018 * math.sin(v * 1.7) + 0.012 * math.sin(v * 4.1 + 1)
        return r
    s = [ch.grid(ys=[0]), ch.axes()]
    s.append(ch.fn(prof, -40, 160, n=500, c='ink', w=1.8))
    edge = 114.6
    s.append(ch.guide(x=edge, c='key'))
    s.append(lab(k, ch.X(edge) + 8, ch.Y(0.62), 'the far edge: read here,', color='key'))
    s.append(lab(k, ch.X(edge) + 8, ch.Y(0.62) + 16, 'where the last hump has', color='key'))
    s.append(lab(k, ch.X(edge) + 8, ch.Y(0.62) + 32, 'fallen halfway to the noise', color='key'))
    s.append(lab(k, ch.X(2) + 12, ch.Y(1.02), 'gas near the Sun', color='ink'))
    s.append(lab(k, ch.X(48), ch.Y(0.66), 'gas farther along the line', anchor='middle'))
    s.append(ch.xticks([-40, 0, 40, 80, 120, 160]))
    s.append(ch.xtitle('velocity away from us (km/s)', dy=40))
    s.append(lab(k, ch.x0 - 10, ch.y0 + 4, 'signal', anchor='end'))
    s.append(k.note(W, H, 'a made-up spectrum'))
    return k.svg(W, H, 'Reading the far edge of a hydrogen line',
                 'A made-up 21 centimeter spectrum: signal against velocity away from us, from minus 40 to 160 kilometers per second. A tall hump near zero is gas near the Sun; '
                 'smaller humps at higher velocities are gas farther along the line of sight. The last hump falls to the noise at about 120; an orange dotted line marks where it '
                 'has fallen halfway, the place to read the far edge.', '\n'.join(s))


# --------------------------------------------------------------------------- Andromeda: three pointings
def m31():
    W, H = 760, 330
    k = B.Kit('sbm3')
    s = [C.sky_box(k, 20, 20, 330, 280, stars=30, seed=3)]
    cx, cy, R, q, rot = 185, 160, 140, 0.30, 52   # long axis turned up to the right
    s.append(disc(k, cx, cy, R, q, rot, k.id('g')))
    pts = {}
    for nm, t in (('A', -0.62), ('center', 0), ('B', 0.62)):
        x, y = cx + t * R * math.cos(math.radians(rot)), cy - t * R * math.sin(math.radians(rot))
        pts[nm] = (x, y)
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="26" fill="none" stroke="#ffd27a" stroke-width="1.6" stroke-dasharray="5 4"/>')
    s.append(k.label(pts['A'][0] - 30, pts['A'][1] + 30, 'A', size='md', anchor='end', color='onsky', halo=False))
    s.append(k.label(pts['B'][0] + 30, pts['B'][1] - 18, 'B', size='md', color='onsky', halo=False))
    s.append(k.label(pts['center'][0] + 34, pts['center'][1] + 18, 'center', size='sm', color='onsky', halo=False))
    s.append(k.label(185, 290, 'dashed circles: the radio beam', size='sm', anchor='middle', color='onsky', halo=False))
    # three made-up spectra
    x0, x1 = 420, 730
    g = lambda x, m, w, a: a * math.exp(-0.5 * ((x - m) / w) ** 2)
    rows = (('A', 60, 0.62), ('center', 120, 0.5), ('B', 180, 0.38))
    vx = lambda t: x0 + t * (x1 - x0)
    for i, (nm, y, m) in enumerate(rows):
        base = y + 32
        pts2 = []
        for j in range(201):
            t = j / 200
            sig = g(t, 0.12, 0.018, 1.0) + g(t, m, 0.05 if nm == 'center' else 0.035, 0.45 if nm == 'center' else 0.6)
            pts2.append((vx(t), base - 34 * sig))
        s.append(f'<path d="{C.pp(pts2)}" {C.stroke("ink", 1.6)}/>')
        s.append(f'<line x1="{x0}" y1="{base}" x2="{x1}" y2="{base}" {C.stroke("muted", 0.8)}/>')
        s.append(lab(k, x0 - 8, base - 4, nm, anchor='end', color='ink'))
        s.append(f'<line x1="{f(vx(m))}" y1="{base - 30}" x2="{f(vx(m))}" y2="{base + 4}" {C.stroke("key", 1.4, "3 3")}/>')
    s.append(lab(k, vx(0.12), 50, 'our own gas', anchor='middle'))
    s.append(k.ray(x0, 262, x1, 262, 'line', head='end'))
    s.append(lab(k, (x0 + x1) / 2, 282, 'frequency (made-up scale)', anchor='middle'))
    s.append(k.note(W, H, 'made-up spectra · the galaxy drawn simply'))
    return k.svg(W, H, 'Three pointings along a tilted spiral',
                 'Left: a tilted spiral galaxy on a dark sky, with three dashed circles showing where the radio telescope points: at one end of the long axis (A), '
                 'at the center, and at the other end (B). Right: three made-up spectra, one for each pointing. Each has a tall line from our own Milky Way’s gas at the '
                 'same place, and the galaxy’s line, which sits at a different velocity at A, at the center and at B: one end is shifted one way from the center, '
                 'the other end the other way.', '\n'.join(s))


for name, fn in (('sb_lines', lines), ('sb_tilt', tilt), ('sb_tangent', tangent), ('sb_hi', hi), ('sb_m31', m31)):
    open(os.path.join(HERE, name + '.svg.html'), 'w', encoding='utf8').write(fn())
print('stars-b figures written')
