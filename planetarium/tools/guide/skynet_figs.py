"""Figures for the telescope-lab guides, guide/skynet-first-images.html, skynet-moon-size.html, skynet-venus-phases.html,
skynet-jupiter-moons.html, skynet-asteroid-parallax.html, skynet-color-images.html and skynet-observing-project.html:
how a request becomes an image, pixels and the image scale (the same planet on two cameras), big-and-far against
small-and-near, and where to measure a Moon that is not full (cusp to cusp, never across the terminator).
No figure gives a measured value: the pixel counts are made up and nothing is to scale.
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py. Where a figure stands for a camera image it is drawn as
the camera shows it (black sky, the body in its own colours, unresolved moons and stars as soft points); where it is a diagram
it is a clean diagram. The two asteroid sites are Cerro Tololo (Chile) and Chapel Hill (North Carolina); no figure labels the
distance between them (about 6,960 km in a straight line)."""
import math, os
import bodies as B
import chartkit as C
from transit_figs import square as tsquare, site, NORTH, SOUTH
f = B.f
HERE = os.path.dirname(os.path.abspath(__file__))
LIGHT = '#e9e4d6'          # ink on a dark sky panel
BLUE = '#7fb3e6'           # the lit width (Venus) and the second site's track, on a dark panel
NO = '#e05a4a'             # the cross on the wrong line


def L(k, x, y, t, **o):
    """A label on a dark sky panel."""
    return k.label(x, y, t, **{'color': 'onsky', 'halo': False, 'size': 'sm', **o})


def field(k, x0, y0, w, h, n, seed, rmax=2.2):
    """Background stars as a camera shows them: soft points of a few brightnesses (seeded, so the same every build)."""
    rnd = C.rng(seed); s = ''
    for _ in range(n):
        x, y, m = x0 + 6 + rnd() * (w - 12), y0 + 6 + rnd() * (h - 12), rnd()
        s += k.star(x, y, 0.7 + rmax * m * m, temp=4500 + 6000 * rnd(), glow=2.4)
    return s


def flow():
    """From a request to an image: you ask, the scheduler picks a telescope and a clear night, the camera takes the picture,
    the image comes back to your observation page, and you open it in Afterglow."""
    W, H = 760, 150
    k = B.Kit('sk0')
    boxes = [('You', 'say what you want'), ('Skynet', 'picks a telescope'), ('A clear night', 'the camera takes it'),
             ('Your page', 'the images arrive'), ('Afterglow', 'you measure')]
    bw, gap, y = 128, 30, 30
    s = []
    for i, (a, b) in enumerate(boxes):
        x = 10 + i * (bw + gap)
        mine = i in (0, 4)
        s.append(f'<rect x="{x}" y="{y}" width="{bw}" height="66" rx="9" fill="#d2691e" fill-opacity="{0.13 if mine else 0}" '
                 + (f'stroke="#d2691e"' if mine else B.paint('stroke', 'muted')) + ' stroke-width="1.4"/>')
        s.append(k.label(x + bw / 2, y + 28, a, anchor='middle') + k.label(x + bw / 2, y + 49, b, size='sm', anchor='middle'))
        if i < len(boxes) - 1: s.append(k.arrow(x + bw + 4, y + 33, x + bw + gap - 4, y + 33, 'ink'))
    x1, x2 = 10 + bw + gap, 10 + 4 * (bw + gap) - gap
    s.append(f'<path d="M{x1},{y + 76}v10H{x2}v-10" {C.stroke("ink", 1.2)}/>')
    s.append(k.label((x1 + x2) / 2, y + 106, 'days, not minutes: weather, the Moon, other observers', size='sm', anchor='middle'))
    s.append(k.label(10 + bw / 2, y + 88, 'yours', size='sm', anchor='middle', color='key') + k.label(10 + 4 * (bw + gap) + bw / 2, y + 88, 'yours', size='sm', anchor='middle', color='key'))
    return k.svg(W, H, 'From a request to an image',
                 'Five steps in a row: you describe what you want; Skynet picks a telescope that can do it; on a clear night the camera takes the image; '
                 'the image arrives on your observation page; you open it in Afterglow and measure it. The first and last steps are yours; the middle ones take days.', '\n'.join(s))


def pixels():
    """The same planet on two cameras: a coarse grid (big pixels) and a fine grid (small pixels). The planet covers the same
    angle on the sky in both, but a different number of pixels. Each pixel is as bright as the part of the planet it catches
    (sampled), as a real camera records it."""
    W, H = 760, 352
    k = B.Kit('sk1')
    s = []
    for x0, n, nm in ((60, 8, 'camera A: bigger pixels'), (430, 16, 'camera B: smaller pixels')):
        size = 240; px = size / n; y0 = 30; r = 72
        cx, cy = x0 + size / 2, y0 + size / 2
        s.append(f'<rect x="{x0}" y="{y0}" width="{size}" height="{size}" fill="{C.SKY}"/>')
        for i in range(n):
            for j in range(n):
                tot, sub = 0.0, 6
                for a in range(sub):
                    for b in range(sub):
                        X = x0 + (i + (a + 0.5) / sub) * px - cx; Y = y0 + (j + (b + 0.5) / sub) * px - cy
                        q = 1 - (X * X + Y * Y) / (r * r)
                        if q > 0:
                            band = 0.82 if abs(Y + 0.18 * r) < 0.13 * r or abs(Y - 0.3 * r) < 0.07 * r else 1
                            tot += (0.45 + 0.55 * q ** 0.35) * band
                v = tot / sub / sub
                if v > 0.01:
                    s.append(f'<rect x="{f(x0 + i * px)}" y="{f(y0 + j * px)}" width="{f(px + 0.3)}" height="{f(px + 0.3)}" fill="rgb({int(236 * v + 11)},{int(222 * v + 20)},{int(188 * v + 34)})"/>')
        s.append(C.pixel_grid(k, x0, y0, size, size, n, '#8794a8', 0.45))
        s.append(f'<rect x="{x0}" y="{y0}" width="{size}" height="{size}" fill="none" stroke="#5b6678" stroke-width="1"/>')
        s.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{r}" fill="none" stroke="#d2691e" stroke-width="1.6" stroke-dasharray="5 4"/>')
        s.append(f'<path d="M{f(cx - r)},{f(cy)}H{f(cx + r)}M{f(cx - r)},{f(cy - 7)}v14M{f(cx + r)},{f(cy - 7)}v14" fill="none" stroke="#d2691e" stroke-width="2.2"/>')
        s.append(k.label(cx, y0 + size + 24, nm, anchor='middle'))
        s.append(k.label(cx, y0 + size + 42, f'the planet: about {round(2 * r / px)} pixels across', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'made-up pixel counts · the dashed circle is the planet’s true edge'))
    return k.svg(W, H, 'Pixels and the image scale',
                 'Two square patches of sky with the same planet in the middle. On the left the camera’s pixels are big, so the planet is only a few pixels across. '
                 'On the right the pixels are smaller, so the same planet is more pixels across. The planet covers the same angle in the sky in both; '
                 'only the image scale, the angle each pixel covers, is different.', '\n'.join(s))


