"""Figures for guide/mars-parallax.html (Cassini in Paris, Richer in Cayenne, 1672).
mp_two: two observers far apart on the Earth see Mars against different background stars; an inset shows the two Marses in the sky.
mp_square: the square-on baseline (shared drawing with the transit guide).
mp_map: Kepler's laws give the solar system's shape in au; one distance in km gives its size.
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py; the Earth has no map (the angles are exaggerated).
None is to scale and none shows the measured angle or a distance in km: the diagrams must not hand over an answer."""
import math, os
import bodies as B
import chartkit as C
from transit_figs import square, site, NORTH, SOUTH
f = B.f
HERE = os.path.dirname(os.path.abspath(__file__))


def two():
    W, H = 760, 330
    k = B.Kit('mp1')
    ex, ey, er = 90, 170, 54
    mx, my = 360, 170
    bx = 600
    aP, aC = math.radians(49), math.radians(5)
    P = (ex + er * math.cos(aP), ey - er * math.sin(aP)); Cy = (ex + er * math.cos(aC), ey - er * math.sin(aC))
    s = [k.earth(ex, ey, er, map=False) + k.label(ex, ey + er + 22, 'Earth', size='sm', anchor='middle', color='ink')]
    labs = []
    for (ox, oy), c, nm, dy in ((P, NORTH, 'Paris', -10), (Cy, SOUTH, 'Cayenne', 20)):
        ty = oy + (my - oy) * (bx - ox) / (mx - ox)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{bx}" y2="{f(ty)}" {C.stroke(c, 1.5)}/>')
        s.append(site(ox, oy, c))
        labs.append(k.label(ox + (0 if dy < 0 else 10), oy + dy, nm, size='sm', anchor='middle' if dy < 0 else 'start', color=c))
    s += labs
    for i in range(8):
        s.append(k.star(bx + 6 + (i % 2) * 10, 36 + i * 36, 2.4, temp=7000, glow=0))
    s.append(k.label(bx + 10, H - 9, 'far stars', size='sm', anchor='middle'))
    s.append(k.mars(mx, my, 9, sun=90) + k.label(mx, my - 16, 'Mars', anchor='middle'))
    x0, y0, w, h = 640, 60, 112, 200
    s.append(C.sky_box(k, x0, y0, w, h, rx=8))
    for (dx, dy) in ((18, 22), (90, 40), (30, 150), (84, 178), (60, 96), (14, 112)):
        s.append(k.star(x0 + dx, y0 + dy, 1.6, temp=7000, glow=2.5))
    cx_, cyP, cyC = x0 + w / 2, y0 + 118, y0 + 82
    s.append(k.mars(cx_, cyP, 13))
    s.append(f'<circle cx="{f(cx_)}" cy="{f(cyC)}" r="13" fill="none" stroke="#c9d3df" stroke-width="1.3" stroke-dasharray="4 3"/>')
    s.append(k.label(cx_, y0 + h - 24, 'solid: from Paris', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.label(cx_, y0 + h - 8, 'dashed: Cayenne', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.label(cx_, y0 - 9, 'the sky, north up', size='sm', anchor='middle'))
    s.append(k.label(10, H - 9, 'side view, north up · not to scale', size='sm'))
    return k.svg(W, H, 'Mars from Paris and from Cayenne',
                 'A side view, north up. The Earth on the left, with Paris far north and Cayenne near the equator. Mars in the middle, and far stars to the right. '
                 'The line of sight from Paris through Mars reaches the stars lower than the line from Cayenne. An inset shows the sky: Mars as seen from Paris, and a dashed circle for Mars as seen from Cayenne, a little higher among the same stars.', '\n'.join(s))


def mapfig():
    W, H = 760, 320
    k = B.Kit('mp3')
    cx, cy = 240, 150
    rE, rM = 80, 118
    th = math.radians(10)
    E = (cx + rE * math.cos(th), cy - rE * math.sin(th)); M = (cx + rM * math.cos(th), cy - rM * math.sin(th))
    s = [k.orbit(cx, cy, rE), k.orbit(cx - 12, cy + 4, rM + 10)]
    s.append(k.sun(cx, cy, 16) + k.label(cx, cy + 34, 'Sun', size='sm', anchor='middle', color='ink'))
    s.append(k.ray(cx, cy, *E, 'guide'))
    s.append(k.label((cx + E[0]) / 2, (cy + E[1]) / 2 + 18, '1 au', size='sm', anchor='middle', color='ink'))
    s.append(k.ray(*E, *M, 'key', head='none', width=3))
    s.append(k.earth(*E, 8, lat=90, sun=180 + 10) + k.mars(*M, 7, sun=190))
    s.append(k.label(E[0] - 4, E[1] + 24, 'Earth', size='sm', anchor='middle', color='ink') + k.label(M[0] + 12, M[1] + 5, 'Mars', size='sm', color='ink'))
    tx = 470
    s.append(k.label(tx, 70, 'Earth to Mars:'))
    s.append(k.label(tx, 96, 'in au: from Kepler’s laws (the activity gives it)', size='sm', color='ink'))
    s.append(k.label(tx, 120, 'in km: from the parallax (you measure it)', size='sm', color='ink'))
    s.append(k.label(tx, 170, 'so one au in km is'))
    s.append(k.label(tx, 196, 'the same distance in km,', size='sm', color='ink') + k.label(tx, 218, 'divided by the same distance in au', size='sm', color='ink'))
    ex_, ey_ = (E[0] + M[0]) / 2 + 6, (E[1] + M[1]) / 2 - 8
    s.append(k.path(f'M{tx - 10},84 C{tx - 60},84 {f(M[0] + 40)},{f(M[1] - 40)} {f(ex_)},{f(ey_)}', 'ink', end=(ex_, ey_, C.deg((M[0] + 40, M[1] - 40), (ex_, ey_)))))
    s.append(k.label(10, H - 9, 'seen from above the North Pole · not to scale · orbits simplified', size='sm'))
    return k.svg(W, H, 'A map of the solar system without a scale bar',
                 'Seen from above: the Sun, the Earth’s orbit and Mars’s orbit, with the Earth and Mars lined up at opposition. '
                 'Kepler’s laws give every distance on this map in astronomical units, as fractions and multiples of the Earth’s distance from the Sun, but not in kilometres. '
                 'Measuring one distance in kilometres, Earth to Mars, sets the scale of the whole map.', '\n'.join(s))


if __name__ == '__main__':
    for name, fn in (('mp_two', two), ('mp_square', lambda: square('mp2', 'Mars', ('Cayenne', 'Paris'))), ('mp_map', mapfig)):
        open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
    print('Mars parallax figures written')
