"""Figures for guide/eclipse-timing.html (and eclipse-shape): the Earth's shadow from the side, and as seen from the Earth.
Geometry is computed, not drawn by eye: tangent lines to the Sun and the Earth, umbra/penumbra widths at the Moon's distance in the
real proportions (umbra about 2.7 Moon diameters, penumbra about 4.6), the Sun shrunk and brought close so it fits (not to scale).
Drawn with the figure kit (bodies.py; the rules are in FIGURES.md). Two pieces the kit does not have yet are built here in its style:
the reddened Moon in the umbra (copper) and the zoom inset (zoom_box). The figures in "Dig deeper" blocks (chord, penradius, p1u3)
sit in a narrow side column on wide screens, so they are drawn narrow, with larger labels."""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f


# ------------------------------------------------------------------ local pieces (candidates for the kit)
def copper(k, x, y, r, clip=None, centre=None):
    """The Moon in the umbra: a copper-red veil over a Moon already drawn at (x, y, r), darker toward the shadow's centre.
    clip: (cx, cy, R) of the umbra on a face-on view (only the part of the Moon inside it is reddened); None: the whole disc.
    centre: (cx, cy, R) for the darkening (default: the Moon itself)."""
    gx, gy, gr = centre or (x, y, r * 1.3)
    gid = k.id('cu'); s = '<g class="kb"><defs>'
    s += (f'<radialGradient id="{gid}" gradientUnits="userSpaceOnUse" cx="{f(gx)}" cy="{f(gy)}" r="{f(gr)}">'
          '<stop offset="0" stop-color="#4e180b" stop-opacity="0.9"/><stop offset="0.6" stop-color="#7c2d14" stop-opacity="0.82"/>'
          '<stop offset="1" stop-color="#b3552b" stop-opacity="0.72"/></radialGradient>')
    att = ''
    if clip:
        cid = k.id('ucl'); s += f'<clipPath id="{cid}"><circle cx="{f(clip[0])}" cy="{f(clip[1])}" r="{f(clip[2])}"/></clipPath>'
        att = f' clip-path="url(#{cid})"'
    s += f'</defs><circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{gid})"{att}/>'
    return s + '</g>'


def greyed(k, x, y, r, clip=None, amount=0.2):
    """The Moon in the penumbra: a faint grey veil (only where it is inside clip = (cx, cy, R), if given)."""
    att = s = ''
    if clip:
        cid = k.id('pcl'); s = f'<defs><clipPath id="{cid}"><circle cx="{f(clip[0])}" cy="{f(clip[1])}" r="{f(clip[2])}"/></clipPath></defs>'
        att = f' clip-path="url(#{cid})"'
    return f'<g class="kb">{s}<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#0d1118" fill-opacity="{amount}"{att}/></g>'


def face_moon(k, x, y, r, umb, pen):
    """A full Moon seen from the Earth, inside the Earth's shadow seen face-on: greyed where it is in the penumbra, copper where it
    is in the umbra (umb, pen: (cx, cy, R))."""
    return (k.moon(x, y, r) + greyed(k, x, y, r, pen) + copper(k, x, y, r, umb, (umb[0], umb[1], umb[2] * 1.05)))


def shadow_face(k, cx, cy, ru, rp):
    """The Earth's shadow face-on: the penumbra and the umbra in the same colours as on the side views, with their edges."""
    return (f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(rp)}" {B.paint("fill", "pen")}/>'
            f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(ru)}" {B.paint("fill", "umb")}/>'
            f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(rp)}" {B._stroke("faint", 0.8)}/>')


def edges(k, cx, cy, ru, rp):
    """The two shadow edges drawn again on top of the Moons, so they show where they cross a Moon."""
    return (f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(ru)}" {B._stroke("guide", 1)}/>'
            f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(rp)}" {B._stroke("guide", 1)}/>')