def wedge():
    """Big and far, or small and near: a small ball near the eye and a big ball far away fill exactly the same wedge."""
    W, H = 760, 290
    k = B.Kit('sk2')
    ex, ey = 46, 118
    half = 0.14
    Lw = 684
    s = [f'<path class="wedge" d="M{ex},{ey} L{ex + Lw},{f(ey - Lw * math.tan(half))} L{ex + Lw},{f(ey + Lw * math.tan(half))} Z"/>']
    s.append(k.ray(ex, ey, ex + Lw, ey - Lw * math.tan(half), 'sight') + k.ray(ex, ey, ex + Lw, ey + Lw * math.tan(half), 'sight'))
    for d, nm, sub in ((200, 'small and near', 'one width, one distance'), (600, 'big and far', 'three times as wide, three times as far')):
        r = d * math.sin(half)
        s.append(k.moon(ex + d, ey, r))
        s.append(k.label(ex + d, ey + r + 28, nm, anchor='middle') + k.label(ex + d, ey + r + 46, sub, size='sm', anchor='middle'))
    s.append(f'<circle cx="{ex}" cy="{ey}" r="4" {C.fill("ink")}/>' + k.label(ex, ey + 26, 'you', size='sm', anchor='middle', color='ink'))
    s.append(k.arc(ex, ey, 70, -math.degrees(half), math.degrees(half), kind='key'))
    s.append(k.label(ex + 2, ey - 42, 'the same angle', color='key'))
    s.append(k.note(W, H, 'the angle hugely exaggerated · not to scale'))
    return k.svg(W, H, 'Big and far, or small and near',
                 'From your eye, a thin wedge opens out. A small ball close to you just fills it; a ball three times as wide, three times as far away, also just fills it. '
                 'Both look exactly the same size. The angle alone cannot tell you which is which.', '\n'.join(s))


