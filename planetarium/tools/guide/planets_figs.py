"""Figures for the planet guides (guide/synodic.html, elongation.html, kepler-mars.html, jupiter-mass.html): the Earth lapping an
outer planet; the planets' orbits nearly in one plane; the retrograde loop from the Earth overtaking; greatest elongation; the
phases of Venus with the Sun in the middle and with Ptolemy's Earth in the middle; Kepler's triangulation of Mars; the
Sun-Earth-Mars triangle of Kepler I; an off-center circle; a moon of Jupiter seen from above and from the Earth.
All are drawn with made-up model numbers and not to scale, so none of them hands over a lab's measured answer.
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md) and chartkit.py."""
import math, os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
deg = C.deg


def lab(k, x, y, t, **o): return k.label(x, y, t, **{'size': 'sm', **o})


def earth_top(k, x, y, r, sun=None):
    """The Earth seen from above the North Pole, night side away from the Sun (when the Sun is in the figure)."""
    return k.earth(x, y, r, lat=90, sun=sun)


def arcpath(cx, cy, r, a0, a1, n=60):
    return 'M' + ' L'.join(f'{f(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)))},{f(cy - r * math.sin(math.radians(a0 + (a1 - a0) * i / n)))}' for i in range(n + 1))


# ------------------------------------------------------------------------------------------------ synodic
def laps():
    """From above: the Earth (inner circle) and a model outer planet (period 3 model years). At one opposition both are on one line
    from the Sun; at the next, 1.5 years later, the Earth has gone round 1.5 times and the planet half a time: the Earth has gained
    exactly one lap."""
    W, H = 760, 380
    k = B.Kit('wl')
    cx, cy, rE, rP = 250, 190, 85, 160
    s = [k.orbit(cx, cy, rE), k.orbit(cx, cy, rP)]
    # the planet's half lap (outside) and the Earth's one and a half laps (spiral, inside, the key)
    s.append(k.path(arcpath(cx, cy, rP + 16, 10, 170), 'ink', end=(cx + (rP + 16) * math.cos(math.radians(172)), cy - (rP + 16) * math.sin(math.radians(172)), 262)))
    s.append(lab(k, cx, cy - rP - 26, 'the planet: half a lap', anchor='middle'))
    pts = []
    for i in range(181):
        t = math.radians(8 + (540 - 18) * i / 180)
        r = rE - 22 - 30 * i / 180
        pts.append((cx + r * math.cos(t), cy - r * math.sin(t)))
    (xa, ya), (xb, yb) = pts[-2], pts[-1]
    s.append(k.path(C.pp(pts[:-1]), 'key', end=(xb, yb, deg((xa, ya), (xb, yb)))))
    s.append(k.sun(cx, cy, 20) + k.label(cx, cy + 40, 'Sun', anchor='middle'))
    for side, n in ((1, '1'), (-1, '2')):
        ex, px = cx + side * rE, cx + side * rP
        s.append(k.ray(ex, cy, px, cy, 'sight'))
        s.append(earth_top(k, ex, cy, 9, sun=0 if side < 0 else 180) + k.mars(px, cy, 9, sun=0 if side < 0 else 180))
        s.append(k.label((ex + px) / 2, cy - 22, f'opposition {n}', anchor='middle', size='sm', color='ink'))
    s.append(lab(k, cx, cy + rE + 30, 'the Earth: one and a half laps (inside)', anchor='middle', color='key'))
    s.append(lab(k, cx + rE + 16, cy + 30, 'Earth', color='ink') + lab(k, cx + rP + 6, cy + 30, 'planet', color='ink'))
    x0 = 470
    for i, t in enumerate(['Between two oppositions the Earth', 'goes round exactly one lap more', 'than the planet. That time is the', 'planet’s synodic period S.']):
        s.append(k.label(x0, 150 + 20 * i, t, size='sm', color='ink'))
    s.append(k.note(W, H, 'from above the North Pole · model planet, period 3 years · not to scale'))
    return k.svg(W, H, 'The Earth laps an outer planet', 'Seen from above: the Sun in the middle, the Earth on the inner circle and an outer planet on the outer circle, both going round counterclockwise. At the first opposition the Earth and the planet are in a line on the right of the Sun. At the next opposition they are in a line again, on the left: the Earth has gone round one and a half times and the planet half a time, so the Earth has gained exactly one lap.', '\n'.join(s))


