"""Figures for the standard-candle guides: guide/cepheid-distance.html (with RR Lyrae and the calibration lab), guide/sn-ia.html
(with sn-types) and guide/hubble.html.
cand_inverse:    the inverse-square law: the same light spread over 1, 4, 9 squares at d, 2d, 3d.
cand_lightcurve: a Cepheid's light curve (schematic): fast rise, slow fade, the period between maxima, the average.
cand_pl:         reading the period-luminosity law (the law the lab gives, Benedict et al. 2007) with a made-up period.
cand_strip:      a schematic H-R diagram: the instability strip, where the Cepheids and the RR Lyrae stars lie.
cand_ladder:     the distance ladder: which method reaches how far, and which calibrates which.
cand_wd:         a white dwarf gaining mass from a companion (one road to a Type Ia supernova).
cand_sncurve:    a Type Ia light curve (schematic): the peak and the fade in the 15 days after it.
cand_sntypes:    the two shapes the sn-types lab describes, Type Ia and Type II (schematic).
cand_doppler:    a line in the laboratory and in a receding galaxy's spectrum: the shift.
cand_angsize:    the same-sized galaxy at d and 2d looks half as big.
cand_expand:     a row of galaxies, before and after the universe stretches: each moves away at a speed proportional to its distance.
No curve here is any lab star's or supernova's: none carries a measured value, and the magnitude axes have no numbers
(except the period-luminosity law, which the lab itself prints)."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))
ORANGE = '#d2691e'
MARK = ('<defs><marker id="cdh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        '<path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>')

def head(W, H, ident, title, desc):
    return [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="{ident}t {ident}d"><title id="{ident}t">{title}</title>'
            f'<desc id="{ident}d">{desc}</desc>' + MARK]

def path(pts):
    return 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts)

def ceph(phi, rise=0.28):
    """A Cepheid-like brightness, 1 at maximum and 0 at minimum: a slow fade, then a fast rise (phi from maximum, in cycles)."""
    phi %= 1
    if phi < 1 - rise: return 0.5 * (1 + math.cos(math.pi * phi / (1 - rise)))
    return 0.5 * (1 - math.cos(math.pi * (phi - (1 - rise)) / rise))

def wave_rgb(l):
    """Dan Bruton's colour for a wavelength in nm (as the planetarium's spectrograph draws its strip)."""
    r = g = b = 0.0
    if l < 380: return (70, 50, 90)
    if l > 750: return (90, 40, 40)
    if l < 440: r, b = -(l - 440) / 60, 1
    elif l < 490: g, b = (l - 440) / 50, 1
    elif l < 510: g, b = 1, -(l - 510) / 20
    elif l < 580: r, g = (l - 510) / 70, 1
    elif l < 645: r, g = 1, -(l - 645) / 65
    else: r = 1
    k = 0.3 + 0.7 * (l - 380) / 40 if l < 420 else (0.3 + 0.7 * (750 - l) / 50 if l > 700 else 1)
    return tuple(round(255 * (v * k) ** 0.8) for v in (r, g, b))

# ------------------------------------------------------------------------------------------------ the inverse-square law
def inverse():
    W, H = 760, 290
    x0, cy, d, s = 70, 140, 190, 46
    o = head(W, H, 'cdf1', 'The inverse-square law',
             'A star on the left sends its light out in all directions. The light that crosses one square at distance d has spread over four '
             'squares of the same size at 2d and nine at 3d, so each square gets a quarter, then a ninth, of the light.')
    o.append(f'<circle class="sun" cx="{x0}" cy="{cy}" r="16"/><text class="lbl sm" x="{x0}" y="{cy + 36}" text-anchor="middle">star</text>')
    for sgn in (-1, 1):
        o.append(f'<line class="sight" x1="{x0}" y1="{cy}" x2="{f(x0 + 3 * d + 30)}" y2="{f(cy + sgn * (1.5 * s) * (3 * d + 30) / (3 * d))}" style="stroke-dasharray:6 4"/>')
    for k in (1, 2, 3):
        x, h = x0 + k * d, k * s
        for i in range(k):
            for j in range(k):
                hit = i == 0 and j == 0
                o.append(f'<rect x="{f(x - h / 2 + i * s)}" y="{f(cy - h / 2 + j * s)}" width="{s}" height="{s}" '
                         f'style="fill:{"color-mix(in srgb, " + ORANGE + " 45%, transparent)" if hit else "color-mix(in srgb, var(--f-sun) 22%, transparent)"};stroke:var(--f-ink);stroke-width:1"/>')
        lab = ('<tspan font-weight="700">d</tspan>: 1 square', 'all the light') if k == 1 else \
              (f'{k}d: {k * k} squares', 'each gets ' + ('a quarter' if k == 2 else 'a ninth'))
        o.append(f'<text class="lbl" x="{x}" y="{f(cy + h / 2 + 24)}" text-anchor="middle">{lab[0]}</text>'
                 f'<text class="lbl sm" x="{x}" y="{f(cy + h / 2 + 42)}" text-anchor="middle">{lab[1]}</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">twice as far: a quarter as bright · three times as far: a ninth</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ a Cepheid's light curve
def lightcurve():
    W, H = 760, 300
    x0, x1, yt, yb = 70, 730, 40, 230
    P = 250.0                                    # drawing units per cycle
    t0 = 60                                      # the first maximum, drawing units from x0
    Y = lambda b: yb - 20 - b * (yb - yt - 40)
    o = head(W, H, 'cdf2', 'A Cepheid’s light curve',
             'Brightness against time for a Cepheid, brighter upward. The star brightens quickly and fades slowly, over and over. One period P runs from one '
             'maximum to the next. A dashed line marks the average brightness over a cycle.')
    o.append(f'<line class="dim" x1="{x0}" y1="{yb}" x2="{x1}" y2="{yb}" marker-end="url(#cdh)"/><line class="dim" x1="{x0}" y1="{yb}" x2="{x0}" y2="{yt - 10}" marker-end="url(#cdh)"/>')
    o.append(f'<text class="lbl sm" x="{x1}" y="{yb + 20}" text-anchor="end">time (days)</text>')
    o.append(f'<text class="lbl sm" transform="translate({x0 - 16},{(yt + yb) / 2}) rotate(-90)" text-anchor="middle">magnitude (brighter ↑)</text>')
    pts = [(x0 + u, Y(ceph((u - t0) / P))) for u in [i * 0.5 for i in range(int((x1 - x0 - 10) * 2))]]
    o.append(f'<path d="{path(pts)}" style="fill:none;stroke:var(--f-ink);stroke-width:2.4"/>')
    mean = sum(ceph(i / 1000) for i in range(1000)) / 1000
    o.append(f'<line x1="{x0}" y1="{f(Y(mean))}" x2="{x1 - 10}" y2="{f(Y(mean))}" style="stroke:{ORANGE};stroke-width:1.5;stroke-dasharray:6 4"/>'
             f'<text class="lbl sm" x="{x0 + 8}" y="{f(Y(mean) - 7)}" style="fill:{ORANGE}">average</text>')
    m1, m2 = x0 + t0, x0 + t0 + P
    for m in (m1, m2):
        o.append(f'<line class="guide-l" x1="{m}" y1="{Y(1) - 4}" x2="{m}" y2="{yb}"/>')
    o.append(f'<path class="arrow" marker-start="url(#cdh)" marker-end="url(#cdh)" d="M{m1 + 3},{yt - 2} L{m2 - 3},{yt - 2}"/>'
             f'<text class="lbl" x="{(m1 + m2) / 2}" y="{yt - 9}" text-anchor="middle">one period, <tspan font-style="italic">P</tspan></text>')
    # the fast rise and the slow fade, labelled on the second cycle
    rx = x0 + t0 + P - 0.14 * P
    o.append(f'<text class="lbl sm" x="{f(rx - 12)}" y="{f(Y(0.5))}" text-anchor="end">fast rise</text>')
    o.append(f'<text class="lbl sm" x="{f(m2 + 0.33 * P)}" y="{f(Y(0.62) - 6)}">slow fade</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">schematic: a made-up Cepheid, no numbers</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ the period-luminosity law
def pl():
    W, H = 760, 340
    x0, x1, yt, yb = 90, 700, 30, 280
    L0, L1, M0, M1 = 0.4, 1.7, -1.5, -6.5        # log P range; M from faint (bottom) to bright (top)
    X = lambda lp: x0 + (lp - L0) / (L1 - L0) * (x1 - x0)
    Y = lambda M: yb - (M - M0) / (M1 - M0) * (yb - yt)
    law = lambda lp: -2.43 * (lp - 1) - 4.05
    o = head(W, H, 'cdf3', 'Reading the period–luminosity law',
             'A graph of absolute magnitude against the logarithm of the period, brighter upward. The straight line is the law the lab gives. '
             'For a Cepheid with a period of 16 days, an example, go up from its log P to the line, then across to read its absolute magnitude.')
    for M in range(-2, -7, -1):
        o.append(f'<line x1="{x0}" y1="{f(Y(M))}" x2="{x1}" y2="{f(Y(M))}" style="stroke:var(--rule);stroke-width:1"/>'
                 f'<text class="lbl sm" x="{x0 - 8}" y="{f(Y(M) + 4)}" text-anchor="end">−{-M}</text>')
    for lp in (0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6):
        o.append(f'<line x1="{f(X(lp))}" y1="{yb}" x2="{f(X(lp))}" y2="{yb + 5}" style="stroke:var(--f-ink)"/>'
                 f'<text class="lbl sm" x="{f(X(lp))}" y="{yb + 20}" text-anchor="middle">{lp:.1f}</text>')
    for P in (3, 5, 10, 20, 40):
        o.append(f'<line x1="{f(X(math.log10(P)))}" y1="{yt}" x2="{f(X(math.log10(P)))}" y2="{yt - 5}" style="stroke:var(--f-muted)"/>'
                 f'<text class="lbl sm" x="{f(X(math.log10(P)))}" y="{yt - 9}" text-anchor="middle">{P} d</text>')
    o.append(f'<line class="dim" x1="{x0}" y1="{yb}" x2="{x1}" y2="{yb}"/><line class="dim" x1="{x0}" y1="{yb}" x2="{x0}" y2="{yt}"/>')
    o.append(f'<text class="lbl sm" x="{(x0 + x1) / 2}" y="{H - 4}" text-anchor="middle">log <tspan font-style="italic">P</tspan> (the period in days) · the period itself along the top</text>')
    o.append(f'<text class="lbl sm" transform="translate(30,{(yt + yb) / 2}) rotate(-90)" text-anchor="middle">absolute magnitude <tspan font-style="italic">M</tspan> (brighter ↑)</text>')
    o.append(f'<line x1="{f(X(L0))}" y1="{f(Y(law(L0)))}" x2="{f(X(L1))}" y2="{f(Y(law(L1)))}" style="stroke:{ORANGE};stroke-width:2.6"/>')
    o.append(f'<text class="lbl" x="{f(X(1.42))}" y="{f(Y(law(1.42)) + 26)}" style="fill:{ORANGE}">the law</text>')
    lp = 1.2; M = law(lp)
    o.append(f'<path class="arrow" marker-end="url(#cdh)" d="M{f(X(lp))},{yb - 2} L{f(X(lp))},{f(Y(M) + 5)}"/>')
    o.append(f'<path class="arrow" marker-end="url(#cdh)" d="M{f(X(lp) - 3)},{f(Y(M))} L{x0 + 4},{f(Y(M))}"/>')
    o.append(f'<circle cx="{f(X(lp))}" cy="{f(Y(M))}" r="5" class="dotc2"/>')
    o.append(f'<text class="lbl sm" x="{f(X(lp) + 8)}" y="{yb - 12}">1: your period (here 16 days, an example)</text>')
    o.append(f'<text class="lbl sm" x="{x0 + 10}" y="{f(Y(M) - 8)}">2: read off <tspan font-style="italic">M</tspan></text>')
    o.append(f'<text class="lbl sm" x="{x0 + 10}" y="{yt + 16}">brighter Cepheids pulse more slowly</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ the instability strip
def strip():
    W, H = 760, 340
    x0, x1, yt, yb = 80, 720, 24, 290
    o = head(W, H, 'cdf4', 'Where the pulsating stars are on the H–R diagram',
             'A schematic Hertzsprung–Russell diagram: luminosity upward, temperature decreasing to the right. The main sequence runs from '
             'hot and bright at the top left to cool and faint at the bottom right. A narrow, nearly vertical band, the instability strip, crosses '
             'it. Where the strip crosses the bright supergiants are the Cepheids; lower down, where it crosses the horizontal branch of old stars, '
             'are the RR Lyrae stars, all at nearly the same luminosity.')
    o.append(f'<line class="dim" x1="{x0}" y1="{yb}" x2="{x1}" y2="{yb}"/><line class="dim" x1="{x0}" y1="{yb}" x2="{x0}" y2="{yt}"/>')
    o.append(f'<text class="lbl sm" x="{(x0 + x1) / 2}" y="{yb + 22}" text-anchor="middle">surface temperature: hot (blue) ← → cool (red)</text>')
    o.append(f'<text class="lbl sm" transform="translate({x0 - 14},{(yt + yb) / 2}) rotate(-90)" text-anchor="middle">luminosity (brighter ↑)</text>')
    ms = [(130, 50), (220, 105), (330, 165), (450, 215), (580, 255), (690, 278)]
    o.append(f'<path d="{path(ms)}" style="fill:none;stroke:var(--f-muted);stroke-width:16;stroke-linecap:round;stroke-linejoin:round;opacity:.35"/>')
    o.append(f'<text class="lbl sm" x="500" y="214">main sequence</text>')
    o.append(f'<path d="M560,150 Q600,110 660,70" style="fill:none;stroke:#b4532a;stroke-width:12;stroke-linecap:round;opacity:.35"/><text class="lbl sm" x="610" y="140">red giants</text>')
    o.append(f'<path d="M300,140 L425,140" style="fill:none;stroke:var(--f-muted);stroke-width:8;stroke-linecap:round;opacity:.5"/>'
             f'<text class="lbl sm" x="435" y="144">horizontal branch</text>')
    # the strip: a slanted band
    o.append(f'<path d="M356,30 L408,30 L382,282 L330,282 Z" style="fill:color-mix(in srgb, {ORANGE} 18%, transparent);stroke:{ORANGE};stroke-width:1;stroke-dasharray:4 3"/>')
    o.append(f'<text class="lbl" x="260" y="268" text-anchor="end" style="fill:{ORANGE}">the instability strip</text><path class="arrow" marker-end="url(#cdh)" d="M265,262 L360,250"/>')
    for (x, y) in ((380, 52), (378, 74), (376, 96), (374, 112)):
        o.append(f'<circle cx="{x}" cy="{y}" r="6" style="fill:#f4c64e;stroke:#a5700b"/>')
    o.append(f'<text class="lbl" x="418" y="66">Cepheids</text><text class="lbl sm" x="418" y="84">young, massive supergiants:</text><text class="lbl sm" x="418" y="101">the brighter, the slower they pulse</text>')
    for x in (362, 370, 378):
        o.append(f'<circle cx="{x}" cy="140" r="5" style="fill:#f4c64e;stroke:#a5700b"/>')
    o.append(f'<text class="lbl" x="240" y="124" text-anchor="end">RR Lyrae stars</text><text class="lbl sm" x="240" y="142" text-anchor="end">old stars, all nearly</text><text class="lbl sm" x="240" y="159" text-anchor="end">equally luminous</text>'
             f'<path class="arrow" marker-end="url(#cdh)" d="M246,138 L292,140"/>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">schematic, not to scale</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ the distance ladder
def ladder():
    W, H = 760, 365
    x0, x1 = 60, 740
    D0, D1 = 0, 10                                # log10 of the distance in parsecs: 1 pc to 10 Gpc
    X = lambda lg: x0 + (lg - D0) / (D1 - D0) * (x1 - x0)
    rungs = [('Parallax', 'the Earth’s orbit as a baseline', 0.0, 3.7, '#7c9bc4'),
             ('Cepheids in the Milky Way', 'calibrated by their parallaxes', 2.2, 3.6, '#e7c22b'),
             ('RR Lyrae stars', 'old stars: the globular clusters, nearby galaxies', 2.3, 6.0, '#d9a441'),
             ('Cepheids in other galaxies', 'the Hubble Space Telescope reaches about 40 Mpc', 5.5, 7.6, '#e7c22b'),
             ('Type Ia supernovae', 'calibrated in galaxies with Cepheids', 6.8, 9.8, ORANGE),
             ('The Hubble law', 'redshift gives distance, once H₀ is known', 7.5, 10.0, '#9a6bc4')]
    o = head(W, H, 'cdf5', 'The distance ladder',
             'Bars along a distance scale from 1 parsec to 10 billion parsecs, each tenfold step the same width. Parallax reaches a few thousand parsecs. '
             'Cepheids in the Milky Way overlap it and are calibrated by it. RR Lyrae stars reach the globular clusters and the nearest galaxies. '
             'Cepheids in other galaxies reach about 40 million parsecs. Type Ia supernovae, calibrated in galaxies that also have Cepheids, reach '
             'billions of parsecs, and so does the Hubble law. Each rung is calibrated on the one below it.')
    y = 40
    for i, (name, note, a, b, col) in enumerate(rungs):
        o.append(f'<rect x="{f(X(a))}" y="{y}" width="{f(X(b) - X(a))}" height="20" rx="5" style="fill:color-mix(in srgb, {col} 55%, transparent);stroke:{col}"/>')
        tx = X(a) + 8 if X(b) - X(a) > 220 else X(b) + 8
        anchor = 'start'
        if X(b) + 230 > x1 and X(b) - X(a) <= 220: tx, anchor = X(a) - 8, 'end'
        o.append(f'<text class="lbl sm2" x="{f(tx)}" y="{y + 15}" text-anchor="{anchor}" style="fill:var(--f-ink)">{name}</text>')
        o.append(f'<text class="lbl sm" x="{f(tx)}" y="{y + 33}" text-anchor="{anchor}">{note}</text>')
        y += 42
    ya = y + 4
    o.append(f'<line class="dim" x1="{x0}" y1="{ya}" x2="{x1}" y2="{ya}"/>')
    for lg, lab in ((0, '1 pc'), (2, '100 pc'), (3, '1 kpc'), (4, '10 kpc'), (6, '1 Mpc'), (8, '100 Mpc'), (9, '1 Gpc'), (10, '10 Gpc')):
        o.append(f'<line x1="{f(X(lg))}" y1="{ya}" x2="{f(X(lg))}" y2="{ya + 5}" style="stroke:var(--f-ink)"/>'
                 f'<text class="lbl sm" x="{f(X(lg))}" y="{ya + 20}" text-anchor="{"start" if lg == 0 else ("end" if lg == 10 else "middle")}">{lab}</text>')
    for lg, lab in ((1.1, 'nearest stars'), (4.4, 'across the Milky Way'), (5.9, 'Andromeda')):
        o.append(f'<text class="lbl sm" x="{f(X(lg))}" y="{ya + 38}" text-anchor="middle" style="font-style:italic">{lab}</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 4}" text-anchor="end">each tenfold step in distance is the same width · ranges approximate</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ a white dwarf and its companion
def wd():
    W, H = 760, 240
    o = head(W, H, 'cdf6', 'A white dwarf gaining mass',
             'A large companion star on the left loses gas, which streams across to a small white dwarf on the right and swirls round it in a disc '
             'before falling on. The white dwarf, about the size of the Earth but with roughly the Sun’s mass, grows until it nears 1.4 times the '
             'Sun’s mass, the most a white dwarf can have.')
    o.append(f'<circle cx="190" cy="115" r="82" style="fill:#e88a4a;stroke:#a24d17;stroke-width:1.2"/>')
    o.append(f'<text class="lbl" x="190" y="225" text-anchor="middle">companion star</text>')
    o.append(f'<path d="M268,96 C330,70 420,70 470,98" style="fill:none;stroke:#e88a4a;stroke-width:6;stroke-linecap:round;opacity:.75"/>')
    o.append(f'<path class="arrow" marker-end="url(#cdh)" d="M330,62 L420,62"/><text class="lbl sm" x="375" y="52" text-anchor="middle">gas flows over</text>')
    o.append(f'<ellipse cx="520" cy="112" rx="70" ry="16" style="fill:color-mix(in srgb, #e88a4a 35%, transparent);stroke:#c86a2a;stroke-width:1"/>')
    o.append(f'<circle cx="520" cy="112" r="7" style="fill:#eef3ff;stroke:#7f95c0;stroke-width:1.5"/>')
    o.append(f'<text class="lbl" x="520" y="160" text-anchor="middle">white dwarf</text><text class="lbl sm" x="520" y="178" text-anchor="middle">Earth-sized, about the Sun’s mass</text>')
    o.append(f'<text class="lbl sm" x="520" y="200" text-anchor="middle">near 1.4 Suns: carbon ignites, the star blows apart</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">not to scale</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ a Type Ia light curve
def ia_mag(t):
    """Magnitudes below the peak for a schematic Type Ia, t days from the peak (shape only: not any real supernova's numbers)."""
    if t < -18: return None
    if t <= 0:
        fl = math.sin(math.pi / 2 * (t + 18) / 18) ** 2
        return None if fl < 0.025 else -2.5 * math.log10(fl)
    return 1.9 * (1 - math.exp(-t / 22)) + 0.012 * t

def sncurve():
    W, H = 760, 300
    x0, x1, yt, yb = 80, 720, 30, 250
    T0, T1 = -22, 62
    X = lambda t: x0 + (t - T0) / (T1 - T0) * (x1 - x0)
    Y = lambda dm: yt + 10 + dm / 4.2 * (yb - yt - 10)
    o = head(W, H, 'cdf7', 'A Type Ia supernova’s light curve',
             'Brightness against days from the peak, brighter upward. The supernova brightens for about two and a half weeks to a peak, then fades, '
             'quickly at first and then more slowly. The drop in magnitude in the 15 days after the peak is marked.')
    o.append(f'<line class="dim" x1="{x0}" y1="{yb}" x2="{x1}" y2="{yb}"/><line class="dim" x1="{x0}" y1="{yb}" x2="{x0}" y2="{yt}"/>')
    for t in range(-20, 61, 10):
        o.append(f'<line x1="{f(X(t))}" y1="{yb}" x2="{f(X(t))}" y2="{yb + 5}" style="stroke:var(--f-ink)"/><text class="lbl sm" x="{f(X(t))}" y="{yb + 20}" text-anchor="middle">{t}</text>')
    o.append(f'<text class="lbl sm" x="{(x0 + x1) / 2}" y="{H - 6}" text-anchor="middle">days from the peak</text>')
    o.append(f'<text class="lbl sm" transform="translate({x0 - 16},{(yt + yb) / 2}) rotate(-90)" text-anchor="middle">magnitude (brighter ↑)</text>')
    pts = [(X(t / 4), Y(ia_mag(t / 4))) for t in range(T0 * 4, T1 * 4 + 1) if ia_mag(t / 4) is not None and ia_mag(t / 4) < 4.1]
    o.append(f'<path d="{path(pts)}" style="fill:none;stroke:var(--f-ink);stroke-width:2.4"/>')
    o.append(f'<line class="guide-l" x1="{f(X(0))}" y1="{f(Y(0))}" x2="{f(X(24))}" y2="{f(Y(0))}"/>')
    o.append(f'<line class="guide-l" x1="{f(X(0))}" y1="{f(Y(0))}" x2="{f(X(0))}" y2="{yb}"/><line class="guide-l" x1="{f(X(15))}" y1="{f(Y(ia_mag(15)))}" x2="{f(X(15))}" y2="{yb}"/>')
    o.append(f'<path class="arrow" style="stroke:{ORANGE};stroke-width:2" marker-start="url(#cdh)" marker-end="url(#cdh)" d="M{f(X(22))},{f(Y(0) + 3)} L{f(X(22))},{f(Y(ia_mag(15)) - 3)}"/>')
    o.append(f'<line class="guide-l" x1="{f(X(15))}" y1="{f(Y(ia_mag(15)))}" x2="{f(X(24))}" y2="{f(Y(ia_mag(15)))}"/>')
    o.append(f'<text class="lbl" x="{f(X(24))}" y="{f((Y(0) + Y(ia_mag(15))) / 2 + 5)}" style="fill:{ORANGE}">the fade in 15 days</text>')
    o.append(f'<text class="lbl sm" x="{f(X(0))}" y="{f(Y(0) - 10)}" text-anchor="middle">peak</text>')
    o.append(f'<text class="lbl sm" x="{f(X(-17))}" y="{f(Y(2.6))}" text-anchor="end">rise</text>')
    o.append(f'<text class="lbl sm" x="{f(X(48))}" y="{f(Y(ia_mag(48)) - 12)}" text-anchor="middle">slow tail</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{yt}" text-anchor="end">schematic: no magnitudes</text>')
    o.append('</svg>')
    return '\n'.join(o)

def sntypes():
    W, H = 760, 300
    x0, x1, yt, yb = 80, 720, 30, 250
    T0, T1 = 0, 130
    X = lambda t: x0 + (t - T0) / (T1 - T0) * (x1 - x0)
    Y = lambda dm: yt + 10 + dm / 5 * (yb - yt - 10)
    def ii(t):                               # schematic Type II-P: a rise of days, a plateau, a drop, a slow tail
        if t < 1: return None
        if t < 8: return 2.5 * (1 - (t - 1) / 7) ** 2 + 0.0
        if t < 85: return (t - 8) * 0.012
        if t < 105: return 0.92 + 2.3 * (0.5 - 0.5 * math.cos(math.pi * (t - 85) / 20))
        return 3.22 + 0.01 * (t - 105)
    def ia(t):
        m = ia_mag(t - 19)
        return m
    o = head(W, H, 'cdf8', 'Two kinds of supernova light curve',
             'Schematic light curves, brighter upward, against days since the explosion, each drawn from its own peak. Type Ia: a rise of two to three '
             'weeks, then a steady fade that slows into a tail. Type II: a rise of a few days, a long flat plateau, a sudden drop, then a slow tail.')
    o.append(f'<line class="dim" x1="{x0}" y1="{yb}" x2="{x1}" y2="{yb}"/><line class="dim" x1="{x0}" y1="{yb}" x2="{x0}" y2="{yt}"/>')
    for t in range(0, 131, 20):
        o.append(f'<line x1="{f(X(t))}" y1="{yb}" x2="{f(X(t))}" y2="{yb + 5}" style="stroke:var(--f-ink)"/><text class="lbl sm" x="{f(X(t))}" y="{yb + 20}" text-anchor="middle">{t}</text>')
    o.append(f'<text class="lbl sm" x="{(x0 + x1) / 2}" y="{H - 6}" text-anchor="middle">days since the explosion</text>')
    o.append(f'<text class="lbl sm" transform="translate({x0 - 16},{(yt + yb) / 2}) rotate(-90)" text-anchor="middle">below its own peak (brighter ↑)</text>')
    a = [(X(t / 4), Y(ia(t / 4))) for t in range(0, T1 * 4) if ia(t / 4) is not None and ia(t / 4) < 4.8]
    b = [(X(t / 4), Y(ii(t / 4))) for t in range(0, T1 * 4) if ii(t / 4) is not None and ii(t / 4) < 4.8]
    o.append(f'<path d="{path(a)}" style="fill:none;stroke:{ORANGE};stroke-width:2.6"/>')
    o.append(f'<path d="{path(b)}" style="fill:none;stroke:#5b7fb8;stroke-width:2.6;stroke-dasharray:8 4"/>')
    o.append(f'<text class="lbl" x="{f(X(36))}" y="{f(Y(1.9))}" style="fill:{ORANGE}">Type Ia</text><text class="lbl sm" x="{f(X(36))}" y="{f(Y(1.9) + 17)}">a steady fade</text>')
    o.append(f'<text class="lbl" x="{f(X(50))}" y="{f(Y(0.55) - 10)}" style="fill:#5b7fb8">Type II</text><text class="lbl sm" x="{f(X(60))}" y="{f(Y(0.55) - 10)}">the plateau</text>')
    o.append(f'<text class="lbl sm" x="{f(X(97))}" y="{f(Y(2.1))}">the drop</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{yt}" text-anchor="end">schematic: each drawn from its own peak; not their real brightness</text>')
    o.append('</svg>')
    return '\n'.join(o)

# ------------------------------------------------------------------------------------------------ the Doppler shift
def doppler():
    W, H = 760, 250
    x0, x1 = 60, 720
    L0, L1 = 380, 420
    X = lambda l: x0 + (l - L0) / (L1 - L0) * (x1 - x0)
    K, Hl, z = 393.37, 396.85, 0.035      # an exaggerated, made-up shift
    o = head(W, H, 'cdf9', 'A redshift',
             'Two strips of spectrum from 380 to 420 nanometres. Top: in the laboratory, the dark calcium K and H lines at 393.37 and 396.85 nm. '
             'Bottom: in the light of a galaxy moving away from us, the same pair of lines shifted to longer wavelengths, toward the red. '
             'The shift of the K line is marked delta lambda.')
    stops = ''.join(f'<stop offset="{(l - L0) / (L1 - L0):.3f}" stop-color="rgb{wave_rgb(l)}"/>' for l in range(L0, L1 + 1, 4))
    o.append(f'<defs><linearGradient id="cdsp" x1="0" x2="1" y1="0" y2="0">{stops}</linearGradient></defs>')
    for (y, lab, sh) in ((30, 'in the laboratory', 0), (130, 'a galaxy moving away', z)):
        o.append(f'<rect x="{x0}" y="{y}" width="{x1 - x0}" height="40" style="fill:url(#cdsp)"/>')
        for l in (K, Hl):
            o.append(f'<rect x="{f(X(l * (1 + sh)) - 2.5)}" y="{y}" width="5" height="40" style="fill:#05070a"/>')
        o.append(f'<text class="lbl" x="{x0}" y="{y - 8}">{lab}</text>')
    for l, n in ((K, 'K'), (Hl, 'H')):
        o.append(f'<text class="lbl sm" x="{f(X(l))}" y="{88}" text-anchor="middle">{n}</text>')
        o.append(f'<line class="guide-l" x1="{f(X(l))}" y1="100" x2="{f(X(l))}" y2="210"/>')
    o.append(f'<path class="arrow" style="stroke:{ORANGE};stroke-width:2" marker-end="url(#cdh)" d="M{f(X(K))},{206} L{f(X(K * (1 + z)) - 2)},{206}"/>'
             f'<text class="lbl" x="{f((X(K) + X(K * (1 + z))) / 2)}" y="{226}" text-anchor="middle" style="fill:{ORANGE}">Δλ</text>')
    for l in (380, 390, 400, 410, 420):
        o.append(f'<text class="lbl sm" x="{f(X(l))}" y="{188}" text-anchor="middle">{l} nm</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">the shift is made up and exaggerated</text>')
    o.append('</svg>')
    return '\n'.join(o)

def galaxy(cx, cy, rx):
    return (f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx * 0.32)}" ry="{f(rx)}" style="fill:color-mix(in srgb, #c9b98f 45%, transparent);stroke:#8e7a4a;stroke-width:1"/>'
            f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx * 0.1)}" ry="{f(rx * 0.22)}" style="fill:#f1e4bd"/>')

