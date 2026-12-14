"""Still figures of the chapter 'Black holes and gravitational waves' (tools/guide/book/black-holes.html). Run by the build.
xray: an X-ray binary: a big companion star losing gas in a stream to a disc around a black hole; the inner disc is so hot it gives
      off X-rays. Symbols, not to scale."""
import math
from bookfig import Figs, B, C

F = Figs('black-holes')
f = B.f

W, H = 600, 300
k = F.kit('xray')
S, BH = (150, 150), (440, 150)
s = [C.star_disc(k, *S, 78, 20000)]
# the stream of gas, from the star's near side curving into the disc
s.append(f'<path d="M222,132 C292,118 330,114 382,132" fill="none" stroke="#9ab8f0" stroke-opacity="0.85" stroke-width="7" stroke-linecap="round"/>')
s.append(k.head(392, 136, math.radians(-20), 'ink'))
# the accretion disc: an ellipse, hotter (whiter) toward the middle
gid = k.id('disc')
s.append(f'<defs><radialGradient id="{gid}"><stop offset="0.08" stop-color="#ffffff"/><stop offset="0.3" stop-color="#fff0c0"/>'
         f'<stop offset="0.65" stop-color="#f6a24a" stop-opacity="0.9"/><stop offset="1" stop-color="#c4502a" stop-opacity="0.15"/></radialGradient></defs>')
s.append(f'<ellipse cx="{BH[0]}" cy="{BH[1]}" rx="98" ry="26" fill="url(#{gid})"/>')
s.append(f'<circle cx="{BH[0]}" cy="{BH[1]}" r="9" fill="#050608" stroke="#000"/>')
# X-rays leaving the hot middle
for a in (60, 90, 120):
    t = math.radians(a)
    s.append(k.path(f'M{f(BH[0] + 18 * math.cos(t))},{f(BH[1] - 18 * math.sin(t))}' + ''.join(f' l{f(5 * math.cos(t) + (3 if i % 2 else -3) * math.sin(t))},{f(-5 * math.sin(t) + (3 if i % 2 else -3) * math.cos(t))}' for i in range(8)),
                    'light', end=(BH[0] + 62 * math.cos(t), BH[1] - 62 * math.sin(t), a)))
s.append(k.label(BH[0], 52, 'X-rays', size='md', anchor='middle', color='light'))
s.append(k.label(S[0], 260, 'a massive star', size='md', anchor='middle') + k.label(S[0], 278, 'loses gas to its partner', size='sm', anchor='middle'))
s.append(k.leader(BH[0], 238, BH[0], 156) + k.label(BH[0], 254, 'black hole', size='md', anchor='middle'))
s.append(k.label(BH[0] - 14, 198, 'disc of gas, millions of', size='sm', anchor='end') + k.label(BH[0] - 14, 214, 'kelvin near the middle', size='sm', anchor='end'))
s.append(k.label(W - 10, 22, 'symbols, not to scale', size='sm', anchor='end'))
F.save('xray', k, W, H, 'An X-ray binary',
       'A big, hot star on the left, and on the right a black hole, drawn as a small black disc at the center of a flat disc of '
       'glowing gas. A stream of gas flows from the star into the disc. The gas spirals in and is heated to millions of kelvin near '
       'the middle, so it gives off X-rays, drawn as wavy arrows. Symbols, not to scale.', s)
