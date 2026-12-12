"""Figures for guide/months.html: why the month from full Moon to full Moon (synodic) is longer than the month from star to star
(sidereal), seen from above the North Pole; and the 'lapping' picture that ties the synodic month and the lunar day together.
Sizes and angles are not to scale (the Earth's step round the Sun is exaggerated); no figure gives a measured value.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md)."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


def arc(cx, cy, r, a0, a1, n=40):
    """Points of a counterclockwise arc (math angles, radians; screen y down)."""
    return 'M' + ' L'.join(f'{f(cx + r*math.cos(a0 + (a1-a0)*i/n))},{f(cy - r*math.sin(a0 + (a1-a0)*i/n))}' for i in range(n + 1))


def earth(k, x, y, r, sun=None):
    """The Earth from above the North Pole, with NP on the pole."""
    return (k.earth(x, y, r, lat=90, lon=0, sun=sun)
            + k.label(x, y + 3.5, 'NP', size=10, anchor='middle', color='white', halo='dark', weight=700))


def months():
    """The Sun on the left, the Earth at two places on its orbit one sidereal month apart (the step exaggerated). At the start the
    Moon is full (opposite the Sun) and lined up with a far-off star. One sidereal month later the Moon is lined up with the same
    star again, but it is not yet opposite the Sun: it must go a little farther (orange) to be full again."""
    W, H = 760, 525
    k = B.Kit('mo1')
    sx, sy, RO = 100, 370, 440
    step = math.radians(30)                        # the Earth's step in a month, exaggerated (really about 27 degrees)
    sd = math.degrees(step)
    rm = 84                                        # the Moon's orbit round the Earth, hugely exaggerated
    A = (sx + RO, sy)
    B_ = (sx + RO*math.cos(step), sy - RO*math.sin(step))
    s = []
    # the Earth's orbit, and the angle it moves through
    s.append(k.path(arc(sx, sy, RO, math.radians(-14), math.radians(44), 80), 'orbit'))
    s.append(k.arc(sx, sy, RO - 50, 9, sd - 9, kind='ink', head=True))
    lx, ly = sx + (RO - 62)*math.cos(step/2), sy - (RO - 62)*math.sin(step/2)
    s.append(k.label(lx, ly, 'the Earth moves on round the Sun', size='sm', anchor='end'))
    s.append(k.arc(sx, sy, 58, 0, sd) + k.label(sx + 66, sy - 14, 'α', color='key'))
    s.append(k.ray(sx, sy, *A, 'guide') + k.ray(sx, sy, *B_, 'guide'))
    s.append(k.sun(sx, sy, 34) + k.label(sx, sy + 60, 'Sun', anchor='middle'))
    for (ex, ey), toward_sun in ((A, 180), (B_, 180 + sd)):
        s.append(k.orbit(ex, ey, rm))
        # the direction of a far-off star: the same direction from both places
        s.append(k.ray(ex + 20, ey, W - 42, ey, 'sight') + k.star(W - 30, ey, 4.5, temp=5800))
        s.append(earth(k, ex, ey, 17, sun=toward_sun))
    s.append(k.label(A[0], A[1] + rm + 22, 'the Earth today', size='sm', anchor='middle'))
    s.append(k.label(B_[0] - rm - 10, B_[1] - 18, 'the Earth', size='sm', anchor='end')
             + k.label(B_[0] - rm - 10, B_[1] - 2, '1 sidereal month later', size='sm', anchor='end'))
    s.append(k.label(W - 48, A[1] - 10, 'to a far-off star', size='sm', anchor='end'))
    s.append(k.label(W - 48, B_[1] - 10, 'to the same star', size='sm', anchor='end'))
    # the Moon: full today (opposite the Sun, lined up with the star)
    s.append(k.moon(A[0] + rm, A[1], 10, top=True, sun=180))
    s.append(k.label(A[0] + rm + 4, A[1] + 28, 'full Moon', size='sm'))
    # one sidereal month later: lined up with the star again, not yet opposite the Sun
    m1 = (B_[0] + rm, B_[1])
    sun_dir = lambda x, y: math.degrees(math.atan2(-(sy - y), sx - x))
    s.append(f'<g opacity="0.55">{k.moon(*m1, 10, top=True, sun=sun_dir(*m1))}</g>')
    s.append(k.label(m1[0] + 4, m1[1] + 28, 'back by the same star,', size='sm')
             + k.label(m1[0] + 4, m1[1] + 44, 'but not yet full', size='sm'))
    # the line from the Sun through the Earth, out to where the Moon is full again
    m2 = (B_[0] + rm*math.cos(step), B_[1] - rm*math.sin(step))
    ox, oy = B_[0] + (rm + 40)*math.cos(step), B_[1] - (rm + 40)*math.sin(step)
    s.append(k.ray(B_[0] + 17*math.cos(step), B_[1] - 17*math.sin(step), ox, oy, 'guide'))
    s.append(k.arc(B_[0], B_[1], rm + 16, 3, sd - 2, kind='key', head=True))
    s.append(k.moon(*m2, 10, top=True, sun=sun_dir(*m2)))
    s.append(k.label(m2[0] + 30, m2[1] - 22, 'full again: 1 synodic month', size='sm'))
    s.append(k.arc(B_[0], B_[1], 44, 0, sd) + k.label(B_[0] + 50, B_[1] - 8, 'α', color='key'))
    # the Moon's motion round the Earth
    s.append(k.arc(A[0], A[1], rm + 12, 30, 80, kind='ink', head=True))
    s.append(k.label(A[0] + 30, A[1] - rm - 22, 'the Moon goes round the Earth', size='sm'))
    s.append(k.note(W, H, 'looking down on the North Pole (NP) · the Earth’s step and the Moon’s orbit exaggerated · not to scale'))
    return k.svg(W, H, 'Sidereal month and synodic month',
                 'Seen from above the North Pole. The Sun is on the left; the Earth moves counterclockwise round it. At the start the Moon is full, on the far side of the Earth from the Sun, and lined up with a far-off star. One sidereal month later the Earth has moved on round the Sun. The Moon is lined up with the same far-off star again, but it is not yet opposite the Sun, so it must go a little farther round the Earth before it is full again: that is the synodic month.',
                 '\n'.join(s))


def laps():
    """Two panels, both from above the North Pole with the Earth in the middle. Left: the Sun and the Moon start together; both move
    counterclockwise against the stars, the Moon much faster; the Moon catches the Sun again after one full lap and a bit more
    (one synodic month). Right: your meridian and the Moon start together; the turning Earth carries the meridian round much faster
    than the Moon moves; it catches the Moon again after one full turn and a bit more (one lunar day)."""
    W, H = 760, 405
    k = B.Kit('mo2')
    d = math.radians(42)                            # the slow one's step, exaggerated
    s = []

    def panel(cx, title, slow, fast_lab, slow_lab, catch, person):
        cy, R = 200, 112
        a0 = math.radians(90)
        s.append(k.label(cx, 24, title, anchor='middle'))
        s.append(k.orbit(cx, cy, R))
        # the slow one: a short arc along the ring
        s.append(k.arc(cx, cy, R + 14, math.degrees(a0 + 0.05), math.degrees(a0 + d - 0.05), kind='light', head=True))
        # the fast one: a spiral, one full lap then the bit more (orange)
        r0, r1 = 44, 92
        tot = 2*math.pi + d
        def sp(t0, t1, n):
            pts = []
            for i in range(n + 1):
                t = t0 + (t1 - t0)*i/n; rr = r0 + (r1 - r0)*t/tot
                pts.append((cx + rr*math.cos(a0 + t), cy - rr*math.sin(a0 + t)))
            return pts
        dpath = lambda pts: 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts)
        s.append(k.path(dpath(sp(0.08, 2*math.pi, 120)), 'ink'))
        tail = sp(2*math.pi, tot - 0.03, 14)
        (xa, ya), (xb, yb) = tail[-2], tail[-1]
        s.append(k.path(dpath(tail[:-1]), 'key', end=(xb, yb, math.degrees(math.atan2(-(yb - ya), xb - xa)))))
        s.append(earth(k, cx, cy, 22))
        if person:          # the person standing at the top of the Earth, the meridian overhead
            s.append(k.observer(cx, cy - 22, h=30))
        # start: both together at the top; finish: the slow one's new place
        bx, by = cx + R*math.cos(a0), cy - R*math.sin(a0)
        fx, fy = cx + R*math.cos(a0 + d), cy - R*math.sin(a0 + d)
        s.append(k.ray(cx, cy - 23, bx, by, 'guide') + k.ray(cx + 23*math.cos(a0 + d), cy - 23*math.sin(a0 + d), fx, fy, 'guide'))
        s.append(slow(bx, by, True) + slow(fx, fy, False))
        s.append(k.label(bx + 16, by - 8, 'start: together', size='sm'))
        for i, part in enumerate(slow_lab):          # two lines, so the left panel's label stays inside the figure
            s.append(k.label(fx - 16, fy - 14 + 16*i, part, size='sm', anchor='end'))
        s.append(k.label(cx, cy + R + 30, fast_lab, size='sm', anchor='middle'))
        s.append(k.label(cx, cy + R + 47, catch, size='sm', anchor='middle', color='key'))
    sun = lambda x, y, first: f'<g opacity="0.5">{k.sun(x, y, 11)}</g>' if first else k.sun(x, y, 11)
    moon = lambda x, y, first: f'<g opacity="0.55">{k.moon(x, y, 9, top=True)}</g>' if first else k.moon(x, y, 9, top=True)
    panel(190, 'The Moon catches the Sun', sun, 'the Moon: one full lap and a bit more', ('the Sun has', 'moved on'),
          'caught again after 1 synodic month', False)
    panel(570, 'Your meridian catches the Moon', moon, 'your meridian: one full turn and a bit more', ('the Moon has', 'moved on'),
          'caught again after 1 lunar day', True)
    s.append(k.note(W, H, 'looking down on the North Pole (NP) · steps exaggerated · not to scale'))
    return k.svg(W, H, 'A fast runner lapping a slow one',
                 'Two panels seen from above the North Pole. Left: the Moon and the Sun start in the same direction; the Moon runs once round the sky and a bit more to catch the Sun, which has moved on a little: one synodic month. Right: your meridian and the Moon start in the same direction; the turning Earth carries your meridian once round and a bit more to catch the Moon again: one lunar day.',
                 '\n'.join(s))


for name, fn in (('mo_months', months), ('mo_laps', laps)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('months figures written')
