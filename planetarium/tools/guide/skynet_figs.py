"""Figures for the telescope-lab guides, guide/skynet-first-images.html, skynet-moon-size.html, skynet-venus-phases.html,
skynet-jupiter-moons.html, skynet-asteroid-parallax.html, skynet-color-images.html and skynet-observing-project.html:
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

# ---- the three later telescope labs: Venus's phases, Jupiter's moons, an asteroid from two continents ----------------------
from transit_figs import svg as tsvg, square as tsquare, NORTH, SOUTH
LIGHT = '#e9e4d6'
BLUE = '#7fb3e6'

def venuslit():
    """Venus, gibbous, two ways. Left: where to measure, the full width cusp to cusp and the lit width at right angles through the
    middle. Right: the same Venus overexposed: the edge bloats and the terminator washes out. The lit fraction is made up."""
    W, H = 760, 350
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk6t sk6d"><title id="sk6t">Measuring Venus: its width and its lit width</title>'
         '<desc id="sk6d">Two pictures of the same gibbous Venus. Left, well exposed: an orange line joins the two cusps, the tips of the lit part; it is the full width of the disc. '
         'A blue line at right angles to it, through the middle, runs from the lit edge to the terminator: that is the lit width. '
         'Right, overexposed: the disc is a white blob with a glow round it, wider than the real edge, and the terminator is smeared, so neither width can be measured well.</desc>'
         '<defs><filter id="sk6b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><filter id="sk6c" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>']
    r, k = 92, 0.72
    for x0, lab, sub in ((20, 'well exposed', 'measure both widths'), (420, 'overexposed (saturated)', 'a bloated edge, a smeared terminator')):
        s.append(f'<rect x="{x0}" y="16" width="320" height="250" rx="10" style="fill:{SKY}"/>')
        s.append(f'<text class="lbl" x="{x0 + 160}" y="{H - 52}" text-anchor="middle">{lab}</text><text class="lbl sm" x="{x0 + 160}" y="{H - 32}" text-anchor="middle">{sub}</text>')
    tilt = -20
    cx, cy = 180, 141
    svgd, _, _ = disc(0, 0, r, k)
    lit_only = svgd.split('/>', 1)[1]                  # the lit part alone (no dark disc: Venus's night side is invisible)
    s.append(f'<g transform="translate({cx},{cy}) rotate({tilt})">{lit_only}')
    s.append(f'<circle cx="0" cy="0" r="{r}" style="fill:none;stroke:#5b6678;stroke-width:1;stroke-dasharray:4 4"/>')
    s.append(f'<line x1="0" y1="{-r}" x2="0" y2="{r}" style="stroke:{ORANGE};stroke-width:3"/>'
             f'<circle cx="0" cy="{-r}" r="4.5" style="fill:{ORANGE}"/><circle cx="0" cy="{r}" r="4.5" style="fill:{ORANGE}"/>')
    xt = -r * (2*k - 1)
    s.append(f'<line x1="{f(xt)}" y1="0" x2="{r}" y2="0" style="stroke:{BLUE};stroke-width:3"/>'
             f'<path d="M{f(xt)},-7 v14 M{r},-7 v14" style="stroke:{BLUE};stroke-width:2"/>')
    s.append('</g>')
    s.append(f'<text class="lbl" x="{cx + 120}" y="44" text-anchor="middle" style="fill:{ORANGE}">full width</text>'
             f'<text class="lbl sm" x="{cx + 120}" y="62" text-anchor="middle" style="fill:{LIGHT}">cusp to cusp</text>'
             f'<text class="lbl" x="{cx - 112}" y="226" style="fill:{BLUE}">lit width</text>'
             f'<text class="lbl sm" x="{cx - 112}" y="244" style="fill:{LIGHT}">at right angles</text>')
    cx2 = 580
    big = lit_only.replace('<path', '<path transform="translate(-10,0) scale(1.14)"').replace('class="moon"', 'style="fill:#fff"').replace('style="stroke:none"', '')
    white = lit_only.replace('class="moon"', 'style="fill:#fbfaf5"').replace('style="stroke:none"', '')
    s.append(f'<g transform="translate({cx2},{cy}) rotate({tilt})"><g filter="url(#sk6b)">{big}</g><g filter="url(#sk6c)">{white}</g></g>')
    s.append(f'<circle cx="{cx2}" cy="{cy}" r="{r}" style="fill:none;stroke:#5b6678;stroke-width:1;stroke-dasharray:4 4"/>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 6}" text-anchor="end">dashed: the true edge of the disc · the phase is made up</text>')
    s.append('</svg>')
    return '\n'.join(s)

def jmeasure():
    """One frame of Jupiter and its moons: Jupiter overexposed (a glow), four moons in a line, one distance measured centre to centre,
    and a sign for each side of Jupiter. Positions made up."""
    W, H = 760, 300
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk7t sk7d"><title id="sk7t">Measuring a moon’s distance from Jupiter</title>'
         '<desc id="sk7d">A dark strip of sky. In the middle, Jupiter is a white blob with a glow round it: an exposure long enough to show the moons overexposes the planet. '
         'Four faint dots, the moons, lie close to a straight line through Jupiter, one on one side and three on the other. An orange line runs from the centre of Jupiter to the centre of one moon: '
         'that length is the moon’s distance from Jupiter. Below, one side of Jupiter is marked plus and the other minus.</desc>'
         '<defs><radialGradient id="sk7g"><stop offset="0" stop-color="#fff"/><stop offset=".38" stop-color="#fff"/><stop offset=".55" stop-color="#f1e6cc" stop-opacity=".55"/><stop offset="1" stop-color="#f1e6cc" stop-opacity="0"/></radialGradient></defs>']
    y0, cx, cy = 20, 380, 112
    s.append(f'<rect x="20" y="{y0}" width="720" height="186" rx="10" style="fill:{SKY}"/>')
    s.append(f'<line x1="36" y1="{cy + 3}" x2="724" y2="{cy - 3}" style="stroke:#3a4558;stroke-width:1;stroke-dasharray:3 5"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="34" style="fill:url(#sk7g)"/>')
    for dx in (-262, 64, 150, 236):
        s.append(f'<circle cx="{cx + dx}" cy="{f(cy - dx * 3/688)}" r="3.6" style="fill:{LIGHT}"/>')
    mx, my = cx - 262, cy + 262 * 3/688
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{mx}" y2="{f(my)}" style="stroke:{ORANGE};stroke-width:2.4"/>'
             f'<circle cx="{cx}" cy="{cy}" r="3" style="fill:{ORANGE}"/>')
    s.append(f'<text class="lbl" x="{cx - 130}" y="{cy - 18}" text-anchor="middle" style="fill:{ORANGE}">centre to centre</text>')
    s.append(f'<text class="lbl sm" x="{cx}" y="{cy + 58}" text-anchor="middle" style="fill:{LIGHT}">Jupiter, overexposed</text>')
    s.append(f'<text class="lbl sm" x="{cx}" y="{cy + 76}" text-anchor="middle" style="fill:{LIGHT}">(its centre is still the middle of the glow)</text>')
    s.append(f'<path class="arrow" marker-end="url(#sk7h)" d="M{cx - 30},242 H120"/><path class="arrow" marker-end="url(#sk7h)" d="M{cx + 30},242 H640"/>')
    s.append('<defs><marker id="sk7h" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>')
    s.append(f'<text class="lbl" x="{cx - 40}" y="266" text-anchor="end">−: this side</text><text class="lbl" x="{cx + 40}" y="266">+: this side</text>')
    s.append(f'<text class="lbl sm" x="{cx}" y="228" text-anchor="middle">you choose which side is +</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 6}" text-anchor="end">positions made up · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

STARS = [(34, 30), (62, 170), (90, 92), (118, 214), (150, 46), (178, 150), (206, 228), (232, 80), (258, 190), (264, 124), (48, 248), (214, 18)]
def blink():
    """Two frames of the same star field taken some minutes apart: every star is in the same place, one dot is not. Made up."""
    W, H = 760, 330
    s = [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sk8t sk8d"><title id="sk8t">Blinking two frames</title>'
         '<desc id="sk8d">Two square frames of the same patch of sky, taken some minutes apart, side by side. The same pattern of stars appears in both, '
         'in the same places. One dot is in a slightly different place in the second frame: the thing that moved. Flicking back and forth between the frames makes it jump.</desc>']
    ast = ((150, 118), (171, 108))
    for i, x0 in enumerate((40, 440)):
        s.append(f'<rect x="{x0}" y="16" width="280" height="260" rx="8" style="fill:{SKY}"/>')
        for k, (x, y) in enumerate(STARS):
            s.append(f'<circle cx="{x0 + x}" cy="{16 + y}" r="{2.6 if k % 3 else 3.6}" style="fill:#d7dee8"/>')
        ax, ay = ast[i]
        s.append(f'<circle cx="{x0 + ax}" cy="{16 + ay}" r="2.8" style="fill:#d7dee8"/>')
        s.append(f'<text class="lbl" x="{x0 + 140}" y="{H - 28}" text-anchor="middle">frame {i + 1}</text><text class="lbl sm" x="{x0 + 140}" y="{H - 10}" text-anchor="middle">{("first", "some minutes later")[i]}</text>')
    s.append('<defs><marker id="sk8h" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>')
    s.append('<path class="arrow" marker-end="url(#sk8h)" marker-start="url(#sk8h)" d="M338,146 H422"/><text class="lbl" x="380" y="132" text-anchor="middle">blink</text>')
    s.append('</svg>')
    return '\n'.join(s)

def apside():
    """Side view: Chile far south, North Carolina far north; the asteroid; far stars. Each site sees it against different stars."""
    W, H = 760, 330
    ex, ey, er = 90, 170, 54
    mx, my = 360, 170
    bx = 600
    aN, aS = math.radians(42), math.radians(-34)
    N = (ex + er * math.cos(aN), ey - er * math.sin(aN)); S_ = (ex + er * math.cos(aS), ey - er * math.sin(aS))
    s = tsvg(W, H, 'sk9', 'The asteroid from Chile and from North Carolina',
             'A side view, north up. The Earth on the left, with North Carolina far north and Chile far south. The asteroid in the middle, far stars to the right. '
             'The line of sight from North Carolina through the asteroid reaches the stars lower than the line from Chile. An inset shows the two frames lined up on the stars: '
             'the asteroid from North Carolina, and a dashed circle for the asteroid from Chile at the same moment, a little higher among the same stars.')
    s.append(f'<circle class="earth" cx="{ex}" cy="{ey}" r="{er}"/><text class="lbl sm" x="{ex}" y="{ey + er + 22}" text-anchor="middle">Earth</text>')
    for (ox, oy), col, lab, dy in ((N, NORTH, 'North Carolina', -14), (S_, SOUTH, 'Chile', 24)):
        ty = oy + (my - oy) * (bx - ox) / (mx - ox)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{bx}" y2="{f(ty)}" style="stroke:{col};stroke-width:1.5"/>')
        s.append(f'<circle cx="{f(ox)}" cy="{f(oy)}" r="5" style="fill:{col};stroke:#fff;stroke-width:1"/><text class="lbl sm" x="{f(ox + 8)}" y="{f(oy + dy)}" text-anchor="start">{lab}</text>')
    for i in range(8):
        s.append(f'<circle cx="{bx + 6 + (i % 2) * 10}" cy="{36 + i * 36}" r="2.6" style="fill:var(--f-ink)"/>')
    s.append(f'<text class="lbl sm" x="{bx + 10}" y="{H - 8}" text-anchor="middle">far stars</text>')
    s.append(f'<circle cx="{mx}" cy="{my}" r="6" style="fill:var(--f-ink)"/><text class="lbl" x="{mx}" y="{my - 16}" text-anchor="middle">the asteroid</text>')
    x0, y0, w, h = 640, 60, 112, 200
    s.append(f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" rx="8" style="fill:{SKY}"/>')
    for (dx, dy) in ((18, 22), (90, 40), (30, 150), (92, 140), (60, 56), (14, 112)):
        s.append(f'<circle cx="{x0 + dx}" cy="{y0 + dy}" r="1.8" style="fill:#c9d3e0"/>')
    cx_ = x0 + w / 2
    s.append(f'<circle cx="{f(cx_)}" cy="{y0 + 118}" r="5" style="fill:{NORTH}"/>')
    s.append(f'<circle cx="{f(cx_)}" cy="{y0 + 82}" r="5" style="fill:none;stroke:#c9d3e0;stroke-width:1.3;stroke-dasharray:3 2"/>')
    s.append(f'<text class="lbl sm" x="{f(cx_)}" y="{y0 + h - 22}" text-anchor="middle" style="fill:#c9d3e0">solid: from NC</text>')
    s.append(f'<text class="lbl sm" x="{f(cx_)}" y="{y0 + h - 6}" text-anchor="middle" style="fill:#c9d3e0">dashed: Chile</text>')
    s.append(f'<text class="lbl sm" x="{f(cx_)}" y="{y0 - 8}" text-anchor="middle">lined up on the stars</text>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">side view, north up · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

def aptracks():
    """The two sites' frames lined up on the stars: the asteroid's track as each site saw it, a dot per frame with its time. The
    shift joins the two positions at the SAME instant; a site with no frame at that instant is read between its two nearest frames."""
    W, H = 760, 330
    s = tsvg(W, H, 'sk10', 'Two tracks, one instant',
             'The two sites’ frames, lined up on the stars, drawn on top of each other. The asteroid crawls across both in the same direction, so each site gives a track of dots, '
             'one per frame, each labelled with the minute it was taken. The two tracks are parallel and a little apart. The frames from the two sites were not taken at exactly '
             'the same minutes, so to compare the same instant, a point is marked on the second track between its two nearest frames, in proportion to the time. '
             'The shift is the short line between that point and the first site’s dot at the same instant.')
    s.append(f'<rect x="20" y="16" width="720" height="270" rx="10" style="fill:{SKY}"/>')
    for (x, y) in ((64, 70), (300, 215), (470, 252), (560, 200), (705, 150), (240, 60), (700, 260)):
        s.append(f'<circle cx="{x}" cy="{y}" r="2.4" style="fill:#c9d3e0"/>')
    # track A (north site): minutes 0, 4, 8, 12, 16; track B (south site), offset up, minutes 2, 6, 10, 14
    def pos(t, off): return (110 + 34 * t, 196 - 7 * t - off)
    for t in (0, 4, 8, 12, 16):
        x, y = pos(t, 0)
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" style="fill:{NORTH}"/><text class="lbl sm" x="{f(x)}" y="{f(y + 22)}" text-anchor="middle" style="fill:{NORTH}">:{t:02d}</text>')
    for t in (2, 6, 10, 14):
        x, y = pos(t, 58)
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" style="fill:none;stroke:{BLUE};stroke-width:2"/><text class="lbl sm" x="{f(x)}" y="{f(y - 12)}" text-anchor="middle" style="fill:{BLUE}">:{t:02d}</text>')
    xa, ya = pos(8, 0); xb, yb = pos(8, 58)
    s.append(f'<path d="M{f(xb - 6)},{f(yb - 6)} l12,12 M{f(xb + 6)},{f(yb - 6)} l-12,12" style="stroke:{BLUE};stroke-width:2.4"/>')
    s.append(f'<line x1="{f(xa)}" y1="{f(ya - 6)}" x2="{f(xb)}" y2="{f(yb + 7)}" style="stroke:{ORANGE};stroke-width:2.6"/>')
    s.append(f'<text class="lbl" x="{f(xa + 14)}" y="{f((ya + yb) / 2 + 6)}" style="fill:{ORANGE}">the shift, at :08</text>')
    s.append(f'<text class="lbl sm" x="{f(xb)}" y="36" text-anchor="middle" style="fill:{BLUE}">:08, halfway between :06 and :10</text>'
             f'<line x1="{f(xb)}" y1="42" x2="{f(xb)}" y2="{f(yb - 10)}" style="stroke:{BLUE};stroke-width:1;stroke-dasharray:2 3"/>')
    s.append(f'<text class="lbl sm" x="36" y="258" style="fill:{NORTH}">filled dots: one site’s frames</text>'
             f'<text class="lbl sm" x="36" y="276" style="fill:{BLUE}">open dots: the other site’s frames</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 8}" text-anchor="end">minutes made up · the shift and the motion hugely exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def apmap():
    """Kepler's map with no scale bar: the Earth's orbit, the asteroid's orbit, the Earth–asteroid distance known in AU from the
    orbit; the parallax gives the same distance in km; the ratio is the AU in km."""
    W, H = 760, 320
    cx, cy = 230, 160
    rE = 78
    th = math.radians(18)
    E = (cx + rE * math.cos(th), cy - rE * math.sin(th))
    A = (cx + 128 * math.cos(th + 0.12), cy - 128 * math.sin(th + 0.12))
    s = tsvg(W, H, 'sk11', 'A map of the solar system without a scale bar',
             'Seen from above: the Sun, the Earth’s orbit, and the oval orbit of an asteroid outside it, with the Earth and the asteroid near each other. '
             'The asteroid’s orbit gives the Earth-to-asteroid distance on any night in astronomical units, but not in kilometres. '
             'The parallax gives the same distance in kilometres. Dividing the one by the other gives the length of one astronomical unit in kilometres.')
    s.append(f'<circle class="orbitc" cx="{cx}" cy="{cy}" r="{rE}"/><ellipse class="orbitc" cx="{cx - 22}" cy="{cy + 6}" rx="150" ry="128"/>')
    s.append(f'<circle class="sun" cx="{cx}" cy="{cy}" r="15"/><text class="lbl sm" x="{cx}" y="{cy + 33}" text-anchor="middle">Sun</text>')
    s.append(f'<line class="dim" x1="{cx}" y1="{cy}" x2="{f(E[0])}" y2="{f(E[1])}" style="stroke-dasharray:3 4"/>')
    s.append(f'<text class="lbl sm" x="{f((cx + E[0]) / 2 - 4)}" y="{f((cy + E[1]) / 2 - 10)}" text-anchor="middle">1 AU</text>')
    s.append(f'<line x1="{f(E[0])}" y1="{f(E[1])}" x2="{f(A[0])}" y2="{f(A[1])}" style="stroke:{ORANGE};stroke-width:3"/>')
    s.append(f'<circle class="earth" cx="{f(E[0])}" cy="{f(E[1])}" r="8"/><circle cx="{f(A[0])}" cy="{f(A[1])}" r="5" style="fill:var(--f-ink)"/>')
    s.append(f'<text class="lbl sm" x="{f(E[0] + 10)}" y="{f(E[1] + 24)}" text-anchor="start">Earth</text><text class="lbl sm" x="{f(A[0] - 12)}" y="{f(A[1] - 6)}" text-anchor="end">asteroid</text>')
    tx = 468
    s.append(f'<text class="lbl" x="{tx}" y="62">Earth to the asteroid, that night:</text>')
    s.append(f'<text class="lbl sm" x="{tx}" y="88">in AU: from its orbit (given in class)</text>')
    s.append(f'<text class="lbl sm" x="{tx}" y="112">in km: from the parallax (you measure it)</text>')
    s.append(f'<text class="lbl" x="{tx}" y="162">so one AU in km is</text>')
    s.append(f'<text class="lbl sm" x="{tx}" y="188">the same distance in km,</text><text class="lbl sm" x="{tx}" y="210">divided by the same distance in AU</text>')
    s.append(f'<path class="arrow" marker-end="url(#tvh)" d="M{tx - 10},140 C{tx - 70},140 {f((E[0] + A[0]) / 2 + 60)},{f((E[1] + A[1]) / 2 + 20)} {f((E[0] + A[0]) / 2 + 8)},{f((E[1] + A[1]) / 2 + 4)}"/>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">seen from above the North Pole · not to scale · orbits simplified</text>')
    s.append('</svg>')
    return '\n'.join(s)

def filters():
    """One made-up planet, three filters: through each filter the camera records only brightness, a gray picture. The band and the
    spot are bright through one filter and dark through another. Combined as red, green and blue, the three grays give the colors.
    The colors are made up (not Jupiter's); only the idea matters."""
    W, H = 760, 300
    BODY, BAND, SPOT = (232, 214, 170), (170, 92, 58), (120, 170, 230)      # made-up colors, 0-255
    s = tsvg(W, H, 'sk13', 'Three filters, three gray pictures, one color picture',
             'A made-up striped planet photographed three times. Through the red filter its dark band looks fairly bright and its spot dark; '
             'through the blue filter the band is dark and the spot bright; through the green filter both are in between. Each picture is only shades of gray. '
             'On the right the three grays are put back together, the red-filter picture shown in red, the green in green and the blue in blue, and the colors reappear.')
    r = 62
    def planet(cx, cy, col, idx, tag):
        g = (lambda c: f'rgb({c[idx]},{c[idx]},{c[idx]})') if idx is not None else (lambda c: f'rgb({c[0]},{c[1]},{c[2]})')
        s.append(f'<clipPath id="sk13c{tag}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>')
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" style="fill:{g(BODY)}"/>')
        s.append(f'<g clip-path="url(#sk13c{tag})"><rect x="{cx - r}" y="{cy - 16}" width="{2*r}" height="18" style="fill:{g(BAND)}"/>'
                 f'<rect x="{cx - r}" y="{cy + 22}" width="{2*r}" height="8" style="fill:{g(BAND)}"/>'
                 f'<ellipse cx="{cx + 18}" cy="{cy + 10}" rx="15" ry="9" style="fill:{g(SPOT)}"/></g>')
    names = (('red filter', '#d9534f'), ('green filter', '#4caf50'), ('blue filter', '#3f78c4'))
    for k, (nm, col) in enumerate(names):
        cx = 92 + k * 165
        s.append(f'<rect x="{cx - 80}" y="22" width="160" height="196" rx="10" style="fill:{SKY}"/>')
        planet(cx, 112, col, k, str(k))
        s.append(f'<rect x="{cx - 46}" y="190" width="92" height="18" rx="9" style="fill:{col}"/>'
                 f'<text class="lbl sm" x="{cx}" y="204" text-anchor="middle" style="fill:#fff">{nm}</text>')
    cx = 640
    s.append(f'<rect x="{cx - 92}" y="22" width="184" height="196" rx="10" style="fill:{SKY}"/>')
    planet(cx, 112, None, None, 'c')
    s.append(f'<text class="lbl sm" x="{cx}" y="204" text-anchor="middle" style="fill:{LIGHT}">combined</text>')
    s.append(f'<path class="arrow" marker-end="url(#tvh)" d="M{92 + 2*165 + 84},120 H{cx - 98}"/>')
    s.append(f'<text class="lbl sm" x="257" y="244" text-anchor="middle">what the camera records: three gray pictures</text>')
    s.append(f'<text class="lbl sm" x="{cx}" y="244" text-anchor="middle">red + green + blue</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 8}" text-anchor="end">a made-up planet, not Jupiter · colors made up</text>')
    s.append('</svg>')
    return '\n'.join(s)

def fringe():
    """Three single-color copies of a planet on black, added (screen). Lined up they make one disc; shifted, every edge gets a red
    fringe on one side and a blue one on the other: color that comes from the camera, not the planet."""
    W, H = 760, 270
    s = tsvg(W, H, 'sk14', 'Lined up, and not lined up',
             'Left: the red, green and blue pictures of a planet lie exactly on top of each other, and the planet comes out one even color. '
             'Right: the three pictures are shifted a little against each other, as happens if they are not lined up. '
             'Now one edge of the planet has a red rim and the opposite edge a blue one, with other colors where only two of the three overlap: '
             'colors made by the shift, not by the planet.')
    r = 70
    for k, (cx, d, lab) in enumerate(((190, 0, 'lined up'), (570, 9, 'shifted a few pixels'))):
        s.append(f'<rect x="{cx - 170}" y="18" width="340" height="200" rx="10" style="fill:#000"/>')
        s.append('<g style="isolation:isolate">')
        for dx, col in ((d, '#ff0000'), (0, '#00ff00'), (-d, '#0000ff')):
            s.append(f'<circle cx="{cx + dx}" cy="118" r="{r}" style="fill:{col};mix-blend-mode:screen"/>')
        s.append('</g>')
        s.append(f'<text class="lbl" x="{cx}" y="244" text-anchor="middle">{lab}</text>')
    s.append(f'<text class="lbl sm" x="{W - 10}" y="{H - 6}" text-anchor="end">the shift exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def timeline():
    """The observing project's dates, 5 April to 7 May 2027, with the Moon's phases (new 6 Apr, first quarter 13/14 Apr, full 20 Apr,
    last quarter 28 Apr, new 6 May: computed with astropy for the instructor notes) and the Moon's lit fraction, roughly."""
    W, H = 760, 360
    s = tsvg(W, H, 'sk15', 'The project’s weeks and the Moon',
             'A time line from 5 April to 7 May 2027. Above it, the project’s dates: the project begins on Wednesday 7 April, the proposal is due Wednesday 14 April, '
             'requests go in on Monday 19 April, the class checks the images on Friday 30 April, and the groups present on Wednesday 5 May. '
             'Below it, the Moon: new on 6 April, first quarter on 13 April, full on 20 April, last quarter on 28 April, new again on 6 May, '
             'and a curve of how much of the Moon is lit, highest at full Moon. Your images are taken between 19 April and the date your request is cancelled.')
    x0, x1, y = 40, 730, 150
    d0, d1 = 5, 37                                         # day numbers counted from 1 April (37 = 7 May)
    X = lambda d: x0 + (d - d0) / (d1 - d0) * (x1 - x0)
    s.append(f'<line class="dim" x1="{x0}" y1="{y}" x2="{x1}" y2="{y}"/>')
    for d in range(d0, d1 + 1):
        s.append(f'<line class="dim" x1="{f(X(d))}" y1="{y - 4}" x2="{f(X(d))}" y2="{y + 4}" style="stroke-width:.8"/>')
    for d, lab in ((5, '5 Apr'), (12, '12'), (19, '19'), (26, '26'), (33, '3 May')):
        s.append(f'<text class="lbl sm" x="{f(X(d))}" y="{y + 22}" text-anchor="middle">{lab}</text>')
    # the window for images
    s.append(f'<rect x="{f(X(19))}" y="{y - 14}" width="{f(X(33.5) - X(19))}" height="10" rx="3" style="fill:{ORANGE};opacity:.35"/>')
    s.append(f'<text class="lbl sm" x="{f((X(19) + X(33.5)) / 2)}" y="{y + 42}" text-anchor="middle">↑ your images are taken in here (you choose when it ends)</text>')
    ev = ((7, 'begin', 'Wed 7'), (14, 'proposal due', 'Wed 14'), (19, 'requests in', 'Mon 19'), (30, 'images back?', 'Fri 30'), (35, 'talks', 'Wed 5 May'))
    for k, (d, a, b) in enumerate(ev):
        yy = 62 if k % 2 == 0 else 92
        s.append(f'<line x1="{f(X(d))}" y1="{yy + 6}" x2="{f(X(d))}" y2="{y - 16 if 19 <= d <= 33 else y}" style="stroke:var(--f-ink);stroke-width:1;stroke-dasharray:2 3"/>'
                 f'<circle cx="{f(X(d))}" cy="{y}" r="4" style="fill:var(--f-ink)"/>')
        s.append(f'<text class="lbl sm" x="{f(X(d))}" y="{yy - 12}" text-anchor="middle">{b}</text><text class="lbl" x="{f(X(d))}" y="{yy + 4}" text-anchor="middle">{a}</text>')
    # the Moon: lit fraction (rough: a cosine through the computed new Moons) and the phases
    base, top = 322, 268
    pts = []
    for i in range(0, 321):
        d = d0 + i * (d1 - d0) / 320
        k = (1 - math.cos(2 * math.pi * (d - 6.99) / 29.53)) / 2
        pts.append(f'{f(X(d))},{f(base - k * (base - top))}')
    s.append(f'<polyline points="{" ".join(pts)}" style="fill:none;stroke:var(--f-muted);stroke-width:1.6"/>')
    s.append(f'<line class="dim" x1="{x0}" y1="{base}" x2="{x1}" y2="{base}" style="stroke-width:.6"/>')
    s.append(f'<text class="lbl sm" x="{x0}" y="{base + 18}">the Moon’s lit part, roughly: low means dark nights</text>')
    for d, k, right, lab in ((6.99, 0, True, 'new'), (13.95, .5, True, 'first quarter'), (20.93, 1, True, 'full'), (28.84, .5, False, 'last quarter'), (36.45, 0, True, 'new')):
        g, _, _ = disc(X(d), 222, 11, k if k > 0 else 0.001, right)
        s.append(g + f'<text class="lbl sm" x="{f(X(d))}" y="254" text-anchor="middle">{lab}</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('sk_sagitta', sagitta), ('sk_mosaic', mosaic), ('sk_flow', flow), ('sk_pixels', pixels), ('sk_wedge', wedge), ('sk_cusps', cusps),
                 ('sk_venuslit', venuslit), ('sk_jmeasure', jmeasure), ('sk_blink', blink), ('sk_apside', apside), ('sk_aptracks', aptracks),
                 ('sk_apsquare', lambda: tsquare('sk12', 'the asteroid', ('Chile', 'North Carolina'))), ('sk_apmap', apmap),
                 ('sk_filters', filters), ('sk_fringe', fringe), ('sk_timeline', timeline)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('skynet figures written')