def angsize():
    W, H = 760, 260
    ex, cy, d, D = 60, 130, 270, 96
    o = head(W, H, 'cdf10', 'Angular size and distance',
             'An eye on the left. Two galaxies of the same true diameter D, one at distance d and one at 2d. Lines from the eye to the edges of '
             'each show the angle it covers: the farther one covers half the angle.')
    o.append(f'<circle cx="{ex}" cy="{cy}" r="7" class="dotc2"/><text class="lbl sm" x="{ex}" y="{cy + 26}" text-anchor="middle">you</text>')
    for k, cls, lab in ((1, 'sight', 'θ'), (2, 'dim', '')):
        gx = ex + k * d
        o.append(f'<line class="{cls}" x1="{ex}" y1="{cy}" x2="{gx}" y2="{cy - D / 2}"/><line class="{cls}" x1="{ex}" y1="{cy}" x2="{gx}" y2="{cy + D / 2}"/>')
        o.append(galaxy(gx, cy, D / 2))
        o.append(f'<text class="lbl" x="{gx}" y="{cy + D / 2 + 22}" text-anchor="middle">at {"" if k == 1 else "2"}<tspan font-style="italic">d</tspan></text>')
    o.append(f'<path class="brk" d="M{ex + 2 * d + 30},{cy - D / 2} h8 v{D} h-8"/><text class="lbl" x="{ex + 2 * d + 46}" y="{cy - 4}">true size <tspan font-style="italic">D</tspan>,</text><text class="lbl" x="{ex + 2 * d + 46}" y="{cy + 14}">the same</text>')
    a = math.atan(D / 2 / d)
    o.append(f'<path class="extra" d="M{f(ex + 60 * math.cos(a))},{f(cy - 60 * math.sin(a))} A60,60 0 0,1 {f(ex + 60 * math.cos(a))},{f(cy + 60 * math.sin(a))}"/>')
    o.append(f'<text class="lbl" x="{ex + 68}" y="{cy + 5}">θ</text>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">twice as far, half the angle · the angles drawn far larger than any galaxy’s</text>')
    o.append('</svg>')
    return '\n'.join(o)

