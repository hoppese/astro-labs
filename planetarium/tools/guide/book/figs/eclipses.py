"""Still figures of the chapter 'Eclipses' (tools/guide/book/eclipses.html). Run by the build.
shadows: two panels. A solar eclipse: the Moon between the Sun and the Earth, its umbra just reaching the Earth. A lunar
         eclipse: the Earth between the Sun and the Moon, the Moon inside the Earth's umbra. Symbols, not to scale."""
from bookfig import Figs

F = Figs('eclipses')

W, H = 600, 470
k = F.kit('shadows')
s = []
# ---- a solar eclipse (top)
y = 110
s.append(k.label(14, 26, 'A solar eclipse: the Moon’s shadow on the Earth', size='lg'))
s.append(k.label(14, 46, 'only at new Moon', size='sm'))
s.append(k.shadow(64, y, 28, 380, y, 7, 120))
s.append(k.sun(64, y, 28))
s.append(k.moon(380, y, 7, sun=180, lit=0.5))
s.append(k.earth(500, y, 22, lon=10, lat=12, sun=180))
s.append(k.label(380, y - 22, 'Moon', size='sm', anchor='middle') + k.label(64, y + 50, 'Sun', size='sm', anchor='middle') + k.label(522, y + 40, 'Earth', size='sm', anchor='middle'))
s.append(k.leader(472, 74, 480, y - 1) + k.label(468, 70, 'total eclipse in the small umbra spot', size='sm', anchor='end'))
s.append(k.leader(468, 160, 482, y + 14) + k.label(462, 172, 'partial eclipse in the penumbra', size='sm', anchor='end'))
# ---- a lunar eclipse (bottom)
y = 340
s.append(k.label(14, 256, 'A lunar eclipse: the Earth’s shadow on the Moon', size='lg'))
s.append(k.label(14, 276, 'only at full Moon', size='sm'))
s.append(k.shadow(64, y, 28, 330, y, 22, 260))
s.append(k.sun(64, y, 28))
s.append(k.earth(330, y, 22, lon=10, lat=12, sun=180))
s.append(k.moon(520, y, 7))
s.append(f'<circle cx="520" cy="{y}" r="7" fill="#7a2a14" fill-opacity="0.5"/>')
s.append(k.label(64, y + 50, 'Sun', size='sm', anchor='middle') + k.label(330, y + 40, 'Earth', size='sm', anchor='middle'))
s.append(k.label(520, y - 20, 'Moon', size='sm', anchor='middle'))
s.append(k.leader(440, 400, 440, y + 8) + k.label(440, 418, 'umbra', size='md', anchor='middle'))
s.append(k.leader(560, 300, 560, y - 26) + k.label(560, 292, 'penumbra', size='md', anchor='middle'))
s.append(k.note(W, H, 'symbols: sizes and distances not to scale'))
F.save('shadows', k, W, H, 'Solar and lunar eclipses',
       'Two panels. Top, a solar eclipse: the Sun on the left, the Moon between the Sun and the Earth. The Moon\'s shadow has a dark '
       'inner cone, the umbra, which just reaches the Earth in a small spot where the eclipse is total, and a wider, lighter '
       'penumbra where it is partial. This can happen only at new Moon. Bottom, a lunar eclipse: the Earth between the Sun and the '
       'Moon, and the Moon inside the Earth\'s umbra, shown reddish. This can happen only at full Moon. Not to scale.', s)
