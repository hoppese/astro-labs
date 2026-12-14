"""Still figures of the chapter 'Color and temperature' (tools/guide/book/blackbodies.html). Run by the build.
curves: blackbody curves (Planck's law, brightness per unit wavelength) for 5,000 K, 6,000 K and 7,000 K on one linear scale,
        wavelength 0 to 2,000 nm, the visible band shaded, each peak marked (Wien: 2.898e6 nm K / T). Generic temperatures,
        no named star."""
import math
from bookfig import Figs, C

F = Figs('blackbodies')
W, H = 600, 380
k = F.kit('curves')
def planck(l, T): return 1 / (l ** 5 * (math.exp(1.4388e7 / (l * T)) - 1))
Ts = [(7000, '#3d6fd6', 'key'), (6000, '#c98a12', None), (5000, '#c0392b', None)]
top = planck(2.898e6 / 7000, 7000)
x0, x1, y0, y1 = 70, 570, 300, 70
X = lambda l: x0 + (x1 - x0) * l / 2000
Y = lambda v: y0 - (y0 - y1) * v / (top * 1.05)
s = []
gid = k.id('vis')
s.append(f'<defs><linearGradient id="{gid}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in
         [(0, '#6a3fbf'), (0.18, '#3c5fe0'), (0.36, '#2fb3c9'), (0.52, '#43b84a'), (0.68, '#e8d63a'), (0.84, '#f08a2c'), (1, '#d8352a')]) + '</linearGradient></defs>')
s.append(f'<rect x="{X(380):.1f}" y="{y1}" width="{X(750) - X(380):.1f}" height="{y0 - y1}" fill="url(#{gid})" fill-opacity="0.13"/>')
s.append(f'<rect x="{X(380):.1f}" y="{y0 + 2}" width="{X(750) - X(380):.1f}" height="8" fill="url(#{gid})"/>')
s.append(k.label((X(380) + X(750)) / 2, y1 - 8, 'visible', size='sm', anchor='middle'))
s.append(k.ray(x0, y0, x1, y0, 'line', head='none') + k.ray(x0, y0, x0, y1 - 20, 'line', head='none'))
for l in (0, 500, 1000, 1500, 2000):
    s.append(k.ray(X(l), y0, X(l), y0 + 14, 'line', head='none') + k.label(X(l), y0 + 30, f'{l:,}', size='sm', anchor='middle'))
s.append(k.label((x0 + x1) / 2, y0 + 54, 'wavelength (nm)', size='sm', anchor='middle', color='ink'))
s.append(k.label(x0 - 6, y1 - 30, 'brightness at each wavelength', size='sm', color='ink'))
for T, col, _ in Ts:
    pts = ' '.join(f'{X(l):.1f},{Y(planck(l, T)):.1f}' for l in range(40, 2001, 10))
    s.append(f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="2.6" stroke-linejoin="round"/>')
    lp = 2.898e6 / T
    s.append(f'<circle cx="{X(lp):.1f}" cy="{Y(planck(lp, T)):.1f}" r="4" fill="{col}" stroke="#fff" stroke-width="1"/>')
lab = {7000: (X(414) + 14, Y(planck(414, 7000)) + 2, '7,000 K: peak about 410 nm'),
       6000: (X(483) + 14, Y(planck(483, 6000)) - 2, '6,000 K: peak about 480 nm'),
       5000: (X(580) + 14, Y(planck(580, 5000)) - 4, '5,000 K: peak about 580 nm')}
for T, col, _ in Ts:
    x, y, t = lab[T]
    s.append(k.label(x, y, t, size='md', color=col))
s.append(k.note(W, H, 'heights to one scale'))
F.save('curves', k, W, H, 'Blackbody curves at three temperatures',
       'Brightness against wavelength, from 0 to 2,000 nanometers, for blackbodies at 5,000, 6,000 and 7,000 kelvin, all on one '
       'scale, with the visible band (380 to 750 nanometers) shaded in rainbow colors. Each curve is a smooth hump. The 7,000 K '
       'curve is the highest at every wavelength and peaks at about 410 nanometers, at the violet end. The 6,000 K curve peaks at '
       'about 480 nanometers. The 5,000 K curve is the lowest and peaks at about 580 nanometers, in the yellow.', s)
