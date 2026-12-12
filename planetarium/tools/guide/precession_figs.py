"""Figures for guide/precession-pole.html: the Earth's axis sweeping round a cone like a spinning top's (from the side), and the
equinox point sliding west along the ecliptic, so a star's ecliptic longitude grows. Angles are not to scale and carry no lab values.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md)."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


def cone():
    """The Earth with its axis tilted from the line square to its orbit. The axis keeps its tilt but slowly swings round that line,
    tracing a cone; its north end draws a circle on the sky round the ecliptic pole. Ghost axes show where it points at other times."""
    W, H = 760, 380
    k = B.Kit('pc1')
    ex, ey, re = 300, 250, 62
    tilt = 26
    t = math.radians(tilt)
    L = 200
    s = [k.ray(40, ey, W - 200, ey, 'sight')]
    s.append(k.label(ex + re + 14, ey + 20, 'the plane of the Earth\'s orbit (the ecliptic)', size='sm'))
    # the cone: an ellipse (the circle seen at a slant) at the top
    top = ey - L * math.cos(t); rx = L * math.sin(t); ry = rx * 0.28
    s.append(f'<ellipse cx="{ex}" cy="{f(top)}" rx="{f(rx)}" ry="{f(ry)}" {B._stroke("key", 2)} stroke-dasharray="5 4"/>')
    s.append(k.ray(ex, ey + 90, ex, top - 40, 'guide'))
    s.append(k.label(ex + 6, top - 44, 'to the ecliptic pole (square to the orbit)', size='sm'))
    for ph in (200, 250, 330):
        p = math.radians(ph); tx, ty = ex + rx * math.cos(p), top + ry * math.sin(p)
        s.append(k.ray(ex, ey, tx, ty, 'guide', width=1.2))
    s.append(k.earth(ex, ey, re, lat=0, lon=-60, rot=-tilt))
    ax, ay = math.sin(t), -math.cos(t)
    s.append(f'<line x1="{f(ex - (re + 40) * ax)}" y1="{f(ey - (re + 40) * ay)}" x2="{f(ex + rx)}" y2="{f(top)}" {B.paint("stroke", "ink")} stroke-width="2.6" stroke-linecap="round"/>')
    s.append(k.label(ex + rx + 8, top - 4, 'the axis now') + k.label(ex + rx + 8, top + 13, 'points near today\'s pole star', size='sm'))
    s.append(k.arc(ex, ey, re + 10, 90, 90 - tilt, kind='key'))
    s.append(k.label(ex + 4, ey - re - 16, 'tilt', color='key'))
    # the slow swing round the cone, along its near (lower) edge, toward the left
    p0, p1 = math.radians(60), math.radians(130)
    pts = [(ex + (rx + 6) * math.cos(p0 + (p1 - p0) * i / 20), top + (ry + 6) * math.sin(p0 + (p1 - p0) * i / 20)) for i in range(21)]
    (xa, ya), (xb, yb) = pts[-2], pts[-1]
    s.append(k.path('M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts[:-1]), 'ink', end=(xb, yb, math.degrees(math.atan2(-(yb - ya), xb - xa)))))
    s.append(k.label(ex - rx - 12, top + 4, 'the axis swings slowly round:', size='sm', anchor='end')
             + k.label(ex - rx - 12, top + 20, 'once in many thousands of years', size='sm', anchor='end'))
    # the daily spin: counterclockwise seen from above the north end, so toward us across the front of the globe
    q0, q1 = math.radians(200), math.radians(340)
    yb_ = ey + re + 18
    sp = [(ex + 30 * math.cos(q0 + (q1 - q0) * i / 20), yb_ - 9 * math.sin(q0 + (q1 - q0) * i / 20)) for i in range(21)]
    (xa, ya), (xb, yb) = sp[-2], sp[-1]
    s.append(k.path('M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in sp[:-1]), 'ink', end=(xb, yb, math.degrees(math.atan2(-(yb - ya), xb - xa)))))
    s.append(k.label(ex + 40, yb_ + 16, 'the daily spin', size='sm'))
    s.append(k.note(W, H, 'from the side · not to scale'))
    return k.svg(W, H, 'The axis sweeps round a cone',
                 'The Earth with its axis tilted from the line square to its orbit, the direction of the ecliptic pole. Over thousands of years the axis keeps the same tilt but swings slowly round that line, like the axis of a spinning top, so its north end traces a circle on the sky round the ecliptic pole (dashed orange). Whichever bright star lies near the axis\'s current place on that circle is the pole star of the time.',
                 '\n'.join(s))


def equinox():
    """A strip of sky facing south (east on the left). The ecliptic (yellow) and the celestial equator (blue) cross at the autumn equinox
    point; a star's ecliptic longitude is counted eastward along the ecliptic. The crossing point slides slowly west, so the star's
    distance east of an older crossing point keeps changing. Two crossing points are drawn, earlier and later, at made-up places: the star (west of both) is nearer the later one."""
    W, H = 760, 300
    k = B.Kit('pc2')
    y0 = 160
    tilt = math.radians(18)                         # the angle between equator and ecliptic, exaggerated
    ECL, EQU = '#d9a400', '#3f78c4'
    s = [f'<line x1="30" y1="{y0}" x2="{W - 30}" y2="{y0}" stroke="{ECL}" stroke-width="2.4"/>']
    s.append(k.label(34, y0 + 22, 'the ecliptic', size='sm', color='#b38600'))
    for xc, lab, op in ((330, 'the equinox, earlier', 0.45), (470, 'the equinox, later', 1)):
        dx = 200
        s.append(f'<g opacity="{op}"><line x1="{xc - dx}" y1="{f(y0 - dx * math.tan(tilt))}" x2="{xc + dx}" y2="{f(y0 + dx * math.tan(tilt))}" stroke="{EQU}" stroke-width="2.2"/>'
                 f'<circle cx="{xc}" cy="{y0}" r="5" {B.paint("fill", "ink")}/>{k.label(xc, y0 + 40, lab, size="sm", anchor="middle")}</g>')
    s.append(k.label(130, y0 - 200 * math.tan(tilt) - 26, 'the celestial equator', size='sm', color=EQU))
    s.append(k.arrow(345, y0 - 60, 455, y0 - 60, 'key'))
    s.append(k.label(400, y0 - 70, 'slides west, very slowly', size='sm', anchor='middle', color='key'))
    xs = 600
    s.append(k.star(xs, y0 + 18, 6, temp=7000))
    s.append(k.label(xs + 14, y0 + 24, 'a star'))
    for xc, yy, op in ((330, 240, 0.45), (470, 268, 1)):
        s.append(f'<g opacity="{op}">{k.bracket(xc, yy, xs, yy, off=0)}</g>')
    s.append(k.label(xs + 10, 244, 'gap then', size='sm') + k.label(xs + 10, 272, 'gap later', size='sm'))
    s.append(k.label(34, 24, '← east', size='sm') + k.label(W - 34, 24, 'west →', size='sm', anchor='end'))
    s.append(k.note(W, H, 'looking south · the angles and the shift made up and exaggerated · not to scale'))
    return k.svg(W, H, 'The equinox point slides west',
                 'A strip of sky looking south, east on the left and west on the right. The ecliptic, the Sun\'s yearly path, crosses the celestial equator at the autumn equinox point. Ecliptic longitude is counted along the ecliptic, eastward, from the spring equinox, so the autumn equinox point is at 180 degrees. Because the Earth\'s axis precesses, the equator, and with it the crossing point, slides slowly west along the ecliptic. A star that stays put therefore has a different longitude at different times: the gap between the star and the equinox changes.',
                 '\n'.join(s))


for name, fn in (('pc_cone', cone), ('pc_equinox', equinox)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('precession figures written')
