"""Figures for the semester-2 star guides (group D): parallax.html#proper-motion, star-colors.html (and #spectra),
hr-diagram.html, binaries.html, clusters.html. Writes tools/guide/dstar_<name>.svg.html.

  python3 tools/guide/dstars_figs.py

dstar_pm       a star's velocity split into across and along the line of sight; the yearly angle mu at the Sun
dstar_bb       three blackbodies (photons per nm, each scaled to 1 at 550 nm) under the photometer's B, G and R bands
dstar_lines    a strip of the visible spectrum with every line the Spectra activity asks about (no real star shows them all)
dstar_rect     the same piece of spectrum as it comes and divided by the continuum: the depth of a line
dstar_hraxes   the frame of an H-R diagram (log scales, temperature running backwards), one made-up star read off it
dstar_inverse  the inverse-square law: the same light spread over a sphere twice as wide
dstar_algol    an eclipsing pair and its light curve (made-up shape): first drop, minimum, full light, the halfway rule
dstar_com      two stars round their centre of mass, and their two velocity curves
dstar_msfit    two clusters' main sequences, one shifted down by the extra distance
dstar_cmd      a young and an old cluster's colour-magnitude diagrams (made-up): the turnoff
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py (axes, ticks, data series, labels the same in every chart).
dstar_inverse and dstar_rect sit in the narrow Dig-deeper column, so they are drawn narrow (320 and 360 wide), to be read at that size.
No figure shows a lab's star or a value the labs measure: the shapes and numbers are made up, and say so."""
import math, os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
BLUE, KEY = C.BLUE, '#d2691e'


def lab(k, x, y, t, **o): return k.label(x, y, t, **{'size': 'sm', **o})


# --------------------------------------------------------------------------- proper motion
def pm():
    W, H = 760, 250
    k = B.Kit('dspm')
    sx, sy, xs, ys = 70, 160, 470, 160
    vx, vy = 140, -120
    s = [k.ray(sx, sy, xs, ys, 'sight'), k.label((sx + xs) / 2, sy + 20, 'distance <tspan font-style="italic">d</tspan>', anchor='middle')]
    s.append(f'<line x1="{sx + 16}" y1="{sy}" x2="{xs}" y2="{ys + vy}" {C.stroke("key", 1.1, "2 3")}/>')
    a1 = C.deg((sx, sy), (xs, ys + vy))
    s.append(k.arc(sx, sy, 150, a1, 0, kind='key') + k.label(sx + 160, sy - 10, 'μ', color='key'))
    s.append(k.ray(xs + vx, ys, xs + vx, ys + vy, 'guide') + k.ray(xs, ys + vy, xs + vx, ys + vy, 'guide'))
    s.append(f'<line x1="{xs}" y1="{ys}" x2="{xs + vx - 8}" y2="{ys}" {C.stroke(BLUE, 2.4)}/>' + f'<path d="M{xs + vx},{ys}l-10,-4.5v9z" {C.fill(BLUE)}/>')
    s.append(k.ray(xs, ys, xs, ys + vy, 'key'))
    s.append(k.arrow(xs, ys, xs + vx, ys + vy, 'ink', width=2.6))
    s.append(k.sun(sx, sy, 16) + lab(k, sx, sy + 34, 'the Sun (and us)', anchor='middle', color='ink'))
    s.append(k.star(xs, ys, 6, temp=4200) + lab(k, xs - 12, ys + 22, 'star', anchor='end', color='ink'))
    s.append(lab(k, xs + vx + 8, ys + vy - 6, 'its velocity through space', color='ink'))
    s.append(lab(k, xs + vx / 2, ys + 22, 'along the line of sight', anchor='middle', color=BLUE) + lab(k, xs + vx / 2, ys + 38, '(Doppler shift: radial velocity)', anchor='middle', color=BLUE))
    s.append(lab(k, xs - 10, ys + vy / 2 - 6, 'across the line of sight', anchor='end', color='key') + lab(k, xs - 10, ys + vy / 2 + 10, '(drift on the sky: proper motion)', anchor='end', color='key'))
    s.append(k.note(W, H, 'seen from above · not to scale: the angle drawn far wider than it really is'))
    return k.svg(W, H, 'A star’s motion, split in two',
                 'Seen from above. The Sun on the left, a star on the right, the line of sight between them. The star’s velocity through space is an arrow, split into a part along the line of sight (which the Doppler shift measures) and a part across it (which makes the star drift on the sky). The part across, over one year, spans a small angle mu at the Sun: the proper motion.', '\n'.join(s))


