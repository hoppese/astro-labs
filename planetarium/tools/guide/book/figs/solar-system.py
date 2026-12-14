"""Still figures of the chapter 'A tour of the solar system, and how it formed' (tools/guide/book/solar-system.html). Run by the build.
sizes:    the Sun's edge and the eight planets, all to one scale in size (not in distance; said in the note).
snowline: the young Sun's disk of gas and dust, seen edge-on in a strip: rock and metal grains inside the snow line, ice
          grains too outside it, and what grew from each. Distances not to scale (said). No planet's distance in au is
          given (Mercury's and Venus's are lab results)."""
import math
from bookfig import Figs, B

F = Figs('solar-system')
f = B.f

# ---------------------------------------------------------------- sizes, all to one scale
W, H = 600, 300
k = F.kit('sizes')
KM = 1700.0                                   # km per figure unit
Y = 150
R = {'sun': 696000, 'mercury': 2440, 'venus': 6052, 'earth': 6371, 'mars': 3390, 'jupiter': 69911, 'saturn': 58232,
     'uranus': 25362, 'neptune': 24622}
rs = {n: v / KM for n, v in R.items()}
sun_cx = 22 - rs['sun']                       # only the Sun's edge shows, at x = 22
clip = k.id('frame')
s = [f'<defs><clipPath id="{clip}"><rect x="0" y="0" width="{W}" height="{H}"/></clipPath></defs><g clip-path="url(#{clip})">' + k.sun(sun_cx, Y, rs['sun'], glow=False) + '</g>',
     k.label(12, 282, 'the Sun’s edge', size=15, weight=400, color='ink')]
X = {'mercury': 42, 'venus': 62, 'earth': 86, 'mars': 108, 'jupiter': 184, 'saturn': 324, 'uranus': 450, 'neptune': 540}
names = {'mercury': 'Mercury', 'venus': 'Venus', 'earth': 'Earth', 'mars': 'Mars', 'jupiter': 'Jupiter', 'saturn': 'Saturn', 'uranus': 'Uranus', 'neptune': 'Neptune'}
for n, x in X.items():
    r = rs[n]
    if r < 3:
        s.append(f'<circle cx="{x}" cy="{Y}" r="{f(max(r, 1.6))}" fill="{ {"mercury": "#9b938a", "mars": "#c1663a"}[n] }"/>')
    else:
        s.append(k.planet(n, x, Y, r, **({'tilt': 12} if n == 'saturn' else {})))
# labels: the four small ones staggered above and below with leaders; the giants below
small = [('mercury', -1, 52), ('venus', 1, 52), ('earth', -1, 84), ('mars', 1, 84)]
for n, side, dy in small:
    x = X[n]; ly = Y + side * dy
    s.append(k.leader(x, ly - side * 14, x, Y + side * (rs[n] + 3)))
    s.append(k.label(x - (8 if n == 'mercury' else 0), ly + (5 if side > 0 else 0), names[n], size=16, anchor='start' if n == 'mercury' else 'middle'))
for n in ('jupiter', 'saturn', 'uranus', 'neptune'):
    s.append(k.label(X[n], Y + rs[n] + 28, names[n], size=16, anchor='middle'))
s.append(k.note(W, 22, 'sizes to one scale; distances not to scale'))
F.save('sizes', k, W, H, 'The planets to scale in size',
       'The edge of the Sun on the left, and the eight planets in order, all drawn to the same scale of size (their distances '
       'are not to scale). Mercury, Venus, the Earth and Mars are tiny dots. Jupiter is by far the largest planet, about 11 times '
       'the Earth\'s width, then Saturn with its rings; Uranus and Neptune are about 4 times the Earth\'s width. The Sun is about '
       '10 times wider than Jupiter.', s)

