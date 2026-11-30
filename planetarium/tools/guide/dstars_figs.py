"""Figures for the semester-2 star guides (group D): parallax.html#proper-motion, star-colors.html (and #spectra),
hr-diagram.html, binaries.html, clusters.html. Writes tools/guide/dstar_<name>.svg.html.

  python3 tools/guide/dstars_figs.py

dstar_pm       a star's velocity split into across and along the line of sight; the yearly angle mu at the Sun
dstar_bb       three blackbodies (photons per nm, each scaled to 1 at 550 nm) under the photometer's B, G and R bands
dstar_lines    a strip of the visible spectrum with every line the Spectra lab asks about (no real star shows them all)
dstar_rect     the same piece of spectrum as it comes and divided by the continuum: the depth of a line
dstar_hraxes   the frame of an H-R diagram (log scales, temperature running backwards), one made-up star read off it
dstar_inverse  the inverse-square law: the same light spread over a sphere twice as wide
dstar_algol    an eclipsing pair and its light curve (made-up shape): first drop, minimum, full light, the halfway rule
dstar_com      two stars round their centre of mass, and their two velocity curves
dstar_msfit    two clusters' main sequences, one shifted down by the extra distance
dstar_cmd      a young and an old cluster's colour-magnitude diagrams (made-up): the turnoff
No figure shows a lab's star or a value the labs measure: the shapes and numbers are made up, and say so."""
import math, os
HERE = os.path.dirname(os.path.abspath(__file__))
def f(x): return f"{x:.1f}"

def head(id_, title, desc, W, H, marker=False):
    m = ('<defs><marker id="dsh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
         '<path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>') if marker else ''
    return [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="{id_}t {id_}d"><title id="{id_}t">{title}</title><desc id="{id_}d">{desc}</desc>' + m]

def T(x, y, t, cls='lbl sm', anchor='start', style=''):
    st = f' style="{style}"' if style else ''
    return f'<text class="{cls}" x="{f(x)}" y="{f(y)}" text-anchor="{anchor}"{st}>{t}</text>'

def L(x1, y1, x2, y2, style='stroke:var(--f-ink);stroke-width:1.2', extra=''):
    return f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2)}" y2="{f(y2)}" style="{style}" {extra}/>'

def path(pts, style):
    return '<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + f'" style="{style}"/>'

def wl_rgb(l):
    """Dan Bruton's wavelength (nm) to colour, as the Spectrograph card uses."""
    if l < 380 or l > 750: return '#3a3440'
    if l < 440: r, g, b = -(l - 440) / 60, 0, 1
    elif l < 490: r, g, b = 0, (l - 440) / 50, 1
    elif l < 510: r, g, b = 0, 1, -(l - 510) / 20
    elif l < 580: r, g, b = (l - 510) / 70, 1, 0
    elif l < 645: r, g, b = 1, -(l - 645) / 65, 0
    else: r, g, b = 1, 0, 0
    k = 0.3 + 0.7 * (l - 380) / 40 if l < 420 else (0.3 + 0.7 * (750 - l) / 105 if l > 645 else 1)
    return '#%02x%02x%02x' % tuple(int(255 * (c * k) ** 0.8) for c in (r, g, b))

def strip(x0, x1, y, h, lo, hi, step=1):
    """A rainbow strip from lo to hi nm between x0 and x1."""
    out, n = [], int((hi - lo) / step)
    for i in range(n):
        l = lo + i * step
        xa = x0 + (x1 - x0) * (l - lo) / (hi - lo)
        out.append(f'<rect x="{f(xa)}" y="{f(y)}" width="{f((x1 - x0) * step / (hi - lo) + 0.6)}" height="{h}" style="fill:{wl_rgb(l + step / 2)}"/>')
    return ''.join(out)

