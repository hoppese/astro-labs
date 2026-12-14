"""Still figures of the chapter 'How far and how big is the Sun?' (tools/guide/book/sun-distance.html). Run by the build.
triangle: Aristarchus's right triangle at the half Moon, from above. The Sun drawn far too close, so theta is far from 90 degrees
          (said in the note; the real angle is what the half-Moon lab measures, so it is not given).
same-size: the Moon and the Sun covering the same angle from the Earth (symbols; not to scale)."""
import math
from bookfig import Figs, B

F = Figs('sun-distance')
def dirto(P, Q): return math.degrees(math.atan2(-(Q[1] - P[1]), Q[0] - P[0]))

# ---------------------------------------------------------------- the triangle at the half Moon
W, H = 560, 320
k = F.kit('triangle')
E, M, S = (70, 250), (70, 84), (478, 84)
aS = dirto(E, S)
s = [k.ray(*E, *M, 'line', head='none'), k.ray(*E, *S, 'sight'), k.ray(*S, *M, 'light'),
     k.rightAngle(*M, 0, -90, 12),
     k.arc(*E, 54, aS, 90, kind='key', label='θ', lr=72, italic=True),
     k.sun(*S, 30), k.label(S[0], S[1] + 52, 'Sun', size='md', anchor='middle'),
     k.earth(*E, 16, lat=90, sun=aS), k.label(E[0], E[1] + 38, 'Earth', size='md', anchor='middle'),
     k.moon(*M, 11, top=True, sun=0), k.label(M[0], M[1] - 22, 'half Moon', size='md', anchor='middle'),
     k.label(M[0] + 18, M[1] + 32, '90°', size='md'),
     k.label(270, 72, 'sunlight on the Moon', size='sm', anchor='middle', color='light'),
     k.label(300, 214, 'the direction to the Sun', size='sm', anchor='middle'),
     k.note(W, H, 'from above · the Sun is drawn far too close, so θ looks far from 90°')]
F.save('triangle', k, W, H, 'Aristarchus’s triangle at the half Moon',
       'Seen from above: the Earth at the bottom left, the half-lit Moon straight above it, and the Sun far to the right, level with the Moon. '
       'Sunlight runs from the Sun to the Moon. The angle at the Moon, between the Earth and the Sun, is a right angle. The angle at the Earth, '
       'between the Moon and the Sun, is marked θ: the angle you measure in the sky. The Sun is drawn far too close, so θ looks much smaller '
       'than 90°; really it is very close to 90°.', s)

# ---------------------------------------------------------------- the same angle, different sizes
W, H = 560, 216
k = F.kit('same-size')
E = (34, 100)
dm, rm = 96, 11
ds = 470
rs = rm * ds / dm
s = []
for sg in (1, -1):
    t = math.asin(rm / dm)                       # the tangent lines from the eye (the same for both, by construction)
    x2 = 545
    s.append(k.ray(*E, x2, E[1] - sg * (x2 - E[0]) * math.tan(t), 'sight'))
s += [k.sun(E[0] + ds, E[1], rs, glow=False), k.moon(E[0] + dm, E[1], rm),
      k.earth(*E, 9, lat=90),
      k.label(E[0], E[1] + 28, 'Earth', size='md', anchor='middle'),
      k.label(E[0] + dm, E[1] - 22, 'Moon', size='md', anchor='middle'),
      k.label(E[0] + ds, E[1] - rs - 14, 'Sun', size='md', anchor='middle'),
      k.label(E[0] + dm + 60, E[1] + 50, 'the same angle covers both', size='sm'),
      k.note(W, H, 'not to scale: the Sun is far bigger and farther than drawn')]
F.save('same-size', k, W, H, 'The Sun and the Moon cover the same angle',
       'From the Earth on the left, two lines of sight spread out at a small angle. The Moon, small and near, just fills the angle. '
       'Much farther along, the Sun, much bigger, fills the same angle. So the Sun is bigger than the Moon by the same factor that it is farther away. '
       'Not to scale.', s)
