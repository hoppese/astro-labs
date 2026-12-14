"""Figures for the daylight-astronomy guides (guide/day-*.html): the pinhole gnomon and its round image of the Sun; the board from
above with the equal-altitude circles and the bisector (north); why the shortest shadow is a poor clock; the noon altitude (the
stick's triangle, and a cut through the Earth: altitude = 90 degrees - latitude + declination); the window analemma set-up; sunspot
foreshortening; two sites for Eratosthenes; sighting Polaris with a phone or a quadrant.
Every angle, path and size is schematic: no figure gives a value that students measure (no times, no lengths, no latitudes), and
the Earth is a cut (cut=True), never a map, where an angle between places is drawn. Drawn with the figure kit (bodies.py; the
rules are in FIGURES.md). Built here in the kit's style because the kit has none yet: the board, the stick and card, the room,
the phone and the quadrant.

    python3 daylight_figs.py          (from tools/guide; writes dl_*.svg.html)
"""
import math, os
import bodies as B
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
D = math.pi / 180
WOOD, WOOD_LINE = '#d8c29a', '#8a7350'
SPOT = '#ffe7a3'


def stick(x0, y0, x1, y1, w=4):
    return f'<line x1="{f(x0)}" y1="{f(y0)}" x2="{f(x1)}" y2="{f(y1)}" {B.paint("stroke", "ink")} stroke-width="{w}" stroke-linecap="round"/>'


def board(x, y, w, h):
    """A board seen edge-on (side view) or from above: wood colour in both themes, like a body."""
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="2" fill="{WOOD}" stroke="{WOOD_LINE}" stroke-width="1.2"/>'


def spot_mark(x, y, rx, ry, rot=0):
    """The Sun's image: a bright oval with a soft edge."""
    t = f' transform="rotate({f(rot)} {f(x)} {f(y)})"' if rot else ''
    return (f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(rx + 2)}" ry="{f(ry + 2)}" fill="{SPOT}" opacity="0.45"{t}/>'
            f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(rx)}" ry="{f(ry)}" fill="{SPOT}" stroke="#c9a23a" stroke-width="0.8"{t}/>')


def dot(x, y, r=3.2):
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" {B.paint("fill", "ink")}/>'


def sun_altaz(lat, dec, H):
    """Altitude and azimuth (from north, through east) in degrees, for hour angle H in degrees (schematic: no refraction)."""
    la, de, h = lat * D, dec * D, H * D
    alt = math.asin(math.sin(la) * math.sin(de) + math.cos(la) * math.cos(de) * math.cos(h))
    az = math.atan2(-math.cos(de) * math.sin(h), math.sin(de) * math.cos(la) - math.cos(de) * math.cos(h) * math.sin(la))
    return alt / D, (az / D) % 360


def spot_xy(lat, dec, H, hgt):
    """Where the Sun's image falls, x east and y north of the foot, for a hole hgt above a level board."""
    alt, az = sun_altaz(lat, dec, H)
    if alt <= 2: return None
    r = hgt / math.tan(alt * D)
    return -r * math.sin(az * D), -r * math.cos(az * D), r


# a schematic winter day (not Richmond's numbers: nothing here is a value to measure)
LAT, DEC = 47, -16


