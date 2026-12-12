"""Figures for guide/lunar-parallax.html: two observers see the Moon against different stars; only the square-on part of the
baseline makes the shift; the thin triangle from the baseline to the Moon. Nothing is to scale: the Earth is drawn far too
big and the Moon far too close, and no picture carries the measured angle or baseline.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). The Earth is a cut through the meridian of the two cities
(cut=True): the cities sit on its rim at their latitudes, and the straight line between them runs through the cut.
Built here in the kit's style because the kit has none yet: the strip of background stars and the shaded wedge."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


def stars_strip(k, x, y0, y1):
    """A strip standing for the far-off background stars (local piece: the kit has no star field yet)."""
    s = f'<rect x="{x - 6}" y="{y0}" width="44" height="{y1 - y0}" rx="6" fill="#0b1422" stroke="#66717d" stroke-opacity="0.6" stroke-width="0.8"/>'
    for i, (dx, y) in enumerate(((4, 40), (22, 70), (10, 104), (28, 140), (6, 178), (20, 212), (30, 246), (8, 262))):
        s += k.star(x + dx, y, 1.6 if i % 2 else 2.1, temp=(4500, 9000, 6000, 15000)[i % 4], glow=2.4)
    return s


def sight():
    """Side view: Berlin (north) and Cape Town (south) on a big Earth, both looking at the Moon. Their lines of sight cross at the
    Moon and land on different background stars: the parallax shift, and the angle p between the lines at the Moon."""
    W, H = 760, 330
    k = B.Kit('lp1')
    ex, ey, re = 130, 165, 78
    mx, my, rm = 470, 165, 20
    sx = 700                                  # the background stars, "infinitely" far: drawn as a strip
    lat_b, lat_c = 52.5, -33.9
    Bp = (ex + re * math.cos(math.radians(lat_b)), ey - re * math.sin(math.radians(lat_b)))
    C = (ex + re * math.cos(math.radians(lat_c)), ey - re * math.sin(math.radians(lat_c)))
    def hit(P):                               # the line from P through the Moon's center, to the star strip
        t = (sx - P[0]) / (mx - P[0]); return (sx, P[1] + (my - P[1]) * t)
    hb, hc = hit(Bp), hit(C)
    s = [stars_strip(k, sx, 20, H - 40)]
    s.append(k.label(sx + 16, H - 22, 'distant stars', size='sm', anchor='middle'))
    for P, h in ((Bp, hb), (C, hc)):
        s.append(k.ray(P[0], P[1], h[0], h[1], 'sight'))
    s.append(k.earth(ex, ey, re, cut=True))
    s.append(k.label(ex - 22, ey - 8, 'Earth', anchor='middle', color='dark', halo='#e6d6b9'))
    s.append(k.label(ex - 22, ey + 10, '(a cut through it)', size='xs', anchor='middle', color='dark', halo='#e6d6b9'))
    for P, name, dy in ((Bp, 'Berlin', -10), (C, 'Cape Town', 20)):
        s.append(k.marker(*P) + k.label(P[0] + 8, P[1] + dy, name, size='sm'))
    s.append(k.moon(mx, my, rm, top=True) + k.label(mx, my - rm - 12, 'Moon', anchor='middle'))
    a_b = math.degrees(math.atan2(-(hb[1] - my), hb[0] - mx)); a_c = math.degrees(math.atan2(-(hc[1] - my), hc[0] - mx))
    s.append(k.arc(mx, my, 80, a_b, a_c, kind='key'))
    s.append(k.label(mx + 80 + 10, my + 6, 'p', color='key', italic=True))
    for h, who in ((hb, 'Berlin sees the Moon here'), (hc, 'Cape Town sees it here')):
        s.append(f'<circle cx="{f(h[0])}" cy="{f(h[1])}" r="9" fill="none" stroke="#cfc9bc" stroke-width="1.6" stroke-dasharray="3 2"/>')
        s.append(k.label(h[0] - 16, h[1] + 5, who, size='sm', anchor='end'))
    s.append(k.label(10, H - 8, 'side view · the Earth hugely too big and the Moon far too close · not to scale', size='sm'))
    return k.svg(W, H, 'Two observers see the Moon against different stars',
                 'Side view, not to scale, with the Earth drawn as a cut through it. Observers in Berlin, in the north, and in Cape Town, in the south, look at the Moon at the same instant. Their lines of sight cross at the Moon and continue to the distant stars, where they land in different places: Berlin sees the Moon lower among the stars, Cape Town higher. The angle p between the two lines at the Moon, in orange, is the parallax.',
                 '\n'.join(s))


def baseline():
    """Side view of the Earth with the Moon far off to the right. The straight line Berlin to Cape Town (the chord) is slanted to the
    Moon's direction; only its square-on part, across the line of sight, makes the shift. That part is what the app's
    'Earth seen square-on' picture shows."""
    W, H = 760, 330
    k = B.Kit('lp2')
    ex, ey, re = 250, 165, 115
    lat_b, lat_c, tilt = 52.5, -33.9, -26         # the Moon's direction tilted well away from square to the chord, so the square-on part is visibly shorter
    Bp = (ex + re * math.cos(math.radians(lat_b)), ey - re * math.sin(math.radians(lat_b)))
    C = (ex + re * math.cos(math.radians(lat_c)), ey - re * math.sin(math.radians(lat_c)))
    t = math.radians(tilt); d = (math.cos(t), -math.sin(t))       # toward the Moon
    s = [k.earth(ex, ey, re, cut=True)]
    s.append(k.label(ex - 40, ey - 4, 'Earth', anchor='middle', color='dark', halo='#e6d6b9'))
    s.append(k.label(ex - 40, ey + 14, '(a cut through it)', size='xs', anchor='middle', color='dark', halo='#e6d6b9'))
    s.append(k.ray(Bp[0], Bp[1], C[0], C[1], 'light', head='none', width=2.2))
    # a reference line square-on to the Moon's direction, to the right of the Earth
    ox = ex + re + 120
    def proj(P):          # where P's line toward the Moon meets the square-on reference line through (ox, ey)
        kk = ((ox - P[0]) * d[0] + (ey - P[1]) * d[1]); return (P[0] + d[0] * kk, P[1] + d[1] * kk)
    pb, pc = proj(Bp), proj(C)
    for P, q in ((Bp, pb), (C, pc)):
        s.append(k.ray(P[0], P[1], q[0], q[1], 'guide'))
    s.append(k.ray(pb[0], pb[1], pc[0], pc[1], 'key', head='none'))
    for q in (pb, pc):
        s.append(k.ray(q[0] - d[0]*7, q[1] - d[1]*7, q[0] + d[0]*7, q[1] + d[1]*7, 'key', head='none', width=1.6))
    mid = ((pb[0] + pc[0]) / 2, (pb[1] + pc[1]) / 2)
    s.append(k.label(mid[0] + 16, mid[1] - 8, 'the square-on part:', color='key') + k.label(mid[0] + 16, mid[1] + 10, 'the baseline that counts', color='key'))
    ax0 = (ox + 40, ey - 120)
    s.append(k.arrow(ax0[0], ax0[1], ax0[0] + d[0]*170, ax0[1] + d[1]*170, 'ink'))
    s.append(k.label(ax0[0] + d[0]*170 + 6, ax0[1] + d[1]*170 + 20, 'to the Moon, far away', size='sm', anchor='end'))
    for P, name in ((Bp, 'Berlin'), (C, 'Cape Town')):
        s.append(k.marker(*P) + k.label(P[0] + 10, P[1] + (-8 if name == 'Berlin' else 20), name, size='sm'))
    cm = ((Bp[0] + C[0]) / 2, (Bp[1] + C[1]) / 2)
    s.append(k.leader(ex - re + 70, ey + re + 26, cm[0], cm[1]))
    s.append(k.label(ex - re + 40, ey + re + 40, 'yellow: the straight line between the cities, through the Earth', size='sm'))
    s.append(k.note(W, H, 'side view · not to scale'))
    return k.svg(W, H, 'Only the square-on part of the baseline counts',
                 'Side view of the Earth, drawn as a cut through it, with the Moon far away to the right. The straight yellow line between Berlin and Cape Town runs through the Earth, slanted to the direction of the Moon. Dotted lines from each city toward the Moon mark off the part of that line that lies square-on, across the line of sight: that part, in orange, shorter than the straight line, is the baseline that makes the shift.',
                 '\n'.join(s))


def triangle():
    """The long thin triangle: the square-on baseline b at one end, the Moon at the other, the angle p at the Moon; p = b / d."""
    W, H = 760, 220
    k = B.Kit('lp3')
    bx, cy, hb = 110, 105, 52
    mx = 650
    s = [f'<path class="wedge" d="M{bx},{cy - hb} L{mx},{cy} L{bx},{cy + hb} Z"/>']
    s.append(k.ray(bx, cy - hb, mx, cy, 'sight') + k.ray(bx, cy + hb, mx, cy, 'sight'))
    s.append(k.ray(bx, cy - hb, bx, cy + hb, 'line'))
    s.append(k.marker(bx, cy - hb) + k.marker(bx, cy + hb))
    s.append(k.label(bx - 12, cy - hb + 5, 'Berlin', size='sm', anchor='end') + k.label(bx - 12, cy + hb + 5, 'Cape Town', size='sm', anchor='end'))
    s.append(k.label(bx + 10, cy + 5, 'b', italic=True))
    s.append(k.moon(mx, cy, 16, top=True) + k.label(mx + 24, cy + 5, 'Moon', size='sm'))
    ra = 170; a = math.degrees(math.atan2(hb, mx - bx))
    s.append(k.arc(mx, cy, ra, 180 - a, 180 + a, kind='key'))
    s.append(k.label(mx - ra - 16, cy + 6, 'p', color='key', italic=True, anchor='middle'))
    s.append(k.bracket(mx, cy + hb + 34, bx, cy + hb + 34, off=0))
    s.append(k.label((bx + mx) / 2, cy + hb + 28, 'd', anchor='middle', italic=True))
    s.append(k.note(W, H, 'the angle hugely exaggerated · not to scale'))
    return k.svg(W, H, 'A long thin triangle',
                 'The square-on baseline b on the left, between the two observers, and the Moon at distance d on the right. Lines from the two ends of the baseline meet at the Moon at the small angle p, in orange. In radians, p is very nearly b divided by d.',
                 '\n'.join(s))


for name, fn in (('lp_sight', sight), ('lp_baseline', baseline), ('lp_triangle', triangle)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('lunar parallax figures written')
