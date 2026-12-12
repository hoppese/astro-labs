"""Figures for guide/romer.html (Rømer's timings of Io, with Bradley's aberration as a section).
ro_orbits: the Earth near Jupiter and far from it: the light from Io's eclipse has farther to go.
ro_shadow: Io going into Jupiter's shadow, and why the planet hides it near opposition.
ro_rain: rain falling on a moving telescope (the idea of aberration): the tube must tilt.
ro_compare: parallax and aberration shift a star in directions a quarter of a year apart.
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py.
None is to scale and none shows a measured time, angle or speed: the diagrams must not hand over an answer."""
import math, os
import bodies as B
import chartkit as C
f = B.f
HERE = os.path.dirname(os.path.abspath(__file__))
RAIN = '#3f7fcf'


def orbits():
    W, H = 760, 330
    k = B.Kit('ro1')
    cx, cy, rE = 200, 175, 80
    J = (650, 175)
    A = (cx + rE, cy)
    tb = math.radians(115); Bq = (cx + rE * math.cos(tb), cy - rE * math.sin(tb))
    s = [k.orbit(cx, cy, rE), k.path(f'M{J[0] + 40},{J[1] - 160} Q{J[0] - 20},{J[1]} {J[0] + 40},{J[1] + 150}', 'orbit')]
    s.append(k.label(J[0] + 46, J[1] - 140, 'Jupiter’s orbit', size='sm'))
    dA = J[0] - A[0]; L = math.hypot(J[0] - Bq[0], J[1] - Bq[1]); ux, uy = (Bq[0] - J[0]) / L, (Bq[1] - J[1]) / L
    K = (J[0] + ux * dA, J[1] + uy * dA)
    s.append(k.ray(J[0] - 18, J[1], A[0] + 10, A[1], 'light', width=1.3))
    s.append(k.ray(J[0] + ux * 18, J[1] + uy * 18, K[0], K[1], 'light', head='none', width=1.3))
    s.append(k.ray(K[0], K[1], Bq[0] - ux * 10, Bq[1] - uy * 10, 'key'))
    s.append(k.label((K[0] + Bq[0]) / 2 + 6, (K[1] + Bq[1]) / 2 - 14, 'the extra way', size='sm', anchor='middle', color='key'))
    s.append(k.label(470, 166, 'light from Io’s eclipse', size='sm', anchor='middle'))
    s.append(k.sun(cx, cy, 16) + k.label(cx, cy + 34, 'Sun', size='sm', anchor='middle', color='ink'))
    s.append(k.jupiter(*J, 16, sun=180) + k.galilean('io', J[0] + 34, J[1], 4))
    s.append(k.label(J[0], J[1] + 34, 'Jupiter', size='sm', anchor='middle', color='ink') + k.label(J[0] + 40, J[1] - 9, 'Io', size='sm', color='ink'))
    s.append(k.earth(*A, 9, lat=90, sun=180) + k.label(A[0] + 14, A[1] + 24, 'Earth nearest Jupiter', size='sm', color='ink'))
    s.append(k.earth(*Bq, 9, lat=90, sun=C.deg(Bq, (cx, cy))) + k.label(Bq[0] - 14, Bq[1] - 12, 'Earth months later', size='sm', anchor='end', color='ink'))
    s.append(k.label(10, H - 9, 'seen from above · not to scale: Jupiter is really five times as far from the Sun as the Earth', size='sm'))
    return k.svg(W, H, 'Near Jupiter and farther from it',
                 'Seen from above the North Pole. The Sun, the Earth’s orbit, and Jupiter far to the right with its moon Io. '
                 'The Earth is drawn at two places: on the side of its orbit nearest Jupiter, and months later, a quarter of the way round and more. The light from Io’s eclipse reaches the near Earth first; '
                 'to reach the later Earth it must come farther, so that Earth sees the eclipse later. The extra way is marked in orange.', '\n'.join(s))


