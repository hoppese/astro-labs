"""Figures for guide/mars-parallax.html (Cassini in Paris, Richer in Cayenne, 1672).
mp_two: two observers far apart on the Earth see Mars against different background stars; an inset shows the two Marses in the sky.
mp_square: the square-on baseline (shared drawing with the transit guide).
mp_map: Kepler's laws give the solar system's shape in au; one distance in km gives its size.
None is to scale and none shows the measured angle or a distance in km: the diagrams must not hand over an answer."""
import math, os
from transit_figs import f, svg, square, NORTH, SOUTH, SKY
HERE = os.path.dirname(os.path.abspath(__file__))
MARS = '#d0663a'

def two():
    W, H = 760, 330
    ex, ey, er = 90, 170, 54
    mx, my = 360, 170
    bx = 600                                    # where the lines reach the far stars
    aP, aC = math.radians(49), math.radians(5)
    P = (ex + er * math.cos(aP), ey - er * math.sin(aP)); C = (ex + er * math.cos(aC), ey - er * math.sin(aC))
    s = svg(W, H, 'mp1', 'Mars from Paris and from Cayenne',
            'A side view, north up. The Earth on the left, with Paris far north and Cayenne near the equator. Mars in the middle, and far stars to the right. '
            'The line of sight from Paris through Mars reaches the stars lower than the line from Cayenne. An inset shows the sky: Mars as seen from Paris, and a dashed circle for Mars as seen from Cayenne, a little higher among the same stars.')
    s.append(f'<circle class="earth" cx="{ex}" cy="{ey}" r="{er}"/><text class="lbl sm" x="{ex}" y="{ey + er + 22}" text-anchor="middle">Earth</text>')
    hits = []
    for (ox, oy), col, lab, dy in ((P, NORTH, 'Paris', -10), (C, SOUTH, 'Cayenne', 20)):
        ty = oy + (my - oy) * (bx - ox) / (mx - ox)
        hits.append(ty)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{bx}" y2="{f(ty)}" style="stroke:{col};stroke-width:1.5"/>')
        s.append(f'<circle cx="{f(ox)}" cy="{f(oy)}" r="5" style="fill:{col};stroke:#fff;stroke-width:1"/><text class="lbl sm" x="{f(ox + (0 if dy < 0 else 10))}" y="{f(oy + dy)}" text-anchor="{"middle" if dy < 0 else "start"}">{lab}</text>')
    for i in range(8):
        y = 36 + i * 36
        s.append(f'<circle cx="{bx + 6 + (i % 2) * 10}" cy="{y}" r="2.6" style="fill:var(--f-ink)"/>')
    s.append(f'<text class="lbl sm" x="{bx + 10}" y="{H - 8}" text-anchor="middle">far stars</text>')
    s.append(f'<circle cx="{mx}" cy="{my}" r="9" style="fill:{MARS}"/><text class="lbl" x="{mx}" y="{my - 16}" text-anchor="middle">Mars</text>')
    # inset: the sky
    x0, y0, w, h = 640, 60, 112, 200
    s.append(f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="8" style="fill:{SKY}"/>')
    for (dx, dy) in ((18, 22), (90, 40), (30, 150), (84, 178), (60, 96), (14, 112)):
        s.append(f'<circle cx="{x0 + dx}" cy="{y0 + dy}" r="1.8" style="fill:#c9d3e0"/>')
    cx_, cyP, cyC = x0 + w / 2, y0 + 118, y0 + 82
    s.append(f'<circle cx="{f(cx_)}" cy="{f(cyP)}" r="13" style="fill:{MARS}"/>')
    s.append(f'<circle cx="{f(cx_)}" cy="{f(cyC)}" r="13" style="fill:none;stroke:#c9d3e0;stroke-width:1.3;stroke-dasharray:4 3"/>')
    s.append(f'<text class="lbl sm" x="{f(cx_)}" y="{y0 + h - 22}" text-anchor="middle" style="fill:#c9d3e0">solid: from Paris</text>')
    s.append(f'<text class="lbl sm" x="{f(cx_)}" y="{y0 + h - 6}" text-anchor="middle" style="fill:#c9d3e0">dashed: Cayenne</text>')
    s.append(f'<text class="lbl sm" x="{f(cx_)}" y="{y0 - 8}" text-anchor="middle">the sky, north up</text>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">side view, north up · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def mapfig():
    W, H = 760, 320
    cx, cy = 240, 150
    rE, rM = 80, 118
    th = math.radians(10)
    E = (cx + rE * math.cos(th), cy - rE * math.sin(th)); M = (cx + rM * math.cos(th), cy - rM * math.sin(th))
    s = svg(W, H, 'mp3', 'A map of the solar system without a scale bar',
            'Seen from above: the Sun, the Earth’s orbit and Mars’s orbit, with the Earth and Mars lined up at opposition. '
            'Kepler’s laws give every distance on this map in astronomical units, as fractions and multiples of the Earth’s distance from the Sun, but not in kilometres. '
            'Measuring one distance in kilometres, Earth to Mars, sets the scale of the whole map.')
    s.append(f'<circle class="orbitc" cx="{cx}" cy="{cy}" r="{rE}"/><circle class="orbitc" cx="{cx - 12}" cy="{cy + 4}" r="{rM + 10}"/>')
    s.append(f'<circle class="sun" cx="{cx}" cy="{cy}" r="16"/><text class="lbl sm" x="{cx}" y="{cy + 34}" text-anchor="middle">Sun</text>')
    s.append(f'<line class="dim" x1="{cx}" y1="{cy}" x2="{f(E[0])}" y2="{f(E[1])}" style="stroke-dasharray:3 4"/>')
    s.append(f'<text class="lbl sm" x="{f((cx + E[0]) / 2)}" y="{f((cy + E[1]) / 2 + 18)}" text-anchor="middle">1 au</text>')
    s.append(f'<line x1="{f(E[0])}" y1="{f(E[1])}" x2="{f(M[0])}" y2="{f(M[1])}" style="stroke:{MARS};stroke-width:3"/>')
    s.append(f'<circle class="earth" cx="{f(E[0])}" cy="{f(E[1])}" r="8"/><circle cx="{f(M[0])}" cy="{f(M[1])}" r="7" style="fill:{MARS}"/>')
    s.append(f'<text class="lbl sm" x="{f(E[0] - 4)}" y="{f(E[1] + 24)}" text-anchor="middle">Earth</text><text class="lbl sm" x="{f(M[0] + 12)}" y="{f(M[1] + 4)}">Mars</text>')
    tx = 470
    s.append(f'<text class="lbl" x="{tx}" y="70">Earth to Mars:</text>')
    s.append(f'<text class="lbl sm" x="{tx}" y="96">in au: from Kepler’s laws (the lab gives it)</text>')
    s.append(f'<text class="lbl sm" x="{tx}" y="120">in km: from the parallax (you measure it)</text>')
    s.append(f'<text class="lbl" x="{tx}" y="170">so one au in km is</text>')
    s.append(f'<text class="lbl sm" x="{tx}" y="196">the same distance in km,</text><text class="lbl sm" x="{tx}" y="218">divided by the same distance in au</text>')
    s.append(f'<path class="arrow" marker-end="url(#tvh)" d="M{tx - 10},84 C{tx - 60},84 {f(M[0] + 40)},{f(M[1] - 40)} {f((E[0] + M[0]) / 2 + 8)},{f((E[1] + M[1]) / 2 - 8)}"/>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">seen from above the North Pole · not to scale · orbits simplified</text>')
    s.append('</svg>')
    return '\n'.join(s)

if __name__ == '__main__':
    for name, fn in (('mp_two', two), ('mp_square', lambda: square('mp2', 'Mars', ('Cayenne', 'Paris'))), ('mp_map', mapfig)):
        open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
    print('Mars parallax figures written')
