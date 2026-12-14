"""Still figures of the chapter 'The sky and the celestial sphere' (tools/guide/book/sky.html). Run by the build.
sphere: the celestial sphere side-on (the plane of the drawing is the meridian), for a made-up observer at latitude 55° N:
        horizon, zenith, the axis to the celestial pole at an altitude equal to the latitude, the celestial equator, and
        the daily circles of a few stars seen edge-on (circumpolar, rising and setting, never rising).
days:   why the solar day is longer than one turn: the Earth from above the North Pole on two days; the step along the
        orbit exaggerated about 25 times (said in the note)."""
import math
from bookfig import Figs, B

F = Figs('sky')
f = B.f
D2R = math.pi / 180
def at(c, r, a): return (c[0] + r * math.cos(a * D2R), c[1] - r * math.sin(a * D2R))

# ---------------------------------------------------------------- sphere
W, H = 600, 440
k = F.kit('sphere')
C, R, L = (300, 210), 160, 55                 # the observer; the sphere's radius; the made-up latitude
ax = 180 - L                                  # screen angle of the north celestial pole (north is on the left)
eq = ax - 90                                  # screen angle of the celestial equator's southern end
def chord(dec):
    c = at(C, R * math.sin(dec * D2R), ax); h = R * math.cos(dec * D2R)
    return at(c, h, eq), at(c, h, eq + 180)
s = []
# the sky above the horizon (faintly), the ground below
s.append(f'<path d="M{C[0] - R},{C[1]} A{R},{R} 0 0,1 {C[0] + R},{C[1]} Z" fill="#7fb6ec" fill-opacity="0.13"/>')
s.append(f'<path d="M{C[0] - R},{C[1]} A{R},{R} 0 0,0 {C[0] + R},{C[1]} Z" fill="#4a5a40" fill-opacity="0.16"/>')
s.append(f'<circle cx="{C[0]}" cy="{C[1]}" r="{R}" fill="none" stroke="#6b7280" style="stroke:var(--f-muted,#6b7280)" stroke-width="1.3"/>')
# daily circles, edge-on: always up, the limit, rising and setting, never rising
for dec, kind in ((65, 'orbit'), (90 - L, 'guide'), (20, 'orbit'), (-20, 'orbit'), (-(90 - L), 'guide')):
    a, b = chord(dec); s.append(k.ray(*a, *b, kind, head='none'))
a, b = chord(0); s.append(k.ray(*a, *b, 'line', head='none', width=1.8))
# the horizon, the axis, the zenith
s.append(k.ray(C[0] - R - 24, C[1], C[0] + R + 24, C[1], 'line', head='none', width=2))
P, Q = at(C, R + 34, ax), at(C, R + 10, ax + 180)
s.append(k.ray(*Q, *P, 'key'))
s.append(k.ray(C[0], C[1], C[0], C[1] - R - 22, 'guide', head='none'))
s.append(k.arc(*C, 48, 180, 180 - L, kind='key', label=f'{L}°', lr=64, italic=False))
s.append(k.observer(*C, h=24))
# labels
s.append(k.label(C[0], C[1] - R - 28, 'zenith', size='md', anchor='middle'))
s.append(k.label(P[0] + 10, P[1] + 2, 'north celestial pole', size='md'))
s.append(k.label(P[0] + 10, P[1] + 19, '(Polaris is close to it)', size='sm'))
s.append(k.label(C[0] - R - 20, C[1] + 22, 'north', size='md', anchor='middle') + k.label(C[0] + R + 20, C[1] + 22, 'south', size='md', anchor='middle'))
s.append(k.label(C[0] + R + 26, C[1] - 6, 'horizon', size='sm', anchor='end'))
e1 = chord(0)[0]; s.append(k.label(e1[0] + 8, e1[1] - 4, 'celestial equator', size='md'))
c65 = chord(65); m = ((c65[0][0] + c65[1][0]) / 2, (c65[0][1] + c65[1][1]) / 2)
s.append(k.leader(112, 132, *at(m, -20, eq)))
s.append(k.label(12, 128, 'always up:', size='sm') + k.label(12, 144, 'circumpolar', size='sm'))
c20 = chord(20)[0]; s.append(k.leader(c20[0] + 30, c20[1] - 34, *at(chord(20)[0], -30, eq)))
s.append(k.label(c20[0] + 34, c20[1] - 38, 'rises and sets', size='sm'))
cn = chord(-62)
mm = ((cn[0][0] + cn[1][0]) / 2, (cn[0][1] + cn[1][1]) / 2)
s.append(k.label(W - 12, H - 52, 'never rises here', size='sm', anchor='end'))
s.append(k.leader(W - 100, H - 64, *at(mm, 40, eq)))
s.append(k.label(C[0] - 58, C[1] - 36, 'latitude', size='sm', anchor='end', color='key'))
s.append(k.note(W, H, 'side-on: the drawing is your meridian · a made-up latitude, 55° N'))
F.save('sphere', k, W, H, 'The celestial sphere for an observer at latitude 55° N',
       'The sky drawn as a sphere around an observer standing on a horizontal horizon line, seen side-on, so the circle is the '
       'meridian, through north, the zenith overhead and south. The Earth\'s axis, extended, points to the north celestial pole, '
       'near Polaris, 55 degrees above the north horizon: the same as the observer\'s latitude. The celestial equator is a line '
       'at right angles to the axis. Stars move along daily circles parallel to the equator, seen edge-on as lines: those near '
       'the pole stay above the horizon all day (circumpolar), those near the equator rise and set, and those near the south '
       'celestial pole never rise.', s)