def zoom_box(k, x0, y0, x1, y1, kind='guide'):
    return k.path(f'M{f(x0)},{f(y0)}H{f(x1)}V{f(y1)}H{f(x0)}Z', kind)


# ------------------------------------------------------------------ the figures
def side():
    """Side view, two panels from ONE geometry (true tangent lines to the Sun and the Earth): above, the whole line-up with a box round
    the region behind the Earth; below, that box magnified, where the umbra, the penumbra, the Moon and the two nearly parallel lines
    from the Sun's top edge (an Earth width apart) can be read."""
    S = 0.76                                       # the old 1000-wide drawing, scaled to the guides' 760
    W = 760
    k = B.Kit('fs1')
    xs, R = 84*S, 72*S; xe, r = 830*S, 22*S; xm = 948*S; xr = 992*S; cy = 120*S
    D = xe - xs
    # the Moon drawn exactly as wide as the umbra narrows between the Earth and the Moon, so that the picture shows
    # Earth = umbra + one Moon (the ratio itself is not the real one: the Earth here is 2.8 Moons across, not 3.7)
    rd = (R - r) / D * (xm - xe)
    def tangent(inner, sg):
        nx = (R + r) / D if inner else (R - r) / D
        n = (nx, sg * math.sqrt(1 - nx * nx))
        p1 = (xs + R * n[0], cy + R * n[1]); p2 = (xe - r * n[0], cy - r * n[1]) if inner else (xe + r * n[0], cy + r * n[1])
        return p1, p2
    def y_at(ln, x): (x1, y1), (x2, y2) = ln; return y1 + (y2 - y1) * (x - x1) / (x2 - x1)
    ot, ob, it_, ib = tangent(False, -1), tangent(False, 1), tangent(True, -1), tangent(True, 1)
    bx0, bx1, bh = xe - 64*S, xr, 48*S
    kz = 3.5; X0 = (W - (bx1 - bx0) * kz) / 2; Y0 = 250*S + bh * kz + 30*S
    def Z(x, y): return X0 + (x - bx0) * kz, Y0 + (y - cy) * kz
    H = int(Y0 + bh * kz + 40*S)
    s = []
    # ---- overview: the shadow from the kit's tangent lines, the Sun, the Earth
    s.append(k.shadow(xs, cy, R, xe, cy, r, xr - xe, rays=True))
    s.append(k.sun(xs, cy, R, glow=False) + k.label(xs, cy + R + 20, 'Sun', anchor='middle'))
    s.append(k.earth(xe, cy, r, sun=180))
    s.append(k.label(xe - 4, cy + r + 15, 'Earth', size='sm', anchor='middle', color='ink'))
    s.append(k.ray(xm, cy - 46, xm, cy + 46, 'orbit'))
    s.append(zoom_box(k, bx0, cy - bh, bx1, cy + bh))
    s.append(k.label(14, cy + R + 44, 'not to scale: the real Sun is 109 times the Earth’s width and 23,000 Earth widths away', size='sm'))
    # ---- the magnified panel
    zx0, zy0 = Z(bx0, cy - bh); zx1, zy1 = Z(bx1, cy + bh)
    s.append(k.ray(bx0, cy + bh, zx0, zy0, 'guide') + k.ray(bx1, cy + bh, zx1, zy0, 'guide'))
    cid = k.id('zc')
    s.append(f'<defs><clipPath id="{cid}"><rect x="{f(zx0)}" y="{f(zy0)}" width="{f(zx1 - zx0)}" height="{f(zy1 - zy0)}"/></clipPath></defs>')
    s.append(f'<rect x="{f(zx0)}" y="{f(zy0)}" width="{f(zx1 - zx0)}" height="{f(zy1 - zy0)}" {B.paint("fill", "paper")}/>')
    s.append(f'<g clip-path="url(#{cid})">')
    sx_, sy_ = Z(xs, cy)
    s.append(k.shadow(sx_, sy_, R * kz, *Z(xe, cy), r * kz, (xr - xe) * kz, rays=True))
    ex, ey = Z(xe, cy)
    s.append(k.earth(ex, ey, r * kz, sun=180, lat=12, lon=-20))
    mx, _ = Z(xm, cy)
    s.append(k.ray(mx, zy0, mx, zy1, 'orbit'))
    for dy in (-34*S, 0, 34*S):
        _, my = Z(xm, cy + dy)
        if dy: s.append(k.moon(mx, my, rd * kz, top=True, sun=180) + greyed(k, mx, my, rd * kz, amount=0.12))
        else: s.append(k.moon(mx, my, rd * kz, top=True) + copper(k, mx, my, rd * kz))
    # Earth = umbra + one Moon: dotted lines level with the Earth's top and bottom, and the two half-Moon gaps at the Moon
    for yy in (cy - r, cy + r):
        a1 = Z(xe, yy); a2 = Z(xm + 18*S, yy); s.append(k.ray(a1[0], a1[1], a2[0], a2[1], 'guide'))
    s.append('</g>')
    s.append(zoom_box(k, zx0, zy0, zx1, zy1, 'faint'))
    gx = Z(xm + 12*S, cy)[0]
    for y0, y1 in ((cy - r, y_at(ot, xm)), (y_at(ob, xm), cy + r)):
        _, ga = Z(xm, y0); _, gb = Z(xm, y1)
        s.append(k.bracket(gx, ga, gx, gb, off=0, label='½ Moon', lo=30, size='sm'))
    ux, uy = Z(xe + 40*S, cy)
    s.append(k.label(ux, uy + 5, 'umbra', color='white', halo='dark'))
    for dy in (-30*S, 34*S):
        px_, py_ = Z(xe + 40*S, cy + dy); s.append(k.label(px_, py_ + (0 if dy < 0 else 6), 'penumbra'))
    s.append(k.label(mx - rd * kz - 8, Z(xm, cy)[1] + 5, 'eclipsed Moon', size='sm', anchor='end', color='white', halo='dark'))
    s.append(k.label(mx - 8, zy0 + 18, 'the Moon’s path', size='sm', anchor='end'))
    s.append(k.label(zx0 + 8, zy1 - 10, 'magnified', size='sm'))
    hu, hp = (y_at(ob, xm) - y_at(ot, xm)) / 2 / rd, (y_at(it_, xm) - y_at(ib, xm)) / 2 / rd
    return k.svg(W, H, 'The Earth\'s shadow seen from the side',
                 'Above: the Sun, the Earth and the lines that graze both. Below, magnified: the umbra narrowing behind the Earth, the penumbra widening around it, the Moon\'s path crossing both, with the Moon reddened in the umbra and greyed a little in the penumbra, and at the Moon the umbra pulled in by half a Moon from the Earth\'s top and bottom.',
                 '\n'.join(s)), hu, hp


