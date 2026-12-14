"""Still figures of the chapter 'Comets, asteroids and meteors' (tools/guide/book/small-bodies.html). Run by the build.
tails: a long comet orbit with the Sun at one focus; the comet at four places (far out with no tail, coming in, at
       perihelion, going out), its tails always pointing away from the Sun. Orbit shape and tail lengths are symbolic."""
import math
from bookfig import Figs

F = Figs('small-bodies')
W, H = 560, 300
k = F.kit('tails')
cx, cy, rx, ry = 222, 156, 196, 92
c = math.sqrt(rx * rx - ry * ry)
S = (cx + c, cy)                                          # the Sun at the right-hand focus
def P(t): return (cx + rx * math.cos(math.radians(t)), cy - ry * math.sin(math.radians(t)))
def away(p): return math.degrees(math.atan2(-(p[1] - S[1]), p[0] - S[0]))     # screen angle from the Sun to p
s = [k.orbit(cx, cy, rx, ry=ry, arrow=140, dir=-1), k.orbit(cx, cy, rx, ry=ry, arrow=-140, dir=-1)]
s.append(k.sun(*S, 13) + k.label(S[0], S[1] + 34, 'Sun', size='md', anchor='middle'))
# far out: a bare nucleus
A = P(180)
s.append(f'<circle cx="{A[0]:.1f}" cy="{A[1]:.1f}" r="3" fill="#c9c4ba" stroke="#5c6a7a" stroke-width="0.8"/>')
s.append(k.label(A[0] + 12, A[1] - 12, 'far out: frozen,', size='md') + k.label(A[0] + 12, A[1] + 8, 'no tail', size='md'))
# coming in, perihelion, going out: tails grow near the Sun and point away from it
for t, r, L, lab, dx, dy, anc in [(118, 6, 52, 'coming in', 10, -24, 'middle'), (5, 9, 96, 'near the Sun', 0, 0, None),
                                  (-62, 7, 66, 'going out: tail first', 14, 32, 'start')]:
    p = P(t)
    s.append(k.comet(*p, r, tail=away(p), length=L))
    if anc: s.append(k.label(p[0] + dx, p[1] + dy, lab, size='md', anchor=anc))
pp = P(5)
s.append(k.label(pp[0] + 4, pp[1] - 58, 'near the Sun:', size='md', anchor='end') + k.label(pp[0] + 4, pp[1] - 42, 'the longest tails', size='md', anchor='end'))
s.append(k.note(W, H, 'orbit shape and tails symbolic · not to scale'))
F.save('tails', k, W, H, 'A comet round its orbit',
       'A long oval orbit with the Sun near its right-hand end. The comet is drawn at four places. Far out at the left end it is '
       'a small frozen nucleus with no tail. Coming in along the top it has a short tail, pointing away from the Sun. Near the '
       'Sun it has its longest tails, pointing away from the Sun. Going out along the bottom its tail still points away from the '
       'Sun, so it now leads the comet: it travels tail first. Arrows on the orbit show the direction of motion.', s)