def cusps():
    """Two partial Moons, a crescent and a gibbous one, tilted as they often are. The right line joins the two cusps (the tips of
    the lit part); the wrong line runs from the lit edge to the terminator."""
    W, H = 760, 330
    k = B.Kit('sk3')
    r = 95
    s = []
    for cx, lit, tilt, nm in ((160, 0.3, -28, 'a crescent'), (600, 0.75, 22, 'a gibbous Moon')):
        cy = 150
        sun = -tilt                                     # the lit limb's direction on the screen
        s.append(C.sky_box(k, cx - 140, 20, 280, 260, rx=10))
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#5b6678" stroke-width="1.2" stroke-dasharray="5 4"/>')
        s.append(k.moon(cx, cy, r, sun=sun, lit=lit, rot=sun - 90, rim=False))
        u = (math.cos(math.radians(sun)), -math.sin(math.radians(sun))); p = (-u[1], u[0])
        T, Bt = (cx + r * p[0], cy + r * p[1]), (cx - r * p[0], cy - r * p[1])
        s.append(f'<line x1="{f(T[0])}" y1="{f(T[1])}" x2="{f(Bt[0])}" y2="{f(Bt[1])}" stroke="#d2691e" stroke-width="3" stroke-linecap="round"/>')
        s.append(''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" fill="#d2691e" stroke="#fff" stroke-width="1.2"/>' for x, y in (T, Bt)))
        xt = r * (1 - 2 * lit)
        a, b = (cx + r * u[0], cy + r * u[1]), (cx + xt * u[0], cy + xt * u[1])
        s.append(f'<line x1="{f(a[0])}" y1="{f(a[1])}" x2="{f(b[0])}" y2="{f(b[1])}" stroke="#5b6678" stroke-width="2.4" stroke-dasharray="6 4"/>')
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        s.append(f'<path d="M{f(m[0] - 8)},{f(m[1] - 8)}l16,16M{f(m[0] + 8)},{f(m[1] - 8)}l-16,16" stroke="{NO}" stroke-width="3" stroke-linecap="round"/>')
        s.append(k.label(cx, H - 28, nm, anchor='middle'))
    s.append(k.label(380, 70, 'measure this:', anchor='middle', color='key') + k.label(380, 90, 'cusp to cusp', anchor='middle', color='key'))
    s.append(k.label(380, 190, 'not this: the lit edge', size='sm', anchor='middle') + k.label(380, 207, 'to the terminator', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'orange dots: the cusps, the tips of the lit part · grey dashed line: the wrong one · dashed circle: the dark part'))
    return k.svg(W, H, 'Where to measure a Moon that is not full',
                 'Two Moons that are partly lit: a crescent and a gibbous Moon, both tilted. On each, an orange line joins the two cusps, the tips of the lit part: '
                 'that line is a full diameter of the Moon. A grey dashed line crossed out runs from the lit edge to the terminator, the line between day and night on the Moon: '
                 'that line is shorter than the Moon and changes with the phase.', '\n'.join(s))


def mosaic():
    """The Moon is bigger than one frame: a 3 x 3 grid of overlapping tiles covers it (overlaps shaded). Right: the stitched
    image, with the right-hand middle tile placed a little off (a stitching slip, hugely exaggerated): the limb shows a step."""
    W, H = 760, 330
    k = B.Kit('sk4')
    R, t, ov = 92, 84, 22
    step = t - ov
    s = []
    for i_, cx in enumerate((190, 570)):
        cy = 150
        x0, y0 = cx - (3 * t - 2 * ov) / 2, cy - (3 * t - 2 * ov) / 2
        s.append(C.sky_box(k, cx - 170, 20, 340, 260, rx=10))
        if i_ == 0:
            s.append(k.moon(cx, cy, R))
            for i in (1, 2):
                s.append(f'<rect x="{f(x0 + i * step)}" y="{f(y0)}" width="{ov}" height="{f(3 * t - 2 * ov)}" fill="#d2691e" fill-opacity="0.3"/>'
                         f'<rect x="{f(x0)}" y="{f(y0 + i * step)}" width="{f(3 * t - 2 * ov)}" height="{ov}" fill="#d2691e" fill-opacity="0.3"/>')
            for i in range(3):
                for j in range(3):
                    s.append(f'<rect x="{f(x0 + i * step)}" y="{f(y0 + j * step)}" width="{t}" height="{t}" fill="none" stroke="{LIGHT}" stroke-width="1.3"/>')
            s.append(k.label(cx, H - 30, 'nine tiles, overlapping', anchor='middle'))
            s.append(k.label(cx, H - 12, 'shaded: the overlaps', size='sm', anchor='middle'))
        else:
            sx = 9
            tx, ty = x0 + 2 * step + ov / 2, y0 + step + ov / 2
            tw, th = t - ov / 2, step
            cid, mid = k.id('clip'), k.id('mask')
            s.append(f'<defs><clipPath id="{cid}"><rect x="{f(tx)}" y="{f(ty)}" width="{f(tw + 20)}" height="{f(th)}"/></clipPath>'
                     f'<mask id="{mid}"><rect x="0" y="0" width="{W}" height="{H}" fill="#fff"/><rect x="{f(tx)}" y="{f(ty)}" width="{f(tw + 20)}" height="{f(th)}" fill="#000"/></mask></defs>')
            s.append(f'<g mask="url(#{mid})">{k.moon(cx, cy, R)}</g>')
            s.append(f'<g clip-path="url(#{cid})">{k.moon(cx + sx, cy, R)}</g>')
            s.append(f'<rect x="{f(tx)}" y="{f(ty)}" width="{f(tw)}" height="{f(th)}" fill="none" stroke="{LIGHT}" stroke-width="1" stroke-dasharray="4 3"/>')
            s.append(k.label(cx, H - 30, 'stitched, one tile a little off', anchor='middle') + k.label(cx, H - 12, 'the slip hugely exaggerated', size='sm', anchor='middle'))
    return k.svg(W, H, 'A mosaic of the Moon',
                 'Left: the Moon is wider than one camera frame, so nine frames, called tiles, are taken in a three by three grid. '
                 'Neighboring tiles overlap, shaded, so that the same craters appear in both and the tiles can be lined up. Right: the tiles stitched into one image. '
                 'One tile has been put down slightly off, and the Moon’s edge shows a step there: a stitching error, exaggerated.', '\n'.join(s))


def sagitta():
    """Three points on the bright edge fix the circle. A thin crescent; two points A and B on its bright edge joined by a chord c;
    the point M on the edge halfway between them, a height h above the chord's middle. The center O, the radius R to A, and the
    right triangle with sides c/2 and R - h."""
    W, H = 760, 330
    k = B.Kit('sk5')
    R, cx, cy = 140, 300, 165
    s = [C.sky_box(k, 40, 10, 520, 310, rx=10)]
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="#5b6678" stroke-width="1.2" stroke-dasharray="5 4"/>')
    s.append(k.moon(cx, cy, R, sun=0, lit=0.2, rot=-90, rim=False))
    # the night side as the camera records it: as dark as the sky (the kit's Moon leaves its maria faintly visible there)
    s.append(f'<path d="M{cx - R},{cy}a{R},{R} 0 1,0 {2 * R},0a{R},{R} 0 1,0 {-2 * R},0Z M{cx},{cy - R} A{R},{R} 0 0,1 {cx},{cy + R} A{f(R * 0.6)},{R} 0 0,0 {cx},{cy - R} Z" fill="{C.SKY}" fill-opacity="0.9" fill-rule="evenodd"/>')
    ang = math.radians(48)
    A = (cx + R * math.cos(ang), cy - R * math.sin(ang)); Bp = (cx + R * math.cos(ang), cy + R * math.sin(ang))
    Mx = cx + R; Cx = A[0]
    K = '#f08a32'
    s.append(f'<line x1="{f(A[0])}" y1="{f(A[1])}" x2="{f(Bp[0])}" y2="{f(Bp[1])}" stroke="{K}" stroke-width="2.4"/>')
    s.append(f'<line x1="{f(Cx)}" y1="{cy}" x2="{Mx}" y2="{cy}" stroke="{K}" stroke-width="2.4"/>')
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{f(Cx)}" y2="{cy}" stroke="{LIGHT}" stroke-width="1.4" stroke-dasharray="5 4"/>')
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{f(A[0])}" y2="{f(A[1])}" stroke="{LIGHT}" stroke-width="1.6"/>')
    s.append(f'<path d="M{f(Cx - 10)},{cy}v-10h10" fill="none" stroke="{LIGHT}" stroke-width="1"/>')
    for (x, y), nm, dx, dy in ((A, 'A', 9, -6), (Bp, 'B', 9, 18), ((Mx, cy), 'M', 11, 5), ((cx, cy), 'O', -17, 5)):
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="4.5" fill="{K if nm != "O" else LIGHT}" stroke="#0b1422" stroke-width="1"/>')
        s.append(k.label(x + dx, y + dy, nm, color='white', halo='dark'))
    s.append(k.label(Cx - 10, cy + 70, 'c', anchor='end', color=K, halo='dark', italic=True))
    s.append(k.label((Cx + Mx) / 2, cy - 9, 'h', anchor='middle', color=K, halo='dark', italic=True))
    s.append(k.label((cx + A[0]) / 2 - 12, (cy + A[1]) / 2 - 4, 'R', anchor='end', color='white', halo='dark', italic=True))
    s.append(k.label((cx + Cx) / 2, cy + 19, 'R − h', size='sm', anchor='middle', color='white', halo='dark'))
    s.append(k.label(580, 60, 'A, B, M: three points') + k.label(580, 78, 'on the bright edge', size='sm'))
    s.append(k.label(580, 118, 'c: the chord A to B', color='key'))
    s.append(k.label(580, 148, 'h: from the chord’s', color='key') + k.label(580, 166, 'middle out to M', color='key'))
    s.append(k.label(580, 206, 'O: the center') + k.label(580, 224, 'R: the radius', size='sm'))
    s.append(k.label(580, 262, 'dashed: the dark part', size='sm') + k.label(580, 280, 'you cannot see', size='sm'))
    return k.svg(W, H, 'Three points fix the circle',
                 'A thin crescent Moon. Two points A and B on its bright outer edge are joined by a straight chord of length c. '
                 'Halfway along the edge between them is a third point, M, a height h from the middle of the chord. The Moon’s center O lies on the line through M '
                 'and the middle of the chord. A right triangle joins O, the middle of the chord and A: its sides are half the chord, R minus h, and the radius R.', '\n'.join(s))


def lit_shape(r, k):
    """The lit part of a disc lit on the right, lit fraction k (centred on 0, 0): for the overexposed copies."""
    ex = r * abs(2 * k - 1)
    sweep = 1 if k >= .5 else 0
    return f'M0,{f(-r)} A{r},{r} 0 0,1 0,{f(r)} A{f(ex)},{r} 0 0,{sweep} 0,{f(-r)} Z'


def venuslit():
    """Venus, gibbous, two ways. Left: where to measure, the full width cusp to cusp and the lit width at right angles through the
    middle. Right: the same Venus overexposed: the edge bloats and the terminator washes out. The lit fraction is made up."""
    W, H = 760, 350
    k = B.Kit('sk6')
    r, lit = 92, 0.72
    s = []
    for x0, nm, sub in ((20, 'well exposed', 'measure both widths'), (420, 'overexposed (saturated)', 'a bloated edge, a smeared terminator')):
        s.append(C.sky_box(k, x0, 16, 320, 250, rx=10))
        s.append(k.label(x0 + 160, H - 52, nm, anchor='middle') + k.label(x0 + 160, H - 32, sub, size='sm', anchor='middle'))
    tilt = -20
    cx, cy = 180, 141
    # Venus as the camera sees it: a featureless cream disc (the kit's Venus has cloud bands, which no telescope shows), the
    # terminator a little soft, the night side as black as the sky.
    vb, vg = k.id('vsoft'), k.id('vlimb')
    s.append(f'<defs><filter id="{vb}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6"/></filter>'
             f'<radialGradient id="{vg}" cx="0" cy="0" r="{r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fbf6e6"/><stop offset="0.75" stop-color="#f1e6c6"/><stop offset="1" stop-color="#d9c99d"/></radialGradient></defs>')
    s.append(f'<g filter="url(#{vb})"><path transform="translate({cx},{cy}) rotate({tilt})" d="{lit_shape(r, lit)}" fill="url(#{vg})"/></g>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#5b6678" stroke-width="1" stroke-dasharray="4 4"/>')
    s.append(f'<g transform="translate({cx},{cy}) rotate({tilt})">')
    s.append(f'<line x1="0" y1="{-r}" x2="0" y2="{r}" stroke="#d2691e" stroke-width="3"/>'
             f'<circle cx="0" cy="{-r}" r="4.5" fill="#d2691e" stroke="#fff" stroke-width="1"/><circle cx="0" cy="{r}" r="4.5" fill="#d2691e" stroke="#fff" stroke-width="1"/>')
    xt = -r * (2 * lit - 1)
    s.append(f'<line x1="{f(xt)}" y1="0" x2="{r}" y2="0" stroke="#2f6fc0" stroke-width="3"/><path d="M{f(xt)},-7v14M{r},-7v14" stroke="#2f6fc0" stroke-width="2"/>')
    s.append('</g>')
    s.append(k.label(cx + 120, 44, 'full width', anchor='middle', color='#f08a32', halo='dark') + L(k, cx + 120, 62, 'cusp to cusp', anchor='middle'))
    s.append(k.label(cx - 112, 226, 'lit width', color=BLUE, halo='dark') + L(k, cx - 112, 244, 'at right angles'))
    cx2 = 580
    b1, b2 = k.id('blur'), k.id('blur')
    shp = lit_shape(r, lit)
    s.append(f'<defs><filter id="{b1}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>'
             f'<filter id="{b2}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>')
    s.append(f'<g transform="translate({cx2},{cy}) rotate({tilt})"><g filter="url(#{b1})"><path transform="translate(-10,0) scale(1.14)" d="{shp}" fill="#fff"/></g>'
             f'<g filter="url(#{b2})"><path d="{shp}" fill="#fbfaf5"/></g></g>')
    s.append(f'<circle cx="{cx2}" cy="{cy}" r="{r}" fill="none" stroke="#5b6678" stroke-width="1" stroke-dasharray="4 4"/>')
    s.append(k.note(W, H, 'dashed: the true edge of the disc · the phase is made up'))
    return k.svg(W, H, 'Measuring Venus: its width and its lit width',
                 'Two pictures of the same gibbous Venus. Left, well exposed: an orange line joins the two cusps, the tips of the lit part; it is the full width of the disc. '
                 'A blue line at right angles to it, through the middle, runs from the lit edge to the terminator: that is the lit width. '
                 'Right, overexposed: the disc is a white blob with a glow round it, wider than the real edge, and the terminator is smeared, so neither width can be measured well.', '\n'.join(s))


def jmeasure():
    """One frame of Jupiter and its moons: Jupiter overexposed (a glow), four moons in a line, one distance measured centre to centre,
    and a sign for each side of Jupiter. Positions made up."""
    W, H = 760, 300
    k = B.Kit('sk7')
    y0, cx, cy = 20, 380, 112
    gid = k.id('glow')
    s = [C.sky_box(k, 20, y0, 720, 186, rx=10)]
    s.append(field(k, 20, y0, 720, 186, 9, 11, 1.2))
    s.append(f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#fff"/><stop offset=".38" stop-color="#fff"/><stop offset=".55" stop-color="#f1e6cc" stop-opacity=".55"/><stop offset="1" stop-color="#f1e6cc" stop-opacity="0"/></radialGradient></defs>')
    s.append(f'<line x1="36" y1="{cy + 3}" x2="724" y2="{cy - 3}" stroke="#3a4558" stroke-width="1" stroke-dasharray="3 5"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="34" fill="url(#{gid})"/>')
    for dx, T in ((-262, 5200), (64, 6000), (150, 5600), (236, 5000)):
        s.append(k.star(cx + dx, cy - dx * 3 / 688, 2.6, temp=T, glow=2.6))
    mx, my = cx - 262, cy + 262 * 3 / 688
    s.append(f'<line x1="{cx}" y1="{cy}" x2="{f(mx + 4)}" y2="{f(my)}" stroke="#f08a32" stroke-width="2.4"/><circle cx="{cx}" cy="{cy}" r="3" fill="#f08a32"/>')
    s.append(k.label(cx - 130, cy - 18, 'centre to centre', anchor='middle', color='#f08a32', halo='dark'))
    s.append(L(k, cx, cy + 58, 'Jupiter, overexposed', anchor='middle') + L(k, cx, cy + 76, '(its centre is still the middle of the glow)', anchor='middle'))
    s.append(L(k, mx, cy + 26, 'a moon', anchor='middle'))
    s.append(k.arrow(cx - 30, 242, 120, 242, 'ink') + k.arrow(cx + 30, 242, 640, 242, 'ink'))
    s.append(k.label(cx - 40, 268, '−: this side', anchor='end') + k.label(cx + 40, 268, '+: this side'))
    s.append(k.label(cx, 230, 'you choose which side is +', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'positions made up · not to scale'))
    return k.svg(W, H, 'Measuring a moon’s distance from Jupiter',
                 'A dark strip of sky. In the middle, Jupiter is a white blob with a glow round it: an exposure long enough to show the moons overexposes the planet. '
                 'Four faint dots, the moons, lie close to a straight line through Jupiter, one on one side and three on the other. An orange line runs from the centre of Jupiter to the centre of one moon: '
                 'that length is the moon’s distance from Jupiter. Below, one side of Jupiter is marked plus and the other minus.', '\n'.join(s))


STARS = [(34, 30, 2), (62, 170, 1), (90, 92, 1), (118, 214, 2), (150, 46, 1), (178, 150, 0), (206, 228, 1), (232, 80, 2), (258, 190, 1), (264, 124, 0), (48, 248, 1), (214, 18, 0)]


def blink():
    """Two frames of the same star field taken some minutes apart: every star is in the same place, one dot is not. Made up."""
    W, H = 760, 330
    k = B.Kit('sk8')
    ast = ((150, 118), (171, 108))
    s = []
    for i, x0 in enumerate((40, 440)):
        s.append(C.sky_box(k, x0, 16, 280, 260, rx=8))
        for x, y, m in STARS:
            s.append(k.star(x0 + x, 16 + y, (1.4, 2.0, 2.8)[m], temp=(4200, 6500, 9000)[(x + y) % 3], glow=2.6))
        ax, ay = ast[i]
        s.append(k.star(x0 + ax, 16 + ay, 1.7, temp=5600, glow=2.6))
        s.append(k.label(x0 + 140, H - 28, f'frame {i + 1}', anchor='middle') + k.label(x0 + 140, H - 10, ('first', 'some minutes later')[i], size='sm', anchor='middle'))
    s.append(k.ray(338, 146, 422, 146, 'ink', head='both') + k.label(380, 132, 'blink', anchor='middle'))
    return k.svg(W, H, 'Blinking two frames',
                 'Two square frames of the same patch of sky, taken some minutes apart, side by side. The same pattern of stars appears in both, '
                 'in the same places. One dot is in a slightly different place in the second frame: the thing that moved. Flicking back and forth between the frames makes it jump.', '\n'.join(s))


def apside():
    """Side view: Chile far south, North Carolina far north; the asteroid; far stars. Each site sees it against different stars."""
    W, H = 760, 330
    k = B.Kit('sk9')
    ex, ey, er = 90, 170, 54
    mx, my = 360, 170
    bx = 600
    aN, aS = math.radians(42), math.radians(-34)
    N = (ex + er * math.cos(aN), ey - er * math.sin(aN)); S_ = (ex + er * math.cos(aS), ey - er * math.sin(aS))
    s = [k.earth(ex, ey, er, map=False) + k.label(ex, ey + er + 22, 'Earth', size='sm', anchor='middle', color='ink')]
    labs = []
    for (ox, oy), c, nm, dy in ((N, NORTH, 'North Carolina', -14), (S_, SOUTH, 'Chile', 24)):
        ty = oy + (my - oy) * (bx - ox) / (mx - ox)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{bx}" y2="{f(ty)}" {C.stroke(c, 1.5)}/>')
        s.append(site(ox, oy, c))
        labs.append(k.label(ox + 8, oy + dy, nm, size='sm', color=c))
    s += labs
    for i in range(8):
        s.append(k.star(bx + 6 + (i % 2) * 10, 36 + i * 36, 2.4, temp=7000, glow=0))
    s.append(k.label(bx + 10, H - 9, 'far stars', size='sm', anchor='middle'))
    s.append(k.asteroid(mx, my, 7, sun=90) + k.label(mx, my - 16, 'the asteroid', anchor='middle'))
    x0, y0, w, h = 640, 60, 112, 200
    s.append(C.sky_box(k, x0, y0, w, h, rx=8))
    for (dx, dy, m) in ((18, 22, 1), (90, 40, 2), (30, 150, 0), (92, 140, 1), (60, 56, 0), (14, 112, 2)):
        s.append(k.star(x0 + dx, y0 + dy, (1.2, 1.7, 2.3)[m], temp=6500, glow=2.6))
    cx_ = x0 + w / 2
    s.append(k.star(cx_, y0 + 118, 2.2, temp=5600, glow=2.6) + f'<circle cx="{f(cx_)}" cy="{y0 + 118}" r="6" fill="none" stroke="{NORTH}" stroke-width="1.5"/>')
    s.append(f'<circle cx="{f(cx_)}" cy="{y0 + 82}" r="6" fill="none" stroke="#c9d3df" stroke-width="1.3" stroke-dasharray="3 2"/>')
    s.append(L(k, cx_, y0 + h - 24, 'ringed: from NC', anchor='middle') + L(k, cx_, y0 + h - 8, 'dashed: Chile', anchor='middle'))
    s.append(k.label(cx_, y0 - 9, 'lined up on the stars', size='sm', anchor='middle'))
    s.append(k.label(10, H - 9, 'side view, north up · not to scale', size='sm'))
    return k.svg(W, H, 'The asteroid from Chile and from North Carolina',
                 'A side view, north up. The Earth on the left, with North Carolina far north and Chile far south. The asteroid in the middle, far stars to the right. '
                 'The line of sight from North Carolina through the asteroid reaches the stars lower than the line from Chile. An inset shows the two frames lined up on the stars: '
                 'the asteroid from North Carolina, and a dashed circle for the asteroid from Chile at the same moment, a little higher among the same stars.', '\n'.join(s))


def aptracks():
    """The two sites' frames lined up on the stars: the asteroid's track as each site saw it, a dot per frame with its time. The
    shift joins the two positions at the SAME instant; a site with no frame at that instant is read between its two nearest frames."""
    W, H = 760, 330
    k = B.Kit('sk10')
    s = [C.sky_box(k, 20, 16, 720, 270, rx=10)]
    for (x, y, m) in ((64, 70, 1), (300, 215, 0), (470, 252, 2), (560, 200, 0), (705, 150, 1), (240, 60, 0), (700, 260, 2), (420, 40, 1)):
        s.append(k.star(x, y, (1.3, 1.8, 2.4)[m], temp=6500, glow=2.6))
    def pos(t, off): return (110 + 34 * t, 196 - 7 * t - off)
    for t in (0, 4, 8, 12, 16):
        x, y = pos(t, 0)
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" fill="{NORTH}"/>' + k.label(x, y + 22, f':{t:02d}', size='sm', anchor='middle', color=NORTH, halo=False))
    for t in (2, 6, 10, 14):
        x, y = pos(t, 58)
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="5" fill="none" stroke="{BLUE}" stroke-width="2"/>' + k.label(x, y - 12, f':{t:02d}', size='sm', anchor='middle', color=BLUE, halo=False))
    xa, ya = pos(8, 0); xb, yb = pos(8, 58)
    s.append(f'<path d="M{f(xb - 6)},{f(yb - 6)}l12,12M{f(xb + 6)},{f(yb - 6)}l-12,12" stroke="{BLUE}" stroke-width="2.4"/>')
    s.append(f'<line x1="{f(xa)}" y1="{f(ya - 6)}" x2="{f(xb)}" y2="{f(yb + 7)}" stroke="#f08a32" stroke-width="2.6"/>')
    s.append(k.label(xa + 14, (ya + yb) / 2 + 6, 'the shift, at :08', color='#f08a32', halo='dark'))
    s.append(k.label(xb, 38, ':08, halfway between :06 and :10', size='sm', anchor='middle', color=BLUE, halo=False)
             + f'<line x1="{f(xb)}" y1="44" x2="{f(xb)}" y2="{f(yb - 10)}" stroke="{BLUE}" stroke-width="1" stroke-dasharray="2 3"/>')
    s.append(k.label(36, 258, 'filled dots: one site’s frames', size='sm', color=NORTH, halo=False)
             + k.label(36, 276, 'open dots: the other site’s frames', size='sm', color=BLUE, halo=False))
    s.append(k.note(W, H, 'minutes made up · the shift and the motion hugely exaggerated'))
    return k.svg(W, H, 'Two tracks, one instant',
                 'The two sites’ frames, lined up on the stars, drawn on top of each other. The asteroid crawls across both in the same direction, so each site gives a track of dots, '
                 'one per frame, each labelled with the minute it was taken. The two tracks are parallel and a little apart. The frames from the two sites were not taken at exactly '
                 'the same minutes, so to compare the same instant, a point is marked on the second track between its two nearest frames, in proportion to the time. '
                 'The shift is the short line between that point and the first site’s dot at the same instant.', '\n'.join(s))


def apmap():
    """Kepler's map with no scale bar: the Earth's orbit, the asteroid's orbit, the Earth–asteroid distance known in AU from the
    orbit; the parallax gives the same distance in km; the ratio is the AU in km."""
    W, H = 760, 320
    k = B.Kit('sk11')
    cx, cy = 230, 160
    rE = 78
    th = math.radians(18)
    E = (cx + rE * math.cos(th), cy - rE * math.sin(th))
    A = (cx + 128 * math.cos(th + 0.12), cy - 128 * math.sin(th + 0.12))
    s = [k.orbit(cx, cy, rE), k.orbit(cx - 22, cy + 6, 150, ry=128)]
    s.append(k.sun(cx, cy, 15) + k.label(cx, cy + 33, 'Sun', size='sm', anchor='middle', color='ink'))
    s.append(k.ray(cx, cy, *E, 'guide'))
    s.append(k.label((cx + E[0]) / 2 - 4, (cy + E[1]) / 2 - 10, '1 AU', size='sm', anchor='middle', color='ink'))
    s.append(k.ray(*E, *A, 'key', head='none', width=3))
    s.append(k.earth(*E, 8, lat=90, sun=C.deg(E, (cx, cy))) + k.asteroid(*A, 5, sun=C.deg(A, (cx, cy))))
    s.append(k.label(E[0] + 10, E[1] + 24, 'Earth', size='sm', color='ink') + k.label(A[0] - 12, A[1] - 6, 'asteroid', size='sm', anchor='end', color='ink'))
    tx = 468
    s.append(k.label(tx, 62, 'Earth to the asteroid, that night:'))
    s.append(k.label(tx, 88, 'in AU: from its orbit (given in class)', size='sm', color='ink'))
    s.append(k.label(tx, 112, 'in km: from the parallax (you measure it)', size='sm', color='ink'))
    s.append(k.label(tx, 162, 'so one AU in km is'))
    s.append(k.label(tx, 188, 'the same distance in km,', size='sm', color='ink') + k.label(tx, 210, 'divided by the same distance in AU', size='sm', color='ink'))
    c2 = ((E[0] + A[0]) / 2 + 60, (E[1] + A[1]) / 2 + 20); e = ((E[0] + A[0]) / 2 + 8, (E[1] + A[1]) / 2 + 4)
    s.append(k.path(f'M{tx - 10},140 C{tx - 70},140 {f(c2[0])},{f(c2[1])} {f(e[0])},{f(e[1])}', 'ink', end=(e[0], e[1], C.deg(c2, e))))
    s.append(k.label(10, H - 9, 'seen from above the North Pole · not to scale · orbits simplified', size='sm'))
    return k.svg(W, H, 'A map of the solar system without a scale bar',
                 'Seen from above: the Sun, the Earth’s orbit, and the oval orbit of an asteroid outside it, with the Earth and the asteroid near each other. '
                 'The asteroid’s orbit gives the Earth-to-asteroid distance on any night in astronomical units, but not in kilometres. '
                 'The parallax gives the same distance in kilometres. Dividing the one by the other gives the length of one astronomical unit in kilometres.', '\n'.join(s))


def filters():
    """One made-up planet, three filters: through each filter the camera records only brightness, a gray picture. The band and the
    spot are bright through one filter and dark through another. Combined as red, green and blue, the three grays give the colors.
    The colors are made up (not Jupiter's); only the idea matters."""
    W, H = 760, 300
    k = B.Kit('sk13')
    BODY, BAND, SPOT = (232, 214, 170), (170, 92, 58), (120, 170, 230)
    s = []
    r = 62
    def planet(cx, cy, idx):
        g = (lambda c: f'rgb({c[idx]},{c[idx]},{c[idx]})') if idx is not None else (lambda c: f'rgb({c[0]},{c[1]},{c[2]})')
        cid, lid = k.id('clip'), k.id('limb')
        s.append(f'<defs><clipPath id="{cid}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>'
                 f'<radialGradient id="{lid}"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></radialGradient></defs>')
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{g(BODY)}"/>')
        s.append(f'<g clip-path="url(#{cid})"><rect x="{cx - r}" y="{cy - 16}" width="{2 * r}" height="18" fill="{g(BAND)}"/>'
                 f'<rect x="{cx - r}" y="{cy + 22}" width="{2 * r}" height="8" fill="{g(BAND)}"/>'
                 f'<ellipse cx="{cx + 18}" cy="{cy + 10}" rx="15" ry="9" fill="{g(SPOT)}"/></g>')
        s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#{lid})"/>')
    names = (('red filter', '#d9534f'), ('green filter', '#3c9a5f'), ('blue filter', '#3f78c4'))
    for i, (nm, c) in enumerate(names):
        cx = 92 + i * 165
        s.append(C.sky_box(k, cx - 80, 22, 160, 196, rx=10))
        planet(cx, 112, i)
        s.append(f'<rect x="{cx - 46}" y="190" width="92" height="18" rx="9" fill="{c}"/>' + k.label(cx, 204, nm, size='sm', anchor='middle', color='white', halo=False))
    cx = 640
    s.append(C.sky_box(k, cx - 92, 22, 184, 196, rx=10))
    planet(cx, 112, None)
    s.append(L(k, cx, 204, 'combined', anchor='middle'))
    s.append(k.arrow(92 + 2 * 165 + 86, 120, cx - 98, 120, 'ink'))
    s.append(k.label(257, 244, 'what the camera records: three gray pictures', size='sm', anchor='middle'))
    s.append(k.label(cx, 244, 'red + green + blue', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'a made-up planet, not Jupiter · colors made up'))
    return k.svg(W, H, 'Three filters, three gray pictures, one color picture',
                 'A made-up striped planet photographed three times. Through the red filter its dark band looks fairly bright and its spot dark; '
                 'through the blue filter the band is dark and the spot bright; through the green filter both are in between. Each picture is only shades of gray. '
                 'On the right the three grays are put back together, the red-filter picture shown in red, the green in green and the blue in blue, and the colors reappear.', '\n'.join(s))


def fringe():
    """Three single-color copies of a planet on black, added (screen). Lined up they make one disc; shifted, every edge gets a red
    fringe on one side and a blue one on the other: color that comes from the camera, not the planet."""
    W, H = 760, 270
    k = B.Kit('sk14')
    r = 70
    s = []
    for cx, d, nm in ((190, 0, 'lined up'), (570, 9, 'shifted a few pixels')):
        s.append(f'<rect x="{cx - 170}" y="18" width="340" height="200" rx="10" fill="#000"/>')
        s.append('<g style="isolation:isolate">' + ''.join(f'<circle cx="{cx + dx}" cy="118" r="{r}" fill="{c}" style="mix-blend-mode:screen"/>' for dx, c in ((d, '#ff0000'), (0, '#00ff00'), (-d, '#0000ff'))) + '</g>')
        s.append(k.label(cx, 244, nm, anchor='middle'))
    s.append(k.label(570 + r + 18, 72, 'red rim', size='sm', color='#ff8a7a', halo=False) + k.label(570 - r - 18, 72, 'blue rim', size='sm', anchor='end', color='#8fb0ff', halo=False))
    s.append(k.note(W, H, 'the shift exaggerated'))
    return k.svg(W, H, 'Lined up, and not lined up',
                 'Left: the red, green and blue pictures of a planet lie exactly on top of each other, and the planet comes out one even color. '
                 'Right: the three pictures are shifted a little against each other, as happens if they are not lined up. '
                 'Now one edge of the planet has a red rim and the opposite edge a blue one, with other colors where only two of the three overlap: '
                 'colors made by the shift, not by the planet.', '\n'.join(s))


def timeline():
    """The observing project's dates, 1 April to 7 May 2027 (the Tuesday/Thursday schedule; redrawn 2026-12-15), with the Moon's phases (new 6 Apr, first quarter 13/14 Apr, full 20 Apr,
    last quarter 28 Apr, new 6 May: computed with astropy for the instructor notes) and the Moon's lit fraction, roughly."""
    W, H = 760, 360
    k = B.Kit('sk15')
    x0, x1, y = 40, 730, 150
    d0, d1 = 1, 37
    X = lambda d: x0 + (d - d0) / (d1 - d0) * (x1 - x0)
    s = [k.ray(x0, y, x1, y, 'line')]
    s.append(''.join(f'<line x1="{f(X(d))}" y1="{y - (5 if (d - 1) % 7 == 0 else 3)}" x2="{f(X(d))}" y2="{y + (5 if (d - 1) % 7 == 0 else 3)}" {C.stroke("ink", 1 if (d - 1) % 7 == 0 else 0.7)}/>' for d in range(d0, d1 + 1)))
    for d, lab in ((1, '1 Apr'), (8, '8'), (15, '15'), (22, '22'), (29, '29'), (36, '6 May')):
        s.append(k.label(X(d), y + 22, lab, size='xs', anchor='middle'))
    s.append(f'<rect x="{f(X(8))}" y="{y - 14}" width="{f(X(29.5) - X(8))}" height="10" rx="3" fill="#d2691e" fill-opacity="0.35"/>')
    s.append(k.label((X(8) + X(29.5)) / 2, y + 42, '↑ your images are taken in here (you choose when it ends)', size='sm', anchor='middle', color='key'))
    ev = ((1, 'begin', 'Thu 1'), (6, 'proposal due', 'Tue 6'), (8, 'requests in', 'Thu 8'), (15, 'images back?', 'Thu 15'), (34, 'talks', 'Tue 4 May'))
    for i, (d, a, b) in enumerate(ev):
        yy = 62 if i % 2 == 0 else 92
        s.append(k.ray(X(d), yy + 6, X(d), y - 16 if 8 <= d <= 29 else y, 'guide') + f'<circle cx="{f(X(d))}" cy="{y}" r="4" {C.fill("ink")}/>')
        an, dx = ('end', 4) if d == 6 else ('middle', 0)     # the proposal's label sits to the left of its day, clear of the next day's line
        s.append(k.label(X(d) + dx, yy - 12, b, size='sm', anchor=an) + k.label(X(d) + dx, yy + 4, a, anchor=an))
    base, top = 322, 268
    pts = []
    for i in range(0, 321):
        d = d0 + i * (d1 - d0) / 320
        kk = (1 - math.cos(2 * math.pi * (d - 6.99) / 29.53)) / 2
        pts.append((X(d), base - kk * (base - top)))
    s.append(f'<path d="{C.pp(pts)}" {C.stroke("muted", 1.6)}/>')
    s.append(f'<line x1="{x0}" y1="{base}" x2="{x1}" y2="{base}" {C.stroke("muted", 0.6)}/>')
    s.append(k.label(x0, base + 18, 'the Moon’s lit part, roughly: low means dark nights', size='sm'))
    for d, kk, right, lab in ((6.99, 0, True, 'new'), (13.95, .5, True, 'first quarter'), (20.93, 1, True, 'full'), (28.84, .5, False, 'last quarter'), (36.45, 0, True, 'new')):
        s.append(k.moon(X(d), 222, 11, sun=0 if right else 180, lit=kk if kk < 1 else None) if kk < 1 else k.moon(X(d), 222, 11))
        s.append(k.label(X(d), 254, lab, size='sm', anchor='middle'))
    return k.svg(W, H, 'The project’s weeks and the Moon',
                 'A time line from 1 April to 7 May 2027. Above it, the project’s dates: the project begins on Thursday 1 April, the proposal is due Tuesday 6 April, '
                 'requests go in on Thursday 8 April, the class checks the images on Thursday 15 April, and the groups present on Tuesday 4 May. '
                 'Below it, the Moon: new on 6 April, first quarter on 13 April, full on 20 April, last quarter on 28 April, new again on 6 May, '
                 'and a curve of how much of the Moon is lit, highest at full Moon. Your images are taken between 8 April and the date your request is canceled.', '\n'.join(s))


for name, fn in (('sk_sagitta', sagitta), ('sk_mosaic', mosaic), ('sk_flow', flow), ('sk_pixels', pixels), ('sk_wedge', wedge), ('sk_cusps', cusps),
                 ('sk_venuslit', venuslit), ('sk_jmeasure', jmeasure), ('sk_blink', blink), ('sk_apside', apside), ('sk_aptracks', aptracks),
                 ('sk_apsquare', lambda: tsquare('sk12', 'the asteroid', ('Chile', 'North Carolina'))), ('sk_apmap', apmap),
                 ('sk_filters', filters), ('sk_fringe', fringe), ('sk_timeline', timeline)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('skynet figures written')
