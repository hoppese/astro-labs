"""Figures for guide/obliquity.html (seasons and time): the tilted axis at the two solstices; the noon Sun on the meridian through the
year; the Earth's oval orbit (perihelion, aphelion) and the Sun's size; why a day by the Sun is longer than a turn by the stars.
Angles and the oval are exaggerated or left unlabelled on purpose: the diagrams must not hand over what the labs measure."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))

ARROW = ('<defs><marker id="obh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
         '<path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker>'
         '<marker id="obho" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
         '<path d="M0,0 L10,5 L0,10 z" class="aheado"/></marker></defs>')

def solstices():
    """The Earth on opposite sides of the Sun, its axis tilted the same way in space both times. In June the north end leans toward the
    Sun; in December, away from it. The tilt is drawn larger than it really is and is not labelled with a number."""
    W, H = 760, 330
    sx, sy = 380, 165
    tilt = math.radians(32)                       # exaggerated
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="ob1t ob1d"><title id="ob1t">The tilted axis at the two solstices</title>'
         '<desc id="ob1d">The Earth on two opposite sides of its orbit round the Sun. Its axis is tilted, and it points the same way in space all year. At the June solstice the north end of the axis leans toward the Sun; at the December solstice, half a year later, it leans away. The angle between the axis and the line square to the orbit is the tilt of the Earth\'s axis.</desc>' + ARROW]
    s.append(f'<ellipse class="orbitc" cx="{sx}" cy="{sy}" rx="270" ry="58"/>')
    s.append(f'<circle class="sun" cx="{sx}" cy="{sy}" r="34"/><text class="lbl" x="{sx}" y="{sy + 5}" text-anchor="middle">Sun</text>')
    for ex, name, lean in ((110, 'June solstice', 'north end leans toward the Sun'), (650, 'December solstice', 'north end leans away from the Sun')):
        re = 34
        # sunlight toward this Earth
        d = 1 if ex > sx else -1
        s.append(f'<line class="sight" x1="{sx + d * 40}" y1="{sy}" x2="{ex - d * (re + 8)}" y2="{sy}" marker-end="url(#obh)"/>')
        s.append(f'<circle class="earth" cx="{ex}" cy="{sy}" r="{re}"/>')
        # the equator: square to the axis
        ax, ay = math.sin(tilt), -math.cos(tilt)          # axis direction (tilted to the right: toward +x)
        s.append(f'<line x1="{f(ex - re * ay)}" y1="{f(sy + re * ax)}" x2="{f(ex + re * ay)}" y2="{f(sy - re * ax)}" style="stroke:#fff;stroke-width:1.2;stroke-dasharray:4 3"/>')
        L = re + 34
        s.append(f'<line x1="{f(ex - L * ax)}" y1="{f(sy - L * ay)}" x2="{f(ex + L * ax)}" y2="{f(sy + L * ay)}" style="stroke:var(--f-ink);stroke-width:2.4"/>')
        s.append(f'<text class="lbl sm" x="{f(ex + L * ax + 4)}" y="{f(sy + L * ay - 4)}">N</text>')
        # the perpendicular to the orbit and the tilt angle
        s.append(f'<line class="guide-l" x1="{ex}" y1="{sy}" x2="{ex}" y2="{sy - L - 6}"/>')
        r = 50
        s.append(f'<path class="extra" style="stroke-width:2" d="M{ex},{sy - r} A{r},{r} 0 0,1 {f(ex + r * ax)},{f(sy + r * ay)}"/>')
        s.append(f'<text class="lbl" x="{ex + 8}" y="{sy - r - 6}" style="fill:#d2691e">tilt</text>')
        s.append(f'<text class="lbl" x="{ex}" y="{sy + 80}" text-anchor="middle">{name}</text><text class="lbl sm" x="{ex}" y="{sy + 98}" text-anchor="middle">{lean}</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 8}" text-anchor="end">seen from the side of the orbit · the tilt exaggerated · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def noon():
    """The sky looking south at local noon. The celestial equator crosses the meridian at some height; the Sun at noon is that high at
    the equinoxes, higher by the tilt at the June solstice and lower by the tilt at the December solstice. No numbers."""
    W, H = 760, 330
    ox, oy, r = 380, 280, 230
    eq, t = math.radians(50), math.radians(22)
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="ob2t ob2d"><title id="ob2t">The noon Sun through the year</title>'
         '<desc id="ob2d">Looking south at local noon. The Sun always crosses the meridian, but at a different height through the year. At the equinoxes it is on the celestial equator. At the June solstice it is higher than that by the tilt of the Earth\'s axis; at the December solstice it is lower by the same angle.</desc>' + ARROW]
    s.append(f'<rect class="ground" x="40" y="{oy}" width="{W - 80}" height="40"/><line class="horizon" x1="40" y1="{oy}" x2="{W - 40}" y2="{oy}"/>')
    s.append(f'<path d="M{ox - r},{oy} A{r},{r} 0 0,1 {ox + r},{oy}" style="fill:none;stroke:#2e9e4f;stroke-width:2"/>')
    s.append(f'<text class="lbl sm" x="{ox + r - 6}" y="{oy - 40}" text-anchor="end" style="fill:#2e9e4f">the meridian</text>')
    P = lambda a, rr=r: (ox - rr * math.cos(a), oy - rr * math.sin(a))      # the south point is on the left here
    for a, lab, big in ((eq + t, 'June solstice', 16), (eq, 'equinoxes: on the celestial equator', 13), (eq - t, 'December solstice', 16)):
        x, y = P(a)
        s.append(f'<line class="dim" x1="{ox}" y1="{oy}" x2="{f(x)}" y2="{f(y)}" style="opacity:.5"/>')
        s.append(f'<circle class="sun" cx="{f(x)}" cy="{f(y)}" r="{big}"/>')
        s.append(f'<text class="lbl sm" x="{f(x - big - 8)}" y="{f(y + 4)}" text-anchor="end">{lab}</text>')
    for a0, a1, rr in ((eq, eq + t, 150), (eq - t, eq, 150)):
        x0, y0 = P(a0, rr); x1, y1 = P(a1, rr)
        s.append(f'<path class="extra" style="stroke-width:2.4" d="M{f(x0)},{f(y0)} A{rr},{rr} 0 0,0 {f(x1)},{f(y1)}"/>')
        xm, ym = P((a0 + a1) / 2, rr - 26)
        s.append(f'<text class="lbl" x="{f(xm)}" y="{f(ym + 5)}" text-anchor="middle" style="fill:#d2691e">tilt</text>')
    x0, y0 = P(0, 96); x1, y1 = P(eq, 96)
    s.append(f'<path class="dim" d="M{f(x0)},{f(y0)} A96,96 0 0,1 {f(x1)},{f(y1)}"/>')
    xm, ym = P(eq / 2, 106)
    s.append(f'<text class="lbl sm" x="{f(xm)}" y="{f(ym)}" text-anchor="end">height of the equator</text>')
    s.append(f'<circle cx="{ox}" cy="{oy}" r="5" class="dotc2"/><text class="lbl sm onground" x="{ox}" y="{oy + 22}" text-anchor="middle">you</text>')
    s.append(f'<text class="lbl sm onground" x="{ox - r - 6}" y="{oy + 22}">south</text><text class="lbl sm onground" x="{ox + r - 30}" y="{oy + 22}">north</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="16" text-anchor="end">angles exaggerated · no real values</text>')
    s.append('</svg>')
    return '\n'.join(s)

def orbit():
    """The Earth's orbit from above, made far more oval than it is, the Sun at one focus. Nearest the Sun (perihelion) in early January,
    farthest (aphelion) in early July. Insets: the Sun's disc then, the difference exaggerated."""
    W, H = 760, 345
    a, e = 170, 0.5                       # hugely exaggerated
    b = a * math.sqrt(1 - e * e)
    cx, cy = 330, 160
    Fx = cx - a * e                        # the Sun's focus (left), so perihelion is on the left
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="ob3t ob3d"><title id="ob3t">The Earth\'s oval orbit</title>'
         '<desc id="ob3d">The Earth\'s orbit seen from above, drawn far more oval than it really is, with the Sun off-centre at one focus. The Earth is nearest the Sun, at perihelion, in early January, and farthest, at aphelion, in early July. Seen from the Earth the Sun looks a little bigger at perihelion than at aphelion.</desc>' + ARROW]
    s.append(f'<ellipse class="orbitc" cx="{cx}" cy="{cy}" rx="{a}" ry="{f(b)}"/>')
    s.append(f'<circle class="sun" cx="{f(Fx)}" cy="{cy}" r="16"/><text class="lbl sm" x="{f(Fx)}" y="{cy + 34}" text-anchor="middle">Sun</text>')
    px, ax_ = cx - a, cx + a
    s.append(f'<circle class="earth" cx="{f(px)}" cy="{cy}" r="9"/><circle class="earth" cx="{f(ax_)}" cy="{cy}" r="9"/>')
    s.append(f'<line class="sight" x1="{f(px + 10)}" y1="{cy}" x2="{f(Fx - 17)}" y2="{cy}"/><line class="sight" x1="{f(Fx + 17)}" y1="{cy}" x2="{f(ax_ - 10)}" y2="{cy}"/>')
    s.append(f'<text class="lbl" x="{f(px - 14)}" y="{cy - 14}" text-anchor="end">perihelion</text><text class="lbl sm" x="{f(px - 14)}" y="{cy + 4}" text-anchor="end">early January</text><text class="lbl sm" x="{f(px - 14)}" y="{cy + 20}" text-anchor="end">nearest</text>')
    s.append(f'<text class="lbl" x="{f(ax_ - 14)}" y="{cy - 22}" text-anchor="end">aphelion</text><text class="lbl sm" x="{f(ax_ - 14)}" y="{cy - 6}" text-anchor="end">early July · farthest</text>')
    s.append(f'<path class="arrow" d="M{cx + 40},{f(cy - b - 0.5)} L{cx + 10},{f(cy - b - 0.5)}" marker-end="url(#obh)"/>')
    # insets: the Sun as seen at each
    for x0, lab, rr in ((610, 'the Sun in January', 40), (610, 'the Sun in July', 33)):
        y0 = 70 if 'January' in lab else 220
        s.append(f'<rect x="{x0 - 64}" y="{y0 - 54}" width="128" height="122" rx="8" style="fill:var(--sky)"/>')
        s.append(f'<circle class="sun" cx="{x0}" cy="{y0}" r="{rr}"/>')
        s.append(f'<text class="lbl sm" x="{x0}" y="{y0 + 62}" text-anchor="middle" style="fill:#c9d3df">{lab}</text>')
    s.append(f'<text class="lbl sm" x="10" y="{H - 8}">from above · the oval and the size difference hugely exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def extraturn():
    """From above the North Pole: noon today (the arrow on the Earth points at the Sun). A day later the Earth has moved along its orbit
    (exaggerated). After one turn by the stars the arrow points the same way in space again (parallel to before), but not yet at the Sun:
    the Earth must turn a little more for noon."""
    W, H = 760, 360
    sx, sy, R = 170, 330, 300
    a1, a2 = math.radians(40), math.radians(62)           # the Earth's two places, a day apart (hugely exaggerated; it moves counterclockwise)
    P = lambda a: (sx + R * math.cos(a), sy - R * math.sin(a))
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="ob4t ob4d"><title id="ob4t">A turn by the stars and a day by the Sun</title>'
         '<desc id="ob4d">Seen from above the North Pole. Today at noon, a person on the Earth faces the Sun. While the Earth turns once, it also moves along its orbit. After exactly one turn, measured against the far-off stars, the person faces the same direction in space again, but the Sun is no longer straight in front of them: the Earth has to turn a little more to bring the Sun back to the meridian. A day by the Sun is a turn by the stars plus that little bit.</desc>' + ARROW]
    s.append(f'<path class="orbitc" d="M{f(P(math.radians(80))[0])},{f(P(math.radians(80))[1])} A{R},{R} 0 0,1 {f(P(math.radians(20))[0])},{f(P(math.radians(20))[1])}"/>')
    s.append(f'<circle class="sun" cx="{sx}" cy="{sy}" r="26"/><text class="lbl" x="{sx + 34}" y="{sy + 4}">Sun</text>')
    re = 30
    for k, a in enumerate((a1, a2)):
        ex, ey = P(a)
        s.append(f'<circle class="earth" cx="{f(ex)}" cy="{f(ey)}" r="{re}"/>')
        tos = (sx - ex, sy - ey); n = math.hypot(*tos); u = (tos[0] / n, tos[1] / n)
        s.append(f'<line class="sight" x1="{f(ex + u[0] * (re + 4))}" y1="{f(ey + u[1] * (re + 4))}" x2="{f(ex + u[0] * 120)}" y2="{f(ey + u[1] * 120)}" style="opacity:.6"/>')
        # the person's direction: today toward the Sun; tomorrow after one sidereal turn, parallel to today's
        tod = (sx - P(a1)[0], sy - P(a1)[1]); m = math.hypot(*tod); v = (tod[0] / m, tod[1] / m)
        s.append(f'<line x1="{f(ex)}" y1="{f(ey)}" x2="{f(ex + v[0] * (re + 22))}" y2="{f(ey + v[1] * (re + 22))}" style="stroke:var(--f-ink);stroke-width:2.6" marker-end="url(#obh)"/>')
        if k == 1:
            ang_v, ang_u = math.atan2(-v[1], v[0]), math.atan2(-u[1], u[0]); rr = re + 14
            s.append(f'<path class="extra" style="stroke-width:2.4" d="M{f(ex + rr * math.cos(ang_v))},{f(ey - rr * math.sin(ang_v))} A{rr},{rr} 0 0,0 {f(ex + rr * math.cos(ang_u))},{f(ey - rr * math.sin(ang_u))}" marker-end="url(#obho)"/>')
    e1, e2 = P(a1), P(a2)
    s.append(f'<text class="lbl" x="{f(e1[0] + 40)}" y="{f(e1[1] - 20)}">noon today</text><text class="lbl sm" x="{f(e1[0] + 40)}" y="{f(e1[1] - 4)}">the arrow points at the Sun</text>')
    s.append(f'<text class="lbl" x="{f(e2[0] + 40)}" y="{f(e2[1] - 30)}">one turn later, by the stars</text><text class="lbl sm" x="{f(e2[0] + 40)}" y="{f(e2[1] - 14)}">the arrow points the same way in space,</text>'
             f'<text class="lbl sm" x="{f(e2[0] + 40)}" y="{f(e2[1] + 2)}">but not at the Sun yet: the extra bit</text><text class="lbl sm" x="{f(e2[0] + 40)}" y="{f(e2[1] + 18)}" style="fill:#d2691e">(orange) is still to turn</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 8}" text-anchor="end">looking down on the North Pole · the day\'s motion hugely exaggerated · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('ob_solstices', solstices), ('ob_noon', noon), ('ob_orbit', orbit), ('ob_extraturn', extraturn)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('obliquity figures written')
