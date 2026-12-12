"""Figures for guide/moonrise.html: the Moon rising straight up on the equator and at a slant farther north; why the lunar day is
longer than 24 hours (from above); from angular size to distance. Sizes are not to scale (the diagrams must not hand over the angle).
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). mr_distance sits in a "Dig deeper" block (a narrow side column
on wide screens), so it is drawn narrow with larger labels. Built here in the kit's style: the shaded wedge (guide.css .wedge)."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
ONSKY = '#c9d3df'


def rise():
    """Two panels: on the equator the Moon rises straight up and clears the horizon after moving one diameter; at latitude 40 degrees
    it rises at a slant (50 degrees to the horizon) and must travel farther along its path. The Moon at mark 1 is below the horizon:
    drawn as a dashed outline through the ground."""
    W, H = 760, 290
    k = B.Kit('mr1')
    rm = 28
    s = []
    def panel(x0, title, tilt_deg):
        hy = 150; cx = x0 + 175; gw = 320; gx = x0 + 20
        s.append(k.label(cx, 26, title, anchor='middle'))
        s.append(k.horizon(gx, gx + gw, hy, depth=78, sky='night', top=40))
        t = math.radians(tilt_deg); dx, dy = math.cos(t), -math.sin(t)
        L = 2 * rm / math.sin(t)
        c1 = (cx - dx * L / 2, hy + rm); c2 = (cx + dx * L / 2, hy - rm)
        # the Moon's path across the sky, kept inside the panel
        p0 = (c1[0] - dx * 70, c1[1] - dy * 70); tt = (hy - 104 - c2[1]) / dy; p1 = (c2[0] + dx * tt, c2[1] + dy * tt)
        s.append(f'<line x1="{f(p0[0])}" y1="{f(min(p0[1], hy + 76))}" x2="{f(p1[0])}" y2="{f(p1[1])}" stroke="{ONSKY}" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="3 5"/>')
        s.append(k.moon(c2[0], c2[1], rm))
        s.append(f'<circle cx="{f(c1[0])}" cy="{f(c1[1])}" r="{rm}" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.4" stroke-dasharray="4 3"/>')
        s.append(k.arrow(c1[0], c1[1], c2[0], c2[1], 'key'))
        s.append(f'<circle cx="{f(c1[0])}" cy="{f(c1[1])}" r="2.5" fill="#ffffff"/>')
        s.append(k.label(c2[0] + rm + 8, c2[1] - 6, 'mark 2: the bottom', size='sm', color='onsky', halo=False)
                 + k.label(c2[0] + rm + 8, c2[1] + 10, 'edge clears', size='sm', color='onsky', halo=False))
        for i, t_ in enumerate(('mark 1 (dashed):', 'top edge on', 'the horizon')):
            s.append(k.label(gx + 10, hy + 24 + 17 * i, t_, size='sm', color='white', halo=False))
        s.append(k.label(cx, hy + 100, 'the path goes straight up: one diameter' if tilt_deg == 90 else 'the path is tilted: farther to go', size='sm', anchor='middle'))
    panel(0, 'On the equator', 90)
    panel(390, 'At 40° north', 50)
    return k.svg(W, H, 'The Moon rising on the equator and farther north',
                 'Left: on the equator the rising Moon moves straight up; from the moment its top edge touches the horizon (dashed outline, still below the ground) to the moment its bottom edge clears it, it moves one diameter (orange arrow). Right: at latitude 40 degrees north it rises at a slant, and to clear the horizon it must move farther along its slanted path.',
                 '\n'.join(s))


def lunarday():
    """From above the North Pole: a person stands with the Moon overhead. The Earth turns (counterclockwise); after one full turn the
    Moon has moved on along its orbit, so the person must be carried a little more than 360 degrees before the Moon is overhead again.
    That full turn and a bit is one lunar day. The spiral arrow shows it: one full turn in ink, the extra bit in orange."""
    W, H = 760, 430
    k = B.Kit('mr2')
    cx, cy, re = 270, 205, 46
    R = 185
    a1, a2 = math.radians(-8), math.radians(-8 + 24)       # the Moon's two places (its daily motion exaggerated: really about 13 degrees)
    P = lambda r, a: (cx + r * math.cos(a), cy - r * math.sin(a))
    s = [k.orbit(cx, cy, R)]
    for a, lab, faint in ((a1, 'the Moon today', True), (a2, 'the Moon 1 lunar day later', False)):
        mx, my = P(R, a)
        s.append(k.ray(*P(re + 40, a), mx - 17 * math.cos(a), my + 17 * math.sin(a), 'sight'))
        m = k.moon(mx, my, 16, top=True)
        s.append((f'<g opacity="0.55">{m}</g>' if faint else m) + k.label(mx + 24, my + 5, lab, size='sm'))
    s.append(k.earth(cx, cy, re, lat=90, lon=0) + k.label(cx, cy + 4, 'NP', size=10, anchor='middle', color='white', halo='dark', weight=700))
    s.append(k.label(cx - re - 8, cy + 5, 'Earth', anchor='end'))
    # the person, standing on the Earth with the Moon overhead (today in full, one lunar day later the same person again)
    s.append(k.observer(*P(re, a1), up=math.degrees(a1), h=36))
    s.append(k.observer(*P(re, a2), up=math.degrees(a2), h=36, faint=True))
    # the spiral: one full turn (ink), then the extra bit (orange) to where the Moon is overhead again
    r0, r1 = re + 40, re + 90
    tot = 2 * math.pi + (a2 - a1)
    def pts(t0, t1, n):
        return [P(r0 + (r1 - r0) * (t0 + (t1 - t0) * i / n) / tot, a1 + t0 + (t1 - t0) * i / n) for i in range(n + 1)]
    D = lambda q: 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in q)
    s.append(k.path(D(pts(0.06, 2 * math.pi, 120)), 'ink'))
    tail = pts(2 * math.pi, tot - 0.02, 12)
    (xa, ya), (xb, yb) = tail[-2], tail[-1]
    s.append(k.path(D(tail[:-1]), 'key', end=(xb, yb, math.degrees(math.atan2(-(yb - ya), xb - xa)))))
    lx, ly = P(r1 + 8, a1 + 2 * math.pi + (a2 - a1) / 2)
    s.append(k.label(lx + 4, ly + 4, 'a bit more', size='sm', color='key'))
    # the words along the bottom of the spiral, just outside it
    tp = []
    for i in range(41):
        th = math.radians(195 + 150 * i / 40)
        t = (th - a1) % (2 * math.pi)
        tp.append(P(r0 + (r1 - r0) * t / tot + 17, th))
    pid = k.id('tp')
    s.append(f'<path id="{pid}" fill="none" d="{D(tp)}"/>')
    lab = k.label(0, 0, '§', anchor='start')
    s.append(lab.replace('x="0" y="0"', '').replace('>§<', f'><textPath href="#{pid}" startOffset="50%" text-anchor="middle">one full turn of the Earth</textPath><'))
    # the Moon's motion along its orbit
    s.append(k.arc(cx, cy, R + 16, 40, 62, kind='ink', head=True))
    s.append(k.label(*P(R + 22, math.radians(58)), 'the Moon moves along its orbit', size='sm'))
    s.append(k.note(W, H, 'looking down on the North Pole (NP) · the Moon’s daily step exaggerated · not to scale'))
    return k.svg(W, H, 'Why the lunar day is longer than 24 hours',
                 'Seen from above the North Pole: a person stands on the Earth with the Moon overhead. The Earth turns, and the Moon moves along its orbit in the same direction. After one full turn the Moon has moved on, so the Earth must carry the person a little farther, a little more than 360 degrees, before the Moon is overhead again. That is one lunar day.',
                 '\n'.join(s))


def distance():
    """Small angle: an object of diameter D at distance d covers the angle D / d radians. Narrow: it sits in a Dig deeper block."""
    W, H = 380, 200
    k = B.Kit('mr3')
    ex, cy = 26, 86
    mx, rm = 292, 40
    big = dict(size=16)
    s = [f'<path class="wedge" d="M{ex},{cy} L{mx},{cy - rm} L{mx},{cy + rm} Z"/>']
    s.append(k.ray(ex, cy, mx, cy - rm, 'sight') + k.ray(ex, cy, mx, cy + rm, 'sight'))
    s.append(k.moon(mx, cy, rm) + f'<circle cx="{ex}" cy="{cy}" r="4.5" {B.paint("fill", "ink")}/>')
    s.append(k.label(ex, cy + 26, 'you', anchor='middle', size=15, weight=500, color='muted'))
    s.append(k.bracket(mx + rm + 12, cy - rm, mx + rm + 12, cy + rm, off=0) + k.label(mx + rm + 22, cy + 6, 'D', italic=True, **big))
    s.append(k.bracket(mx, cy + rm + 30, ex, cy + rm + 30, off=0) + k.label((ex + mx) / 2, cy + rm + 24, 'd', anchor='middle', italic=True, **big))
    t = math.degrees(math.atan(rm / (mx - ex)))
    s.append(k.arc(ex, cy, 80, -t, t, kind='key') + k.label(ex + 92, cy + 6, 'θ', color='key', **big))
    s.append(k.label(W - 6, H - 8, 'the angle hugely exaggerated', anchor='end', size=15, weight=500, color='muted'))
    return k.svg(W, H, 'From angular size to distance',
                 'An eye on the left, the Moon on the right. Lines from the eye to the top and bottom of the Moon make a thin wedge; its angle theta, in radians, is the Moon\'s diameter D divided by its distance d.',
                 '\n'.join(s))


for name, fn in (('mr_rise', rise), ('mr_lunarday', lunarday), ('mr_distance', distance)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('moonrise figures written')
