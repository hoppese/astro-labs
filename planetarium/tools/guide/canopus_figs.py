"""Figure for the Canopus section of guide/eratosthenes.html: parallel starlight from a far southern star reaching two places on a round
Earth, one farther north (where the star only skims the southern horizon) and one farther south (where it stands higher). The difference
of the two altitudes is the angle between the places at the Earth's centre. Made-up angles, exaggerated; no lab values.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md): the Earth is a cut (cut=True), not a globe, since the places are
made up and the angle exaggerated."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


def skim():
    W, H = 760, 420
    k = B.Kit('cn1')
    cx, cy, R = 250, 210, 150
    dec = math.radians(-35)                     # direction to the star, from the equator plane (made up)
    phN, phS = math.radians(55), math.radians(15)     # made-up latitudes, exaggerated apart
    u = (math.cos(dec), -math.sin(dec))         # screen direction toward the star (right and down)
    P = lambda r, a: (cx + r * math.cos(a), cy - r * math.sin(a))
    s = []
    # starlight: parallel rays coming from the lower right, travelling up-left; one row of heads
    nx, ny = -u[1], u[0]
    for i in range(-4, 6):
        off = i * 34
        x0, y0 = cx + nx * off + u[0] * 520, cy + ny * off + u[1] * 520
        b = (x0 - cx) * u[0] + (y0 - cy) * u[1]; c = (x0 - cx) ** 2 + (y0 - cy) ** 2 - R * R; disc = b * b - c
        t = b - math.sqrt(disc) if disc > 0 else 600
        x1, y1 = x0 - u[0] * t, y0 - u[1] * t
        if x0 > W: tt = (x0 - W + 10) / u[0]; x0, y0 = x0 - u[0] * tt, y0 - u[1] * tt
        if y0 > H: tt = (y0 - H + 10) / u[1]; x0, y0 = x0 - u[0] * tt, y0 - u[1] * tt
        hx, hy = cx + nx * off + u[0] * 300, cy + ny * off + u[1] * 300
        along = lambda X, Y: (X - x0) * -u[0] + (Y - y0) * -u[1]     # distance travelled from the ray's start
        head = k.head(hx, hy, math.atan2(u[1], -u[0]), 'light') if 0 < along(hx, hy) < along(x1, y1) - 10 else ''
        s.append(f'<g opacity="0.45">{k.ray(x0, y0, x1, y1, "light", head="none", width=1.2)}{head}</g>')
    s.append(k.label(W - 14, H - 30, 'light from a far-off southern star:', size='sm', anchor='end') + k.label(W - 14, H - 13, 'parallel rays', size='sm', anchor='end'))
    s.append(k.earth(cx, cy, R, cut=True))
    s.append(k.ray(cx - R, cy, cx + R, cy, 'oncut', width=0.8))
    s.append(k.label(cx - R + 10, cy - 6, 'equator', size='sm', color='dark', halo='#e6d6b9'))
    for a in (phN, phS):
        s.append(k.ray(cx, cy, *P(R, a), 'oncut'))
    s.append(k.arc(cx, cy, 44, math.degrees(phS), math.degrees(phN), kind='key'))
    s.append(k.label(*P(58, (phN + phS) / 2), 'θ', color='key', halo=False))
    for a, name, alt in ((phN, 'the northern place', True), (phS, 'the southern place', False)):
        x, y = P(R, a)
        hz = (math.sin(a), math.cos(a))          # toward the south along the horizon (screen)
        s.append(k.ray(x - hz[0] * 60, y - hz[1] * 60, x + hz[0] * 120, y + hz[1] * 120, 'line', width=1.6))
        hx_, hy_ = (x - hz[0] * 58 + 8, y - hz[1] * 58 + 2) if alt else (x + hz[0] * 118 + 8, y + hz[1] * 118 + 4)
        s.append(k.label(hx_, hy_, 'horizon', size='sm'))
        s.append(k.ray(x, y, x + u[0] * 130, y + u[1] * 130, 'light', head='none', width=2.4))
        s.append(k.marker(x, y, 4))
        s.append(k.label(x - 24, y + 6 if alt else y - 8, name, anchor='end', color='dark', halo='#e6d6b9'))
        if alt:
            s.append(k.label(x + 56, y + 6, 'the star only skims the horizon', size='sm'))
            continue
        ah, au = math.degrees(math.atan2(-hz[1], hz[0])), math.degrees(math.atan2(-u[1], u[0]))
        s.append(k.arc(x, y, 74, ah, au))
        m = math.radians((ah + au) / 2)
        s.append(k.label(x + 84 * math.cos(m), y - 84 * math.sin(m) + 4, 'the star’s altitude', size='sm'))
    s.append(k.label(cx + R + 40, 40, 'gold lines at each place: toward the star', size='sm'))
    s.append(k.label(14, H - 8, 'cut through the Earth, north up · made-up angles, exaggerated · not to scale', size='sm'))
    return k.svg(W, H, 'A southern star seen from two places',
                 'A cut through the Earth, north up. Light from a very distant star far to the south arrives in parallel rays. At the northern place the star only grazes the southern horizon; at the southern place it stands some way above it. Because the rays are parallel, the difference between the two altitudes equals the angle theta, in orange, between the two places at the centre of the Earth, which is their difference in latitude.',
                 '\n'.join(s))


open(os.path.join(HERE, 'cn_skim.svg.html'), 'w').write(skim())
print('canopus figure written')
