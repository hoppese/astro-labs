"""Still figures of the chapter 'Newton's gravity and orbits' (tools/guide/book/gravity.html). Run by the build.
cannonball: Newton's mountain. Balls fired sideways from the top at four speeds: two fall back to the ground, one falls all
            the way round (an orbit), one escapes. The paths are real Kepler paths (ellipses and a hyperbola) for the drawn
            sizes; the mountain is drawn far too tall (said in the note)."""
import math
from bookfig import Figs, B

F = Figs('gravity')
f = B.f

# ---------------------------------------------------------------- Newton's cannonball
W, H = 600, 440
k = F.kit('cannonball')
cx, cy, R, r0 = 310, 250, 118, 152            # the Earth's center and radius; the mountain top's distance from the center


def P(r, phi):
    """A point at distance r from the Earth's center, phi degrees clockwise from straight up."""
    a = math.radians(phi)
    return (cx + r * math.sin(a), cy - r * math.cos(a))


def path(q2, stop):
    """The path of a ball fired sideways (to the right) from the mountain top at q2 = (speed / circular speed) squared.
    q2 < 1: an ellipse with its far point at the top; q2 > 1: periapsis at the top. stop(r, x, y) ends it."""
    pts = []
    for i in range(0, 3600):
        phi = i * 0.1
        if q2 < 1:
            e = 1 - q2; r = r0 * (1 - e) / (1 - e * math.cos(math.radians(phi)))
        else:
            e = q2 - 1; c = 1 + e * math.cos(math.radians(phi))
            if c <= 0.02: break
            r = r0 * (1 + e) / c
        x, y = P(r, phi)
        pts.append((x, y))
        if stop(r, x, y): break
    return pts


def d(pts): return 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts[::3] + [pts[-1]])


def end_angle(pts):
    (x1, y1), (x2, y2) = pts[-6], pts[-1]
    return math.degrees(math.atan2(-(y2 - y1), x2 - x1))


ground = lambda r, x, y: r <= R + 0.5
off = lambda r, x, y: x > W - 14 or y > H - 40
A = path(0.45, ground)
Bp = path(0.80, ground)
E = path(2.2, off)
s = [k.earth(cx, cy, R, lat=25, lon=-20),
     # the mountain: a dark wedge standing on the ground, far too tall
     f'<path d="M{f(cx - 26)},{f(cy - R + 6)} L{f(cx - 3)},{f(cy - r0 + 1)} L{f(cx + 3)},{f(cy - r0 + 1)} L{f(cx + 26)},{f(cy - R + 6)} Z" fill="#6b5a45" stroke="#3d3226" stroke-width="1"/>',
     k.orbit(cx, cy, r0, arrow=-30, dir=-1),
     k.path(d(A), 'ink', end=(*A[-1], end_angle(A))),
     k.path(d(Bp), 'ink', end=(*Bp[-1], end_angle(Bp))),
     k.path(d(E), 'ink', end=(*E[-1], end_angle(E))),
     f'<circle cx="{cx}" cy="{f(cy - r0)}" r="4" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>',
     k.arrow(cx + 6, cy - r0 - 16, cx + 52, cy - r0 - 16, 'key'),
     k.label(cx - 8, cy - r0 - 11, 'fired sideways', size='md', weight=400, anchor='end')]
# number tags at the end of each path, and a key in the empty top-left corner
ax, ay = A[-1]; bx, by = Bp[-1]; ex, ey = E[-1]
def tag(x, y, n): return k.label(x, y, n, size=16, anchor='middle', weight=700)
s += [tag(ax + 12, ay - 4, '1'), tag(bx + 14, by + 4, '2'), tag(cx - r0 - 12, cy + 5, '3'), tag(ex - 6, ey - 14, '4'),
      k.label(cx, cy + 6, 'the Earth', size='md', anchor='middle', color='white', halo='dark')]
for i, (n, t) in enumerate([('1', 'slow: lands nearby'), ('2', 'faster: lands farther round'), ('3', 'fast enough: an orbit'), ('4', 'faster still: escapes')]):
    y = [30, 56, 82, 108][i]
    if n: s.append(tag(17, y, n))
    s.append(k.label(30, y, t, size=15.5, weight=400, color='ink'))
s.append(k.note(W, H, 'the mountain is drawn hundreds of times too tall · not to scale'))
F.save('cannonball', k, W, H, 'Newton’s cannonball',
       'The Earth with a very tall mountain on top. A cannon on the summit fires balls sideways at four speeds. Ball 1, slow, '
       'curves down and lands nearby. Ball 2, faster, lands farther round the Earth. Ball 3, fast enough, falls toward the Earth '
       'all the time but the ground curves away beneath it just as fast, so it goes all the way round and comes back to the '
       'mountain: an orbit. Ball 4, faster still, curves a little and escapes into space. The mountain is drawn far too tall.', s)
