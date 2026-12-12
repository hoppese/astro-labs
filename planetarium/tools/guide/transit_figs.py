"""Figures for guide/venus-transit-1769.html (with the 2012 transit and the transit of Mercury as sections).
tv_side: two observers far apart on the Earth see Venus against two different places on the Sun (side view).
tv_chords: the Sun's face: the two observers see Venus cross on two slightly different chords.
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
    W, H = 760, 320
    k = B.Kit('tv1')
    ex, ey, er = 150, 160, 52
    vx, vy = 330, 160
    fx = 610
    aN, aS = math.radians(55), math.radians(-35)
    N = (ex + er * math.cos(aN), ey - er * math.sin(aN)); S = (ex + er * math.cos(aS), ey - er * math.sin(aS))
    cid = k.id('clip')
    s = [f'<defs><clipPath id="{cid}"><rect x="0" y="0" width="{W}" height="{H - 26}"/></clipPath></defs>',
         f'<g clip-path="url(#{cid})">{k.sun(fx + 160, ey, 160, glow=False)}</g>']
    s.append(k.label(fx + 100, ey - 92, 'Sun', anchor='middle', color='dark', halo=False))
    s.append(k.earth(ex, ey, er, map=False) + k.label(ex, ey + er + 22, 'Earth', anchor='middle', size='sm', color='ink'))
    s.append(k.arrow(ex, ey - er - 2, ex, ey - er - 20, 'ink') + k.label(ex + 8, ey - er - 9, 'north', size='sm'))
    hits = []
    for (ox, oy), c in ((N, NORTH), (S, SOUTH)):
        ty = oy + (vy - oy) * (fx - ox) / (vx - ox)
        hits.append(ty)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{fx}" y2="{f(ty)}" {C.stroke(c, 1.6)}/>')
        s.append(C.transit_disc(k, fx, ty, 6))
    s.append(site(*N, NORTH) + site(*S, SOUTH))
    s.append(k.label(ex - er - 10, ey - 34, 'northern', size='sm', anchor='end') + k.label(ex - er - 10, ey - 18, 'observer', size='sm', anchor='end'))
    s.append(k.label(ex - er - 10, ey + 34, 'southern', size='sm', anchor='end') + k.label(ex - er - 10, ey + 50, 'observer', size='sm', anchor='end'))
    s.append(k.leader(ex - er - 6, ey - 24, N[0] - 3, N[1] - 1, dot=False) + k.leader(ex - er - 6, ey + 38, S[0] - 3, S[1] + 2, dot=False))
    s.append(k.venus(vx, vy, 8, sun=0) + k.label(vx, vy - 16, 'Venus', anchor='middle'))
    s.append(k.label(fx - 12, hits[0] + 4, 'seen from the north', size='sm', anchor='end', color=NORTH))
    s.append(k.label(fx - 12, hits[1] + 4, 'seen from the south', size='sm', anchor='end', color=SOUTH))
    s.append(f'<path d="M{fx + 24},{f(hits[1])}h8V{f(hits[0])}h-8" fill="none" stroke="#2a323d" stroke-width="1.3"/>'
             + k.label(fx + 40, (hits[0] + hits[1]) / 2 + 5, 'shift', color='dark', halo=False))
    s.append(k.label(10, H - 9, 'side view, north up · not to scale: the shift is really a tiny fraction of the Sun’s width', size='sm'))
    return k.svg(W, H, 'Two observers see Venus against two different places on the Sun',
                 'A side view, north up. On the left the Earth with a northern and a southern observer. In the middle Venus. On the right the Sun. '
                 'The line of sight from the northern observer through Venus lands low on the Sun; the line from the southern observer lands high. '
                 'So the two observers see Venus at two different places on the Sun’s face, and cross it on two different paths.', '\n'.join(s))


def chords():
    W, H = 760, 330
    k = B.Kit('tv2')
    cx, cy, R, r = 380, 165, 140, 9
    yN, yS = cy + 52, cy + 26
    s = [C.sky_box(k, 10, 6, W - 20, H - 34, rx=10), k.sun(cx, cy, R, glow=False)]
    for y, c, nm in ((yS, SOUTH, 'path seen from the south'), (yN, NORTH, 'path seen from the north')):
        half = math.sqrt((R - r) ** 2 - (y - cy) ** 2)
        s.append(f'<line x1="{cx - R - 40}" y1="{y}" x2="{cx + R + 40}" y2="{y}" {C.stroke(c, 1.4, "5 4")}/>')
        s.append(f'<line x1="{f(cx - half)}" y1="{y}" x2="{f(cx + half)}" y2="{y}" {C.stroke(c, 3)}/>')
        for x in (cx - half, cx + half):
            s.append(C.transit_disc(k, x, y, r) + f'<circle cx="{f(x)}" cy="{y}" r="{r + 1.5}" fill="none" stroke="{c}" stroke-width="1.5"/>')
        s.append(k.label(cx + R + 44, y + 4, nm, size='sm', color='onsky', halo=False))
    half = math.sqrt((R - r) ** 2 - (yS - cy) ** 2)
    s.append(k.label(cx - half, yS - 17, 'II', size='sm', anchor='middle', color='dark', halo=False))
    s.append(k.label(cx + half, yS - 17, 'III', size='sm', anchor='middle', color='dark', halo=False))
    s.append(k.label(cx, 24, 'north ↑', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(f'<line x1="{cx - 60}" y1="{cy - 70}" x2="{cx + 52}" y2="{cy - 70}" stroke="#2a323d" stroke-width="1.4"/>'
             f'<path d="M{cx + 60},{cy - 70}l-9,-4v8z" fill="#2a323d"/>')
    s.append(k.label(cx, cy - 80, 'Venus moves this way', size='sm', anchor='middle', color='dark', halo=False))
    s.append(k.label(cx - R - 40, H - 40, 'II, III: second and third contact', size='sm', color='onsky', halo=False))
    s.append(k.note(W, H, 'made-up paths · the gap between them hugely exaggerated'))
    return k.svg(W, H, 'The Sun’s face: two paths, two durations',
                 'The Sun’s face, north up. Venus, a small black disc, crosses it from left to right along two parallel chords: a lower one seen by the northern observer and a higher one seen by the southern observer. '
                 'Venus is drawn at second and third contact on each chord. The two chords have different lengths, so the transit lasts a different time at each place.', '\n'.join(s))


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
