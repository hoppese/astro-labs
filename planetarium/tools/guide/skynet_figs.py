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

def mosaic():
    """The Moon is bigger than one frame: a 3 x 3 grid of overlapping tiles covers it (overlaps shaded). Right: the stitched
    image, with the right-hand middle tile placed a little off (a stitching slip, hugely exaggerated): the limb shows a step."""
    W, H = 760, 330
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk4t sk4d"><title id="sk4t">A mosaic of the Moon</title>'
         '<desc id="sk4d">Left: the Moon is wider than one camera frame, so nine frames, called tiles, are taken in a three by three grid. '
         'Neighboring tiles overlap, shaded, so that the same craters appear in both and the tiles can be lined up. Right: the tiles stitched into one image. '
         'One tile has been put down slightly off, and the Moon’s edge shows a step there: a stitching error, exaggerated.</desc>']
    R, t, ov = 92, 84, 22                      # Moon radius, tile size, overlap (all made up)
    step = t - ov
    for k, cx in enumerate((190, 570)):
        cy = 150
        x0, y0 = cx - (3*t - 2*ov)/2, cy - (3*t - 2*ov)/2
        s.append(f'<rect x="{cx - 170}" y="20" width="340" height="260" rx="10" style="fill:{SKY}"/>')
        if k == 0:
            s.append(f'<circle class="moon" cx="{cx}" cy="{cy}" r="{R}"/>')
            for i in (1, 2):
                s.append(f'<rect x="{f(x0 + i*step)}" y="{f(y0)}" width="{ov}" height="{f(3*t - 2*ov)}" style="fill:{ORANGE};opacity:.28"/>'
                         f'<rect x="{f(x0)}" y="{f(y0 + i*step)}" width="{f(3*t - 2*ov)}" height="{ov}" style="fill:{ORANGE};opacity:.28"/>')
            for i in range(3):
                for j in range(3):
                    s.append(f'<rect x="{f(x0 + i*step)}" y="{f(y0 + j*step)}" width="{t}" height="{t}" style="fill:none;stroke:#e9e4d6;stroke-width:1.3"/>')
            s.append(f'<text class="lbl" x="{cx}" y="{H - 30}" text-anchor="middle">nine tiles, overlapping</text>')
        else:
            sx, sy = 9, 0
            tx, ty = x0 + 2*step + ov/2, y0 + step + ov/2         # the slipped tile's own part (beyond the overlaps)
            tw, th = t - ov/2, step
            s.append(f'<clipPath id="sk4c"><rect x="{f(tx)}" y="{f(ty)}" width="{f(tw + 20)}" height="{f(th)}"/></clipPath>')
            s.append(f'<mask id="sk4m"><rect x="0" y="0" width="{W}" height="{H}" fill="#fff"/><rect x="{f(tx)}" y="{f(ty)}" width="{f(tw + 20)}" height="{f(th)}" fill="#000"/></mask>')
            s.append(f'<circle class="moon" cx="{cx}" cy="{cy}" r="{R}" mask="url(#sk4m)"/>')
            s.append(f'<circle class="moon" cx="{cx + sx}" cy="{cy + sy}" r="{R}" clip-path="url(#sk4c)"/>')
            s.append(f'<rect x="{f(tx)}" y="{f(ty)}" width="{f(tw)}" height="{f(th)}" style="fill:none;stroke:#e9e4d6;stroke-width:1;stroke-dasharray:4 3"/>')
            s.append(f'<text class="lbl" x="{cx}" y="{H - 30}" text-anchor="middle">stitched, one tile a little off</text>'
                     f'<text class="lbl sm" x="{cx}" y="{H - 12}" text-anchor="middle">the slip hugely exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def sagitta():
    """Three points on the bright edge fix the circle. A thin crescent; two points A and B on its bright edge joined by a chord c;
    the point M on the edge halfway between them, a height h above the chord's middle. The center O, the radius R to A, and the
    right triangle with sides c/2 and R - h."""
    W, H = 760, 330
    R, cx, cy = 140, 300, 165
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk5t sk5d"><title id="sk5t">Three points fix the circle</title>'
         '<desc id="sk5d">A thin crescent Moon. Two points A and B on its bright outer edge are joined by a straight chord of length c. '
         'Halfway along the edge between them is a third point, M, a height h from the middle of the chord. The Moon’s center O lies on the line through M '
         'and the middle of the chord. A right triangle joins O, the middle of the chord and A: its sides are half the chord, R minus h, and the radius R.</desc>']
    # dark disc (dashed outline: the part you cannot see) and the crescent (lit on the right)
    s.append(f'<rect x="40" y="10" width="520" height="310" rx="10" style="fill:{SKY}"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" style="fill:none;stroke:#5b6678;stroke-width:1.2;stroke-dasharray:5 4"/>')
    ex = R * 0.6
    s.append(f'<path class="moon" d="M{cx},{cy - R} A{R},{R} 0 0,1 {cx},{cy + R} A{f(ex)},{R} 0 0,0 {cx},{cy - R} Z" style="stroke:none"/>')
    ang = math.radians(48)
    A = (cx + R*math.cos(ang), cy - R*math.sin(ang)); B = (cx + R*math.cos(ang), cy + R*math.sin(ang))
    Mx = cx + R; Cx = A[0]
    s.append(f'<line x1="{f(A[0])}" y1="{f(A[1])}" x2="{f(B[0])}" y2="{f(B[1])}" style="stroke:{ORANGE};stroke-width:2.4"/>')
    s.append(f'<line x1="{f(Cx)}" y1="{cy}" x2="{Mx}" y2="{cy}" style="stroke:{ORANGE};stroke-width:2.4"/>')
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{f(Cx)}" y2="{cy}" style="stroke:#e9e4d6;stroke-width:1.4;stroke-dasharray:5 4"/>')
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{f(A[0])}" y2="{f(A[1])}" style="stroke:#e9e4d6;stroke-width:1.6"/>')
    s.append(f'<path d="M{f(Cx - 10)},{cy} v-10 h10" style="fill:none;stroke:#e9e4d6;stroke-width:1"/>')
    for (x, y), lab, dx, dy in ((A, 'A', 8, -6), (B, 'B', 8, 16), ((Mx, cy), 'M', 10, 5), ((cx, cy), 'O', -16, 5)):
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="4.5" style="fill:{ORANGE if lab != "O" else "#e9e4d6"}"/>'
                 f'<text class="lbl" x="{f(x + dx)}" y="{f(y + dy)}" style="fill:#e9e4d6">{lab}</text>')
    s.append(f'<text class="lbl" x="{f(Cx - 10)}" y="{f(cy + 70)}" text-anchor="end" style="fill:{ORANGE}">c</text>')
    s.append(f'<text class="lbl" x="{f((Cx + Mx)/2)}" y="{cy - 8}" text-anchor="middle" style="fill:{ORANGE}">h</text>')
    s.append(f'<text class="lbl" x="{f((cx + A[0])/2 - 12)}" y="{f((cy + A[1])/2 - 4)}" text-anchor="end" style="fill:#e9e4d6">R</text>')
    s.append(f'<text class="lbl sm" x="{f((cx + Cx)/2)}" y="{cy + 18}" text-anchor="middle" style="fill:#e9e4d6">R − h</text>')
    # the key, to the right
    s.append(f'<text class="lbl" x="580" y="60">A, B, M: three points</text><text class="lbl sm" x="580" y="78">on the bright edge</text>'
             f'<text class="lbl" x="580" y="118" style="fill:{ORANGE}">c: the chord A to B</text>'
             f'<text class="lbl" x="580" y="148" style="fill:{ORANGE}">h: from the chord’s</text><text class="lbl" x="580" y="166" style="fill:{ORANGE}">middle out to M</text>'
             f'<text class="lbl" x="580" y="206">O: the center</text><text class="lbl sm" x="580" y="224">R: the radius</text>'
             f'<text class="lbl sm" x="580" y="262">dashed: the dark part</text><text class="lbl sm" x="580" y="280">you cannot see</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('sk_sagitta', sagitta), ('sk_mosaic', mosaic), ('sk_flow', flow), ('sk_pixels', pixels), ('sk_wedge', wedge), ('sk_cusps', cusps)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('skynet figures written')