def expand():
    W, H = 760, 230
    x0, gap = 70, 100
    o = head(W, H, 'cdf11', 'Everything moves away from everything',
             'Two rows of five galaxies, A to E, equally spaced. In the lower row, a while later, every gap has grown by half. Seen from A, '
             'B has moved half a gap, C a whole gap, D one and a half, E two: the farther the galaxy, the farther it has moved in the same time, '
             'so the faster it is moving away.')
    for row, (y, sc, lab) in enumerate(((60, 1.0, 'earlier'), (150, 1.5, 'later: every gap 1.5 times as big'))):
        o.append(f'<text class="lbl sm" x="{x0 - 20}" y="{y - 22}">{lab}</text>')
        for i, n in enumerate('ABCDE'):
            x = x0 + i * gap * sc
            o.append(galaxy(x, y, 13) + f'<text class="lbl" x="{f(x)}" y="{y + 32}" text-anchor="middle">{n}</text>')
            if row == 1 and i:
                xe = x0 + i * gap
                o.append(f'<path class="arrow" style="stroke:{ORANGE};stroke-width:2" marker-end="url(#cdh)" d="M{f(xe)},{y - 20} L{f(x - 3)},{y - 20}"/>')
                o.append(f'<line class="guide-l" x1="{f(xe)}" y1="{y - 104 + 20}" x2="{f(xe)}" y2="{y - 20}"/>')
    o.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 6}" text-anchor="end">orange: how far each moved, seen from A · not to scale</text>')
    o.append('</svg>')
    return '\n'.join(o)

for name, fn in (('cand_inverse', inverse), ('cand_lightcurve', lightcurve), ('cand_pl', pl), ('cand_strip', strip), ('cand_ladder', ladder),
                 ('cand_wd', wd), ('cand_sncurve', sncurve), ('cand_sntypes', sntypes), ('cand_doppler', doppler), ('cand_angsize', angsize),
                 ('cand_expand', expand)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('standard-candle figures written')