def shadow():
    W, H = 760, 300
    k = B.Kit('ro2')
    jx, jy, jr = 330, 150, 46
    # The sunlight rays sit in a group with the class 'ix-sunray' (styling only applies to interactive figures): build.py's
    # dig_layout looks for 'class="ix' and opens this Dig-deeper figure across the text column instead of in the narrow
    # side column, where it was too small to read. Keep the class until the build has a rule for wide static figures.
    rays = ''
    for i in range(5):
        y = 60 + i * 45
        if abs(y - (jy - 20)) < 30: continue
        rays += k.ray(20, y, jx - 60, y, 'light', head='none')
    s = [f'<g class="ix-sunray">{rays}</g>']
    s.append(k.head(jx - 60, 60, 0, 'light') + k.head(jx - 60, 240, 0, 'light'))
    s.append(k.label(20, 40, 'sunlight', size='sm'))
    s.append(f'<rect x="{jx}" y="{jy - jr}" width="{W - jx - 20}" height="{2 * jr}" {B.paint("fill", "umb")}/>')
    s.append(k.label(W - 30, jy + 5, 'Jupiter’s shadow', size='sm', anchor='end', color='#f0d79c', halo=False))
    s.append(k.orbit(jx, jy, 96))
    s.append(k.jupiter(jx, jy, jr, sun=180, lit=0.5))
    s.append(k.label(jx - jr * 0.5, jy + 5, 'Jupiter', size='sm', anchor='middle', color='dark', halo=False))
    a = math.asin(jr / 96)
    ix, iy = jx + 96 * math.cos(a), jy + 96 * math.sin(a)
    s.append(k.galilean('io', ix, iy, 6, sun=180) + k.label(ix + 10, iy + 24, 'Io goes in: it fades and is gone', size='sm', color='ink'))
    s.append(k.arc(jx, jy, 96, -math.degrees(1.25), -math.degrees(0.8), kind='ink', head=True))
    s.append(k.ray(40, H - 30, ix - 6, iy + 1, 'sight'))
    s.append(k.label(40, H - 38, 'from the Earth, well before opposition: the shadow is seen beside Jupiter', size='sm'))
    s.append(k.ray(20, jy - 20, jx - jr - 4, jy - 20, 'sight'))
    s.append(k.label(20, jy - 44, 'from the Earth at opposition: looking', size='sm') + k.label(20, jy - 28, 'along the shadow, behind the planet', size='sm'))
    s.append(k.note(W, H, 'from above · angles hugely exaggerated · not to scale'))
    return k.svg(W, H, 'Io and Jupiter’s shadow',
                 'Seen from above. Sunlight comes from the left, and Jupiter casts a long shadow to the right. Io goes round Jupiter (counterclockwise, as seen from the north) and passes through the shadow; '
                 'where it enters, it fades and disappears. Two lines of sight from the Earth: one from well off to the side, which sees the shadow beside the planet, and one from almost straight behind the Sun, at opposition, which sees the shadow hidden behind Jupiter itself.', '\n'.join(s))


