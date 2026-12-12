"""Figures for guide/parallax.html (two parts: the Parallax Lab on a field, then the planetarium).
px_field: the peg-and-string circle on the field, the month marks, two cones, the far trees (top view).
px_orbit: the same picture in the sky: the Sun, the Earth's orbit, a nearby star, the far stars (top view).
px_triangle: the thin triangle with the parallax angle p at the star (or cone).
px_ellipse: what you see: the nearby star's yearly ellipse against the far stars, and Barnard's star's wavy track.
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py.
None is to scale, and none shows a measured angle: the diagrams must not hand over an answer."""
import math, os
import bodies as B
import chartkit as C
f = B.f
HERE = os.path.dirname(os.path.abspath(__file__))
NEAR, FAR = '#f08a32', '#e0b81f'          # the near cone (orange) and the far cone (yellow), as the lab text names them


def cone(x, y, col, s=1.0):
    """A traffic cone seen from above at a slant (a local drawing: the kit has none)."""
    return (f'<path d="M{f(x)},{f(y - 13 * s)} L{f(x + 8 * s)},{f(y + 9 * s)} L{f(x - 8 * s)},{f(y + 9 * s)} Z" fill="{col}" stroke="#7a4a12" stroke-width="1"/>'
            f'<path d="M{f(x - 4.6 * s)},{f(y - 0.5 * s)}H{f(x + 4.6 * s)}" stroke="#fff" stroke-width="{f(2.2 * s)}"/>'
            f'<rect x="{f(x - 10 * s)}" y="{f(y + 8 * s)}" width="{f(20 * s)}" height="{f(3 * s)}" rx="1" fill="{col}" stroke="#7a4a12" stroke-width="0.8"/>')


def tree(x, y, r=9):
    """A tree seen from above: a rounded crown with a lighter side."""
    return (f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="#4f7a45" stroke="#2f4a2a" stroke-width="1"/>'
            f'<circle cx="{f(x - r * 0.3)}" cy="{f(y - r * 0.3)}" r="{f(r * 0.45)}" fill="#6f9a5c" fill-opacity="0.8"/>')


def field():
    W, H = 760, 330
    k = B.Kit('pxf1')
    cx, cy, R = 120, 165, 72
    xn, xf = 395, 560
    yn, yf = cy - 12, cy + 12
    s = [k.orbit(cx, cy, R)]
    s.append(k.ray(cx, cy, cx, cy - R, 'line') + f'<circle cx="{cx}" cy="{cy}" r="3.5" {C.fill("ink")}/>')
    s.append(k.label(cx - 6, cy - R / 2 + 4, 'string', size='sm', anchor='end') + k.label(cx + 8, cy + 16, 'peg', size='sm'))
    for i in range(9):
        s.append(tree(712 + (i % 2) * 14, 28 + i * 34, 8 + (i % 3)))
    s.append(k.note(W, H, 'far trees: the background'))
    for (ox, oy) in ((cx, cy - R), (cx, cy + R)):
        tx = 700; ty = oy + (yn - oy) * (tx - ox) / (xn - ox)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{f(tx)}" y2="{f(ty)}" {C.stroke(NEAR, 1.4, "6 4")}/>')
        ty = oy + (yf - oy) * (tx - ox) / (xf - ox)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{f(tx)}" y2="{f(ty)}" {C.stroke(FAR, 1.5, "1.5 4")}/>')
    for nm, (x, y), anc, dy in (('January', (cx, cy - R), 'middle', -12), ('April', (cx + R, cy), 'start', 0), ('July', (cx, cy + R), 'middle', 22), ('October', (cx - R, cy), 'end', 0)):
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" {C.fill("ink")} stroke="#fffdf8" style="fill:var(--f-ink,#2a323d);stroke:var(--paper,#fffdf8)" stroke-width="1.4"/>')
        dx = 9 if anc == 'start' else (-9 if anc == 'end' else 0)
        s.append(k.label(x + dx, y + dy + (5 if dy == 0 else 0), nm, size='sm', anchor=anc, color='ink'))
    s.append(cone(xn, yn, NEAR) + cone(xf, yf, FAR))
    s.append(k.label(xn, yn - 20, 'near cone', size='sm', anchor='middle', color='ink') + k.label(xf, yf + 30, 'far cone', size='sm', anchor='middle', color='ink'))
    s.append(k.label(10, H - 9, 'seen from above · not to scale (the cones are really 10 and 20 m away, the string 3 to 4 m long)', size='sm'))
    return k.svg(W, H, "The field: a circle for the Earth's orbit, two cones, far trees",
                 "Seen from above. A peg with a string marks the middle of a circle a few meters across: the Earth's orbit. The January and July marks are at the two ends of the diameter square-on to the cones; April is the point nearest the cones. Two cones, a near one and one about twice as far, stand beyond the circle, and a row of trees much farther away is the background. From January and July, lines of sight run past each cone to different places among the trees.", '\n'.join(s))


