"""Still figures of the chapter 'The planets' (tools/guide/book/planets.html). Run by the build.
rocky:  Mercury, Venus, the Earth, the Moon and Mars to one scale, in a column, one fact each beside them.
giants: Jupiter, Saturn (with its rings), Uranus, Neptune and the Earth to one scale.
Sizes (diameters, Earth = 1): Mercury 0.38, Venus 0.95, Moon 0.27, Mars 0.53, Jupiter 11.2, Saturn 9.45 (rings to 2.27
Saturn radii), Uranus 4.0, Neptune 3.88."""
from bookfig import Figs

F = Figs('planets')

# ---------------------------------------------------------------- rocky: a column, labels to the right
W, H = 540, 424
k = F.kit('rocky')
RE = 50                                                  # the Earth's radius in figure units
X, LX, GAP = 92, 182, 15
rows = [('mercury', 0.383, 'Mercury', ['almost no air: about 430 °C by day,', 'about −180 °C at night; craters']),
        ('venus', 0.949, 'Venus', ['thick carbon-dioxide air;', 'about 460 °C, day and night']),
        ('earth', 1.0, 'the Earth', ['liquid water, weather,', 'moving plates']),
        ('moon', 0.273, 'the Moon (for comparison)', ['no air; craters everywhere']),
        ('mars', 0.532, 'Mars', ['thin carbon-dioxide air, cold;', 'old river valleys; huge volcanoes'])]
s, y = [], 14
for body, rr, name, facts in rows:
    r = RE * rr; y += r
    o = {}
    if body == 'earth': o = {'lon': -40, 'lat': 15}
    if body == 'moon': o = {}
    s.append(k.planet(body, X, y, r, **o) if body != 'moon' else k.moon(X, y, r))
    ty = y - 10 * len(facts) + 4
    s.append(k.label(LX, ty, name, size='md'))
    for i, t in enumerate(facts): s.append(k.label(LX, ty + 19 + 18 * i, t, size='sm'))
    s.append(k.leader(LX - 8, ty - 5, X + r + 6, y, dot=False))
    y += r + GAP
s.append(k.note(W, H, 'all to one scale; not their distances apart'))
F.save('rocky', k, W, H, 'The rocky worlds, to scale',
       'Mercury, Venus, the Earth, the Moon and Mars drawn to one scale, in a column, each with a short note. Mercury, a little '
       'over a third of the Earth\'s width: almost no air, about 430 degrees Celsius by day and about minus 180 at night, '
       'cratered. Venus, nearly as wide as the Earth: thick carbon-dioxide air, about 460 degrees Celsius day and night. The '
       'Earth: liquid water, weather, moving plates. The Moon, about a quarter of the Earth\'s width, for comparison: no air, '
       'craters everywhere. Mars, about half the Earth\'s width: thin carbon-dioxide air, cold, old river valleys and huge volcanoes. '
       'The sizes are to scale; the distances between them are not.', s)

# ---------------------------------------------------------------- giants: Jupiter and Saturn above, Uranus, Neptune, the Earth below
W, H = 600, 438
k = F.kit('giants')
u = 8.4                                                  # the Earth's radius
s = []
def lab(x, y, name, lines, anchor='middle'):
    out = k.label(x, y, name, size='md', anchor=anchor)
    for i, t in enumerate(lines): out += k.label(x, y + 18 * (i + 1), t, size='sm', anchor=anchor)
    return out
jx, jy, jr = 110, 112, 11.21 * u
s.append(k.jupiter(jx, jy, jr))
s.append(lab(jx, jy + jr + 26, 'Jupiter', ['hydrogen and helium;', 'the Great Red Spot']))
sx, sy, sr = 404, 112, 9.45 * u
s.append(k.saturn(sx, sy, sr, tilt=18))
s.append(lab(sx, jy + jr + 26, 'Saturn', ['hydrogen and helium;', 'rings of ice']))
ry = 340
ux, nx, ex = 86, 236, 352
s.append(k.uranus(ux, ry, 4.01 * u))
s.append(lab(ux, ry + 4.01 * u + 24, 'Uranus', ['an ice giant,', 'tipped on its side']))
s.append(k.neptune(nx, ry, 3.88 * u))
s.append(lab(nx, ry + 4.01 * u + 24, 'Neptune', ['an ice giant;', 'the fastest winds']))
s.append(k.earth(ex, ry, u, lon=-40, lat=15))
s.append(lab(ex, ry + 4.01 * u + 24, 'the Earth', ['for scale']))
s.append(k.note(W, H, 'all to one scale'))
F.save('giants', k, W, H, 'The giant planets, to scale, with the Earth',
       'Jupiter, Saturn with its rings, Uranus, Neptune and the Earth drawn to one scale. Jupiter, about 11 times the Earth\'s '
       'width, banded, with the Great Red Spot: hydrogen and helium. Saturn, about 9 times the Earth\'s width, its rings reaching '
       'more than twice its own width: hydrogen and helium, rings of ice. Uranus and Neptune, each about 4 times the Earth\'s '
       'width: ice giants; Uranus is tipped on its side, and Neptune has the fastest winds. The Earth, small, for scale.', s)
