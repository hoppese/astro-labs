"""Figures for guide/venus-transit-1769.html (with the 2012 transit and the transit of Mercury as sections).
tv_side: two observers far apart on the Earth see Venus against two nearby spots on the Sun (side view; the shift drawn about 4x too big).
tv_chords: the Sun's face: the two observers see Venus cross on two close chords (gap about 4x too big), with a true-scale inset.
The '4 times' is judged from the app (1769, Tahiti and Vardo at mid-transit): there the two Venuses overlap. Do not print the value.
tv_square: the square-on baseline: only the part of the line between two places that is square-on to the Sun counts.
None is to scale and none shows a measured angle, time or distance: the diagrams must not hand over an answer.
square() is shared with marspar_figs.py and skynet_figs.py. Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py.
The Earth is drawn without a map (side view) or as a cut (square-on baseline): the angles between the places are exaggerated, so a
registered map would make a false claim."""
import math, os
import bodies as B
import chartkit as C
f = B.f
HERE = os.path.dirname(os.path.abspath(__file__))
NORTH, SOUTH = '#c98a12', '#3f7fcf'      # the northern and the southern observer, the same in every figure of the guide
SKY = C.SKY


def site(x, y, c):
    """An observer's place on the Earth, in that observer's colour."""
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="5" fill="{c}" stroke="#fff" stroke-width="1.4"/>'


def side():
    """The Earth and Venus small, the whole Sun in view: the shift on the Sun's face is drawn about 4 times too big (judged
    against the app), so the student is ready for two Venuses that nearly overlap."""
    W, H = 760, 320
    k = B.Kit('tv1')
    ex, ey, er = 90, 160, 20
    vx, vy = 330, 160
    sx, sy, R = 620, 160, 128
    fx = 510                                          # where the two sight lines meet the Sun's face (inside the disc)
    aN, aS = math.radians(40), math.radians(-35)
    N = (ex + er * math.cos(aN), ey - er * math.sin(aN)); S = (ex + er * math.cos(aS), ey - er * math.sin(aS))
    at = lambda o, x: o[1] + (vy - o[1]) * (x - o[0]) / (vx - o[0])     # height of the sight line from o at x
    s = [k.sun(sx, sy, R, glow=False), k.label(sx, sy - 70, 'Sun', anchor='middle', color='dark', halo=False)]
    s.append(k.earth(ex, ey, er, map=False) + k.label(ex - er - 10, ey + 5, 'Earth', anchor='end', size='sm', color='ink'))
    s.append(k.arrow(ex - 50, ey - 40, ex - 50, ey - 64, 'ink') + k.label(ex - 42, ey - 50, 'north', size='sm'))
    hits = []
    for o, c in ((N, NORTH), (S, SOUTH)):
        hits.append(at(o, fx))
        s.append(f'<line x1="{f(o[0])}" y1="{f(o[1])}" x2="{fx}" y2="{f(hits[-1])}" {C.stroke(c, 1.6)}/>')
    s.append(site(*N, NORTH).replace('r="5"', 'r="3.5"') + site(*S, SOUTH).replace('r="5"', 'r="3.5"'))
    s.append(k.label(ex + 4, ey - er - 26, 'northern observer', size='sm') + k.leader(ex + 14, ey - er - 21, N[0] + 1, N[1] - 3, dot=False))
    s.append(k.label(ex + 4, ey + er + 34, 'southern observer', size='sm') + k.leader(ex + 14, ey + er + 21, S[0] + 1, S[1] + 3, dot=False))
    s.append(k.venus(vx, vy, 7, sun=0) + k.label(vx, vy - 16, 'Venus', anchor='middle'))
    for y in hits:
        s.append(C.transit_disc(k, fx, y, 5))
    lx = 478
    s.append(k.label(lx, at(S, lx) - 9, 'seen from the south', size='sm', anchor='end', color=SOUTH))
    s.append(k.label(lx, at(N, lx) + 19, 'seen from the north', size='sm', anchor='end', color=NORTH))
    s.append(f'<path d="M{fx + 12},{f(hits[1])}h6V{f(hits[0])}h-6" fill="none" stroke="#2a323d" stroke-width="1.3"/>'
             + k.label(fx + 24, (hits[0] + hits[1]) / 2 + 5, 'shift', color='dark', halo=False))
    s.append(k.label(10, H - 9, 'side view, north up · the shift drawn several times too big · the Earth, Venus and the distances not to scale', size='sm'))
    return k.svg(W, H, 'Two observers see Venus against two nearby spots on the Sun',
                 'A side view, north up. On the left a small Earth with a northern and a southern observer. In the middle Venus. On the right the whole Sun. '
                 'The line of sight from the northern observer through Venus lands a little lower on the Sun; the line from the southern observer lands a little higher. '
                 'The two spots are close together near the middle of the Sun, and even so the gap is drawn several times too big: '
                 'in the planetarium the two views of Venus almost overlap.', '\n'.join(s))


