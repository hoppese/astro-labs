"""Still figures of the chapter 'Relativity' (tools/guide/book/relativity.html). Run by the build.
sheet: the rubber-sheet picture of curved space: a sheet dented by the Sun, and a star's light bending as it passes, so the star
       seems shifted outward from the Sun. An analogy (two dimensions standing in for three), with the bending hugely exaggerated."""
import math
from bookfig import Figs, B

F = Figs('relativity')
f = B.f

W, H = 600, 352
k = F.kit('sheet')
CX, CY = 300, 178                               # the Sun, at the center of the dent
A, WD = 0.42, 64                                # how hard the sheet is pulled in, and over what width


def P(x, y):
    """A point of the flat grid (relative to the Sun) to where the dented sheet puts it, seen from above: pulled toward the Sun."""
    r = math.hypot(x, y)
    if r < 1e-6: return (CX, CY)
    q = 1 - A / (1 + (r / WD) ** 2)
    return (CX + x * q, CY + y * q)


def path(pts): return 'M' + ' L'.join(f'{f(a)},{f(b)}' for a, b in pts)


s = []
gid = k.id('well')
s.append(f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#66717d" stop-opacity="0.35"/><stop offset="1" stop-color="#66717d" stop-opacity="0"/></radialGradient></defs>'
         f'<circle cx="{CX}" cy="{CY}" r="110" fill="url(#{gid})"/>')
grid = 'stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-opacity="0.6" stroke-width="1" fill="none"'
for y in range(-140, 141, 28):
    s.append(f'<path d="{path([P(x, y) for x in range(-280, 281, 4)])}" {grid}/>')
for x in range(-280, 281, 28):
    s.append(f'<path d="{path([P(x, y) for y in range(-140, 141, 4)])}" {grid}/>')
s.append(k.sun(CX, CY, 17))
s.append(k.label(CX, CY + 40, 'the Sun', size='md', anchor='middle'))
# the light: from a far star (left) past the Sun to the Earth (right), bending toward the Sun
B0, KB = 92, 0.16
def ray_y(x): return -(B0 - KB * (math.hypot(x, 40) - 40))
pts = [(CX + x, CY + ray_y(x)) for x in range(-262, 263, 4)]
s.append(f'<path d="{path(pts)}" fill="none" stroke="#c98a12" style="stroke:var(--f-ray-u,#c98a12)" stroke-width="2.4" stroke-linecap="round"/>')
s.append(k.head(*pts[-1], math.atan2(-(pts[-1][1] - pts[-2][1]), pts[-1][0] - pts[-2][0]), 'light'))
st, ea = pts[0], pts[-1]
s.append(k.star(st[0], st[1], 5, temp=9000))
s.append(k.label(st[0] - 4, st[1] + 26, 'the star', size='md'))
s.append(k.earth(ea[0] + 12, ea[1] + 2, 9))
s.append(k.label(ea[0] + 6, ea[1] + 30, 'Earth', size='md', anchor='middle'))
# where the star seems to be: straight back along the light's last direction
d = (pts[-1][0] - pts[-6][0], pts[-1][1] - pts[-6][1]); L = math.hypot(*d)
ux, uy = d[0] / L, d[1] / L
seen = (ea[0] - ux * (ea[0] - st[0]), ea[1] - uy * (ea[0] - st[0]))
s.append(k.ray(ea[0], ea[1], *seen, 'sight'))
s.append(f'<circle cx="{f(seen[0])}" cy="{f(seen[1])}" r="6" fill="none" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1.2" stroke-dasharray="2 2"/>')
s.append(k.label(seen[0] - 8, seen[1] - 12, 'where the star seems to be', size='md', color='muted'))
s.append(k.note(W, H, 'seen from above · an analogy · the bending drawn tens of thousands of times too big'))
F.save('sheet', k, W, H, 'Curved space bends light',
       'The rubber-sheet picture of general relativity, seen from above. A square grid is dented around the Sun, so its lines are '
       'pulled in toward the Sun. Light from a star on the left passes above the Sun and curves toward it on its way '
       'to the Earth on the right. Traced straight back from the Earth, the light seems to come from a point farther from the '
       'Sun than the star really is. The picture is an analogy (two dimensions stand in for three), and the bending is drawn '
       'tens of thousands of times bigger than it really is.', s)