def band():
    """Edge-on: the orbits nearly in one plane, tilts exaggerated; from the Earth a planet a little out of the plane is seen a little
    above the ecliptic: its ecliptic latitude."""
    W, H = 760, 250
    k = B.Kit('wb')
    cx, cy = 360, 125
    s = [k.ray(40, cy, 720, cy, 'line')]
    for half, tilt in ((300, 7), (210, -5), (150, 3)):
        t = math.radians(tilt)
        s.append(k.ray(cx - half * math.cos(t), cy + half * math.sin(t), cx + half * math.cos(t), cy - half * math.sin(t), 'orbit'))
    E = (cx - 110, cy)
    t = math.radians(7); P = (cx + 300 * math.cos(t), cy - 300 * math.sin(t))
    s.append(k.ray(E[0], E[1], P[0] - 10, P[1] + 10 * math.tan(t) * 0, 'sight'))
    b = deg(E, P)
    s.append(k.arc(E[0], E[1], 150, 0, b, kind='key'))
    s.append(k.label(E[0] + 160, E[1] - 3, 'β', color='key'))
    s.append(lab(k, E[0] + 168, E[1] - 46, 'its ecliptic latitude, β', color='key') + k.leader(E[0] + 200, E[1] - 42, E[0] + 156, E[1] - 8))
    s.append(k.sun(cx, cy, 16))
    s.append(k.earth(*E, 8, lat=0, sun=0) + k.label(E[0], E[1] - 16, 'Earth', anchor='middle', size='sm', color='ink'))
    s.append(k.mars(*P, 9, sun=180) + k.label(P[0], P[1] - 16, 'a planet', anchor='middle', size='sm', color='ink'))
    s.append(k.label(cx, cy + 32, 'Sun', anchor='middle', size='sm', color='ink'))
    s.append(lab(k, 44, cy + 46, 'solid line: the plane of the Earth’s orbit (the ecliptic), edge-on'))
    s.append(lab(k, 44, cy + 64, 'dashed: other planets’ orbits, each tilted a little'))
    s.append(k.note(W, H, 'edge-on · the tilts exaggerated several times · not to scale'))
    return k.svg(W, H, 'The orbits nearly in one plane', 'Seen edge-on, from within the plane of the Earth\'s orbit: the Sun in the middle, the Earth\'s orbit as a straight horizontal line, and the other planets\' orbits as lines tilted by a few degrees. From the Earth a planet is seen a small angle above or below the plane of the Earth\'s orbit: that angle is its ecliptic latitude.', '\n'.join(s))


