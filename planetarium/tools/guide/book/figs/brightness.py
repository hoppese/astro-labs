"""Still figures of the chapter 'Brightness and luminosity' (tools/guide/book/brightness.html). Run by the build.
magnitudes: the apparent-magnitude scale from the Sun to the faintest galaxies, with familiar objects on it (rounded textbook
            values; no lab star), and a bracket showing that 5 magnitudes is a factor of 100."""
from bookfig import Figs, B

F = Figs('brightness')
f = B.f

W, H = 600, 270
k = F.kit('magnitudes')
x0, x1, ya = 40, 566, 132
lo, hi = -30, 32
X = lambda m: x0 + (m - lo) / (hi - lo) * (x1 - x0)
s = []
s.append(k.ray(x0, ya, x1 + 8, ya, 'line', head='end'))
for m in range(-30, 31, 10):
    s.append(k.ray(X(m), ya, X(m), ya + 6, 'line', head='none') + k.label(X(m), ya + 22, str(m).replace('-', '−'), size='sm', anchor='middle'))
s.append(k.label(x0 - 6, ya + 46, 'apparent magnitude', size='sm', color='ink'))
s.append(k.arrow(X(-6), 30, X(-22), 30, 'ink') + k.label(X(-6) + 6, 35, 'brighter', size='sm'))
s.append(k.arrow(X(14), 30, X(30), 30, 'ink') + k.label(X(14) - 6, 35, 'fainter', size='sm', anchor='end'))
# objects: (magnitude, name, above?)
objs = [(-26.7, 'the Sun', True), (-12.7, 'full Moon', True), (-4.5, 'Venus at its brightest', False),
        (-1.5, 'Sirius', True), (6, 'faintest stars to the eye', False),
        (14, 'Pluto', True), (30, 'faintest galaxies', False)]
for m, name, up in objs:
    x = X(m)
    s.append(f'<circle cx="{f(x)}" cy="{ya}" r="4" fill="#d2691e" style="fill:var(--f-key,#d2691e)" stroke="#fffdf8" stroke-width="1.2"/>')
    if up:
        s.append(k.ray(x, ya - 6, x, ya - 34, 'guide'))
        s.append(k.label(x, ya - 40, name, size='sm', anchor='middle' if m > -25 else 'start', color='ink'))
        s.append(k.label(x, ya - 56, f'{m:g}'.replace('-', '−'), size='xs', anchor='middle' if m > -25 else 'start'))
# the labels below the axis need two lines each (they sit between the tick labels)
below = [(-4.5, ['Venus, at', 'its brightest'], 'middle'), (6, ['faintest stars', 'to the eye'], 'middle'), (30, ['faintest', 'galaxies'], 'end')]
for m, lines, anc in below:
    x = X(m)
    s.append(k.ray(x, ya + 28, x, ya + 58, 'guide'))
    for i, t in enumerate(lines): s.append(k.label(x + (10 if anc == 'end' else 0), ya + 74 + 16 * i, t, size='sm', anchor=anc, color='ink'))
    s.append(k.label(x + (10 if anc == 'end' else 0), ya + 74 + 32 + 2, f'{m:g}'.replace('-', '−'), size='xs', anchor=anc))
# a bracket: 5 magnitudes = 100 times
s.append(f'<path d="M{f(X(20))},{ya - 8}v-6H{f(X(25))}v6" fill="none" stroke="#d2691e" style="stroke:var(--f-key,#d2691e)" stroke-width="1.8"/>')
s.append(k.label(X(22.5), ya - 44, '5 magnitudes:', size='sm', anchor='middle', color='key'))
s.append(k.label(X(22.5), ya - 28, '100 times', size='sm', anchor='middle', color='key'))
F.save('magnitudes', k, W, H, 'The magnitude scale',
       'A number line of apparent magnitude from minus 30 on the left to plus 30 on the right; brighter objects are to the left. '
       'Marked on it: the Sun at about minus 26.7, the full Moon at about minus 12.7, Venus at its brightest at about minus 4.5, '
       'Sirius, the brightest star in the night sky, at about minus 1.5, the faintest stars the eye can see from a dark site at about 6, '
       'Pluto at about 14, and the faintest galaxies in the deepest telescope images at about 30. A bracket shows that a step of 5 '
       'magnitudes is a factor of 100 in brightness.', s)
