"""Still figures of the chapter 'Star clusters and their ages' (tools/guide/book/clusters.html). Run by the build.
kinds: an open cluster and a globular cluster side by side as they might look in a small telescope (schematic star fields,
       seeded: loose and bluish-white against dense, round and yellowish). No real cluster."""
import math
from bookfig import Figs, B, C

F = Figs('clusters')
f = B.f

W, H = 600, 330
k = F.kit('kinds')
s = []
PW, PH = 284, 240
for bx, title in ((8, 'An open cluster'), (308, 'A globular cluster')):
    s.append(C.sky_box(k, bx, 34, PW, PH, rx=8, stars=40, seed=bx + 3))
    s.append(k.label(bx, 24, title, size='md'))
# open: a few dozen stars, loose, a few bright blue-white ones
r = C.rng(11); cx, cy = 8 + PW / 2, 34 + PH / 2
for i in range(46):
    a = r() * 2 * math.pi; d = 95 * math.sqrt(r()); m = r()
    T = 14000 if m > 0.86 else 8000 if m > 0.6 else 5800 if m > 0.3 else 4600
    s.append(k.star(cx + d * math.cos(a), cy + 0.8 * d * math.sin(a), 0.9 + 2.6 * m ** 3, temp=T, glow=3))
# globular: thousands of faint stars in a ball, densest in the middle, a few red giants
r = C.rng(5); cx, cy = 308 + PW / 2, 34 + PH / 2
gid = k.id('core')
s.append(f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#fff1c8" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffe2a0" stop-opacity="0.35"/>'
         f'<stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs><circle cx="{f(cx)}" cy="{f(cy)}" r="70" fill="url(#{gid})"/>')
for i in range(700):
    a = r() * 2 * math.pi; u = r(); d = 100 * u ** 2.2; m = r()
    T = 4000 if m > 0.97 else 5600
    s.append(f'<circle cx="{f(cx + d * math.cos(a))}" cy="{f(cy + d * math.sin(a))}" r="{f(0.55 + (1.6 if m > 0.97 else 0.5) * r())}" fill="{B.star_colour(T)}" fill-opacity="0.85"/>')
s.append(k.label(8, 34 + PH + 22, 'tens to thousands of stars, loosely', size='sm', color='ink'))
s.append(k.label(8, 34 + PH + 39, 'spread; young, in the Milky Way’s disk', size='sm', color='ink'))
s.append(k.label(308, 34 + PH + 22, 'hundreds of thousands of stars in a ball;', size='sm', color='ink'))
s.append(k.label(308, 34 + PH + 39, 'old, in the halo round the Milky Way', size='sm', color='ink'))
F.save('kinds', k, W, H, 'Open and globular clusters',
       'Two dark sky panels. Left, an open cluster: a few dozen stars scattered loosely, several of them bright and blue-white. '
       'Right, a globular cluster: a round ball of hundreds of faint, yellowish stars crowding together toward a glowing center, '
       'with a few brighter orange-red ones. Open clusters have tens to thousands of stars, are young and lie in the disk of the '
       'Milky Way; globular clusters have hundreds of thousands of stars, are old and lie in the halo around it.', s)