def face(hu_m, hp_m):
    """As seen from the Earth: the shadow's cross-section at the Moon, the Moon at the four contacts, labels outside."""
    W, H = 760, 400
    k = B.Kit('fs2')
    cx, cy, rm = 380, 200, 32
    ru, rp = hu_m * rm, hp_m * rm
    yoff = 12                                  # the Moon passes a little off center
    my = cy + yoff
    half = math.sqrt(ru**2 - yoff**2)
    u1 = cx + half + rm; u2 = cx + half - rm; u3 = cx - half + rm; u4 = cx - half - rm
    umb, pen = (cx, cy, ru), (cx, cy, rp)
    s = [shadow_face(k, cx, cy, ru, rp)]
    s.append(k.ray(cx + rp + 60, my, cx - rp - 60, my, 'orbit'))
    for x in (u1, u2, u3, u4): s.append(face_moon(k, x, my, rm, umb, pen))
    s.append(edges(k, cx, cy, ru, rp))
    top, bot = cy - rp - 18, cy + rp + 30
    for x, lab, up in ((u1, 'U1', True), (u3, 'U3', True), (u2, 'U2', False), (u4, 'U4', False)):
        y = top if up else bot
        s.append(k.ray(x, my - rm if up else my + rm, x, y + (6 if up else -16), 'guide'))
        s.append(k.label(x, y, lab, anchor='middle'))
    ax = min(cx - rp, u4 - rm) - 14
    s.append(k.arrow(ax, my, ax - 50, my) + k.label(ax, my + 22, 'the Moon moves', size='sm', anchor='end'))
    s.append(k.label(cx, cy - ru + 22, 'umbra', anchor='middle', color='white', halo='dark'))
    s.append(k.label(cx + rp * 0.62, cy - rp * 0.8, 'penumbra'))
    yb = bot + 22
    s.append(k.bracket(u1 - rm, yb, u2 - rm, yb, off=0, label='U1 → U2: the leading edge moves one Moon diameter', lo=18))
    yt = top - 28
    s.append(k.bracket(u3 - rm, yt, u1 - rm, yt, off=0, label='U1 → U3: the leading edge crosses the whole umbra', lo=14))
    s.append(k.note(W, H, 'not to scale'))
    return k.svg(W, H, 'The four contacts of the Moon with the umbra',
                 'Looking from the Earth: the dark round umbra inside the paler penumbra. The Moon moves from right to left; it is drawn at first contact, the start of totality, the end of totality and last contact, coppery where it is inside the umbra.',
                 '\n'.join(s))


