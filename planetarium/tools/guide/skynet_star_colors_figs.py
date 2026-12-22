"""Figures for the telescope guide skynet-star-colors.html. Writes tools/guide/scx_<name>.svg.html.

  python3 tools/guide/skynet_star_colors_figs.py      (or from tools/guide: python3 skynet_star_colors_figs.py)

scx_filters  what the B and V filters let through: two made-up glowing bodies, a hotter and a cooler one, scaled to the same
             height in V, under which sit the two filter bands. The hotter one gives more through B; the cooler one less.

Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py. No figure shows a star of the lab or a value students
measure: the two curves are blackbody shapes for illustration, named in words, with no temperatures and no counts. The filter
bands are drawn as smooth humps at roughly the standard B and V wavelengths (about 440 and 550 nm); their exact shapes on the
class's cameras differ."""
import math, os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
BLUE = C.BLUE
HOT, COOL = '#3f7fcf', '#d4502a'
BANDS = {'B': (440, 40, '#3f7fcf'), 'V': (550, 36, '#3c9a5f')}


def lab(k, x, y, t, **o): return k.label(x, y, t, **{'size': 'sm', **o})


def photons(l_nm, T):
    """Photons per nm from a blackbody (any units): lambda^-4 / (exp(hc / lambda k T) - 1)."""
    x = 1.4388e7 / (l_nm * T)
    return l_nm ** -4 / (math.exp(x) - 1)


def filters():
    W, H = 760, 330
    k = B.Kit('scxf')
    lo, hi = 350, 700
    curves = [(14000, HOT), (4000, COOL)]
    data = []
    for T, c in curves:
        n = photons(550, T)
        data.append([(l, photons(l, T) / n) for l in range(lo, hi + 1, 2)])
    top = 2.0
    ch = C.Chart(k, 90, 40, 720, 250, (lo, hi), (0, top))
    s = []
    for name, (c, w, col) in BANDS.items():
        pts = [(ch.X(l), ch.y1 - 96 * math.exp(-0.5 * ((l - c) / w) ** 2)) for l in range(lo, hi + 1, 2)]
        s.append(f'<path d="{C.pp(pts)} Z" fill="{col}" fill-opacity="0.16" stroke="{col}" stroke-width="1.2"/>')
    s.append(lab(k, ch.X(440), ch.y1 - 30, 'B filter', anchor='middle', color=BANDS['B'][2]) + lab(k, ch.X(440), ch.y1 - 14, '(blue)', anchor='middle', color=BANDS['B'][2]))
    s.append(lab(k, ch.X(550), ch.y1 - 30, 'V filter', anchor='middle', color=BANDS['V'][2]) + lab(k, ch.X(550), ch.y1 - 14, '(visual)', anchor='middle', color=BANDS['V'][2]))
    for (T, c), d in zip(curves, data):
        s.append(ch.line([(l, v) for l, v in d if v <= top], c, 2.4))
    hot = dict(data[0]); cool = dict(data[1])
    s.append(k.label(ch.X(372), ch.Y(hot[372]) - 10, 'a hotter star', color=HOT, anchor='start'))
    s.append(k.label(ch.X(690), ch.Y(cool[690]) - 12, 'a cooler star', color=COOL, anchor='end'))
    s.append(C.spectrum_strip(k, ch.X(380), ch.X(700), ch.y1 + 1, 7, 380, 700))
    s.append(ch.axes(arrows=False))
    s.append(ch.xticks(list(range(350, 701, 50))))
    s.append(ch.xtitle('wavelength (nm)', dy=44))
    s.append(lab(k, ch.x0 - 10, ch.y0 + 4, 'light', anchor='end') + lab(k, ch.x0 - 10, ch.y0 + 20, 'per nm', anchor='end'))
    s.append(lab(k, (ch.x0 + ch.x1) / 2, ch.y0 - 16, 'both curves scaled to the same height in the V filter', anchor='middle'))
    s.append(k.note(W, H, 'blackbody shapes for illustration · filter shapes approximate'))
    return k.svg(W, H, 'What the B and V filters let through',
                 'Brightness per nanometre against wavelength from 350 to 700 nanometers, for two glowing bodies, a hotter one in blue and a cooler one in red, '
                 'scaled to the same height in the V filter. Under them, two humps: the B filter, blue, centered near 440 nanometers, and the V filter, green, '
                 'centered near 550 nanometers. The hotter body’s curve rises toward the blue, so it is higher in the B band than in the V band; the cooler body’s '
                 'curve falls toward the blue, so it is lower in B than in V.', '\n'.join(s))


for name, fn in (('scx_filters', filters),):
    open(os.path.join(HERE, name + '.svg.html'), 'w', encoding='utf8').write(fn())
print('skynet-star-colors figures written')