def gnomon():
    """Side view looking west (south on the left). A level board; a stick, not quite upright, holding a card with a small hole; a plumb
    line from the hole marks the foot, the point straight under the hole; sunlight through the hole makes a round image of the Sun on
    the board. h is the hole's height above the board, r the distance from the foot to the centre of the spot, a the Sun's altitude."""
    W, H = 760, 420
    k = B.Kit('dl1')
    gy = 330
    alt = 36
    hx, hy = 236, 128                                  # the hole
    s = [board(70, gy, 560, 14)]
    s.append(k.label(76, gy + 36, 'level board', size='sm'))
    # the stick (leaning a little on purpose), the card on top
    s.append(stick(222, gy, 230, hy + 4))
    s.append(f'<rect x="{hx - 52}" y="{hy - 3}" width="44" height="6" rx="1" fill="#f4f1ea" stroke="#6b6b6b" stroke-width="1"/>'
             f'<rect x="{hx + 6}" y="{hy - 3}" width="44" height="6" rx="1" fill="#f4f1ea" stroke="#6b6b6b" stroke-width="1"/>')
    s.append(k.leader(hx + 62, hy - 34, hx + 30, hy - 4) + k.label(hx + 66, hy - 38, 'card with a small hole', size='sm'))
    s.append(k.label(212, 214, 'stick', size='sm', anchor='end'))
    # plumb line from the hole to the foot
    s.append(k.ray(hx, hy + 4, hx, gy - 14, 'guide'))
    s.append(f'<path d="M{hx - 5},{gy - 16}L{hx + 5},{gy - 16}L{hx},{gy - 4}Z" {B.paint("fill", "muted")}/>')
    s.append(k.marker(hx, gy, 4))
    s.append(k.leader(hx + 40, gy - 70, hx + 2, gy - 40) + k.label(hx + 44, gy - 74, 'plumb line', size='sm'))
    s.append(k.label(hx - 6, gy + 56, 'foot: straight under the hole', size='sm', anchor='middle'))
    # sunlight from the upper left (south)
    ux, uy = math.cos(alt * D), math.sin(alt * D)
    sx, sy = hx - 190 * ux, hy - 190 * uy
    s.append(k.sun(sx, sy, 15))
    dist = (gy - hy) / uy
    spx = hx + dist * ux
    for off in (-26, 26):                              # rays that land on the card and stop
        px, py = -uy * off, -ux * off
        x0, y0 = sx + 22 * ux + px, sy + 22 * uy + py
        t = (hy - 3 - y0) / uy
        s.append(f'<g opacity="0.55">{k.ray(x0, y0, x0 + t * ux, hy - 3, "light")}</g>')
    s.append(k.ray(sx + 22 * ux, sy + 22 * uy, hx, hy, 'light', head='none'))
    # the narrow cone from the hole to the spot (its width exaggerated)
    s.append(f'<path d="M{hx},{hy}L{f(spx - 16)},{gy}L{f(spx + 16)},{gy}Z" fill="{SPOT}" opacity="0.35"/>')
    s.append(k.ray(hx, hy, spx, gy, 'light', head='none') + k.head(hx + 0.55 * dist * ux, hy + 0.55 * dist * uy, -alt * D, 'light'))
    s.append(spot_mark(spx, gy - 1, 16, 3.2))
    s.append(k.label(spx + 24, gy - 10, 'spot: a round image of the Sun', size='sm'))
    # h, r and the angle a
    s.append(k.bracket(hx, gy, hx, hy, off=84, label='h', lo=14))
    s.append(k.bracket(hx, gy + 14, spx, gy + 14, off=-12, label='r', lo=-14))
    s.append(k.arc(spx, gy, 62, 180 - alt, 180, kind='key', label='a', lr=76))
    # inset: the spot seen from above
    ix, iy = 640, 150
    s.append(f'<rect x="{ix - 70}" y="{iy - 58}" width="140" height="120" rx="8" fill="{WOOD}" stroke="{WOOD_LINE}" stroke-width="1.2"/>')
    s.append(spot_mark(ix, iy, 34, 21))
    s.append(f'<path d="M{ix - 7},{iy}H{ix + 7}M{ix},{iy - 7}V{iy + 7}" stroke="#2a323d" stroke-width="1.6"/>')
    s.append(k.label(ix, iy + 84, 'the spot from above:', size='sm', anchor='middle') + k.label(ix, iy + 100, 'mark its centre', size='sm', anchor='middle'))
    s.append(k.note(W, H, 'side view, looking west · the cone and the spot exaggerated · not to scale'))
    return k.svg(W, H, 'A pinhole gnomon',
                 'Side view looking west, south on the left. A level board. A stick, leaning a little, holds a card with a small hole at height h above the board. A plumb line hangs from the hole to the foot, the point on the board straight under the hole. Sunlight from the upper left passes through the hole and makes a round image of the Sun, the spot, on the board, a distance r from the foot. The Sun\'s altitude a, in orange, is the angle at the spot between the board and the line back to the hole. An inset shows the spot from above, an oval with a cross at its centre.',
                 '\n'.join(s))


