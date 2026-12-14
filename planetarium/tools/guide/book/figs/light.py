"""Still figures of the chapter 'Light' (tools/guide/book/light.html). Run by the build.
spectrum: the electromagnetic spectrum on a vertical wavelength scale (powers of ten, 1 km at the top to 1 pm at the bottom),
          the bands as colored blocks with a name and an example each, and beside them a bar for what gets through the air
          to the ground (visible and near infrared; radio from about 1 cm to about 20 m). Band edges are the usual rounded ones."""
from bookfig import Figs

F = Figs('light')
W, H = 540, 662
k = F.kit('spectrum')
TOP, PX = 92, 31                                         # y of log10(λ/m) = 3, pixels per factor of ten
def Y(lg): return TOP + (3 - lg) * PX
AX, BX0, BX1, AIR0, AIR1, LX = 74, 84, 128, 142, 162, 186
s = []
# the scale
s.append(k.ray(AX, Y(3), AX, Y(-12), 'line', head='none'))
for lg in range(3, -13, -1):
    big = lg % 3 == 0
    s.append(k.ray(AX - (8 if big else 4), Y(lg), AX, Y(lg), 'line', head='none'))
for lg, t in [(3, '1 km'), (0, '1 m'), (-3, '1 mm'), (-6, '1 µm'), (-9, '1 nm'), (-12, '1 pm')]:
    s.append(k.label(AX - 12, Y(lg) + 5, t, size='sm', anchor='end'))
s.append(k.label(AX, TOP - 34, 'wavelength', size='sm', anchor='middle'))
# the bands
gid = k.id('vis')
s.append(f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1">' + ''.join(
    f'<stop offset="{o}" stop-color="{c}"/>' for o, c in [(0, '#d8352a'), (0.25, '#f08a2c'), (0.45, '#e8d63a'), (0.6, '#43b84a'), (0.78, '#2f7fd9'), (1, '#6a3fbf')]) + '</linearGradient></defs>')
bands = [('radio', 3, -0.5, '#9fb6c9'), ('microwave', -0.5, -3, '#b4c6b4'), ('infrared', -3, -6.125, '#d9a68f'),
         ('visible', -6.125, -6.42, f'url(#{gid})'), ('ultraviolet', -6.42, -8, '#b9a6d9'), ('X-rays', -8, -11, '#a6b4d9'), ('gamma rays', -11, -12, '#c9a6c9')]
for name, a, b, c in bands:
    s.append(f'<rect x="{BX0}" y="{Y(a):.1f}" width="{BX1 - BX0}" height="{Y(b) - Y(a):.1f}" fill="{c}" stroke="#fff" stroke-width="0.8"/>')
L = [('radio', 1.2, 'radio stations; cold gas in space'), ('microwave', -1.75, 'ovens; the Big Bang’s afterglow'),
     ('infrared', -4.4, 'warm things: you, dusty young stars'), ('visible', -6.0, 'what your eyes see: 380 to 750 nm'),
     ('ultraviolet', -7.25, 'sunburn; very hot stars'), ('X-rays', -9.5, 'gas at millions of degrees'), ('gamma rays', -11.5, 'the most violent explosions')]
for name, lg, ex in L:
    y = Y(lg)
    s.append(k.label(LX, y - 2, name, size='md') + k.label(LX, y + 16, ex, size='sm'))
vy = (Y(-6.125) + Y(-6.42)) / 2
s.append(k.leader(LX - 6, Y(-6.0) - 6, BX1 + 2, vy, dot=True))
# the air
s.append(f'<rect x="{AIR0}" y="{Y(3):.1f}" width="{AIR1 - AIR0}" height="{Y(-12) - Y(3):.1f}" fill="#4a5360" fill-opacity="0.75"/>')
for a, b in [(1.3, -2), (-5.92, -6.5)]:
    s.append(f'<rect x="{AIR0}" y="{Y(a):.1f}" width="{AIR1 - AIR0}" height="{Y(b) - Y(a):.1f}" fill="#f4d86b"/>')
s.append(k.label(AIR0 - 6, 22, 'the air:', size='sm'))
s.append(f'<rect x="{AIR0 + 52}" y="11" width="14" height="13" fill="#f4d86b"/>' + k.label(AIR0 + 72, 22, 'gets through to the ground', size='sm'))
s.append(f'<rect x="{AIR0 + 52}" y="33" width="14" height="13" fill="#4a5360" fill-opacity="0.75"/>' + k.label(AIR0 + 72, 44, 'stopped high above', size='sm'))
s.append(k.label(BX0 + 22, TOP - 12, 'band', size='sm', anchor='middle') + k.label((AIR0 + AIR1) / 2, TOP - 12, 'air', size='sm', anchor='middle'))
# directions
s.append(k.label(LX, Y(-12) + 34, 'up the page: longer wavelength, lower frequency,', size='sm'))
s.append(k.label(LX, Y(-12) + 52, 'less energy per photon', size='sm'))
s.append(k.note(W, H, 'each step on the scale is ten times the wavelength'))
F.save('spectrum', k, W, H, 'The electromagnetic spectrum',
       'A vertical scale of wavelength, from 1 kilometer at the top to 1 picometer at the bottom, each tick ten times the next. '
       'Beside it, the bands of light: radio (longer than about 30 centimeters: radio stations, cold gas in space), microwave '
       '(about a millimeter to 30 centimeters: ovens, the afterglow of the Big Bang), infrared (750 nanometers to a millimeter: warm '
       'things), visible (380 to 750 nanometers, a thin rainbow strip), ultraviolet (10 to 380 nanometers: sunburn, very hot stars), '
       'X-rays (gas at millions of degrees) and gamma rays (the most violent explosions). A second bar shows what gets through the '
       'air to the ground: visible light and a little infrared, and radio waves from about a centimeter to about 20 meters. Everything '
       'else is stopped high above. Up the page: longer wavelength, lower frequency, less energy per photon.', s)