def orbit():
    W, H = 760, 330
    k = B.Kit('pxf2')
    cx, cy, R = 130, 165, 78
    xs, ys = 470, 165
    s = [k.orbit(cx, cy, R), k.arc(cx, cy, R + 12, 200, 235, kind='ink', head=True)]
    s.append(k.ray(cx, cy, cx, cy - R, 'line') + k.label(cx - 6, cy - R / 2 + 4, '1 AU', size='sm', anchor='end', color='ink'))
    for (x, y) in [(700, 30), (735, 70), (690, 112), (728, 150), (705, 196), (740, 236), (690, 276), (725, 306)]:
        s.append(k.star(x, y, 2.4, temp=7000, glow=0))
    s.append(k.note(W, H, 'far stars: the background'))
    for (ox, oy) in ((cx, cy - R), (cx, cy + R)):
        tx = 715; ty = oy + (ys - oy) * (tx - ox) / (xs - ox)
        s.append(k.ray(ox, oy, tx, ty, 'sight'))
    s.append(k.ray(cx, cy, xs, ys, 'guide'))
    a0 = math.degrees(math.atan2(-(cy - ys), cx - xs)); a1 = math.degrees(math.atan2(-(cy - R - ys), cx - xs))
    s.append(k.arc(xs, ys, 70, a1, a0, kind='key') + k.label(xs - 86, ys - 8, 'p', color='key', italic=True))
    s.append(k.sun(cx, cy, 17) + k.label(cx, cy + 34, 'Sun', size='sm', anchor='middle', color='ink'))
    for (ex, ey), nm, dy in (((cx, cy - R), 'the Earth in January', -17), ((cx, cy + R), 'the Earth in July', 30)):
        s.append(k.earth(ex, ey, 11, lat=90, sun=C.deg((ex, ey), (cx, cy))) + k.label(ex, ey + 3.5, 'NP', size=10, anchor='middle', color='white', halo='dark', weight=700))
        s.append(k.label(ex, ey + dy, nm, size='sm', anchor='middle', color='ink'))
    s.append(k.star(xs, ys, 5, temp=5200) + k.label(xs, ys + 24, 'nearby star', size='sm', anchor='middle', color='ink'))
    s.append(k.label(10, H - 9, 'looking down on the North Pole (NP) · not to scale: the star is really hundreds of thousands of AU away', size='sm'))
    return k.svg(W, H, 'The same picture in the sky',
                 "Seen from above the North Pole. The Sun in the middle of the Earth's orbit, the Earth at two places six months apart, square-on to a nearby star. Lines of sight from the two Earths run past the star to different places among the far stars. The angle at the star between the line to the Sun and the line to the Earth is the parallax p.", '\n'.join(s))


