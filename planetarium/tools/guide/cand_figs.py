"""Figures for the standard-candle guides: guide/cepheid-distance.html (with RR Lyrae and the calibration lab), guide/sn-ia.html
(with sn-types) and guide/hubble.html.
cand_inverse:    the inverse-square law: the same light spread over 1, 4, 9 squares at d, 2d, 3d.
cand_lightcurve: a Cepheid's light curve (schematic): fast rise, slow fade, the period between maxima, the average.
cand_pl:         reading the period-luminosity law (the law the activity gives, Benedict et al. 2007) with a made-up period.
cand_strip:      a schematic H-R diagram: the instability strip, where the Cepheids and the RR Lyrae stars lie.
cand_ladder:     the distance ladder: which method reaches how far, and which calibrates which.
cand_wd:         a white dwarf gaining mass from a companion (one road to a Type Ia supernova).
cand_sncurve:    a Type Ia light curve (schematic): the peak and the fade in the 15 days after it.
cand_sntypes:    the two shapes the sn-types lab describes, Type Ia and Type II (schematic).
cand_doppler:    a line in the laboratory and in a receding galaxy's spectrum: the shift.
cand_angsize:    the same-sized galaxy at d and 2d looks half as big.
cand_expand:     a row of galaxies, before and after the universe stretches: each moves away at a speed proportional to its distance.
Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py (axes, ticks, data series, labels the same in every chart).
cand_ladder sits in the narrow Dig-deeper column, so it is drawn narrow (320 wide), to be read at that size.
No curve here is any lab star's or supernova's: none carries a measured value, and the magnitude axes have no numbers
(except the period-luminosity law, which the lab itself prints)."""
import math, os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
BLUE = C.BLUE


def lab(k, x, y, t, **o): return k.label(x, y, t, **{'size': 'sm', **o})


def ceph(phi, rise=0.28):
    """A Cepheid-like brightness, 1 at maximum and 0 at minimum: a slow fade, then a fast rise (phi from maximum, in cycles)."""
    phi %= 1
    if phi < 1 - rise: return 0.5 * (1 + math.cos(math.pi * phi / (1 - rise)))
    return 0.5 * (1 - math.cos(math.pi * (phi - (1 - rise)) / rise))


