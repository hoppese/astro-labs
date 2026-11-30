"""Figure for the Canopus section of guide/eratosthenes.html: parallel starlight from a far southern star reaching two places on a round
Earth, one farther north (where the star only skims the southern horizon) and one farther south (where it stands higher). The difference
of the two altitudes is the angle between the places at the Earth's centre. Made-up angles, exaggerated; no lab values."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))

def skim():
    W, H = 760, 420
    cx, cy, R = 250, 210, 150
    dec = math.radians(-35)                     # direction to the star, from the equator plane (made up)
    phN, phS = math.radians(55), math.radians(15)     # made-up latitudes, exaggerated apart
    u = (math.cos(dec), -math.sin(dec))         # screen direction toward the star (right and down)
    P = lambda r, a: (cx + r * math.cos(a), cy - r * math.sin(a))
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="cn1t cn1d"><title id="cn1t">A southern star seen from two places</title>'
         '<desc id="cn1d">A cut through the Earth, north up. Light from a very distant star far to the south arrives in parallel rays. At the northern place the star only grazes the southern horizon; at the southern place it stands some way above it. Because the rays are parallel, the difference between the two altitudes equals the angle between the two places at the centre of the Earth, which is their difference in latitude.</desc>'
         '<defs><marker id="cnh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:#7d8fb3"/></marker></defs>']
    # starlight: parallel rays coming from the lower right, travelling up-left
    for k in range(-4, 6):
        off = k * 34
        nx, ny = -u[1], u[0]
        x0, y0 = cx + nx * off + u[0] * 520, cy + ny * off + u[1] * 520
        # stop the ray at the Earth, if it hits
        b = (x0 - cx) * u[0] + (y0 - cy) * u[1]; c = (x0 - cx) ** 2 + (y0 - cy) ** 2 - R * R; disc = b * b - c
        t = b - math.sqrt(disc) if disc > 0 else 600
        x1, y1 = x0 - u[0] * t, y0 - u[1] * t
        if x0 > W: tt = (x0 - W + 10) / u[0]; x0, y0 = x0 - u[0] * tt, y0 - u[1] * tt
        if y0 > H: tt = (y0 - H + 10) / u[1]; x0, y0 = x0 - u[0] * tt, y0 - u[1] * tt
        s.append(f'<line x1="{f(x0)}" y1="{f(y0)}" x2="{f(x1)}" y2="{f(y1)}" style="stroke:#7d8fb3;stroke-width:1.1;opacity:.6" marker-end="url(#cnh)"/>')
    s.append(f'<text class="lbl sm" x="{W - 14}" y="{H - 30}" text-anchor="end">light from a far-off southern star:</text><text class="lbl sm" x="{W - 14}" y="{H - 13}" text-anchor="end">parallel rays</text>')
    s.append(f'<circle class="earth" cx="{cx}" cy="{cy}" r="{R}"/>')
    s.append(f'<line x1="{cx - R}" y1="{cy}" x2="{cx + R}" y2="{cy}" style="stroke:#fff;stroke-width:1;stroke-dasharray:4 4;opacity:.7"/>')
    s.append(f'<text class="lbl sm" x="{cx - R + 8}" y="{cy - 6}" style="fill:#fff">equator</text>')
    for a in (phN, phS):
        x, y = P(R, a)
        s.append(f'<line x1="{cx}" y1="{cy}" x2="{f(x)}" y2="{f(y)}" style="stroke:#fff;stroke-width:1.3;stroke-dasharray:5 4"/>')
    r1 = 44
    x1, y1 = P(r1, phS); x2, y2 = P(r1, phN)
    s.append(f'<path d="M{f(x1)},{f(y1)} A{r1},{r1} 0 0,0 {f(x2)},{f(y2)}" style="fill:none;stroke:#fde5cf;stroke-width:2"/>')
    xm, ym = P(r1 + 14, (phN + phS) / 2)
    s.append(f'<text class="lbl" x="{f(xm)}" y="{f(ym + 5)}" style="fill:#fde5cf">θ</text>')
    for a, name, alt in ((phN, 'the northern place', True), (phS, 'the southern place', False)):
        x, y = P(R, a)
        hz = (math.sin(a), math.cos(a))          # toward the south along the horizon (screen)
        s.append(f'<line x1="{f(x - hz[0] * 60)}" y1="{f(y - hz[1] * 60)}" x2="{f(x + hz[0] * 120)}" y2="{f(y + hz[1] * 120)}" style="stroke:var(--f-ink);stroke-width:1.6"/>')
        s.append(f'<line x1="{f(x)}" y1="{f(y)}" x2="{f(x + u[0] * 130)}" y2="{f(y + u[1] * 130)}" style="stroke:#d9a400;stroke-width:2.4"/>')
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="4.5" class="dotc2"/>')
        s.append(f'<text class="lbl" x="{f(x - 14)}" y="{f(y - 10)}" text-anchor="end" style="paint-order:stroke;stroke:var(--paper, #fffdf8);stroke-width:5px;stroke-linejoin:round;">{name}</text>')
        if alt:
            s.append(f'<text class="lbl sm" x="{f(x + 26)}" y="{f(y + 30)}" style="paint-order:stroke;stroke:var(--paper, #fffdf8);stroke-width:5px;stroke-linejoin:round;fill:#d2691e">the star only skims the horizon</text>')
            continue
        ah, au = math.atan2(-hz[1], hz[0]), math.atan2(-u[1], u[0])
        rr = 74
        s.append(f'<path d="M{f(x + rr * math.cos(ah))},{f(y - rr * math.sin(ah))} A{rr},{rr} 0 0,{0 if au > ah else 1} {f(x + rr * math.cos(au))},{f(y - rr * math.sin(au))}" style="fill:none;stroke:#d2691e;stroke-width:2.4"/>')
        s.append(f'<text class="lbl sm" x="{f(x + (rr + 8) * math.cos((ah + au) / 2))}" y="{f(y - (rr + 8) * math.sin((ah + au) / 2) + 4)}" style="paint-order:stroke;stroke:var(--paper, #fffdf8);stroke-width:5px;stroke-linejoin:round;fill:#d2691e">the star\'s altitude</text>')
    s.append(f'<text class="lbl sm" x="{cx + R + 40}" y="40">black lines: each place\'s horizon</text><text class="lbl sm" x="{cx + R + 40}" y="57">gold lines: toward the star</text>')
    s.append(f'<text class="lbl sm" x="14" y="{H - 8}">cut through the Earth, north up · made-up angles, exaggerated · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

open(os.path.join(HERE, 'cn_skim.svg.html'), 'w').write(skim())
print('canopus figure written')