def board_top():
    """The board from above, north up: the foot, concentric circles, the spot's path through one day (a curve bowed away from the
    foot, as in winter), the morning and afternoon crossings of one circle, and the bisector of the two marks: the north line."""
    W, H = 760, 470
    k = B.Kit('dl2')
    fx, fy, sc = 380, 430, 92                           # the foot; px per unit of hole height
    s = [board(40, 16, 680, 440)]
    radii = [2.3, 2.6, 2.9]
    cid = k.id('clip')
    s.append(f'<defs><clipPath id="{cid}"><rect x="40" y="16" width="680" height="440"/></clipPath></defs><g clip-path="url(#{cid})">')
    for R in radii:
        s.append(f'<circle cx="{fx}" cy="{fy}" r="{f(R * sc)}" fill="none" {B.paint("stroke", "ink")} stroke-width="1" opacity="0.75"/>')
    s.append('</g>')
    # the path of the spot
    pts = [p for p in (spot_xy(LAT, DEC, Hh / 4, 1) for Hh in range(-260, 261, 2)) if p]
    d = 'M' + ' L'.join(f'{f(fx + x * sc)},{f(fy - y * sc)}' for x, y, r in pts if abs(x * sc) < 330 and y * sc < 420)
    s.append(k.path(d, 'orbit'))
    s.append(k.label(70, 40, 'path of the spot through the day', size='sm') + k.leader(150, 46, fx + pts[12][0] * sc, fy - pts[12][1] * sc))
    # crossings: bisection on the hour angle
    def cross(R, sgn):
        a, b = 0.0, 80.0 * sgn
        for _ in range(60):
            m = (a + b) / 2; p = spot_xy(LAT, DEC, m, 1)
            if p is None or p[2] > R: b = m
            else: a = m
        return spot_xy(LAT, DEC, (a + b) / 2, 1)
    marks = {}
    for R in radii:
        for sgn in (-1, 1):
            x, y, _ = cross(R, sgn); marks[(R, sgn)] = (fx + x * sc, fy - y * sc)
            s.append(dot(*marks[(R, sgn)]))
    (ax, ay), (bx, by) = marks[(2.6, -1)], marks[(2.6, 1)]
    s.append(k.ray(ax, ay, bx, by, 'guide'))
    mx, my = (ax + bx) / 2, (ay + by) / 2
    s.append(k.label(ax - 8, ay + 24, 'morning mark,', size='sm', anchor='end') + k.label(ax - 8, ay + 40, 'clock time t₁', size='sm', anchor='end'))
    s.append(k.label(bx + 8, by + 24, 'afternoon mark,', size='sm') + k.label(bx + 8, by + 40, 'clock time t₂', size='sm'))
    # the bisector: north
    s.append(k.ray(fx, fy, fx, 30, 'key', head='end'))
    s.append(k.label(fx + 10, 50, 'the bisector: true north', color='key'))
    s.append(k.rightAngle(mx, my, 0, 90, 8))
    s.append(k.marker(fx, fy, 4.5) + k.label(fx + 12, fy - 8, 'foot', size='sm'))
    s.append(k.leader(150, 392, fx + 2.3 * sc * math.cos(162 * D), fy - 2.3 * sc * math.sin(162 * D)) + k.label(146, 408, 'circles round the foot', size='sm'))
    s.append(k.label(52, 452, 'west', size='sm') + k.label(708, 452, 'east', size='sm', anchor='end'))
    s.append(k.note(W, H + 24, 'seen from above · schematic · not to scale'))
    return k.svg(W, H + 24, 'The board from above: equal altitudes',
                 'The board seen from above, north at the top. Circles are drawn round the foot. The spot\'s path through one day is a dashed curve. A dot marks where the spot crosses each circle in the morning (west side) and in the afternoon (east side). For one circle the morning mark is labelled clock time t1 and the afternoon mark clock time t2. A dotted line joins them, and the line from the foot that cuts it in half at a right angle, in orange, is true north.',
                 '\n'.join(s))


def flat():
    """The spot's distance from the foot against time, near noon. Near the bottom the curve is flat: the spot sits within a millimetre
    or so of its shortest distance for a long time, so the shortest shadow is a poor clock. A circle a little farther out is crossed
    where the curve is steep: two sharp times, and noon is halfway between them. Axis without numbers; it does not start at zero."""
    W, H = 760, 380
    k = B.Kit('dl3')
    x0, x1, y0, y1 = 90, 720, 330, 40
    Hs = [h / 2 for h in range(-90, 91)]
    rs = [spot_xy(LAT, DEC, h, 1)[2] for h in Hs]
    rmin, rmax = min(rs), max(rs)
    X = lambda h: x0 + (h + 45) / 90 * (x1 - x0)
    Y = lambda r: y0 - (r - rmin) / (rmax - rmin) * (y0 - y1 - 30) - 20
    s = [k.ray(x0, y0, x1 + 10, y0, 'line', head='end'), k.ray(x0, y0, x0, y1 - 10, 'line', head='end')]
    s.append(k.label(x1 + 6, y0 + 24, 'clock time', size='sm', anchor='end'))
    s.append(k.label(x0 + 8, y1 - 2, 'spot’s distance from the foot', size='sm'))
    d = 'M' + ' L'.join(f'{f(X(h))},{f(Y(r))}' for h, r in zip(Hs, rs) if Y(r) > y1 - 6)
    s.append(k.path(d, 'ink'))
    # the flat stretch: within a small band of the minimum (band exaggerated to be visible)
    band = 0.006
    lo = [h for h, r in zip(Hs, rs) if r <= rmin + band]
    s.append(f'<rect x="{f(X(lo[0]))}" y="{f(Y(rmin) - 16)}" width="{f(X(lo[-1]) - X(lo[0]))}" height="{f(y0 - Y(rmin) + 16)}" {B.paint("fill", "muted")} opacity="0.22"/>')
    s.append(k.leader(x0 + 232, y0 - 30, X(lo[0]) + 2, y0 - 20))
    s.append(k.label(x0 + 14, y0 - 62, 'shortest shadow: all this time the', size='sm') + k.label(x0 + 14, y0 - 46, 'spot is within a hair of its shortest', size='sm') + k.label(x0 + 14, y0 - 30, 'distance. When exactly is noon?', size='sm'))
    # a circle: horizontal line, two crossings
    R = 2.6
    s.append(k.ray(x0, Y(R), x1, Y(R), 'sight'))
    s.append(k.label(x1, Y(R) - 8, 'one circle', size='sm', anchor='end'))
    cr = []
    for sgn in (-1, 1):
        a, b = 0.0, 45.0 * sgn
        for _ in range(50):
            m = (a + b) / 2
            if spot_xy(LAT, DEC, m, 1)[2] > R: b = m
            else: a = m
        cr.append((a + b) / 2)
    for h, name in zip(cr, ('t₁', 't₂')):
        s.append(dot(X(h), Y(R)) + k.ray(X(h), Y(R), X(h), y0, 'guide') + k.label(X(h), y0 + 22, name, anchor='middle', color='key'))
    s.append(k.ray(X(0), y0, X(0), Y(rmin) + 6, 'guide') + k.label(X(0), y0 + 22, 'noon', anchor='middle', color='key'))
    s.append(k.label(X(0), y0 + 40, 'halfway between t₁ and t₂', size='sm', anchor='middle'))
    s.append(k.label(X(cr[1]) + 12, Y(R) + 22, 'steep here:', size='sm') + k.label(X(cr[1]) + 12, Y(R) + 38, 'a sharp time', size='sm'))
    s.append(k.note(W, H + 20, 'schematic · the distance axis does not start at zero'))
    return k.svg(W, H + 20, 'Why the shortest shadow is a poor clock',
                 'A graph of the spot\'s distance from the foot against clock time. The curve is lowest at noon and very flat there: a shaded band shows how long the spot stays within a hair of its shortest distance, so the moment of the shortest shadow cannot be pinned down. A horizontal dashed line, one circle on the board, crosses the curve twice where it is steep, at times t1 and t2. Noon is halfway between them. The axes carry no numbers; the distance axis does not start at zero.',
                 '\n'.join(s))