# --------------------------------------------------------------------------- colours
BANDS = {'B': (440, 40, '#3d7be0'), 'G': (550, 36, '#3c9a5f'), 'R': (640, 64, '#d9483b')}


def photons(l, Tk):
    x = l * 1e-9; e = 0.0143877735 / (x * Tk)
    return 0 if e > 700 else 1 / (x ** 4 * math.expm1(e))


def bb():
    W, H = 760, 340
    k = B.Kit('dsbb')
    lo, hi = 300, 1000
    curves = [(3500, '#d4502a', '3,500 K'), (6000, '#b8901a', '6,000 K'), (15000, BLUE, '15,000 K')]
    data = []
    for Tk, c, nm in curves:
        n = photons(550, Tk); data.append([(l, photons(l, Tk) / n) for l in range(lo, hi + 1, 5)])
    top = 1.08 * max(v for d in data for _, v in d)
    ch = C.Chart(k, 80, 34, 730, 266, (lo, hi), (0, top))
    s = []
    for name, (c, w, col) in BANDS.items():
        pts = [(ch.X(l), ch.y1 - 70 * math.exp(-0.5 * ((l - c) / w) ** 2)) for l in range(lo, hi + 1, 4)]
        s.append(f'<path d="{C.pp(pts)} Z" fill="{col}" fill-opacity="0.14" stroke="{col}" stroke-width="1"/>')
        s.append(k.label(ch.X(c), ch.y1 - 76, name, anchor='middle', color=col))
    for (Tk, c, nm), d in zip(curves, data):
        s.append(ch.line([(l, v) for l, v in d if v <= top], c, 2.4))
    v = lambda i, l: data[i][(l - lo) // 5][1]
    s.append(k.label(ch.X(318), ch.Y(v(2, 318)) - 8, '15,000 K', color=BLUE))
    s.append(k.label(ch.X(900), ch.Y(v(1, 900)) - 10, '6,000 K', anchor='middle', color='#b8901a'))
    s.append(k.label(ch.X(990), ch.Y(v(0, 990)) + 22, '3,500 K', anchor='end', color='#d4502a'))
    s.append(C.spectrum_strip(k, ch.X(380), ch.X(750), ch.y1 + 1, 7, 380, 750))
    s.append(ch.axes(arrows=False))
    s.append(ch.xticks(list(range(300, 1001, 100))))
    s.append(ch.xtitle('wavelength (nm)', dy=44))
    s.append(lab(k, ch.x0 - 10, ch.y0 + 4, 'photons', anchor='end') + lab(k, ch.x0 - 10, ch.y0 + 20, 'per nm', anchor='end'))
    s.append(lab(k, ch.X(560), ch.y0 - 14, 'each curve scaled to the same height at 550 nm', anchor='middle'))
    return k.svg(W, H, 'Three glowing bodies through three filters',
                 'Brightness, counted in photons, against wavelength from 300 to 1000 nanometres, for three blackbodies at 3,500, 6,000 and 15,000 kelvin, each scaled to the same height at 550 nanometres. Under them, the three filter bands of the photometer: B centred at 440, G at 550 and R at 640 nanometres. The hottest curve is highest in the B band and lowest in R; the coolest is the other way round.', '\n'.join(s))


# --------------------------------------------------------------------------- spectra
LINES = [((393.4, 396.8), 'Ca II 393, 397', 62, 60), ((410.2,), 'H 410', 122, 40), ((434.0,), 'H 434', 172, 60), ((486.1,), 'H 486', 265, 60),
         ((587.6,), 'He I 588', 468, 60), ((656.3,), 'H 656', 627, 60),
         ((422.7,), 'Ca I 422.7', 100, 148), ((430.5,), 'G band 430', 156, 168), ((447.1,), 'He I 447', 204, 148), ((468.6,), 'He II 468.6', 252, 168),
         ((517.3,), 'Mg 517', 322, 148), ((527.0,), 'Fe 527', 366, 168), ((589.3,), 'Na 589', 500, 148)]


def lines():
    W, H = 760, 248
    k = B.Kit('dsln')
    x0, x1, lo, hi, y, h = 40, 720, 380, 700, 80, 44
    X = lambda l: x0 + (x1 - x0) * (l - lo) / (hi - lo)
    s = [C.spectrum_strip(k, x0, x1, y, h, lo, hi)]
    labs = []
    for ls, nm, tx, ty in LINES:
        for l in ls:
            x = X(l)
            s.append(f'<rect x="{f(x - 1.3)}" y="{y}" width="2.6" height="{h}" fill="#0b0b10"/>')
            s.append(k.leader(x, y, tx, ty + 4, dot=False) if ty < y else k.leader(x, y + h, tx, ty - 12, dot=False))
        labs.append(k.label(tx, ty, nm, size='xs', anchor='middle', color='ink'))
    s += labs
    s.append(f'<path d="M{f(X(476))},{y + h + 58}v6H{f(X(700))}v-6" {C.stroke("ink", 1.2)}/>')
    s.append(k.label(X(476) + 4, y + h + 82, 'titanium oxide bands (saw-teeth) from 476 nm on, in the coolest stars', size='xs'))
    for l in range(400, 701, 50):
        s.append(k.label(X(l), 16, f'{l} nm', size='xs', anchor='middle'))
    s.append(k.note(W, H, 'every line in one strip: no real star shows them all · H = hydrogen (the Balmer lines)'))
    return k.svg(W, H, 'Where the lines are',
                 'A strip of the visible spectrum from 380 to 700 nanometres with a dark line at each wavelength the Spectra activity asks about: hydrogen at 410, 434, 486 and 656; ionized calcium at 393 and 397; neutral calcium at 422.7; the G band near 430; neutral helium at 447 and 588; ionized helium at 468.6; magnesium near 517; iron at 527; sodium at 589. Titanium oxide bands begin at 476. No real star shows all of these at once.', '\n'.join(s))


def rect():
    """Narrow (it sits in the Dig-deeper column): the two panels side by side, small."""
    W, H = 360, 250
    k = B.Kit('dsrc')
    dips = [(0.22, 0.010, 0.35), (0.50, 0.018, 0.55), (0.78, 0.012, 0.25)]
    def cont(u): return 0.95 - 0.45 * u
    def spec(u): return cont(u) * (1 - sum(d * math.exp(-0.5 * ((u - c) / w) ** 2) for c, w, d in dips))
    s = []
    us = [i / 200 for i in range(201)]
    for i, (x0, t1, t2) in enumerate(((20, 'as it comes', ''), (200, 'divided by', 'the continuum'))):
        ch = C.Chart(k, x0, 50, x0 + 145, 190, (0, 1), (0, 1))
        s.append(ch.axes() + k.label(x0 + 2, 20, t1) + (k.label(x0 + 2, 38, t2) if t2 else ''))
        s.append(lab(k, ch.x1, ch.y1 + 18, 'wavelength →', anchor='end'))
        if i == 0:
            s.append(ch.line([(u, cont(u)) for u in us], 'muted', 1.3, '4 3'))
            s.append(ch.line([(u, spec(u)) for u in us], 'ink', 2))
            s.append(lab(k, ch.x1, ch.Y(cont(1)) + 30, 'dashed:', anchor='end') + lab(k, ch.x1, ch.Y(cont(1)) + 46, 'continuum', anchor='end'))
        else:
            s.append(ch.line([(0, 0.9), (1, 0.9)], 'muted', 1.3, '4 3'))
            s.append(ch.yticks([0, 0.9], ['0', '1']))
            s.append(ch.line([(u, 0.9 * spec(u) / cont(u)) for u in us], 'ink', 2))
            c, w, d = dips[1]; xb, yb = ch.X(c), ch.Y(0.9 * (1 - d))
            s.append(f'<path d="M{f(xb + 12)},{f(ch.Y(0.9))}h6V{f(yb)}h-6" {C.stroke("key", 1.8)}/>')
            s.append(lab(k, xb + 22, ch.Y(0.35), 'depth =', color='key') + lab(k, xb + 22, ch.Y(0.35) + 16, '1 − reading', color='key'))
    s.append(k.note(W, H, 'a made-up spectrum'))
    return k.svg(W, H, 'Dividing by the continuum',
                 'Left: a piece of a made-up spectrum as it comes, a sloping smooth curve (the continuum, dashed) with three dips cut into it. Right: the same spectrum divided by the continuum: a flat line at 1 with the same three dips. The depth of a dip is 1 minus the reading at its bottom.', '\n'.join(s))


# --------------------------------------------------------------------------- the H-R diagram
def hraxes():
    W, H = 760, 380
    k = B.Kit('dshr')
    ch = C.Chart(k, 110, 30, 700, 320, (40000, 2500), (1e-4, 1e6), xlog=True, ylog=True)
    s = [ch.grid(xs=(30000, 20000, 10000, 5000, 3000), ys=[10 ** e for e in range(-2, 6, 2)]), ch.axes(box=True)]
    s.append(ch.xticks((30000, 20000, 10000, 5000, 3000)))
    s.append(ch.yticks([10 ** e for e in range(-4, 7, 2)], ['1' if e == 0 else f'10<tspan dy="-6" font-size="9">{e if e > 0 else "−" + str(-e)}</tspan>' for e in range(-4, 7, 2)]))
    s.append(ch.xtitle('temperature (K), log scale, hot on the left', dy=44))
    s.append(ch.ytitle('luminosity in Suns, log scale', dx=62))
    for (x, y, a, t) in ((ch.x0 + 10, ch.y0 + 20, 'start', 'hot and luminous'), (ch.x1 - 10, ch.y0 + 20, 'end', 'cool and luminous'),
                         (ch.x0 + 10, ch.y1 - 12, 'start', 'hot and faint'), (ch.x1 - 10, ch.y1 - 12, 'end', 'cool and faint')):
        s.append(lab(k, x, y, t, anchor=a))
    tx, lx = 7000, 300
    X, Y = ch.P(tx, lx)
    s.append(f'<line x1="{f(X)}" y1="{f(Y)}" x2="{f(X)}" y2="{ch.y1}" {C.stroke("key", 1.3, "4 3")}/><line x1="{f(X)}" y1="{f(Y)}" x2="{ch.x0}" y2="{f(Y)}" {C.stroke("key", 1.3, "4 3")}/>')
    s.append(ch.mark(tx, lx, r=6) + k.label(X + 12, Y - 9, 'X (made up): 7,000 K, 300 L☉', color='key'))
    return k.svg(W, H, 'The frame of an H–R diagram',
                 'Luminosity compared with the Sun’s, up, on a log scale from 1 ten-thousandth to a million. Temperature across, on a log scale, running backwards: 40,000 kelvin at the left, 2,500 at the right. One made-up star, X, is read off: dashed lines down to its temperature and across to its luminosity. Each corner is named: hot and luminous, cool and luminous, hot and faint, cool and faint.', '\n'.join(s))


def inverse():
    """Narrow (it sits in the Dig-deeper column)."""
    W, H = 320, 230
    k = B.Kit('dsinv')
    sx, sy = 26, 96
    s = []
    for x, n in ((150, 1), (290, 2)):
        half = 30 * (x - sx) / (150 - sx)
        s.append(k.ray(sx, sy, x, sy - half, 'light', head='none', width=1.2) + k.ray(sx, sy, x, sy + half, 'light', head='none', width=1.2))
        step = 2 * half / n
        for i in range(n):
            for j in range(n):
                s.append(f'<rect x="{f(x - 9 + j * 6)}" y="{f(sy - half + i * step)}" width="12" height="{f(step)}" fill="#f4c64e" fill-opacity="{0.75 if n == 1 else 0.38}" {B.paint("stroke", "ink")} stroke-width="1"/>')
    s.append(k.sun(sx, sy, 9) + lab(k, sx, sy + 26, 'star', anchor='middle', color='ink'))
    s.append(lab(k, 150, sy + 52, 'distance d:', anchor='middle', color='ink') + lab(k, 150, sy + 68, '1 square', anchor='middle', color='ink'))
    s.append(lab(k, 290, sy + 96, 'distance 2d: 4 squares,', anchor='end', color='ink') + lab(k, 290, sy + 112, 'each ¼ as bright', anchor='end', color='ink'))
    return k.svg(W, H, 'The same light, spread wider',
                 'A star at the left sends its light out in all directions. A cone of light that covers one square at some distance covers four squares, two by two, at twice the distance, so each square gets a quarter as much: brightness falls as one over the distance squared.', '\n'.join(s))


# --------------------------------------------------------------------------- binaries
def algol():
    W, H = 760, 370
    k = B.Kit('dsal')
    tc, half = 390, 180
    def light(t):
        u = (t - tc) / half
        return 1.0 if abs(u) >= 1 else 1 - 0.78 * (1 - u * u) ** 1.6
    ch = C.Chart(k, 60, 200, 720, 320, (60, 720), (0.2, 1.0))
    s = []
    lv = 0.55; u = math.sqrt(1 - ((1 - lv) / 0.78) ** (1 / 1.6)); xa, xb = tc - u * half, tc + u * half
    rb, rs = 30, 16
    for x, nm in ((tc - half, 'first drop'), (tc, 'middle'), (tc + half, 'full light again')):
        cy = 70
        off = 0 if x == tc else (-(rb + rs) if x == tc - half else (rb + rs))
        s.append(C.star_disc(k, x, cy, rs, 11000))
        s.append(C.star_disc(k, x + off, cy + 6, rb, 4200, dim=0.85))
        s.append(k.ray(x, cy + rb + 34, x, ch.Y(light(x)) - 8, 'guide'))
        s.append(lab(k, x, cy + rb + 26, nm, anchor='middle', color='ink'))
    s.append(ch.fn(light, 60, 720, 330, 'ink', 2.2))
    s.append(k.ray(60, ch.y1 + 20, 724, ch.y1 + 20, 'line', head='end') + lab(k, 720, ch.y1 + 38, 'time', anchor='end'))
    s.append(lab(k, 54, ch.Y(1) + 4, 'full light', anchor='end', color='ink'))
    s.append(f'<path d="M{tc + 16},{f(ch.Y(1))}h8V{f(ch.Y(light(tc)))}h-8" {C.stroke("key", 1.8)}/>')
    s.append(lab(k, tc + 30, (ch.Y(1) + ch.Y(light(tc))) / 2 + 2, 'light lost', color='key'))
    s.append(f'<line x1="{f(xa)}" y1="{f(ch.Y(lv))}" x2="{f(xb)}" y2="{f(ch.Y(lv))}" {C.stroke(BLUE, 1.4, "4 3")}/>')
    for x, t in ((xa, 't₁'), (xb, 't₂')):
        s.append(f'<line x1="{f(x)}" y1="{f(ch.Y(lv))}" x2="{f(x)}" y2="{ch.y1 + 20}" {C.stroke(BLUE, 1, "2 3")}/>' + ch.dots([(x, lv)], BLUE, 4, edge=False)
                 + k.label(x, ch.y1 + 40, t, anchor='middle', color=BLUE))
    s.append(f'<line x1="{tc}" y1="{f(ch.Y(light(tc)) + 4)}" x2="{tc}" y2="{ch.y1 + 20}" {C.stroke(BLUE, 1.4)}/>' + lab(k, tc, ch.y1 + 38, 'minimum: halfway', anchor='middle', color=BLUE))
    s.append(lab(k, W - 10, 18, 'a made-up eclipse · the dim big star passes in front of the bright small one', anchor='end'))
    return k.svg(W, H, 'An eclipse and its light curve',
                 'Top: an eclipsing pair seen at three moments, a big dim star passing in front of a small bright one: as the eclipse starts, at the middle, and as it ends. Bottom: the light received against time, flat at full light, dipping to a minimum and coming back. The share of the light lost is 1 minus the bottom over full light. Two times on either side of the dip with the same light are joined by a level line; the minimum is halfway between them.', '\n'.join(s))


def com():
    W, H = 760, 305
    k = B.Kit('dscm')
    cx, cy, a1, a2 = 170, 150, 40, 100
    s = [k.orbit(cx, cy, a1), k.orbit(cx, cy, a2)]
    s.append(f'<path d="M{cx - 5},{cy}h10M{cx},{cy - 5}v10" {C.stroke("ink", 1.4)}/>' + lab(k, cx + 8, cy + 18, 'centre of mass', color='ink'))
    s.append(C.star_disc(k, cx - a1, cy, 16, 9000) + k.label(cx - a1, cy + 5, '1', anchor='middle', color='dark', halo=False))
    s.append(C.star_disc(k, cx + a2, cy, 10, 5200) + k.label(cx + a2, cy + 4, '2', size='sm', anchor='middle', color='dark', halo=False))
    s.append(f'<line x1="{cx - a1}" y1="{cy - 18}" x2="{cx - a1}" y2="{cy - 40}" {C.stroke(BLUE, 2.4)}/><path d="M{cx - a1},{cy - 48}l-4.5,10h9z" {C.fill(BLUE)}/>')
    s.append(k.ray(cx + a2, cy + 12, cx + a2, cy + 82, 'key'))
    s.append(lab(k, cx - a1 - 8, cy - 40, 'slow', anchor='end', color=BLUE) + lab(k, cx + a2 + 10, cy + 70, 'fast', color='key'))
    s.append(lab(k, cx, cy - a2 - 14, 'seen from above the orbit', anchor='middle'))
    s.append(k.arrow(cx, cy + a2 + 10, cx, cy + a2 + 34, 'ink') + lab(k, cx + 8, cy + a2 + 32, 'to the Earth'))
    ch = C.Chart(k, 400, 40, 730, 262, (0, 330), (-115, 115))
    s.append(ch.line([(0, 0), (330, 0)], 'muted', 1, '3 3'))
    s.append(ch.axes(bottom=False) + lab(k, ch.x0 - 8, 50, 'away', anchor='end') + lab(k, ch.x0 - 8, 256, 'toward', anchor='end'))
    for K_, c in ((-40, BLUE), (100, KEY)):
        s.append(ch.fn(lambda t, K_=K_: K_ * math.sin(2 * math.pi * t / 220), 0, 330, 200, c, 2.2))
    xq = 55 + 110
    s.append(f'<path d="M{f(ch.X(xq) + 14)},{f(ch.Y(0))}h6V{f(ch.Y(40))}h-6" {C.stroke(BLUE, 1.4)}/>' + k.label(ch.X(xq) + 26, ch.Y(20) + 5, 'K₁', color=BLUE))
    s.append(f'<path d="M{f(ch.X(55) - 14)},{f(ch.Y(0))}h-6V{f(ch.Y(100))}h6" {C.stroke("key", 1.4)}/>' + k.label(ch.X(55) - 26, ch.Y(50) + 5, 'K₂', anchor='end', color='key'))
    s.append(lab(k, ch.x1, 276, 'dotted: the speed of the pair as a whole', anchor='end'))
    s.append(lab(k, ch.x1, 293, 'velocity along the line of sight, against time · made up', anchor='end'))
    return k.svg(W, H, 'Two stars round their centre of mass',
                 'Left, seen from above: a heavy star on a small circle and a light star on a big circle, both round the centre of mass, always on opposite sides of it. The heavy star moves slower. Right: their velocities along our line of sight against time: two waves in opposite step, the light star’s taller. Their heights are K1 and K2.', '\n'.join(s))


# --------------------------------------------------------------------------- clusters
def ms(c):
    """A made-up main sequence: magnitude (bigger = fainter) against a made-up colour 0..1 (bigger = redder)."""
    return 1.0 + 7.5 * c + 2.0 * c * c


def mscol(c):
    """A star's colour for a made-up colour index 0 (blue) .. 1 (red)."""
    return B.star_colour(30000 * (1 - c) ** 2.2 + 3200)


def msfit():
    W, H = 760, 340
    k = B.Kit('dsmf')
    ch = C.Chart(k, 90, 30, 700, 300, (0, 1), (14, 0))
    cs = [0.1 + i * 0.8 / 60 for i in range(61)]
    s = [ch.axes(arrows=True)]
    s.append(ch.xtitle('colour: bluer ←   → redder', dy=24))
    s.append(ch.ytitle('magnitude: brighter up', dx=26))
    s.append(ch.line([(c, ms(c)) for c in cs], BLUE, 10, op=0.25) + ch.line([(c, ms(c) + 3) for c in cs], KEY, 10, op=0.25))
    for i in range(9):
        c = 0.15 + i * 0.09
        s.append(ch.dots([(c, ms(c))], BLUE) + ch.dots([(c + 0.03, ms(c + 0.03) + 3)], KEY))
    s.append(k.label(ch.X(0.12), ch.Y(ms(0.12)) - 14, 'the near cluster', color=BLUE))
    s.append(k.label(ch.X(0.02), 262, 'the far cluster: the same band, fainter', color='key')
             + k.leader(ch.X(0.2), 248, ch.X(0.27), ch.Y(ms(0.27) + 3) + 7))
    c = 0.62
    s.append(k.ray(ch.X(c), ch.Y(ms(c)) + 6, ch.X(c), ch.Y(ms(c) + 3) - 6, 'ink', head='both', width=1.6))
    s.append(k.label(ch.X(c) + 10, (ch.Y(ms(c)) + ch.Y(ms(c) + 3)) / 2 + 5, 'Δm'))
    s.append(k.note(W, H, 'made-up clusters · no real colours or magnitudes'))
    return k.svg(W, H, 'Sliding one main sequence onto another',
                 'A colour–magnitude diagram: colour across (redder to the right), magnitude up (brighter up). Two clusters’ main sequences have the same shape, but the farther cluster’s lies lower, fainter by the same amount at every colour. That vertical gap, delta m, is the extra distance in magnitudes.', '\n'.join(s))


def cmd():
    W, H = 760, 320
    k = B.Kit('dscmd')
    s = []
    for i, (x0, title, cut) in enumerate(((60, 'a younger cluster', 0.12), (420, 'an older cluster', 0.45))):
        ch = C.Chart(k, x0, 40, x0 + 290, 270, (0, 1), (14, 0))
        s.append(ch.axes(arrows=True) + k.label(x0 + 6, 26, title))
        s.append(ch.xtitle('bluer ←  colour  → redder', dy=24))
        cols = [0.06 + j * 0.056 for j in range(16)]
        for c in cols:
            if c < cut: continue
            s.append(f'<circle cx="{f(ch.X(c))}" cy="{f(ch.Y(ms(c) - 0.6))}" r="4.5" fill="{mscol(c)}" stroke="#1d232b" stroke-opacity="0.45" stroke-width="0.8"/>')
        if i == 1:
            cT = min(c for c in cols if c >= cut)
            X, Y = ch.P(cT, ms(cT) - 0.6)
            s.append(f'<circle cx="{f(X)}" cy="{f(Y)}" r="10" {C.stroke("ink", 1.4)}/>' + lab(k, X - 15, Y + 4, 'turnoff', anchor='end', color='ink'))
            for (c, m) in ((0.78, 2.2), (0.84, 1.8), (0.8, 2.6)):
                s.append(f'<circle cx="{f(ch.X(c))}" cy="{f(ch.Y(m))}" r="5.5" fill="{mscol(0.95)}" stroke="#1d232b" stroke-opacity="0.45" stroke-width="0.8"/>')
            s.append(lab(k, ch.X(0.8), ch.Y(1.6) - 10, 'giants', anchor='middle', color='ink'))
        else:
            s.append(lab(k, ch.X(0.18), ch.Y(ms(0.18) - 0.6) - 12, 'bright blue stars still there', color='ink'))
    s.append(k.note(W, H, 'made-up clusters · magnitude: brighter up'))
    return k.svg(W, H, 'A young and an old cluster',
                 'Two made-up colour–magnitude diagrams side by side, colour across and magnitude up. In the young cluster the main sequence runs all the way up to bright blue stars. In the old cluster the top of the main sequence is gone: the band stops at a redder, fainter point, the turnoff, and a few bright red giants sit above and to the right of it.', '\n'.join(s))


for name, fn in (('dstar_pm', pm), ('dstar_bb', bb), ('dstar_lines', lines), ('dstar_rect', rect), ('dstar_hraxes', hraxes),
                 ('dstar_inverse', inverse), ('dstar_algol', algol), ('dstar_com', com), ('dstar_msfit', msfit), ('dstar_cmd', cmd)):
    open(os.path.join(HERE, name + '.svg.html'), 'w', encoding='utf8').write(fn())
print('group D star figures written')
