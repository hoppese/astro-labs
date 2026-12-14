"""Still figures of the chapter 'How big is the solar system? The astronomical unit' (tools/guide/book/au.html). Run by the build.
chords: the Sun's disc during a transit of Venus, as seen from a far-northern and a far-southern site at the same time:
        Venus crosses on two different chords, so the crossings last different times. North is up. Venus's disc is drawn to
        scale with the Sun; the gap between the chords is drawn several times too wide (said in the note). No real transit's
        numbers appear (they are lab results)."""
import math
from bookfig import Figs, B

F = Figs('au')
f = B.f

W, H = 600, 420
k = F.kit('chords')
cx, cy, R = 250, 205, 150
rv = 5                                         # Venus: about 1/32 of the Sun's diameter, as in a real transit
yN, yS = cy + 30, cy - 18                      # chords: the northern site sees Venus lower (farther south) on the Sun
tilt = math.radians(8)                         # the path slopes a little across the disc


def chord(y0):
    """The chord's ends on the Sun's limb for a straight line through (cx, y0) with the slope tilt."""
    dx, dy = math.cos(tilt), -math.sin(tilt)
    ox, oy = 0, y0 - cy
    b = ox * dx + oy * dy; c = ox * ox + oy * oy - R * R
    t1, t2 = -b - math.sqrt(b * b - c), -b + math.sqrt(b * b - c)
    return (cx + t1 * dx, y0 + t1 * dy), (cx + t2 * dx, y0 + t2 * dy)


def path(y0, col):
    (x1, y1), (x2, y2) = chord(y0)
    o = [f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" stroke="{col}" stroke-width="1.4" stroke-dasharray="5 4"/>']
    for i in range(6):
        t = (i + 0.5) / 6
        x, y = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
        o.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{rv}" fill="#0d1118"/>')
    return o, (x1, y1), (x2, y2)


s = [k.sun(cx, cy, R, glow=False)]
oN, aN, bN = path(yN, '#3d2a10')
oS, aS, bS = path(yS, '#3d2a10')
s += oN + oS
# labels on the right with leaders to the chords' right ends
s += [k.leader(422, yS - 30, bS[0] - 2, bS[1]), k.label(428, yS - 34, 'seen from the', size=15, weight=400), k.label(428, yS - 16, 'far south', size='md'),
      k.leader(422, yN + 34, bN[0] - 2, bN[1]), k.label(428, yN + 30, 'seen from the', size=15, weight=400), k.label(428, yN + 48, 'far north', size='md'),
      k.arrow(cx - 70, 40, cx + 40, 25, 'ink'), k.label(cx - 76, 44, 'Venus moves this way', size=15, weight=400, anchor='end'),
      k.label(16, 318, 'N', size='md'), k.arrow(22, 360, 22, 328, 'line'),
      k.label(cx, H - 32, 'two places on the Earth, two different paths:', size=15, weight=400, anchor='middle'),
      k.label(cx, H - 14, 'a longer one and a shorter one', size=15, weight=400, anchor='middle', color='ink'),
      k.label(W - 10, 22, 'Venus to scale with the Sun;', size='sm', anchor='end'),
      k.label(W - 10, 40, 'the gap between the paths is', size='sm', anchor='end'),
      k.label(W - 10, 58, 'drawn several times too wide', size='sm', anchor='end')]
F.save('chords', k, W, H, 'A transit of Venus from two places',
       'The Sun\'s disc, north up, with Venus, a small black dot, drawn six times along each of two dashed paths across it. '
       'Seen from a site far to the south, Venus crosses higher on the disc, on a longer path; seen from a site far to the north '
       'at the same time, it crosses lower, on a shorter path. The nearer Venus is to us, the farther apart the two paths. '
       'Venus is to scale with the Sun; the gap between the paths is drawn several times too wide.', s)
