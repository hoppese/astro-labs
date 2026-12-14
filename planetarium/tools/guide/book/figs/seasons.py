"""Still figures of the chapter 'Seasons and the year' (tools/guide/book/seasons.html). Run by the build.
orbit: the Earth at the two solstices and the two equinoxes round the Sun, its axis pointing the same way in space all year
       (seen from a little above the orbit; the tilt is drawn but not labelled or measured: it is the obliquity lab's answer).
paths: the Sun's daily path across the sky at the June solstice, the equinoxes and the December solstice, for a made-up
       northern latitude of 50° (seen from behind and above the observer, looking south)."""
import math
from bookfig import Figs, B

F = Figs('seasons')
f = B.f
D2R = math.pi / 180

# ---------------------------------------------------------------- orbit
W, H = 640, 330
k = F.kit('orbit')
S, RX, RY, TILT = (320, 160), 236, 92, 28          # the Sun; the orbit seen at a slant; the axis's lean on the page
s = [k.orbit(*S, RX, ry=RY, arrow=-90)]
s.append(k.sun(*S, 30))
pos = [(180, 'June solstice', 'northern summer'), (90, 'September equinox', ''), (0, 'December solstice', 'northern winter'), (270, 'March equinox', '')]
# angles round the orbit (0 = right); the axis leans to the right, so the north pole tips toward the Sun on the left (June)
for th, name, sub in pos:
    x, y = S[0] + RX * math.cos(th * D2R), S[1] + RY * math.sin(th * D2R)
    sun_dir = math.degrees(math.atan2(-(S[1] - y), S[0] - x))
    r = 24 if th != 270 else 19                     # the far one a little smaller
    lit = {270: 0.85, 90: 0.2}.get(th, 0.5)          # the equinox Earths: the far one seen mostly lit, the near one mostly dark
    s.append(k.earth(x, y, r, lat=8, lon=-60, rot=-TILT, axis=True, axisLength=1.55, sun=sun_dir, lit=lit))
    if th == 270: s.append(k.label(x + r + 30, y + 5, name, size='md'))
    else:
        ly = y + r + 24
        s.append(k.label(x, ly, name, size='md', anchor='middle') + (k.label(x, ly + 17, sub, size='sm', anchor='middle') if sub else ''))
s.append(k.label(14, 24, 'the axis points the same way', size='sm') + k.label(14, 41, 'in space all year (toward Polaris)', size='sm'))
s.append(k.note(W, H, 'not to scale'))
F.save('orbit', k, W, H, 'The Earth\'s tilted axis through the year',
       'The Earth at four places on its orbit round the Sun, seen from a little above the orbit. Its axis is tilted and points the '
       'same way in space all year, toward Polaris. At the June solstice the northern half leans toward the Sun: northern summer. '
       'Six months later, on the other side of the orbit, the same tilt leans the northern half away from the Sun: northern winter. '
       'At the equinoxes, in between, neither half leans toward the Sun. Not to scale.', s)

# ---------------------------------------------------------------- paths
W, H = 640, 400
k = F.kit('paths')
LAT, EL = 50 * D2R, 12 * D2R                        # made-up latitude; how far above the observer we look from
C, R = (320, 290), 250
p = (0, math.cos(LAT), math.sin(LAT))              # the north celestial pole (x east, y north, z up)
m = (0, -math.sin(LAT), math.cos(LAT))             # where the celestial equator crosses the meridian (south)
w = (-1, 0, 0)                                      # west
def scr(v):                                         # looking south from behind and above: east on the left
    x, y, z = v
    return (C[0] - R * x, C[1] - R * (z * math.cos(EL) - y * math.sin(EL)))
def sky(dec, H):
    d, h = dec * D2R, H * D2R
    return tuple(math.sin(d) * p[i] + math.cos(d) * (math.cos(h) * m[i] + math.sin(h) * w[i]) for i in range(3))
s = []
# the ground: the horizon circle seen at a slant
gid = k.id('g')
s.append(f'<ellipse cx="{C[0]}" cy="{C[1]}" rx="{R}" ry="{f(R * math.sin(EL))}" fill="#4a5a40" fill-opacity="0.22" stroke="#4a5a40" stroke-opacity="0.7" stroke-width="1.4"/>')
for name, v, dx, dy in (('S', (0, -1, 0), 0, -8), ('N', (0, 1, 0), 0, 20), ('E', (1, 0, 0), -14, 5), ('W', (-1, 0, 0), 14, 5)):
    q = scr(v); s.append(k.label(q[0] + dx, q[1] + dy, name, size='md', anchor='middle'))
COL = {23: '#d2691e', 0: '#c98a12', -23: '#5b7fb0'}
LAB = {23: 'June solstice', 0: 'equinoxes (March, September)', -23: 'December solstice'}
for dec in (23, 0, -23):
    pts = [sky(dec, H) for H in range(-180, 181, 2)]
    up = [q for q in pts if q[2] >= 0]
    d = 'M' + ' L'.join(f'{f(scr(q)[0])},{f(scr(q)[1])}' for q in up)
    s.append(f'<path d="{d}" fill="none" stroke="{COL[dec]}" stroke-width="2.4"/>')
    rise = scr(up[0]); s.append(f'<circle cx="{f(rise[0])}" cy="{f(rise[1])}" r="3.5" fill="{COL[dec]}"/>')
    noon = scr(sky(dec, 0)); s.append(k.sun(*noon, 9))
    mid = scr(sky(dec, 40)); a = math.atan2(-(scr(sky(dec, 44))[1] - mid[1]), scr(sky(dec, 44))[0] - mid[0])
    s.append(f'<path d="M{f(mid[0])},{f(mid[1])}" />' + k.head(scr(sky(dec, 44))[0], scr(sky(dec, 44))[1], a, 'ink'))
s.append(k.observer(*C, h=22))
# labels for the three paths, at their noon points
for dec in (23, 0, -23):
    q = scr(sky(dec, 0)); s.append(k.label(q[0] + 16, q[1] - 10, LAB[dec], size='md'))
r1 = scr(sky(23, -180 + 2 * next(i for i, q in enumerate([sky(23, H) for H in range(-180, 181, 2)]) if q[2] >= 0)))
s.append(k.label(r1[0] - 4, r1[1] + 22, 'rises north of east', size='sm', anchor='middle'))
r3 = scr(sky(-23, -180 + 2 * next(i for i, q in enumerate([sky(-23, H) for H in range(-180, 181, 2)]) if q[2] >= 0)))
s.append(k.label(r3[0] + 8, r3[1] + 22, 'rises south of east', size='sm'))
s.append(k.label(14, H - 26, 'looking south, from behind and above you', size='sm') + k.note(W, H, 'a made-up latitude, 50° N · not to scale'))
F.save('paths', k, W, H, 'The Sun\'s path across the sky through the year',
       'The sky seen from behind and above an observer at a made-up northern latitude of 50 degrees, looking south, with east on '
       'the left and west on the right. Three arcs show the Sun\'s path across the sky in one day. At the June solstice the Sun '
       'rises north of east, climbs highest at noon in the south and sets north of west: a long, high path. At the equinoxes it '
       'rises due east and sets due west. At the December solstice it rises south of east, stays low and sets south of west: a '
       'short, low path.', s)
