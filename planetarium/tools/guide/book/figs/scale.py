"""Still figures of the chapter 'How far away is everything?' (tools/guide/book/scale.html). Run by the build.
ladder: a vertical powers-of-ten ruler of distances in km, from the Earth's size to the Milky Way, each rung labelled.
squares: the inverse-square law: the same light spread over 1, 4 and 9 squares at distances d, 2d and 3d (symbols)."""
import math
from bookfig import Figs, B

F = Figs('scale')
f = B.f
SUP = str.maketrans('0123456789-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻')
def p10(n): return '10' + str(n).translate(SUP)

# ---------------------------------------------------------------- ladder
W, H = 560, 560
k = F.kit('ladder')
X, Y0, Y1, N0, N1 = 150, 520, 46, 3, 19                         # the axis: 10^3 km at the bottom, 10^19 km at the top
def Y(lg): return Y0 - (lg - N0) * (Y0 - Y1) / (N1 - N0)
s = [k.ray(X, Y0 + 8, X, Y1 - 14, 'line', head='end')]
for n in range(N0, N1 + 1):
    y = Y(n)
    s.append(f'<line x1="{X - 6}" y1="{f(y)}" x2="{X}" y2="{f(y)}" stroke="currentColor" style="stroke:var(--f-muted,#6b7280)" stroke-width="1"/>')
    if n % 2 == 1: s.append(k.label(X - 10, y + 4.5, p10(n) + ' km', size='sm', anchor='end'))
# rungs: (log10 of km, name, value line, drawing)
R = [(math.log10(12700), 'the Earth', 'about 12,700 km across', lambda x, y: k.earth(x, y, 10, lon=-20, lat=20)),
     (math.log10(384000), 'the Moon', 'about 384,000 km away', lambda x, y: k.moon(x, y, 6)),
     (math.log10(1.5e8), 'the Sun', '150 million km away: 1 au', lambda x, y: k.sun(x, y, 10)),
     (math.log10(4.5e9), 'Neptune, the farthest planet', 'about 30 au from the Sun', lambda x, y: k.neptune(x, y, 7)),
     (math.log10(4.0e13), 'the nearest stars', 'a few light-years', lambda x, y: k.star(x, y, 3.5, temp=5200)),
     (math.log10(9.5e17), 'across the Milky Way', 'about 100,000 light-years', lambda x, y: k.galaxy(x, y, 16, ratio=0.4, rot=20))]
for lg, name, val, draw in R:
    y = Y(lg)
    s.append(f'<circle cx="{X}" cy="{f(y)}" r="3.4" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>')
    s.append(k.leader(X + 52, y, X + 4, y, dot=False))
    s.append(draw(X + 72, y))
    s.append(k.label(X + 100, y - 2, name, size='md') + k.label(X + 100, y + 16, val, size='sm'))
s.append(k.label(X - 10, 24, 'distance', size='md', anchor='end'))
s.append(k.note(W, H, 'each mark is 10 times the one below · bodies not to scale'))
F.save('ladder', k, W, H, 'Distances on a powers-of-ten ruler',
       'A vertical ruler of distances in kilometers, from 10 to the 3 at the bottom to 10 to the 19 at the top. Each mark is ten '
       'times the one below it. Marked on it: the Earth, about 12,700 km across; the Moon, about 384,000 km away; the Sun, '
       '150 million km away, which is 1 au; Neptune, the farthest planet, about 30 au from the Sun; the nearest stars, a few '
       'light-years away; and the Milky Way, about 100,000 light-years across. On an ordinary ruler all but the last would be '
       'squashed into the bottom.', s)

# ---------------------------------------------------------------- squares
W, H = 600, 330
k = F.kit('squares')
S = (50, 165)                                                    # the source
D, A, SK = 170, 30, (0.45, -0.32)                                # d in drawing units; half-height of the square at d; the depth skew
def plate(n):
    """The corners of the square of side 2*A*n at distance n*d, drawn as a parallelogram (a square seen at a slant)."""
    x, h = S[0] + n * D, A * n
    dx, dy = SK[0] * h, SK[1] * h
    return [(x - dx, S[1] - h - dy), (x + dx, S[1] - h + dy), (x + dx, S[1] + h + dy), (x - dx, S[1] + h - dy)]
s = []
P3 = plate(3)
for c in P3: s.append(k.ray(*S, *c, 'guide'))                     # the edges of the beam, out to the third square
for n in (1, 2, 3):
    P = plate(n)
    s.append(f'<path d="M{f(P[0][0])},{f(P[0][1])} L{f(P[1][0])},{f(P[1][1])} L{f(P[2][0])},{f(P[2][1])} L{f(P[3][0])},{f(P[3][1])} Z" '
             f'fill="#f2c46d" fill-opacity="{0.55 / n:.3f}" stroke="#c98a12" stroke-width="1.2"/>')
    for i in range(1, n):                                         # the grid lines: n by n squares
        t = i / n
        a = (P[0][0] + (P[3][0] - P[0][0]) * t, P[0][1] + (P[3][1] - P[0][1]) * t); b = (P[1][0] + (P[2][0] - P[1][0]) * t, P[1][1] + (P[2][1] - P[1][1]) * t)
        c = (P[0][0] + (P[1][0] - P[0][0]) * t, P[0][1] + (P[1][1] - P[0][1]) * t); e = (P[3][0] + (P[2][0] - P[3][0]) * t, P[3][1] + (P[2][1] - P[3][1]) * t)
        s.append(f'<path d="M{f(a[0])},{f(a[1])}L{f(b[0])},{f(b[1])}M{f(c[0])},{f(c[1])}L{f(e[0])},{f(e[1])}" stroke="#c98a12" stroke-width="0.9" fill="none"/>')
    x = S[0] + n * D
    s.append(k.label(x, 318, f'{n * n} square{"s" if n > 1 else ""}', size='md', anchor='middle'))
    s.append(k.label(x, 300, ['each gets all of it', 'each gets ¼', 'each gets ⅑'][n - 1], size='sm', anchor='middle'))
    s.append(k.label(x, S[1] - 1.32 * A * n - 12, ['d', '2d', '3d'][n - 1], size='md', anchor='middle', italic=True))
s.append(k.star(*S, 5, temp=5800) + k.label(S[0], S[1] + 28, 'light', size='sm', anchor='middle') + k.label(S[0], S[1] + 44, 'source', size='sm', anchor='middle'))
F.save('squares', k, W, H, 'The same light spread over more squares',
       'Light from a small source spreads out in a widening beam. At distance d it covers one square. At twice the distance it '
       'covers a square twice as wide and twice as tall: 4 of the first squares, so each gets a quarter of the light. At three '
       'times the distance it covers 9 squares, so each gets a ninth.', s)
