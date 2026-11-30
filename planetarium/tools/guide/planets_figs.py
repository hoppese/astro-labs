"""Figures for the planet guides (guide/synodic.html, elongation.html, kepler-mars.html, jupiter-mass.html): the Earth lapping an
outer planet; the planets' orbits nearly in one plane; the retrograde loop from the Earth overtaking; greatest elongation; the
phases of Venus with the Sun in the middle and with Ptolemy's Earth in the middle; Kepler's triangulation of Mars; the
Sun-Earth-Mars triangle of Kepler I; an off-center circle; a moon of Jupiter seen from above and from the Earth.
All are drawn with made-up model numbers and not to scale, so none of them hands over a lab's measured answer."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))
MARS = 'fill:#c8643c;stroke:#8a3a1c;stroke-width:1'
VEN = 'fill:#e8dcb0;stroke:#9a8f6a;stroke-width:1'
JUP = 'fill:#d6b98a;stroke:#8f7650;stroke-width:1'
ORANGE = '#d2691e'

def head(W, H, pid, title, desc):
    return [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="{pid}t {pid}d"><title id="{pid}t">{title}</title><desc id="{pid}d">{desc}</desc>'
            f'<defs><marker id="{pid}h" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker>'
            f'<marker id="{pid}o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="aheado"/></marker></defs>']

def arc(cx, cy, r, a0, a1, cls='dim', extra=''):
    """An arc of a circle, angles in degrees counterclockwise from +x (screen y down), from a0 to a1."""
    x0, y0 = cx + r * math.cos(math.radians(a0)), cy - r * math.sin(math.radians(a0))
    x1, y1 = cx + r * math.cos(math.radians(a1)), cy - r * math.sin(math.radians(a1))
    large = 1 if abs(a1 - a0) > 180 else 0
    sweep = 0 if a1 > a0 else 1
    return f'<path class="{cls}" d="M{f(x0)},{f(y0)} A{r},{r} 0 {large},{sweep} {f(x1)},{f(y1)}" {extra}/>'

def lit_disc(cx, cy, r, ux, uy, dark='#4a4740', style=VEN):
    """A disc lit on the half that faces the direction (ux, uy), screen coordinates."""
    phi0 = math.atan2(uy, ux)
    pts = [(cx + r * math.cos(phi0 + math.radians(t)), cy + r * math.sin(phi0 + math.radians(t))) for t in range(-90, 91, 6)]
    fill = style.split(';')[0]
    return (f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" style="fill:{dark};stroke:#9a8f6a;stroke-width:1"/>'
            f'<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + f' Z" style="{fill}"/>')

def phase_seen(cx, cy, r, k, right, dark='#3a3a3a'):
    """A disc as seen: lit fraction k, lit limb on the right (right=True) or the left."""
    ex = r * abs(2 * k - 1); lit = k >= 0.5
    sgn = 1 if right else -1
    half = f'M{f(cx)},{f(cy - r)} A{f(r)},{f(r)} 0 0,{1 if right else 0} {f(cx)},{f(cy + r)}'
    term = f'A{f(ex)},{f(r)} 0 0,{(1 if lit else 0) if right else (0 if lit else 1)} {f(cx)},{f(cy - r)}'
    return f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" style="fill:{dark};stroke:#9a8f6a;stroke-width:.8"/><path d="{half} {term} Z" style="fill:#e8dcb0"/>'

# ------------------------------------------------------------------------------------------------ synodic
def laps():
    """From above: the Earth (inner circle) and a model outer planet (period 3 model years). At one opposition both are on one line
    from the Sun; at the next, 1.5 years later, the Earth has gone round 1.5 times and the planet half a time: the Earth has gained
    exactly one lap."""
    W, H = 760, 380
    cx, cy, rE, rP = 250, 190, 85, 160
    s = head(W, H, 'wl', 'The Earth laps an outer planet', 'Seen from above: the Sun in the middle, the Earth on the inner circle and an outer planet on the outer circle, both going round counterclockwise. At the first opposition the Earth and the planet are in a line on the right of the Sun. At the next opposition they are in a line again, on the left: the Earth has gone round one and a half times and the planet half a time, so the Earth has gained exactly one lap.')
    s.append(f'<circle class="orbitc" cx="{cx}" cy="{cy}" r="{rE}"/><circle class="orbitc" cx="{cx}" cy="{cy}" r="{rP}"/>')
    s.append(f'<circle class="sun" cx="{cx}" cy="{cy}" r="20"/><text class="lbl sm" x="{cx}" y="{cy+38}" text-anchor="middle">Sun</text>')
    # opposition 1 at the right, opposition 2 at the left
    for side, lab in ((1, '1'), (-1, '2')):
        ex, px = cx + side * rE, cx + side * rP
        s.append(f'<line class="sight" x1="{ex}" y1="{cy}" x2="{px}" y2="{cy}" style="stroke-dasharray:5 4"/>')
        s.append(f'<circle class="earth" cx="{ex}" cy="{cy}" r="9"/><circle cx="{px}" cy="{cy}" r="10" style="{MARS}"/>')
        s.append(f'<text class="lbl" x="{(ex+px)/2}" y="{cy-24}" text-anchor="middle">opposition {lab}</text>')
    # the planet's half lap (outside) and the Earth's one and a half laps (spiral, inside)
    s.append(arc(cx, cy, rP + 16, 8, 172, 'arrow', f'marker-end="url(#wlh)"'))
    s.append(f'<text class="lbl sm" x="{cx}" y="{cy-rP-26}" text-anchor="middle">the planet: half a lap</text>')
    pts = []
    for i in range(181):
        t = math.radians(8 + (540 - 16) * i / 180)
        r = rE - 22 - 30 * i / 180
        pts.append((cx + r * math.cos(t), cy - r * math.sin(t)))
    s.append('<path class="extra" marker-end="url(#wlo)" d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + '"/>')
    s.append(f'<text class="lbl sm" x="{cx}" y="{cy+rE+28}" text-anchor="middle" style="fill:{ORANGE}">the Earth: one and a half laps (inside)</text>')
    # legend on the right
    x0 = 470
    for i, t in enumerate(['Between two oppositions the Earth', 'goes round exactly one lap more', 'than the planet. That time is the', 'planet’s synodic period S.']):
        s.append(f'<text class="lbl sm" x="{x0}" y="{150 + 20*i}">{t}</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">from above the North Pole · model planet, period 3 years · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def band():
    """Edge-on: the orbits nearly in one plane, tilts exaggerated; from the Earth a planet a little out of the plane is seen a little
    above the ecliptic: its ecliptic latitude."""
    W, H = 760, 250
    cx, cy = 360, 125
    s = head(W, H, 'wb', 'The orbits nearly in one plane', 'Seen edge-on, from within the plane of the Earth\'s orbit: the Sun in the middle, the Earth\'s orbit as a straight horizontal line, and the other planets\' orbits as lines tilted by a few degrees. From the Earth a planet is seen a small angle above or below the plane of the Earth\'s orbit: that angle is its ecliptic latitude.')
    s.append(f'<line class="dim" x1="40" y1="{cy}" x2="720" y2="{cy}"/>')
    s.append(f'<text class="lbl sm" x="44" y="{cy+18}">the plane of the Earth’s orbit (the ecliptic), edge-on</text>')
    for half, tilt in ((300, 7), (210, -5), (150, 3)):
        t = math.radians(tilt)
        s.append(f'<line class="orbitc" x1="{f(cx-half*math.cos(t))}" y1="{f(cy+half*math.sin(t))}" x2="{f(cx+half*math.cos(t))}" y2="{f(cy-half*math.sin(t))}"/>')
    s.append(f'<circle class="sun" cx="{cx}" cy="{cy}" r="16"/>')
    E = (cx - 110, cy)
    t = math.radians(7); P = (cx + 300 * math.cos(t), cy - 300 * math.sin(t))
    s.append(f'<circle class="earth" cx="{E[0]}" cy="{E[1]}" r="8"/><text class="lbl sm" x="{E[0]}" y="{E[1]+24}" text-anchor="middle">Earth</text>')
    s.append(f'<circle cx="{f(P[0])}" cy="{f(P[1])}" r="9" style="{MARS}"/><text class="lbl sm" x="{f(P[0])}" y="{f(P[1]-16)}" text-anchor="middle">a planet</text>')
    s.append(f'<line class="sight" x1="{E[0]}" y1="{E[1]}" x2="{f(P[0])}" y2="{f(P[1])}"/>')
    b = math.degrees(math.atan2(E[1] - P[1], P[0] - E[0]))
    s.append(arc(E[0], E[1], 150, 0, b, 'extra'))
    s.append(f'<text class="lbl" x="{E[0]+158}" y="{E[1]-6}">β</text>')
    s.append(f'<text class="lbl sm" x="{E[0]+180}" y="{E[1]-32}">its ecliptic latitude</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">edge-on · the tilts exaggerated several times · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def loop():
    """From above: the Earth overtakes a model outer planet (orbit 1.6 au, period 1.6^1.5 years). Seven places 0.06 year apart,
    numbered, opposition at 4. Each sight line from the Earth through the planet is drawn on toward the stars; the strip on the right
    shows the direction of each sight line (the stars are so far away that only the direction counts), angles exaggerated. The
    marks go up (east), turn, come down (west) past opposition, turn and go up again."""
    W, H = 760, 420
    sx, sy, au = 120, 210, 110
    rP, PP = 1.6, 1.6 ** 1.5
    X, K = 640, 13          # the strip, and its scale (pixels per degree of direction)
    s = head(W, H, 'wr', 'The Earth overtakes an outer planet', 'Seen from above: the Sun on the left, the Earth\'s orbit and an outer planet\'s orbit. Seven numbered places of the Earth and of the planet, a few weeks apart, with the planet at opposition at place 4. Each line of sight from the Earth through the planet points toward the far stars. A strip on the right shows the direction of each sight line, which is where we see the planet among the stars: it moves up, stops, goes back down past place 4, stops, and moves up again. That is the retrograde loop.')
    s.append(arc(sx, sy, au, -75, 75, 'orbitc') + arc(sx, sy, rP * au, -45, 45, 'orbitc'))
    s.append(f'<circle class="sun" cx="{sx}" cy="{sy}" r="16"/><text class="lbl sm" x="{sx}" y="{sy+34}" text-anchor="middle">Sun</text>')
    s.append(f'<rect x="{X-30}" y="40" width="90" height="{H-110}" rx="6" style="fill:#1b2230"/>')
    s.append(f'<text class="lbl sm" x="{X+15}" y="32" text-anchor="middle">where we see it</text>')
    s.append(f'<text class="lbl sm" x="{X-38}" y="60" text-anchor="end">east ↑</text><text class="lbl sm" x="{X-38}" y="{H-80}" text-anchor="end">west ↓</text>')
    pts = []
    for k in range(7):
        t = (k - 3) * 0.06
        aE, aP = 2 * math.pi * t, 2 * math.pi * t / PP
        E = (sx + au * math.cos(aE), sy - au * math.sin(aE)); P = (sx + rP * au * math.cos(aP), sy - rP * au * math.sin(aP))
        dx, dy = P[0] - E[0], P[1] - E[1]; L = math.hypot(dx, dy)
        phi = math.degrees(math.atan2(-dy, dx))
        s.append(f'<line class="sight" x1="{f(E[0])}" y1="{f(E[1])}" x2="{f(E[0] + dx / L * 330)}" y2="{f(E[1] + dy / L * 330)}" style="opacity:.5"/>')
        s.append(f'<circle class="earth" cx="{f(E[0])}" cy="{f(E[1])}" r="6"/><circle cx="{f(P[0])}" cy="{f(P[1])}" r="6" style="{MARS}"/>')
        s.append(f'<text class="lbl sm" x="{f(E[0]-12)}" y="{f(E[1]+5)}" text-anchor="end">{k+1}</text>')
        s.append(f'<text class="lbl sm" x="{f(P[0]+10)}" y="{f(P[1]-6)}">{k+1}</text>')
        pts.append((X + 7 * (k - 3), sy - K * phi))
    s.append('<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + '" style="fill:none;stroke:#e9a38a;stroke-width:1.5"/>')
    for k, (x, y) in enumerate(pts):
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="4.5" style="{MARS}"/><text class="lbl sm" x="{f(x + (14 if k in (1, 5) else -12))}" y="{f(y+4)}" text-anchor="{"start" if k in (1, 5) else "end"}" style="fill:#c9d3df">{k+1}</text>')
    s.append(f'<text class="lbl sm" x="{sx+au*0.3}" y="{sy+au+26}">Earth’s orbit</text>')
    s.append(f'<text class="lbl sm" x="{sx+rP*au*0.72+8}" y="{sy+rP*au*0.72}">the planet’s orbit</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-28}" text-anchor="end">the strip shows each sight line’s direction (exaggerated), spread sideways in time order</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">from above · model planet · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

# ------------------------------------------------------------------------------------------------ elongation
def elong():
    """From above: the Earth, the Sun, an inner planet's orbit (radius 0.45 of the Earth's, a model). The sight line from the Earth
    that just grazes the orbit touches it at a right angle to the radius; the angle at the Earth is the greatest elongation."""
    W, H = 760, 380
    ex, ey = 90, 200
    sx, sy = 450, 200
    d = sx - ex
    rr = 0.45 * d
    s = head(W, H, 'we', 'Greatest elongation: a right angle at the planet', 'Seen from above: the Earth on the left, the Sun on the right, and the circle of an inner planet\'s orbit around the Sun. A line from the Earth just grazes the circle; where it touches, it is at a right angle to the radius from the Sun. The angle at the Earth between the Sun and the planet is then the largest it can be: the greatest elongation, epsilon.')
    s.append(f'<circle class="orbitc" cx="{sx}" cy="{sy}" r="{f(rr)}"/>')
    eps = math.asin(rr / d)
    T = (ex + d * math.cos(eps) ** 2, ey - d * math.cos(eps) * math.sin(eps))
    far = (ex + 1.25 * (T[0] - ex), ey + 1.25 * (T[1] - ey))
    s.append(f'<line class="sight" x1="{ex}" y1="{ey}" x2="{f(far[0])}" y2="{f(far[1])}"/>')
    s.append(f'<line class="dim" x1="{ex}" y1="{ey}" x2="{sx}" y2="{sy}"/>')
    s.append(f'<line class="dim" x1="{sx}" y1="{sy}" x2="{f(T[0])}" y2="{f(T[1])}" style="stroke-dasharray:5 4"/>')
    # right angle at T
    u = ((ex - T[0]) / math.hypot(ex - T[0], ey - T[1]), (ey - T[1]) / math.hypot(ex - T[0], ey - T[1]))
    v = ((sx - T[0]) / rr, (sy - T[1]) / rr); q = 15
    s.append(f'<path class="dim" d="M{f(T[0]+q*u[0])},{f(T[1]+q*u[1])} L{f(T[0]+q*u[0]+q*v[0])},{f(T[1]+q*u[1]+q*v[1])} L{f(T[0]+q*v[0])},{f(T[1]+q*v[1])}"/>')
    s.append(arc(ex, ey, 70, 0, math.degrees(eps), 'extra'))
    s.append(f'<text class="lbl" x="{ex+78}" y="{ey-14}">ε</text>')
    s.append(f'<circle class="earth" cx="{ex}" cy="{ey}" r="10"/><text class="lbl" x="{ex}" y="{ey+32}" text-anchor="middle">Earth</text>')
    s.append(f'<circle class="sun" cx="{sx}" cy="{sy}" r="20"/><text class="lbl" x="{sx}" y="{sy+42}" text-anchor="middle">Sun</text>')
    s.append(lit_disc(T[0], T[1], 9, sx - T[0], sy - T[1]))
    s.append(f'<text class="lbl" x="{f(T[0]-8)}" y="{f(T[1]-16)}" text-anchor="end">the planet</text>')
    s.append(f'<text class="lbl sm" x="{(ex+sx)/2}" y="{ey+22}" text-anchor="middle">1 au</text>')
    s.append(f'<text class="lbl sm" x="{f((sx+T[0])/2+10)}" y="{f((sy+T[1])/2)}">r</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">from above · model orbit · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def phases():
    """Two panels. Left, the Sun in the middle: a model Venus at four places on its orbit and how each looks from the Earth (lit
    fraction and size). Right, Ptolemy: Venus's epicycle always between the Earth and the Sun (the reader works out the phases)."""
    W, H = 760, 400
    s = head(W, H, 'wv', 'The phases of Venus: two pictures', 'Two panels seen from above. Left: the Sun in the middle and Venus\'s orbit around it, with the Earth below. Venus is shown at four places: beyond the Sun (nearly full and small), at its greatest elongation (half lit, middle size), closer (a crescent, larger) and almost between us and the Sun (a thin, large crescent). Right: Ptolemy\'s picture, the Earth in the middle and Venus on a small circle (an epicycle) whose center always stays on the line between the Earth and the Sun.')
    # left panel
    sx, sy, R, ex, ey = 190, 145, 85, 190, 312
    s.append('<text class="lbl" x="190" y="24" text-anchor="middle">The Sun in the middle</text>')
    s.append(f'<circle class="orbitc" cx="{sx}" cy="{sy}" r="{R}"/><circle class="sun" cx="{sx}" cy="{sy}" r="16"/>')
    s.append(f'<circle class="earth" cx="{ex}" cy="{ey}" r="9"/><text class="lbl sm" x="{ex+16}" y="{ey+5}">Earth</text>')
    places = [(80, 'A'), (20, 'B'), (-40, 'C'), (-75, 'D')]
    row = []
    for ang, lab in places:
        a = math.radians(ang)
        vx, vy = sx + R * math.cos(a), sy - R * math.sin(a)
        s.append(f'<line class="sight" x1="{ex}" y1="{ey}" x2="{f(vx)}" y2="{f(vy)}" style="opacity:.45"/>')
        s.append(lit_disc(vx, vy, 7, sx - vx, sy - vy))
        s.append(f'<text class="lbl sm" x="{f(vx+12)}" y="{f(vy-8)}">{lab}</text>')
        # as seen from the Earth: lit fraction from the phase angle, size proportional to 1/distance
        to_e = (ex - vx, ey - vy); to_s = (sx - vx, sy - vy)
        cosal = (to_e[0]*to_s[0] + to_e[1]*to_s[1]) / math.hypot(*to_e) / math.hypot(*to_s)
        k = (1 + cosal) / 2
        dist = math.hypot(*to_e)
        right = (vx - ex) * 0 + (sx - vx) > 0   # lit side toward the Sun, as seen: Sun right of Venus on the screen
        row.append((lab, k, 2600 / dist, sx > vx))
    s.append(f'<rect x="20" y="352" width="340" height="40" rx="6" style="fill:#1b2230"/>')
    for i, (lab, k, r, right) in enumerate(row):
        x = 60 + 85 * i
        s.append(phase_seen(x, 372, min(r, 17), k, right))
        s.append(f'<text class="lbl sm" x="{x+22}" y="{376}" style="fill:#c9d3df">{lab}</text>')
    # right panel: Ptolemy
    ox, oy = 570, 300
    s.append('<text class="lbl" x="570" y="24" text-anchor="middle">Ptolemy: the Earth in the middle</text>')
    S2 = (570, 70)
    s.append(f'<circle class="sun" cx="{S2[0]}" cy="{S2[1]}" r="16"/><text class="lbl sm" x="{S2[0]+22}" y="{S2[1]+5}">Sun</text>')
    s.append(f'<circle class="earth" cx="{ox}" cy="{oy}" r="9"/><text class="lbl sm" x="{ox+16}" y="{oy+5}">Earth</text>')
    s.append(f'<line class="guide-l" x1="{ox}" y1="{oy}" x2="{S2[0]}" y2="{S2[1]}"/>')
    C = (570, 190); re = 48
    s.append(f'<circle class="orbitc" cx="{C[0]}" cy="{C[1]}" r="{re}"/><circle cx="{C[0]}" cy="{C[1]}" r="2.5" class="dotc2"/>')
    s.append(f'<text class="lbl sm" x="{C[0]+re+8}" y="{C[1]+4}">Venus’s epicycle,</text><text class="lbl sm" x="{C[0]+re+8}" y="{C[1]+20}">its center always on</text><text class="lbl sm" x="{C[0]+re+8}" y="{C[1]+36}">the Earth–Sun line</text>')
    for ang in (90, 0, 180, 270):
        a = math.radians(ang)
        vx, vy = C[0] + re * math.cos(a), C[1] - re * math.sin(a)
        s.append(lit_disc(vx, vy, 7, S2[0] - vx, S2[1] - vy))
    s.append(f'<text class="lbl sm" x="570" y="{oy+36}" text-anchor="middle">What phases could Venus show</text>')
    s.append(f'<text class="lbl sm" x="570" y="{oy+52}" text-anchor="middle">from the Earth in this picture?</text>')
    s.append(f'<text class="lbl sm" x="20" y="{H-58}">As seen from the Earth (the nearer, the bigger):</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-2}" text-anchor="end">from above · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

# ------------------------------------------------------------------------------------------------ kepler-mars
def kmars():
    """From above: the Sun, the Earth's orbit, the Earth's two places E1 and E2 one Mars year apart (a model gap of 60 degrees, not
    the real one), Mars at the crossing of the two sight lines (model distance 2 au). The angle at each Earth between the Sun and
    Mars (what the angle tool measures) is marked."""
    W, H = 760, 420
    sx, sy, au = 300, 255, 100
    M = (sx + 2.0 * au * math.cos(math.radians(105)), sy - 2.0 * au * math.sin(math.radians(105)))
    s = head(W, H, 'wk', 'Kepler\'s triangulation: two sight lines to the same Mars', 'Seen from above: the Sun, the Earth\'s orbit, and the Earth at two places one Mars year apart, E1 and E2, separated by an angle around the Sun. Mars is back at the same point of its orbit both times. From each Earth place a line to the Sun and a line to Mars; the angle between them is what you measure in the sky. The two sight lines to Mars cross at Mars.')
    s.append(f'<circle class="orbitc" cx="{sx}" cy="{sy}" r="{au}"/>')
    a1 = 15          # model Earth places (degrees): E1 at 10, E2 60 degrees short of two full laps later
    E1 = (sx + au * math.cos(math.radians(a1)), sy - au * math.sin(math.radians(a1)))
    E2 = (sx + au * math.cos(math.radians(a1 - 60)), sy - au * math.sin(math.radians(a1 - 60)))
    for E in (E1, E2):
        s.append(f'<line class="dim" x1="{sx}" y1="{sy}" x2="{f(E[0])}" y2="{f(E[1])}"/>')
        s.append(f'<line class="sight" x1="{f(E[0])}" y1="{f(E[1])}" x2="{f(M[0])}" y2="{f(M[1])}"/>')
    s.append(arc(sx, sy, 36, a1 - 60, a1, 'extra'))
    s.append(f'<text class="lbl sm" x="{sx+au+18}" y="{sy+34}" style="fill:{ORANGE}">orange: how far the Earth</text><text class="lbl sm" x="{sx+au+18}" y="{sy+52}" style="fill:{ORANGE}">falls short of 2 laps</text>')
    for E, lab in ((E1, 'E1'), (E2, 'E2')):
        aS = math.degrees(math.atan2(-(sy - E[1]), sx - E[0])); aM = math.degrees(math.atan2(-(M[1] - E[1]), M[0] - E[0]))
        lo, hi = sorted((aS, aM))
        if hi - lo > 180: lo, hi = hi, lo + 360
        s.append(arc(E[0], E[1], 30, lo, hi, 'dim strong'))
        s.append(f'<circle class="earth" cx="{f(E[0])}" cy="{f(E[1])}" r="8"/><text class="lbl" x="{f(E[0]+12)}" y="{f(E[1]+(22 if lab=="E2" else -12))}">{lab}</text>')
    s.append(f'<circle class="sun" cx="{sx}" cy="{sy}" r="18"/><text class="lbl sm" x="{sx-24}" y="{sy+5}" text-anchor="end">Sun</text>')
    s.append(f'<circle cx="{f(M[0])}" cy="{f(M[1])}" r="9" style="{MARS}"/><text class="lbl" x="{f(M[0]+14)}" y="{f(M[1]+5)}">Mars, both times</text>')
    s.append(f'<text class="lbl sm" x="470" y="140">At E1 and at E2: the angle in the sky</text><text class="lbl sm" x="470" y="158">from the Sun to Mars (black arcs).</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">from above · model angles and distance, not the real ones · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def ktri():
    """Kepler I's triangle: Sun, Mars (at its fixed point, direction lambda0 from the Sun), Earth. Longitudes seen from the Earth:
    the Sun at lambda_Sun and Mars at lambda_Mars. The angle at the Earth is lambda_Mars - lambda_Sun; the angle at Mars is
    lambda0 - lambda_Mars."""
    W, H = 760, 330
    S, M = (150, 250), (640, 250)
    E = (300, 90)
    s = head(W, H, 'wt', 'The Sun-Earth-Mars triangle', 'A triangle: the Sun at the lower left, Mars at the lower right, the Earth above. The angle at the Earth, between the Sun and Mars, is the difference of their ecliptic longitudes seen from the Earth. The angle at Mars is the difference between Mars\'s longitude from the Sun, lambda zero, and its longitude from the Earth. The side from the Sun to Mars is the unit; the side from the Sun to the Earth is r.')
    s.append(f'<path class="tri" d="M{S[0]},{S[1]} L{M[0]},{M[1]} L{E[0]},{E[1]} Z" style="stroke:var(--f-ink)"/>')
    def ang(P, A, B):
        a = math.degrees(math.atan2(-(A[1] - P[1]), A[0] - P[0])); b = math.degrees(math.atan2(-(B[1] - P[1]), B[0] - P[0]))
        lo, hi = sorted((a, b))
        if hi - lo > 180: lo, hi = hi, lo + 360
        return lo, hi
    lo, hi = ang(E, S, M); s.append(arc(E[0], E[1], 34, lo, hi, 'extra'))
    s.append(f'<text class="lbl" x="{E[0]+2}" y="{E[1]+56}" text-anchor="middle" style="fill:{ORANGE}">λ<tspan baseline-shift="sub" font-size="11">Mars</tspan> − λ<tspan baseline-shift="sub" font-size="11">Sun</tspan></text>')
    lo, hi = ang(M, S, E); s.append(arc(M[0], M[1], 60, lo, hi, 'extra'))
    s.append(f'<text class="lbl" x="{M[0]-70}" y="{M[1]-14}" text-anchor="end" style="fill:{ORANGE}">λ<tspan baseline-shift="sub" font-size="11">0</tspan> − λ<tspan baseline-shift="sub" font-size="11">Mars</tspan></text>')
    s.append(f'<circle class="sun" cx="{S[0]}" cy="{S[1]}" r="18"/><text class="lbl" x="{S[0]}" y="{S[1]+40}" text-anchor="middle">Sun</text>')
    s.append(f'<circle class="earth" cx="{E[0]}" cy="{E[1]}" r="9"/><text class="lbl" x="{E[0]}" y="{E[1]-18}" text-anchor="middle">Earth</text>')
    s.append(f'<circle cx="{M[0]}" cy="{M[1]}" r="10" style="{MARS}"/><text class="lbl" x="{M[0]}" y="{M[1]+34}" text-anchor="middle">Mars</text>')
    s.append(f'<text class="lbl sm" x="{(S[0]+M[0])/2}" y="{S[1]+22}" text-anchor="middle">1 (the Sun–Mars distance is the unit), toward λ<tspan baseline-shift="sub" font-size="10">0</tspan></text>')
    s.append(f'<text class="lbl" x="{(S[0]+E[0])/2-14}" y="{(S[1]+E[1])/2}" text-anchor="end">r</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">from above · angles not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def offcenter():
    """Points on a circle whose center is not the Sun (offset exaggerated about 10 times)."""
    W, H = 760, 300
    S = (330, 150); R = 115; c = 0.17
    C = (S[0] + c * R * math.cos(math.radians(-20)), S[1] - c * R * math.sin(math.radians(-20)))
    s = head(W, H, 'wc', 'An off-center circle', 'A circle of points, the Earth\'s places as found from Mars, with its center marked by a cross and the Sun a little to one side of it. The distance from the Sun to the center, as a fraction of the radius, and the direction of the center from the Sun are what Kepler I asks for.')
    s.append(f'<circle class="orbitc" cx="{f(C[0])}" cy="{f(C[1])}" r="{R}"/>')
    for k in range(10):
        a = math.radians(17 + k * 37.5)
        s.append(f'<circle class="earth" cx="{f(C[0]+R*math.cos(a))}" cy="{f(C[1]-R*math.sin(a))}" r="5"/>')
    s.append(f'<path class="dim strong" d="M{f(C[0]-7)},{f(C[1]-7)} l14,14 M{f(C[0]-7)},{f(C[1]+7)} l14,-14"/>')
    s.append(f'<circle class="sun" cx="{S[0]}" cy="{S[1]}" r="9"/>')
    s.append(f'<line class="extra" x1="{S[0]}" y1="{S[1]}" x2="{f(C[0])}" y2="{f(C[1])}" style="stroke-width:2"/>')
    s.append(f'<text class="lbl sm" x="{S[0]-14}" y="{S[1]-10}" text-anchor="end">Sun at (0, 0)</text>')
    s.append(f'<text class="lbl sm" x="{f(C[0]+12)}" y="{f(C[1]+22)}">center of the circle</text>')
    s.append(f'<text class="lbl sm" x="510" y="110">the dots: the Earth’s places,</text><text class="lbl sm" x="510" y="128">one per Mars year</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">from above · the offset exaggerated many times · made-up points</text>')
    s.append('</svg>')
    return '\n'.join(s)

# ------------------------------------------------------------------------------------------------ jupiter-mass
def jmoon():
    """Top: a moon's orbit round Jupiter seen from above, the Earth far below (we see the orbit edge-on). Bottom: what we see, the
    moon swinging from side to side; greatest elongation when it is at the side of its orbit as seen from the Earth."""
    W, H = 760, 400
    J = (220, 150); a = 95
    s = head(W, H, 'wj', 'A moon of Jupiter, from above and from the Earth', 'Left, seen from above: Jupiter, a moon\'s circular orbit around it, and the direction to the Earth far below. The moon is farthest from Jupiter as seen from the Earth when it is at either side of its orbit, where the line of sight just grazes the orbit. Right: as seen from the Earth the orbit is edge-on, and the moon moves back and forth along a line through Jupiter; its greatest distance from Jupiter on either side is its greatest elongation, which is the orbit\'s radius seen from the Earth\'s distance.')
    s.append('<text class="lbl" x="220" y="24" text-anchor="middle">From above</text>')
    s.append(f'<circle class="orbitc" cx="{J[0]}" cy="{J[1]}" r="{a}"/><circle cx="{J[0]}" cy="{J[1]}" r="22" style="{JUP}"/>')
    for ang, lab in ((0, 'greatest elongation (east or west)'), (180, ''), (270, 'in front of Jupiter'), (90, 'behind Jupiter')):
        t = math.radians(ang)
        x, y = J[0] + a * math.cos(t), J[1] - a * math.sin(t)
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="6" class="moon"/>')
        if lab and ang in (90, 270): s.append(f'<text class="lbl sm" x="{f(x+12)}" y="{f(y+(-6 if ang==90 else 16))}">{lab}</text>')
    s.append(f'<line class="guide-l" x1="{J[0]+a}" y1="{J[1]}" x2="{J[0]+a}" y2="{H-40}"/><line class="guide-l" x1="{J[0]-a}" y1="{J[1]}" x2="{J[0]-a}" y2="{H-40}"/>')
    s.append(f'<text class="lbl sm" x="{J[0]}" y="{H-60}" text-anchor="middle">to the Earth, far away ↓</text>')
    s.append(f'<path class="dim" d="M{J[0]},{J[1]} H{J[0]+a}"/><text class="lbl sm" x="{J[0]+a/2}" y="{J[1]-8}" text-anchor="middle">a</text>')
    s.append(arc(J[0], J[1], a + 18, 200, 240, 'arrow', 'marker-end="url(#wjh)"'))
    # right: the view from the Earth
    X0, Y0 = 560, 120
    s.append('<text class="lbl" x="560" y="24" text-anchor="middle">From the Earth: edge-on</text>')
    s.append(f'<rect x="400" y="60" width="320" height="120" rx="8" style="fill:#1b2230"/>')
    s.append(f'<line x1="410" y1="{Y0}" x2="710" y2="{Y0}" style="stroke:#55606f;stroke-width:1;stroke-dasharray:3 4"/>')
    s.append(f'<circle cx="{X0}" cy="{Y0}" r="13" style="{JUP}"/>')
    for dx in (-120, -60, 60, 120):
        s.append(f'<circle cx="{X0+dx}" cy="{Y0}" r="3.5" class="moon" style="opacity:{1 if abs(dx)==120 else .45}"/>')
    s.append(f'<path class="dim" d="M{X0},{Y0+30} H{X0+120} M{X0},{Y0+24} v12 M{X0+120},{Y0+24} v12" style="stroke:#c9d3df"/>')
    s.append(f'<text class="lbl sm" x="{X0+60}" y="{Y0+50}" text-anchor="middle" style="fill:#c9d3df">θ: the greatest angle</text>')
    # the swing in time
    s.append('<text class="lbl sm" x="400" y="220">its distance from Jupiter, east (+) and west (−), against time:</text>')
    gx, gy, gw, gh = 410, 300, 300, 50
    s.append(f'<line class="dim" x1="{gx}" y1="{gy}" x2="{gx+gw}" y2="{gy}"/><line class="dim" x1="{gx}" y1="{gy-gh-8}" x2="{gx}" y2="{gy+gh+8}"/>')
    pts = ' L'.join(f'{f(gx + gw*i/120)},{f(gy - gh*math.sin(2*math.pi*1.6*i/120))}' for i in range(121))
    s.append(f'<path d="M{pts}" style="fill:none;stroke:{ORANGE};stroke-width:2"/>')
    p1 = gx + gw * 0.25 / 1.6; p2 = gx + gw * 1.25 / 1.6
    s.append(f'<path class="dim" d="M{f(p1)},{gy-gh-10} V{gy-gh-4} M{f(p2)},{gy-gh-10} V{gy-gh-4} M{f(p1)},{gy-gh-7} H{f(p2)}"/>')
    s.append(f'<text class="lbl sm" x="{f((p1+p2)/2)}" y="{gy-gh-14}" text-anchor="middle">one period T</text>')
    s.append(f'<text class="lbl sm" x="{gx+gw+6}" y="{gy+4}">time</text>')
    s.append(f'<text class="lbl sm" x="{W-10}" y="{H-8}" text-anchor="end">not to scale · Jupiter really looks tiny next to the moons’ swings</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('wp_laps', laps), ('wp_band', band), ('wp_loop', loop), ('wp_elong', elong), ('wp_phases', phases),
                 ('wp_kmars', kmars), ('wp_ktri', ktri), ('wp_offcenter', offcenter), ('wp_jmoon', jmoon)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('planet figures written')