# --------------------------------------------------------------------------- proper motion
def pm():
    W, H = 760, 250
    s = head('dspm', 'A star’s motion, split in two',
             'Seen from above. The Sun on the left, a star on the right, the line of sight between them. The star’s velocity through space is an arrow, split into a part along the line of sight (which the Doppler shift measures) and a part across it (which makes the star drift on the sky). The part across, over one year, spans a small angle mu at the Sun: the proper motion.', W, H, True)
    sx, sy, xs, ys = 70, 160, 470, 160
    s.append(f'<circle class="sun" cx="{sx}" cy="{sy}" r="16"/>' + T(sx, sy + 34, 'the Sun (and us)', anchor='middle'))
    s.append(L(sx, sy, xs, ys, 'stroke:var(--f-muted);stroke-width:1.2;stroke-dasharray:5 4'))
    s.append(T((sx + xs) / 2, sy + 20, 'distance <tspan font-style="italic">d</tspan>', 'lbl', 'middle'))
    vx, vy = 140, -120          # the velocity (screen)
    s.append(L(xs, ys, xs + vx, ys, 'stroke:#4f8fd6;stroke-width:2.2', 'marker-end="url(#dsh)"'))
    s.append(L(xs, ys, xs, ys + vy, 'stroke:#d2691e;stroke-width:2.2', 'marker-end="url(#dsh)"'))
    s.append(L(xs + vx, ys, xs + vx, ys + vy, 'stroke:var(--f-muted);stroke-width:1;stroke-dasharray:3 3'))
    s.append(L(xs, ys + vy, xs + vx, ys + vy, 'stroke:var(--f-muted);stroke-width:1;stroke-dasharray:3 3'))
    s.append(L(xs, ys, xs + vx, ys + vy, 'stroke:var(--f-ink);stroke-width:2.6', 'marker-end="url(#dsh)"'))
    s.append(f'<circle cx="{xs}" cy="{ys}" r="7" style="fill:#ffb36b;stroke:#9a5a10"/>' + T(xs - 12, ys + 22, 'star', anchor='end'))
    s.append(T(xs + vx + 8, ys + vy - 6, 'its velocity through space', 'lbl sm'))
    s.append(T(xs + vx / 2, ys + 22, 'along the line of sight', 'lbl sm', 'middle', 'fill:#4f8fd6'))
    s.append(T(xs + vx / 2, ys + 38, '(Doppler shift: radial velocity)', 'lbl sm', 'middle', 'fill:#4f8fd6'))
    s.append(T(xs - 10, ys + vy / 2 - 6, 'across the line of sight', 'lbl sm', 'end', 'fill:#d2691e'))
    s.append(T(xs - 10, ys + vy / 2 + 10, '(drift on the sky: proper motion)', 'lbl sm', 'end', 'fill:#d2691e'))
    # the angle mu at the Sun, to the tip of the across arrow
    a1 = math.atan2(vy, xs - sx); r = 150
    s.append(L(sx, sy, xs, ys + vy, 'stroke:#d2691e;stroke-width:1;stroke-dasharray:2 3'))
    s.append(f'<path class="dim strong" d="M{sx + r},{sy} A{r},{r} 0 0,0 {f(sx + r * math.cos(a1))},{f(sy + r * math.sin(a1))}"/>')
    s.append(T(sx + r + 8, sy - 14, 'μ', 'lbl'))
    s.append(T(W - 8, H - 8, 'seen from above · not to scale: the angle drawn far wider than it really is', 'lbl sm', 'end'))
    s.append('</svg>')
    return '\n'.join(s)

# --------------------------------------------------------------------------- colours
BANDS = {'B': (440, 40, '#3d7be0'), 'G': (550, 36, '#3fa34d'), 'R': (640, 64, '#d9483b')}
def photons(l, Tk):
    x = l * 1e-9; e = 0.0143877735 / (x * Tk)
    return 0 if e > 700 else 1 / (x ** 4 * math.expm1(e))