def chords():
    """The gap between the paths drawn several times too big; a small Sun at true scale beside it shows the two paths
    almost on top of each other. The paths' place on the disc is made up (it would tell which duration is longer)."""
    W, H = 760, 330
    k = B.Kit('tv2')
    cx, cy, R, r = 380, 165, 140, 6
    yN, yS = cy + 50, cy + 30
    s = [C.sky_box(k, 10, 6, W - 20, H - 34, rx=10), k.sun(cx, cy, R, glow=False)]
    for y, c, nm in ((yS, SOUTH, 'path seen from the south'), (yN, NORTH, 'path seen from the north')):
        half = math.sqrt((R - r) ** 2 - (y - cy) ** 2)
        s.append(f'<line x1="{cx - R - 40}" y1="{y}" x2="{cx + R + 40}" y2="{y}" {C.stroke(c, 1.4, "5 4")}/>')
        s.append(f'<line x1="{f(cx - half)}" y1="{y}" x2="{f(cx + half)}" y2="{y}" {C.stroke(c, 2.6)}/>')
        for x in (cx - half, cx + half):
            s.append(C.transit_disc(k, x, y, r) + f'<circle cx="{f(x)}" cy="{y}" r="{r + 1.5}" fill="none" stroke="{c}" stroke-width="1.5"/>')
        s.append(k.label(cx + R + 44, y + 4, nm, size='sm', color='onsky', halo=False))
    half = math.sqrt((R - r) ** 2 - (yS - cy) ** 2)
    s.append(k.label(cx - half, yS - 14, 'II', size='sm', anchor='middle', color='dark', halo=False))
    s.append(k.label(cx + half, yS - 14, 'III', size='sm', anchor='middle', color='dark', halo=False))
    s.append(k.label(cx, 24, 'north ↑', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(f'<line x1="{cx - 60}" y1="{cy - 70}" x2="{cx + 52}" y2="{cy - 70}" stroke="#2a323d" stroke-width="1.4"/>'
             f'<path d="M{cx + 60},{cy - 70}l-9,-4v8z" fill="#2a323d"/>')
    s.append(k.label(cx, cy - 80, 'Venus moves this way', size='sm', anchor='middle', color='dark', halo=False))
    s.append(k.label(28, H - 40, 'II, III: second and third contact', size='sm', color='onsky', halo=False))
    # the same Sun and paths at true scale: the two chords and the two Venuses almost on top of each other
    ix, iy, iR = 112, 118, 44
    s.append(k.label(ix, iy - iR - 12, 'true to scale:', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.sun(ix, iy, iR, glow=False))
    g, vr, ym = 1.6, 1.3, iy + iR * (yS + yN - 2 * cy) / 2 / R     # drawing units: too close to tell apart at this size
    for y, c in ((ym - g / 2, SOUTH), (ym + g / 2, NORTH)):
        hh = math.sqrt((iR - vr) ** 2 - (y - iy) ** 2)
        s.append(f'<line x1="{f(ix - hh)}" y1="{f(y)}" x2="{f(ix + hh)}" y2="{f(y)}" {C.stroke(c, 0.8)}/>')
        s.append(C.transit_disc(k, ix - 8, y, vr))
    s.append(k.label(ix, iy + iR + 22, 'the two paths almost', size='sm', anchor='middle', color='onsky', halo=False)
             + k.label(ix, iy + iR + 38, 'on top of each other', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.note(W, H, 'made-up paths · the big Sun: the gap drawn several times too big'))
    return k.svg(W, H, 'The Sun’s face: two paths, two durations',
                 'The Sun’s face, north up. Venus, a small black disk, crosses it from left to right along two close, parallel chords: a lower one seen by the northern observer and a higher one seen by the southern observer. '
                 'Venus is drawn at second and third contact on each chord. The two chords have slightly different lengths, so the transit lasts a slightly different time at each place. '
                 'The gap between the chords is drawn several times too big. A small Sun beside it shows the same at true scale: the two paths, and the two views of Venus, almost on top of each other.', '\n'.join(s))


def square(tid='tv3', target='the Sun', places=('Tahiti', 'Vardø')):
    """The straight line between two places and the part of it that is square-on to the target (a cut through the Earth)."""
    W, H = 760, 300
    k = B.Kit(tid)
    cx, cy, R = 250, 150, 112
    a1, a2 = math.radians(-28), math.radians(62)
    A = (cx + R * math.cos(a1), cy - R * math.sin(a1)); Bq = (cx + R * math.cos(a2), cy - R * math.sin(a2))
    px = 470
    s = [k.earth(cx, cy, R, cut=True)]
    s.append(f'<line x1="{f(A[0])}" y1="{f(A[1])}" x2="{f(Bq[0])}" y2="{f(Bq[1])}" {C.stroke("#2a323d", 1.8, "6 4")}/>')
    mx, my = (A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2
    s.append(k.label(mx - 12, my + 4, 'straight line', size='sm', anchor='end', color='dark', halo=False))
    for (x, y), nm, dy in ((A, places[0], 20), (Bq, places[1], -10)):
        s.append(k.ray(x, y, px, y, 'guide'))
        s.append(k.marker(x, y))
        s.append(k.label(x + 10, y + dy, nm, size='sm', color='ink'))
    s.append(f'<line x1="{px}" y1="{f(Bq[1] - 30)}" x2="{px}" y2="{f(A[1] + 30)}" {C.stroke("muted", 1)}/>')
    s.append(k.ray(px, Bq[1], px, A[1], 'key', head='none', width=4))
    s.append(k.label(px + 12, (A[1] + Bq[1]) / 2 - 4, 'square-on', color='key') + k.label(px + 12, (A[1] + Bq[1]) / 2 + 14, 'baseline', color='key'))
    s.append(k.label(px + 12, A[1] + 34, 'a screen square-on', size='sm') + k.label(px + 12, A[1] + 50, f'to {target}', size='sm'))
    s.append(k.arrow(px + 120, cy, W - 20, cy, 'ink') + k.label(W - 12, cy - 10, f'to {target}', size='sm', anchor='end'))
    s.append(k.label(10, H - 9, 'a cut through the Earth · not to scale', size='sm'))
    return k.svg(W, H, f'The baseline that counts: the part square-on to {target}',
                 f'A cut through the Earth, with {target} far off to the right. Two places on the Earth, {places[0]} and {places[1]}, are joined by a straight line through the Earth. '
                 f'Projected onto a screen square-on to the direction of {target}, that line becomes shorter: this projected length is the baseline that makes the shift.', '\n'.join(s))


if __name__ == '__main__':
    for name, fn in (('tv_side', side), ('tv_chords', chords), ('tv_square', square)):
        open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
    print('transit figures written')
