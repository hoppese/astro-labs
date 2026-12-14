"""Still figures of the chapter 'Spectra and the Doppler effect' (tools/guide/book/spectra.html). Run by the build.
kirchhoff: a hot, dense source and a cloud of cool, thin gas, seen three ways: the source alone (a continuous spectrum), the
           source through the gas (dark absorption lines), the gas alone against dark sky (bright emission lines). Hydrogen's
           four visible lines at their real wavelengths; the geometry is a symbol, not to scale.
levels:    hydrogen's energy levels (n = 2 to 6 to scale with each other; n = 1 far below, across a break) and the four jumps
           down to level 2 that make its visible (Balmer) lines, with the lines they make in a spectrum."""
from bookfig import Figs, B, C

F = Figs('spectra')
f = B.f
H_LINES = [(656.3, 'red'), (486.1, 'blue-green'), (434.0, 'blue'), (410.2, 'violet')]
LINE_COL = {656.3: '#e0302a', 486.1: '#1fa3c4', 434.0: '#4a5be0', 410.2: '#8a4fd8'}     # bright enough in both themes


def strip(k, x0, x1, y, h, kind, lo=400, hi=700):
    """A spectrum strip from lo to hi nm: 'continuous', 'absorption' (rainbow with dark hydrogen lines) or 'emission' (black
    with bright hydrogen lines). A thin frame round it."""
    X = lambda l: x0 + (l - lo) / (hi - lo) * (x1 - x0)
    s = ''
    if kind == 'emission':
        s += f'<rect x="{f(x0)}" y="{f(y)}" width="{f(x1 - x0)}" height="{f(h)}" fill="#07090d"/>'
        for l, _ in H_LINES:
            s += f'<rect x="{f(X(l) - 1.8)}" y="{f(y)}" width="3.6" height="{f(h)}" fill="{C.spectrum_rgb(l)}"/>'
            s += f'<rect x="{f(X(l) - 0.6)}" y="{f(y)}" width="1.2" height="{f(h)}" fill="#ffffff" fill-opacity="0.55"/>'
    else:
        s += C.spectrum_strip(k, x0, x1, y, h, lo, hi)
        if kind == 'absorption':
            for l, _ in H_LINES:
                s += f'<rect x="{f(X(l) - 1.6)}" y="{f(y)}" width="3.2" height="{f(h)}" fill="#07090d" fill-opacity="0.92"/>'
    s += f'<rect x="{f(x0)}" y="{f(y)}" width="{f(x1 - x0)}" height="{f(h)}" fill="none" stroke="#2a323d" stroke-opacity="0.5" stroke-width="0.8"/>'
    return s


# ---------------------------------------------------------------- Kirchhoff's three spectra
W, H = 600, 380
k = F.kit('kirchhoff')
src, gas = (66, 196), (236, 196)
gid = k.id('gas')
s = []
# light travelling: the source alone (up and right, missing the cloud), through the cloud, and from the cloud alone
s.append(k.ray(src[0] + 28, src[1] - 20, 350, 76, 'light'))
s.append(k.ray(src[0] + 34, src[1], gas[0] - 66, gas[1], 'light', head='none'))
s.append(k.ray(gas[0] + 64, gas[1], 350, gas[1], 'light'))
s.append(k.ray(gas[0] + 46, gas[1] + 34, 350, 312, 'light'))
# the hot dense source: a glowing ball (a hot filament, or a star's deep layers)
s.append(C.star_disc(k, *src, 26, temp=6200))
s.append(k.label(src[0], src[1] + 52, 'hot, dense source', size='md', anchor='middle'))
s.append(k.label(src[0], src[1] + 70, 'a glowing filament,', size='sm', anchor='middle'))
s.append(k.label(src[0], src[1] + 86, 'or a star’s deep layers', size='sm', anchor='middle'))
# the cool thin gas: a soft cloud
s.append(f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#8fa9c8" stop-opacity="0.55"/><stop offset="0.7" stop-color="#8fa9c8" stop-opacity="0.35"/>'
         f'<stop offset="1" stop-color="#8fa9c8" stop-opacity="0"/></radialGradient></defs>'
         f'<ellipse cx="{gas[0]}" cy="{gas[1]}" rx="60" ry="48" fill="url(#{gid})"/>')
s.append(k.label(gas[0] - 20, gas[1] + 70, 'cool, thin gas', size='md', anchor='middle'))
s.append(k.label(gas[0], gas[1] + 4, 'hydrogen', size='sm', anchor='middle', color='ink'))
# the three spectra
sx0, sx1, sh = 362, 590, 26
for (y, n, title, sub, kind) in [(62, 1, 'Continuous', 'the source alone: every color', 'continuous'),
                                 (182, 2, 'Absorption', 'through the gas: dark lines', 'absorption'),
                                 (304, 3, 'Emission', 'the gas alone, on dark sky: bright lines', 'emission')]:
    s.append(strip(k, sx0, sx1, y, sh, kind))
    s.append(k.label(sx0, y - 10, f'{n}  {title}', size='md'))
    s.append(k.label(sx0, y + sh + 17, sub, size='sm'))
s.append(k.label(sx0, H - 10, '400 nm', size='xs', color='muted') + k.label(sx1, H - 10, '700 nm', size='xs', color='muted', anchor='end'))
s.append(k.note(300, H - 20, 'symbols, not to scale'))
F.save('kirchhoff', k, W, H, 'Three kinds of spectrum',
       'On the left a hot, dense source, such as a glowing filament or the deep layers of a star; in the middle a cloud of cool, '
       'thin hydrogen gas. Light from the source that misses the cloud gives a continuous spectrum: every color from violet to red. '
       'Light from the source that passes through the cloud gives an absorption spectrum: the same rainbow with four dark lines, at '
       'hydrogen’s wavelengths. The cloud seen on its own, against dark sky, gives an emission spectrum: four bright colored lines at '
       'exactly the same wavelengths on a dark background. The spectra run from 400 nanometers on the left to 700 on the right.', s)