def taper():
    """Why the shadow at the Moon is one Moon diameter narrower than the Earth."""
    W, H = 760, 304
    k = B.Kit('fs3')
    xe, cy, re = 120, 140, 74
    xm = 560; ang = math.radians(6.5)          # exaggerated: the Sun's angular diameter is really 0.53 degrees
    gap = (xm - xe) * math.tan(ang) / 2         # each edge moves in by this much
    top0, bot0 = cy - re, cy + re
    top1, bot1 = top0 + gap, bot0 - gap
    s = [f'<path d="M{xe},{top0} L{xm},{f(top1)} L{xm},{f(bot1)} L{xe},{bot0} Z" {B.paint("fill", "umb")}/>']
    s.append(k.ray(xe, top0, xm + 10, top0, 'guide') + k.ray(xe, bot0, xm + 10, bot0, 'guide'))
    s.append(k.ray(xe, top0, xm, top1, 'light', head='none') + k.ray(xe, bot0, xm, bot1, 'light', head='none'))
    s.append(k.earth(xe, cy, re, sun=180, lat=12, lon=-20))
    s.append(k.label(xe, cy + re + 22, 'Earth', anchor='middle'))
    s.append(k.label((xe + xm) / 2, cy + 5, 'umbra', anchor='middle', color='white', halo='dark'))
    # the two gaps at the Moon's distance, and one Moon beside them of the same total size
    for y0, y1 in ((top0, top1), (bot1, bot0)):
        s.append(k.bracket(xm + 14, y0, xm + 14, y1, off=0))
    s.append(k.label(xm + 26, (top0 + top1) / 2 + 5, 'gap', size='sm') + k.label(xm + 26, (bot0 + bot1) / 2 + 5, 'gap', size='sm'))
    # the Moon itself, at the end of the distance (in the umbra: eclipsed), and its width beside it: the two gaps together
    rM = gap
    mx = xm - rM - 4
    s.append(k.moon(mx, cy, rM, top=True) + copper(k, mx, cy, rM))
    s.append(k.ray(mx, cy - rM, xm + 62, cy - rM, 'guide') + k.ray(mx, cy + rM, xm + 62, cy + rM, 'guide'))
    s.append(k.bracket(xm + 66, cy - rM, xm + 66, cy + rM, off=0))
    s.append(k.label(xm + 80, cy - 4, 'the Moon’s width', size='sm') + k.label(xm + 80, cy + 14, '= gap + gap', size='sm'))
    s.append(k.bracket(xm, H - 36, xe, H - 36, off=0, label='the distance from the Earth to the Moon', lo=10))
    s.append(k.label(xe + 86, top0 - 12, 'each edge closes in at half the angle the Sun covers', size='sm'))
    s.append(k.note(W, H, 'angles hugely exaggerated · not to scale'))
    return k.svg(W, H, 'Why the shadow narrows by one Moon diameter',
                 'The edges of the umbra close in at the angle the Sun covers in the sky. At the Moon\'s distance the two gaps together are as wide as the Moon, because the Moon covers the same angle as the Sun.',
                 '\n'.join(s))


