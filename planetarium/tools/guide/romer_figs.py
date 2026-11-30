"""Figures for guide/romer.html (Rømer's timings of Io, with Bradley's aberration as a section).
ro_orbits: the Earth near Jupiter and far from it: the light from Io's eclipse has farther to go.
ro_shadow: Io going into Jupiter's shadow, and why the planet hides it near opposition.
ro_rain: rain falling on a moving telescope (the idea of aberration): the tube must tilt.
ro_compare: parallax and aberration shift a star in directions a quarter of a year apart.
None is to scale and none shows a measured time, angle or speed: the diagrams must not hand over an answer."""
import math, os
from transit_figs import f, svg, NORTH, SOUTH, SKY
HERE = os.path.dirname(os.path.abspath(__file__))
JUP = '#d9a86c'

def orbits():
    W, H = 760, 330
    cx, cy, rE = 200, 175, 80
    J = (650, 175)
    A = (cx + rE, cy)
    tb = math.radians(115); B = (cx + rE * math.cos(tb), cy - rE * math.sin(tb))
    s = svg(W, H, 'ro1', 'Near Jupiter and farther from it',
            'Seen from above the North Pole. The Sun, the Earth’s orbit, and Jupiter far to the right with its moon Io. '
            'The Earth is drawn at two places: on the side of its orbit nearest Jupiter, and months later, a quarter of the way round and more. The light from Io’s eclipse reaches the near Earth first; '
            'to reach the later Earth it must come farther, so that Earth sees the eclipse later. The extra way is marked in orange.')
    s.append(f'<circle class="orbitc" cx="{cx}" cy="{cy}" r="{rE}"/><circle class="sun" cx="{cx}" cy="{cy}" r="16"/><text class="lbl sm" x="{cx}" y="{cy + 34}" text-anchor="middle">Sun</text>')
    s.append(f'<path class="orbitc" d="M{J[0] + 40},{J[1] - 160} Q{J[0] - 20},{J[1]} {J[0] + 40},{J[1] + 150}"/>')
    s.append(f'<text class="lbl sm" x="{J[0] + 46}" y="{J[1] - 140}">Jupiter’s orbit</text>')
    s.append(f'<circle cx="{J[0]}" cy="{J[1]}" r="16" style="fill:{JUP}"/><circle cx="{J[0] + 34}" cy="{J[1]}" r="4" style="fill:var(--f-ink)"/>')
    s.append(f'<text class="lbl sm" x="{J[0]}" y="{J[1] + 34}" text-anchor="middle">Jupiter</text><text class="lbl sm" x="{J[0] + 40}" y="{J[1] - 8}">Io</text>')
    dA = J[0] - A[0]; L = math.hypot(J[0] - B[0], J[1] - B[1]); ux, uy = (B[0] - J[0]) / L, (B[1] - J[1]) / L
    K = (J[0] + ux * dA, J[1] + uy * dA)
    s.append(f'<line class="sight" x1="{J[0] - 18}" y1="{J[1]}" x2="{A[0] + 10}" y2="{A[1]}" style="stroke-dasharray:6 4"/>')
    s.append(f'<line class="sight" x1="{f(J[0] + ux * 18)}" y1="{f(J[1] + uy * 18)}" x2="{f(K[0])}" y2="{f(K[1])}" style="stroke-dasharray:6 4"/>')
    s.append(f'<line class="extra" x1="{f(K[0])}" y1="{f(K[1])}" x2="{f(B[0])}" y2="{f(B[1])}"/>')
    s.append(f'<text class="lbl sm" x="{f((K[0] + B[0]) / 2 + 6)}" y="{f((K[1] + B[1]) / 2 - 12)}" text-anchor="middle">the extra way</text>')
    s.append(f'<circle class="earth" cx="{f(A[0])}" cy="{A[1]}" r="9"/><text class="lbl sm" x="{A[0] + 14}" y="{A[1] + 22}">Earth nearest Jupiter</text>')
    s.append(f'<circle class="earth" cx="{f(B[0])}" cy="{f(B[1])}" r="9"/><text class="lbl sm" x="{f(B[0] - 14)}" y="{f(B[1] - 10)}" text-anchor="end">Earth months later</text>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">seen from above · not to scale: Jupiter is really five times as far from the Sun as the Earth</text>')
    s.append('</svg>')
    return '\n'.join(s)

