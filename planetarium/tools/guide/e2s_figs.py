"""Figures for guide/eclipse-two-sites.html: the Moon's shadow on the Earth (Richmond in the umbra, Atlanta in the penumbra);
the sky from the two towns (the Moon shifted against the Sun); the thin triangle from the baseline to the Moon. Nothing is to
scale: the Sun is far too close, the Moon far too big, and the shift is not drawn at its real size.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). The Earth has no map (map=False): the towns sit at exaggerated
places on it. Built here in the kit's style because the kit has none yet: the night-sky box and the shaded wedge."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


def cone():
    """Side view: Sun, Moon, and a piece of the Earth's surface. The umbra cone (from the outer tangents) just reaches the
    surface at Richmond; Atlanta, a little farther along the surface, is inside the penumbra only."""
    W, H = 760, 320
    k = B.Kit('es1')
    cy = 150
    xs, R = 80, 42           # the Sun
    xm, r = 360, 16          # the Moon
    D = xm - xs
    xa = xm + r * D / (R - r)                    # the umbra's apex
    ec, ER = xa + 135, 135                       # the Earth: its surface just touches the apex at Richmond
    def surf(y):                                  # x of the Earth's surface at height y
        return ec - math.sqrt(ER * ER - (y - cy) ** 2)
    pw = lambda x: r + (R + r) * (x - xm) / D     # half-width of the penumbra at x
    L = surf(cy) + 70 - xm                        # run the penumbra into the Earth; the Earth is drawn over it
    s = [k.shadow(xs, cy, R, xm, cy, r, L, rays=True)]
    # the Earth's surface (no map: the towns are at exaggerated places), clipped at the figure's edge
    cid = k.id('edge')
    s.append(f'<defs><clipPath id="{cid}"><rect x="0" y="0" width="{W - 4}" height="{H}"/></clipPath></defs>')
    s.append(f'<g clip-path="url(#{cid})">{k.earth(ec, cy, ER, map=False)}</g>')
    s.append(k.label(W - 20, cy + 96, 'Earth', anchor='end', color='white', halo='dark'))
    s.append(k.sun(xs, cy, R) + k.label(xs, cy + R + 24, 'Sun', anchor='middle'))
    s.append(k.moon(xm, cy, r, top=True, sun=180) + k.label(xm, cy - r - 12, 'Moon', anchor='middle'))
    # the two towns
    ya = cy + 0.6 * pw(surf(cy))
    for (x, y, name) in ((surf(cy), cy, 'Richmond: total'), (surf(ya), ya, 'Atlanta: partial')):
        s.append(k.marker(x, y) + k.label(x + 12, y + 5, name, size='sm', color='white', halo='dark'))
    s.append(k.label((xm + xa) / 2 + 6, cy - 22, 'umbra', size='sm', anchor='middle', color='ink'))
    s.append(k.label(xa - 20, cy - pw(xa - 20) - 8, 'penumbra', size='sm', anchor='middle'))
    s.append(k.label(10, H - 10, 'side view · the Sun far too close, the Moon far too big · not to scale', size='sm'))
    return k.svg(W, H, 'The Moon’s shadow on the Earth',
                 'Side view, not to scale. Lines touching the edges of the Sun and of the Moon outline the Moon’s shadow. The dark umbra narrows to a point that just reaches the Earth’s surface at Richmond, where the eclipse is total. Around it the pale penumbra spreads out; Atlanta, a few hundred kilometers away, is inside the penumbra, where only part of the Sun is covered.',
                 '\n'.join(s))


def sky():
    """What the lab shows: the Sun and Moon as Richmond sees them (the Moon right over the Sun), and dashed, the Sun (yellow) and
    the Moon (blue) as Atlanta sees them at the same instant. The Sun hardly moves; the Moon is shifted. The shift is drawn far
    larger than it is."""
    W, H = 760, 320
    k = B.Kit('es2')
    cx, cy, R = 300, 170, 80
    shift = 0.55 * 2 * R                         # deliberately not the real fraction
    a = math.radians(-28)                        # direction of the shift on the picture
    mx2, my2 = cx + shift * math.cos(a), cy - shift * math.sin(a)
    SUN, MOON = '#f2c94c', '#7fb2ff'
    s = [f'<rect x="0" y="0" width="{W}" height="{H}" rx="10" fill="#0b1422"/>']
    # from Richmond: the Moon covers the Sun exactly; only the Sun's glow shows round it
    s.append(k.sun(cx, cy, R) + k.moon(cx, cy, R, sun=0, lit=0))
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{SUN}" stroke-width="1.8" stroke-dasharray="6 4"/>')
    s.append(f'<circle cx="{f(mx2)}" cy="{f(my2)}" r="{R}" fill="none" stroke="{MOON}" stroke-width="1.8" stroke-dasharray="6 4"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="3" fill="#e9e4d6"/><circle cx="{f(mx2)}" cy="{f(my2)}" r="3" fill="{MOON}"/>')
    s.append(k.arrow(cx, cy, mx2, my2, 'key'))
    s.append(k.label((cx + mx2) / 2 + 14, (cy + my2) / 2 - 14, 'the shift', color='key', halo='dark'))
    # the Sun's width across the dashed yellow circle
    yb = cy - R - 24
    s.append(f'<path d="M{cx - R},{yb} H{cx + R} M{cx - R},{yb - 6} v12 M{cx + R},{yb - 6} v12" fill="none" stroke="{SUN}" stroke-width="1.3"/>')
    s.append(k.label(cx, yb - 10, 'the Sun’s width (dashed yellow)', size='sm', anchor='middle', color=SUN, halo=False))
    kx = 560
    for i, (c, dash, txt) in enumerate((('#55606f', '', 'the Moon from Richmond'), (SUN, '6 4', 'the Sun from Atlanta'), (MOON, '6 4', 'the Moon from Atlanta'))):
        y = 60 + i * 28
        s.append(f'<circle cx="{kx}" cy="{y}" r="9" fill="{"#1b1f27" if not dash else "none"}" stroke="{c}" stroke-width="1.8"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
        s.append(k.label(kx + 18, y + 5, txt, size='sm', color='onsky', halo=False))
    s.append(k.label(W - 12, H - 12, 'the shift drawn far bigger than it is · not to scale', size='sm', anchor='end', color='onsky', halo=False))
    return k.svg(W, H, 'The Moon shifted against the Sun',
                 'A dark sky. From Richmond the Moon, a dark disk, covers the Sun exactly; only the Sun’s glow shows round it. The dashed yellow circle is the Sun as seen from Atlanta at the same instant, in practically the same place. The dashed blue circle is the Moon as seen from Atlanta, shifted, so that part of the Sun shows. The shift between the two Moons is marked with an orange arrow, and the Sun’s width across the dashed yellow circle.',
                 '\n'.join(s))


def triangle():
    """The thin triangle: the square-on baseline b between Richmond and Atlanta, the Moon at distance d, the angle p."""
    W, H = 760, 210
    k = B.Kit('es3')
    bx, cy, hb = 110, 100, 44
    mx = 650
    s = [f'<path class="wedge" d="M{bx},{cy - hb} L{mx},{cy} L{bx},{cy + hb} Z"/>']
    s.append(k.ray(bx, cy - hb, mx, cy, 'sight') + k.ray(bx, cy + hb, mx, cy, 'sight'))
    s.append(k.ray(bx, cy - hb, bx, cy + hb, 'line'))
    s.append(k.marker(bx, cy - hb) + k.marker(bx, cy + hb))
    s.append(k.label(bx - 12, cy - hb + 5, 'Richmond', size='sm', anchor='end') + k.label(bx - 12, cy + hb + 5, 'Atlanta', size='sm', anchor='end'))
    s.append(k.label(bx + 10, cy + 5, 'b', italic=True))
    s.append(k.moon(mx, cy, 15, top=True) + k.label(mx + 24, cy + 5, 'Moon', size='sm'))
    ra = 170; a = math.degrees(math.atan2(hb, mx - bx))
    s.append(k.arc(mx, cy, ra, 180 - a, 180 + a, kind='key'))
    s.append(k.label(mx - ra - 16, cy + 6, 'p', color='key', italic=True, anchor='middle'))
    s.append(k.bracket(mx, cy + hb + 30, bx, cy + hb + 30, off=0))
    s.append(k.label((bx + mx) / 2, cy + hb + 24, 'd', anchor='middle', italic=True))
    s.append(k.note(W, H, 'the angle hugely exaggerated · not to scale'))
    return k.svg(W, H, 'A long thin triangle',
                 'The square-on baseline b between Richmond and Atlanta on the left, and the Moon at distance d on the right. Lines from the two towns meet at the Moon at the small angle p, the shift, marked in orange. In radians, p is very nearly b divided by d.',
                 '\n'.join(s))


for name, fn in (('es_cone', cone), ('es_sky', sky), ('es_triangle', triangle)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('eclipse-two-sites figures written')
