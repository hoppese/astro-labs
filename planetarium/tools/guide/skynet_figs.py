"""Figures for the two telescope-lab guides, guide/skynet-first-images.html and guide/skynet-moon-size.html:
how a request becomes an image, pixels and the image scale (the same planet on two cameras), big-and-far against
small-and-near, and where to measure a Moon that is not full (cusp to cusp, never across the terminator).
No figure gives a measured value: the pixel counts are made up and nothing is to scale."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))
ORANGE = '#d2691e'
DARK = '#2c333d'          # the night side of the Moon (as guide.js draws it)
SKY = '#0d1424'

def arrow(s, x1, y1, x2, y2):
    s.append(f'<line class="dim" x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2 - 8)}" y2="{f(y2)}"/>'
             f'<path class="ahead" d="M{f(x2)},{f(y2)} l-10,-5 v10 Z"/>')

def flow():
    """From a request to an image: you ask, the scheduler picks a telescope and a clear night, the camera takes the picture,
    the image comes back to your observation page, and you open it in Afterglow."""
    W, H = 760, 150
    boxes = [('You', 'say what you want'), ('Skynet', 'picks a telescope'), ('A clear night', 'the camera takes it'),
             ('Your page', 'the images arrive'), ('Afterglow', 'you measure')]
    bw, gap, y = 128, 30, 34
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk0t sk0d"><title id="sk0t">From a request to an image</title>'
         '<desc id="sk0d">Five steps in a row: you describe what you want; Skynet picks a telescope that can do it; on a clear night the camera takes the image; '
         'the image arrives on your observation page; you open it in Afterglow and measure it. The first and last steps are yours; the middle ones take days.</desc>']
    for i, (a, b) in enumerate(boxes):
        x = 10 + i * (bw + gap)
        mine = i in (0, 4)
        s.append(f'<rect x="{x}" y="{y}" width="{bw}" height="66" rx="9" style="fill:{"color-mix(in srgb, " + ORANGE + " 14%, transparent)" if mine else "none"};'
                 f'stroke:{ORANGE if mine else "var(--f-muted)"};stroke-width:1.4"/>')
        s.append(f'<text class="lbl" x="{x + bw/2}" y="{y + 28}" text-anchor="middle">{a}</text>'
                 f'<text class="lbl sm" x="{x + bw/2}" y="{y + 49}" text-anchor="middle">{b}</text>')
        if i < len(boxes) - 1: arrow(s, x + bw + 3, y + 33, x + bw + gap - 3, y + 33)
    s.append(f'<path class="dim" d="M{10 + bw + gap},{y + 84} H{10 + 4*(bw + gap) - gap} M{10 + bw + gap},{y + 78} v12 M{10 + 4*(bw + gap) - gap},{y + 78} v12"/>'
             f'<text class="lbl sm" x="{(10 + bw + gap + 10 + 4*(bw + gap) - gap)/2}" y="{y + 104}" text-anchor="middle">days, not minutes: weather, the Moon, other observers</text>')
    s.append('</svg>')
    return '\n'.join(s)

def pixels():
    """The same planet on two cameras: a coarse grid (big pixels) and a fine grid (small pixels). The planet covers the same
    angle on the sky in both, but a different number of pixels."""
    W, H = 760, 352
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk1t sk1d"><title id="sk1t">Pixels and the image scale</title>'
         '<desc id="sk1d">Two square patches of sky with the same planet in the middle. On the left the camera’s pixels are big, so the planet is only a few pixels across. '
         'On the right the pixels are smaller, so the same planet is more pixels across. The planet covers the same angle in the sky in both; '
         'only the image scale, the angle each pixel covers, is different.</desc>']
    for k, (x0, n, lab) in enumerate(((60, 8, 'camera A: bigger pixels'), (430, 16, 'camera B: smaller pixels'))):
        size = 240; px = size / n; y0 = 30; r = 72
        cx, cy = x0 + size/2, y0 + size/2
        s.append(f'<rect x="{x0}" y="{y0}" width="{size}" height="{size}" style="fill:{SKY}"/>')
        # pixels the planet lights (centre inside the disc), drawn as filled squares
        for i in range(n):
            for j in range(n):
                px_c, py_c = x0 + (i + .5) * px, y0 + (j + .5) * px
                if (px_c - cx)**2 + (py_c - cy)**2 <= r*r:
                    s.append(f'<rect x="{f(x0 + i*px)}" y="{f(y0 + j*px)}" width="{f(px)}" height="{f(px)}" style="fill:#e8d9b0"/>')
        for i in range(n + 1):
            s.append(f'<line x1="{f(x0 + i*px)}" y1="{y0}" x2="{f(x0 + i*px)}" y2="{y0 + size}" style="stroke:#5b6678;stroke-width:.8"/>'
                     f'<line x1="{x0}" y1="{f(y0 + i*px)}" x2="{x0 + size}" y2="{f(y0 + i*px)}" style="stroke:#5b6678;stroke-width:.8"/>')
        s.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r}" style="fill:none;stroke:{ORANGE};stroke-width:1.6;stroke-dasharray:5 4"/>')
        # the measured width, in pixels
        s.append(f'<path d="M{f(cx - r)},{f(cy)} H{f(cx + r)} M{f(cx - r)},{f(cy - 7)} v14 M{f(cx + r)},{f(cy - 7)} v14" style="fill:none;stroke:{ORANGE};stroke-width:2.2"/>')
        s.append(f'<text class="lbl" x="{f(cx)}" y="{y0 + size + 24}" text-anchor="middle">{lab}</text>')
        s.append(f'<text class="lbl sm" x="{f(cx)}" y="{y0 + size + 42}" text-anchor="middle">the planet: about {round(2*r/px)} pixels across</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 4}" text-anchor="end">made-up pixel counts · the dashed circle is the planet’s true edge</text>')
    s.append('</svg>')
    return '\n'.join(s)

def wedge():
    """Big and far, or small and near: a small ball near the eye and a big ball far away fill exactly the same wedge."""
    W, H = 760, 300
    ex, ey = 40, 118
    half = 0.14                         # the wedge's half angle (radians), hugely exaggerated
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk2t sk2d"><title id="sk2t">Big and far, or small and near</title>'
         '<desc id="sk2d">From your eye, a thin wedge opens out. A small ball close to you just fills it; a ball three times as wide, three times as far away, also just fills it. '
         'Both look exactly the same size. The angle alone cannot tell you which is which.</desc>']
    L = 690
    s.append(f'<path class="wedge" d="M{ex},{ey} L{ex + L},{f(ey - L*math.tan(half))} L{ex + L},{f(ey + L*math.tan(half))} Z"/>')
    s.append(f'<line class="sight" x1="{ex}" y1="{ey}" x2="{ex + L}" y2="{f(ey - L*math.tan(half))}"/><line class="sight" x1="{ex}" y1="{ey}" x2="{ex + L}" y2="{f(ey + L*math.tan(half))}"/>')
    for d, lab, sub in ((200, 'small and near', 'one width, one distance'), (600, 'big and far', 'three times as wide, three times as far')):
        r = d * math.sin(half)
        s.append(f'<circle class="moon" cx="{ex + d}" cy="{ey}" r="{f(r)}"/>')
        s.append(f'<text class="lbl" x="{ex + d}" y="{f(ey + r + 30)}" text-anchor="middle">{lab}</text>'
                 f'<text class="lbl sm" x="{ex + d}" y="{f(ey + r + 47)}" text-anchor="middle">{sub}</text>')
    s.append(f'<circle cx="{ex}" cy="{ey}" r="4" class="dotc2"/><text class="lbl sm" x="{ex}" y="{ey + 26}" text-anchor="middle">you</text>')
    rr = 70
    s.append(f'<path d="M{f(ex + rr*math.cos(half))},{f(ey - rr*math.sin(half))} A{rr},{rr} 0 0,1 {f(ex + rr*math.cos(half))},{f(ey + rr*math.sin(half))}" style="fill:none;stroke:{ORANGE};stroke-width:1.8"/>'
             f'<text class="lbl" x="{ex + 4}" y="{ey - 40}" style="fill:{ORANGE}">the same angle</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 4}" text-anchor="end">the angle hugely exaggerated · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def disc(cx, cy, r, k, lit_right=True):
    """A Moon lit on one side: k = lit fraction. Returns the SVG and the two cusps (top and bottom of the disc)."""
    ex = r * abs(2*k - 1)
    side = 1 if lit_right else 0
    half = f'M{f(cx)},{f(cy - r)} A{r},{r} 0 0,{side} {f(cx)},{f(cy + r)}'
    # the terminator: half an ellipse back from the bottom cusp to the top one
    sweep = (1 if k >= .5 else 0) if lit_right else (0 if k >= .5 else 1)
    term = f'A{f(ex)},{r} 0 0,{sweep} {f(cx)},{f(cy - r)}'
    svg = (f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r}" style="fill:{DARK};stroke:var(--f-moon-line);stroke-width:.8"/>'
           f'<path class="moon" d="{half} {term} Z" style="stroke:none"/>')
    return svg, (cx, cy - r), (cx, cy + r)

def cusps():
    """Two partial Moons, a crescent and a gibbous one, tilted as they often are. The right line joins the two cusps (the tips of
    the lit part); the wrong line runs from the lit edge to the terminator."""
    W, H = 760, 330
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk3t sk3d"><title id="sk3t">Where to measure a Moon that is not full</title>'
         '<desc id="sk3d">Two Moons that are partly lit: a crescent and a gibbous Moon, both tilted. On each, an orange line joins the two cusps, the tips of the lit part: '
         'that line is a full diameter of the Moon. A grey dashed line crossed out runs from the lit edge to the terminator, the line between day and night on the Moon: '
         'that line is shorter than the Moon and changes with the phase.</desc>']
    r = 95
    for cx, k, tilt, lab in ((160, 0.3, -28, 'a crescent'), (600, 0.75, 22, 'a gibbous Moon')):
        cy = 150
        svg, top, bot = disc(0, 0, r, k)
        s.append(f'<rect x="{cx - 140}" y="20" width="280" height="260" rx="10" style="fill:{SKY}"/>')
        s.append(f'<g transform="translate({cx},{cy}) rotate({tilt})">{svg}')
        # cusp to cusp (right)
        s.append(f'<line x1="0" y1="{-r}" x2="0" y2="{r}" style="stroke:{ORANGE};stroke-width:3"/>'
                 f'<circle cx="0" cy="{-r}" r="5" style="fill:{ORANGE}"/><circle cx="0" cy="{r}" r="5" style="fill:{ORANGE}"/>')
        # lit edge to terminator (wrong): along the horizontal through the middle
        ex = r * abs(2*k - 1)
        xt = ex if k < .5 else -ex
        s.append(f'<line x1="{r}" y1="0" x2="{f(xt)}" y2="0" style="stroke:#4a5566;stroke-width:2.4;stroke-dasharray:6 4"/>')
        mx = (r + xt) / 2
        s.append(f'<path d="M{f(mx - 9)},-9 l18,18 M{f(mx + 9)},-9 l-18,18" style="stroke:#e05a4a;stroke-width:3"/>')
        s.append('</g>')
        s.append(f'<text class="lbl" x="{cx}" y="{H - 28}" text-anchor="middle">{lab}</text>')
    # labels, outside the sky panels
    s.append(f'<text class="lbl" x="380" y="70" text-anchor="middle" style="fill:{ORANGE}">measure this:</text>'
             f'<text class="lbl" x="380" y="90" text-anchor="middle" style="fill:{ORANGE}">cusp to cusp</text>'
             f'<text class="lbl sm" x="380" y="190" text-anchor="middle">not this: the lit edge</text>'
             f'<text class="lbl sm" x="380" y="207" text-anchor="middle">to the terminator</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 4}" text-anchor="end">orange dots: the cusps, the tips of the lit part · grey dashed: the wrong line</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('sk_flow', flow), ('sk_pixels', pixels), ('sk_wedge', wedge), ('sk_cusps', cusps)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('skynet figures written')