def rain():
    W, H = 760, 300
    k = B.Kit('ro3')
    def drops(x0, x1):
        return ''.join(f'<line x1="{x0 + (i * 37) % (x1 - x0)}" y1="{20 + (i * 53) % 200}" x2="{x0 + (i * 37) % (x1 - x0)}" y2="{32 + (i * 53) % 200}" stroke="{RAIN}" stroke-width="1.6" stroke-linecap="round"/>' for i in range(14))
    tube = C.stroke('ink', 2)
    s = [drops(30, 250)]
    s.append(f'<rect x="125" y="80" width="30" height="150" rx="3" {tube}/>')
    s.append(f'<line x1="140" y1="70" x2="140" y2="232" {C.stroke(RAIN, 2, "5 4")}/>')
    s.append(k.label(140, 262, 'standing still: upright', size='sm', anchor='middle'))
    s.append(drops(330, 740))
    a = math.radians(24); L = 150 / math.cos(a)
    bx, by = 560, 230
    tx, ty = bx + 150 * math.tan(a), 80
    s.append(f'<g transform="rotate({f(math.degrees(a))} {bx} {by})"><rect x="{bx - 15}" y="{f(by - L)}" width="30" height="{f(L)}" rx="3" {tube}/></g>')
    s.append(f'<line x1="{bx}" y1="{ty - 10}" x2="{bx}" y2="{by}" {C.stroke(RAIN, 2, "5 4")}/>')
    s.append(k.ray(bx, ty, tx, ty, 'guide'))
    s.append(k.label(tx + 6, ty - 20, 'how far the tube moves', size='sm', anchor='middle') + k.label(tx + 6, ty - 5, 'while the drop falls', size='sm', anchor='middle'))
    s.append(f'<g transform="translate({f(-150 * math.tan(a))},0) rotate({f(math.degrees(a))} {bx} {by})" opacity="0.5"><rect x="{bx - 15}" y="{f(by - L)}" width="30" height="{f(L)}" rx="3" {C.stroke("muted", 1.5, "4 3")}/></g>')
    s.append(k.label(bx - 150 * math.tan(a) - 24, by - 40, 'where the tube was', size='sm', anchor='end') + k.label(bx - 150 * math.tan(a) - 24, by - 24, 'when the drop went in', size='sm', anchor='end'))
    s.append(k.arrow(bx + 70, by - 20, bx + 140, by - 20, 'ink') + k.label(bx + 70, by, 'the telescope’s motion', size='sm'))
    s.append(k.arc(bx, by, 60, 90 - math.degrees(a), 90, kind='key') + k.label(bx - 6, by - 66, 'α', color='key', anchor='end'))
    s.append(k.label(bx - 40, 262, 'moving: it must lean forward', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'the tilt hugely exaggerated'))
    return k.svg(W, H, 'Rain on a moving telescope',
                 'Left: a telescope standing still in vertical rain; a drop that enters the top falls straight down the middle of the tube. '
                 'Right: the telescope moving to the right. A drop that enters the top falls straight down, but meanwhile the tube moves on, so to catch the drop at the bottom the tube must lean forward by an angle alpha. '
                 'The drop falls the tube’s height at the speed of the rain while the tube moves sideways at its own speed, so tan alpha is the tube’s speed over the rain’s speed.', '\n'.join(s))


def compare():
    W, H = 760, 330
    k = B.Kit('ro4')
    cx, cy, R = 250, 165, 110
    s = [k.orbit(cx, cy, R, arrow=55), k.sun(cx, cy, 16), k.label(cx, cy + 34, 'Sun', size='sm', anchor='middle', color='ink')]
    for i in range(4):
        t = math.radians(90 * i + 20)
        ex, ey = cx + R * math.cos(t), cy - R * math.sin(t)
        vx, vy = -math.sin(t), -math.cos(t)
        px, py = -math.cos(t), math.sin(t)
        s.append(k.ray(ex + 12 * vx, ey + 12 * vy, ex + 54 * vx, ey + 54 * vy, 'key'))
        s.append(k.ray(ex + 12 * px, ey + 12 * py, ex + 44 * px, ey + 44 * py, 'faint', head='end', width=2))
        s.append(k.earth(ex, ey, 9, lat=90, sun=C.deg((ex, ey), (cx, cy))))
    lx = 470
    s.append(k.ray(lx, 120, lx + 40, 120, 'key') + k.label(lx + 50, 125, 'aberration: the way the Earth moves', size='sm', color='ink'))
    s.append(k.ray(lx, 160, lx + 40, 160, 'faint', head='end', width=2) + k.label(lx + 50, 165, 'parallax: away from where the Earth is', size='sm', color='ink'))
    s.append(k.label(lx, 210, 'Each traces a yearly ellipse, but they are', size='sm') + k.label(lx, 228, 'a quarter of a year out of step.', size='sm'))
    s.append(k.note(W, H, 'from above · arrows show directions only, not sizes · not to scale'))
    return k.svg(W, H, 'Parallax and aberration push a star different ways',
                 'Seen from above, looking down on a star far above the plane of the Earth’s orbit. The Earth is drawn at four places round the Sun. '
                 'At each, a grey arrow shows the parallax shift, which points straight away from the Earth’s side of the Sun (opposite to the Earth’s position), and an orange arrow shows the aberration shift, which points the way the Earth is moving. '
                 'The two arrows are always at right angles: aberration reaches its greatest shift in each direction a quarter of a year before or after parallax does.', '\n'.join(s))


if __name__ == '__main__':
    for name, fn in (('ro_orbits', orbits), ('ro_shadow', shadow), ('ro_rain', rain), ('ro_compare', compare)):
        open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
    print('Rømer figures written')
