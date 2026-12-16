"""Figures for guide/sun-moon-size.html: why two bodies that look the same size have size in proportion to distance (two similar
triangles from the eye), and where to click the edges during a partial eclipse so that the other body is not in the way.
Not to scale on purpose: drawn to scale the Sun would be far off the page, and the drawing would hand over the ratio.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). Built here in the kit's style: the shaded wedge (guide.css
.wedge) and the sky box."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
ONSKY = '#c9d3df'


def triangles():
    """Eye on the left; the Moon near, the Sun far. The two lines from the eye that graze the Moon's top and bottom also graze the
    Sun's: the same angle, so each diameter is in proportion to its distance."""
    W, H = 760, 350
    k = B.Kit('sm1')
    ex, ey = 60, 145
    a = math.radians(9.5)                    # half the angle at the eye (hugely exaggerated)
    dm, ds = 170, 560                       # drawn distances (not the real ratio)
    rm, rs = dm * math.tan(a), ds * math.tan(a)
    s = [f'<path class="wedge" d="M{ex},{ey} L{f(ex + ds)},{f(ey - rs)} L{f(ex + ds)},{f(ey + rs)} Z"/>']
    s.append(k.sun(ex + ds, ey, rs, glow=False))
    s.append(k.ray(ex, ey, ex + ds, ey - rs, 'sight') + k.ray(ex, ey, ex + ds, ey + rs, 'sight'))
    s.append(k.moon(ex + dm, ey, rm, top=True, sun=0))
    s.append(f'<circle cx="{ex}" cy="{ey}" r="5" {B.paint("fill", "ink")}/>' + k.label(ex, ey + 24, 'you', size='sm', anchor='middle'))
    ta = math.degrees(a)
    s.append(k.arc(ex, ey, 48, -ta, ta, kind='key') + k.label(ex + 58, ey + 6, 'α', color='key'))
    # the diameters
    s.append(k.bracket(ex + dm - rm - 10, ey + rm, ex + dm - rm - 10, ey - rm, off=0))
    s.append(k.label(ex + dm - rm - 10, ey - rm - 10, 'Moon’s diameter', size='sm', anchor='middle'))
    s.append(k.bracket(ex + ds + rs + 14, ey - rs, ex + ds + rs + 14, ey + rs, off=0))
    s.append(k.label(ex + ds + rs + 14, ey - rs - 10, 'Sun’s diameter', size='sm', anchor='end'))
    # the distances
    yb = ey + rs + 30
    s.append(k.bracket(ex + dm, yb - 6, ex, yb - 6, off=0, label='Moon’s distance', lo=8))
    s.append(k.bracket(ex, yb + 12, ex + ds, yb + 12, off=0))
    s.append(k.label(ex + ds / 2, yb + 30, 'Sun’s distance', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'not to scale: the angle α hugely exaggerated, the Sun really much farther and much bigger'))
    return k.svg(W, H, 'Same angle, so size in proportion to distance',
                 'An eye on the left. Two lines from the eye just graze the top and bottom of the near, small Moon and carry on to graze the top and bottom of the far, big Sun. The Moon and the Sun fill the same angle alpha at the eye, so the Sun is as many times bigger as it is farther away.',
                 '\n'.join(s))


def edges():
    """A partial eclipse in the sky (atmosphere off, so the dark Moon shows outside the Sun). To measure a diameter, click two
    opposite edges that are both free: across the line joining the centers, not along it."""
    W, H = 760, 320
    k = B.Kit('sm2')
    sx, sy, rs = 330, 150, 80
    mx, my, rm = 440, 120, 80
    SUNC, MOONC = '#f5c542', '#9fc2ff'
    s = [f'<rect x="0" y="0" width="{W}" height="{H - 30}" rx="10" fill="#0b1422"/>']
    s.append(k.sun(sx, sy, rs))
    s.append(k.moon(mx, my, rm, sun=0, lit=0, earthshine=True))
    dx, dy = mx - sx, my - sy; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
    px, py = -uy, ux                                  # at right angles to the line of centers
    s.append(f'<line x1="{f(sx - ux * (rs + 24))}" y1="{f(sy - uy * (rs + 24))}" x2="{f(mx + ux * (rm + 24))}" y2="{f(my + uy * (rm + 24))}" stroke="{ONSKY}" stroke-width="1.2" stroke-dasharray="5 4" stroke-opacity="0.8"/>')
    def diam(cx, cy_, r, col, ring):
        a = (cx + px * r, cy_ + py * r); b = (cx - px * r, cy_ - py * r)
        s.append(f'<line x1="{f(a[0])}" y1="{f(a[1])}" x2="{f(b[0])}" y2="{f(b[1])}" stroke="{col}" stroke-width="2.2"/>')
        for x, y in (a, b):
            s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="6" fill="#0b1422" stroke="{ring}" stroke-width="2.2"/>')
        return a, b
    sa, sb = diam(sx, sy, rs, '#8a5a00', SUNC)
    ma, mb = diam(mx, my, rm, MOONC, MOONC)
    # labels, outside the discs
    lab = lambda x, y, t, c, anc='start': k.label(x, y, t, size='sm', anchor=anc, color=c, halo='dark')
    s.append(lab(sb[0] - 14, sb[1] + 4, 'Sun: click this edge …', SUNC, 'end'))
    s.append(lab(sa[0], sa[1] + 24, '… and this one', SUNC, 'middle'))
    s.append(lab(mb[0], mb[1] - 14, 'Moon: click this edge …', MOONC, 'middle'))
    s.append(lab(ma[0] + 14, ma[1] + 4, '… and this one', MOONC))
    ex_, ey_ = mx + ux * (rm + 24), my + uy * (rm + 24)
    s.append(lab(ex_ + 8, ey_ - 8, 'the line of centers:', ONSKY) + lab(ex_ + 8, ey_ + 8, 'not along it, one edge is hidden', ONSKY))
    s.append(k.note(W, H, 'as in the activity, with the atmosphere off so the dark Moon shows outside the Sun · sizes not the real ones'))
    return k.svg(W, H, 'Where to click the edges',
                 'A partial eclipse: the dark Moon covers part of the bright Sun. A dashed line joins their centers. To measure the Sun, click two opposite edges of the Sun on a line through its center at right angles to the dashed line, where the Moon does not cover either edge. Do the same for the Moon. Along the dashed line one edge of each lies where the two overlap.',
                 '\n'.join(s))


for name, fn in (('sm_triangles', triangles), ('sm_edges', edges)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('sun-moon-size figures written')
