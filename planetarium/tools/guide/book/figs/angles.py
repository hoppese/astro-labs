"""Still figures of the chapter 'Angles and parallax' (tools/guide/book/angles.html). Run by the build.
two-views: two observers on the Earth see a near Moon against different background stars (symbols; not to scale, no numbers).
square-on: the straight line between two observers, and its part square-on to the object (not to scale)."""
import math
from bookfig import Figs, B

F = Figs('angles')
f = B.f
def dirto(P, Q): return math.degrees(math.atan2(-(Q[1] - P[1]), Q[0] - P[0]))

# ---------------------------------------------------------------- two observers, one near object
W, H = 560, 410
k = F.kit('two-views')
E, RE = (92, 120), 58
def on_earth(a): return (E[0] + RE * math.cos(math.radians(a)), E[1] - RE * math.sin(math.radians(a)))
N_, S_ = on_earth(50), on_earth(-50)
M = (352, 120)
X = 550                                                   # where the lines of sight reach the background
def past(P): return (X, P[1] + (M[1] - P[1]) * (X - P[0]) / (M[0] - P[0]))
s = [k.earth(*E, RE, map=False),
     k.ray(*N_, *past(N_), 'sight'), k.ray(*S_, *past(S_), 'sight'),
     k.observer(*N_, up=50, h=22), k.observer(*S_, up=-50, h=22),
     k.label(N_[0] + 4, N_[1] - 34, 'northern observer', size='md', anchor='middle'),
     k.label(S_[0] + 4, S_[1] + 44, 'southern observer', size='md', anchor='middle'),
     k.label(E[0] - 8, E[1] + 5, 'Earth', size='md', anchor='middle', color='white', halo='dark'),
     k.moon(*M, 14), k.label(M[0], M[1] - 24, 'the Moon', size='md', anchor='middle'),
     k.arc(*M, 46, dirto(M, N_), dirto(M, S_) % 360, kind='key', label='shift', lr=70, italic=False),
     k.label(X, 20, 'on to the far-off stars', size='md', anchor='end')]
# the two views: the same patch of stars, the Moon in a different place in each
stars = [(0.1, 0.22, 1.6), (0.3, 0.74, 1.1), (0.55, 0.16, 1.3), (0.84, 0.34, 1.9), (0.72, 0.82, 1.2), (0.93, 0.68, 1.0), (0.18, 0.52, 0.9), (0.44, 0.9, 1.0)]
for i, (title, dy) in enumerate((('seen by the northern observer', 18), ('seen by the southern observer', -18))):
    bx, by, bw, bh = 10 + i * 280, 232, 260, 118
    s.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="8" fill="#0b1422" stroke="#3a4a63" stroke-width="1"/>')
    for (u, v, r) in stars: s.append(k.star(bx + u * bw, by + v * bh, r, temp=7000, glow=2.5))
    s.append(k.moon(bx + bw / 2, by + bh / 2 + dy, 13))
    s.append(k.label(bx + bw / 2, by + bh + 20, title, size='md', anchor='middle'))
s.append(k.note(W, H, 'not to scale: the Moon is drawn far too close, the shift far too big'))
F.save('two-views', k, W, H, 'Two observers, one near object',
       'The Earth on the left, with an observer near its top and one near its bottom. Their lines of sight to the Moon, on the right, '
       'cross at the Moon and go on to the distant stars. The angle between the two lines at the Moon is the shift. Below, two views of '
       'the same patch of stars: for the northern observer the Moon sits lower among the stars, for the southern observer higher. '
       'Not to scale: the Moon is drawn far too close and the shift far too big.', s)

# ---------------------------------------------------------------- the square-on part of the baseline
W, H = 540, 270
k = F.kit('square-on')
A, Bp, N = (70, 56), (190, 212), (490, 128)
C = (Bp[0], A[1])                                         # the corner: straight across from A, straight above B
s = [k.ray(*A, *N, 'sight'), k.ray(*Bp, *N, 'sight'),
     k.ray(*A, *C, 'guide'),
     f'<line x1="{A[0]}" y1="{A[1]}" x2="{Bp[0]}" y2="{Bp[1]}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.6" stroke-dasharray="6 4"/>',
     k.ray(*C, *Bp, 'key', head='none', width=4),
     k.rightAngle(*C, 180, -90, 10),
     k.marker(*A, 6), k.marker(*Bp, 6),
     k.label(A[0], A[1] - 14, 'observer 1', size='md', anchor='middle'),
     k.label(Bp[0] - 12, Bp[1] + 22, 'observer 2', size='md', anchor='end'),
     k.label(118, 160, 'the straight', size='md', anchor='end'), k.label(118, 178, 'line between', size='md', anchor='end'), k.label(118, 196, 'them', size='md', anchor='end'),
     k.label(C[0] + 10, 112, 'square-on', size='md', color='key'), k.label(C[0] + 10, 130, 'part', size='md', color='key'),
     k.moon(*N, 15), k.label(N[0], N[1] - 24, 'the Moon', size='md', anchor='middle'),
     k.arc(*N, 64, dirto(N, A), dirto(N, Bp) % 360, kind='key', label='shift', lr=86, italic=False),
     k.arrow(380, 250, 500, 250, 'ink'), k.label(372, 255, 'toward the Moon', size='md', anchor='end'),
     k.note(W, 30, 'not to scale')]
F.save('square-on', k, W, H, 'The square-on part of the baseline',
       'Two observers, marked with red dots, are joined by a slanted dashed line: the straight line between them. Lines of sight run from both to '
       'the Moon on the right, where they meet at a small angle, the shift. A right triangle shows the part of the straight line that runs across the '
       'line of sight, square-on to the Moon, drawn in orange. Only that part makes the shift. Not to scale.', s)
