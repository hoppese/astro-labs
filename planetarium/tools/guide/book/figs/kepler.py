"""Still figures of the chapter 'Kepler's laws' (tools/guide/book/kepler.html). Run by the build.
ellipse: an ellipse with its foci, semimajor axis, perihelion and aphelion; eccentricity 0.6, far more than any planet's (said).
triangulation: Kepler's two sightings of Mars one Mars year apart, crossing at Mars. In one Mars year the Earth goes round almost
               twice and ends a little short of where it started. Positions made up (the lab's angles are not
               used), Mars's orbit not drawn (its shape is the lab's answer). Not to scale."""
import math
from bookfig import Figs, B

F = Figs('kepler')
f = B.f
def at(c, r, a): return (c[0] + r * math.cos(math.radians(a)), c[1] - r * math.sin(math.radians(a)))

# ---------------------------------------------------------------- the ellipse
W, H = 560, 380
k = F.kit('ellipse')
C, A, E_ = (254, 180), 178, 0.6
c, b = A * E_, A * math.sqrt(1 - E_ * E_)
Fs, Fe = (C[0] + c, C[1]), (C[0] - c, C[1])
Pp, Ap = (C[0] + A, C[1]), (C[0] - A, C[1])
s = [k.orbit(C[0], C[1], A, ry=b, arrow=60),
     k.ray(*Ap, *Pp, 'guide'),
     k.bracket(C[0], C[1], Pp[0], Pp[1], off=30, label='semimajor axis a', lo=16, size='md'),
     k.sun(*Fs, 13), k.label(Fs[0], Fs[1] + 32, 'Sun, at one focus', size='md', anchor='middle'),
     f'<path d="M{f(Fe[0] - 5)},{f(Fe[1] - 5)}L{f(Fe[0] + 5)},{f(Fe[1] + 5)}M{f(Fe[0] - 5)},{f(Fe[1] + 5)}L{f(Fe[0] + 5)},{f(Fe[1] - 5)}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.8"/>',
     k.label(Fe[0], Fe[1] + 26, 'empty focus', size='md', anchor='middle'),
     f'<circle cx="{f(C[0])}" cy="{f(C[1])}" r="2.5" fill="#66717d"/>', k.label(C[0], C[1] + 22, 'center', size='sm', anchor='middle'),
     k.marker(*Pp, 5), k.label(Pp[0] + 10, Pp[1] - 4, 'perihelion:', size='md'), k.label(Pp[0] + 10, Pp[1] + 14, 'nearest the Sun', size='sm'),
     k.marker(*Ap, 5), k.label(Ap[0] - 10, Ap[1] - 4, 'aphelion:', size='md', anchor='end'), k.label(Ap[0] - 10, Ap[1] + 14, 'farthest', size='sm', anchor='end'),
     k.note(W, H, 'eccentricity 0.6: far more oval than any planet’s orbit')]
F.save('ellipse', k, W, H, 'An ellipse and its parts',
       'An oval orbit. The Sun sits at one focus, to the right of center; the other focus, to the left, is empty and marked with a cross. '
       'The long axis runs through both foci. Half of it, from the center to the end, is the semimajor axis a. The end nearest the Sun is the '
       'perihelion, the far end the aphelion. The eccentricity is 0.6, far more oval than any planet’s orbit.', s)

# ---------------------------------------------------------------- two sightings of Mars
W, H = 560, 380
k = F.kit('triangulation')
S, R = (272, 244), 104
E1, E2 = at(S, R, 115), at(S, R, 115 - 43)    # almost two turns of the Earth: a little short of the start
M = at(S, 184, 93)
def past(P, Q, L): d = math.dist(P, Q); return (P[0] + (Q[0] - P[0]) * L / d, P[1] + (Q[1] - P[1]) * L / d)
s = [k.orbit(*S, R, arrow=215),
     k.ray(*E1, *past(E1, M, math.dist(E1, M) + 40), 'sight'), k.ray(*E2, *past(E2, M, math.dist(E2, M) + 40), 'sight'),
     k.ray(*S, *E1, 'guide'), k.ray(*S, *E2, 'guide'),
     k.sun(*S, 15), k.label(S[0] - 24, S[1] + 5, 'Sun', size='md', anchor='end'),
     k.earth(*E1, 9, lat=90, sun=115 + 180), k.label(E1[0] - 16, E1[1] + 5, 'Earth, first sighting', size='md', anchor='end'),
     k.earth(*E2, 9, lat=90, sun=72 + 180), k.label(E2[0] + 16, E2[1] + 5, 'Earth, one Mars year later', size='md'),
     k.mars(*M, 8), k.label(M[0] + 18, M[1] - 2, 'Mars: the same place', size='md'), k.label(M[0] + 18, M[1] + 16, 'both times', size='md'),
     k.note(W, H, 'from above · positions made up · not to scale')]
F.save('triangulation', k, W, H, 'Two sightings of Mars, one Mars year apart',
       'From above: the Sun with the Earth’s orbit around it. The Earth is shown at two places, at the first sighting and one Mars year later. '
       'In that time the Earth has gone round almost twice, so the second place is a little short of the first. '
       'From each, a line of sight runs toward Mars. Mars is at the same place both times, so the two lines cross there. Positions are made up; '
       'not to scale.', s)
