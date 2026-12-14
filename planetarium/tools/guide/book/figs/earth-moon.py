"""Still figures of the chapter 'Measuring the Earth and the Moon' (tools/guide/book/earth-moon.html). Run by the build.
contacts: the Moon crossing the Earth's umbra during a lunar eclipse, at the four contacts. Symbols: the shadow is drawn a
          made-up 3.3 Moon widths across, NOT the real ratio (that is the eclipse-timing lab's answer).
ladder:   the ancient distance ladder as four rungs, each needing the one below."""
from bookfig import Figs, B

F = Figs('earth-moon')
f = B.f

# ---------------------------------------------------------------- contacts
W, H = 600, 380
k = F.kit('contacts')
C, RU, RP, RM = (300, 160), 100, 150, 30
s = [f'<circle cx="{C[0]}" cy="{C[1]}" r="{RP}" fill="#8a94a3" fill-opacity="0.16"/>',
     f'<circle cx="{C[0]}" cy="{C[1]}" r="{RU}" fill="#3a2a26" fill-opacity="0.75"/>']
s.append(k.label(C[0], C[1] - RU + 26, 'umbra', size='md', anchor='middle', color='white', halo='dark'))
s.append(k.label(C[0] + RU + 26, C[1] - RP + 34, 'penumbra', size='md'))
xs = [C[0] - RU - RM, C[0] - RU + RM, C[0] + RU - RM, C[0] + RU + RM]
for i, x in enumerate(xs):
    inside = i in (1, 2)
    s.append(f'<circle cx="{x}" cy="{C[1]}" r="{RM}" fill="{"#b0553a" if inside else "#c9c9c4"}" fill-opacity="{0.55 if inside else 0.35}" '
             f'stroke="{"#e8b86a" if inside else "#8a94a3"}" stroke-width="1.4" stroke-dasharray="{"" if inside else "4 3"}"/>')
    s.append(k.label(x, C[1] + 6, str(i + 1), size=16, anchor='middle', color='white', halo='dark', weight=700))
s.append(k.arrow(C[0] - 60, C[1] + RP + 20, C[0] + 60, C[1] + RP + 20, 'ink') + k.label(C[0], C[1] + RP + 40, 'the Moon moves steadily through the shadow', size='sm', anchor='middle'))
# the two time spans
s.append(k.bracket(xs[0] - RM, C[1] - RM - 10, xs[1] - RM, C[1] - RM - 10, off=0, kind='key'))      # label to its left, clear of the Moons
s.append(k.label(xs[0] - RM - 8, C[1] - RM - 20, '1 to 2:', size='sm', anchor='end', color='key') + k.label(xs[0] - RM - 8, C[1] - RM - 3, 'one Moon width', size='sm', anchor='end', color='key'))
s.append(k.label(28, 34, 'Mark the times of the four contacts.', size='sm') + k.label(28, 52, 'From 1 to 3 the Moon crosses the whole shadow.', size='sm'))
s.append(k.note(W, H, 'symbols: the sizes are made up, not the real ratio'))
F.save('contacts', k, W, H, 'The Moon crossing the Earth\'s shadow',
       'A lunar eclipse seen on the sky: a large dark circle, the Earth\'s umbra, inside a fainter ring, the penumbra. The Moon is drawn '
       'at four moments as it moves steadily from left to right through the umbra: 1, its leading edge first touches the umbra; '
       '2, it is just fully inside; 3, its leading edge reaches the far side; 4, it is just fully out. From 1 to 2 the Moon moves '
       'one Moon width; from 1 to 3 it crosses the whole shadow. The sizes are made up.', s)

# ---------------------------------------------------------------- ladder
W, H = 600, 400
k = F.kit('ladder')
R = [('1', 'The size of the Earth', 'Eratosthenes: the noon Sun in two cities'),
     ('2', 'The size of the Moon', 'Aristarchus: the Moon crossing the Earth’s shadow'),
     ('3', 'The distance to the Moon', 'its size and how big it looks'),
     ('4', 'The distance to the Sun', 'the half Moon; the Sun and Moon look the same size')]
s = []
x0, bw, bh, gap = 70, 470, 62, 26
for i, (n, a, b) in enumerate(R):
    y = H - 30 - (i + 1) * bh - i * gap
    s.append(f'<rect x="{x0}" y="{y}" width="{bw}" height="{bh}" rx="10" fill="#fffdf8" stroke="#c98a12" stroke-width="1.4" style="fill:var(--paper,#fffdf8)"/>')
    s.append(f'<circle cx="{x0 + 32}" cy="{y + bh / 2}" r="16" fill="#d2691e"/>' + k.label(x0 + 32, y + bh / 2 + 6, n, size=17, anchor='middle', color='white', halo=False, weight=700))
    s.append(k.label(x0 + 62, y + 26, a, size='md') + k.label(x0 + 62, y + 46, b, size='sm'))
    if i < 3: s.append(k.arrow(x0 + bw / 2, y, x0 + bw / 2, y - gap + 2, 'ink'))
s.append(k.label(x0 + bw, 22, 'each rung uses the one below', size='sm', anchor='end'))
F.save('ladder', k, W, H, 'The first rungs of the distance ladder',
       'Four rungs, from the bottom up. 1, the size of the Earth, from the noon Sun in two cities (Eratosthenes). 2, the size of the '
       'Moon, from the Moon crossing the Earth\'s shadow (Aristarchus). 3, the distance to the Moon, from its size and how big it '
       'looks. 4, the distance to the Sun, from the half Moon and from the Sun and Moon looking the same size. Each rung uses the '
       'one below.', s)
