"""Figures for guide/obliquity.html (seasons and time): the tilted axis at the two solstices; the noon Sun on the meridian through the
year; the Earth's oval orbit (perihelion, aphelion) and the Sun's size; why a day by the Sun is longer than a turn by the stars.
Angles and the oval are exaggerated or left unlabelled on purpose: the diagrams must not hand over what the labs measure.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). Built here in the kit's style because the kit has none yet:
the small sky boxes of the orbit figure."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
GREEN = '#2e9e4f'


def np_tag(k, x, y):
    return k.label(x, y + 3.5, 'NP', size=10, anchor='middle', color='white', halo='dark', weight=700)


def solstices():
    """The Earth on opposite sides of the Sun, its axis tilted the same way in space both times. In June the north end leans toward the
    Sun; in December, away from it. The tilt is drawn larger than it really is and is not labelled with a number."""
    W, H = 760, 330
    k = B.Kit('ob1')
    sx, sy = 380, 165
    tilt = 32                                     # exaggerated
    s = [k.orbit(sx, sy, 270, ry=58)]
    s.append(k.sun(sx, sy, 34) + k.label(sx, sy + 58, 'Sun', anchor='middle'))
    ax, ay = math.sin(math.radians(tilt)), -math.cos(math.radians(tilt))      # axis direction on the screen (tilted to the right)
    for ex, name, lean in ((110, 'June solstice', 'north end leans toward the Sun'), (650, 'December solstice', 'north end leans away from the Sun')):
        re = 34
        d = 1 if ex > sx else -1
        s.append(k.ray(sx + d * 50, sy, ex - d * (re + 8), sy, 'light'))
        s.append(k.earth(ex, sy, re, lat=0, lon=-30, rot=-tilt, sun=0 if d < 0 else 180))
        # the equator across the globe, and the axis through it
        s.append(k.ray(ex - re * (-ay), sy - re * ax, ex + re * (-ay), sy + re * ax, 'onbody'))
        L = re + 34
        s.append(f'<line x1="{f(ex - L * ax)}" y1="{f(sy - L * ay)}" x2="{f(ex + L * ax)}" y2="{f(sy + L * ay)}" {B.paint("stroke", "ink")} stroke-width="2.4" stroke-linecap="round"/>')
        s.append(k.label(ex + L * ax + 4, sy + L * ay - 4, 'N', size='sm'))
        # the perpendicular to the orbit and the tilt angle
        s.append(k.ray(ex, sy - re, ex, sy - L - 6, 'guide'))
        s.append(k.arc(ex, sy, 50, 90, 90 - tilt, kind='key'))
        s.append(k.label(ex + 8, sy - 56, 'tilt', color='key'))
        s.append(k.label(ex, sy + 80, name, anchor='middle') + k.label(ex, sy + 98, lean, size='sm', anchor='middle'))
    s.append(k.note(W, H, 'seen from the side of the orbit · the tilt exaggerated · not to scale'))
    return k.svg(W, H, 'The tilted axis at the two solstices',
                 'The Earth on two opposite sides of its orbit round the Sun, lit on the side facing the Sun. Its axis is tilted, and it points the same way in space all year. At the June solstice the north end of the axis leans toward the Sun; at the December solstice, half a year later, it leans away. The angle between the axis and the line square to the orbit, in orange, is the tilt of the Earth\'s axis.',
                 '\n'.join(s))


def noon():
    """The sky looking south at local noon. The celestial equator crosses the meridian at some height; the Sun at noon is that high at
    the equinoxes, higher by the tilt at the June solstice and lower by the tilt at the December solstice. No numbers."""
    W, H = 760, 330
    k = B.Kit('ob2')
    ox, oy, r = 380, 280, 230
    eq, t = 50, 22
    s = [k.horizon(40, W - 40, oy, depth=40)]
    s.append(f'<path d="M{ox - r},{oy} A{r},{r} 0 0,1 {ox + r},{oy}" fill="none" stroke="{GREEN}" stroke-width="2"/>')
    s.append(k.label(ox + r - 6, oy - 40, 'the meridian', size='sm', anchor='end', color=GREEN))
    P = lambda a, rr=r: (ox - rr * math.cos(math.radians(a)), oy - rr * math.sin(math.radians(a)))      # the south point is on the left here
    for a, lab in ((eq + t, 'June solstice'), (eq, 'equinoxes: on the celestial equator'), (eq - t, 'December solstice')):
        x, y = P(a)
        s.append(f'<g opacity="0.5">{k.ray(ox, oy, x, y, "line")}</g>')
        s.append(k.sun(x, y, 14))
        s.append(k.label(x - 24, y + 5, lab, size='sm', anchor='end'))
    for a0, a1 in ((eq, eq + t), (eq - t, eq)):
        s.append(k.arc(ox, oy, 150, 180 - a0, 180 - a1, kind='key'))
        xm, ym = P((a0 + a1) / 2, 124)
        s.append(k.label(xm, ym + 5, 'tilt', anchor='middle', color='key'))
    s.append(k.arc(ox, oy, 96, 180, 180 - eq))
    xm, ym = P(eq / 2, 106)
    s.append(k.label(xm, ym, 'height of the equator', size='sm', anchor='end'))
    s.append(k.observer(ox, oy, h=22))
    s.append(k.label(ox, oy + 24, 'you', size='sm', anchor='middle', color='white', halo=False))
    s.append(k.label(ox - r - 6, oy + 24, 'south', size='sm', color='white', halo=False) + k.label(ox + r - 30, oy + 24, 'north', size='sm', color='white', halo=False))
    s.append(k.label(W - 10, 16, 'angles exaggerated · no real values', size='sm', anchor='end'))
    return k.svg(W, H, 'The noon Sun through the year',
                 'Looking south at local noon. The Sun always crosses the meridian, the green line, but at a different height through the year. At the equinoxes it is on the celestial equator. At the June solstice it is higher than that by the tilt of the Earth\'s axis; at the December solstice it is lower by the same angle.',
                 '\n'.join(s))


def orbit():
    """The Earth's orbit from above, made far more oval than it is, the Sun at one focus. Nearest the Sun (perihelion) in early January,
    farthest (aphelion) in early July. Insets: the Sun's disc then, the difference exaggerated."""
    W, H = 760, 345
    k = B.Kit('ob3')
    a, e = 170, 0.5                       # hugely exaggerated
    b = a * math.sqrt(1 - e * e)
    cx, cy = 330, 160
    Fx = cx - a * e                        # the Sun's focus (left), so perihelion is on the left
    s = [k.orbit(cx, cy, a, ry=b, arrow=90)]
    px, ax_ = cx - a, cx + a
    s.append(k.ray(px + 11, cy, Fx - 19, cy, 'sight') + k.ray(Fx + 19, cy, ax_ - 11, cy, 'sight'))
    s.append(k.sun(Fx, cy, 16) + k.label(Fx, cy + 38, 'Sun', size='sm', anchor='middle'))
    s.append(k.earth(px, cy, 10, lat=90, sun=0) + k.earth(ax_, cy, 10, lat=90, sun=180))
    s.append(k.label(px - 16, cy - 14, 'perihelion', anchor='end') + k.label(px - 16, cy + 4, 'early January', size='sm', anchor='end')
             + k.label(px - 16, cy + 20, 'nearest', size='sm', anchor='end'))
    s.append(k.label(ax_ - 16, cy - 22, 'aphelion', anchor='end') + k.label(ax_ - 16, cy - 6, 'early July · farthest', size='sm', anchor='end'))
    # insets: the Sun as seen at each
    for lab, rr, y0 in (('the Sun in January', 40, 70), ('the Sun in July', 33, 220)):
        x0 = 610
        s.append(f'<rect x="{x0 - 64}" y="{y0 - 54}" width="128" height="122" rx="8" fill="#0b1422" stroke="#66717d" stroke-opacity="0.6" stroke-width="0.8"/>')
        s.append(k.sun(x0, y0, rr, glow=False))
        s.append(k.label(x0, y0 + 60, lab, size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.label(10, H - 8, 'looking down on the North Pole · the oval and the size difference hugely exaggerated · not to scale', size='sm'))
    return k.svg(W, H, 'The Earth\'s oval orbit',
                 'The Earth\'s orbit seen from above the North Pole, drawn far more oval than it really is, with the Sun off-centre at one focus; the Earth goes round it counterclockwise. The Earth is nearest the Sun, at perihelion, in early January, and farthest, at aphelion, in early July. Seen from the Earth the Sun looks a little bigger at perihelion than at aphelion.',
                 '\n'.join(s))


def extraturn():
    """From above the North Pole: noon today (the arrow on the Earth points at the Sun). A day later the Earth has moved along its orbit
    (exaggerated). After one turn by the stars the arrow points the same way in space again (parallel to before), but not yet at the Sun:
    the Earth must turn a little more for noon."""
    W, H = 760, 360
    k = B.Kit('ob4')
    sx, sy, R = 170, 330, 300
    a1, a2 = math.radians(40), math.radians(62)           # the Earth's two places, a day apart (hugely exaggerated; it moves counterclockwise)
    P = lambda a: (sx + R * math.cos(a), sy - R * math.sin(a))
    s = [k.path(f'M{f(P(math.radians(80))[0])},{f(P(math.radians(80))[1])} A{R},{R} 0 0,1 {f(P(math.radians(20))[0])},{f(P(math.radians(20))[1])}', 'orbit')]
    s.append(k.sun(sx, sy, 26) + k.label(sx + 36, sy + 5, 'Sun'))
    re = 30
    tod = (sx - P(a1)[0], sy - P(a1)[1]); m = math.hypot(*tod); v = (tod[0] / m, tod[1] / m)     # today's direction to the Sun
    for i, a in enumerate((a1, a2)):
        ex, ey = P(a)
        tos = (sx - ex, sy - ey); n = math.hypot(*tos); u = (tos[0] / n, tos[1] / n)
        s.append(k.ray(ex + u[0] * (re + 4), ey + u[1] * (re + 4), ex + u[0] * 120, ey + u[1] * 120, 'sight'))
        s.append(k.earth(ex, ey, re, lat=90, lon=0, sun=math.degrees(math.atan2(-u[1], u[0]))) + np_tag(k, ex, ey))
        # the person's direction: today toward the Sun; tomorrow after one sidereal turn, parallel to today's
        s.append(k.arrow(ex + v[0] * 9, ey + v[1] * 9, ex + v[0] * (re + 40), ey + v[1] * (re + 40), 'ink', width=2.6))
        if i == 1:
            av, au = math.degrees(math.atan2(-v[1], v[0])), math.degrees(math.atan2(-u[1], u[0]))
            s.append(k.arc(ex, ey, re + 36, av, au, kind='key', head=True))
    e1, e2 = P(a1), P(a2)
    s.append(k.label(e1[0] + 40, e1[1] - 20, 'noon today') + k.label(e1[0] + 40, e1[1] - 4, 'the arrow points at the Sun', size='sm'))
    s.append(k.label(e2[0] + 40, e2[1] - 30, 'one turn later, by the stars') + k.label(e2[0] + 40, e2[1] - 14, 'the arrow points the same way in space,', size='sm')
             + k.label(e2[0] + 40, e2[1] + 2, 'but not at the Sun yet: the extra bit', size='sm') + k.label(e2[0] + 40, e2[1] + 18, '(orange) is still to turn', size='sm', color='key'))
    s.append(k.note(W, H, 'looking down on the North Pole (NP) · the day\'s motion hugely exaggerated · not to scale'))
    return k.svg(W, H, 'A turn by the stars and a day by the Sun',
                 'Seen from above the North Pole. Today at noon, a person on the Earth faces the Sun: the arrow points at it. While the Earth turns once, it also moves along its orbit. After exactly one turn, measured against the far-off stars, the arrow points the same direction in space again, but the Sun is no longer straight in front of it: the Earth has to turn a little more (orange) to bring the Sun back to the meridian. A day by the Sun is a turn by the stars plus that little bit.',
                 '\n'.join(s))


for name, fn in (('ob_solstices', solstices), ('ob_noon', noon), ('ob_orbit', orbit), ('ob_extraturn', extraturn)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('obliquity figures written')