def triangle():
    W, H = 760, 200
    k = B.Kit('pxf3')
    x0, y0, y1, xs = 70, 150, 60, 640
    s = [f'<path class="wedge" d="M{x0},{y0} L{x0},{y1} L{xs},{y0} Z"/>', k.path(f'M{x0},{y0} L{x0},{y1} L{xs},{y0} Z', 'line')]
    s.append(k.rightAngle(x0, y0, 0, 90, 12))
    s.append(k.label(x0 - 10, (y0 + y1) / 2 + 5, 'R', anchor='end', italic=True))
    s.append(k.label(x0 + 8, y1 - 10, 'January (or the Earth)', size='sm', color='ink') + k.label(x0 + 8, y0 + 22, 'the peg (or the Sun)', size='sm', color='ink'))
    s.append(k.label((x0 + xs) / 2, y0 + 22, 'd', anchor='middle', italic=True))
    a1 = math.degrees(math.atan2(-(y1 - y0), x0 - xs))
    s.append(k.arc(xs, y0, 120, a1, 180, kind='key') + k.label(xs - 134, y0 - 6, 'p', color='key', italic=True))
    s.append(k.star(xs, y0, 4.5, temp=5200) + k.label(xs + 12, y0 + 5, 'cone (or star)', size='sm', color='ink'))
    s.append(k.note(W, H, 'the angle drawn far wider than it really is · not to scale'))
    return k.svg(W, H, 'The thin triangle', 'A long thin right triangle. The short side is the baseline: one field AU, the radius of the circle, or 1 AU. The long side is the distance d to the cone or the star. The small angle at the far corner is the parallax p.', '\n'.join(s))


def ellipse():
    W, H = 760, 290
    k = B.Kit('pxf4')
    s = []
    for i, (x0, title) in enumerate(((20, 'a nearby star, one year'), (400, 'Barnard’s star: the ellipse and a steady drift'))):
        s.append(C.sky_box(k, x0, 30, 340, 230, rx=8))
        s.append(k.label(x0 + 170, 20, title, size='sm', anchor='middle', color='ink'))
        for (dx, dy) in ((30, 40), (290, 60), (60, 200), (250, 210), (160, 34), (310, 160), (40, 120), (200, 240)):
            s.append(k.star(x0 + dx, 30 + dy, 1.5, temp=6500 + 900 * ((dx + dy) % 5), glow=2.5))
    cx, cy, a, b = 190, 150, 95, 42
    s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{a}" ry="{b}" fill="none" stroke="#6f86a3" stroke-width="1.2" stroke-dasharray="4 4"/>')
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{cx + a}" y2="{cy}" stroke="#f0a35a" stroke-width="1.8"/><circle cx="{cx}" cy="{cy}" r="2" fill="#f0a35a"/>')
    s.append(k.label(cx + a / 2, cy + 19, 'p', anchor='middle', color='#f0a35a', halo=False, italic=True))
    for i, m in enumerate(['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov']):
        t = math.radians(90 + 60 * i)
        x, y = cx + a * math.cos(t), cy - b * math.sin(t)
        s.append(k.star(x, y, 3.2, temp=4800))
        s.append(k.label(x + (10 if math.cos(t) >= 0 else -10), y + (-7 if math.sin(t) > 0 else 16), m, size='sm', anchor='start' if math.cos(t) >= 0 else 'end', color='onsky', halo=False))
    pts = []
    for i in range(241):
        t = i / 240 * 2.2
        ph = 2 * math.pi * t
        pts.append((440 + 120 * t + 34 * math.cos(ph), 190 - 45 * t - 18 * math.sin(ph)))
    s.append(f'<line x1="450" y1="250" x2="692" y2="158" stroke="#6f86a3" stroke-width="1.3" stroke-dasharray="4 4"/><path d="M700,155l-10.5,-0.9l3.3,8.3z" fill="#6f86a3"/>')
    s.append(f'<path d="{C.pp(pts)}" fill="none" stroke="#ffd27a" stroke-width="1.6"/>')
    s.append(k.star(*pts[-1], 3.2, temp=3200))
    s.append(k.label(640, 230, 'the steady drift', size='sm', anchor='middle', color='onsky', halo=False))
    s.append(k.note(W, H, 'sizes hugely exaggerated · not real dates or angles'))
    return k.svg(W, H, 'What you see through the year', "Left: a small patch of sky. Faint background stars stay put; the nearby star goes once round a small ellipse in a year. Half the long axis of the ellipse is the parallax p. Right: Barnard's star also drifts steadily across the sky, so its yearly ellipse is pulled out into a wavy, looping track.", '\n'.join(s))


for name, fn in (('px_field', field), ('px_orbit', orbit), ('px_triangle', triangle), ('px_ellipse', ellipse)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('parallax figures written')