# ---------------------------------------------------------------- hydrogen's levels and the Balmer lines
W, H = 600, 400
k = F.kit('levels')
E = lambda n: -13.6 / n ** 2
x0, x1 = 96, 300                      # the level lines
top, y2 = 40, 286                      # E = 0 at top; level 2 at y2 (levels 2 and up drawn to one scale)
Y = lambda n: top + (y2 - top) * (-E(n)) / 3.4
y1 = 360                               # level 1, drawn below a break
s = []
for n in (2, 3, 4, 5, 6):
    s.append(f'<line x1="{x0}" y1="{f(Y(n))}" x2="{x1}" y2="{f(Y(n))}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.6"/>')
s.append(f'<line x1="{x0}" y1="{top}" x2="{x1}" y2="{top}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1" stroke-dasharray="3 4"/>')
s.append(f'<line x1="{x0}" y1="{y1}" x2="{x1}" y2="{y1}" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.6"/>')
for n, dy in ((2, 0), (3, 0), (4, 0), (5, 2), (6, -3)):
    s.append(k.label(x0 - 10, Y(n) + 4.5 + dy, f'n = {n}', size='xs' if n >= 5 else 'sm', anchor='end', color='ink'))
s.append(k.label(x0 - 10, top + 4.5, 'free', size='xs', anchor='end'))
s.append(k.label(x0 - 10, y1 + 4.5, 'n = 1', size='sm', anchor='end', color='ink'))
s.append(k.label(x1 + 8, y1 + 4.5, 'the lowest level', size='xs'))
# the break between level 1 and level 2: two short slanted strokes on the energy axis
ax = 46
s.append(k.ray(ax, y1 + 6, ax, top - 8, 'line', head='end'))
s.append(f'<rect x="{ax - 7}" y="{y1 - 36}" width="14" height="10" style="fill:var(--paper,#fffdf8)" fill="#fffdf8"/>'
         f'<path d="M{ax - 7},{y1 - 33}l14,-5M{ax - 7},{y1 - 25}l14,-5" stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)" stroke-width="1.2" fill="none"/>')
s.append(C.vlabel(k, ax - 14, 170, 'energy of the electron', color='muted'))
# the four Balmer jumps, colored as their light
for i, (n, (l, name)) in enumerate(zip((3, 4, 5, 6), H_LINES)):
    x = 136 + i * 42; c = LINE_COL[l]
    s.append(f'<line x1="{x}" y1="{f(Y(n))}" x2="{x}" y2="{f(y2 - 9)}" stroke="{c}" stroke-width="2.6"/>'
             f'<path d="M{x},{y2}l-5.5,-11l5.5,3l5.5,-3z" fill="{c}"/>')
    s.append(f'<circle cx="{x}" cy="{f(Y(n))}" r="3.2" fill="{c}"/>')
s.append(k.label(190, y2 + 20, 'down to level 2: visible light', size='sm', anchor='middle'))
# a jump down to level 1 (ultraviolet, not visible)
s.append(f'<line x1="{x1 - 12}" y1="{f(y2)}" x2="{x1 - 12}" y2="{y1 - 9}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="2" stroke-dasharray="5 3"/>'
         f'<path d="M{x1 - 12},{y1}l-5,-10l5,3l5,-3z" fill="#66717d" style="fill:var(--f-muted,#66717d)"/>')
s.append(k.label(x1 - 4, y1 - 30, 'to level 1:', size='xs') + k.label(x1 - 4, y1 - 17, 'ultraviolet', size='xs'))
# the spectrum the jumps make, with each line named
sx0, sx1, sy = 336, 590, 150
X = lambda l: sx0 + (l - 400) / 300 * (sx1 - sx0)
s.append(k.label(sx0, 58, 'Hydrogen’s visible lines', size='md'))
s.append(k.label(sx0, 78, 'one jump, one wavelength', size='sm'))
s.append(strip(k, sx0, sx1, sy, 30, 'emission'))
for i, (l, name) in enumerate(H_LINES):
    lx = X(l)
    s.append(k.label(lx, sy + 50 + (16 if l in (434.0,) else 0), f'{round(l)} nm', size='xs', anchor='middle', color='ink'))
s.append(k.label(sx0, sy - 12, '400 nm', size='xs') + k.label(sx1, sy - 12, '700 nm', size='xs', anchor='end'))
for (txt, yy) in (('From level 3 the drop is', 244), ('smallest: red light.', 262), ('From higher levels the', 290), ('drop is bigger: bluer light.', 308)):
    s.append(k.label(sx0, yy, txt, size='sm', color='ink'))
s.append(k.note(W, H, 'level 1 is far lower than drawn'))
F.save('levels', k, W, H, 'Hydrogen’s energy levels and its visible lines',
       'On the left, the energy levels of the electron in a hydrogen atom, drawn as horizontal lines: level 1 at the bottom, far below '
       'the rest (the axis is broken), then levels 2, 3, 4, 5 and 6, closer and closer together toward the top, where the electron '
       'would be free. Four colored arrows show the electron dropping to level 2: from level 3 (red), 4 (blue-green), 5 (blue) and '
       '6 (violet). A dashed grey arrow from level 2 to level 1 gives ultraviolet light, which our eyes cannot see. On the right, '
       'the spectrum these jumps make: four bright lines on a dark background at 656, 486, 434 and 410 nanometers. The smallest '
       'drop, from level 3, gives the reddest light; bigger drops give bluer light.', s)