def chord(hu_m, hp_m):
    """An ordinary eclipse, in the style of the eclipse maps: the Moon's path passes off the shadow's center, with the Moon drawn at
    even intervals along it; the one wholly inside the umbra is coppery (eclipsed). Narrow: it sits in a Dig deeper block."""
    W, H = 380, 210
    k = B.Kit('fs4')
    cx, cy, rm = 190, 116, 17.5
    ru, rp = hu_m * rm, hp_m * rm
    b = 0.42 * ru                              # the path passes this far above the center
    my = cy - b
    step = 2.3 * rm                            # a little over a Moon diameter between copies: gaps, as on eclipse maps
    xs = [cx + i * step for i in range(-3, 4)]; reach = 3 * step
    umb, pen = (cx, cy, ru), (cx, cy, rp)
    s = [shadow_face(k, cx, cy, ru, rp)]
    s.append(k.ray(cx - reach - rm - 12, my, cx + reach + rm + 12, my, 'orbit'))
    for x in xs: s.append(face_moon(k, x, my, rm, umb, pen))
    s.append(edges(k, cx, cy, ru, rp))
    s.append(k.arrow(cx - reach + 34, my - rm - 14, cx - reach - 16, my - rm - 14) + k.label(cx - reach + 40, my - rm - 9, 'the Moon moves', size=15, weight=500, color='muted'))
    s.append(k.label(cx, cy + ru * 0.62 + 4, 'umbra', size=16, anchor='middle', color='white', halo='dark'))
    s.append(k.label(cx, cy + rp - 12, 'penumbra', size=16, anchor='middle'))
    s.append(k.label(W - 6, H - 6, 'not to scale', size=15, weight=500, color='muted', anchor='end'))
    return k.svg(W, H, 'An off-center eclipse',
                 'The Moon\'s path passes above the center of the Earth\'s shadow. The Moon is drawn seven times along it; only the middle one is wholly inside the umbra, coppery all over; its neighbours are partly coppery. Along this path the umbra is narrower than its full diameter.',
                 '\n'.join(s))