def shadow():
    W, H = 760, 300
    jx, jy, jr = 330, 150, 46
    s = svg(W, H, 'ro2', 'Io and Jupiter’s shadow',
            'Seen from above. Sunlight comes from the left, and Jupiter casts a long shadow to the right. Io goes round Jupiter (counterclockwise, as seen from the north) and passes through the shadow; '
            'where it enters, it fades and disappears. Two lines of sight from the Earth: one from well off to the side, which sees the shadow beside the planet, and one from almost straight behind the Sun, at opposition, which sees the shadow hidden behind Jupiter itself.')
    for i in range(5):
        y = 60 + i * 45
        s.append(f'<line class="ix-sunray" x1="20" y1="{y}" x2="{jx - 60}" y2="{y}" style="stroke:var(--f-sun-line);stroke-width:1;opacity:.7"/>')
    s.append(f'<text class="lbl sm" x="20" y="40">sunlight</text>')
    s.append(f'<rect x="{jx}" y="{jy - jr}" width="{W - jx - 20}" height="{2 * jr}" class="umb"/>')
    s.append(f'<text class="lbl sm" x="{W - 30}" y="{jy + 4}" text-anchor="end" style="fill:var(--f-umb-text)">Jupiter’s shadow</text>')
    s.append(f'<circle class="orbitc" cx="{jx}" cy="{jy}" r="96"/>')
    s.append(f'<circle cx="{jx}" cy="{jy}" r="{jr}" style="fill:{JUP}"/><text class="lbl sm" x="{jx}" y="{jy + 4}" text-anchor="middle" style="fill:#3a2a12">Jupiter</text>')
    a = math.asin(jr / 96)
    ix, iy = jx + 96 * math.cos(a), jy + 96 * math.sin(a)
    s.append(f'<circle cx="{f(ix)}" cy="{f(iy)}" r="6" style="fill:#d9d4c8;stroke:#8e8778"/><text class="lbl sm" x="{f(ix + 10)}" y="{f(iy + 22)}">Io goes in: it fades and is gone</text>')
    s.append(f'<path class="arrow" marker-end="url(#tvh)" d="M{f(jx + 96 * math.cos(1.25))},{f(jy + 96 * math.sin(1.25))} A96,96 0 0,0 {f(jx + 96 * math.cos(0.75))},{f(jy + 96 * math.sin(0.75))}"/>')
    # lines of sight from the Earth (drawn coming from the left)
    s.append(f'<line class="sight" x1="40" y1="{H - 30}" x2="{f(ix - 4)}" y2="{f(iy + 1)}" style="stroke-dasharray:6 4"/>')
    s.append(f'<text class="lbl sm" x="40" y="{H - 38}">from the Earth, well before opposition: the shadow is seen beside Jupiter</text>')
    s.append(f'<line class="dim" x1="20" y1="{jy - 20}" x2="{jx - jr - 4}" y2="{jy - 20}" style="stroke-dasharray:2 4"/>')
    s.append(f'<text class="lbl sm" x="20" y="{jy - 28}">at opposition: looking along the shadow, behind the planet</text>')
    s.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 8}" text-anchor="end">from above · angles hugely exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def rain():
    W, H = 760, 300
    s = svg(W, H, 'ro3', 'Rain on a moving telescope',
            'Left: a telescope standing still in vertical rain; a drop that enters the top falls straight down the middle of the tube. '
            'Right: the telescope moving to the right. A drop that enters the top falls straight down, but meanwhile the tube moves on, so to catch the drop at the bottom the tube must lean forward by an angle alpha. '
            'The drop falls the tube’s height at the speed of the rain while the tube moves sideways at its own speed, so tan alpha is the tube’s speed over the rain’s speed.')
    def drops(x0, x1):
        o = ''
        for i in range(14):
            x = x0 + (i * 37) % (x1 - x0); y = 20 + (i * 53) % 200
            o += f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y + 12}" style="stroke:{SOUTH};stroke-width:1.5"/>'
        return o
    s.append(drops(30, 250))
    s.append(f'<rect x="125" y="80" width="30" height="150" rx="3" style="fill:none;stroke:var(--f-ink);stroke-width:2"/>')
    s.append(f'<line x1="140" y1="70" x2="140" y2="232" style="stroke:{NORTH};stroke-width:2;stroke-dasharray:5 4"/>')
    s.append(f'<text class="lbl sm" x="140" y="262" text-anchor="middle">standing still: upright</text>')
    s.append(drops(330, 740))
    # the moving tube: top at (x0, 80), bottom at (x0 + L sin a, 230)
    a = math.radians(24); L = 150 / math.cos(a)
    bx, by = 560, 230
    tx, ty = bx + 150 * math.tan(a), 80
    s.append(f'<g transform="rotate({f(math.degrees(a))} {bx} {by})"><rect x="{bx - 15}" y="{f(by - L)}" width="30" height="{f(L)}" rx="3" style="fill:none;stroke:var(--f-ink);stroke-width:2"/></g>')
    s.append(f'<line x1="{bx}" y1="{ty - 10}" x2="{bx}" y2="{by}" style="stroke:{NORTH};stroke-width:2;stroke-dasharray:5 4"/>')
    s.append(f'<line class="dim" x1="{bx}" y1="{ty}" x2="{f(tx)}" y2="{ty}" style="stroke-dasharray:2 3"/>')
    s.append(f'<text class="lbl sm" x="{f(tx + 6)}" y="{ty - 18}" text-anchor="middle">how far the tube moves</text><text class="lbl sm" x="{f(tx + 6)}" y="{ty - 4}" text-anchor="middle">while the drop falls</text>')
    s.append(f'<g transform="translate({f(-150 * math.tan(a))},0) rotate({f(math.degrees(a))} {bx} {by})" style="opacity:.45"><rect x="{bx - 15}" y="{f(by - L)}" width="30" height="{f(L)}" rx="3" style="fill:none;stroke:var(--f-ink);stroke-width:1.5;stroke-dasharray:4 3"/></g>')
    s.append(f'<text class="lbl sm" x="{f(bx - 150 * math.tan(a) - 24)}" y="{by - 40}" text-anchor="end">where the tube was</text><text class="lbl sm" x="{f(bx - 150 * math.tan(a) - 24)}" y="{by - 24}" text-anchor="end">when the drop went in</text>')
    s.append(f'<path class="arrow" marker-end="url(#tvh)" d="M{bx + 70},{by - 20} h70"/><text class="lbl sm" x="{bx + 70}" y="{by}">the telescope’s motion</text>')
    r = 60
    s.append(f'<path class="dim strong" d="M{bx},{by - r} A{r},{r} 0 0,1 {f(bx + r * math.sin(a))},{f(by - r * math.cos(a))}"/>')
    s.append(f'<text class="lbl" x="{f(bx + 16)}" y="{by - r - 8}" text-anchor="middle">α</text>')
    s.append(f'<text class="lbl sm" x="{bx - 40}" y="262" text-anchor="middle">moving: it must lean forward</text>')
    s.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 8}" text-anchor="end">the tilt hugely exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def compare():
    W, H = 760, 330
    cx, cy, R = 250, 165, 110
    s = svg(W, H, 'ro4', 'Parallax and aberration push a star different ways',
            'Seen from above, looking down on a star far above the plane of the Earth’s orbit. The Earth is drawn at four places round the Sun. '
            'At each, a grey arrow shows the parallax shift, which points straight away from the Earth’s side of the Sun (opposite to the Earth’s position), and an orange arrow shows the aberration shift, which points the way the Earth is moving. '
            'The two arrows are always at right angles: aberration reaches its greatest shift in each direction a quarter of a year before or after parallax does.')
    s.append('<defs><marker id="ro4o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="aheado"/></marker>'
             '<marker id="ro4g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--f-muted)"/></marker></defs>')
    s.append(f'<circle class="orbitc" cx="{cx}" cy="{cy}" r="{R}"/><circle class="sun" cx="{cx}" cy="{cy}" r="16"/><text class="lbl sm" x="{cx}" y="{cy + 34}" text-anchor="middle">Sun</text>')
    for k in range(4):
        t = math.radians(90 * k + 20)
        ex, ey = cx + R * math.cos(t), cy - R * math.sin(t)
        vx, vy = -math.sin(t), -math.cos(t)          # counterclockwise motion, screen coordinates
        px, py = -math.cos(t), math.sin(t)           # parallax: the opposite way to the Earth's position
        s.append(f'<line x1="{f(ex + 10 * vx)}" y1="{f(ey + 10 * vy)}" x2="{f(ex + 52 * vx)}" y2="{f(ey + 52 * vy)}" marker-end="url(#ro4o)" class="arrow" style="stroke:#d2691e;stroke-width:2.4"/>')
        s.append(f'<line x1="{f(ex + 10 * px)}" y1="{f(ey + 10 * py)}" x2="{f(ex + 42 * px)}" y2="{f(ey + 42 * py)}" marker-end="url(#ro4g)" class="arrow" style="stroke:var(--f-muted);stroke-width:2"/>')
        s.append(f'<circle class="earth" cx="{f(ex)}" cy="{f(ey)}" r="8"/>')
    lx = 470
    s.append(f'<line x1="{lx}" y1="120" x2="{lx + 40}" y2="120" class="arrow" style="stroke:#d2691e;stroke-width:2.4" marker-end="url(#ro4o)"/><text class="lbl sm" x="{lx + 50}" y="124">aberration: the way the Earth moves</text>')
    s.append(f'<line x1="{lx}" y1="160" x2="{lx + 30}" y2="160" class="arrow" style="stroke:var(--f-muted);stroke-width:2" marker-end="url(#ro4g)"/><text class="lbl sm" x="{lx + 50}" y="164">parallax: away from where the Earth is</text>')
    s.append(f'<text class="lbl sm" x="{lx}" y="210">Each traces a yearly ellipse, but they are</text><text class="lbl sm" x="{lx}" y="230">a quarter of a year out of step.</text>')
    s.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 8}" text-anchor="end">from above · arrows show directions only, not sizes</text>')
    s.append('</svg>')
    return '\n'.join(s)

if __name__ == '__main__':
    for name, fn in (('ro_orbits', orbits), ('ro_shadow', shadow), ('ro_rain', rain), ('ro_compare', compare)):
        open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
    print('Rømer figures written')
