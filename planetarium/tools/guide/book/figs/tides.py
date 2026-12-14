"""Still figures of the chapter 'Tides' (tools/guide/book/tides.html). Run by the build.
stretch: two rows. Top: the Moon's pull at five points of the Earth (near side, center, far side, and the two sides square to
         the Moon), stronger nearer the Moon. Bottom: the same pulls minus the pull on the center: the near side is pulled
         toward the Moon, the far side is left behind, the sides are squeezed in: the stretch that makes two bulges.
         The differences are hugely exaggerated (said in the note)."""
from bookfig import Figs, B

F = Figs('tides')
f = B.f

W, H = 600, 540
k = F.kit('stretch')
R = 60


def earth(cx, cy):
    return k.earth(cx, cy, R, lat=90, map=False)


# ---- row 1: the Moon's pull
cx, cy = 210, 140
pull = {'near': 66, 'center': 46, 'far': 30, 'side': 46}
s = [k.label(16, 30, 'The Moon’s pull', size='lg'),
     k.label(16, 50, 'stronger on the side nearer the Moon', size=15, weight=400, color='muted'),
     earth(cx, cy),
     k.moon(560, cy, 16), k.label(560, cy + 36, 'Moon', size='md', anchor='middle'),
     k.label(470, cy - 26, 'far away →', size=15, weight=400, color='muted', anchor='middle')]
s += [k.arrow(cx + R, cy, cx + R + pull['near'], cy, 'ink', width=2.2),
      k.arrow(cx, cy, cx + pull['center'], cy, 'ink', width=2.2),
      k.arrow(cx - R, cy, cx - R + pull['far'], cy, 'ink', width=2.2),
      k.arrow(cx, cy - R, cx + pull['side'], cy - R + 5, 'ink', width=2.2),
      k.arrow(cx, cy + R, cx + pull['side'], cy + R - 5, 'ink', width=2.2)]
for x, y in ((cx + R, cy), (cx, cy), (cx - R, cy), (cx, cy - R), (cx, cy + R)):
    s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="3.2" fill="#2a323d" stroke="#fff" stroke-width="1"/>')
s += [k.label(cx + R + 6, cy - 12, 'near side: most', size=15, weight=400),
      k.label(cx - R - 8, cy + 5, 'far side: least', size=15, weight=400, anchor='end')]

# ---- row 2: minus the pull on the center
cx, cy = 210, 410
s += [f'<path d="M16,268 H{W - 16}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1" stroke-dasharray="2 4"/>',
      k.label(16, 300, 'The stretch', size='lg'),
      k.label(16, 320, 'each pull minus the pull on the center', size=15, weight=400, color='muted'),
      f'<ellipse cx="{cx}" cy="{cy}" rx="{R + 30}" ry="{R + 6}" fill="#3a7bd5" fill-opacity="0.18" stroke="#3a7bd5" stroke-width="1.2" stroke-dasharray="5 4"/>',
      earth(cx, cy),
      k.arrow(cx + R, cy, cx + R + pull['near'] - pull['center'] + 10, cy, 'key'),
      k.arrow(cx - R, cy, cx - R - (pull['center'] - pull['far']) - 10, cy, 'key'),
      k.arrow(cx, cy - R - 2, cx, cy - R + 14, 'key'),
      k.arrow(cx, cy + R + 2, cx, cy + R - 14, 'key'),
      k.label(cx + R + 40, cy - 8, 'pulled ahead,', size=15, weight=400), k.label(cx + R + 40, cy + 10, 'toward the Moon', size=15, weight=400),
      k.label(cx - R - 34, cy - 8, 'left behind,', size=15, weight=400, anchor='end'), k.label(cx - R - 34, cy + 10, 'away from it', size=15, weight=400, anchor='end'),
      k.label(cx + 14, cy - R - 8, 'squeezed in a little', size=15, weight=400),
      k.label(cx + R + 86, cy + 52, 'two bulges', size='md'),
      k.leader(cx + R + 82, cy + 46, cx + R + 22, cy + 22),
      k.label(cx, cy + 4, 'Earth', size='md', anchor='middle', color='white', halo='dark'),
      k.note(W, H, 'from above · the differences are hugely exaggerated · not to scale')]
F.save('stretch', k, W, H, 'Why there are two tidal bulges',
       'Top: the Earth seen from above with the Moon far off to the right. Arrows show the Moon\'s pull at five points: longest on '
       'the side nearest the Moon, medium at the center and at the two sides, shortest on the far side. Bottom: each pull minus the '
       'pull on the Earth\'s center. What is left points toward the Moon on the near side, away from the Moon on the far side, and '
       'slightly inward at the two sides. The Earth and its oceans are stretched along the line to the Moon, into two bulges.', s)