def penradius():
    """Going further: umbra radius + penumbra radius = about one Earth diameter. The two lines from the Sun's top edge (one past the top
    of the Earth, one past the bottom) are drawn bold; at the Moon's distance the umbra's radius (axis up to the first) and the
    penumbra's radius (axis down to the second) together span about the Earth's diameter. Narrow: it sits in a Dig deeper block."""
    W, H = 380, 330
    k = B.Kit('fs5')
    xe, cy, r = 92, 160, 40
    xm = 262; xr = 264
    s1, s2 = 0.062 * 2, 0.072 * 2              # slopes (doubled: the drawing is half as long as before, the spread kept)
    def up_u(x): return cy - r + s1 * (x - xe)      # umbra, top edge
    def lo_u(x): return cy + r - s1 * (x - xe)      # umbra, bottom edge (mirror: from the Sun's bottom edge)
    def lo_p(x): return cy + r + s2 * (x - xe)      # penumbra, bottom edge
    def up_p(x): return cy - r - s2 * (x - xe)      # penumbra, top edge (mirror)
    s = [f'<path d="M{xe},{cy-r} L{xr},{f(up_p(xr))} L{xr},{f(lo_p(xr))} L{xe},{cy+r} Z" {B.paint("fill", "pen")}/>',
         f'<path d="M{xe},{cy-r} L{xr},{f(up_u(xr))} L{xr},{f(lo_u(xr))} L{xe},{cy+r} Z" {B.paint("fill", "umb")}/>']
    x0 = 14
    # the mirror lines faint, the two from the Sun's top edge bold (orange), coming in from the left
    s.append(f'<g opacity="0.5">{k.ray(x0, up_p(x0), xr, up_p(xr), "sight", width=1)}{k.ray(x0, lo_u(x0), xr, lo_u(xr), "light", head="none", width=1.1)}</g>')
    s.append(k.ray(x0, up_u(x0), xr, up_u(xr), 'key', head='none') + k.ray(x0, lo_p(x0), xr, lo_p(xr), 'key', head='none'))
    s.append(k.earth(xe, cy, r, sun=180, lat=12, lon=-20))
    s.append(k.label(x0, 22, 'both orange lines come', size=15, weight=500, color='muted')
             + k.label(x0, 40, 'from the Sun’s top edge', size=15, weight=500, color='muted'))
    s.append(k.ray(xe + r, cy, xr + 12, cy, 'guide') + k.ray(xm, 56, xm, H - 30, 'orbit'))
    s.append(k.label(xm + 6, 70, 'the Moon’s', size=15, weight=500, color='muted') + k.label(xm + 6, 86, 'distance', size=15, weight=500, color='muted'))
    s.append(k.label((xe + r + xm) / 2 + 4, cy - 8, 'umbra', size=15, anchor='middle', color='white', halo='dark'))
    s.append(k.label((xe + xm) / 2 + 30, lo_p((xe + xm) / 2 + 30) - 8, 'penumbra', size=15, anchor='middle'))
    # the Earth's diameter, where the two lines pass it
    s.append(k.bracket(xe - r - 12, cy + r, xe - r - 12, cy - r, off=0))
    s.append(k.label(xe - r - 8, cy + r + 40, 'Earth’s diameter', size=15, weight=500, color='muted', anchor='start'))
    s.append(k.leader(xe - r - 10, cy + r + 26, xe - r - 12, cy + r + 6))
    # at the Moon: the two radii, and together
    a, b = up_u(xm), lo_p(xm)
    s.append(k.bracket(xm + 10, a, xm + 10, cy, off=0) + k.label(xm + 20, (a + cy) / 2 - 2, 'umbra', size=15, weight=500, color='muted')
             + k.label(xm + 20, (a + cy) / 2 + 14, 'radius', size=15, weight=500, color='muted'))
    s.append(k.bracket(xm + 10, cy, xm + 10, b, off=0) + k.label(xm + 20, (cy + b) / 2 - 2, 'penumbra', size=15, weight=500, color='muted')
             + k.label(xm + 20, (cy + b) / 2 + 14, 'radius', size=15, weight=500, color='muted'))
    s.append(k.label(xm + 20, b + 30, 'together:', size=16) + k.label(xm + 20, b + 48, '≈ Earth’s', size=16)
             + k.label(xm + 20, b + 66, 'diameter', size=16))
    s.append(k.label(14, H - 8, 'not to scale', size=15, weight=500, color='muted'))
    return k.svg(W, H, 'Umbra radius plus penumbra radius',
                 'Behind the Earth, two orange lines from the top edge of the Sun: one past the top of the Earth bounds the umbra, one past the bottom bounds the penumbra. At the Moon\'s distance the umbra\'s radius and the penumbra\'s radius together span about one Earth diameter.',
                 '\n'.join(s))


