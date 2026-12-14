"""Still figures of the chapter 'The H-R diagram and the sizes of stars' (tools/guide/book/hr.html). Run by the build.
regions: a schematic H-R diagram (log luminosity up, log temperature with hot on the left): the main-sequence band with rough
         masses along it, the giants, the supergiants and the white dwarfs as shaded regions, the Sun marked, the spectral
         letters along the top. No catalogue stars (the H-R lab and class 17 place their own)."""
import math
from bookfig import Figs, B, C

F = Figs('hr')
f = B.f

# a rough zero-age main sequence (temperature K, luminosity in Suns), standard textbook values, rounded
MS = [(2700, 1e-4), (3200, 3e-3), (3800, 0.04), (4400, 0.15), (5200, 0.5), (5800, 1), (7000, 4), (8500, 15), (10000, 40),
      (15000, 500), (20000, 3000), (25000, 1e4), (32000, 6e4), (40000, 2e5)]

W, H = 600, 470
k = F.kit('regions')
c = C.Chart(k, 82, 54, 572, 404, (40000, 2500), (1e-5, 1e7), xlog=True, ylog=True)
P = lambda T, L: c.P(T, L)
s = []
s.append(c.axes(box=True))
s.append(c.yticks([1e-4, 1e-2, 1, 1e2, 1e4, 1e6], ['10⁻⁴', '0.01', '1', '100', '10⁴', '10⁶'], size='sm'))
s.append(c.xticks([30000, 10000, 5000, 3000], ['30,000', '10,000', '5,000', '3,000'], size='sm'))
s.append(c.xtitle('surface temperature (K): hot on the left', dy=42, color='ink'))
s.append(C.vlabel(k, 26, 229, 'luminosity (Suns)', color='ink'))
# spectral letters along the top
for T, ltr in [(36000, 'O'), (17000, 'B'), (8700, 'A'), (6700, 'F'), (5500, 'G'), (4400, 'K'), (3100, 'M')]:
    s.append(k.label(c.X(T), 44, ltr, size='md', anchor='middle', color='muted'))
s.append(k.label(c.x1, 24, 'spectral class', size='sm', anchor='end'))


def blob(pts, fill, op):
    return f'<path d="{C.pp([P(*p) for p in pts])}Z" fill="{fill}" fill-opacity="{op}" stroke="{fill}" stroke-opacity="0.5" stroke-width="1"/>'


# supergiants, giants, white dwarfs (rough regions)
s.append(blob([(30000, 3e4), (12000, 1e4), (6000, 8e3), (3300, 2e4), (3000, 5e5), (6000, 8e5), (30000, 1.2e6)], '#8c62c6', 0.13))
s.append(blob([(5600, 15), (4600, 8), (3500, 60), (3200, 500), (3600, 1500), (4600, 400), (5800, 60)], '#cf4b2f', 0.16))
s.append(blob([(25000, 2e-2), (12000, 3e-3), (6000, 2e-4), (5000, 6e-5), (8000, 1e-4), (20000, 2e-3), (30000, 1.2e-2)], '#3f7fcf', 0.18))
# the main-sequence band: the curve, thickened
band = [P(T, L * 2.2) for T, L in MS] + [P(T, L / 2.2) for T, L in reversed(MS)]
s.append(f'<path d="{C.pp(band)}Z" fill="#c99a16" fill-opacity="0.22" stroke="#c99a16" stroke-opacity="0.55" stroke-width="1"/>')
s.append(c.line(MS, '#a87b0c', w=1.6, op=0.8))
# masses along the main sequence
for T, L, m in [(3000, 1e-3, '0.1'), (5800, 1, ''), (23000, 6500, '10'), (38000, 1.5e5, '40')]:
    if not m: continue
    x, y = P(T, L)
    s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="2.6" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>')
    s.append(k.label(x + (8 if m != '0.1' else -8), y + (18 if m != '0.1' else -8), f'{m} Suns', size='sm', anchor='start' if m != '0.1' else 'end', color='ink'))
# the Sun
x, y = P(5800, 1)
s.append(k.sun(x, y, 7, glow=False) + k.label(x + 12, y + 20, 'the Sun: 1 Sun', size='sm', color='ink'))
# region names
s.append(k.label(*P(9000, 2.5e5), 'supergiants', size='md', anchor='middle'))
s.append(k.label(*P(3900, 1.2e2), 'giants', size='md', anchor='middle'))
s.append(k.label(*P(14000, 3.0e-5), 'white dwarfs', size='md', anchor='middle'))
s.append(k.label(*P(17000, 3), 'main sequence', size='md', anchor='middle'))
s.append(k.label(*P(16500, 0.9), 'masses marked along it', size='sm', anchor='middle'))
s.append(k.label(*P(3600, 6e-5), 'red dwarfs', size='sm', anchor='middle', color='ink'))
s.append(k.note(W, H, 'regions drawn roughly; both axes are logarithmic'))
F.save('regions', k, W, H, 'The H-R diagram, sketched',
       'A graph with luminosity, in Suns, going up from one ten-thousandth at the bottom to a million at the top, each step a factor '
       'of a hundred, and surface temperature going across from 30,000 kelvin on the left to 3,000 on the right: hot stars on the '
       'left. The spectral classes O, B, A, F, G, K, M run along the top. A band, the main sequence, runs from the hot, luminous '
       'upper left to the cool, faint lower right; masses are marked along it: about 40 Suns at the top, 10 Suns among the B stars, '
       'the Sun (1 Sun) in the middle, 0.1 Suns at the bottom among the red dwarfs. Above the main sequence on the right are the '
       'giants (cool but 10 to 1,000 times the Sun\'s luminosity); across the top are the supergiants; below it on the left are '
       'the white dwarfs, hot but very faint.', s)