# ------------------------------------------------------------------------------------------------ the inverse-square law
def inverse():
    W, H = 760, 290
    k = B.Kit('cdf1')
    x0, cy, d, sq = 70, 140, 190, 46
    s = []
    for sgn in (-1, 1):
        s.append(k.ray(x0, cy, x0 + 3 * d + 30, cy + sgn * (1.5 * sq) * (3 * d + 30) / (3 * d), 'light', head='none', width=1.2))
    for n in (1, 2, 3):
        x, h = x0 + n * d, n * sq
        for i in range(n):
            for j in range(n):
                hit = i == 0 and j == 0
                s.append(f'<rect x="{f(x - h / 2 + i * sq)}" y="{f(cy - h / 2 + j * sq)}" width="{sq}" height="{sq}" fill="{"#d2691e" if hit else "#f4c64e"}" fill-opacity="{0.5 if hit else 0.22}" {B.paint("stroke", "ink")} stroke-width="1"/>')
        a, b = (('<tspan font-style="italic">d</tspan>: 1 square', 'all the light') if n == 1 else
                (f'{n}<tspan font-style="italic">d</tspan>: {n * n} squares', 'each gets ' + ('a quarter' if n == 2 else 'a ninth')))
        s.append(k.label(x, cy + h / 2 + 24, a, anchor='middle') + lab(k, x, cy + h / 2 + 42, b, anchor='middle'))
    s.append(k.sun(x0, cy, 14) + lab(k, x0, cy + 34, 'star', anchor='middle', color='ink'))
    s.append(lab(k, x0 + d, cy - sq / 2 - 12, 'orange: one square’s share', anchor='middle', color='key'))
    s.append(k.note(W, H, 'twice as far: a quarter as bright · three times as far: a ninth'))
    return k.svg(W, H, 'The inverse-square law',
                 'A star on the left sends its light out in all directions. The light that crosses one square at distance d has spread over four '
                 'squares of the same size at 2d and nine at 3d, so each square gets a quarter, then a ninth, of the light.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ a Cepheid's light curve
def lightcurve():
    W, H = 760, 300
    k = B.Kit('cdf2')
    P, t0 = 250.0, 60
    ch = C.Chart(k, 70, 50, 730, 230, (0, 660), (-0.1, 1.08))
    s = [ch.axes(arrows=True)]
    s.append(lab(k, ch.x1, ch.y1 + 22, 'time (days)', anchor='end'))
    s.append(ch.ytitle('magnitude (brighter ↑)', dx=18))
    mean = sum(ceph(i / 1000) for i in range(1000)) / 1000
    s.append(ch.line([(0, mean), (650, mean)], 'key', 1.5, '6 4'))
    s.append(k.label(ch.X(160), ch.Y(mean) + 17, 'average', size='sm', anchor='middle', color='key'))
    s.append(ch.fn(lambda u: ceph((u - t0) / P), 0, 650, 700, 'ink', 2.4))
    m1, m2 = t0, t0 + P
    s.append(ch.guide(x=m1).replace(f'y1="{f(ch.y0)}"', f'y1="{f(ch.Y(1) - 4)}"') + ch.guide(x=m2).replace(f'y1="{f(ch.y0)}"', f'y1="{f(ch.Y(1) - 4)}"'))
    yy = ch.Y(1) - 14
    s.append(k.ray(ch.X(m1) + 2, yy, ch.X(m2) - 2, yy, 'ink', head='both', width=1.3))
    s.append(k.label((ch.X(m1) + ch.X(m2)) / 2, yy - 8, 'one period, <tspan font-style="italic">P</tspan>', anchor='middle'))
    rx = t0 + P - 0.14 * P
    s.append(lab(k, ch.X(rx) - 12, ch.Y(0.22), 'fast rise', anchor='end', color='ink'))
    s.append(lab(k, ch.X(m2 + 0.33 * P) + 6, ch.Y(0.62) - 6, 'slow fade', color='ink'))
    s.append(k.note(W, H, 'schematic: a made-up Cepheid, no numbers'))
    return k.svg(W, H, 'A Cepheid’s light curve',
                 'Brightness against time for a Cepheid, brighter upward. The star brightens quickly and fades slowly, over and over. One period P runs from one '
                 'maximum to the next. A dashed line marks the average brightness over a cycle.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ the period-luminosity law
def pl():
    W, H = 760, 350
    k = B.Kit('cdf3')
    ch = C.Chart(k, 90, 40, 700, 282, (0.4, 1.7), (-1.5, -6.5))
    law = lambda lp: -2.43 * (lp - 1) - 4.05
    s = [ch.grid(ys=[-2, -3, -4, -5, -6]), ch.axes()]
    s.append(ch.yticks([-2, -3, -4, -5, -6]))
    s.append(ch.xticks([0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6], [f'{v:.1f}' for v in (0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6)]))
    s.append(ch.xticks([math.log10(p) for p in (3, 5, 10, 20, 40)], [f'{p} d' for p in (3, 5, 10, 20, 40)], top=True))
    s.append(f'<line x1="{ch.x0}" y1="{ch.y0}" x2="{ch.x1}" y2="{ch.y0}" {C.stroke("muted", 1)}/>')
    s.append(ch.xtitle('log <tspan font-style="italic">P</tspan> (the period in days) · the period itself along the top', dy=44))
    s.append(ch.ytitle('absolute magnitude <tspan font-style="italic">M</tspan> (brighter ↑)', dx=50))
    s.append(ch.line([(0.4, law(0.4)), (1.7, law(1.7))], 'key', 2.6))
    s.append(k.label(ch.X(1.42), ch.Y(law(1.42)) + 26, 'the law', color='key'))
    lp = 1.2; M = law(lp)
    X, Y = ch.P(lp, M)
    s.append(k.arrow(X, ch.y1 - 2, X, Y + 7, 'ink', width=1.4))
    s.append(k.arrow(X - 4, Y, ch.x0 + 3, Y, 'ink', width=1.4))
    s.append(ch.mark(lp, M, 'ink', 5))
    s.append(lab(k, X + 8, ch.y1 - 12, '1: your period (here 16 days, an example)', color='ink'))
    s.append(lab(k, ch.x0 + 10, Y - 8, '2: read off <tspan font-style="italic">M</tspan>', color='ink'))
    s.append(lab(k, ch.x0 + 10, ch.y0 + 18, 'brighter Cepheids pulse more slowly'))
    return k.svg(W, H, 'Reading the period–luminosity law',
                 'A graph of absolute magnitude against the logarithm of the period, brighter upward. The straight line is the law the activity gives. '
                 'For a Cepheid with a period of 16 days, an example, go up from its log P to the line, then across to read its absolute magnitude.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ the instability strip
def strip():
    W, H = 760, 340
    k = B.Kit('cdf4')
    x0, x1, yt, yb = 80, 720, 24, 290
    ch = C.Chart(k, x0, yt, x1, yb, (0, 1), (0, 1))
    s = [ch.axes(arrows=True)]
    s.append(ch.xtitle('surface temperature: hot (blue) ← → cool (red)', dy=22))
    s.append(ch.ytitle('luminosity (brighter ↑)', dx=16))
    ms = [(130, 50), (220, 105), (330, 165), (450, 215), (580, 255), (690, 278)]
    gid = k.id('ms')
    s.append(f'<defs><linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="130" y1="0" x2="690" y2="0"><stop offset="0" stop-color="{B.star_colour(25000)}"/>'
             f'<stop offset="0.45" stop-color="{B.star_colour(6500)}"/><stop offset="1" stop-color="{B.star_colour(3000)}"/></linearGradient></defs>')
    s.append(f'<path d="{C.pp(ms)}" fill="none" stroke="url(#{gid})" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.55"/>')
    s.append(lab(k, 500, 212, 'main sequence', color='ink'))
    s.append(f'<path d="M560,150 Q600,110 660,70" fill="none" stroke="{B.star_colour(3600)}" stroke-width="12" stroke-linecap="round" stroke-opacity="0.6"/>' + lab(k, 612, 142, 'red giants', color='ink'))
    s.append(f'<path d="M300,140 L425,140" fill="none" {B.paint("stroke", "muted")} stroke-width="8" stroke-linecap="round" stroke-opacity="0.5"/>' + lab(k, 435, 145, 'horizontal branch', color='ink'))
    s.append(f'<path d="M356,30 L408,30 L382,282 L330,282 Z" fill="#d2691e" fill-opacity="0.16" stroke="#d2691e" stroke-width="1" stroke-dasharray="4 3"/>')
    s.append(k.label(258, 268, 'the instability strip', anchor='end', color='key') + k.arrow(264, 262, 352, 251, 'ink', width=1.2))
    for (x, y) in ((380, 52), (378, 74), (376, 96), (374, 112)):
        s.append(k.star(x, y, 5.5, temp=6000, glow=1.8))
    s.append(k.label(418, 66, 'Cepheids') + lab(k, 418, 84, 'young, massive supergiants:', color='ink') + lab(k, 418, 101, 'the brighter, the slower they pulse', color='ink'))
    for x in (362, 370, 378):
        s.append(k.star(x, 140, 4.5, temp=6500, glow=1.8))
    s.append(k.label(240, 124, 'RR Lyrae stars', anchor='end') + lab(k, 240, 142, 'old stars, all nearly', anchor='end', color='ink') + lab(k, 240, 159, 'equally luminous', anchor='end', color='ink'))
    s.append(k.arrow(246, 138, 350, 140, 'ink', width=1.2))
    s.append(k.note(W, H, 'schematic, not to scale'))
    return k.svg(W, H, 'Where the pulsating stars are on the H–R diagram',
                 'A schematic Hertzsprung–Russell diagram: luminosity upward, temperature decreasing to the right. The main sequence runs from '
                 'hot and bright at the top left to cool and faint at the bottom right. A narrow, nearly vertical band, the instability strip, crosses '
                 'it. Where the strip crosses the bright supergiants are the Cepheids; lower down, where it crosses the horizontal branch of old stars, '
                 'are the RR Lyrae stars, all at nearly the same luminosity.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ the distance ladder
def ladder():
    """Narrow (it sits in the Dig-deeper column): one rung per row, the name above its bar."""
    W, H = 320, 490
    k = B.Kit('cdf5')
    rungs = [('Parallax', 'the Earth’s orbit as a baseline', 0.0, 3.7, '#7c9bc4'),
             ('Cepheids in the Milky Way', 'calibrated by their parallaxes', 2.2, 3.6, '#d6ae16'),
             ('RR Lyrae stars', 'globular clusters, nearby galaxies', 2.3, 6.0, '#d9a441'),
             ('Cepheids in other galaxies', 'Hubble reaches about 40 Mpc', 5.5, 7.6, '#d6ae16'),
             ('Type Ia supernovae', 'calibrated in galaxies with Cepheids', 6.8, 9.8, '#d2691e'),
             ('The Hubble law', 'redshift gives distance, once H₀ is known', 7.5, 10.0, '#9a6bc4')]
    ch = C.Chart(k, 14, 14, 306, 392, (0, 10), (0, 1))
    s = [ch.grid(xs=[0, 3, 6, 9])]
    y = 30
    for nm, note, a, b, c in rungs:
        s.append(k.label(14, y, nm, size=14, weight=600, color='ink'))
        s.append(f'<rect x="{f(ch.X(a))}" y="{y + 6}" width="{f(ch.X(b) - ch.X(a))}" height="14" rx="4" fill="{c}" fill-opacity="0.6" stroke="{c}"/>')
        s.append(k.label(14, y + 38, note, size='xs'))
        y += 62
    ya = y - 10
    s.append(k.ray(ch.x0, ya, ch.x1, ya, 'line'))
    for lg in range(11):
        s.append(f'<line x1="{f(ch.X(lg))}" y1="{ya}" x2="{f(ch.X(lg))}" y2="{ya + (6 if lg % 3 == 0 else 3)}" {C.stroke("ink", 1.2)}/>')
    for lg, t, an in ((0, '1 pc', 'start'), (3, '1 kpc', 'middle'), (6, '1 Mpc', 'middle'), (9, '1 Gpc', 'middle')):
        s.append(k.label(ch.X(lg), ya + 20, t, size='xs', anchor=an))
    s.append(k.label(ch.X(1.3), ya + 37, 'nearest stars', size='xs', anchor='middle', italic=True) + k.label(ch.X(6.2), ya + 37, 'Andromeda', size='xs', anchor='middle', italic=True))
    s.append(k.label(ch.X(4.4), ya + 52, 'across the Milky Way', size='xs', anchor='middle', italic=True))
    s.append(lab(k, W - 6, H - 22, 'each tenfold step the same width', anchor='end'))
    s.append(lab(k, W - 6, H - 6, 'ranges approximate', anchor='end'))
    return k.svg(W, H, 'The distance ladder',
                 'Bars along a distance scale from 1 parsec to 10 billion parsecs, each tenfold step the same width. Parallax reaches a few thousand parsecs. '
                 'Cepheids in the Milky Way overlap it and are calibrated by it. RR Lyrae stars reach the globular clusters and the nearest galaxies. '
                 'Cepheids in other galaxies reach about 40 million parsecs. Type Ia supernovae, calibrated in galaxies that also have Cepheids, reach '
                 'billions of parsecs, and so does the Hubble law. Each rung is calibrated on the one below it.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ a white dwarf and its companion
def wd():
    W, H = 760, 240
    k = B.Kit('cdf6')
    gid = k.id('disc')
    s = [f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#fff3d6"/><stop offset="0.35" stop-color="#f5b56a" stop-opacity="0.85"/><stop offset="1" stop-color="#d9772f" stop-opacity="0.25"/></radialGradient></defs>']
    s.append(f'<path d="M262,92 C330,64 420,68 474,100" fill="none" stroke="#e88a4a" stroke-width="7" stroke-linecap="round" stroke-opacity="0.75"/>')
    s.append(C.star_disc(k, 190, 115, 82, 4000))
    s.append(k.label(190, 225, 'companion star', anchor='middle'))
    s.append(k.arrow(330, 56, 420, 56, 'ink') + lab(k, 375, 46, 'gas flows over', anchor='middle', color='ink'))
    s.append(f'<ellipse cx="520" cy="112" rx="70" ry="16" fill="url(#{gid})" stroke="#c86a2a" stroke-width="0.8" stroke-opacity="0.6"/>')
    s.append(C.star_disc(k, 520, 112, 6.5, 25000))
    s.append(k.label(520, 160, 'white dwarf', anchor='middle') + lab(k, 520, 178, 'Earth-sized, about the Sun’s mass', anchor='middle', color='ink'))
    s.append(lab(k, 520, 200, 'near 1.4 Suns: carbon ignites, the star blows apart', anchor='middle', color='ink'))
    s.append(k.note(W, H, 'not to scale'))
    return k.svg(W, H, 'A white dwarf gaining mass',
                 'A large companion star on the left loses gas, which streams across to a small white dwarf on the right and swirls round it in a disk '
                 'before falling on. The white dwarf, about the size of the Earth but with roughly the Sun’s mass, grows until it nears 1.4 times the '
                 'Sun’s mass, the most a white dwarf can have.', '\n'.join(s))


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
    k = B.Kit('cdf7')
    ch = C.Chart(k, 80, 30, 720, 250, (-22, 62), (4.36, -0.24))
    s = [ch.axes()]
    s.append(ch.xticks(list(range(-20, 61, 10)), [B.num(t) for t in range(-20, 61, 10)]))
    s.append(ch.xtitle('days from the peak', dy=44))
    s.append(ch.ytitle('magnitude (brighter ↑)', dx=18))
    s.append(ch.fn(lambda t: ia_mag(t) if ia_mag(t) is not None and ia_mag(t) < 4.1 else None, -22, 62, 336, 'ink', 2.4))
    m15 = ia_mag(15)
    s.append(k.ray(ch.X(0), ch.Y(0), ch.X(24), ch.Y(0), 'guide') + k.ray(ch.X(15), ch.Y(m15), ch.X(24), ch.Y(m15), 'guide'))
    s.append(k.ray(ch.X(0), ch.Y(0), ch.X(0), ch.y1, 'guide') + k.ray(ch.X(15), ch.Y(m15), ch.X(15), ch.y1, 'guide'))
    s.append(k.ray(ch.X(22), ch.Y(0) + 2, ch.X(22), ch.Y(m15) - 2, 'key', head='both', width=2))
    s.append(k.label(ch.X(24), (ch.Y(0) + ch.Y(m15)) / 2 + 5, 'the fade in 15 days', color='key'))
    s.append(lab(k, ch.X(0), ch.Y(0) - 10, 'peak', anchor='middle', color='ink'))
    s.append(lab(k, ch.X(-17), ch.Y(2.6), 'rise', anchor='end', color='ink'))
    s.append(lab(k, ch.X(48), ch.Y(ia_mag(48)) - 12, 'slow tail', anchor='middle', color='ink'))
    s.append(lab(k, W - 10, 30, 'schematic: no magnitudes', anchor='end'))
    return k.svg(W, H, 'A Type Ia supernova’s light curve',
                 'Brightness against days from the peak, brighter upward. The supernova brightens for about two and a half weeks to a peak, then fades, '
                 'quickly at first and then more slowly. The drop in magnitude in the 15 days after the peak is marked.', '\n'.join(s))


def sntypes():
    W, H = 760, 300
    k = B.Kit('cdf8')
    ch = C.Chart(k, 80, 30, 720, 250, (0, 130), (5.18, -0.23))
    def ii(t):
        if t < 1: return None
        if t < 8: return 2.5 * (1 - (t - 1) / 7) ** 2
        if t < 85: return (t - 8) * 0.012
        if t < 105: return 0.92 + 2.3 * (0.5 - 0.5 * math.cos(math.pi * (t - 85) / 20))
        return 3.22 + 0.01 * (t - 105)
    ia = lambda t: ia_mag(t - 19)
    s = [ch.axes(), ch.xticks(list(range(0, 131, 20))), ch.xtitle('days since the explosion', dy=44), ch.ytitle('below its own peak (brighter ↑)', dx=18)]
    s.append(ch.fn(lambda t: ia(t) if ia(t) is not None and ia(t) < 4.8 else None, 0, 130, 520, '#d2691e', 2.6))
    s.append(ch.fn(lambda t: ii(t) if ii(t) is not None and ii(t) < 4.8 else None, 0, 130, 520, BLUE, 2.6, '8 4'))
    s.append(k.label(ch.X(36), ch.Y(1.9), 'Type Ia', color='key') + lab(k, ch.X(36), ch.Y(1.9) + 17, 'a steady fade', color='ink'))
    s.append(k.label(ch.X(48), ch.Y(0.55) - 10, 'Type II', color=BLUE) + lab(k, ch.X(60), ch.Y(0.55) - 10, 'the plateau', color='ink'))
    s.append(lab(k, ch.X(97), ch.Y(2.1), 'the drop', color='ink'))
    s.append(lab(k, W - 10, 30, 'schematic: each drawn from its own peak; not their real brightness', anchor='end'))
    return k.svg(W, H, 'Two kinds of supernova light curve',
                 'Schematic light curves, brighter upward, against days since the explosion, each drawn from its own peak. Type Ia: a rise of two to three '
                 'weeks, then a steady fade that slows into a tail. Type II: a rise of a few days, a long flat plateau, a sudden drop, then a slow tail.', '\n'.join(s))


# ------------------------------------------------------------------------------------------------ the Doppler shift
def doppler():
    W, H = 760, 250
    k = B.Kit('cdf9')
    x0, x1 = 60, 720
    L0, L1 = 380, 420
    X = lambda l: x0 + (l - L0) / (L1 - L0) * (x1 - x0)
    K, Hl, z = 393.37, 396.85, 0.035
    s = []
    gid = k.id('sp')
    for i, (y, nm, sh) in enumerate(((30, 'in the laboratory', 0), (130, 'a galaxy moving away', z))):
        s.append(C.spectrum_strip(k, x0, x1, y, 40, L0, L1, gid if i == 0 else None).replace('<defs>', '<defs>' if i == 0 else '<defs>'))
        for l in (K, Hl):
            s.append(f'<rect x="{f(X(l * (1 + sh)) - 2.5)}" y="{y}" width="5" height="40" fill="#05070a"/>')
        s.append(k.label(x0, y - 8, nm))
    for l, n in ((K, 'K'), (Hl, 'H')):
        s.append(lab(k, X(l), 88, n, anchor='middle', color='ink'))
        s.append(k.ray(X(l), 100, X(l), 210, 'guide'))
    s.append(k.ray(X(K), 206, X(K * (1 + z)) - 2, 206, 'key', width=2))
    s.append(k.label((X(K) + X(K * (1 + z))) / 2, 228, 'Δλ', anchor='middle', color='key'))
    for l in (380, 390, 400, 410, 420):
        s.append(f'<line x1="{f(X(l))}" y1="170" x2="{f(X(l))}" y2="175" {C.stroke("ink", 1.2)}/>' + k.label(X(l), 189, f'{l} nm', size='xs', anchor='start' if l == 380 else 'end' if l == 420 else 'middle'))
    s.append(k.note(W, H, 'the shift is made up and exaggerated'))
    return k.svg(W, H, 'A redshift',
                 'Two strips of spectrum from 380 to 420 nanometers. Top: in the laboratory, the dark calcium K and H lines at 393.37 and 396.85 nm. '
                 'Bottom: in the light of a galaxy moving away from us, the same pair of lines shifted to longer wavelengths, toward the red. '
                 'The shift of the K line is marked delta lambda.', '\n'.join(s))


def angsize():
    W, H = 760, 260
    k = B.Kit('cdf10')
    ex, cy, d, D = 60, 130, 270, 96
    s = []
    for n, kind in ((1, 'sight'), (2, 'line')):
        gx = ex + n * d
        s.append(k.ray(ex, cy, gx, cy - D / 2, kind) + k.ray(ex, cy, gx, cy + D / 2, kind))
        s.append(k.galaxy(gx, cy, D / 2, ratio=0.32, rot=90))
        s.append(k.label(gx, cy + D / 2 + 22, 'at ' + ('' if n == 1 else '2') + '<tspan font-style="italic">d</tspan>', anchor='middle'))
    s.append(f'<path d="M{ex + 2 * d + 30},{cy - D / 2}h8v{D}h-8" {C.stroke("ink", 1.2)}/>')
    s.append(k.label(ex + 2 * d + 46, cy - 4, 'true size <tspan font-style="italic">D</tspan>,') + k.label(ex + 2 * d + 46, cy + 14, 'the same'))
    a = math.degrees(math.atan(D / 2 / d))
    s.append(k.arc(ex, cy, 60, -a, a, kind='key') + k.label(ex + 70, cy + 5, 'θ', color='key'))
    s.append(f'<circle cx="{ex}" cy="{cy}" r="6" {C.fill("ink")}/>' + lab(k, ex, cy + 26, 'you', anchor='middle', color='ink'))
    s.append(k.note(W, H, 'twice as far, half the angle · the angles drawn far larger than any galaxy’s'))
    return k.svg(W, H, 'Angular size and distance',
                 'An eye on the left. Two galaxies of the same true diameter D, one at distance d and one at 2d. Lines from the eye to the edges of '
                 'each show the angle it covers: the farther one covers half the angle.', '\n'.join(s))


def expand():
    W, H = 760, 230
    k = B.Kit('cdf11')
    x0, gap = 70, 100
    s = []
    for row, (y, sc, nm) in enumerate(((60, 1.0, 'earlier'), (150, 1.5, 'later: every gap 1.5 times as big'))):
        s.append(lab(k, x0 - 20, y - 24, nm, color='ink'))
        for i, n in enumerate('ABCDE'):
            x = x0 + i * gap * sc
            if row == 1 and i:
                xe = x0 + i * gap
                s.append(k.ray(xe, y - 104 + 20, xe, y - 20, 'guide'))
                s.append(k.ray(xe, y - 20, x - 2, y - 20, 'key', width=2))
            s.append(k.galaxy(x, y, 14, ratio=0.42, rot=90 if i % 2 else 70) + k.label(x, y + 32, n, anchor='middle'))
    s.append(k.note(W, H, 'orange: how far each moved, seen from A · not to scale'))
    return k.svg(W, H, 'Everything moves away from everything',
                 'Two rows of five galaxies, A to E, equally spaced. In the lower row, a while later, every gap has grown by half. Seen from A, '
                 'B has moved half a gap, C a whole gap, D one and a half, E two: the farther the galaxy, the farther it has moved in the same time, '
                 'so the faster it is moving away.', '\n'.join(s))


for name, fn in (('cand_inverse', inverse), ('cand_lightcurve', lightcurve), ('cand_pl', pl), ('cand_strip', strip), ('cand_ladder', ladder),
                 ('cand_wd', wd), ('cand_sncurve', sncurve), ('cand_sntypes', sntypes), ('cand_doppler', doppler), ('cand_angsize', angsize),
                 ('cand_expand', expand)):
    open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
print('standard-candle figures written')