def p1u3(hu_m, hp_m):
    """Face-on: from P1 to U3 the Moon's leading edge goes from the near edge of the penumbra to the far edge of the umbra, one penumbra
    radius plus one umbra radius: about one Earth diameter. Narrow: it sits in a Dig deeper block."""
    W, H = 380, 300
    k = B.Kit('fs6')
    cx, cy, rm = 160, 150, 19
    ru, rp = hu_m * rm, hp_m * rm
    umb, pen = (cx, cy, ru), (cx, cy, rp)
    s = [shadow_face(k, cx, cy, ru, rp)]
    s.append(k.ray(cx + rp + 2*rm + 8, cy, cx - rp - 14, cy, 'orbit'))
    p1, u3 = cx + rp + rm, cx - ru + rm
    s.append(face_moon(k, p1, cy, rm, umb, pen) + face_moon(k, u3, cy, rm, umb, pen))
    s.append(edges(k, cx, cy, ru, rp))
    s.append(k.label(p1, cy - rm - 10, 'P1', anchor='middle', size=16) + k.label(u3, cy - rm - 10, 'U3', anchor='middle', size=16, color='white', halo='dark'))
    # leading edges
    for x in (p1 - rm, u3 - rm): s.append(k.ray(x, cy - rm - 4, x, cy + rm + 4, 'key', head='none'))
    s.append(k.arrow(W - 8, cy + rm + 22, W - 64, cy + rm + 22) + k.label(W - 6, cy + rm + 44, 'the Moon moves', size=15, weight=500, color='muted', anchor='end'))
    # the two radii, either side of the center, below the path
    yb = cy + rp + 22
    s.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="2.5" {B.paint("fill", "ink")}/>')
    for x in (cx, cx + rp, cx - ru): s.append(k.ray(x, cy, x, yb + 4, 'guide'))
    s.append(k.bracket(cx + rp, yb, cx, yb, off=0, label='penumbra radius', lo=18, size=15, color='muted'))
    s.append(k.bracket(cx, yb, cx - ru, yb, off=0))
    s.append(k.label(cx - ru - 6, yb + 2, 'umbra', size=15, weight=500, color='muted', anchor='end')
             + k.label(cx - ru - 6, yb + 18, 'radius', size=15, weight=500, color='muted', anchor='end'))
    yt = 30
    s.append(k.bracket(u3 - rm, yt, p1 - rm, yt, off=0, label='P1 → U3: penumbra radius + umbra radius', lo=12, size=15, color='ink'))
    s.append(k.label(W - 6, H - 8, 'not to scale', anchor='end', size=15, weight=500, color='muted'))
    s.append(k.label(cx + rp - 4, cy - rp + 6, 'penumbra', size=15, anchor='end'))
    s.append(k.label(cx, cy + ru - 12, 'umbra', size=15, anchor='middle', color='white', halo='dark'))
    return k.svg(W, H, 'From P1 to U3',
                 'The Moon moving left through the center of the shadow, drawn at P1 (just touching the penumbra) and at U3 (coppery, its leading edge at the far edge of the umbra). Its leading edge travels one penumbra radius plus one umbra radius.',
                 '\n'.join(s))


a, hu, hp = side()
open(os.path.join(HERE, 'fig_side.svg.html'), 'w').write(a)
FACE = (2.2, 3.9)     # umbra and penumbra in Moon diameters as DRAWN face-on: deliberately not the real ratio (the lab measures it)
open(os.path.join(HERE, 'fig_face.svg.html'), 'w').write(face(*FACE))
open(os.path.join(HERE, 'fig_taper.svg.html'), 'w').write(taper())
open(os.path.join(HERE, 'fig_chord.svg.html'), 'w').write(chord(*FACE))
open(os.path.join(HERE, 'fig_penradius.svg.html'), 'w').write(penradius())
open(os.path.join(HERE, 'fig_p1u3.svg.html'), 'w').write(p1u3(*FACE))
print('umbra half-height / Moon radius', round(hu, 2), 'penumbra', round(hp, 2))
