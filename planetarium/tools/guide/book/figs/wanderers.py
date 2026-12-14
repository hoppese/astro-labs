"""Still figures of the chapter 'The wanderers: planets in the sky' (tools/guide/book/wanderers.html). Run by the build.
loop: a retrograde loop among the stars, one dot a week, for a MADE-UP outer planet (2.4 au, orbit tilted 4 degrees), the same model
      as the chapter's interactive (ix/wanderers.js). Up and down stretched (said in the note). Not Mars: Mars's loop is a lab's answer."""
import math
from bookfig import Figs, B

F = Figs('wanderers')
f = B.f
A, INC = 2.4, math.radians(4)
P = A ** 1.5
PH = math.pi - math.pi / P                       # opposition at t = 0.5 yr


def sky(t):
    """Ecliptic longitude and latitude (degrees) of the made-up planet seen from the Earth at time t (years)."""
    e, p = 2 * math.pi * t, 2 * math.pi * t / P + PH
    ex, ey = math.cos(e), math.sin(e)
    px, py, pz = A * math.cos(p), A * math.sin(p), A * math.sin(INC) * math.cos(p - math.pi + 0.25)
    dx, dy = px - ex, py - ey
    lam = math.degrees(math.atan2(dy, dx)) % 360
    return lam, math.degrees(math.atan2(pz, math.hypot(dx, dy)))


W, H = 560, 300
k = F.kit('loop')
bx, by, bw, bh = 10, 10, 540, 240
LC, SX, SY, LATC = 181, 4.6, 4.6 * 5, 4.6        # 5 times stretched up and down
X = lambda lam: bx + bw / 2 - (lam - LC) * SX     # east to the left
Y = lambda lat: by + bh / 2 - (lat - LATC) * SY
s = [f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="8" fill="#0b1422"/>']
r = 7
for i in range(30):                              # background stars, the same every time
    r = (r * 9301 + 49297) % 233280; u = r / 233280
    r = (r * 9301 + 49297) % 233280; v = r / 233280
    r = (r * 9301 + 49297) % 233280; m = r / 233280
    x, y = bx + 12 + u * (bw - 24), by + 12 + v * (bh - 24)
    if 100 < x < 460 and 60 < y < 200: continue
    s.append(k.star(x, y, 0.7 + 1.3 * m * m, temp=6000 + 4000 * m, glow=2.2))
pts = [sky(0.12 + 7 / 365.25 * i) for i in range(41)]
for i, (lam, lat) in enumerate(pts):
    s.append(f'<circle cx="{f(X(lam))}" cy="{f(Y(lat))}" r="{3.6 if i % 4 == 0 else 2.4}" fill="#f0b46a"/>')
# arrows along the track: east at the start, west in the middle, east at the end
for i0, i1, dy in ((2, 4, 18), (20, 22, -18), (36, 38, 18)):
    (l0, b0), (l1, b1) = pts[i0], pts[i1]
    s.append(k.arrow(X(l0), Y(b0) + dy, X(l1), Y(b1) + dy, 'ink', width=1.6).replace('var(--f-ink', 'var(--onsky').replace('#2a323d', '#e9e4d6'))
s += [k.label(bx + 14, by + 24, 'east', size='md', color='onsky', halo=False),
      k.label(bx + bw - 14, by + 24, 'west', size='md', color='onsky', halo=False, anchor='end'),
      k.label(X(pts[20][0]), Y(pts[20][1]) - 30, 'backing up (retrograde)', size='md', color='onsky', halo=False, anchor='middle'),
      k.label(bx + bw - 14, by + bh - 14, 'one dot a week', size='sm', color='onsky', halo=False, anchor='end'),
      k.note(W, H, 'a made-up planet · the up-and-down drawn 5 times too big')]
F.save('loop', k, W, H, 'A retrograde loop among the stars',
       'A dark patch of sky with stars, east on the left and west on the right. A track of dots, one a week, shows a planet moving among the stars. '
       'It starts on the right moving east (left), slows, backs up toward the west for some weeks, then turns again and carries on east, '
       'making a flattened loop. A made-up planet; the up-and-down is drawn 5 times too big.', s)