def bb():
    W, H = 760, 330
    s = head('dsbb', 'Three glowing bodies through three filters',
             'Brightness, counted in photons, against wavelength from 300 to 1000 nanometres, for three blackbodies at 3,500, 6,000 and 15,000 kelvin, each scaled to the same height at 550 nanometres. Under them, the three filter bands of the photometer: B centred at 440, G at 550 and R at 640 nanometres. The hottest curve is highest in the B band and lowest in R; the coolest is the other way round.', W, H)
    x0, x1, y0, y1 = 70, 730, 270, 30
    lo, hi = 300, 1000
    X = lambda l: x0 + (x1 - x0) * (l - lo) / (hi - lo)
    curves = [(3500, '#e2582b', '3,500 K'), (6000, '#c9a227', '6,000 K'), (15000, '#4f8fd6', '15,000 K')]
    data = []
    for Tk, col, lab in curves:
        n = photons(550, Tk); data.append([(l, photons(l, Tk) / n) for l in range(lo, hi + 1, 5)])
    top = 1.08 * max(v for d in data for _, v in d)
    Y = lambda v: y0 - (y0 - y1) * min(v, top) / top
    for name, (c, w, col) in BANDS.items():      # the filter bands, as tinted bells
        pts = [(X(l), y0 - 70 * math.exp(-0.5 * ((l - c) / w) ** 2)) for l in range(lo, hi + 1, 4)]
        s.append('<path d="M' + ' L'.join(f'{f(a)},{f(b)}' for a, b in pts) + f' Z" style="fill:{col};opacity:.16;stroke:{col};stroke-width:1"/>')
        s.append(T(X(c), y0 - 74, name, 'lbl', 'middle', f'fill:{col}'))
    for (Tk, col, lab), d in zip(curves, data):
        s.append(path([(X(l), Y(v)) for l, v in d if v <= top], f'fill:none;stroke:{col};stroke-width:2.4'))
    v = lambda k, l: data[k][(l - lo) // 5][1]
    s.append(T(X(310), Y(v(2, 310)) - 10, '15,000 K', 'lbl', 'start', 'fill:#4f8fd6'))
    s.append(T(X(900), Y(v(1, 900)) - 10, '6,000 K', 'lbl', 'middle', 'fill:#c9a227'))
    s.append(T(X(990), Y(v(0, 990)) + 22, '3,500 K', 'lbl', 'end', 'fill:#e2582b'))
    s.append(strip(X(380), X(750), y0 + 2, 10, 380, 750))
    s.append(L(x0, y0, x1, y0) + L(x0, y0, x0, y1 - 6))
    for l in range(300, 1001, 100):
        s.append(L(X(l), y0, X(l), y0 + 16, 'stroke:var(--f-ink);stroke-width:1') + T(X(l), y0 + 30, str(l), 'lbl sm', 'middle'))
    s.append(T((x0 + x1) / 2, y0 + 50, 'wavelength (nm)', 'lbl sm', 'middle'))
    s.append(T(x0 - 8, y1 + 4, 'photons', 'lbl sm', 'end') + T(x0 - 8, y1 + 20, 'per nm', 'lbl sm', 'end'))
    s.append(T(X(560), y1 - 12, 'each curve scaled to the same height at 550 nm', 'lbl sm', 'middle'))
    s.append('</svg>')
    return '\n'.join(s)

# --------------------------------------------------------------------------- spectra
# (nm of each line it points to, label, label x, label y): above the strip (y < 80) or below it
LINES = [((393.4, 396.8), 'Ca II 393, 397', 62, 60), ((410.2,), 'H 410', 122, 40), ((434.0,), 'H 434', 172, 60), ((486.1,), 'H 486', 265, 60),
         ((587.6,), 'He I 588', 468, 60), ((656.3,), 'H 656', 627, 60),
         ((422.7,), 'Ca I 422.7', 100, 146), ((430.5,), 'G band 430', 156, 166), ((447.1,), 'He I 447', 204, 146), ((468.6,), 'He II 468.6', 252, 166),
         ((517.3,), 'Mg 517', 322, 146), ((527.0,), 'Fe 527', 366, 166), ((589.3,), 'Na 589', 500, 146)]
def lines():
    W, H = 760, 240
    s = head('dsln', 'Where the lines are',
             'A strip of the visible spectrum from 380 to 700 nanometres with a dark line at each wavelength the Spectra lab asks about: hydrogen at 410, 434, 486 and 656; ionized calcium at 393 and 397; neutral calcium at 422.7; the G band near 430; neutral helium at 447 and 588; ionized helium at 468.6; magnesium near 517; iron at 527; sodium at 589. Titanium oxide bands begin at 476. No real star shows all of these at once.', W, H)
    x0, x1, lo, hi, y, h = 40, 720, 380, 700, 80, 44
    X = lambda l: x0 + (x1 - x0) * (l - lo) / (hi - lo)
    s.append(strip(x0, x1, y, h, lo, hi))
    for ls, lab, tx, ty in LINES:
        for l in ls:
            x = X(l)
            s.append(f'<rect x="{f(x - 1.3)}" y="{y}" width="2.6" height="{h}" style="fill:#0b0b10"/>')
            if ty < y: s.append(L(x, y, tx, ty + 4, 'stroke:var(--f-muted);stroke-width:.8'))
            else: s.append(L(x, y + h, tx, ty - 12, 'stroke:var(--f-muted);stroke-width:.8'))
        s.append(T(tx, ty, lab, 'lbl sm', 'middle', 'font-size:12px'))
    s.append(f'<path class="dim" d="M{f(X(476))},{y + h + 56} v6 H{f(X(700))} v-6"/>')
    s.append(T(X(476) + 4, y + h + 78, 'titanium oxide bands (saw-teeth) from 476 nm on, in the coolest stars', 'lbl sm', 'start', 'font-size:12px'))
    for l in range(400, 701, 50):
        s.append(T(X(l), 16, f'{l} nm', 'lbl sm', 'middle', 'font-size:12px'))
    s.append(T(W - 8, H - 4, 'every line in one strip: no real star shows them all · H = hydrogen (the Balmer lines)', 'lbl sm', 'end', 'font-size:12px'))
    s.append('</svg>')
    return '\n'.join(s)

def rect():
    W, H = 760, 280
    s = head('dsrc', 'Dividing by the continuum',
             'Left: a piece of a made-up spectrum as it comes, a sloping smooth curve (the continuum, dashed) with three dips cut into it. Right: the same spectrum divided by the continuum: a flat line at 1 with the same three dips. The depth of a dip is 1 minus the reading at its bottom.', W, H)
    dips = [(0.22, 0.010, 0.35), (0.50, 0.018, 0.55), (0.78, 0.012, 0.25)]
    def cont(u): return 0.95 - 0.45 * u
    def spec(u): return cont(u) * (1 - sum(d * math.exp(-0.5 * ((u - c) / w) ** 2) for c, w, d in dips))
    for k, (x0, title) in enumerate(((40, 'as it comes'), (410, 'divided by the continuum'))):
        x1, y0, y1 = x0 + 310, 220, 40
        X = lambda u: x0 + (x1 - x0) * u
        Y = lambda v: y0 - (y0 - y1) * v
        s.append(L(x0, y0, x1, y0) + L(x0, y0, x0, y1 - 6) + T((x0 + x1) / 2, y0 + 22, 'wavelength', 'lbl sm', 'middle') + T(x0 + 6, y1 - 12, title, 'lbl'))
        us = [i / 300 for i in range(301)]
        if k == 0:
            s.append(path([(X(u), Y(cont(u))) for u in us], 'fill:none;stroke:var(--f-muted);stroke-width:1.2;stroke-dasharray:5 4'))
            s.append(path([(X(u), Y(spec(u))) for u in us], 'fill:none;stroke:var(--f-ink);stroke-width:2'))
            s.append(T(X(0.98), Y(cont(0.98)) - 28, 'continuum', 'lbl sm', 'end'))
        else:
            s.append(L(X(0), Y(0.9), X(1), Y(0.9), 'stroke:var(--f-muted);stroke-width:1.2;stroke-dasharray:5 4') + T(x0 - 6, Y(0.9) + 4, '1', 'lbl sm', 'end'))
            s.append(L(x0 - 4, y0, x0, y0) + T(x0 - 6, y0 + 4, '0', 'lbl sm', 'end'))
            s.append(path([(X(u), Y(0.9 * spec(u) / cont(u))) for u in us], 'fill:none;stroke:var(--f-ink);stroke-width:2'))
            c, w, d = dips[1]; xb, yb = X(c), Y(0.9 * (1 - d))
            s.append(f'<path class="dim strong" d="M{f(xb + 26)},{f(Y(0.9))} h8 V{f(yb)} h-8" style="stroke:#d2691e"/>')
            s.append(T(xb + 40, (Y(0.9) + yb) / 2 + 4, 'depth', 'lbl', 'start', 'fill:#d2691e'))
            s.append(T(xb + 40, (Y(0.9) + yb) / 2 + 22, '= 1 − reading', 'lbl sm', 'start', 'fill:#d2691e'))
    s.append(T(W - 8, H - 6, 'a made-up spectrum', 'lbl sm', 'end'))
    s.append('</svg>')
    return '\n'.join(s)

# --------------------------------------------------------------------------- the H-R diagram
def hraxes():
    W, H = 760, 380
    s = head('dshr', 'The frame of an H–R diagram',
             'Luminosity compared with the Sun’s, up, on a log scale from 1 ten-thousandth to a million. Temperature across, on a log scale, running backwards: 40,000 kelvin at the left, 2,500 at the right. One made-up star, X, is read off: dashed lines down to its temperature and across to its luminosity. Each corner is named: hot and luminous, cool and luminous, hot and faint, cool and faint.', W, H, True)
    x0, x1, y0, y1 = 110, 700, 320, 30
    tlo, thi = math.log10(2500), math.log10(40000)
    X = lambda Tk: x0 + (x1 - x0) * (thi - math.log10(Tk)) / (thi - tlo)
    Y = lambda Lv: y0 - (y0 - y1) * (math.log10(Lv) + 4) / 10
    s.append(f'<rect x="{x0}" y="{y1}" width="{x1 - x0}" height="{y0 - y1}" style="fill:none;stroke:var(--f-ink);stroke-width:1.2"/>')
    for Tk in (30000, 20000, 10000, 5000, 3000):
        s.append(L(X(Tk), y0, X(Tk), y0 + 6) + T(X(Tk), y0 + 22, f'{Tk:,}', 'lbl sm', 'middle'))
    for e in range(-4, 7, 2):
        lab = '1' if e == 0 else f'10<tspan dy="-6" font-size="10">{e}</tspan>'
        s.append(L(x0 - 6, Y(10 ** e), x0, Y(10 ** e)) + T(x0 - 10, Y(10 ** e) + 5, lab, 'lbl sm', 'end'))
    s.append(T((x0 + x1) / 2, y0 + 44, 'temperature (K), log scale, hot on the left', 'lbl sm', 'middle'))
    s.append(f'<text class="lbl sm" transform="translate(40,{(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">luminosity in Suns, log scale</text>')
    for (x, y, a, t) in ((x0 + 10, y1 + 20, 'start', 'hot and luminous'), (x1 - 10, y1 + 20, 'end', 'cool and luminous'),
                         (x0 + 10, y0 - 12, 'start', 'hot and faint'), (x1 - 10, y0 - 12, 'end', 'cool and faint')):
        s.append(T(x, y, t, 'lbl sm', a))
    tx, lx = 7000, 300                  # the made-up star X
    s.append(L(X(tx), Y(lx), X(tx), y0, 'stroke:#d2691e;stroke-width:1.2;stroke-dasharray:4 3'))
    s.append(L(X(tx), Y(lx), x0, Y(lx), 'stroke:#d2691e;stroke-width:1.2;stroke-dasharray:4 3'))
    s.append(f'<circle cx="{f(X(tx))}" cy="{f(Y(lx))}" r="6" style="fill:#d2691e"/>' + T(X(tx) + 10, Y(lx) - 8, 'X (made up): 7,000 K, 300 L☉', 'lbl', 'start', 'fill:#d2691e'))
    s.append('</svg>')
    return '\n'.join(s)

def inverse():
    W, H = 760, 260
    s = head('dsinv', 'The same light, spread wider',
             'A star at the left sends its light out in all directions. A cone of light that covers one square at some distance covers four squares, two by two, at twice the distance, so each square gets a quarter as much: brightness falls as one over the distance squared.', W, H)
    sx, sy = 70, 130
    s.append(f'<circle cx="{sx}" cy="{sy}" r="12" style="fill:#ffd27a;stroke:#9a6a10"/>' + T(sx, sy + 32, 'star', 'lbl sm', 'middle'))
    for d, n in ((300, 1), (600, 2)):
        x = sx + d * 1.0 if d == 300 else 650
        half = 40 * (x - sx) / 300
        s.append(L(sx, sy, x, sy - half, 'stroke:var(--f-ray-u);stroke-width:1.2') + L(sx, sy, x, sy + half, 'stroke:var(--f-ray-u);stroke-width:1.2'))
        step = 2 * half / n
        for i in range(n):
            for j in range(n):
                s.append(f'<rect x="{f(x - 10 + j * 6)}" y="{f(sy - half + i * step)}" width="14" height="{f(step)}" style="fill:color-mix(in srgb, var(--f-sun) {60 if n == 1 else 30}%, transparent);stroke:var(--f-ink);stroke-width:1"/>')
    s.append(T(sx + 300, sy + 70, 'distance d: 1 square', 'lbl sm', 'middle') + T(650, sy + 112, 'distance 2d: 4 squares, each ¼ as bright', 'lbl sm', 'middle'))
    s.append('</svg>')
    return '\n'.join(s)

# --------------------------------------------------------------------------- binaries
def algol():
    W, H = 760, 360
    s = head('dsal', 'An eclipse and its light curve',
             'Top: an eclipsing pair seen at three moments, a big dim star passing in front of a small bright one: as the eclipse starts, at the middle, and as it ends. Bottom: the light received against time, flat at full light, dipping to a minimum and coming back. The share of the light lost is 1 minus the bottom over full light. Two times on either side of the dip with the same light are joined by a level line; the minimum is halfway between them.', W, H, True)
    x0, x1, yf, yb = 60, 720, 200, 320
    tc, half = 390, 180
    def light(x):
        u = (x - tc) / half
        return 1.0 if abs(u) >= 1 else 1 - 0.78 * (1 - u * u) ** 1.6
    Y = lambda v: yb - (yb - yf) * (v - 0.2) / 0.8
    xs = [x0 + i * (x1 - x0) / 330 for i in range(331)]
    s.append(path([(x, Y(light(x))) for x in xs], 'fill:none;stroke:var(--f-ink);stroke-width:2.2'))
    s.append(L(x0, yb + 20, x1, yb + 20, 'stroke:var(--f-ink);stroke-width:1', 'marker-end="url(#dsh)"') + T(x1, yb + 36, 'time', 'lbl sm', 'end'))
    s.append(T(x0 - 6, Y(1) + 4, 'full light', 'lbl sm', 'end'))
    # depth
    s.append(f'<path class="dim strong" d="M{tc + 16},{f(Y(1))} h8 V{f(Y(light(tc)))} h-8" style="stroke:#d2691e"/>')
    s.append(T(tc + 30, (Y(1) + Y(light(tc))) / 2 + 2, 'light lost', 'lbl sm', 'start', 'fill:#d2691e'))
    # the halfway rule
    lv = 0.55; u = math.sqrt(1 - ((1 - lv) / 0.78) ** (1 / 1.6)); xa, xb = tc - u * half, tc + u * half
    s.append(L(xa, Y(lv), xb, Y(lv), 'stroke:#4f8fd6;stroke-width:1.4;stroke-dasharray:4 3'))
    for x, t in ((xa, 't₁'), (xb, 't₂')):
        s.append(f'<circle cx="{f(x)}" cy="{f(Y(lv))}" r="4" style="fill:#4f8fd6"/>' + L(x, Y(lv), x, yb + 20, 'stroke:#4f8fd6;stroke-width:1;stroke-dasharray:2 3') + T(x, yb + 36, t, 'lbl', 'middle', 'fill:#4f8fd6'))
    s.append(L(tc, Y(light(tc)) + 4, tc, yb + 20, 'stroke:#4f8fd6;stroke-width:1.4') + T(tc, yb + 36, 'minimum: halfway', 'lbl sm', 'middle', 'fill:#4f8fd6'))
    # the four pictures, above the curve
    a, rb, rs = 1, 30, 16
    for x, lab in ((tc - half, 'first drop'), (tc, 'middle'), (tc + half, 'full light again')):
        cy = 70
        off = 0 if x == tc else (-(rb + rs) if x == tc - half else ((rb + rs) if x == tc + half else -(rb + rs + 22)))
        s.append(f'<circle cx="{x}" cy="{cy}" r="{rs}" style="fill:#dfe9ff;stroke:#7b93c4"/>')
        s.append(f'<circle cx="{x + off}" cy="{cy + 6}" r="{rb}" style="fill:#e0904a;stroke:#9a5a10;opacity:.95"/>')
        s.append(L(x, cy + rb + 14, x, Y(light(x)) - 8, 'stroke:var(--f-muted);stroke-width:.8;stroke-dasharray:2 3'))
        s.append(T(x, cy + rb + 30 if x != tc else cy + rb + 30, lab, 'lbl sm', 'middle'))
    s.append(T(W - 8, 18, 'a made-up eclipse · the dim big star passes in front of the bright small one', 'lbl sm', 'end'))
    s.append('</svg>')
    return '\n'.join(s)

def com():
    W, H = 760, 300
    s = head('dscm', 'Two stars round their centre of mass',
             'Left, seen from above: a heavy star on a small circle and a light star on a big circle, both round the centre of mass, always on opposite sides of it. The heavy star moves slower. Right: their velocities along our line of sight against time: two waves in opposite step, the light star’s taller. Their heights are K1 and K2.', W, H, True)
    cx, cy, a1, a2 = 170, 150, 40, 100
    s.append(f'<circle class="orbitc" cx="{cx}" cy="{cy}" r="{a1}"/><circle class="orbitc" cx="{cx}" cy="{cy}" r="{a2}"/>')
    s.append(L(cx - 5, cy, cx + 5, cy) + L(cx, cy - 5, cx, cy + 5) + T(cx + 8, cy + 18, 'centre of mass', 'lbl sm'))
    s.append(f'<circle cx="{cx - a1}" cy="{cy}" r="16" style="fill:#dfe9ff;stroke:#7b93c4"/>' + T(cx - a1, cy + 5, '1', 'lbl', 'middle', 'fill:#1d232b'))
    s.append(f'<circle cx="{cx + a2}" cy="{cy}" r="10" style="fill:#ffd9a8;stroke:#9a6a10"/>' + T(cx + a2, cy + 4, '2', 'lbl sm', 'middle', 'fill:#1d232b'))
    s.append(L(cx - a1, cy - 18, cx - a1, cy - 46, 'stroke:#4f8fd6;stroke-width:2.2', 'marker-end="url(#dsh)"'))
    s.append(L(cx + a2, cy + 12, cx + a2, cy + 82, 'stroke:#d2691e;stroke-width:2.2', 'marker-end="url(#dsh)"'))
    s.append(T(cx - a1 - 8, cy - 40, 'slow', 'lbl sm', 'end', 'fill:#4f8fd6') + T(cx + a2 + 10, cy + 70, 'fast', 'lbl sm', 'start', 'fill:#d2691e'))
    s.append(L(cx, cy - a2 - 26, cx, cy - a2 - 6, 'stroke:var(--f-muted)') + T(cx, cy - a2 - 30, 'seen from above the orbit', 'lbl sm', 'middle'))
    s.append(f'<path class="arrow" d="M{cx},{cy + a2 + 10} V{cy + a2 + 34}" marker-end="url(#dsh)"/>' + T(cx + 8, cy + a2 + 32, 'to the Earth', 'lbl sm'))
    # velocity curves
    x0, x1, ym = 400, 730, 150
    s.append(L(x0, ym, x1, ym, 'stroke:var(--f-muted);stroke-width:1;stroke-dasharray:3 3') + T(x1, ym - 6, 'speed of the pair as a whole', 'lbl sm', 'end'))
    s.append(L(x0, 40, x0, 262) + T(x0 - 6, 50, 'away', 'lbl sm', 'end') + T(x0 - 6, 256, 'toward', 'lbl sm', 'end'))
    xs = [x0 + i * (x1 - x0) / 200 for i in range(201)]
    for k, col in ((-40, '#4f8fd6'), (100, '#d2691e')):
        s.append(path([(x, ym - k * math.sin(2 * math.pi * (x - x0) / 220)) for x in xs], f'fill:none;stroke:{col};stroke-width:2.2'))
    xq = x0 + 55 + 110
    s.append(f'<path class="dim" d="M{xq + 14},{ym} h6 V{ym - 40} h-6" style="stroke:#4f8fd6"/>' + T(xq + 24, ym - 16, 'K₁', 'lbl', 'start', 'fill:#4f8fd6'))
    xq2 = x0 + 55
    s.append(f'<path class="dim" d="M{xq2 - 14},{ym} h-6 V{ym - 100} h6" style="stroke:#d2691e"/>' + T(xq2 - 24, ym - 50, 'K₂', 'lbl', 'end', 'fill:#d2691e'))
    s.append(T(x1, 288, 'velocity along the line of sight, against time · made up', 'lbl sm', 'end'))
    s.append('</svg>')
    return '\n'.join(s)

# --------------------------------------------------------------------------- clusters
def ms(c):
    """A made-up main sequence: magnitude (bigger = fainter) against a made-up colour 0..1 (bigger = redder)."""
    return 1.0 + 7.5 * c + 2.0 * c * c

def msfit():
    W, H = 760, 340
    s = head('dsmf', 'Sliding one main sequence onto another',
             'A colour–magnitude diagram: colour across (redder to the right), magnitude up (brighter up). Two clusters’ main sequences have the same shape, but the farther cluster’s lies lower, fainter by the same amount at every colour. That vertical gap, delta m, is the extra distance in magnitudes.', W, H, True)
    x0, x1, y0, y1 = 90, 700, 300, 30
    X = lambda c: x0 + (x1 - x0) * c
    Y = lambda m: y1 + (y0 - y1) * (m - 0) / 14
    s.append(L(x0, y0, x1, y0) + L(x0, y0, x0, y1))
    s.append(T((x0 + x1) / 2, y0 + 24, 'colour: bluer ←   → redder', 'lbl sm', 'middle'))
    s.append(f'<text class="lbl sm" transform="translate(50,{(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">magnitude: brighter up</text>')
    cs = [0.1 + i * 0.8 / 60 for i in range(61)]
    s.append(path([(X(c), Y(ms(c))) for c in cs], 'fill:none;stroke:#4f8fd6;stroke-width:9;opacity:.35;stroke-linecap:round'))
    s.append(path([(X(c), Y(ms(c) + 3)) for c in cs], 'fill:none;stroke:#d2691e;stroke-width:9;opacity:.35;stroke-linecap:round'))
    for i in range(9):
        c = 0.15 + i * 0.09
        s.append(f'<circle cx="{f(X(c))}" cy="{f(Y(ms(c)))}" r="4" style="fill:#4f8fd6"/><circle cx="{f(X(c + 0.03))}" cy="{f(Y(ms(c + 0.03) + 3))}" r="4" style="fill:#d2691e"/>')
    s.append(T(X(0.12), Y(ms(0.12)) - 14, 'the near cluster', 'lbl', 'start', 'fill:#4f8fd6'))
    s.append(T(X(0.12), Y(ms(0.12) + 3) + 30, 'the far cluster: the same band, fainter', 'lbl', 'start', 'fill:#d2691e'))
    c = 0.62
    s.append(L(X(c), Y(ms(c)) + 6, X(c), Y(ms(c) + 3) - 6, 'stroke:var(--f-ink);stroke-width:1.6', 'marker-start="url(#dsh)" marker-end="url(#dsh)"'))
    s.append(T(X(c) + 10, (Y(ms(c)) + Y(ms(c) + 3)) / 2 + 5, 'Δm', 'lbl'))
    s.append(T(W - 8, H - 4, 'made-up clusters · no real colours or magnitudes', 'lbl sm', 'end'))
    s.append('</svg>')
    return '\n'.join(s)

def cmd():
    W, H = 760, 320
    s = head('dscmd', 'A young and an old cluster',
             'Two made-up colour–magnitude diagrams side by side, colour across and magnitude up. In the young cluster the main sequence runs all the way up to bright blue stars. In the old cluster the top of the main sequence is gone: the band stops at a redder, fainter point, the turnoff, and a few bright red giants sit above and to the right of it.', W, H)
    for k, (x0, title, cut) in enumerate(((60, 'a younger cluster', 0.12), (420, 'an older cluster', 0.45))):
        x1, y0, y1 = x0 + 290, 270, 40
        X = lambda c: x0 + (x1 - x0) * c
        Y = lambda m: y1 + (y0 - y1) * m / 14
        s.append(L(x0, y0, x1, y0) + L(x0, y0, x0, y1) + T(x0 + 6, y1 - 14, title, 'lbl'))
        s.append(T((x0 + x1) / 2, y0 + 22, 'bluer ←  colour  → redder', 'lbl sm', 'middle'))
        for i in range(16):
            c = 0.06 + i * 0.056
            if c < cut: continue
            s.append(f'<circle cx="{f(X(c))}" cy="{f(Y(ms(c) - 0.6))}" r="4" style="fill:{"#7aa7ff" if c < 0.35 else ("#f1d38a" if c < 0.65 else "#f08a4b")}"/>')
        if k == 1:
            cT = min(c for c in [0.06 + i * 0.056 for i in range(16)] if c >= cut)
            s.append(f'<circle cx="{f(X(cT))}" cy="{f(Y(ms(cT) - 0.6))}" r="9" style="fill:none;stroke:var(--f-ink);stroke-width:1.4"/>')
            s.append(T(X(cT) - 14, Y(ms(cT) - 0.6) + 4, 'turnoff', 'lbl sm', 'end'))
            for (c, m) in ((0.78, 2.2), (0.84, 1.8), (0.8, 2.6)):
                s.append(f'<circle cx="{f(X(c))}" cy="{f(Y(m))}" r="5" style="fill:#e0603a"/>')
            s.append(T(X(0.8), Y(1.6) - 10, 'giants', 'lbl sm', 'middle'))
        else:
            s.append(T(X(0.18), Y(ms(0.18) - 0.6) - 12, 'bright blue stars still there', 'lbl sm'))
    s.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 4}" text-anchor="end">made-up clusters · magnitude: brighter up</text>')
    s.append('</svg>')
    return '\n'.join(s)

for name, fn in (('dstar_pm', pm), ('dstar_bb', bb), ('dstar_lines', lines), ('dstar_rect', rect), ('dstar_hraxes', hraxes),
                 ('dstar_inverse', inverse), ('dstar_algol', algol), ('dstar_com', com), ('dstar_msfit', msfit), ('dstar_cmd', cmd)):
    open(os.path.join(HERE, name + '.svg.html'), 'w', encoding='utf8').write(fn().replace('id="dsh"', f'id="{name}_h"').replace('#dsh)', f'#{name}_h)'))
print('group D star figures written')
