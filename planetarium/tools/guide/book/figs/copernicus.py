"""Still figures of the chapter 'Copernicus, Galileo and the phases of Venus' (tools/guide/book/copernicus.html). Run by the build.
elongation: the right triangle at greatest elongation, for an inner orbit drawn at a MADE-UP size (0.55 of the Earth's), so the
            figure's angle is not Venus's (the lab's answer). Not to scale (said).
two-models: Venus going round the Sun (every phase, small when full) and Venus on Ptolemy's epicycle (crescents only), from above,
            with how Venus looks at each numbered place. Sizes and the orbit made up; symbols."""
import math
from bookfig import Figs, B

F = Figs('copernicus')
f = B.f
def dirto(P, Q): return math.degrees(math.atan2(-(Q[1] - P[1]), Q[0] - P[0]))
def at(c, r, a): return (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))

# ---------------------------------------------------------------- greatest elongation
W, H = 560, 410
k = F.kit('elongation')
S, R, r = (230, 206), 170, 94
E = (S[0], S[1] + R)
eps = math.degrees(math.asin(r / R))
V = at(E, math.sqrt(R * R - r * r), 90 - eps)
X = at(E, 330, 90 - eps)
mid = ((S[0] + V[0]) / 2, (S[1] + V[1]) / 2)
nrm = math.radians(dirto(S, V) + 90)                       # the side of the radius away from the Earth
L1 = at(E, 112, (90 - eps) / 2 - 4)
s = [k.orbit(*S, R), k.orbit(*S, r),
     k.ray(*E, *X, 'sight'), k.ray(*E, *S, 'guide'),
     k.ray(*S, *V, 'line', head='none'),
     k.rightAngle(*V, dirto(V, S), dirto(V, E), 11),
     k.arc(*E, 70, 90 - eps, 90, kind='key'),
     k.leader(L1[0] + 4, L1[1] - 4, *at(E, 70, 90 - eps / 2)),
     k.label(L1[0] + 8, L1[1] - 4, 'greatest', size='md', color='key'),
     k.label(L1[0] + 8, L1[1] + 13, 'elongation', size='md', color='key'),
     k.sun(*S, 16), k.label(S[0] - 22, S[1] + 5, 'Sun', size='md', anchor='end'),
     k.earth(*E, 10, lat=90, sun=90), k.label(E[0], E[1] + 30, 'Earth', size='md', anchor='middle'),
     k.venus(*V, 8, sun=dirto(V, S), lit=0.5), k.label(V[0] + 16, V[1] + 4, 'inner planet', size='md'),
     k.label(mid[0] + 16 * math.cos(nrm), mid[1] - 16 * math.sin(nrm) + 4, 'orbit radius', size='sm', anchor='middle'),
     k.label(S[0] - 10, (S[1] + E[1]) / 2 + 30, '1 au', size='md', anchor='end'),
     k.label(X[0] - 10, X[1] + 6, 'line of sight', size='sm', anchor='end'),
     k.note(W, 30, 'from above · the inner orbit at a made-up size · not to scale')]
F.save('elongation', k, W, H, 'Greatest elongation',
       'From above: the Sun in the middle, the Earth’s orbit around it and a smaller orbit for an inner planet. From the Earth, at the bottom, '
       'a line of sight just touches the inner orbit at the planet. The radius from the Sun to the planet meets the line of sight at a right angle. '
       'The angle at the Earth between the Sun and the planet is marked as the greatest elongation. The side from the Sun to the Earth is 1 au. '
       'The inner orbit is drawn at a made-up size.', s)

# ---------------------------------------------------------------- the two pictures
W, H = 560, 450
k = F.kit('two-models')
def looks(V, Sun, Earth):
    """(radius in the strip, the side the Sun is on, lit fraction) for Venus at V seen from Earth."""
    d = math.dist(V, Earth)
    a1, a2 = math.radians(dirto(V, Sun)), math.radians(dirto(V, Earth))
    cosA = math.cos(a1) * math.cos(a2) + math.sin(a1) * math.sin(a2)
    side = 180 if V[0] > Sun[0] + 0.5 else 0 if V[0] < Sun[0] - 0.5 else 90
    return 1900 / d, side, (1 + cosA) / 2
s = []
# left: round the Sun
S, E, rv = (140, 120), (140, 262), 70
places = [80, 30, -20, -60]                               # degrees, screen angle round the Sun
s += [k.orbit(*S, rv, arrow=150), k.ray(*E, *S, 'guide'), k.sun(*S, 14), k.earth(*E, 9, lat=90, sun=90),
      k.label(E[0] + 16, E[1] + 5, 'Earth', size='md'), k.label(S[0] - 18, S[1] + 5, 'Sun', size='md', anchor='end'),
      k.label(140, 22, 'Copernicus: round the Sun', size='md', anchor='middle')]
row = []
for i, a in enumerate(places):
    V = at(S, rv, a)
    s += [k.venus(*V, 5, sun=dirto(V, S), lit=0.5), k.label(V[0] + 9, V[1] - 6, str(i + 1), size='md')]
    row.append(looks(V, S, E))
x = 34
for i, (rr, side, lit) in enumerate(row):
    s += [k.venus(x + rr, 352, rr, sun=side, lit=lit), k.label(x + rr, 400, str(i + 1), size='md', anchor='middle')]
    x += 2 * rr + 16
# right: Ptolemy's epicycle between the Earth and the Sun
S2, E2, C2, re = (420, 40), (420, 262), (420, 160), 62
s += [k.ray(*E2, *S2, 'guide'), k.orbit(*C2, re), k.sun(*S2, 14), k.earth(*E2, 9, lat=90, sun=90),
      k.label(E2[0] + 16, E2[1] + 5, 'Earth', size='md'), k.label(S2[0] + 20, S2[1] + 5, 'Sun', size='md'),
      k.label(C2[0] + re + 6, C2[1] + 40, 'epicycle', size='md'),
      k.label(420, 22, 'Ptolemy: on an epicycle', size='md', anchor='middle')]
row = []
for i, a in enumerate([95, 25, -35, -145]):
    V = at(C2, re, a)
    s += [k.venus(*V, 5, sun=dirto(V, S2), lit=0.5), k.label(V[0] + (9 if V[0] >= C2[0] else -9), V[1] - 6, str(i + 1), size='md', anchor='start' if V[0] >= C2[0] else 'end')]
    row.append(looks(V, S2, E2))
x = 300
for i, (rr, side, lit) in enumerate(row):
    s += [k.venus(x + rr, 352, rr, sun=side, lit=lit), k.label(x + rr, 400, str(i + 1), size='md', anchor='middle')]
    x += 2 * rr + 16
s += [k.label(10, 302, 'how Venus looks from the Earth at each numbered place:', size='md')]
s.append(k.note(W, H, 'from above · symbols, sizes made up · not to scale'))
F.save('two-models', k, W, H, 'Venus in the two pictures',
       'Two drawings from above. Left, Copernicus: Venus goes round the Sun, with the Earth below. At place 1, on the far side of the Sun, '
       'Venus looks small and nearly full; at places 2 and 3 it is larger and about half lit, then gibbous to crescent; at place 4, near us, it is a big crescent. '
       'Right, Ptolemy: Venus rides an epicycle whose center lies on the line between the Earth and the Sun, always nearer than the Sun. '
       'At every place on the epicycle we see mostly its dark side: a crescent, or almost nothing lit, larger when it is nearer to us. Symbols, not to scale.', s)
