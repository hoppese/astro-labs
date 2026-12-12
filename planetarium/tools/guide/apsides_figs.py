"""Figures for guide/moon-apsides.html: the Moon's oval orbit from above the North Pole (the oval hugely exaggerated), why a nearer
Moon looks bigger (angular size inversely proportional to distance), and why the place on the Earth you look from matters.
No figure gives a measured value. Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). Built here in the kit's style
because the kit has none yet: the shaded wedge (guide.css .wedge) and the small sky box."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
ITAL = lambda t: f'<tspan font-style="italic">{t}</tspan>'


def earth_np(k, x, y, r=18):
    """The Earth from above the North Pole, with NP on the pole."""
    return (k.earth(x, y, r, lat=90, lon=0)
            + k.label(x, y + 3.5, 'NP', size=10, anchor='middle', color='white', halo='dark', weight=700))


def orbit():
    """An ellipse with e = 0.6 (the real one is far rounder), the Earth at one focus. Perigee on the left, apogee on the right,
    the two distances marked, and the half long axis a."""
    a, e = 250, 0.6
    b = a * math.sqrt(1 - e*e)
    W, H = 760, int(2*b + 120)
    k = B.Kit('ap1')
    cx, cy = 380, int(b + 50)
    fx = cx - a*e                       # the Earth at the left focus, so perigee is on the left
    peri, apo = (cx - a, cy), (cx + a, cy)
    s = [k.orbit(cx, cy, a, ry=b, arrow=-90)]
    y1 = cy + b + 26
    for x in (peri[0], fx, apo[0]):
        s.append(k.ray(x, cy + (11 if x != fx else 19), x, y1, 'guide'))
    y2 = cy - b - 14
    s.append(k.ray(cx, y2, cx, cy - 4, 'guide') + k.ray(apo[0], y2, apo[0], cy - 11, 'guide'))
    s.append(f'<circle cx="{cx}" cy="{cy}" r="2.5" {B.paint("fill", "ink")}/>' + k.label(cx, cy + 22, 'middle of the oval', size='sm', anchor='middle'))
    s.append(earth_np(k, fx, cy))
    s.append(k.label(fx, cy - 28, 'Earth', anchor='middle'))
    for (x, y), name, sub in ((peri, 'perigee', 'nearest'), (apo, 'apogee', 'farthest')):
        s.append(k.moon(x, y, 11, top=True))
        anchor, dx = ('end', -18) if x < cx else ('start', 18)
        s.append(k.label(x + dx, y - 2, name, anchor=anchor) + k.label(x + dx, y + 15, sub, size='sm', anchor=anchor))
    # the two distances, below the long axis
    s.append(k.bracket(fx, y1, peri[0], y1, off=0, kind='key'))
    s.append(k.label((peri[0] + fx) / 2, y1 - 8, ITAL('a') + '(1 − ' + ITAL('e') + ')', anchor='middle', color='key'))
    s.append(k.bracket(apo[0], y1, fx, y1, off=0))
    s.append(k.label((fx + apo[0]) / 2, y1 - 8, ITAL('a') + '(1 + ' + ITAL('e') + ')', anchor='middle'))
    # the half long axis a, above
    s.append(k.bracket(cx, y2, apo[0], y2, off=0))
    s.append(k.label((cx + apo[0]) / 2, y2 - 8, ITAL('a') + ': half the long axis', anchor='middle'))
    s.append(k.label(W - 10, H - 6, 'looking down on the North Pole (NP) · the oval hugely exaggerated · not to scale', size='sm', anchor='end'))
    return k.svg(W, H, 'The Moon’s oval orbit',
                 'Seen from above the North Pole: the Moon’s orbit is an oval with the Earth not at its middle but at a focus, off to one side; the Moon goes round it counterclockwise. The nearest point is perigee, the farthest apogee. The perigee distance is a times one minus e, the apogee distance a times one plus e. The oval is drawn far more squashed than it really is.',
                 '\n'.join(s))


def sizes():
    """The same Moon near and far: the wedge from the eye is wider when it is nearer. Right: how the two look in the sky."""
    W, H = 760, 260
    k = B.Kit('ap2')
    ex = 40
    rm = 30
    s = []
    for cy, mx, lab, kind in ((70, 330, 'at perigee', 'key'), (190, 470, 'at apogee', 'line')):
        s.append(f'<path class="wedge" d="M{ex},{cy} L{mx},{cy-rm} L{mx},{cy+rm} Z"/>')
        s.append(k.ray(ex, cy, mx, cy - rm, 'sight') + k.ray(ex, cy, mx, cy + rm, 'sight'))
        s.append(k.moon(mx, cy, rm, top=True) + f'<circle cx="{ex}" cy="{cy}" r="4" {B.paint("fill", "ink")}/>')
        s.append(k.label(mx + rm + 10, cy + 5, lab, color='key' if kind == 'key' else 'ink'))
        t = math.degrees(math.atan(rm / (mx - ex)))
        s.append(k.arc(ex, cy, 84, -t, t, kind=kind))
    s.append(k.label(ex, H - 30, 'you', size='sm', anchor='middle'))
    # the two discs as seen in the sky
    px = 670
    s.append(f'<rect x="{px - 62}" y="30" width="124" height="190" rx="8" fill="#0b1422" stroke="#66717d" stroke-opacity="0.6" stroke-width="0.8"/>')
    s.append(k.label(px, 22, 'in the sky', size='sm', anchor='middle'))
    s.append(k.moon(px, 85, 36) + k.moon(px, 170, 31))
    s.append(k.label(px, H - 14, 'difference exaggerated', size='sm', anchor='middle'))
    return k.svg(W, H, 'Nearer looks bigger',
                 'Two thin wedges from an eye to the same Moon, once near and once far. The nearer Moon covers the wider angle. On the right, the two Moons as they look in the sky: one a little bigger than the other.',
                 '\n'.join(s))


def surface():
    """The Earth with you on its surface: the Moon on your horizon is about as far as from the Earth's center, the Moon overhead is
    one Earth radius nearer. Side view, Earth hugely enlarged against the Moon's distance; drawn as a cut through it, since the
    distances are measured from its center."""
    W, H = 760, 296
    k = B.Kit('ap3')
    cx, cy, re = 150, 140, 70
    s = [k.earth(cx, cy, re, cut=True)]
    s.append(f'<circle cx="{cx}" cy="{cy}" r="2.5" fill="#2a323d"/>' + k.label(cx - 8, cy + 20, 'center', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    yx, yy = cx + re, cy                                     # you, on the right-hand side of the Earth
    s.append(k.observer(yx, yy, up=0, h=30))
    s.append(k.label(yx + 6, yy + 26, 'you', size='sm'))
    # Moon overhead: straight out to the right
    mx = 690
    s.append(k.ray(yx + 34, yy, mx - 22, yy, 'sight') + k.moon(mx, yy, 20, top=True))
    s.append(k.label(mx, yy - 30, 'Moon overhead', size='sm', anchor='middle'))
    # distances under it: from the center, from you
    y1 = yy + 52
    s.append(k.ray(cx, cy + 4, cx, y1, 'guide'))
    s.append(k.bracket(mx, y1, cx, y1, off=0, label='from the Earth’s center', lo=18))
    y2 = yy + 92
    s.append(k.bracket(mx, y2, yx, y2, off=0, kind='key', label='from you: one Earth radius less', lo=18, color='key'))
    s.append(k.ray(yx, yy, yx, y2, 'guide'))
    # Moon on the horizon: straight up from you
    hx, hy = yx, 22
    s.append(k.ray(yx, yy - 34, hx, hy + 16, 'sight') + f'<g opacity="0.6">{k.moon(hx + 6, hy, 14, top=True)}</g>')
    s.append(k.label(hx + 28, hy + 5, 'Moon on your horizon: about as far from you as from the center', size='sm'))
    s.append(k.note(W, H, 'side view · the Earth hugely enlarged · not to scale'))
    return k.svg(W, H, 'Overhead is nearer',
                 'You stand on the Earth, drawn as a cut through it. When the Moon is overhead it is one Earth radius nearer to you than to the Earth’s center; when it is on your horizon it is about as far from you as from the center. So it looks a little bigger high in the sky.',
                 '\n'.join(s))


for name, fn in (('ap_orbit', orbit), ('ap_sizes', sizes), ('ap_surface', surface)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('apsides figures written')
