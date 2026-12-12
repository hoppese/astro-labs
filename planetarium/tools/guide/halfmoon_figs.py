"""Figures for guide/half-moon.html: the Sun-Earth-Moon right triangle at the exact half Moon (from above); the same angle as seen in
the sky (what the angle tool measures); and how the answer 1 / cos(angle) runs away as the angle nears 90 degrees.
Not to scale on purpose: drawn to scale the triangle is a sliver, and it would hand over the angle.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). Built here in the kit's style because the kit has none yet:
the sky box, and the chart's axes, ticks and curve."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
ONSKY = '#c9d3df'


def triangle():
    W, H = 760, 300
    k = B.Kit('hm1')
    ex, ey = 90, 245
    th = math.radians(68)                         # drawn angle (the real one is far closer to 90 degrees)
    dM = 175; dS = dM / math.cos(th)
    mx, my = ex + dM * math.cos(th), ey - dM * math.sin(th)
    sx, sy = ex + dS, ey
    s = []
    s.append(k.ray(ex, ey, mx, my, 'line') + k.ray(ex, ey, sx, sy, 'line'))
    # sunlight from the Sun to the Moon
    L = math.hypot(sx - mx, sy - my); bx, by = (sx - mx) / L, (sy - my) / L
    s.append(k.ray(sx - bx * 44, sy - by * 44, mx + bx * 22, my + by * 22, 'light'))
    # the right angle at the Moon
    ax, ay = (ex - mx) / dM, (ey - my) / dM
    s.append(k.rightAngle(mx, my, math.degrees(math.atan2(-ay, ax)), math.degrees(math.atan2(-by, bx)), s=24))
    # the angle at the Earth
    s.append(k.arc(ex, ey, 46, 0, math.degrees(th), kind='key'))
    s.append(k.label(ex + 46 * math.cos(th / 2) + 10, ey - 46 * math.sin(th / 2) + 6, 'θ', color='key'))
    # bodies
    s.append(k.earth(ex, ey, 16, lat=90, lon=0, sun=0) + k.label(ex, ey + 3.5, 'NP', size=10, anchor='middle', color='white', halo='dark', weight=700))
    s.append(k.label(ex, ey + 38, 'Earth', anchor='middle'))
    s.append(k.moon(mx, my, 17, top=True, sun=math.degrees(math.atan2(-by, bx))))
    s.append(k.label(mx - 26, my - 6, 'Moon,', anchor='end') + k.label(mx - 26, my + 11, 'exactly half lit', size='sm', anchor='end'))
    s.append(k.sun(sx, sy, 38) + k.label(sx, sy - 50, 'Sun', anchor='middle'))
    # side labels
    s.append(f'<g transform="translate({f((ex + mx) / 2 - 12)},{f((ey + my) / 2)}) rotate({f(-math.degrees(th))})">{k.label(0, 0, "Moon’s distance", size="sm", anchor="middle")}</g>')
    s.append(k.label((ex + sx) / 2, ey + 22, 'Sun’s distance', size='sm', anchor='middle'))
    s.append(k.label((mx + sx) / 2 + 14, (my + sy) / 2 - 10, 'sunlight: the Moon’s half facing the Sun is lit', size='sm'))
    s.append(k.note(W, H, 'looking down on the North Pole (NP) · not to scale: the real θ is much closer to 90°'))
    return k.svg(W, H, 'The right triangle at the half Moon',
                 'Seen from above the North Pole: the Earth, the Moon and the Sun. When the Moon is exactly half lit, the line from the Moon to the Earth and the line from the Moon to the Sun meet at a right angle. The angle at the Earth, between the Moon and the Sun, is theta, in orange.',
                 '\n'.join(s))


def sky():
    W, H = 760, 210
    k = B.Kit('hm2')
    cy, r = 100, 34
    mx, sx = 170, 590
    s = [f'<rect x="0" y="0" width="{W}" height="{H - 28}" rx="10" fill="#0b1422"/>']
    s.append(k.moon(mx, cy, r, sun=0, lit=0.5, earthshine=True))
    s.append(k.sun(sx, cy, r))
    s.append(f'<line x1="{mx}" y1="{cy}" x2="{sx}" y2="{cy}" stroke="{ONSKY}" stroke-width="1.4" stroke-dasharray="5 4"/>')
    s.append(f'<circle cx="{mx}" cy="{cy}" r="3" fill="{ONSKY}"/><circle cx="{sx}" cy="{cy}" r="3" fill="#5a4300"/>')
    s.append(k.label((mx + sx) / 2, cy - 12, 'θ, center to center', anchor='middle', color='onsky', halo=False))
    s.append(k.label(mx, cy + r + 24, 'half Moon: a straight edge,', size='sm', anchor='middle', color='onsky', halo=False)
             + k.label(mx, cy + r + 40, 'lit side toward the Sun', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.label(sx, cy + r + 24, 'Sun', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.note(W, H, 'not to scale: in the sky the two are about a quarter of the way round the sky apart'))
    return k.svg(W, H, 'The angle in the sky',
                 'In the sky: the half Moon on the left, its lit half facing the Sun on the right. The angle tool measures from the center of the Moon to the center of the Sun; that angle is theta.',
                 '\n'.join(s))


def runaway():
    W, H = 760, 320
    k = B.Kit('hm3')
    x0, x1, y0, y1 = 90, 690, 260, 30            # plot box: x from 80 to 90 degrees, y from 0 to 100
    X = lambda a: x0 + (a - 80) / 10 * (x1 - x0)
    Y = lambda v: y0 - v / 100 * (y0 - y1)
    s = [f'<rect x="{f(X(89))}" y="{y1}" width="{f(X(90) - X(89))}" height="{y0 - y1}" fill="#d2691e" fill-opacity="0.12"/>']
    for v in range(0, 101, 20):
        s.append(f'<line x1="{x0}" y1="{f(Y(v))}" x2="{x1}" y2="{f(Y(v))}" stroke="#d8d2c4" style="stroke:var(--rule,#d8d2c4)" stroke-width="1"/>'
                 + k.label(x0 - 8, Y(v) + 4, str(v), size='sm', anchor='end', halo=False))
    for a in range(80, 91, 2):
        s.append(k.ray(X(a), y0, X(a), y0 + 5, 'line') + k.label(X(a), y0 + 20, f'{a}°', size='sm', anchor='middle', halo=False))
    s.append(k.ray(x0, y0, x1, y0, 'line') + k.ray(x0, y0, x0, y1, 'line'))
    pts = []
    a = 80.0
    while True:
        v = 1 / math.cos(math.radians(a))
        if v > 100: break
        pts.append((X(a), Y(v))); a += 0.02
    s.append(f'<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + f'" {B._stroke("ink", 2.4)}/>')
    s.append(k.arrow(pts[-1][0], pts[-1][1] + 2, pts[-1][0] + 2, y1 - 14))
    s.append(k.label(pts[-1][0] - 10, y1 - 4, 'off the chart, and without limit, as θ nears 90°', size='sm', anchor='end'))
    va = 1 / math.cos(math.radians(87))
    s.append(f'<circle cx="{f(X(87))}" cy="{f(Y(va))}" r="5" {B.paint("fill", "ink")}/>'
             + k.label(X(87) - 10, Y(va) - 10, 'Aristarchus: 87° gives about 19', anchor='end'))
    s.append(k.label((X(89) + X(90)) / 2, y0 - 10, 'the last degree', size='sm', anchor='middle', color='key'))
    s.append(k.label((x0 + x1) / 2, H - 6, 'θ, the angle from the Moon to the Sun', size='sm', anchor='middle'))
    s.append(f'<g transform="translate(22,{(y0 + y1) / 2}) rotate(-90)">{k.label(0, 0, "Sun’s distance over the Moon’s", size="sm", anchor="middle")}</g>')
    return k.svg(W, H, 'How the answer runs away near 90 degrees',
                 'A graph of the Sun\'s distance divided by the Moon\'s, which is one over the cosine of theta, for theta from 80 to 90 degrees. It rises slowly at first and then shoots up without limit as theta approaches 90 degrees; the last degree is shaded. Aristarchus\'s 87 degrees gives about 19.',
                 '\n'.join(s))


for name, fn in (('hm_triangle', triangle), ('hm_sky', sky), ('hm_runaway', runaway)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('half-moon figures written')