# ---------------------------------------------------------------- the snow line
W, H = 600, 380
k = F.kit('snowline')
yD = 118                                      # the disk's mid-line
xS, xL, xE = 40, 260, 590                     # the young Sun, the snow line, the disk's outer edge
warm, cool = k.id('warm'), k.id('cool')
s = [f'<defs><linearGradient id="{warm}" x1="0" x2="1"><stop offset="0" stop-color="#e9a25a" stop-opacity="0.55"/><stop offset="1" stop-color="#d9b48a" stop-opacity="0.35"/></linearGradient>'
     f'<linearGradient id="{cool}" x1="0" x2="1"><stop offset="0" stop-color="#9cc3e6" stop-opacity="0.45"/><stop offset="1" stop-color="#9cc3e6" stop-opacity="0.15"/></linearGradient></defs>',
     # the disk, edge-on: thin near the Sun, flaring outward
     f'<path d="M{xS},{yD - 8} L{xL},{yD - 22} L{xL},{yD + 22} L{xS},{yD + 8} Z" fill="url(#{warm})"/>',
     f'<path d="M{xL},{yD - 22} L{xE},{yD - 40} L{xE},{yD + 40} L{xL},{yD + 22} Z" fill="url(#{cool})"/>',
     k.sun(xS, yD, 20),
     f'<path d="M{xL},{yD - 52} V{yD + 52}" stroke="#2f6db5" style="stroke:var(--ix-a,#2f6db5)" stroke-width="2" stroke-dasharray="6 4"/>',
     k.label(xL, yD - 60, 'the snow line', size='md', anchor='middle'),
     k.label(xS, yD + 42, 'the young Sun', size=15, weight=400, color='ink', anchor='middle'),
     k.label(170, yD + 56, 'too warm for ice:', size=15, weight=400, anchor='middle', color='ink'),
     k.label(170, yD + 74, 'grains of rock and metal', size=15, weight=400, anchor='middle', color='ink'),
     k.label(430, yD + 74, 'cold: ices freeze too', size=15, weight=400, anchor='middle', color='ink'),
     k.label(430, yD + 92, 'far more solid stuff', size=15, weight=400, anchor='middle', color='ink')]
# grains: brown specks inside, brown and white specks outside
import random
rnd = random.Random(4)
for i in range(46):
    x = xS + 34 + rnd.random() * (xL - xS - 40); h = 8 + 14 * (x - xS) / (xL - xS)
    s.append(f'<circle cx="{f(x)}" cy="{f(yD + (rnd.random() * 2 - 1) * h * 0.8)}" r="{f(1 + rnd.random() * 1.2)}" fill="#7a5a3a"/>')
for i in range(90):
    x = xL + 6 + rnd.random() * (xE - xL - 12); h = 22 + 18 * (x - xL) / (xE - xL); ice = rnd.random() < 0.65
    s.append(f'<circle cx="{f(x)}" cy="{f(yD + (rnd.random() * 2 - 1) * h * 0.8)}" r="{f(1 + rnd.random() * 1.4)}" fill="{"#f4fbff" if ice else "#7a5a3a"}"'
             + (' stroke="#5d8fbf" stroke-width="0.6"' if ice else '') + '/>')
# what grew: rocky planets inside, giants outside
yP = 270
s += [k.mercury(108, yP, 4), k.venus(132, yP, 7), k.earth(160, yP, 7.5, lat=20), k.mars(186, yP, 5),
      k.label(150, yP + 40, 'grew into small, rocky planets', size='md', anchor='middle'),
      k.jupiter(344, yP, 30), k.saturn(436, yP, 25, tilt=14), k.uranus(518, yP, 13), k.neptune(562, yP, 12.5),
      k.label(450, yP + 56, 'grew into giants: big icy cores', size='md', anchor='middle'),
      k.label(450, yP + 74, 'that pulled in hydrogen and helium gas', size=15, weight=400, anchor='middle', color='ink'),
      k.note(W, 22, 'edge-on · distances not to scale')]
F.save('snowline', k, W, H, 'The snow line',
       'Top: the disk of gas and dust round the young Sun, seen edge-on. Close to the Sun it is too warm for ice, and only grains of '
       'rock and metal are solid. Beyond the snow line, ices freeze as well, so there is far more solid material. Bottom: what grew '
       'from each part. Inside, small rocky planets: Mercury, Venus, the Earth and Mars. Outside, big icy cores that pulled in '
       'hydrogen and helium gas: the giants Jupiter, Saturn, Uranus and Neptune. Distances are not to scale.', s)
