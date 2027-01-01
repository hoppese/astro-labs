"""Figures for guide/polaris-latitude.html: why the altitude of the celestial pole equals your latitude (a cut through the Earth);
the pole star circling the pole once a day, highest and lowest on the meridian (looking north). The latitude and the pole star's
distance from the pole are drawn much bigger than they are, and not at Richmond's latitude (the diagrams must not hand over the
answers). Drawn with the figure kit (bodies.py; the rules are in FIGURES.md): the Earth is a cut (cut=True), because a globe would
put a real place at the made-up latitude."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
GREEN = '#2e9e4f'


def earth():
    """The Earth cut through its axis, north up. An observer at latitude phi (drawn at 55 degrees). The horizon is the tangent at the
    observer; the celestial pole is so far away that the direction to it is parallel to the axis everywhere. The angle between the
    northern horizon and that direction (the pole's altitude) equals phi, the angle at the centre between the equator and the observer."""
    W, H = 760, 500
    k = B.Kit('pl1')
    cx, cy, R = 250, 310, 150
    phi = math.radians(55)
    P = lambda r, a: (cx + r * math.cos(a), cy - r * math.sin(a))
    s = []
    # the axis, extended up to the celestial pole
    s.append(k.ray(cx, cy + R + 24, cx, cy + R, 'guide') + k.arrow(cx, cy - R, cx, 40))
    s.append(k.label(cx - 8, 52, 'the Earth’s axis,', size='sm', anchor='end') + k.label(cx - 8, 69, 'pointing at the celestial pole', size='sm', anchor='end'))
    s.append(k.earth(cx, cy, R, cut=True))
    s.append(k.ray(cx, cy - R, cx, cy + R, 'oncut', width=0.8))
    s.append(k.label(cx - 6, cy - R + 40, 'North Pole', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    # equator and the radius to the observer, with the latitude angle at the centre
    s.append(k.ray(cx - R, cy, cx + R, cy, 'oncut'))
    s.append(k.label(cx - R + 10, cy + 18, 'equator', size='sm', color='dark', halo='#e6d6b9'))
    ox, oy = P(R, phi)
    s.append(k.ray(cx, cy, ox, oy, 'oncut'))
    s.append(k.arc(cx, cy, 44, 0, math.degrees(phi), kind='oncut'))
    s.append(k.label(*P(54, phi / 2), 'latitude', size='sm', color='dark', halo='#e6d6b9'))
    s.append(f'<circle cx="{cx}" cy="{cy}" r="3" fill="#2a323d"/>' + k.label(cx - 8, cy - 10, 'center', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    # the observer: zenith (radius extended), the horizon (tangent)
    zx, zy = P(R + 130, phi)
    s.append(k.ray(ox, oy, zx, zy, 'guide'))
    s.append(k.label(zx + 6, zy + 4, 'straight up (the zenith)', size='sm'))
    tn = (-math.sin(phi), -math.cos(phi))       # along the surface, toward the north
    L = 150
    s.append(f'<line x1="{f(ox - tn[0] * L * 0.8)}" y1="{f(oy - tn[1] * L * 0.8)}" x2="{f(ox + tn[0] * L)}" y2="{f(oy + tn[1] * L)}" stroke="{GREEN}" stroke-width="2.4" stroke-linecap="round"/>')
    hx, hy = ox + tn[0] * L, oy + tn[1] * L
    s.append(k.label(hx - 6, hy - 8, 'your horizon, looking north', size='sm', anchor='end', color=GREEN))
    sx, sy = ox - tn[0] * L * 0.8, oy - tn[1] * L * 0.8
    s.append(k.label(sx + 4, sy + 16, 'south', size='sm', color=GREEN))
    # the direction to the celestial pole from the observer: parallel to the axis
    s.append(k.ray(ox, oy, ox, oy - 150, 'key'))
    s.append(k.label(ox + 8, oy - 136, 'to the celestial pole:', size='sm', color='key') + k.label(ox + 8, oy - 119, 'parallel to the axis', size='sm', color='key'))
    # the pole's altitude: from the northern horizon up to the pole direction (an angle phi)
    a0 = math.degrees(math.atan2(-tn[1], tn[0]))
    s.append(k.arc(ox, oy, 62, a0, 90, kind='line').replace('stroke-width="1.2"', 'stroke-width="1.8"'))
    am = math.radians((a0 + 90) / 2)
    s.append(k.label(ox + 74 * math.cos(am) - 2, oy - 74 * math.sin(am) + 4, 'the same angle', size='sm', anchor='end'))
    s.append(k.observer(ox, oy, up=math.degrees(phi), h=24))
    s.append(k.label(ox - 32, oy + 22, 'you', anchor='end', color='dark', halo='#e6d6b9'))
    s.append(k.note(W, H, 'cut through the Earth, north up · latitude drawn at a made-up value · not to scale'))
    return k.svg(W, H, 'Why the pole’s altitude is your latitude',
                 'A cut through the Earth with north at the top. An observer stands at a latitude: the angle at the center between the equator and the observer. The horizon there, in green, is the line touching the Earth at the observer. The celestial pole is so far away that the direction to it, seen from anywhere, is parallel to the Earth\'s axis, straight up the page (in orange). The angle between the northern horizon and that direction, the pole\'s altitude, is the same angle phi.',
                 '\n'.join(s))


def circle():
    """Looking north: the pole star goes round the celestial pole once a (sidereal) day on a small circle. It is highest and lowest
    when it crosses the meridian, above and below the pole; the pole is halfway between. The circle is drawn far too big."""
    W, H = 760, 396
    k = B.Kit('pl2')
    px, hy = 380, 330
    pa = 190            # the pole's height above the horizon on the page
    r = 78              # the pole star's circle, hugely exaggerated
    py = hy - pa
    s = [k.horizon(30, W - 30, hy, depth=40)]
    s.append(k.label(px, hy + 25, 'N', size='sm', anchor='middle', color='white', halo=False))
    # the meridian, through the pole
    s.append(f'<line x1="{px}" y1="{hy}" x2="{px}" y2="18" stroke="{GREEN}" stroke-width="1.6"/>')
    s.append(k.label(px + 8, 26, 'the meridian (green line)', size='sm', color=GREEN))
    # the circle and the motion
    s.append(k.orbit(px, py, r))
    s.append(k.arc(px, py, r + 14, 150, 205, kind='ink', head=True))
    s.append(k.label(px - r - 22, py + 36, 'once a day', size='sm', anchor='end'))
    # the pole, and the star at its two meridian crossings and in between
    s.append(f'<path d="M{px - 7},{py} h14 M{px},{py - 7} v14" stroke="#d2691e" stroke-width="2.2"/>')
    s.append(k.label(px + 12, py + 5, 'the celestial pole', color='key'))
    for y, lab in ((py - r, 'highest: on the meridian above the pole'), (py + r, 'lowest: on the meridian below the pole, 12 hours later')):
        s.append(k.star(px, y, 4.5, temp=6000))
        s.append(k.label(px + 14, y + 4, lab, size='sm'))
    for a in (math.radians(160), math.radians(20)):
        s.append(f'<g opacity="0.5">{k.star(px + r * math.cos(a), py - r * math.sin(a), 3.2, temp=6000)}</g>')
    # altitudes measured up from the horizon
    for x, y, lab in ((90, py - r, 'greatest altitude'), (140, py, 'the pole’s altitude'), (190, py + r, 'least altitude')):
        s.append(k.arrow(x, hy, x, y))
        s.append(k.ray(x, y, px - 8, y, 'guide'))
        s.append(k.label(x + 6, y - 6, lab, size='sm'))
    s.append(k.note(W, H, 'looking north · the circle drawn many times too big · not to scale'))
    return k.svg(W, H, 'The pole star circles the pole',
                 'Looking north. The celestial pole, an orange cross, is a point above the northern horizon. The pole star is not exactly at the pole: once a day it goes round it, counterclockwise, on a small circle. On the meridian above the pole it is at its highest; twelve hours later, on the meridian below the pole, it is at its lowest. The pole is halfway between the two.',
                 '\n'.join(s))


for name, fn in (('pl_earth', earth), ('pl_circle', circle)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('polaris figures written')
