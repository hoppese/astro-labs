"""Still figures of the chapter 'Binary stars and the masses of stars' (tools/guide/book/binaries.html). Run by the build.
eclipse: a generic eclipsing pair (a small hot star and a big cool one) seen nearly edge-on at four moments, and the light curve
         below with the same four moments marked: a deep, flat-bottomed dip when the hot star is hidden, a shallow one when it
         crosses the big star. Schematic: no real system (the binaries lab times Algol's eclipses)."""
import math
from bookfig import Figs, B, C

F = Figs('binaries')
f = B.f

W, H = 600, 470
k = F.kit('eclipse')
s = []
# ---- top: four moments, as seen from the Earth (the orbit nearly edge-on, drawn as a flat ellipse)
cols = [96, 232, 368, 504]
cy = 92
s.append(k.label(20, 26, 'As seen from the Earth (the orbit is edge-on to us)', size='md'))
BIG, SMALL = 26, 11
for i, x in enumerate(cols):
    s.append(k.orbit(x, cy, 52, ry=9))
    big = C.star_disc(k, x, cy, BIG, temp=4300)
    # the small hot star's place: right of the big one (1), behind it (2), left (3), in front (4)
    if i == 0: s.append(big + C.star_disc(k, x + 52, cy + 2, SMALL, temp=16000))
    if i == 1: s.append(big)                                          # hidden behind the big star
    if i == 2: s.append(big + C.star_disc(k, x - 52, cy - 2, SMALL, temp=16000))
    if i == 3: s.append(big + C.star_disc(k, x, cy + 4, SMALL, temp=16000))
    s.append(k.label(x, cy + 48, str(i + 1), size='lg', anchor='middle', color='key'))
s.append(k.label(cols[1], cy + 66, 'small star hidden', size='sm', anchor='middle'))
s.append(k.label(cols[3], cy + 66, 'small star in front', size='sm', anchor='middle'))
# ---- bottom: the light curve
c = C.Chart(k, 70, 200, 584, 400, (0, 1.12), (0.3, 1.08))
def flux(ph):
    """A schematic light curve: deep flat-bottomed primary eclipse at 0.25, shallow secondary at 0.75 (phase 0..1)."""
    def dip(ph, at, depth, w, flat):
        d = abs(ph - at)
        if d > w: return 0
        if d < flat: return depth
        return depth * (1 - (d - flat) / (w - flat))
    return 1 - dip(ph, 0.25 + 0.03, 0.62, 0.075, 0.03) - dip(ph, 0.75 + 0.03, 0.12, 0.075, 0.03)
s.append(c.axes())
s.append(c.fn(flux, 0, 1.1, n=440, c='ink'))
s.append(c.yticks([1.0], ['all the light'], size='sm'))
s.append(k.label(c.x0 - 9, c.Y(0.38) + 4, 'less', size='sm', anchor='end'))
s.append(C.vlabel(k, 24, 300, 'brightness', color='ink'))
s.append(c.xtitle('time ➝', dy=28, color='ink'))
for i, ph in enumerate([0.03, 0.28, 0.53, 0.78]):
    x, y = c.P(ph, flux(ph))
    s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="4" fill="#d2691e" style="fill:var(--f-key,#d2691e)"/>')
    s.append(k.label(x, y + (24 if i in (1, 3) else -12), str(i + 1), size='lg', anchor='middle', color='key'))
s.append(k.label(c.X(0.28), c.Y(0.38) + 44, 'deep dip', size='sm', anchor='middle', color='ink'))
s.append(k.label(c.X(0.78) + 2, c.Y(0.88) + 50, 'shallow dip', size='sm', anchor='middle', color='ink'))
s.append(k.note(W, H, 'schematic: no real star; sizes and dip depths drawn roughly'))
F.save('eclipse', k, W, H, 'An eclipsing binary and its light curve',
       'Top: a pair of stars seen with their orbit edge-on, at four moments: a big, cool, orange star and a small, hot, blue-white '
       'one. 1: side by side. 2: the small star is hidden behind the big one. 3: side by side again. 4: the small star crosses in '
       'front of the big one. Bottom: the brightness of the pair against time, with the same four moments marked. It is steady at '
       '1 and 3, drops in a deep, flat-bottomed dip at 2, when the small hot star is completely hidden, and in a shallow dip at 4, '
       'when the small star blocks a little of the big star. The pattern repeats once every orbit.', s)
