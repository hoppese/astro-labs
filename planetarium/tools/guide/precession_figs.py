"""Figures for guide/precession-pole.html: the Earth's axis sweeping round a cone like a spinning top's (from the side), and the
equinox point sliding west along the ecliptic, so a star's ecliptic longitude grows. Angles are not to scale and carry no lab values."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))

ARROW = ('<defs><marker id="pch" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
         '<path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker>'
         '<marker id="pcho" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
         '<path d="M0,0 L10,5 L0,10 z" class="aheado"/></marker></defs>')

def cone():
    """The Earth with its axis tilted from the line square to its orbit. The axis keeps its tilt but slowly swings round that line,
    tracing a cone; its north end draws a circle on the sky round the ecliptic pole. Ghost axes show where it points at other times."""
    W, H = 760, 380
    ex, ey, re = 300, 250, 62
    tilt = math.radians(26)
    L = 200
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="pc1t pc1d"><title id="pc1t">The axis sweeps round a cone</title>'
         '<desc id="pc1d">The Earth with its axis tilted from the line square to its orbit, the direction of the ecliptic pole. Over thousands of years the axis keeps the same tilt but swings slowly round that line, like the axis of a spinning top, so its north end traces a circle on the sky round the ecliptic pole. Whichever bright star lies near the axis\'s current place on that circle is the pole star of the time.</desc>' + ARROW]
    s.append(f'<line class="horizon" x1="40" y1="{ey}" x2="{W - 200}" y2="{ey}" style="stroke:var(--f-muted);stroke-width:1;stroke-dasharray:6 4"/>')
    s.append(f'<text class="lbl sm" x="{ex + re + 14}" y="{ey + 18}">the plane of the Earth\'s orbit (the ecliptic)</text>')
    # the cone: an ellipse (the circle seen at a slant) at the top
    top = ey - L * math.cos(tilt); rx = L * math.sin(tilt); ry = rx * 0.28
    s.append(f'<ellipse cx="{ex}" cy="{f(top)}" rx="{f(rx)}" ry="{f(ry)}" style="fill:none;stroke:#d2691e;stroke-width:2;stroke-dasharray:5 4"/>')
    s.append(f'<line class="guide-l" x1="{ex}" y1="{ey + 90}" x2="{ex}" y2="{f(top - 40)}"/>')
    s.append(f'<text class="lbl sm" x="{ex + 6}" y="{f(top - 44)}">to the ecliptic pole (square to the orbit)</text>')
    for k, ph in enumerate((200, 250, 330)):
        p = math.radians(ph); tx, ty = ex + rx * math.cos(p), top + ry * math.sin(p)
        s.append(f'<line x1="{ex}" y1="{ey}" x2="{f(tx)}" y2="{f(ty)}" style="stroke:var(--f-muted);stroke-width:1.2;stroke-dasharray:3 4;opacity:.8"/>')
    s.append(f'<circle class="earth" cx="{ex}" cy="{ey}" r="{re}"/>')
    ax, ay = math.sin(tilt), -math.cos(tilt)
    s.append(f'<line x1="{f(ex - (re + 40) * ax)}" y1="{f(ey - (re + 40) * ay)}" x2="{f(ex + rx)}" y2="{f(top)}" style="stroke:var(--f-ink);stroke-width:2.6"/>')
    s.append(f'<text class="lbl" x="{f(ex + rx + 8)}" y="{f(top - 4)}">the axis now</text><text class="lbl sm" x="{f(ex + rx + 8)}" y="{f(top + 13)}">points near today\'s pole star</text>')
    r = 70
    s.append(f'<path class="extra" style="stroke-width:2" d="M{ex},{ey - r} A{r},{r} 0 0,1 {f(ex + r * ax)},{f(ey + r * ay)}"/>')
    s.append(f'<text class="lbl" x="{ex + 4}" y="{ey - r - 6}" style="fill:#d2691e">tilt</text>')
    s.append(f'<path class="arrow" d="M{f(ex - rx * 0.6)},{f(top + ry * 0.82)} q -30,-6 -42,-26" marker-end="url(#pch)"/>')
    s.append(f'<text class="lbl sm" x="{f(ex - rx - 10)}" y="{f(top + 4)}" text-anchor="end">the axis swings slowly round:</text><text class="lbl sm" x="{f(ex - rx - 10)}" y="{f(top + 20)}" text-anchor="end">once in many thousands of years</text>')
    s.append(f'<path class="arrow" d="M{ex - 30},{ey + re + 18} a 30,9 0 1,0 60,0" marker-end="url(#pch)"/><text class="lbl sm" x="{ex + 40}" y="{ey + re + 34}">the daily spin</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 8}" text-anchor="end">from the side · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def equinox():
    """A strip of sky facing south (east on the left). The ecliptic (yellow) and the celestial equator (blue) cross at the autumn equinox
    point; a star's ecliptic longitude is counted eastward along the ecliptic. The crossing point slides slowly west, so the star's
    distance east of an older crossing point keeps changing. Two crossing points are drawn, earlier and later, at made-up places: the star (west of both) is nearer the later one."""
    W, H = 760, 300
    y0 = 160
    tilt = math.radians(18)                         # the angle between equator and ecliptic, exaggerated
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="pc2t pc2d"><title id="pc2t">The equinox point slides west</title>'
         '<desc id="pc2d">A strip of sky looking south, east on the left and west on the right. The ecliptic, the Sun\'s yearly path, crosses the celestial equator at the autumn equinox point. Ecliptic longitude is counted along the ecliptic, eastward, from the spring equinox, so the autumn equinox point is at 180 degrees. Because the Earth\'s axis precesses, the equator, and with it the crossing point, slides slowly west along the ecliptic. A star that stays put therefore has a different longitude at different times: the gap between the star and the equinox changes.</desc>' + ARROW]
    s.append(f'<line x1="30" y1="{y0}" x2="{W - 30}" y2="{y0}" style="stroke:#d9a400;stroke-width:2.4"/>')
    s.append(f'<text class="lbl sm" x="34" y="{y0 + 22}" style="fill:#b38600">the ecliptic</text>')
    for xc, lab, op in ((330, 'the equinox, earlier', '.45'), (470, 'the equinox, later', '1')):
        dx = 200
        s.append(f'<line x1="{xc - dx}" y1="{f(y0 - dx * math.tan(tilt))}" x2="{xc + dx}" y2="{f(y0 + dx * math.tan(tilt))}" style="stroke:#3f78c4;stroke-width:2.2;opacity:{op}"/>')
        s.append(f'<circle cx="{xc}" cy="{y0}" r="5" style="fill:var(--f-ink);opacity:{op}"/>')
        s.append(f'<text class="lbl sm" x="{xc}" y="{y0 + 40}" text-anchor="middle" style="opacity:{op}">{lab}</text>')
    s.append(f'<text class="lbl sm" x="{130}" y="{f(y0 - 200 * math.tan(tilt) - 26)}" style="fill:#3f78c4">the celestial equator</text>')
    s.append(f'<path class="arrow" d="M345,{y0 - 60} L455,{y0 - 60}" marker-end="url(#pcho)" style="stroke:#d2691e;stroke-width:2"/>')
    s.append(f'<text class="lbl sm" x="400" y="{y0 - 68}" text-anchor="middle" style="fill:#d2691e">slides west, very slowly</text>')
    xs = 600
    s.append(f'<path d="M{xs},{y0 + 18 - 8} l2.4,5.6 6,.6 -4.6,4 1.4,6 -5.2,-3.2 -5.2,3.2 1.4,-6 -4.6,-4 6,-.6 z" style="fill:var(--f-ink)"/>')
    s.append(f'<text class="lbl" x="{xs + 14}" y="{y0 + 26}">a star</text>')
    for xc, yy, op in ((330, 240, '.45'), (470, 268, '1')):
        s.append(f'<path class="dim" style="opacity:{op}" d="M{xc},{yy - 8} V{yy + 8} M{xc},{yy} H{xs} M{xs},{yy - 8} V{yy + 8}"/>')
    s.append(f'<text class="lbl sm" x="{xs + 8}" y="244">gap then</text><text class="lbl sm" x="{xs + 8}" y="272">gap later</text>')
    s.append(f'<text class="lbl sm" x="34" y="24">← east</text><text class="lbl sm" x="{W - 34}" y="24" text-anchor="end">west →</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 6}" text-anchor="end">looking south · the angles and the shift made up and exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('pc_cone', cone), ('pc_equinox', equinox)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('precession figures written')
