"""Still figures of the chapter 'Standard candles' (tools/guide/book/candles.html). Run by the build.
ladder: the cosmic distance ladder: each method as a bar over the range of distances it reaches, on a logarithmic axis of light-years,
        with arrows where one rung calibrates the next. Ranges are rough, round textbook values (said in the note)."""
import math
from bookfig import Figs, B, C

F = Figs('candles')
f = B.f

W, H = 600, 420
k = F.kit('ladder')
X0, X1, LO, HI = 24, 584, -8, 11                    # log10 of light-years at the two ends
def X(ly): return X0 + (math.log10(ly) - LO) / (HI - LO) * (X1 - X0)

# (name, what it uses, from, to in light-years)
R = [('radar', 'echoes off planets', 4e-8, 1e-3),
     ('parallax', 'the Earth’s orbit as baseline', 4, 1e4),
     ('main-sequence fitting', 'star clusters', 150, 2e5),
     ('Cepheids, RR Lyrae', 'pulsating stars', 1e3, 1e8),
     ('Type Ia supernovae', 'exploding white dwarfs', 1e7, 1e10),
     ('Hubble law', 'redshift', 1e8, 1e11)]
s = []
y0, dy = 44, 46
for i, (name, what, a, b) in enumerate(R):
    y = y0 + i * dy
    xa, xb = X(a), X(b)
    col = '#3f7fcf' if i < 5 else '#8c62c6'
    s.append(f'<rect x="{f(xa)}" y="{y - 7}" width="{f(xb - xa)}" height="14" rx="7" fill="{col}" fill-opacity="0.85"/>')
    if b >= 1e11: s.append(k.head(X1 + 10, y, 0, 'ink'))
    left = xa > 300
    tx = xa - 8 if left else xb + 8
    if i == 0:                                      # radar: its words below the bar, clear of the arrow to parallax
        s.append(k.label(xa, y + 26, name, size='md') + k.label(xa + 44, y + 26, what, size='sm'))
    else:
        s.append(k.label(tx, y - 2, name, size='md', anchor='end' if left else 'start') + k.label(tx, y + 15, what, size='sm', anchor='end' if left else 'start'))
    if i:                                           # the overlap where the rung above calibrates this one
        pa, pb = R[i - 1][2], R[i - 1][3]
        lo_, hi_ = max(a, pa), min(b, pb)
        if i == 1:                                  # radar gives the au: the baseline parallax is built on
            s.append(k.ray(X(1e-3) + 4, y - dy + 9, X(4) - 4, y - 9, 'key'))
        if lo_ < hi_:
            xm = X(math.sqrt(lo_ * hi_)) if i != 3 else X(3e3)
            s.append(k.ray(xm, y - dy + 9, xm, y - 9, 'key'))
# the axis
ya = 330
s.append(k.ray(X0, ya, X1 + 12, ya, 'line', head='end'))
for e in range(LO, HI + 1):
    s.append(k.ray(X(10 ** e), ya, X(10 ** e), ya + 4, 'line', head='none'))
marks = [(3.2e-8, 'the Moon', '1 light-second', 'start'), (4.6e-4, 'Neptune', '4 light-hours', 'middle'),
         (4.2, 'nearest stars', '4 light-years', 'middle'), (1e5, 'across the', 'Milky Way', 'middle'),
         (1e9, '1 billion', 'light-years', 'middle')]
for ly, a, b, an in marks:
    x = X(ly)
    s.append(k.ray(x, ya - 6, x, ya + 8, 'line', head='none', width=2))
    s.append(k.label(x - (4 if an == 'start' else 0), ya + 26, a, size='sm', anchor=an, color='ink') + k.label(x - (4 if an == 'start' else 0), ya + 42, b, size='sm', anchor=an))
s.append(k.label(X0, ya - 14, 'distance (light-years), each tick 10 times farther than the last', size='sm'))
s.append(k.label(X0, 18, 'orange arrows: where one rung calibrates the next', size='sm', color='key'))
s.append(k.note(W, H, 'ranges rough; logarithmic scale'))
F.save('ladder', k, W, H, 'The cosmic distance ladder',
       'Six ways of measuring distance, each drawn as a bar over the range of distances it reaches, on a scale where each tick is ten '
       'times farther than the last, from the Moon (about a light-second) to billions of light-years. Radar echoes reach across the solar '
       'system. Parallax reaches from the nearest stars, about 4 light-years away, to roughly ten thousand light-years. Main-sequence '
       'fitting of star clusters reaches across the Milky Way. Pulsating stars, Cepheids and RR Lyrae, reach from thousands of '
       'light-years to about a hundred million. Type Ia supernovae reach from tens of millions to billions of light-years, and the '
       'Hubble law takes over beyond about a hundred million light-years. Orange arrows mark where the ranges overlap, so that each '
       'method can be calibrated by the one before it. The ranges are rough.', s)
