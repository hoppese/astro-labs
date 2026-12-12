"""Figures for guide/eratosthenes.html: parallel sunlight on two cities and the angle at the Earth's centre (side view, cut through
the Earth); the Sun's noon altitude and its distance from the zenith as seen in one city. Angles are exaggerated (the diagrams
must not hand over the measured angle). Drawn with the figure kit (bodies.py; the rules are in FIGURES.md): the Earth is a cut
(cut=True), never a globe, because a map would put the two cities at their true, much smaller angle. Built here in the kit's
style because the kit has none yet: the gnomon sticks."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


def stick(x0, y0, x1, y1):
    """A gnomon: an upright stick (local piece)."""
    return f'<line x1="{f(x0)}" y1="{f(y0)}" x2="{f(x1)}" y2="{f(y1)}" {B.paint("stroke", "ink")} stroke-width="3" stroke-linecap="round"/>'


def sunlight():
    """The Earth cut through the two cities. Sunlight comes from the right in parallel rays. At Syene the Sun is (nearly) overhead:
    its ray points at the centre. At Alexandria, farther north, the ray meets the vertical (the line to the centre) at an angle.
    Because the rays are parallel, that angle equals the angle between the two cities at the centre (alternate angles)."""
    W, H = 760, 440
    k = B.Kit('er1')
    cx, cy, R = 250, 250, 160
    aS, aA = math.radians(0), math.radians(34)          # Syene on the sunward point; Alexandria 28 degrees north (exaggerated)
    P = lambda r, a: (cx + r * math.cos(a), cy - r * math.sin(a))
    s = []
    # sunlight: parallel rays, one column of heads
    for y in range(40, 420, 34):
        dy = y - cy
        if abs(dy) >= R: continue
        xe = cx + math.sqrt(R * R - dy * dy)
        s.append(f'<g opacity="0.6">{k.ray(W - 20, y, xe, y, "light", head="none")}{k.head(W - 150, y, math.pi, "light")}</g>')
    s.append(k.label(W - 20, 26, 'sunlight: parallel rays from the far-away Sun', anchor='end'))
    s.append(k.earth(cx, cy, R, cut=True))
    # the two radii and the angle at the centre
    for a in (aS, aA):
        s.append(k.ray(cx, cy, *P(R, a), 'oncut'))
    s.append(k.arc(cx, cy, 46, 0, math.degrees(aA), kind='key'))
    s.append(k.label(*P(60, (aS + aA) / 2), 'θ', color='key', halo=False))
    s.append(f'<circle cx="{cx}" cy="{cy}" r="3" fill="#2a323d"/>' + k.label(cx - 8, cy + 20, 'centre of the Earth', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    # the arc between the cities on the surface
    s.append(k.arc(cx, cy, R + 10, 0, math.degrees(aA)).replace('stroke-width="1.2"', 'stroke-width="3"'))
    # cities: a stick (gnomon) standing straight up at each
    for a, name, dx, dy in ((aS, 'Syene', -40, 26), (aA, 'Alexandria', -96, -30)):
        (x, y), (xt, yt) = P(R, a), P(R + 56, a)
        s.append(stick(x, y, xt, yt) + k.marker(x, y, 4))
        s.append(k.label(xt + dx, yt + dy, name))
    # the angle at Alexandria between the vertical (extended upward) and the incoming ray
    xA, yA = P(R + 56, aA)
    xv, yv = P(R + 170, aA)
    s.append(k.ray(xA, yA, xv, yv, 'guide'))
    s.append(k.label(xv + 6, yv - 4, 'straight up (the zenith)', size='sm'))
    s.append(k.ray(xA + 170, yA, xA, yA, 'light', width=2.4, head='none'))
    s.append(k.label(xA + 172, yA + 18, 'the sunlight at Alexandria', size='sm', anchor='end'))
    s.append(k.arc(xA, yA, 70, 0, math.degrees(aA), kind='key'))
    s.append(k.label(xA + 82 * math.cos(aA / 2), yA - 82 * math.sin(aA / 2) + 5, 'θ', color='key'))
    xl, yl = P(R + 12, 0.36)
    s.append(k.leader(cx + R + 90, cy - 30, xl, yl))
    s.append(k.label(cx + R + 94, cy - 34, 'the arc between the cities:', size='sm') + k.label(cx + R + 94, cy - 17, '5000 stadia', size='sm'))
    s.append(k.note(W, H, 'cut through the Earth, north up · the angle θ hugely exaggerated · not to scale'))
    return k.svg(W, H, 'Parallel sunlight on Syene and Alexandria',
                 'A cut through the Earth. Sunlight arrives from the right in parallel rays. At Syene the Sun is overhead, so its ray points straight at the Earth\'s centre. At Alexandria, farther north, the vertical (the line to the centre) makes an angle theta, in orange, with the sunlight. Because the rays are parallel, that angle is the same as the angle between the two cities measured at the centre of the Earth.',
                 '\n'.join(s))


def altitude():
    """One city at noon: the horizon, the meridian line from south up through the zenith, the Sun on it. Altitude is measured up from
    the horizon; the angle from the zenith is 90 degrees minus the altitude."""
    W, H = 760, 300
    k = B.Kit('er2')
    ox, oy, r = 330, 250, 190
    alt = math.radians(62)
    GREEN = '#2e9e4f'
    s = [k.horizon(40, W - 40, oy, depth=40)]
    s.append(f'<path d="M{ox - r},{oy} A{r},{r} 0 0,1 {ox + r},{oy}" fill="none" stroke="{GREEN}" stroke-width="2"/>')
    s.append(k.label(ox - r - 6, oy - 8, 'the meridian', size='sm', anchor='end', color=GREEN))
    sx, sy = ox + r * math.cos(alt), oy - r * math.sin(alt)
    s.append(k.ray(ox, oy, sx, sy, 'sight'))
    s.append(k.ray(ox, oy, ox, oy - r - 18, 'guide') + k.label(ox, oy - r - 24, 'zenith (straight up)', size='sm', anchor='middle'))
    s.append(k.sun(sx, sy, 15) + k.label(sx + 24, sy + 5, 'the Sun at local noon'))
    s.append(k.arc(ox, oy, 80, 0, math.degrees(alt)))
    s.append(k.label(ox + 92 * math.cos(alt / 2), oy - 92 * math.sin(alt / 2) + 4, 'altitude'))
    s.append(k.arc(ox, oy, 120, math.degrees(alt), 90, kind='key'))
    s.append(k.label(ox - 10, oy - 126, 'distance', anchor='end', color='key') + k.label(ox - 10, oy - 108, 'from the zenith', anchor='end', color='key'))
    s.append(k.observer(ox, oy, h=24))
    s.append(k.label(ox, oy + 24, 'you', size='sm', anchor='middle', color='white', halo=False))
    s.append(k.label(ox + r + 8, oy - 8, 'south', size='sm') + k.label(ox - r + 8, oy + 24, 'north', size='sm', color='white', halo=False))
    return k.svg(W, H, 'The Sun\'s altitude at noon',
                 'Looking at the sky from one city at local noon. The Sun stands on the meridian, the green line from the south point on the horizon up through the zenith. Its altitude is its angle above the horizon; its distance from the zenith, in orange, is 90 degrees minus the altitude.',
                 '\n'.join(s))


for name, fn in (('er_sunlight', sunlight), ('er_altitude', altitude)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('eratosthenes figures written')