def loop():
    """From above: the Earth overtakes a model outer planet (orbit 1.6 au, period 1.6^1.5 years). Seven places 0.06 year apart,
    numbered, opposition at 4. Each sight line from the Earth through the planet is drawn on toward the stars; the strip on the right
    shows the direction of each sight line (the stars are so far away that only the direction counts), angles exaggerated. The
    marks go up (east), turn, come down (west) past opposition, turn and go up again."""
    W, H = 760, 420
    k = B.Kit('wr')
    sx, sy, au = 120, 210, 110
    rP, PP = 1.6, 1.6 ** 1.5
    X, K = 640, 13
    s = [k.path(arcpath(sx, sy, au, -75, 75), 'orbit'), k.path(arcpath(sx, sy, rP * au, -45, 45), 'orbit')]
    s.append(C.sky_box(k, X - 30, 40, 90, H - 110, stars=26, seed=7))
    s.append(lab(k, X + 15, 32, 'where we see it', anchor='middle'))
    s.append(lab(k, X - 38, 60, 'east ↑', anchor='end') + lab(k, X - 38, H - 80, 'west ↓', anchor='end'))
    pts, bodies, labels = [], [], []
    for i in range(7):
        t = (i - 3) * 0.06
        aE, aP = 2 * math.pi * t, 2 * math.pi * t / PP
        E = (sx + au * math.cos(aE), sy - au * math.sin(aE)); P = (sx + rP * au * math.cos(aP), sy - rP * au * math.sin(aP))
        dx, dy = P[0] - E[0], P[1] - E[1]; L = math.hypot(dx, dy)
        phi = math.degrees(math.atan2(-dy, dx))
        s.append(k.ray(E[0] + dx / L * 7, E[1] + dy / L * 7, E[0] + dx / L * 330, E[1] + dy / L * 330, 'light', head='none', width=1.1).replace('<line ', '<line stroke-opacity="0.55" '))
        bodies.append(k.earth(*E, 6) + k.mars(*P, 6, sun=deg(P, (sx, sy))))
        labels.append(k.label(E[0] - 11, E[1] + 5, str(i + 1), size='sm', anchor='end', color='ink') + k.label(P[0] + 10, P[1] - 6, str(i + 1), size='sm', color='ink'))
        pts.append((X + 7 * (i - 3), sy - K * phi))
    s += bodies + labels
    s.append(k.sun(sx, sy, 16) + lab(k, sx, sy + 36, 'Sun', anchor='middle', color='ink'))
    s.append(f'<path d="{C.pp(pts)}" {C.stroke("#e9a38a", 1.5)}/>')
    for i, (x, y) in enumerate(pts):
        s.append(k.mars(x, y, 4.5))
        s.append(k.label(x + (13 if i in (1, 5) else -11), y + 4, str(i + 1), size='sm', anchor='start' if i in (1, 5) else 'end', color='onsky', halo=False))
    s.append(lab(k, sx + au * 0.3, sy + au + 26, 'Earth’s orbit'))
    s.append(lab(k, sx + rP * au * 0.72 + 8, sy + rP * au * 0.72, 'the planet’s orbit'))
    s.append(lab(k, 470, 84, 'sight lines, on toward the far stars', anchor='middle'))
    s.append(lab(k, W - 10, H - 28, 'the strip shows each sight line’s direction (exaggerated), spread sideways in time order', anchor='end'))
    s.append(k.note(W, H, 'from above · model planet · not to scale'))
    return k.svg(W, H, 'The Earth overtakes an outer planet', 'Seen from above: the Sun on the left, the Earth\'s orbit and an outer planet\'s orbit. Seven numbered places of the Earth and of the planet, a few weeks apart, with the planet at opposition at place 4. Each line of sight from the Earth through the planet points toward the far stars. A strip on the right shows the direction of each sight line, which is where we see the planet among the stars: it moves up, stops, goes back down past place 4, stops, and moves up again. That is the retrograde loop.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ elongation
def elong():
    """From above: the Earth, the Sun, an inner planet's orbit (radius 0.45 of the Earth's, a model). The sight line from the Earth
    that just grazes the orbit touches it at a right angle to the radius; the angle at the Earth is the greatest elongation."""
    W, H = 760, 380
    k = B.Kit('we')
    ex, ey, sx, sy = 90, 200, 450, 200
    d = sx - ex; rr = 0.45 * d
    eps = math.asin(rr / d)
    T = (ex + d * math.cos(eps) ** 2, ey - d * math.cos(eps) * math.sin(eps))
    far = (ex + 1.25 * (T[0] - ex), ey + 1.25 * (T[1] - ey))
    s = [k.orbit(sx, sy, rr)]
    s.append(k.ray(ex, ey, *far, 'sight'))
    s.append(k.ray(ex, ey, sx, sy, 'line') + k.ray(sx, sy, *T, 'line'))
    s.append(k.rightAngle(T[0], T[1], deg(T, (ex, ey)), deg(T, (sx, sy)), 13))
    s.append(k.arc(ex, ey, 70, 0, math.degrees(eps), kind='key') + k.label(ex + 80, ey - 12, 'ε', color='key'))
    s.append(earth_top(k, ex, ey, 10, sun=0) + k.label(ex, ey + 32, 'Earth', anchor='middle'))
    s.append(k.sun(sx, sy, 20) + k.label(sx, sy + 42, 'Sun', anchor='middle'))
    s.append(k.venus(T[0], T[1], 9, sun=deg(T, (sx, sy))))
    s.append(k.label(T[0] - 10, T[1] - 16, 'the planet', anchor='end'))
    s.append(lab(k, (ex + sx) / 2, ey + 22, '1 au', anchor='middle', color='ink'))
    s.append(k.label((sx + T[0]) / 2 + 10, (sy + T[1]) / 2, 'r', italic=True))
    s.append(lab(k, far[0] - 4, far[1] - 10, 'sight line', anchor='end'))
    s.append(k.note(W, H, 'from above · model orbit · not to scale'))
    return k.svg(W, H, 'Greatest elongation: a right angle at the planet', 'Seen from above: the Earth on the left, the Sun on the right, and the circle of an inner planet\'s orbit around the Sun. A line from the Earth just grazes the circle; where it touches, it is at a right angle to the radius from the Sun. The angle at the Earth between the Sun and the planet is then the largest it can be: the greatest elongation, epsilon.', '\n'.join(s))


def phases():
    """Two panels. Left, the Sun in the middle: a model Venus at four places on its orbit and how each looks from the Earth (lit
    fraction and size). Right, Ptolemy: Venus's epicycle always between the Earth and the Sun (the reader works out the phases)."""
    W, H = 760, 420
    k = B.Kit('wv')
    sx, sy, R, ex, ey = 190, 145, 85, 190, 312
    s = [k.label(190, 24, 'The Sun in the middle', anchor='middle'), k.orbit(sx, sy, R)]
    places = [(80, 'A'), (20, 'B'), (-40, 'C'), (-75, 'D')]
    row, top = [], []
    for ang, nm in places:
        a = math.radians(ang)
        vx, vy = sx + R * math.cos(a), sy - R * math.sin(a)
        s.append(k.ray(ex, ey, vx, vy, 'sight').replace('<line ', '<line stroke-opacity="0.6" '))
        top.append(k.venus(vx, vy, 7, sun=deg((vx, vy), (sx, sy))) + k.label(vx + 12, vy - 8, nm, size='sm', color='ink'))
        to_e = (ex - vx, ey - vy); to_s = (sx - vx, sy - vy)
        cosal = (to_e[0] * to_s[0] + to_e[1] * to_s[1]) / math.hypot(*to_e) / math.hypot(*to_s)
        row.append((nm, (1 + cosal) / 2, 2600 / math.hypot(*to_e), sx > vx))
    s += top
    s.append(k.sun(sx, sy, 16))
    s.append(earth_top(k, ex, ey, 9, sun=90) + lab(k, ex + 16, ey + 5, 'Earth', color='ink'))
    s.append(lab(k, 20, H - 76, 'As seen from the Earth through a telescope (the nearer, the bigger):', color='ink'))
    s.append(C.sky_box(k, 20, H - 64, 340, 48))
    for i, (nm, kk, r, right) in enumerate(row):
        x = 62 + 85 * i
        s.append(k.venus(x, H - 40, min(r, 17), sun=0 if right else 180, lit=kk, rimColor='#9a8f6a', rimOpacity=0.5))
        s.append(k.label(x + 23, H - 36, nm, size='sm', color='onsky', halo=False))
    # right panel: Ptolemy
    ox, oy = 570, 300
    s.append(k.label(570, 24, 'Ptolemy: the Earth in the middle', anchor='middle'))
    S2 = (570, 70)
    s.append(k.ray(ox, oy, *S2, 'guide'))
    Cc = (570, 190); re = 48
    s.append(k.orbit(*Cc, re) + f'<circle cx="{Cc[0]}" cy="{Cc[1]}" r="2.5" {C.fill("ink")}/>')
    s.append(lab(k, Cc[0] + re + 10, Cc[1] + 4, 'Venus’s epicycle,') + lab(k, Cc[0] + re + 10, Cc[1] + 20, 'its center always on') + lab(k, Cc[0] + re + 10, Cc[1] + 36, 'the Earth–Sun line'))
    for ang in (90, 0, 180, 270):
        a = math.radians(ang)
        vx, vy = Cc[0] + re * math.cos(a), Cc[1] - re * math.sin(a)
        s.append(k.venus(vx, vy, 7, sun=deg((vx, vy), S2)))
    s.append(k.sun(*S2, 16) + lab(k, S2[0] + 22, S2[1] + 5, 'Sun', color='ink'))
    s.append(earth_top(k, ox, oy, 9, sun=90) + lab(k, ox + 16, oy + 5, 'Earth', color='ink'))
    s.append(lab(k, 570, oy + 36, 'What phases could Venus show', anchor='middle', color='ink'))
    s.append(lab(k, 570, oy + 52, 'from the Earth in this picture?', anchor='middle', color='ink'))
    s.append(k.note(W, H, 'from above · not to scale'))
    return k.svg(W, H, 'The phases of Venus: two pictures', 'Two panels seen from above. Left: the Sun in the middle and Venus\'s orbit around it, with the Earth below. Venus is shown at four places: beyond the Sun (nearly full and small), at its greatest elongation (half lit, middle size), closer (a crescent, larger) and almost between us and the Sun (a thin, large crescent). Right: Ptolemy\'s picture, the Earth in the middle and Venus on a small circle (an epicycle) whose center always stays on the line between the Earth and the Sun.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ kepler-mars
def kmars():
    """From above: the Sun, the Earth's orbit, the Earth's two places E1 and E2 one Mars year apart (a model gap of 60 degrees, not
    the real one), Mars at the crossing of the two sight lines (model distance 2 au). The angle at each Earth between the Sun and
    Mars (what the angle tool measures) is marked."""
    W, H = 760, 420
    k = B.Kit('wk')
    sx, sy, au = 300, 255, 100
    M = (sx + 2.0 * au * math.cos(math.radians(105)), sy - 2.0 * au * math.sin(math.radians(105)))
    s = [k.orbit(sx, sy, au)]
    a1 = 15
    E1 = (sx + au * math.cos(math.radians(a1)), sy - au * math.sin(math.radians(a1)))
    E2 = (sx + au * math.cos(math.radians(a1 - 60)), sy - au * math.sin(math.radians(a1 - 60)))
    for E in (E1, E2):
        s.append(k.ray(sx, sy, *E, 'line') + k.ray(*E, *M, 'sight'))
    s.append(k.arc(sx, sy, 38, a1 - 60, a1, kind='key'))
    s.append(lab(k, sx + au + 22, sy + 34, 'orange: how far the Earth', color='key') + lab(k, sx + au + 22, sy + 52, 'falls short of 2 laps', color='key'))
    for E, nm in ((E1, 'E1'), (E2, 'E2')):
        aS, aM = deg(E, (sx, sy)), deg(E, M)
        lo, hi = sorted((aS, aM))
        if hi - lo > 180: lo, hi = hi, lo + 360
        s.append(k.arc(E[0], E[1], 30, lo, hi, kind='line').replace('stroke-width="1.2"', 'stroke-width="1.8"'))
        s.append(earth_top(k, *E, 8, sun=aS) + k.label(E[0] + 13, E[1] + (24 if nm == 'E2' else -12), nm))
    s.append(k.sun(sx, sy, 18) + lab(k, sx - 26, sy + 5, 'Sun', anchor='end', color='ink'))
    s.append(k.mars(*M, 9, sun=deg(M, (sx, sy))) + k.label(M[0] + 15, M[1] + 5, 'Mars, both times'))
    s.append(lab(k, 470, 140, 'At E1 and at E2: the angle in the sky', color='ink') + lab(k, 470, 158, 'from the Sun to Mars (black arcs).', color='ink'))
    s.append(k.note(W, H, 'from above · model angles and distance, not the real ones · not to scale'))
    return k.svg(W, H, 'Kepler\'s triangulation: two sight lines to the same Mars', 'Seen from above: the Sun, the Earth\'s orbit, and the Earth at two places one Mars year apart, E1 and E2, separated by an angle around the Sun. Mars is back at the same point of its orbit both times. From each Earth place a line to the Sun and a line to Mars; the angle between them is what you measure in the sky. The two sight lines to Mars cross at Mars.', '\n'.join(s))


def sub(a, b): return f'{a}<tspan baseline-shift="sub" font-size="11">{b}</tspan>'


def ktri():
    """Kepler I's triangle: Sun, Mars (at its fixed point, direction lambda0 from the Sun), Earth. Longitudes seen from the Earth:
    the Sun at lambda_Sun and Mars at lambda_Mars. The angle at the Earth is lambda_Mars - lambda_Sun; the angle at Mars is
    lambda0 - lambda_Mars."""
    W, H = 760, 330
    k = B.Kit('wt')
    S, M, E = (150, 250), (640, 250), (300, 90)
    s = [k.path(f'M{S[0]},{S[1]} L{M[0]},{M[1]} L{E[0]},{E[1]} Z', 'line')]
    def ang(P, A, Bq):
        a, b = deg(P, A), deg(P, Bq)
        lo, hi = sorted((a, b))
        if hi - lo > 180: lo, hi = hi, lo + 360
        return lo, hi
    s.append(k.arc(*E, 34, *ang(E, S, M), kind='key'))
    s.append(k.label(E[0] + 4, E[1] + 60, sub('λ', 'Mars') + ' − ' + sub('λ', 'Sun'), anchor='middle', color='key'))
    s.append(k.arc(*M, 60, *ang(M, S, E), kind='key'))
    s.append(k.label(M[0] - 70, M[1] - 14, sub('λ', '0') + ' − ' + sub('λ', 'Mars'), anchor='end', color='key'))
    s.append(k.sun(*S, 18) + k.label(S[0], S[1] + 40, 'Sun', anchor='middle'))
    s.append(earth_top(k, *E, 9, sun=deg(E, S)) + k.label(E[0], E[1] - 18, 'Earth', anchor='middle'))
    s.append(k.mars(*M, 10, sun=180) + k.label(M[0], M[1] + 34, 'Mars', anchor='middle'))
    s.append(lab(k, (S[0] + M[0]) / 2, S[1] + 22, '1 (the Sun–Mars distance is the unit), toward ' + sub('λ', '0'), anchor='middle', color='ink'))
    s.append(k.label((S[0] + E[0]) / 2 - 14, (S[1] + E[1]) / 2, 'r', anchor='end', italic=True))
    s.append(k.note(W, H, 'from above · angles not to scale'))
    return k.svg(W, H, 'The Sun-Earth-Mars triangle', 'A triangle: the Sun at the lower left, Mars at the lower right, the Earth above. The angle at the Earth, between the Sun and Mars, is the difference of their ecliptic longitudes seen from the Earth. The angle at Mars is the difference between Mars\'s longitude from the Sun, lambda zero, and its longitude from the Earth. The side from the Sun to Mars is the unit; the side from the Sun to the Earth is r.', '\n'.join(s))


def offcenter():
    """Points on a circle whose center is not the Sun (offset exaggerated about 10 times)."""
    W, H = 760, 300
    k = B.Kit('wc')
    S = (330, 150); R = 115; c = 0.17
    Cc = (S[0] + c * R * math.cos(math.radians(-20)), S[1] - c * R * math.sin(math.radians(-20)))
    s = [k.orbit(*Cc, R)]
    for i in range(10):
        a = math.radians(17 + i * 37.5)
        s.append(k.earth(Cc[0] + R * math.cos(a), Cc[1] - R * math.sin(a), 5.5))
    s.append(f'<path d="M{f(Cc[0] - 6)},{f(Cc[1] - 6)} l12,12 M{f(Cc[0] - 6)},{f(Cc[1] + 6)} l12,-12" {C.stroke("ink", 2)}/>')
    s.append(k.ray(*S, *Cc, 'key', head='none'))
    s.append(k.sun(*S, 9))
    s.append(lab(k, S[0] - 16, S[1] - 10, 'Sun at (0, 0)', anchor='end', color='ink'))
    s.append(lab(k, Cc[0] + 4, Cc[1] + 24, 'center of the circle', anchor='middle', color='ink'))
    s.append(lab(k, 510, 110, 'the dots: the Earth’s places,', color='ink') + lab(k, 510, 128, 'one per Mars year', color='ink'))
    s.append(k.note(W, H, 'from above · the offset exaggerated many times · made-up points'))
    return k.svg(W, H, 'An off-center circle', 'A circle of points, the Earth\'s places as found from Mars, with its center marked by a cross and the Sun a little to one side of it. The distance from the Sun to the center, as a fraction of the radius, and the direction of the center from the Sun are what Kepler I asks for.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ jupiter-mass
def jmoon():
    """Left: a moon's orbit round Jupiter seen from above, the Earth far below (we see the orbit edge-on). Right: what we see, the
    moon swinging from side to side; greatest elongation when it is at the side of its orbit as seen from the Earth."""
    W, H = 760, 400
    k = B.Kit('wj')
    J = (220, 150); a = 95
    s = [k.label(220, 24, 'From above', anchor='middle'), k.orbit(*J, a)]
    s.append(k.ray(J[0] + a, J[1], J[0] + a, H - 40, 'guide') + k.ray(J[0] - a, J[1], J[0] - a, H - 40, 'guide'))
    s.append(k.ray(*J, J[0] + a, J[1], 'line') + k.label(J[0] + a / 2 + 8, J[1] - 8, 'a', anchor='middle', italic=True))
    s.append(k.jupiter(*J, 22, grs=False))
    for ang, t in ((0, ''), (180, ''), (270, 'in front of Jupiter'), (90, 'behind Jupiter')):
        x, y = J[0] + a * math.cos(math.radians(ang)), J[1] - a * math.sin(math.radians(ang))
        s.append(k.galilean('io', x, y, 6))
        if t: s.append(lab(k, x + 12, y + (-8 if ang == 90 else 18), t))
    s.append(k.arc(*J, a + 18, 200, 240, kind='ink', head=True))
    s.append(lab(k, J[0], H - 56, 'to the Earth, far away ↓', anchor='middle'))
    # right: the view from the Earth
    X0, Y0 = 560, 120
    s.append(k.label(560, 24, 'From the Earth: edge-on', anchor='middle'))
    s.append(C.sky_box(k, 400, 60, 320, 120, rx=8, stars=10, seed=3))
    s.append(f'<line x1="410" y1="{Y0}" x2="710" y2="{Y0}" stroke="#55606f" stroke-width="1" stroke-dasharray="3 4"/>')
    s.append(k.jupiter(X0, Y0, 13))
    for dx in (-120, -60, 60, 120):
        s.append(f'<g opacity="{1 if abs(dx) == 120 else 0.5}">{k.galilean("io", X0 + dx, Y0, 3.5)}</g>')
    s.append(f'<path d="M{X0},{Y0 + 30}H{X0 + 120}M{X0},{Y0 + 24}v12M{X0 + 120},{Y0 + 24}v12" fill="none" stroke="#c9d3df" stroke-width="1.2"/>')
    s.append(k.label(X0 + 60, Y0 + 50, 'θ: the greatest angle', size='sm', anchor='middle', color='onsky', halo=False))
    # the swing in time
    s.append(lab(k, 400, 222, 'its distance from Jupiter, east (+) and west (−), against time:', color='ink'))
    gx, gy, gw, gh = 410, 300, 300, 50
    s.append(k.ray(gx, gy, gx + gw + 4, gy, 'line', head='end') + k.ray(gx, gy + gh + 8, gx, gy - gh - 14, 'line'))
    s.append(k.label(gx - 6, gy - gh + 4, '+', anchor='end', size='sm') + k.label(gx - 6, gy + gh + 4, '−', anchor='end', size='sm'))
    pts = [(gx + gw * i / 120, gy - gh * math.sin(2 * math.pi * 1.6 * i / 120)) for i in range(121)]
    s.append(f'<path d="{C.pp(pts)}" {C.stroke("key", 2.2)}/>')
    p1 = gx + gw * 0.25 / 1.6; p2 = gx + gw * 1.25 / 1.6
    s.append(k.bracket(p1, gy - gh - 6, p2, gy - gh - 6, off=0, label='one period, T', lo=-8))
    s.append(f'<path d="M{f(p1)},{gy - gh}V{gy}" {C.stroke("muted", 1, "2 4")}/>')
    s.append(lab(k, gx + gw + 6, gy + 4, 'time'))
    s.append(k.note(W, H, 'not to scale · Jupiter really looks tiny next to the moons’ swings'))
    return k.svg(W, H, 'A moon of Jupiter, from above and from the Earth', 'Left, seen from above: Jupiter, a moon\'s circular orbit around it, and the direction to the Earth far below. The moon is farthest from Jupiter as seen from the Earth when it is at either side of its orbit, where the line of sight just grazes the orbit. Right: as seen from the Earth the orbit is edge-on, and the moon moves back and forth along a line through Jupiter; its greatest distance from Jupiter on either side is its greatest elongation, which is the orbit\'s radius seen from the Earth\'s distance.', '\n'.join(s))


for name, fn in (('wp_laps', laps), ('wp_band', band), ('wp_loop', loop), ('wp_elong', elong), ('wp_phases', phases),
                 ('wp_kmars', kmars), ('wp_ktri', ktri), ('wp_offcenter', offcenter), ('wp_jmoon', jmoon)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('planet figures written')