# ---------------------------------------------------------------- days
W, H = 600, 380
k = F.kit('days')
S, RO, DA = (80, 190), 300, 15                # the Sun; the orbit's radius; half the step along the orbit, degrees (exaggerated)
E1, E2 = at(S, RO, -DA), at(S, RO, DA)
re = 36
o0, o1 = at(S, RO, -34), at(S, RO, 34)
s = [f'<path d="M{f(o0[0])},{f(o0[1])} A{RO},{RO} 0 0,0 {f(o1[0])},{f(o1[1])}" fill="none" stroke="#8a94a3" stroke-width="1.2" stroke-dasharray="4 5"/>',
     k.head(S[0] + RO, S[1] - 8, math.pi / 2, 'ink'), k.label(S[0] + RO + 10, S[1] + 4, 'the Earth’s orbit', size='sm')]
s.append(k.sun(*S, 34) + k.label(S[0], S[1] + 56, 'Sun', size='md', anchor='middle'))
def toS(E): return math.degrees(math.atan2(-(S[1] - E[1]), S[0] - E[0])) % 360
a1, a2 = toS(E1), toS(E2)                      # screen directions from each Earth to the Sun
for E, a, nm in ((E1, a1, 'day 1'), (E2, a2, 'day 2')):
    s.append(k.earth(*E, re, lat=90, lon=0, sun=a))
    s.append(k.label(E[0] + re + 10, E[1] + 5, nm, size='md'))
s.append(k.label(E1[0] - 4, E1[1] + re + 22, 'noon: the person faces the Sun', size='sm', anchor='middle'))
# day 1: the person at noon; the Sun and a far-off star straight overhead
p1 = at(E1, re, a1); s.append(k.observer(*p1, up=a1, h=22))
s.append(k.ray(*at(E1, re + 26, a1), *at(E1, re + 120, a1), 'sight'))
# day 2: one turn later (by the star), and noon (by the Sun)
pa = at(E2, re, a1); s.append(k.observer(*pa, up=a1, h=22, faint=True))
s.append(k.ray(*at(E2, re + 26, a1), *at(E2, re + 200, a1), 'sight'))
fs = at(E2, re + 200, a1); s.append(k.label(fs[0], fs[1] - 12, 'to a far-off star', size='sm'))
pb = at(E2, re, a2); s.append(k.observer(*pb, up=a2, h=22))
s.append(k.arc(*E2, re + 34, a1, a2, kind='key', head=True))
lp = at(E2, re + 40, a2)
s.append(k.label(lp[0] - 6, lp[1] + 14, 'a little more turning', size='sm', anchor='end', color='key'))
s.append(k.label(lp[0] - 6, lp[1] + 30, 'until it is noon again', size='sm', anchor='end', color='key'))
s.append(k.label(E2[0] + 10, 26, 'gray person: after one turn,', size='sm', anchor='middle'))
s.append(k.label(E2[0] + 10, 42, 'the star is overhead again', size='sm', anchor='middle'))
s.append(k.note(W, H, 'from above the North Pole · the step along the orbit is about 30 times too big · not to scale'))
F.save('days', k, W, H, 'Why the solar day is longer than one turn',
       'The Earth seen from above the North Pole on two days, on its orbit round the Sun. On day 1 a person faces the Sun at noon, '
       'and a far-off star lies in the same direction. After one full turn of the Earth the person faces that far-off star again, '
       'drawn in gray, but the Earth has moved along its orbit, so the Sun is now in a different direction. The Earth has to turn a '
       'little more, shown by an orange arc, before it is noon again. The step along the orbit is drawn about 30 times too big.', s)
