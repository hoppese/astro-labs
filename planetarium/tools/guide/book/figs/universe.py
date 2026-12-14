"""Still figures of the chapter 'The expanding universe' (tools/guide/book/universe.html). Run by the build.
stretch: light crossing expanding space: the same stretch of space and the same light wave when the light set out and when it
         arrives, after space has doubled in size; the wave's wavelength has doubled too (a redshift). Schematic."""
import math
from bookfig import Figs, B, C

F = Figs('universe')
f = B.f

W, H = 600, 250
k = F.kit('stretch')
s = []


def wave(x0, x1, y, lam, amp, col):
    pts = [(x, y - amp * math.sin(2 * math.pi * (x - x0) / lam)) for x in [x0 + i * 0.5 for i in range(int((x1 - x0) * 2) + 1)]]
    return f'<path d="{C.pp(pts)}" fill="none" stroke="{col}" stroke-width="2.2" stroke-linecap="round"/>'


L0 = 250
for (y, scale, title, col) in [(70, 1, 'when the light set out', '#3f7fcf'), (180, 2, 'when it arrives: space has doubled', '#cf4b2f')]:
    x0, x1 = 40, 40 + L0 * scale
    s.append(k.label(x0, y - 38, title, size='md'))
    s.append(k.galaxy(x0, y, 13, ratio=0.5, rot=15) + k.galaxy(x1, y, 13, ratio=0.5, rot=-20))
    s.append(wave(x0 + 18, x1 - 18, y, 40 * scale, 12, col))
    s.append(k.bracket(x0 + 18, y + 26, x0 + 18 + 40 * scale, y + 26, off=0, label='', size='sm'))
    s.append(k.label(x0 + 18 + 20 * scale, y + 44, 'one wavelength', size='sm', anchor='middle'))
s.append(k.note(W, H, 'schematic'))
F.save('stretch', k, W, H, 'Light stretched by expanding space',
       'Two rows. Top: two galaxies with a light wave between them, at the moment the light sets out; its wavelength is short. '
       'Bottom: the same two galaxies after space has doubled in size; the gap between them is twice as wide, and the light wave '
       'has been stretched with it, so its wavelength is twice as long: the light is redshifted. Schematic.', s)