def altitude():
    """Two panels. Left: the stick's triangle (h up, r along the board, the altitude a at the spot: tan a = h / r). Right: a cut through
    the Earth at noon: the equator, a place at latitude phi, its zenith and horizon, sunlight arriving at declination delta above the
    equator's plane; the Sun's altitude there is 90 degrees - phi + delta. Angles are schematic and not to scale."""
    W, H = 760, 430
    k = B.Kit('dl4')
    s = []
    # left panel: the triangle
    bx, by, hh, rr = 40, 300, 150, 200
    s.append(board(bx - 10, by, 260, 10))
    s.append(k.ray(bx + 20, by, bx + 20, by - hh, 'line'))
    s.append(k.marker(bx + 20, by, 3.5))
    s.append(k.ray(bx + 20, by - hh, bx + 20 + rr, by, 'light', head='none'))
    s.append(spot_mark(bx + 20 + rr, by - 1, 12, 2.6))
    s.append(k.rightAngle(bx + 20, by, 0, 90, 9))
    s.append(k.label(bx + 10, by - hh / 2, 'h', anchor='end', italic=True) + k.label(bx + 20 + rr / 2, by + 34, 'r', anchor='middle', italic=True))
    a = math.atan2(hh, rr) / D
    s.append(k.arc(bx + 20 + rr, by, 50, 180 - a, 180, kind='key', label='a', lr=64))
    s.append(k.label(bx + 6, 80, 'On the board', size='lg'))
    s.append(k.label(bx + 6, 104, 'tan a = h ⁄ r', size='md', color='key'))
    s.append(k.label(bx + 20, by - hh - 10, 'hole', size='sm', anchor='middle') + k.label(bx + 20 + rr, by - 14, 'spot', size='sm', anchor='middle'))
    # right panel: the cut through the Earth
    cx, cy, R = 470, 250, 110
    phi, dec = 52, 16
    s.append(k.label(330, 40, 'On the Earth, at noon', size='lg'))
    ux, uy = math.cos(dec * D), math.sin(dec * D)         # toward the Sun
    nx, ny = uy, ux                                       # screen perpendicular to the sunlight
    for off in (-150, -100, -50, 0, 50, 100):
        bx0, by0 = cx + off * nx, cy + off * ny           # the ray's point nearest the centre
        T = min((W - 14 - bx0) / ux, (by0 - 14) / uy)     # back toward the Sun, inside the figure
        t1 = math.sqrt(R * R - off * off) if abs(off) < R else -60
        if T <= t1 + 30: continue
        s.append(f'<g opacity="0.5">{k.ray(bx0 + T * ux, by0 - T * uy, bx0 + t1 * ux, by0 - t1 * uy, "light")}</g>')
    s.append(k.label(W - 12, 30, 'sunlight', size='sm', anchor='end'))
    s.append(k.earth(cx, cy, R, cut=True))
    s.append(k.ray(cx - R, cy, cx + R, cy, 'oncut'))
    s.append(k.label(cx - R + 10, cy - 8, 'equator', size='sm', color='dark', halo='#e6d6b9'))
    s.append(k.ray(cx, cy, cx, cy - R - 26, 'guide') + k.label(cx - 6, cy - R - 32, 'axis, to the pole', size='sm', anchor='end'))
    Px, Py = cx + R * math.cos(phi * D), cy - R * math.sin(phi * D)
    s.append(k.ray(cx, cy, Px, Py, 'oncut'))
    s.append(k.arc(cx, cy, 34, 0, phi, label='φ', lr=46))
    # a line through the centre parallel to the sunlight: delta
    s.append(k.ray(cx, cy, cx + (R - 10) * ux, cy - (R - 10) * uy, 'oncut').replace('stroke-width="1.2"', 'stroke-width="1.2" stroke-dasharray="4 3"'))
    s.append(k.arc(cx, cy, 70, 0, dec, label='δ', lr=84).replace('<text', '<text dy="2"'))
    # zenith and horizon at the place
    zx, zy = math.cos(phi * D), -math.sin(phi * D)
    s.append(k.ray(Px, Py, Px + 120 * zx, Py + 120 * zy, 'guide') + k.label(Px + 126 * zx, Py + 126 * zy, 'zenith', size='sm'))
    tx, ty = math.sin(phi * D), math.cos(phi * D)           # along the horizon, toward the equator side (south)
    s.append(k.ray(Px - 90 * tx, Py - 90 * ty, Px + 130 * tx, Py + 130 * ty, 'line'))
    s.append(k.label(Px + 136 * tx, Py + 136 * ty + 16, 'horizon, toward the south', size='sm'))
    s.append(k.marker(Px, Py, 4.5))
    s.append(k.label(Px - 10, Py + 20, 'you', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    s.append(k.ray(Px + 200 * ux, Py - 200 * uy, Px, Py, 'light', width=2.2))
    s.append(k.arc(Px, Py, 54, -(90 - phi), dec, kind='key', label='a', lr=68))
    s.append(k.label(330, H - 44, 'a = 90° − φ + δ', size='md', color='key'))
    s.append(k.note(W, H, 'cut through the Earth · φ latitude, δ the Sun’s declination · angles not to scale'))
    return k.svg(W, H, 'The noon altitude',
                 'Two panels. Left, on the board: a right triangle with the hole at height h above the foot, the spot a distance r away, and the Sun\'s altitude a at the spot, in orange; tan a = h over r. Right, a cut through the Earth at noon: the equator, the axis, a place at latitude phi, its zenith and its horizon toward the south. Sunlight arrives in parallel rays from the right at an angle delta, the Sun\'s declination, above the equator\'s plane. The Sun\'s altitude a at the place, in orange, between the horizon and the sunlight, is 90 degrees minus phi plus delta.',
                 '\n'.join(s))


def window():
    """Side view of a room, south on the left: a south-facing window with a card and a hole taped high on the glass, the sunlight
    through the hole to a spot on the floor, a plumb line from the hole to a reference mark on the floor. One mark only (the shape of
    the marks is what students find)."""
    W, H = 760, 420
    k = B.Kit('dl5')
    fy, wx = 350, 210
    s = []
    s.append(f'<rect x="{wx}" y="40" width="530" height="{fy - 40}" fill="#f4efe4" opacity="0.1"/>')
    s.append(f'<rect x="{wx}" y="{fy}" width="530" height="16" fill="#b9a27a" stroke="#7a6a4c" stroke-width="1"/>')
    s.append(f'<rect x="{wx - 14}" y="40" width="14" height="{fy - 40 + 16}" fill="#9aa3ad" stroke="#5d6670" stroke-width="1"/>')
    gy0, gy1 = 110, 270
    s.append(f'<rect x="{wx - 14}" y="{gy0}" width="14" height="{gy1 - gy0}" fill="#cfe6f5" stroke="#5d6670" stroke-width="1"/>')
    s.append(k.label(wx - 22, gy0 + 60, 'window', size='sm', anchor='end') + k.label(wx - 22, gy0 + 76, 'facing south', size='sm', anchor='end'))
    hx, hy = wx, gy0 + 14
    s.append(f'<rect x="{wx}" y="{gy0 + 4}" width="4" height="9" fill="#f4f1ea" stroke="#6b6b6b" stroke-width="0.8"/>'
             f'<rect x="{wx}" y="{gy0 + 15}" width="4" height="22" fill="#f4f1ea" stroke="#6b6b6b" stroke-width="0.8"/>')
    s.append(k.leader(wx + 70, gy0 - 30, wx + 4, gy0 + 12) + k.label(wx + 74, gy0 - 34, 'card with a hole, taped high on the glass', size='sm'))
    alt = 38
    ux, uy = math.cos(alt * D), math.sin(alt * D)
    sx, sy = hx - 170 * ux, hy - 170 * uy
    s.append(k.sun(sx, sy, 14))
    s.append(k.ray(sx + 20 * ux, sy + 20 * uy, hx, hy, 'light', head='none'))
    dist = (fy - hy) / uy
    spx = hx + dist * ux
    s.append(k.ray(hx, hy, spx, fy, 'light', head='none') + k.head(hx + 0.5 * dist * ux, hy + 0.5 * dist * uy, -alt * D, 'light'))
    s.append(spot_mark(spx, fy - 1, 15, 3))
    s.append(f'<path d="M{f(spx - 6)},{fy - 12}l12,12M{f(spx + 6)},{fy - 12}l-12,12" stroke="#2a323d" stroke-width="1.6"/>')
    s.append(k.label(spx + 22, fy - 34, 'the spot: mark its centre,', size='sm') + k.label(spx + 22, fy - 18, 'write the date and clock time', size='sm'))
    s.append(k.ray(hx + 6, hy, hx + 6, fy - 12, 'guide'))
    s.append(f'<path d="M{hx + 1},{fy - 14}L{hx + 11},{fy - 14}L{hx + 6},{fy - 3}Z" {B.paint("fill", "muted")}/>')
    s.append(k.marker(hx + 6, fy, 3.5))
    s.append(k.leader(wx - 40, fy - 30, hx + 5, fy - 2) + k.label(wx - 44, fy - 44, 'mark under', size='sm', anchor='end') + k.label(wx - 44, fy - 28, 'the hole', size='sm', anchor='end'))
    s.append(k.bracket(hx + 6, fy + 16, spx, fy + 16, off=-10, label='distance into the room', lo=-16))
    s.append(k.note(W, H, 'side view, looking west · not to scale'))
    return k.svg(W, H, 'A window analemma: the set-up',
                 'Side view of a room, south on the left. A card with a small hole is taped high on a south-facing window. Sunlight passes through the hole and makes a spot on the floor; its centre is marked with a cross, with the date and clock time written beside it. A plumb line from the hole marks a reference point on the floor under the hole, and a bracket shows the spot\'s distance into the room.',
                 '\n'.join(s))


def spots():
    """Above: the Sun seen from above its pole, a spot at equal steps of angle (one step a day). Below: the line of the disc as it is
    seen from the Earth (from below the figure): the same steps land bunched near the edges. x = R sin L."""
    W, H = 760, 500
    k = B.Kit('dl6')
    cx, cy, R = 380, 170, 130
    s = [k.sun(cx, cy, R, glow=False) if False else k.sun(cx, cy, R)]
    steps = [-72, -54, -36, -18, 0, 18, 36, 54, 72]
    by = 400
    s.append(k.ray(cx - R, by, cx + R, by, 'line').replace('stroke-width="1.2"', 'stroke-width="3"'))
    s.append(k.label(cx + R + 12, by + 5, 'the disc on your image (its middle row)', size='sm'))
    for L in steps:
        px, py = cx + R * math.sin(L * D), cy + R * math.cos(L * D)      # near side is toward the bottom (the Earth)
        s.append(k.ray(px, py + 6, px, by - 6, 'guide'))
        s.append(f'<circle cx="{f(px)}" cy="{f(py)}" r="5" fill="#3b2a1a" stroke="#fff" stroke-width="1"/>')
        s.append(f'<circle cx="{f(px)}" cy="{f(by)}" r="4.5" fill="#3b2a1a" stroke="#fff" stroke-width="1"/>')
    # the angle L for one spot, and x
    L = 54
    px, py = cx + R * math.sin(L * D), cy + R * math.cos(L * D)
    s.append(k.ray(cx, cy, cx, cy + R, 'onbody').replace('stroke-dasharray="4 3"', 'stroke-dasharray="4 3" stroke-opacity="0.9"'))
    s.append(k.ray(cx, cy, px, py, 'onbody'))
    s.append(k.arc(cx, cy, 44, -90, -90 + L, kind='key'))
    s.append(k.label(cx + 20, cy + 64, 'L', color='white', halo='dark', italic=True))
    s.append(k.bracket(cx, by, px, by, off=-24, label='x', lo=-16))
    s.append(k.bracket(cx - R, by, cx, by, off=-24, label='R', lo=-16))
    s.append(k.arc(cx, cy, R + 18, -120, -60, kind='ink', head=True))
    s.append(k.label(cx + R + 26, cy + 66, 'the Sun turns: equal', size='sm') + k.label(cx + R + 26, cy + 82, 'steps of angle each day', size='sm'))
    s.append(k.label(cx, by + 66, 'on the image: bunched near the edge, spread out in the middle', size='sm', anchor='middle'))
    s.append(k.label(20, H - 12, 'to the Earth ↓', size='sm'))
    s.append(k.note(W, H, 'the Sun seen from above its pole · not to scale'))
    return k.svg(W, H, 'Sunspots: equal turns, unequal steps',
                 'Above, the Sun seen from above its pole, with a spot drawn at nine positions an equal angle apart, as if one a day. Dotted lines drop from each to a line below that stands for the middle row of the disc on an image taken from the Earth, which is further down. On that line the spots are bunched near the edges and spread out in the middle. For one spot the angle L from the line toward the Earth is marked in orange, with its distance x from the middle of the disc and the radius R: x = R sin L.',
                 '\n'.join(s))


def two_sites():
    """The Earth cut through two places on (nearly) the same meridian, Richmond to the north and a partner to the south. Parallel
    sunlight; at each place the angle between straight up and the sunlight (90 degrees - the noon altitude); their difference is the
    angle between the places at the centre. Angles exaggerated; no latitudes."""
    W, H = 760, 440
    k = B.Kit('dl7')
    cx, cy, R = 250, 250, 160
    aS, aN = 14, 44
    P = lambda r, a: (cx + r * math.cos(a * D), cy - r * math.sin(a * D))
    s = []
    for y in range(40, 420, 34):
        dy = y - cy
        if abs(dy) >= R: continue
        xe = cx + math.sqrt(R * R - dy * dy)
        s.append(f'<g opacity="0.55">{k.ray(W - 20, y, xe, y, "light", head="none")}{k.head(W - 150, y, math.pi, "light")}</g>')
    s.append(k.label(W - 20, 26, 'sunlight: parallel rays', anchor='end'))
    s.append(k.earth(cx, cy, R, cut=True))
    for a in (aS, aN):
        s.append(k.ray(cx, cy, *P(R, a), 'oncut'))
    s.append(k.arc(cx, cy, 52, aS, aN, kind='key'))
    s.append(k.label(*P(66, (aS + aN) / 2), 'θ', color='key', halo=False))
    s.append(f'<circle cx="{cx}" cy="{cy}" r="3" fill="#2a323d"/>' + k.label(cx - 8, cy + 20, 'centre of the Earth', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    s.append(k.ray(cx, cy, cx + R, cy, 'oncut').replace('stroke-width="1.2"', 'stroke-width="1" stroke-dasharray="3 3"'))
    s.append(k.label(cx + R - 6, cy + 16, 'equator', size='sm', anchor='end', color='dark', halo='#e6d6b9'))
    s.append(k.arc(cx, cy, R + 10, aS, aN).replace('stroke-width="1.2"', 'stroke-width="3"'))
    for a, name, dx, dy in ((aS, 'your partner', 10, 30), (aN, 'Richmond', -86, -28)):
        (x, y), (xt, yt) = P(R, a), P(R + 50, a)
        s.append(stick(x, y, xt, yt, 3) + k.marker(x, y, 4))
        s.append(k.label(xt + dx, yt + dy, name))
        xv, yv = P(R + 150, a)
        s.append(k.ray(xt, yt, xv, yv, 'guide'))
        s.append(k.ray(xt + 150, yt, xt, yt, 'light', width=2.2, head='none'))
        s.append(k.arc(xt, yt, 52, 0, a, kind='line'))
        s.append(k.label(xt + 64 * math.cos(a / 2 * D), yt - 64 * math.sin(a / 2 * D) + 5, 'z₁' if a == aS else 'z₂', italic=True))
    s.append(k.label(*P(R + 166, aN), 'straight up', size='sm'))
    xl, yl = P(R + 12, (aS + aN) / 2 + 4)
    s.append(k.leader(cx + R + 110, cy - 4, xl, yl))
    s.append(k.label(cx + R + 114, cy, 'the north–south distance', size='sm') + k.label(cx + R + 114, cy + 17, 'between the two places', size='sm'))
    s.append(k.label(W - 12, H - 40, 'z = 90° − the noon altitude;  θ = z₂ − z₁', size='md', color='key', anchor='end'))
    s.append(k.note(W, H, 'cut through the Earth, north up · angles hugely exaggerated · not to scale'))
    return k.svg(W, H, 'Two places, one noon Sun',
                 'A cut through the Earth with two places on nearly the same meridian: Richmond to the north and a partner to the south, each with a stick standing straight up. Sunlight arrives from the right in parallel rays. At each place the angle between straight up and the sunlight is marked, z1 at the partner and z2 at Richmond; each is 90 degrees minus that place\'s noon altitude. Their difference theta, in orange, is the angle between the two places at the centre of the Earth, and the arc between them on the surface is their north-south distance.',
                 '\n'.join(s))


def polaris():
    """Two ways to measure Polaris's altitude. Left: a phone with a drinking straw taped along its long edge, sighted on the star; a
    level app reads the phone's tilt. Right: a quadrant: a protractor with a straw along its straight edge and a weighted string
    from its centre; the string hangs straight down, and the altitude is 90 degrees minus the reading."""
    W, H = 760, 410
    k = B.Kit('dl8')
    gy = 316
    s = [k.horizon(20, W - 20, gy, depth=62, sky='night', top=20)]
    alt = 34
    # left: phone and straw
    ox, oy = 120, 270
    ux, uy = math.cos(alt * D), math.sin(alt * D)
    s.append(f'<g transform="rotate({-alt} {ox} {oy})"><rect x="{ox}" y="{oy - 4}" width="120" height="58" rx="9" fill="#2a2f36" stroke="#c9d2dc" stroke-width="1.4"/>'
             f'<rect x="{ox + 6}" y="{oy + 2}" width="108" height="46" rx="5" fill="#3d5a7a"/>'
             f'<rect x="{ox - 4}" y="{oy - 10}" width="128" height="6" rx="3" fill="#f2f2f2" stroke="#9a9a9a" stroke-width="0.8"/></g>')
    s.append(k.ray(ox + 130 * ux, oy - 7 - 130 * uy, ox + 300 * ux, oy - 7 - 300 * uy, 'sight'))
    stx, sty = ox + 320 * ux, oy - 7 - 320 * uy
    s.append(k.star(stx, sty, 4.5, temp=6000) + k.label(stx + 10, sty - 6, 'Polaris', color='onsky', halo=False))
    s.append(k.ray(ox - 20, oy - 7, ox + 190, oy - 7, 'sight').replace(B.paint('stroke', 'muted').split(' style')[0], 'stroke="#9fb0c4"'))
    s.append(k.arc(ox, oy - 7, 150, 0, alt, kind='key'))
    s.append(k.label(ox + 160, oy - 34, 'altitude', color='key', halo='dark'))
    s.append(k.label(40, gy + 24, 'a phone with a straw along its edge;', size='sm', color='white', halo=False) + k.label(40, gy + 42, 'a level app reads its tilt', size='sm', color='white', halo=False))
    # right: the quadrant
    qx, qy, qr = 560, 220, 90
    pts = ' '.join(f'{f(qx + qr * math.cos(t * D))},{f(qy + qr * math.sin(t * D))}' for t in range(0, 181, 6))
    s.append(f'<g transform="rotate({-alt} {qx} {qy})"><path d="M{qx - qr},{qy} L{qx + qr},{qy} A{qr},{qr} 0 0,1 {qx - qr},{qy} Z" fill="#f4f1ea" fill-opacity="0.85" stroke="#6b6b6b" stroke-width="1.2"/>'
             + ''.join(f'<line x1="{f(qx + (qr - (8 if t % 30 else 14)) * math.cos(t * D))}" y1="{f(qy + (qr - (8 if t % 30 else 14)) * math.sin(t * D))}" x2="{f(qx + qr * math.cos(t * D))}" y2="{f(qy + qr * math.sin(t * D))}" stroke="#555" stroke-width="1"/>' for t in range(0, 181, 10))
             + f'<rect x="{qx - qr - 6}" y="{qy - 7}" width="{2 * qr + 12}" height="6" rx="3" fill="#f2f2f2" stroke="#9a9a9a" stroke-width="0.8"/></g>')
    s.append(f'<line x1="{qx}" y1="{qy}" x2="{qx}" y2="{qy + 74}" stroke="#f2f2f2" stroke-width="1.4"/><circle cx="{qx}" cy="{qy + 78}" r="5" fill="#c9a23a"/>')
    s.append(k.label(W - 40, gy + 24, 'or a quadrant: a protractor, a straw', size='sm', color='white', halo=False, anchor='end')
             + k.label(W - 40, gy + 42, 'and a string with a weight', size='sm', color='white', halo=False, anchor='end'))
    s.append(k.note(W, H, 'side view · angles not to scale'))
    return k.svg(W, H, 'Measuring Polaris\'s altitude by hand',
                 'Two ways to measure how high Polaris stands, against a night sky. Left: a phone tilted up with a drinking straw taped along its long edge, sighted on Polaris; a level app on the phone reads its tilt, which is the star\'s altitude, marked in orange between the horizontal and the line of sight. Right: a quadrant, a protractor with a straw along its straight edge and a weighted string hanging from its centre; the string hangs straight down across the scale.',
                 '\n'.join(s))


for name, fn in (('dl_gnomon', gnomon), ('dl_board', board_top), ('dl_flat', flat), ('dl_altitude', altitude),
                 ('dl_window', window), ('dl_spots', spots), ('dl_twosites', two_sites), ('dl_polaris', polaris)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('daylight figures written')
